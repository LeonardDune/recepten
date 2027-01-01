"""Haalt nieuwe recepten op voor de Recept Monitor. Draait in GitHub Actions.

Leest _Setup/Receptfeeds.md, bekijkt per site alleen de feed en opent daarna
alleen receptpagina's die nieuw zijn: niet ouder dan 10 dagen, nog geen bron van
een recept en niet overgeslagen. Daarnaast de eerste twee open klassiekers.
Een site zonder feed kan ook: zet dan de paginalijst (sitemap) in de tabel, met
achter # de rubrieken die meedoen. De publicatiedatum komt dan van de pagina zelf.
Achter een feed betekent #eigen: alleen links naar de site zelf. Achter een
overzichtspagina betekent #slugs=/gerechten/: haal de recepten uit de gegevens op
die pagina en open ze onder dat pad.
Onder "## Archieven" staan sites waarvan elke dag een paar oudere recepten meekomen,
los van de datum, tot het archief op is.
Resultaat: _Setup/Binnengekomen/<naam>.json en overzicht.json.
"""
import html
import json
import os
import re
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parent.parent
FEEDS = ROOT / "_Setup" / "Receptfeeds.md"
UIT = ROOT / "_Setup" / "Binnengekomen"
GEZIEN = ROOT / "_Setup" / "feeds_gezien.json"
DAGEN, MAX_NIEUW, MAX_KLASSIEK = 10, 10, int(os.environ.get("MAX_KLASSIEK") or 2)
MAX_BLADEN = 40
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


def lijst_items(xml, rubrieken, grens, gezien):
    """Kandidaten uit een sitemap. Die geeft alleen de laatste wijziging, dus elke
    pagina wordt één keer geopend om te zien wanneer het recept verscheen."""
    for blok in re.findall(r"<url>.*?</url>", xml, re.S):
        loc, mod = re.search(r"<loc>\s*(.*?)\s*</loc>", blok, re.S), re.search(r"<lastmod>\s*(\d{4}-\d\d-\d\d)", blok)
        if not loc or not mod or mod[1] < grens.date().isoformat():
            continue
        link = html.unescape(loc[1]).split("?")[0]
        delen = [d for d in urlsplit(link).path.split("/") if d]
        if len(delen) < 2 or sleutel(link) in gezien:
            continue
        if rubrieken and not any(delen[0].startswith(r) for r in rubrieken):
            continue
        yield link


def overzicht_items(pagina, adres, pad):
    """Recepten uit de gegevens die in een overzichtspagina zitten, met aanmaakdatum."""
    kaal = pagina.replace('\\"', '"')
    for ms, slug, titel in re.findall(
            r'"creationDate":(\d{13}),(?:(?!"creationDate").){0,400}?"slug":"([a-z0-9-]+)"(?:(?!"creationDate").){0,300}?"authorId":(?:(?!"creationDate").){0,120}?"title":"([^"]*)"', kaal):
        yield {"titel": titel, "datum": datetime.fromtimestamp(int(ms) / 1000, timezone.utc), "link": urljoin(adres, pad + slug)}


def verschenen(bron):
    m = re.search(r'"datePublished"\s*:\s*"(\d{4}-\d\d-\d\d)', bron) or re.search(
        r'article:published_time"\s+content="(\d{4}-\d\d-\d\d)', bron)
    return datetime.fromisoformat(m[1]).replace(tzinfo=timezone.utc) if m else None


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


def archief_links(overzicht, pad):
    """Receptlinks uit een archief, bladzijde voor bladzijde. {n} is het nummer van de bladzijde, vanaf 1."""
    gehad = set()
    for n in range(1, MAX_BLADEN + 1):
        if n > 1:
            time.sleep(2)
        adres = overzicht.replace("{n}", str(n))
        try:
            _, links, eind = lees_pagina(adres)
        except urllib.error.HTTPError as e:
            if n > 1 and e.code == 404:  # voorbij de laatste bladzijde
                return
            raise
        vers = []
        for h in links:
            u = urljoin(eind, h).split("#")[0].split("?")[0]
            if urlsplit(u).hostname == urlsplit(adres).hostname and urlsplit(u).path.startswith(pad) and sleutel(u) not in gehad:
                gehad.add(sleutel(u))
                vers.append(u)
        if not vers and n == 1:
            raise ValueError("geen recepten op de overzichtspagina")
        if not vers:
            return
        yield from vers
        if "{n}" not in overzicht:
            return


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
        if oud["soort"] == "basis":  # van basis_ophalen.py
            continue
        if oud["soort"] == "app":  # gekozen in de weekmenu-app; de voorlopige notitie staat al in de vault
            continue
        if sleutel(oud["link"]) in klaar:
            f.unlink()
            continue
        soort = f'archief {oud["site"]}' if oud["soort"] == "archief" else oud["soort"]
        wacht[soort] = wacht.get(soort, 0) + 1
        klaar.add(sleutel(oud["link"]))

    grens = datetime.now(timezone.utc) - timedelta(days=DAGEN)
    nieuw = {}
    gezien = json.loads(GEZIEN.read_text("utf-8")) if GEZIEN.exists() else {}
    for site, feed, aan, opmerking, *_ in tabel(md, ""):
        if aan != "ja":
            continue
        try:
            adres, _, rubrieken = feed.partition("#")
            xml = haal(adres)[0]
            if "<urlset" in xml[:2000]:
                for link in list(lijst_items(xml, [r for r in rubrieken.split(",") if r], grens, gezien))[:20]:
                    if sleutel(link) in klaar:
                        continue
                    time.sleep(2)
                    bron = haal(link)[0]
                    datum = verschenen(bron)
                    gezien[sleutel(link)] = datum.date().isoformat() if datum else "onbekend"
                    if datum and datum >= grens - timedelta(days=1):
                        titel = re.search(r"<title[^>]*>(.*?)</title>", bron, re.S)
                        nieuw[sleutel(link)] = {"soort": "feed", "site": site, "opmerking": opmerking,
                                                "titel": html.unescape(titel[1]).strip() if titel else link, "datum": datum, "link": link}
                continue
            if rubrieken.startswith("slugs="):
                items = list(overzicht_items(xml, adres, rubrieken.removeprefix("slugs=")))
            else:
                items = list(feed_items(xml))
                if items and rubrieken == "eigen":
                    items = [i for i in items if urlsplit(i["link"]).hostname == urlsplit(adres).hostname]
                    if not items:
                        continue
            if not items:
                raise ValueError("geen items in de feed")
        except Exception as e:
            fouten.append({"site": site, "link": feed, "fout": str(e)[:200]})
            continue
        for i in items:
            if i["datum"] >= grens and sleutel(i["link"]) not in klaar:
                nieuw[sleutel(i["link"])] = {"soort": "feed", "site": site, "opmerking": opmerking, **i}

    werk = sorted(nieuw.values(), key=lambda i: i["datum"])[:max(0, MAX_NIEUW - wacht["feed"])]
    for i in nieuw.values():
        if i not in werk:  # past niet meer in deze ronde: de volgende keer opnieuw bekijken
            gezien.pop(sleutel(i["link"]), None)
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

    for site, overzicht, pad, per_dag, aan, opmerking, *_ in tabel(md, "## Archieven"):
        ruimte = int(per_dag) - wacht.get(f"archief {site}", 0)
        if aan != "ja" or ruimte <= 0:
            continue
        try:
            for link in archief_links(overzicht, pad):
                if sleutel(link) in klaar:
                    continue
                klaar.add(sleutel(link))
                werk.append({"soort": "archief", "site": site, "opmerking": opmerking, "link": link})
                ruimte -= 1
                if ruimte <= 0:
                    break
        except Exception as e:
            fouten.append({"site": site, "link": overzicht, "fout": str(e)[:200]})

    for i in werk:
        try:
            bewaar(i, lees_pagina(i["link"])[0])
        except Exception as e:
            gezien.pop(sleutel(i["link"]), None)
            fouten.append({"site": i.get("site", i.get("gerecht")), "link": i["link"], "fout": str(e)[:200]})
        time.sleep(2)

    GEZIEN.write_text(json.dumps(dict(sorted(gezien.items())), ensure_ascii=False, indent=1), "utf-8")
    overzicht = {
        "opgehaald": datetime.now(timezone.utc).isoformat(timespec="minutes"),
        "bestanden": sorted(f.name for f in UIT.glob("*.json") if f.name != "overzicht.json"),
        "niet_bereikbaar": fouten,
    }
    (UIT / "overzicht.json").write_text(json.dumps(overzicht, ensure_ascii=False, indent=1), "utf-8")
    print(json.dumps(overzicht, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
