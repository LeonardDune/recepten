# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Obsidian vault voor een "Karpathy-style" Second Brain voor recepten en ingrediënten. Taal: Nederlands. Geautomatiseerde capture via de Claude-routine "Recept Monitor"; handmatige capture via de Obsidian Web Clipper browser-extensie.

## Vault Structuur

```
01 Recipes/       ← alle recepten als Markdown notes
02 Ingredients/   ← atomische notes per ingrediënt
04 Templates/     ← Obsidian core-template bestanden
05 Kookbasis/     ← uitleg over technieken, zoals brood bakken
06 Fotos/         ← eigen foto's bij recepten, geplaatst door de weekmenu-app
_Setup/           ← importbestanden (Web Clipper JSON) en Receptfeeds.md
00 Dashboard.md   ← Dataview overzicht
```

`.obsidian/` bevat vault-configuratie — niet handmatig bewerken.

## Properties (Frontmatter) Schema

Elk recept in `01 Recipes/` heeft:

| Property | Type | Voorbeeld |
|---|---|---|
| `title` | text | "Spaghetti Carbonara" |
| `aliases` | list | Andere namen, in elk geval de oorspronkelijke titel van een vertaald recept: "Cheese Enchiladas" |
| `source` | text | URL van het originele recept |
| `date_added` | date | 2026-04-10 |
| `added_at` | datetime | 2026-12-28T20:51:07, Nederlandse tijd, voor elk recept anders |
| `cuisine` | text | italiaans |
| `course` | text | hoofdgerecht |
| `main_ingredient` | text | kip |
| `method` | text | stoven |
| `servings` | number | 4 |
| `time_prep` | text | 15 min |
| `time_cook` | text | 20 min |
| `time_total` | text | 35 min |
| `time_estimated` | checkbox | true (alleen als `time_total` geschat is) |
| `rating` | number | 5 |
| `difficulty` | number | 1 makkelijk, 2 gemiddeld, 3 lastig. Leeg: de app schat het |
| `drink` | text | "Koud pils". Leeg: de app stelt iets voor |
| `image` | text | "06 Fotos/Naam 20261231.jpg" (eigen foto) of het adres van een foto |
| `tried` | checkbox | false |
| `tags` | multitext | recipe, cuisine/italiaans, course/hoofdgerecht |

**Categorieën (`course`)**, precies één per recept: voorgerecht, hoofdgerecht, bijgerecht, nagerecht, brood, taart, cake en gebak, koekjes, cocktail, drankje, hapje, ontbijt en lunch, saus, inmaak, deeg en basis. Verzamelartikelen zonder eigen recept krijgen `artikel`. Soep is `voorgerecht` met de extra tag `soep`. In de tag worden spaties koppeltekens: `course/cake-en-gebak`.

**Tijdstip (`added_at`)**: elk nieuw recept heeft een eigen tijdstip, tot op de seconde, ook als er meer recepten tegelijk worden opgeslagen. De weekmenu-app sorteert daarop bij "Nieuwste eerst". Draai na het schrijven van recepten en vóór de commit `python brain.py --tijd`; dat vult ontbrekende tijdstippen in en haalt dubbele uit elkaar. Schrijf je meer recepten achter elkaar, draai het dan na elk recept. Wijzig een bestaand tijdstip nooit. De GitHub Action `tijdstempels.yml` doet hetzelfde na elke push, voor recepten die van elders komen.

**Dubbelen (`dubbel_van`)**: staat een recept er al (ook in een andere taal of met een net andere titel), maak dan geen tweede note, maar zet de andere titel in `aliases` van het bestaande recept. Bestaat de dubbele note al, zet dan `dubbel_van: "[[Naam van het zichtbare recept]]"` in de frontmatter van de dubbele. Die note blijft bestaan, maar is niet zichtbaar in de weekmenu-app, het dashboard en het weekmenuscript.

**Bron:** elke recept-note heeft onder de titel een regel `**Bron:**`, gelijk aan `source`. Website: `[Naam van de site](url naar het originele recept)`. Boek: titel, auteur en pagina. Niet te achterhalen: `source` leeg en `**Bron:** onbekend`. Zet nooit een link neer die niet bij het recept hoort.

**Onderdelen:** groepeert de bron de ingrediënten per onderdeel (deeg, vulling, saus), neem die indeling dan altijd over, met een kopje per onderdeel: `### Vulling`. Elk ingrediënt staat onder het onderdeel waar het bij hoort, ook als het daardoor vaker voorkomt; tel niets samen. Noemt de receptkaart (`recept` in een opgehaald json-bestand) geen onderdelen, kijk dan in `tekst`. De weekmenu-app toont de kopjes.

Ingrediënten worden als `[[wikilinks]]` geschreven zodat ze linken naar notes in `02 Ingredients/`.

**Links leggen (altijd):**

- Kies de link op betekenis, niet op letters. Lees de zin, bepaal welk ingrediënt bedoeld is en link daarnaar. Champignons zijn geen ham, een slager is geen sla, folie is geen olie, beslag is geen sla.
- Gebruik nooit zoeken en vervangen om links te plaatsen, ook niet op hele woorden.
- De link staat om het hele woord of de hele naam: `[[champignon|champignons]]`, `[[knoflook|knoflookteentjes]]`, `[[rode ui]]`. Nooit `c[[ham]]pignons`, `[[knoflook]]teentjes` of `rode [[ui]]`.
- Is het geen ingrediënt (folie, bebloemd, rijstkoker), dan komt er geen link. Bij twijfel ook niet.
- Na elke wijziging: `python brain.py --links`. Het aantal links midden in een woord moet 0 zijn. Kijk de regels met "nakijken" zelf na.

**Ingrediëntnamen (altijd, ook bij een foto, een clip of een recept uit de chat):**

- Elke notitie in `02 Ingredients/` is één ingrediënt. De bestandsnaam is de hoofdnaam. Andere namen, ook Engelse en andere spellingen, staan in `aliases`.
- Zoek vóór het schrijven van een recept elk ingrediënt op in `02 Ingredients/`: eerst als bestandsnaam, dan in de `aliases` (`grep -ril "cilantro" "02 Ingredients"`). Gevonden: gebruik `[[hoofdnaam]]` of `[[hoofdnaam|andere tekst]]`. Link nooit naar een synoniem.
- Maak alleen een nieuwe notitie als er echt niets past. Naam: Nederlands, enkelvoud als dat gewoon is, kleine letters, zonder bereiding ("ui", niet "gesnipperde ui"). Zet de Engelse naam meteen in `aliases`.
- **Gangbare vervanger:** noemt de bron een gangbare vervanger voor een lastig verkrijgbaar ingrediënt, geef die dan een eigen notitie als hij er nog niet is, en link hem in de ingrediëntenlijst achter het origineel: `450 g [[warqa]] of [[filodeeg]]`. Het origineel staat vooraan. Wijkt de hoeveelheid of de werkwijze af, zet dat in de notities van het recept. Verzin zelf geen vervangers.
- **`## Vervangers`** in de notitie van het originele ingrediënt, vóór `## Eigenschappen`: per vervanger één regel, `- [[filodeeg]]: twee vellen per vel warqa. (Bron: [[naam van het recept]])`. De toelichting mag weg als er niets te melden is; een vervanger zonder eigen notitie staat er zonder link. Alleen wat een bron als vervanger noemt en wat ook buiten dat ene recept klopt, dus geen losse keuzes als "spaghetti of bucatini". Het geldt één kant op. De weekmenu-app toont de regels bij het ingrediënt en in de boodschappenlijst, zonder de bron.
- **Groepen en seizoen:** is een nieuw ingrediënt samengesteld (saus, mix, deeg, vleeswaar), zet het dan bij de juiste groepen in `_Setup/Ingrediëntgroepen.md`, kolom `ook`. Enkelvoudige ingrediënten vallen vanzelf goed door hun FoodEx2-code. Bij verse groente en fruit: vul `season` volgens `_Setup/Seizoenen.md`.
- Houd uit elkaar: chilipoeder en chilipeper, koriander (vers) en ketoembar (gemalen), gember en gemberpoeder. Lombok is iets anders dan rode peper. Rode peper is Spaanse peper. Ketjap zonder toevoeging is ketjap manis. Kokosmeel in een Indonesisch recept is kokosrasp. Garnalen, rauwe garnalen en grote garnalen zijn verschillende producten; garnalen zonder toevoeging zijn Hollandse garnalen. Gamba's (king prawns), langoustines, scampi, rivierkreeft en kreeft zijn elk een eigen ingrediënt, nooit een synoniem van garnalen of van elkaar. Worden garnalen in het gerecht zelf gaar, gebruik dan rauwe garnalen. Crayfish in een West-Afrikaans recept is ebi.
- `engels`: de ene Engelse naam waarmee de app op receptensites zoekt, in enkelvoud en zo gewoon mogelijk (prei: `engels: leek`). Vul hem bij elke nieuwe notitie. Leeg laten als de naam in het Engels hetzelfde is (feta).
- `winkelnaam`: waar de app op zoekt bij de winkel, als dat anders is dan de hoofdnaam (sereh: citroengras).
- `koop_als` en `koop_per`: wat er gekocht wordt als het uit iets anders komt (limoensap: `koop_als: limoen`, `koop_per: 2 el`). Leegmaken zet het uit.
- **Beschrijving en bron:** elke notitie heeft bovenaan `## Beschrijving`, ook een nieuwe. Een of twee zinnen in eigen woorden: wat het is, waar het naar smaakt en waar je op let. Geen reclame, geen gezondheidsclaims, niets wat je niet zeker weet. Daaronder de regel `**Bron:** [FoodEx2 <code>, <officiële naam>](http://data.food.gov.uk/codes/foodtype/id/<code>)` en in de frontmatter `foodex2: <code>`. De weekmenu-app toont beide als je op het ingrediënt tikt.
- FoodEx2 is de officiële voedselindeling van de EU (EFSA). Zoek de code op de Engelse naam: `grep -i "lemongrass" "_Setup/FoodEx2-codes.csv"`. Staat het ingrediënt er zelf niet in, neem dan de groep waar het onder valt en zet ` (bredere groep)` achter de link. Past er niets, laat de bronregel dan weg. Verzin nooit een code. Codes die niet in de lijst staan, hebben vaak geen pagina.
- **Allergenen**, ook bij elke nieuwe notitie: `allergenen: [soja]` zit er altijd in, `allergenen_etiket: [gluten]` kan erin zitten en hangt van het merk af. Geen allergenen: `allergenen: []`. Alleen deze veertien: gluten, schaaldieren, ei, vis, pinda, soja, melk, noten, selderij, mosterd, sesam, sulfiet, lupine, weekdieren. Bij twijfel in `allergenen_etiket`, nooit weglaten. Weet je het niet, laat `allergenen` dan leeg: de app meldt dan dat het niet is nagekeken. Pijnboompitten staan niet in de wettelijke notenlijst en staan daarom bij het etiket; kemirinoten en kenari tellen uit voorzorg als noten.
- `python brain.py --beschrijving` laat zien welke notities nog geen beschrijving of allergenen hebben.
- `geen_ingredient: true`: bakpapier en dergelijke. Komt niet op de boodschappenlijst.
- `python brain.py --namen` laat nieuwe en dubbele namen zien, `--koppel` zet synoniemen om naar de hoofdnaam.

**Engelstalige recepten:** vertaal alles naar het Nederlands: titel, ingrediënten, bereiding en notities. Bewaar de Engelse naam van een ingrediënt als synoniem in de ingrediëntnotitie, als hij daar nog niet staat. Zet de oorspronkelijke titel van het recept altijd letterlijk in `aliases` van het recept; de weekmenu-app zoekt daar ook op. Reken maten om met `_Setup/Maten omrekenen.md` en kijk eerst of het recept Amerikaans of Brits is.

## Kookbasis

Notities in `05 Kookbasis/` leggen een techniek uit, in eigen woorden en met een regel `**Bron:**`. Ze staan niet tussen de recepten. De weekmenu-app toont ze in het tabblad Recepten, onder de knop "Basis".

- Frontmatter: `title`, `onderwerp` (de groep in de app, zoals `brood`), `volgorde` (nummer binnen de groep), `kort` (één regel voor in de lijst) en `bij`: bij welke recepten de uitleg staat. Mogelijk zijn `course/brood`, `method/wokken`, `main/kip` en `ingredient/santen` (de hoofdnaam uit `02 Ingredients/`). Met ` + ` moeten ze allebei kloppen: `method/stoven + main/rund`. De app toont hoogstens vier stukken op deze manier; een `[[verwijzing]]` in het recept zelf komt altijd mee.
- Opmaak: kopjes met `##`, gewone alinea's en lijstjes met `-`. Verwijs met `[[naam]]` naar een recept of een andere uitleg. Geen tabellen of afbeeldingen, die toont de app niet.
- De app verwijst op naam naar stukken uit `05 Kookbasis/`, vooral uit de groep `waarom het werkt`. Hernoem of verwijder ze dus niet; de tekst aanpassen mag wel.
- Een basisrecept (deeg, room, cake) is geen uitleg maar een gewoon recept, met `course: deeg en basis`, `brood` of `cake en gebak`.
- **Onderdelen die zelf een recept zijn** (pizzadeeg, pico de gallo, bouillon, een kruidenmengsel), bij elk nieuw recept:
  1. Kijk in de notitie van het ingrediënt of `zelf_maken` is gevuld. Zo ja: klaar, dan doet stap 5 de rest. Maak nooit een tweede basisrecept.
  2. Staat er al een passend recept in de vault, zet dat dan onder `zelf_maken`: `  - "[[Pizzadeeg, basisrecept]]"`. Meer recepten mag, het beste bovenaan.
  3. Anders: zet een rij in `## Basisrecepten gezocht` in `_Setup/Receptfeeds.md`, status `open`, met de site van het hoofdrecept vooraan en daarna een paar sites die bij de keuken passen. De GitHub Action zoekt en legt de vondst in `Binnengekomen/basis-<onderdeel>.json` (`soort: basis`). Meestal staat die er een paar minuten na de push, anders de volgende avond. Kies uit `gevonden` het recept dat echt alleen het onderdeel maakt. Schrijf het uit als gewoon recept met de titel `<Naam>, basisrecept` (nooit dezelfde naam als de ingrediëntnotitie), vul `zelf_maken`, zet de naam in de kolom status en verwijder het json-bestand.
  4. Is `gevonden` leeg of past er niets, probeer dan één keer andere zoekwoorden of sites. Lukt ook dat niet, schrijf het basisrecept dan uit eigen kennis. Zet dan `source` leeg, `**Bron:** geen, door Claude uit eigen kennis geschreven en niet nagekookt` en als eerste regel onder de titel `> Let op: dit recept komt niet van een website of uit een boek.` Meld het ook in het verslag.
  5. Draai `python brain.py --zelf`. Dat zet in elk hoofdrecept achter de regel `([[Pizzadeeg, basisrecept|zelf maken]])`. De app toont de link bij het ingrediënt. Staat het basisrecept ook op het weekmenu, dan haalt de app het onderdeel van de boodschappenlijst.
  Niet voor wat je normaal kant-en-klaar koopt en thuis zelden maakt: ketjap, sojasaus, mosterd, ketchup, gedroogde pasta, kaas om te raspen, vleeswaar.
- Verwijst een recept naar een basisrecept (een portie vlaaideeg), en is er geen ingrediënt met `zelf_maken` voor, neem de ingrediënten daarvan dan over onder een eigen kopje, zodat de boodschappenlijst klopt. Zet in de bereiding een link naar het basisrecept.

## Dataview Queries

Het `00 Dashboard.md` vereist de [Dataview](https://github.com/blacksmithgu/obsidian-dataview) community plugin. Ingrediënt-notes gebruiken ook Dataview voor backlink-overzichten.

## Web Clipper Setup

1. Installeer de [Obsidian Web Clipper](https://obsidian.md/clipper) browser-extensie.
2. Importeer `_Setup/Web Clipper - Recept.json` als template in de extensie.
3. De template activeert automatisch op geconfigureerde receptsites (culy.nl, allerhande.nl, etc.).

## Synchronisatie-architectuur

```
Claude-routine "Recept Monitor" (cloud)
  └─→ GitHub private repo (bridge)
        └─→ Obsidian Git plugin (pull bij opstarten)
              └─→ Lokale vault op laptop
```

De routine schrijft **niet** direct naar de laptop. GitHub fungeert als tussenlaag.

## Recept Monitor (routine)

Elke avond verwerkt de routine ook de bestanden `basis-*.json`, zie Kookbasis.

Elke avond haalt de routine "Recept Monitor" nieuwe recepten op van de sites in `_Setup/Receptfeeds.md` en zet ze volgens de regels in dit bestand in `01 Recipes/`. Hij vervangt de n8n-workflow met dezelfde naam. Die workflow plaatste links met zoeken en vervangen op letters (`safeLinkify`) en was zo de oorzaak van `c[[ham]]pignons`. Zet hem niet weer aan.

- Site erbij of eraf: tabel in `_Setup/Receptfeeds.md`.
- Overgeslagen links staan onderaan datzelfde bestand.
- Commitbericht bij nieuwe recepten, ook buiten de routine: `recept: ` en dan alle titels met een komma ertussen, het laatst gemaakte recept achteraan.
- De routine opent zelf geen websites, want daar vraagt een cloudtaak toestemming voor. De GitHub Action `.github/workflows/receptfeeds.yml` draait `_Setup/feeds_ophalen.py` drie keer per dag, om 06:17, 12:17 en 18:17 (zomertijd: een uur later). Drie keer, omdat GitHub geplande runs soms uren te laat start. Die bekijkt de feeds en haalt alleen receptpagina's op die nog niet in de vault staan.
- Een site zonder feed: zet de paginalijst (sitemap) in de tabel, met achter `#` de rubrieken die meedoen. `#eigen` achter een feed: alleen links naar die site zelf. `#slugs=/pad/` achter een overzichtspagina: de recepten uit de gegevens op die pagina. `_Setup/feeds_gezien.json` onthoudt welke pagina's al bekeken zijn.
- Een archief dat elke dag een paar oudere recepten levert, los van de datum: tabel `## Archieven` in `_Setup/Receptfeeds.md`, met het aantal per dag.
- **Zoeken vanuit de app:** in de weekmenu-app zoekt Renzo onder "In huis" naar recepten met wat op moet. De sites staan in de tabel `## Zoeken` in `_Setup/Receptfeeds.md`. Wat hij kiest, zet de app meteen als notitie in `01 Recipes/`, met `voorlopig: true` en nog in de taal van de site. De pagina staat dan als json in `Binnengekomen/`, met `soort: app` en in `notitie` de naam van die notitie.
- **Een notitie met `voorlopig: true` afmaken:** werk de bestaande notitie bij volgens alle regels hierboven (vertalen, omrekenen, onderdelen, links, eigen woorden, categorie en keuken). Maak geen tweede notitie en sla het recept nooit over: hij heeft het zelf gekozen. Houd de bestandsnaam, `source`, `date_added`, `added_at`, `rating`, `tried` en zijn eigen notities, want weekmenu's verwijzen naar de bestandsnaam. Zet de Nederlandse titel in `title`, houd de oorspronkelijke in `aliases`, en haal `voorlopig` en de regel "Voorlopige versie ..." weg. Bestaat hetzelfde gerecht al, laat ze dan allebei staan en meld het in het verslag.
- Opgehaalde pagina's staan in `_Setup/Binnengekomen/`, met `overzicht.json` erbij. De routine verwijdert een bestand zodra het verwerkt of overgeslagen is.

## Laptop Sync: Obsidian Git

Installeer de [Obsidian Git](https://github.com/denolehov/obsidian-git) community plugin en zet in de instellingen:

- **Pull updates on startup**: aan
- **Vault backup interval**: 30 of 60 minuten
- **Push on backup**: aan

Zo haalt Obsidian bij elke start automatisch nieuwe recepten van GitHub binnen, en worden lokale wijzigingen teruggestuurd.

## Windows Startup Script

`_Setup/start-obsidian.bat` — voer eerst een `git pull` uit en start daarna Obsidian. Kopieer naar de Windows opstartmap (`Win+R` → `shell:startup`) voor volledig automatische sync bij pc-start.

## Foto-input via Claude Code (iPhone)

Als een foto van een recept wordt gedeeld (zonder andere context, of met alleen een korte instructie zoals "zet dit in de vault"), verwerk die dan automatisch naar een nieuwe note in `01 Recipes/`.

### Werkwijze

1. **Lees de foto** — extraheer titel, ingrediënten, bereidingsstappen, porties en tijden.

2. **Vertaal alles naar Nederlands**: titel, ingrediënten, bereiding én notities. Geen enkel veld in een andere taal laten staan.

3. **Zet maten om naar het metrische stelsel**:
   - Gebruik `_Setup/Maten omrekenen.md`. Daar staan de Amerikaanse en de Britse waarden, cup naar gram per ingrediënt, oventemperaturen en hoe je afrondt.

4. **Maak de note aan** conform `04 Templates/Recept Template.md`:
   - `title`: vertaalde Nederlandse titel
   - `aliases`: de oorspronkelijke titel, letterlijk zoals op de foto, als het recept vertaald is
   - `source`: naam van boek of tijdschrift als zichtbaar in de foto, anders leeg
   - `date_added`: vandaag; `added_at`: zet `python brain.py --tijd`
   - `cuisine` / `course`: bepaal zelf op basis van het gerecht (lowercase); `course` alleen uit de lijst categorieën hierboven
   - `main_ingredient` / `method`: hoofdingrediënt en kookmethode, bepaal zelf (lowercase); gebruik waarden die al in de vault voorkomen
   - `time_total`: ontbreekt de tijd in de bron, schat hem dan en zet `time_estimated: true`
   - `rating`: altijd leeg laten
   - `tried`: altijd false
   - `tags`: `recipe`, `cuisine/<cuisine>`, `course/<course>`
   - Ingrediënten als `[[wikilinks]]` (enkelvoud, lowercase), hoeveelheden in metrisch

5. **Bestandsnaam**: de vertaalde titel gevolgd door `.md`. Ongeldige tekens (`: / \ * ? " < > |`) vervangen door een spatie.

6. **Stub-notes**: volg de regels bij Ingrediëntnamen hierboven. Maak alleen een note aan in `02 Ingredients/` als het ingrediënt ook niet als synoniem bestaat, conform `04 Templates/Ingrediënt Template.md`.

7. **Bevestig** na het schrijven: bestandsnaam van het recept + lijst van nieuw aangemaakte ingrediënt-notes.

### Voorbeeld-trigger

> *[foto bijgevoegd]* — geen verdere tekst, of: "Zet dit recept in de vault."

## Weekmenu Generator

Wekelijks weekschema (5 diners) + boodschappenlijst, gegenereerd via de Claude API.

### Bestanden

| Bestand | Doel |
|---|---|
| `_Setup/weekmenu_generator.py` | Hoofdscript — leest vault, roept Claude aan, schrijft notes |
| `_Setup/weekmenu.bat` | Wrapper voor Windows Taakplanner |
| `_Setup/weekmenu_taak_registreren.ps1` | Éénmalig registreren als geplande taak (als Administrator) |
| `_Setup/anthropic-api-key.txt` | Anthropic API key (valt terug op `ANTHROPIC_API_KEY` env-variabele) |
| `03 Weekly Plans/` | Output-map: weekschema's en boodschappenlijsten |
| `03 Weekly Plans/_Voorkeuren.md` | Algemene én week-specifieke voorkeuren |

### Gebruik

```bash
# Komende week (standaard)
python _Setup/weekmenu_generator.py

# Specifieke week
python _Setup/weekmenu_generator.py --week 2026-W22

# Met week-specifieke voorkeur (overschrijft _Voorkeuren.md)
python _Setup/weekmenu_generator.py --week-voorkeur "graag Aziatisch deze week"
```

Vereist: `pip install anthropic`

### Automatisch draaien (Windows Taakplanner)

De taak draait elke vrijdag om 08:00 en genereert het menu voor de komende week.

1. Voer `weekmenu_taak_registreren.ps1` éénmalig uit als Administrator.
2. Controleer via `taskschd.msc` → zoek op "Obsidian Weekmenu Generator".
3. Log staat in `_Setup/weekmenu_log.txt`.

### Output-structuur

Per week worden twee notes aangemaakt in `03 Weekly Plans/`:

- **`Week YYYY-Www.md`** — weekoverzicht per dag (hoofdgerecht, bijgerechten, dessert, beoordelingsvelden)
- **`Week YYYY-Www Boodschappen.md`** — gecategoriseerde boodschappenlijst met checkboxes en wikilinks naar `02 Ingredients/`

### Logica

- **3 simpele** diners (≤ 35 min, alleen hoofdgerecht) op ma/di/do
- **2 uitgebreide** diners (hoofdgerecht + bijgerecht, optioneel dessert) op wo/vr
- Recepten uit de afgelopen 8 weken worden overgeslagen
- Beoordelingen uit eerdere weekplannen wegen mee bij de selectie
- Niet meer dan 2× dezelfde keuken per week
- Week-specifieke voorkeuren staan als `## YYYY-Www`-sectie in `_Voorkeuren.md`

## Bestanden van de weekmenu-app

- `difficulty`, `drink` en `image` zijn keuzes van Renzo in de app. Vul ze bij nieuwe recepten niet in en wijzig ze niet.
- Een notitie die begint met `Gemaakt op 30 december 2026:` is zijn opmerking na het koken. Laat die letterlijk staan; de app zoekt op dat begin.
- De cijfers per keuken in `03 Weekly Plans/_Voorkeuren.md` zijn ook in de app te wijzigen (Voorkeuren, Altijd). De app past alleen het cijfer aan of zet er een keuken bij.
- In de boodschappenlijst staat achter een regel onder "Nog in huis?" soms `, moet op` of `, gekocht in week 53`. Dat schrijft de app; laat het staan.
- `_Setup/Weekmenu-instellingen.json` is een reservekopie uit de app. Niet met de hand wijzigen, de app overschrijft hem.
- `**Restje:** rendang (2 porties)` onder een dag in een weekplan is een restje. Er horen geen boodschappen bij.

## Vereiste Community Plugins

| Plugin | Doel |
|---|---|
| [Dataview](https://github.com/blacksmithgu/obsidian-dataview) | Dashboard queries |
| [Obsidian Git](https://github.com/denolehov/obsidian-git) | Automatische sync met GitHub |
