"""Zoekt basisrecepten bij onderdelen van een gerecht, zoals pizzadeeg. Draait in GitHub Actions, naast feeds_ophalen.py.

Leest de tabel "## Basisrecepten gezocht" in _Setup/Receptfeeds.md:
  onderdeel | zoekwoorden, met ; ertussen | sites op volgorde, of een link | status
Alleen rijen met status "open" doen mee. Per rij gaat het de sites in de gegeven volgorde af en
stopt bij de eerste site met een passend recept. De sites komen uit de tabel "## Zoeken". Een domein
(pisangsusu.com) mag ook: dan zoekt het via de zoekfunctie van WordPress, als robots.txt dat toelaat.
Resultaat: _Setup/Binnengekomen/basis-<onderdeel>.json met hoogstens twee pagina's. Zonder treffer
staat er `gevonden: []` in, met per site wat er gebeurde.
"""
import json
import re
import time
import unicodedata
from urllib.parse import quote, urlsplit
from urllib.robotparser import RobotFileParser

from feeds_ophalen import AGENT, FEEDS, UIT, bekend, haal, lees_pagina, sleutel, tabel

MAX_PAGINAS, MAX_LIJSTEN = 2, 12
lijsten = {}


def plat(t):
    return unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().lower()


def woorden(t):
    return [re.sub(r"(es|s)$", "", w) for w in re.findall(r"[a-z0-9]{2,}", plat(t))]


def uit_sitemap(adres, diep=0):
    """Alle adressen uit een paginalijst, ook als die naar andere lijsten verwijst."""
    xml = haal(adres)[0]
    locs = [x.strip() for x in re.findall(r"<loc>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*</loc>", xml, re.S)]
    if "<sitemapindex" not in xml[:3000]:
        return locs
    uit = []
    for u in [x for x in locs if re.search(r"post|recipe|recept", x)][:MAX_LIJSTEN] if diep == 0 else []:
        time.sleep(1)
        uit += uit_sitemap(u, 1)
    return uit


def zoek(site, vraag):
    """Treffers als (titel, link), de best passende eerst: alle zoekwoorden erin en zo min mogelijk andere."""
    _, manier, adres, *_ = site
    w = woorden(vraag)
    if manier == "zoek":
        rij = [(x.get("title", ""), x.get("url", "")) for x in json.loads(haal(adres.replace("{q}", quote(vraag)))[0])]
    elif "{n}" in adres:
        return []
    else:
        if adres not in lijsten:
            lijsten[adres] = uit_sitemap(adres)
        rij = [(urlsplit(u).path.rstrip("/").split("/")[-1].replace("-", " "), u) for u in lijsten[adres]]
    raak = [(t, u) for t, u in rij if u.startswith("http") and set(w) <= set(woorden(t) + woorden(urlsplit(u).path.split("/")[-1] or urlsplit(u).path))]
    return sorted(raak, key=lambda x: len(woorden(re.sub(r"<[^>]*>|&#?\w+;", " ", x[0]))))


def domein(naam):
    adres = f"https://{naam}/wp-json/wp/v2/search?search={{q}}&per_page=10&subtype=any&_fields=title,url"
    if naam not in lijsten:
        r = RobotFileParser()
        r.parse(haal(f"https://{naam}/robots.txt")[0].splitlines())
        lijsten[naam] = r.can_fetch(AGENT, adres.replace("{q}", "x"))
    if not lijsten[naam]:
        raise ValueError("robots.txt staat zoeken niet toe")
    return [naam, "zoek", adres]


def main():
    UIT.mkdir(exist_ok=True)
    md = FEEDS.read_text("utf-8")
    if "## Basisrecepten gezocht" not in md:
        return
    sites, klaar = {r[0]: r for r in tabel(md, "## Zoeken")}, bekend(md)
    for onderdeel, vragen, waar, status, *_ in tabel(md, "## Basisrecepten gezocht"):
        pad = UIT / f"basis-{re.sub(r'[^a-z0-9]+', '-', plat(onderdeel)).strip('-')}.json"
        if status != "open" or pad.exists():
            continue
        uit, verslag = [], []
        for naam in [x.strip() for x in waar.split(",") if x.strip()]:
            if uit:
                break
            try:
                if naam.startswith("http"):
                    links = [("", naam)]
                elif naam not in sites and "." not in naam:
                    verslag.append(f"{naam}: staat niet in de tabel Zoeken")
                    continue
                else:
                    links = []
                    for v in vragen.split(";"):
                        links += [x for x in zoek(sites.get(naam) or domein(naam), v.strip()) if x not in links]
                        time.sleep(1)
                        if links:
                            break
                al = [u for _, u in links if sleutel(u) in klaar]
                verslag.append(f"{naam}: {len(links)} gevonden" + (f", al in de vault: {al[0]}" if al else ""))
                for titel, link in [x for x in links if x[1] not in al][:4]:
                    time.sleep(1)
                    try:
                        p = lees_pagina(link)[0]
                    except Exception as e:
                        verslag.append(f"{link}: {str(e)[:80]}")
                        continue
                    if p["recept"] or naam.startswith("http"):
                        uit.append({"site": naam if naam in sites else urlsplit(link).hostname, "titel": titel, "link": link, **p})
                    if len(uit) >= MAX_PAGINAS:
                        break
                verslag += [f"ook: {u}" for _, u in links[4:10]]
            except Exception as e:
                verslag.append(f"{naam}: {str(e)[:120]}")
        pad.write_text(json.dumps({"soort": "basis", "onderdeel": onderdeel, "link": uit[0]["link"] if uit else "", "gevonden": uit, "verslag": verslag}, ensure_ascii=False, indent=1), "utf-8")
        print(onderdeel, "->", [x["link"] for x in uit], verslag)


if __name__ == "__main__":
    main()
