"""Haalt nieuwe recepten op voor de Recept Monitor. Draait in GitHub Actions.

Leest _Setup/Receptfeeds.md, bekijkt per site alleen de feed en opent daarna
alleen receptpagina's die nieuw zijn: niet ouder dan 10 dagen, nog geen bron van
een recept en niet overgeslagen. Daarnaast de eerste twee open klassiekers.
Resultaat: _Setup/Binnengekomen/<naam>.json en overzicht.json.
"""
import html
import json
import re
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parent.parent
FEEDS = ROOT / "_Setup" / "Receptfeeds.md"
UIT = ROOT / "_Setup" / "Binnengekomen"
DAGEN, MAX_NIEUW, MAX_KLASSIEK = 10, 10, 2
MAX_BYTES, MAX_TEKST = 8_000_000, 40_000
AGENT = "ReceptMonitor/1.0 (persoonlijk gebruik)"


def haal(url):
    req = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(req, timeout=40) as r:
        if urlsplit(r.url).scheme not in ("http", "https"):
            raise ValueError("onverwacht adres")
        tekst = r.read(MAX_BYTES).decode(r.headers.get_content_charset() or "utf-8", "replace")
        return tekst, r.url


def sleutel(url):
    d = urlsplit(url.strip())
    return (d.hostname or "").removeprefix("www.") + d.path.rstrip("/").lower()


def tabel(md, kop):
    deel = md.split(kop, 1)[1] if kop else md
    rijen = []
    for regel in deel.splitlines():
        if regel.startswith("|"):
            rijen.append([c.strip() for c in regel.strip().strip("|").split("|")])
        elif rijen:
            break
    return rijen[2:]


def bekend(md):
    urls = [r[1] for r in tabel(md, "## Overgeslagen links")]
    for f in (ROOT / "01 Recipes").glob("*.md"):
        m = re.search(r"^source:\s*[\"']?(https?://[^\"'\s]+)", f.read_text("utf-8", "replace"), re.M)
        if m:
            urls.append(m[1])
    return {sleutel(u) for u in urls}


def feed_items(xml):
    def veld(blok, naam):
        m = re.search(rf"<{naam}[^>]*>(.*?)</{naam}>", blok, re.S)
        return html.unescape(re.sub(r"<!\[CDATA\[(.*?)\]\]>", r"\1", m[1], flags=re.S)).strip() if m else ""

    for blok in re.findall(r"<item[ >].*?</item>", xml, re.S):
        try:
            datum = parsedate_to_datetime(veld(blok, "pubDate"))
        except (ValueError, TypeError):
            continue
        if datum.tzinfo is None:
            datum = datum.replace(tzinfo=timezone.utc)
        link = veld(blok, "link").split("?")[0]
        if link.startswith("http"):
            yield {"titel": veld(blok, "title"), "datum": datum, "link": link}


class Pagina(HTMLParser):
    WEG = {"script", "style", "noscript", "svg", "nav", "footer", "form", "iframe"}
    BLOK = {"p", "li", "h1", "h2", "h3", "h4", "div", "br", "tr"}

    def __init__(self):
        super().__init__()
        self.diep, self.ld, self.tekst, self.jsonld, self.links = 0, False, [], [], []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "script" and a.get("type") == "application/ld+json":
            self.ld = True
            self.jsonld.append("")
        if tag in self.WEG:
            self.diep += 1
        if tag in self.BLOK:
            self.tekst.append("\n")
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])

    def handle_endtag(self, tag):
        if tag == "script":
            self.ld = False
        if tag in self.WEG and self.diep:
            self.diep -= 1

    def handle_data(self, data):
        if self.ld:
            self.jsonld[-1] += data
        elif not self.diep:
            self.tekst.append(data)


def recepten_in(obj):
    if isinstance(obj, list):
        for o in obj:
            yield from recepten_in(o)
    elif isinstance(obj, dict):
        soort = obj.get("@type")
        if "Recipe" in (soort if isinstance(soort, list) else [soort]):
            yield obj
        for o in obj.values():
            if isinstance(o, (list, dict)):
                yield from recepten_in(o)


def lees_pagina(url):
    bron, eind = haal(url)
    p = Pagina()
    p.feed(bron)
    velden = ("name", "recipeYield", "prepTime", "cookTime", "totalTime", "recipeIngredient", "recipeInstructions")
    recepten = []
    for blok in p.jsonld:
        try:
            gevonden = list(recepten_in(json.loads(blok, strict=False)))
        except ValueError:
            continue
        recepten += [{k: r[k] for k in velden if k in r} for r in gevonden]
    tekst = re.sub(r"[ \t\xa0]+", " ", "".join(p.tekst))
    tekst = re.sub(r"\s*\n\s*", "\n", tekst).strip()
    return {"recept": recepten, "tekst": tekst[:MAX_TEKST], "ingekort": len(tekst) > MAX_TEKST}, p.links, eind


def zoek_link(gerecht, pagina):
    """Beste link op een overzichtspagina: alle woorden van het gerecht in het adres."""
    _, links, eind = lees_pagina(pagina)
    woorden = re.findall(r"[a-z]{3,}", gerecht.lower())
    links = [urljoin(eind, h) for h in links]
    raak = {u for u in links if urlsplit(u).hostname == urlsplit(eind).hostname
            and "/category/" not in u and "#" not in u and all(w in u.lower() for w in woorden)}
    return min(raak, key=len) if woorden and raak else None


def bewaar(item, inhoud):
    naam = re.sub(r"[^a-z0-9-]+", "-", urlsplit(item["link"]).path.rstrip("/").split("/")[-1].lower()).strip("-")
    (UIT / f"{naam or 'recept'}.json").write_text(
        json.dumps({**item, **inhoud}, ensure_ascii=False, indent=1), "utf-8")


def main():
    UIT.mkdir(exist_ok=True)
    md = FEEDS.read_text("utf-8")
    klaar, fouten = bekend(md), []
    wacht = {"feed": 0, "klassieker": 0}
    for f in UIT.glob("*.json"):
        if f.name == "overzicht.json":
            continue
        oud = json.loads(f.read_text("utf-8"))
        if sleutel(oud["link"]) in klaar:
            f.unlink()
            continue
        wacht[oud["soort"]] += 1
        klaar.add(sleutel(oud["link"]))

    grens = datetime.now(timezone.utc) - timedelta(days=DAGEN)
    nieuw = {}
    for site, feed, aan, opmerking, *_ in tabel(md, ""):
        if aan != "ja":
            continue
        try:
            items = list(feed_items(haal(feed)[0]))
            if not items:
                raise ValueError("geen items in de feed")
        except Exception as e:
            fouten.append({"site": site, "link": feed, "fout": str(e)[:200]})
            continue
        for i in items:
            if i["datum"] >= grens and sleutel(i["link"]) not in klaar:
                nieuw[sleutel(i["link"])] = {"soort": "feed", "site": site, "opmerking": opmerking, **i}

    werk = sorted(nieuw.values(), key=lambda i: i["datum"])[:max(0, MAX_NIEUW - wacht["feed"])]
    for i in werk:
        i["datum"] = i["datum"].date().isoformat()
    ruimte = MAX_KLASSIEK - wacht["klassieker"]
    for gerecht, keuken, link, status, *_ in tabel(md, "## Klassiekers"):
        if ruimte <= 0:
            break
        if status != "open":
            continue
        try:
            if link.startswith("zoek op "):
                pagina = link.removeprefix("zoek op ").strip()
                link = zoek_link(gerecht, pagina)
                if not link:
                    fouten.append({"site": gerecht, "link": pagina, "fout": "gerecht niet gevonden op de overzichtspagina"})
                    continue
        except Exception as e:
            fouten.append({"site": gerecht, "link": link, "fout": str(e)[:200]})
            continue
        if sleutel(link) in klaar:
            continue
        ruimte -= 1
        werk.append({"soort": "klassieker", "gerecht": gerecht, "keuken": keuken, "link": link})

    for i in werk:
        try:
            bewaar(i, lees_pagina(i["link"])[0])
        except Exception as e:
            fouten.append({"site": i.get("site", i.get("gerecht")), "link": i["link"], "fout": str(e)[:200]})
        time.sleep(2)

    overzicht = {
        "opgehaald": datetime.now(timezone.utc).isoformat(timespec="minutes"),
        "bestanden": sorted(f.name for f in UIT.glob("*.json") if f.name != "overzicht.json"),
        "niet_bereikbaar": fouten,
    }
    (UIT / "overzicht.json").write_text(json.dumps(overzicht, ensure_ascii=False, indent=1), "utf-8")
    print(json.dumps(overzicht, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
