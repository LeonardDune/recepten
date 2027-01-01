#!/usr/bin/env python3
"""
brain.py — Lokale vault-intelligentie voor de Obsidian recepten-vault.

Gebruik:
  python brain.py --gaps               # ingrediënten zonder eigen note (gesorteerd op frequentie)
  python brain.py --gaps --create      # zelfde + maak de ontbrekende stubs meteen aan
  python brain.py --namen              # nieuwe, dubbele en Engelse ingrediëntnamen (tegen de aliases in 02 Ingredients)
  python brain.py --links              # links midden in een woord (moet 0 zijn) en links op een deel van een naam
  python brain.py --zelf               # links naar basisrecepten, zoals pizzadeeg
  python brain.py --beschrijving       # ingrediëntnotities zonder beschrijving
  python brain.py --namen --koppel     # zelfde + zet bekende synoniemen meteen om naar de hoofdnaam
  python brain.py --stats              # overzicht van de vault
  python brain.py --query "..."        # open vraag aan Claude met je recepten als context
"""

import argparse
import difflib
import json
import re
import subprocess
import sys
import unicodedata
import urllib.request
import urllib.error
from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path

# Forceer UTF-8 output op Windows (anders cp1252 in cmd/PowerShell)
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

# ── Paden ────────────────────────────────────────────────────────────────────
VAULT         = Path(__file__).parent
RECIPES_DIR   = VAULT / "01 Recipes"
ING_DIR       = VAULT / "02 Ingredients"
API_KEY_FILE  = VAULT / "_Setup" / "anthropic-api-key.txt"

WIKILINK_RE   = re.compile(r'\[\[([^\]|#\n]+?)(?:\|[^\]\n]*)?\]\]')
FRONTMATTER_RE = re.compile(r'^---\n(.*?)\n---', re.DOTALL)

# ── Helpers ───────────────────────────────────────────────────────────────────

def load_recipes() -> dict[str, str]:
    """Geeft {bestandsnaam: volledige tekst} voor alle recepten."""
    return {
        f.name: f.read_text(encoding="utf-8")
        for f in sorted(RECIPES_DIR.glob("*.md"))
    }


def extract_wikilinks(text: str) -> list[str]:
    return WIKILINK_RE.findall(text)


def existing_ingredient_names() -> set[str]:
    return {f.stem.lower() for f in ING_DIR.glob("*.md")}


def nfc(s: str) -> str:
    return unicodedata.normalize("NFC", s).strip().lower()


def read_aliases() -> tuple[dict[str, str], dict[str, Path]]:
    """Geeft ({naam of synoniem: hoofdnaam}, {hoofdnaam: bestand}). De bestandsnaam is de hoofdnaam."""
    notes = {nfc(f.stem): f for f in sorted(ING_DIR.glob("*.md"))}
    names = {n: n for n in notes}
    for n, f in notes.items():
        fm = FRONTMATTER_RE.match(f.read_text(encoding="utf-8").replace("\r\n", "\n"))
        blok = re.search(r"^aliases:[ \t]*(\[.*\])?[ \t]*\n?((?:[ \t]*- .*(?:\n|$))*)", fm.group(1), re.M) if fm else None
        if not blok:
            continue
        ruw = blok.group(1)[1:-1].split(",") if blok.group(1) else [r.strip()[2:] for r in blok.group(2).splitlines()]
        for a in ruw:
            a = nfc(a.strip().strip("\"'"))
            if a:
                names.setdefault(a, n)
    return names, notes


def add_alias(path: Path, alias: str) -> None:
    t = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    regel = f"  - {json.dumps(alias, ensure_ascii=False) if re.search(r'[^\w -]', alias) or alias[0].isdigit() else alias}\n"
    if re.search(r"^aliases:[ \t]*\n", t, re.M):
        t = re.sub(r"^aliases:[ \t]*\n", lambda m: m.group(0) + regel, t, count=1, flags=re.M)
    else:
        t = re.sub(r"\n---", lambda m: f"\naliases:\n{regel}---", t, count=1)
    path.write_text(t, encoding="utf-8")


# Een link staat altijd om het hele woord. Niet goed: c[[ham]]pignons, [[sla]]ger, [[chili[[peper]]s]], eende-[[ei]].
_LINK = r"\[\[[^\[\]\n]*\]\]"
IN_WOORD_RE = re.compile(rf"\[\[[^\]\n]*\[\[|[^\W\d_]{_LINK}|{_LINK}[^\W\d_]|(?<!\]\])(?<=[^\W\d_]-){_LINK}|{_LINK}-(?=[^\W\d_])")


def foute_links(tekst: str) -> list[str]:
    """Links midden in een woord. Geeft per fout het woord zoals het er staat."""
    romp = FRONTMATTER_RE.sub("", tekst.replace("\r\n", "\n"), count=1)
    uit = []
    for m in IN_WOORD_RE.finditer(romp):
        a = max(romp.rfind(" ", 0, m.start()), romp.rfind("\n", 0, m.start())) + 1
        uit.append(re.match(r"(?:\[\[[^\n]*?\]\]|\S)*", romp[a:])[0][:60])
    return list(dict.fromkeys(uit))


def smalle_links(tekst: str, names: dict[str, str]) -> list[str]:
    """Links op een deel van een langere, bekende naam: rode [[ui]] terwijl rode ui een eigen ingrediënt is."""
    uit = []
    for m in re.finditer(r"(?:(?<![\w'\]-])([\w'-]+) )?\[\[([^\[\]|\n]+)(?:\|([^\[\]\n]+))?\]\]", tekst):
        naam = nfc(f"{m[1]} {m[3] or m[2]}") if m[1] else ""
        if naam in names and nfc(m[2]) in names and names[naam] != names[nfc(m[2])]:
            uit.append(f"{m[0]} -> {names[naam]}")
    return list(dict.fromkeys(uit))


def geldige_naam(naam: str, titels: set[str]) -> bool:
    """Alleen een gewone naam wordt een notitie: geen haakjes, geen titel van een recept."""
    return bool(naam.strip()) and not re.search(r"[\[\]|#<>:/\\*?\"]", naam) and nfc(naam) not in titels


def cmd_links() -> int:
    """Controleert alle recepten op links die niet om het hele woord of de hele naam staan."""
    names = read_aliases()[0]
    fout = 0
    for naam, tekst in load_recipes().items():
        f = foute_links(tekst)
        fout += len(f)
        for x in f:
            print(f"FOUT      {naam[:-3]}: {x}")
        for x in smalle_links(tekst, names):
            print(f"nakijken  {naam[:-3]}: {x}")
    print(f"Links midden in een woord: {fout}")
    return 1 if fout else 0


# Elk recept heeft een eigen tijdstip in `added_at` (Nederlandse tijd). Recepten van voor TIJD_VANAF houden alleen hun datum.
TIJD_VANAF = "2026-12-27T21:40:00"
TIJD_RE = re.compile(r"^added_at:[ \t]*[\"']?(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)[\"']?[ \t]*$", re.M)


def _plek(naam: str, bericht: str) -> int:
    """Plaats van een titel in het commitbericht, ook als daar alleen het begin van de titel staat."""
    w = [x for x in re.split(r"[\s,]+", nfc(naam)) if x]
    for n in range(len(w), 0, -1):
        m = re.search(r"(?:^|, )" + r"[\s,]+".join(map(re.escape, w[:n])) + r"(?!\w)", bericht)
        if m:
            return m.start()
    return -1


def cmd_tijd() -> int:
    """Geeft elk nieuw recept zonder tijdstip er een, en haalt dubbele tijdstippen uit elkaar."""
    from zoneinfo import ZoneInfo
    nl, vorm, map_ = ZoneInfo("Europe/Amsterdam"), "%Y-%m-%dT%H:%M:%S", VAULT / "01 Recipes"
    uit = subprocess.run(["git", "-c", "core.quotepath=off", "log", "-M", "--diff-filter=A", "--format=%x01%ct %s", "--name-only", "--", "01 Recipes"],
                         cwd=VAULT, capture_output=True, text=True, encoding="utf-8", check=True).stdout
    erbij: dict[str, tuple[str, int]] = {}
    for blok in uit.split("\x01")[1:]:
        kop, *namen = blok.split("\n")
        tijd, _, bericht = kop.partition(" ")
        moment = datetime.fromtimestamp(int(tijd), nl).strftime(vorm)
        for f in filter(None, namen):
            naam = Path(f).stem
            erbij.setdefault(nfc(naam), (moment, _plek(naam, nfc(re.sub(r"^recept: *", "", bericht)))))
    # Een hernoemd recept is niet nieuw.
    namen_in_git = {nfc(Path(x).stem) for x in subprocess.run(["git", "-c", "core.quotepath=off", "ls-tree", "-r", "--name-only", "HEAD", "--", "01 Recipes"], cwd=VAULT, capture_output=True, text=True, encoding="utf-8", check=True).stdout.split("\n") if x}
    nu, bezet, doen = datetime.now(nl).strftime(vorm), set(), []
    for p in sorted(map_.glob("*.md")):
        t = p.read_bytes().decode("utf-8")
        kop = re.match(r"---\r?\n.*?\r?\n---", t, re.S)
        if not kop:
            continue
        m, k = TIJD_RE.search(kop[0].replace("\r\n", "\n")), nfc(p.stem)
        if m and m[1] not in bezet:
            bezet.add(m[1])
        elif m:
            doen.append((m[1], 0, p, t))
        elif k in erbij or k not in namen_in_git:
            moment, plek = erbij.get(k, (nu, 0))
            if moment >= TIJD_VANAF:
                doen.append((moment, plek, p, t))
    for moment, _, p, t in sorted(doen, key=lambda x: x[:2]):
        while moment in bezet:
            moment = (datetime.strptime(moment, vorm) + timedelta(seconds=1)).strftime(vorm)
        bezet.add(moment)
        eind = "\r\n" if "\r\n" in t else "\n"
        n = re.search(r"\r?\n---", t[3:]).start() + 3
        kop, rest = re.sub(r"\r?\nadded_at:[^\r\n]*", "", t[:n]), t[n:]
        d = re.search(r"^date_added:[^\r\n]*", kop, re.M)
        i = d.end() if d else len(kop)
        p.write_bytes((kop[:i] + f"{eind}added_at: {moment}" + kop[i:] + rest).encode("utf-8"))
        print(f"{moment}  {p.stem}")
    print(f"Tijdstip gezet: {len(doen)}")
    return 0


def zonder_beschrijving() -> list[str]:
    leeg = []
    for p in sorted((VAULT / "02 Ingredients").glob("*.md")):
        t = p.read_text(encoding="utf-8").replace("\r\n", "\n")
        m = re.search(r"^## Beschrijving[ \t]*\n(.*?)(?=^#|\Z)", t, re.M | re.S)
        geen = [] if m and m.group(1).split("**Bron:**")[0].strip() else ["beschrijving"]
        if not re.search(r"^allergenen: *\[.*\]", t, re.M) and "geen_ingredient: true" not in t:
            geen.append("allergenen")
        if geen:
            leeg.append(f"{p.stem}: geen {' en '.join(geen)}")
    return leeg


def cmd_zelf() -> None:
    """Zet achter een onderdeel dat zelf een recept is een link naar dat basisrecept.

    In de notitie van het ingrediënt staat onder `zelf_maken` welk recept dat is. In elk hoofdrecept komt
    achter de regel: ([[Pizzadeeg, basisrecept|zelf maken]]). Alleen op regels met een link naar het ingrediënt."""
    names, notes = read_aliases()
    basis = {}
    for naam, pad in notes.items():
        m = re.match(r"---\n.*?^zelf_maken:[ \t]*(.*)\n((?:[ \t]*- .*\n)*).*?^---", pad.read_text(encoding="utf-8").replace("\r\n", "\n"), re.S | re.M)
        doel = re.findall(r"\[\[([^\]|]+)", m[1] + m[2]) if m else []
        if doel:
            basis[naam] = doel
    titels = {nfc(n[:-3]) for n in load_recipes()}
    for naam, doel in basis.items():
        for d in doel:
            if nfc(d) not in titels:
                print(f"FOUT  {naam}: recept \"{d}\" bestaat niet")
    alle = {nfc(d) for doel in basis.values() for d in doel}
    for bestand, t in load_recipes().items():
        deel = re.search(r"^## Ingredi.*?\n(.*?)(?=^## |\Z)", t, re.S | re.M)
        if not deel:
            continue
        regels = deel[1].split("\n")
        for i, r in enumerate(regels):
            links = [nfc(x) for x in extract_wikilinks(r)]
            if not re.match(r"\s*[-*] ", r) or not links or any(x in alle for x in links) or re.search(r"blokjes?\b", r):
                continue
            doel = basis.get(names.get(links[0], ""), [])
            if doel and nfc(bestand[:-3]) not in {nfc(d) for d in doel}:
                cr = "\r" if r.endswith("\r") else ""
                regels[i] = f"{r.rstrip()} ([[{doel[0]}|zelf maken]]){cr}"
                print(f"{bestand[:-3]}: {names[links[0]]} -> {doel[0]}")
        om = t[: deel.start(1)] + "\n".join(regels) + t[deel.end(1):]
        if om != t:
            (RECIPES_DIR / bestand).write_bytes(om.encode("utf-8"))


def ingredient_stub(naam: str) -> str:
    return (
        f"---\ntitle: {naam}\ntags:\n  - ingredient\n"
        "category: \nseason: \nsmoke_point: \norigin: \naliases:\nfoodex2: \nallergenen: \nallergenen_etiket: \n---\n\n"
        "## Beschrijving\n\n"
        "## Eigenschappen\n\n"
        "## Gebruik in recepten\n\n"
        "```dataview\n"
        'LIST FROM "01 Recipes"\n'
        "WHERE contains(file.outlinks, this.file.link)\n"
        "```\n\n"
        "## Notities\n\n"
    )


def call_claude(prompt: str) -> str:
    if not API_KEY_FILE.exists():
        sys.exit(f"Geen API key gevonden op {API_KEY_FILE}")
    api_key = API_KEY_FILE.read_text(encoding="utf-8").strip()

    payload = json.dumps({
        "model": "claude-sonnet-4-6",
        "max_tokens": 4096,
        "messages": [{"role": "user", "content": prompt}],
    }).encode("utf-8")

    req = urllib.request.Request(
        "https://api.anthropic.com/v1/messages",
        data=payload,
        headers={
            "x-api-key": api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read())
            return data["content"][0]["text"]
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        sys.exit(f"Claude API fout {e.code}: {body}")


# ── Commando's ────────────────────────────────────────────────────────────────

def cmd_gaps(create: bool) -> None:
    """Ingrediënten die in recepten worden gebruikt maar geen eigen note hebben."""
    recipes   = load_recipes()
    existing  = set(read_aliases()[0]) | {nfc(n[:-3]) for n in recipes} | {nfc(f.stem) for f in (VAULT / "05 Kookbasis").glob("*.md")}

    # Tel hoe vaak elk ingredient voorkomt (over alle recepten)
    counts: Counter = Counter()
    sources: dict[str, list[str]] = {}   # ingredient → lijst van recepten
    for name, text in recipes.items():
        for link in extract_wikilinks(text):
            link_lower = nfc(link)
            counts[link_lower] += 1
            sources.setdefault(link_lower, [])
            if name not in sources[link_lower]:
                sources[link_lower].append(name)

    gaps = {ing: cnt for ing, cnt in counts.items() if ing not in existing}

    if not gaps:
        print("Geen hiaten gevonden — alle wikilinks hebben een ingrediënt-note.")
        return

    print(f"{'INGREDIËNT':<30} {'VERMELDINGEN':>12}  RECEPTEN")
    print("─" * 72)
    for ing, cnt in sorted(gaps.items(), key=lambda x: -x[1]):
        recepten = ", ".join(
            r.replace(".md", "") for r in sources[ing][:3]
        )
        meer = f" (+{len(sources[ing])-3})" if len(sources[ing]) > 3 else ""
        print(f"{ing:<30} {cnt:>12}  {recepten}{meer}")

    if create:
        titels = {nfc(n[:-3]) for n in recipes} | {nfc(f.stem) for f in (VAULT / "05 Kookbasis").glob("*.md")}
        besmet = {n for n, t in recipes.items() if foute_links(t)}
        print(f"\n→ Stubs aanmaken voor {len(gaps)} ingrediënten...")
        for ing in gaps:
            if not geldige_naam(ing, titels) or set(sources[ing]) <= besmet:
                print(f"  ✗ {ing}: overgeslagen, herstel eerst de link (python brain.py --links)")
                continue
            path = ING_DIR / f"{ing}.md"
            path.write_text(ingredient_stub(ing), encoding="utf-8")
            print(f"  ✓ {path.name}")
        print("Klaar.")


HOEVEEL_RE = re.compile(
    r"^(?:ca\.?|ongeveer|circa|een|an?|some|half|halve|snufje|snuf|handvol|handje|pinch of)?\b\s*(?:[\d½¼¾⅓⅔⅛.,/ –-]|à |tot |to )*\s*"
    r"(?:(?:gram|gr|g|kg|kilo|ml|milliliters?|dl|cl|l|liter|el|eetlepels?|tl|theelepels?|tsp|tbsp|teaspoons?|tablespoons?|cups?|oz|ounces?|lbs?|pounds?"
    r"|teentjes?|tenen|teen|cloves?|blikje|blik|cans?|zakjes?|bosje|takjes?|plakjes?|stengels?|stuks?|cm|snufjes?)\.?\s+)?(?:of |van |de |het )*", re.I)


def cmd_namen(koppel: bool, dagen: int = 0) -> None:
    """Vergelijkt de ingrediëntnamen in de recepten met de hoofdnamen en synoniemen in 02 Ingredients."""
    names, notes = read_aliases()
    recipes = load_recipes()
    titels = {nfc(n[:-3]) for n in recipes}
    synoniem, nieuw, tekst, engels = {}, {}, {}, []
    vanaf = (date.today() - timedelta(days=dagen)).isoformat()

    for bestand, t in recipes.items():
        nl = t.replace("\r\n", "\n")

        def vervang(m: re.Match) -> str:
            doel, toon = nfc(m.group(1)), m.group(2)
            hoofd = names.get(doel)
            if hoofd and hoofd != doel:
                synoniem.setdefault((doel, hoofd), set()).add(bestand)
                toon = toon or m.group(1)
                return f"[[{hoofd}]]" if nfc(toon) == hoofd else f"[[{hoofd}|{toon}]]"
            return m.group(0)

        om = re.sub(r"\[\[([^\]|#\n]+)(?:\|([^\]\n]+))?\]\]", vervang, nl)
        if koppel and om != nl:
            (RECIPES_DIR / bestand).write_text(om, encoding="utf-8")
        datum = re.search(r"^date_added:\s*[\"']?(\d{4}-\d{2}-\d{2})", nl, re.M)
        recent = not dagen or bool(datum and datum.group(1) >= vanaf)
        deel = re.search(r"^## Ingredi.*?\n(.*?)(?=^## |\Z)", nl, re.S | re.M)
        for regel in re.findall(r"^\s*[-*] (.+)$", deel.group(1), re.M) if deel else []:
            links = extract_wikilinks(regel)
            for n in map(nfc, links):
                if n not in names and n not in titels:
                    nieuw.setdefault(n, set()).add(bestand)
            if not links and recent:
                n = nfc(HOEVEEL_RE.sub("", re.sub(r"\(.*?\)|,.*$|\s+[-–] .*$|\*\*", "", regel), count=1))
                if n and not n.endswith(":") and not any(w in names for w in (n, *(n.split(" ", i)[-1] for i in (1, 2)))):
                    tekst.setdefault(n, set()).add(bestand)
        # Bij het vertalen genoteerde namen: <!-- engels: koriander = cilantro; ui = onion -->
        for blok in re.findall(r"<!--\s*engels:(.*?)-->", nl, re.S):
            for paar in blok.split(";"):
                h, _, e = (nfc(x) for x in paar.partition("="))
                if h and e and names.get(h) and e not in names:
                    engels.append((e, names[h]))
                    if koppel:
                        add_alias(notes[names[h]], e)
                        names[e] = names[h]

    def toon_lijst(kop: str, d: dict, naam) -> None:
        print(f"\n{kop}: {len(d)}")
        for k, b in sorted(d.items(), key=lambda x: str(x[0])):
            print(f"  {naam(k)}   ({', '.join(sorted(x[:-3] for x in b)[:2])})")

    def lijkt(n: str) -> str:
        dicht = dict.fromkeys(names[x] for x in difflib.get_close_matches(n, names, 4, 0.75))
        dicht.update(dict.fromkeys(names[w] for w in n.split() if w in names))
        return f"{n}" + (f"   lijkt op: {', '.join(list(dicht)[:4])}" if dicht else "")

    toon_lijst("Synoniem gebruikt" + (", omgezet naar de hoofdnaam" if koppel else ""), synoniem, lambda k: f"{k[0]} -> {k[1]}")
    toon_lijst("Nieuwe naam, nog geen notitie", nieuw, lijkt)
    toon_lijst("Regel zonder link en zonder bekende naam", tekst, lijkt)
    print(f"\nEngelse naam {'toegevoegd als' if koppel else 'nog geen'} synoniem: {len(engels)}")
    for e, h in engels:
        print(f"  {e} -> {h}")
    print("\nZelf gekozen winkelproducten (aanwijzing voor synoniemen en winkelnamen):")
    p = VAULT / "_Setup" / "Winkelproducten.md"
    for r in p.read_text(encoding="utf-8").splitlines() if p.exists() else []:
        if r.startswith("|") and not r.startswith(("| Ingr", "|--")):
            c = [x.strip() for x in r.strip("|").split("|")]
            print(f"  {c[0]} -> {c[2]} ({c[1]}, {c[5]})")


def cmd_stats() -> None:
    """Overzicht van de vault."""
    recipes   = load_recipes()
    existing  = existing_ingredient_names()

    all_links: list[str] = []
    tried_count = 0
    rated_count = 0
    cuisines: Counter = Counter()
    courses:  Counter = Counter()

    for name, text in recipes.items():
        all_links.extend(extract_wikilinks(text))
        fm_match = FRONTMATTER_RE.match(text)
        if fm_match:
            fm = fm_match.group(1)
            if re.search(r'^tried:\s*true', fm, re.MULTILINE | re.IGNORECASE):
                tried_count += 1
            if re.search(r'^rating:\s*\d', fm, re.MULTILINE):
                rated_count += 1
            m = re.search(r'^cuisine:\s*(.+)', fm, re.MULTILINE)
            if m:
                cuisines[m.group(1).strip()] += 1
            m = re.search(r'^course:\s*(.+)', fm, re.MULTILINE)
            if m:
                courses[m.group(1).strip()] += 1

    link_counts = Counter(l.lower() for l in all_links)
    top5 = link_counts.most_common(5)
    gaps = sum(1 for ing in link_counts if ing not in existing)

    print("-" * 40)
    print(f"  Recepten            {len(recipes):>6}")
    print(f"  Ingrediënt-notes    {len(existing):>6}")
    print(f"  Unieke wikilinks    {len(link_counts):>6}")
    print(f"  Ontbrekende notes   {gaps:>6}")
    print(f"  Al geprobeerd       {tried_count:>6} / {len(recipes)}")
    print(f"  Beoordeeld          {rated_count:>6} / {len(recipes)}")
    print("-" * 40)

    if cuisines:
        print("\n  Keukens:")
        for c, n in cuisines.most_common():
            print(f"    {c:<20} {n}")

    if courses:
        print("\n  Gangen:")
        for c, n in courses.most_common():
            print(f"    {c:<20} {n}")

    if top5:
        print("\n  Meest gebruikte ingrediënten:")
        for ing, cnt in top5:
            print(f"    {ing:<24} {cnt}×")
    print()


def cmd_query(question: str) -> None:
    """Stuur een open vraag naar Claude met de volledige vault als context."""
    recipes = load_recipes()

    vault_context = "\n\n---\n\n".join(
        f"## {name}\n\n{text}" for name, text in recipes.items()
    )

    ing_names = sorted(existing_ingredient_names())

    prompt = f"""Je bent een assistent die helpt bij het analyseren van een persoonlijke receptenvault in Obsidian.

BESCHIKBARE INGREDIËNT-NOTES (bestandsnamen zonder .md):
{', '.join(ing_names)}

RECEPTEN IN DE VAULT:
{vault_context}

VRAAG VAN DE GEBRUIKER:
{question}

Geef een concreet, beknopt antwoord in het Nederlands. Verwijs naar recepten bij naam. Als je nieuwe Obsidian-notes suggereert, gebruik dan [[wikilink]]-notatie."""

    print("Vraag aan Claude...\n")
    antwoord = call_claude(prompt)
    print(antwoord)


# ── Main ──────────────────────────────────────────────────────────────────────

def main() -> None:
    parser = argparse.ArgumentParser(
        description="brain.py — vault-intelligentie voor je Obsidian receptenvault",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Voorbeelden:\n"
            "  python brain.py --gaps\n"
            "  python brain.py --gaps --create\n"
            "  python brain.py --namen --koppel --dagen 8\n"
            "  python brain.py --stats\n"
            '  python brain.py --query "Welke recepten zijn geschikt voor een doordeweekse avond?"\n'
        ),
    )
    parser.add_argument("--gaps",   action="store_true", help="toon ingrediënten zonder note")
    parser.add_argument("--namen",  action="store_true", help="vergelijk ingrediëntnamen met de synoniemen in 02 Ingredients")
    parser.add_argument("--links", action="store_true", help="controleer of links om het hele woord staan")
    parser.add_argument("--tijd", action="store_true", help="geef nieuwe recepten zonder tijdstip een eigen added_at")
    parser.add_argument("--zelf", action="store_true", help="link naar het basisrecept achter onderdelen die zelf een recept zijn")
    parser.add_argument("--beschrijving", action="store_true", help="ingrediëntnotities zonder beschrijving")
    parser.add_argument("--koppel", action="store_true", help="zet bekende synoniemen om naar de hoofdnaam (samen met --namen)")
    parser.add_argument("--dagen",  type=int, default=0, metavar="N", help="losse tekstregels alleen bekijken in recepten van de laatste N dagen (samen met --namen)")
    parser.add_argument("--create", action="store_true", help="maak ontbrekende stubs aan (gebruik samen met --gaps)")
    parser.add_argument("--stats",  action="store_true", help="vault-statistieken")
    parser.add_argument("--query",  metavar="VRAAG",    help="open vraag aan Claude")

    args = parser.parse_args()

    if args.namen:
        cmd_namen(koppel=args.koppel, dagen=args.dagen)
    elif args.links:
        sys.exit(cmd_links())
    elif args.tijd:
        sys.exit(cmd_tijd())
    elif args.zelf:
        cmd_zelf()
    elif args.beschrijving:
        print("\n".join(zonder_beschrijving()) or "Alle ingrediënten hebben een beschrijving en allergenen.")
    elif args.gaps:
        cmd_gaps(create=args.create)
    elif args.stats:
        cmd_stats()
    elif args.query:
        cmd_query(args.query)
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
