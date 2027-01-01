# Receptfeeds

De routine "Recept Monitor" leest dit bestand elke avond. Een site erbij of eraf: pas de tabel aan. Zet bij `aan` nee om een site over te slaan.

| site | feed | aan | opmerking |
|---|---|---|---|
| Smitten Kitchen | http://feeds.feedburner.com/smittenkitchen | ja | smittenkitchen.com/feed/ stuurt hiernaar door |
| Saveur | https://www.saveur.com/feed/ | ja | ook artikelen; recept staat vaak volledig in de feed |
| The Pasta Project | https://www.the-pasta-project.com/feed/ | ja | |
| Italian Food Forever | https://italianfoodforever.com/feed/ | ja | ook artikelen |
| China Sichuan Food | https://www.chinasichuanfood.com/feed/ | ja | porties en tijden ontbreken soms |
| Spanish Sabores | https://spanishsabores.com/all-recipes/feed/ | ja | feed bevatte op 27-12-2026 niets nieuwer dan januari 2025 |
| Isabel Eats | https://www.isabeleats.com/feed | ja | Mexicaans |
| Muy Bueno | https://muybuenoblog.com/feed/ | ja | Mexicaans |
| Spain on a Fork | https://spainonafork.com/feed/ | ja | Spaans; maten deels metrisch |
| Chef Lola's Kitchen | https://cheflolaskitchen.com/feed/ | ja | Nigeriaans; ook lijstjes |
| Immaculate Bites | https://www.africanbites.com/feed/ | ja | vooral Afrikaans, Caribisch en Amerikaans; alle keukens doen mee |
| Eat with Afia | https://eatwithafia.com/feed/ | ja | Ghanees en Nigeriaans |
| The Mediterranean Dish | https://www.themediterraneandish.com/feed/ | ja | mediterraan; lange feed, zo nodig verder lezen met offset |
| Ozlem's Turkish Table | https://ozlemsturkishtable.com/feed/ | ja | Turks |
| Mia Kouppa | https://www.miakouppa.com/feed/ | ja | Grieks; lange feed |
| Salima's Kitchen | https://salimaskitchen.com/feed/ | ja | Cubaans, Puerto Ricaans en Marokkaans |
| Laylita's Recipes | https://www.laylita.com/recipes/feed/ | ja | vooral Ecuadoriaans en Zuid-Amerikaans; alle keukens doen mee |
| My Colombian Recipes | https://www.mycolombianrecipes.com/feed/ | ja | Colombiaans; feed op 27-12-2026 nog niet getest |
| Pilar's Chilean Food & Garden | https://www.chileanfoodandgarden.com/feed/ | ja | Chileens; feed op 27-12-2026 nog niet getest |
| Rutger Bakt | https://rutgerbakt.nl/sitemap-recepten.xml#brood,taart,gebak,cake,koek,friandise,bladerdeeg,basisrecepten,sinterklaas,kerst,oud-en-nieuw,paas | ja | Nederlands; geen feed, daarom de paginalijst met achter # de rubrieken; hartige kerst- en feestgerechten overslaan |
| Weekend Bakery | https://www.weekendbakery.com/feed/ | ja | brood; staat een recept er in het Nederlands en in het Engels, neem dan alleen het Nederlandse; artikelen overslaan |
| Pati Jinich | https://patijinich.com/feed/#eigen | ja | Mexicaans; ook nieuws en persberichten, die overslaan; #eigen: alleen links naar haar eigen site |
| Dagelijkse Kost | https://dagelijksekost.vrt.be/gerechten#slugs=/gerechten/ | ja | Vlaams, van Jeroen Meus; geen feed, daarom het overzicht van de week; bron noemen als Dagelijkse Kost |
| Culy | https://www.culy.nl/recepten/feed/ | nee | geblokkeerd voor Claude; zelf clippen |
| BBC Good Food | https://www.bbcgoodfood.com/recipes/feed/atom | nee | geblokkeerd voor Claude; zelf clippen |

## Regels

- Uit de feeds alleen items van de laatste 10 dagen (publicatiedatum in de feed). Dit geldt niet voor Archieven en Klassiekers.
- Alleen een pagina met één recept. Artikelen, lijstjes en productkeuzes: overslaan.
- Alle keukens zijn welkom, ook nieuwe. Sla een recept nooit over om de keuken.
- Hoogstens 10 recepten per keer, de oudste eerst. De rest komt de volgende avond.
- Gebruik voor `cuisine` een naam die de weekmenu-app kent, zoals marokkaans, nigeriaans, ghanees, senegalees, keniaans, ethiopisch, tunesisch, zuid-afrikaans, ecuadoriaans, colombiaans, chileens, peruaans, argentijns, braziliaans, venezolaans, cubaans, puerto ricaans, spaans, turks, grieks. Past er niets, gebruik dan afrikaans, caraibisch, mediterraans of amerikaans, of de naam van de nieuwe keuken in kleine letters.
- Een link die hieronder staat of al `source` is van een recept, wordt niet opnieuw gelezen.

## Archieven

Sites waarvan elke avond een paar oudere recepten meekomen, bovenop de nieuwe recepten en de klassiekers. In de json-bestanden is `soort` dan `archief`. De publicatiedatum telt niet mee. Verwerk ze zoals een gewoon recept: de link komt in `source` te staan, of bij Overgeslagen links, en wordt daarna niet meer opgehaald. Is het archief op, dan komt er vanzelf niets meer. `per dag` is het aantal; `{n}` in het overzicht is het bladzijdenummer, vanaf 1; `pad` is het begin van de receptlinks.

| site | overzicht | pad | per dag | aan | opmerking |
|---|---|---|---|---|---|
| Koken met Van Boven, VPRO | https://www.vpro.nl/koken-met-van-boven/artikelen/contenttype/recept?page={n} | /koken-met-van-boven/artikelen/recept- | 2 | ja | Yvette van Boven en gasten; bron noemen als Koken met Van Boven, VPRO; ontbreken tijd of personen, schat ze en zet dat in de notities |

## Zoeken

Sites waar de weekmenu-app zoekt als je in "In huis" of bij het kiezen van een gerecht op "Zoek op receptensites" tikt. `zoek`: de zoekfunctie van de site, met `{q}` als zoekwoord. `lijst`: de openbare paginalijst of een overzicht met `{n}` als bladzijde; achter `#` het begin van de receptlinks. Sites die zoeken in robots.txt verbieden, staan op `lijst`: daar telt alleen het ingrediënt in de titel. `taal` bepaalt of de app zoekt op de hoofdnaam van het ingrediënt of op `engels`. Zet `aan` op nee om een site over te slaan. `keuken`: de keukens waar de site zich op richt, met komma's; zoek je bij een hoofdgerecht uit een andere keuken, dan doet de site niet mee. Leeg betekent van alles.

Niet mogelijk: Spanish Sabores, Culy en BBC Good Food (geblokkeerd) en Weekend Bakery (geen leesbare receptgegevens).

| site | manier | adres | taal | aan | opmerking | keuken |
|---|---|---|---|---|---|---|
| Smitten Kitchen | zoek | https://smittenkitchen.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja |  |  |
| The Pasta Project | zoek | https://www.the-pasta-project.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja |  | Italiaans |
| Isabel Eats | zoek | https://www.isabeleats.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | Mexicaans | Mexicaans |
| Muy Bueno | zoek | https://muybuenoblog.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | Mexicaans | Mexicaans |
| Pati Jinich | zoek | https://patijinich.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | Mexicaans | Mexicaans |
| Spain on a Fork | zoek | https://spainonafork.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | Spaans | Spaans |
| Immaculate Bites | zoek | https://www.africanbites.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | Afrikaans en Caribisch | Afrikaans, Nigeriaans, Caraibisch, Jamaicaans, Amerikaans |
| Eat with Afia | zoek | https://eatwithafia.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | Ghanees en Nigeriaans; laat soms alleen browsers toe | Ghanees, Nigeriaans |
| My Active Kitchen | zoek | https://www.myactivekitchen.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | Nigeriaans | Nigeriaans |
| The Mediterranean Dish | zoek | https://www.themediterraneandish.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | mediterraan | Mediterraans, Grieks, Italiaans, Spaans, Marokkaans, Libanees, Turks, Midden-Oosters |
| Ozlem's Turkish Table | zoek | https://ozlemsturkishtable.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | Turks | Turks |
| Mia Kouppa | zoek | https://miakouppa.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | Grieks | Grieks |
| Taste of Maroc | zoek | https://tasteofmaroc.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | Marokkaans | Marokkaans |
| Pilar's Chilean Food & Garden | zoek | https://www.chileanfoodandgarden.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | Chileens | Chileens |
| The Perfect Loaf | zoek | https://www.theperfectloaf.com/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | zuurdesem |  |
| Revolution Fermentation | zoek | https://revolutionfermentation.com/en/wp-json/wp/v2/search?search={q}&per_page=8&subtype=any&_fields=title,url | en | ja | fermenteren; laat soms alleen browsers toe |  |
| Dagelijkse Kost | lijst | https://dagelijksekost.vrt.be/api/sitemaps/recipes/0/sitemap.xml | nl | ja | Vlaams |  |
| Koken met Van Boven, VPRO | lijst | https://www.vpro.nl/koken-met-van-boven/artikelen/contenttype/recept?page={n}#/koken-met-van-boven/artikelen/recept- | nl | ja |  |  |
| Rutger Bakt | lijst | https://rutgerbakt.nl/sitemap-recepten.xml | nl | ja | bakken |  |
| Italian Food Forever | lijst | https://italianfoodforever.com/sitemap_index.xml | en | ja | Italiaans | Italiaans |
| China Sichuan Food | lijst | https://www.chinasichuanfood.com/sitemap_index.xml | en | ja | Chinees | Chinees |
| Chef Lola's Kitchen | lijst | https://cheflolaskitchen.com/sitemap_index.xml | en | ja | Nigeriaans | Nigeriaans |
| Salima's Kitchen | lijst | https://salimaskitchen.com/sitemap_index.xml | en | ja | Cubaans, Puerto Ricaans en Marokkaans | Cubaans, Puerto Ricaans, Marokkaans |
| Laylita's Recipes | lijst | https://www.laylita.com/recipes/sitemap_index.xml | en | ja | Ecuadoriaans | Ecuadoriaans, Peruaans, Colombiaans, Argentijns, Mexicaans |
| My Colombian Recipes | lijst | https://www.mycolombianrecipes.com/sitemap_index.xml | en | ja | Colombiaans | Colombiaans |
| Saveur | lijst | https://www.saveur.com/sitemap_index.xml | en | ja |  |  |

## Basisrecepten gezocht

Onderdelen waarvoor nog een eigen recept nodig is. `_Setup/basis_ophalen.py` zoekt op de sites in deze volgorde en legt de vondst in `Binnengekomen/basis-<onderdeel>.json`. Zet de site van het hoofdrecept vooraan. Een rechtstreekse link mag ook in de kolom sites. Status: `open`, of de naam van het basisrecept dat het geworden is.

| onderdeel | zoekwoorden | sites | status |
|---|---|---|---|
| pico de gallo | pico de gallo | Pati Jinich, Isabel Eats, Muy Bueno | Pico de gallo, basisrecept |
| pizzadeeg | pizza dough | Italian Food Forever, The Mediterranean Dish | Pizzadeeg, basisrecept |
| guacamole | guacamole | Isabel Eats, Pati Jinich | Guacamole, basisrecept |
| refried beans | refried black beans;refried beans | Pati Jinich, Isabel Eats | Refried beans, basisrecept |
| maïstortilla | corn tortillas | Pati Jinich, Isabel Eats, Muy Bueno | Maïstortilla's, basisrecept |
| bloemtortilla | flour tortillas | Pati Jinich, Isabel Eats, Muy Bueno | Bloemtortilla's, basisrecept |
| crema | mexican crema;crema | Isabel Eats, Muy Bueno, Pati Jinich | Mexicaanse crema, basisrecept |
| chipotlepepers in adobosaus | chipotles in adobo;chipotle adobo;adobo sauce | Isabel Eats, Pati Jinich, Muy Bueno | Chipotlepepers in adobosaus, basisrecept |
| tacokruiden | taco seasoning | Immaculate Bites, Isabel Eats | Tacokruiden, basisrecept |
| cajunkruiden | cajun spice;cajun | Immaculate Bites, www.chilipeppermadness.com | Creools en cajunkruidenmengsel, basisrecept |
| creoolse kruiden | creole seasoning | Immaculate Bites | Creools en cajunkruidenmengsel, basisrecept |
| italiaanse kruiden | italian seasoning | Immaculate Bites, The Mediterranean Dish | Italiaanse kruiden, basisrecept |
| banga-kruiden | banga-kruiden | https://africanfoods.co.uk/banga_spice_mix.html | Banga-kruiden, basisrecept |
| pepper soup-kruiden | pepper soup-kruiden | https://eatwithafia.com/mushroom-pepper-soup/ | Pepper soup-kruiden, basisrecept |
| garam masala | garam masala | https://www.npr.org/2011/04/27/135761935/garam-masala, https://www.vegrecipesofindia.com/garam-masala-recipe/ | Garam masala, basisrecept |
| ras el hanout | ras el hanout | Taste of Maroc | Ras el hanout, basisrecept |
| 5-kruidenpoeder | kruidenpoeder;five spice;5-spices | pisangsusu.com, China Sichuan Food | Vijfkruidenpoeder, basisrecept |
| chili-limoen kruidenmix | chili lime seasoning;tajin | Isabel Eats, Muy Bueno | Chili-limoenkruiden, basisrecept |
| pesto | pesto genovese;basil pesto;pesto | Italian Food Forever, The Pasta Project, The Mediterranean Dish | Basilicumpesto, basisrecept |
| mayonaise | mayonaise | Dagelijkse Kost, Spain on a Fork | Mayonaise, basisrecept |
| harissa | harissa | Taste of Maroc, The Mediterranean Dish | Harissa, basisrecept |
| chili-olie | chili oil | China Sichuan Food | Chinese chili-olie, basisrecept |
| rode thaise currypasta | red curry paste | hot-thai-kitchen.com, www.recipetineats.com | Rode Thaise currypasta, basisrecept |
| dulce de leche | dulce de leche | Laylita's Recipes | Dulce de leche, basisrecept |
| kippenbouillon | kippenbouillon;chicken stock;chicken broth | Dagelijkse Kost, Smitten Kitchen, Immaculate Bites | Kippenbouillon, basisrecept |
| groentebouillon | groentebouillon;vegetable broth;vegetable stock | Dagelijkse Kost, The Mediterranean Dish, Smitten Kitchen | Groentebouillon, basisrecept |
| runderbouillon | beef broth;beef stock;runderbouillon | My Active Kitchen, Immaculate Bites, Dagelijkse Kost | Runderbouillon, basisrecept |
| visbouillon | visbouillon;visfumet;fish stock | Dagelijkse Kost, The Mediterranean Dish, Immaculate Bites | Visbouillon, basisrecept |
| garnalenbouillon | shrimp stock | Saveur, Immaculate Bites | Garnalenbouillon, basisrecept |
| smen | smen | https://www.npr.org/sections/thesalt/2014/10/09/353510171/smen-is-moroccos-funky-fermented-butter-that-lasts-for-years, https://www.linsfood.com/?p=17800 | Smen, basisrecept |
| ghee | ghee | The Mediterranean Dish, Immaculate Bites | Ghee, basisrecept |
| gezouten eidooiers | salted duck egg;salted egg | China Sichuan Food | Gezouten eendeneieren, basisrecept |
| warqa | warqa | https://www.amourdecuisine.fr/en/article-homemade-brick-pastry-sheets-spring-rolls-wrapper.html | Warqa, basisrecept |
| msemen | msemen | Taste of Maroc | Msemen, basisrecept |
| rotibrood | roti | pisangsusu.com, Immaculate Bites | Paratha roti, basisrecept |
| naan | naan | www.indianhealthyrecipes.com, www.recipetineats.com | Naan, basisrecept |
| flatbread | flatbread | The Mediterranean Dish, Ozlem's Turkish Table | Flatbread met yoghurt, basisrecept |
| hamburgerbroodjes | hamburgerbroodjes;hamburger buns;burger buns | Rutger Bakt, Dagelijkse Kost, Immaculate Bites | Hamburgerbroodjes, basisrecept |
| hotdogbroodjes | hotdogbroodjes;hot dog buns | Rutger Bakt, Immaculate Bites | Hamburgerbroodjes, basisrecept |
| melomakarona | melomakarona | https://miakouppa.com/melomakarona-%ce%bc%ce%b5%ce%bb%ce%bf%ce%bc%ce%b1%ce%ba%ce%ac%cf%81%ce%bf%ce%bd%ce%b1/ | Melomakarona, basisrecept |
| ingelegde rode uien | pickled red onions | Isabel Eats, Muy Bueno | Ingelegde rode uien, basisrecept |
| ingelegde mosterdgroente | pickled mustard | China Sichuan Food | Ingelegde mosterdgroente, basisrecept |
| knoflookboter | garlic butter | Immaculate Bites | Knoflookboter, basisrecept |
| hot honey | hot honey | https://www.chilipeppermadness.com/recipes/hot-honey/ | Hot honey, basisrecept |
| lasagnevellen | fresh egg pasta | https://www.the-pasta-project.com/homemade-tagliatelle-pasta-recipe/ | Verse eierpasta, basisrecept |
| achiotepasta | achiote paste;recado rojo | www.mexicoinmykitchen.com, www.chilipeppermadness.com | Achiotepasta, basisrecept |
| cranberrysaus | cranberry sauce | Immaculate Bites, Smitten Kitchen | Cranberrysaus, basisrecept |
| aardappelkroketten | aardappelkroketten;kroketten | Dagelijkse Kost | Aardappelkroketten, basisrecept |
| zoete aardappelfriet | sweet potato fries | Immaculate Bites, The Mediterranean Dish | Zoete-aardappelfriet uit de oven, basisrecept |
| dashi | dashi | https://www.justonecookbook.com/how-to-make-dashi-jiru/ | Kombu-dashi, basisrecept |
| lange vinger | lange vingers;savoiardi;ladyfingers | Rutger Bakt, Italian Food Forever | Lange vingers, basisrecept |
| ricotta | homemade ricotta;ricotta | Italian Food Forever, The Mediterranean Dish | Ricotta, basisrecept |
| balsamico crème | balsamic glaze;balsamic reduction | The Mediterranean Dish, Italian Food Forever | Balsamicocrème, basisrecept |
| gebakken uitjes | bawang goreng;gebakken uitjes;fried shallots | pisangsusu.com, hot-thai-kitchen.com | Gebakken uitjes, basisrecept |
| gemengde specerijen | gemengde specerijen | https://www.biggerbolderbaking.com/homemade-mixed-spice/ | Gemengde specerijen, basisrecept |

## Klassiekers

Traditionele gerechten uit archieven, los van de datum. Elke avond worden de eerste twee met status `open` verwerkt, bovenop de nieuwe recepten. Daarna wordt de status de naam van de notitie, of `overgeslagen: reden`. Een gerecht erbij: zet een regel onderaan.

| gerecht | keuken | link | status |
|---|---|---|---|
| Harira | marokkaans | zoek op https://tasteofmaroc.com/category/moroccan-food/moroccan-recipes/moroccan-soups/ | Harira, Marokkaanse soep met linzen en kikkererwten |
| Ofada stew | nigeriaans | zoek op https://www.myactivekitchen.com/category/nigerian-soup-recipes/ | Ofada stew, Nigeriaanse stoof van rode paprika |
| Ecuadoriaanse visceviche | ecuadoriaans | zoek op https://www.laylita.com/recipes/ | Ceviche de pescado, Ecuadoriaanse visceviche |
| Kip rfissa | marokkaans | zoek op https://tasteofmaroc.com/category/moroccan-food/moroccan-recipes/moroccan-chicken-and-poultry/ | Kip rfissa, Marokkaanse kip met linzen en msemen |
| Banga soup | nigeriaans | zoek op https://www.myactivekitchen.com/category/nigerian-soup-recipes/ | Banga soup, Nigeriaanse palmvruchtensoep met meerval |
| Ají criollo | ecuadoriaans | https://www.laylita.com/recipes/aji-criollo-or-hot-sauce/ | Ají criollo, Ecuadoriaanse hete saus |
| Bastilla met zeevruchten | marokkaans | https://tasteofmaroc.com/moroccan-seafood-bastilla-recipe/ | Bastilla met zeevruchten, Marokkaanse hartige taart |
| Catfish pepper soup | nigeriaans | https://www.myactivekitchen.com/catfish-pepper-soup-6/ | Catfish pepper soup, Nigeriaanse pepersoep met meerval |
| Alfajores | argentijns | https://www.laylita.com/recipes/alfajores-dulce-de-leche-sandwich-cookies/ | Alfajores, koekjes met dulce de leche |
| Meloui | marokkaans | https://tasteofmaroc.com/moroccan-meloui-recipe/ | Meloui, ronde Marokkaanse laagjespannenkoeken |
| Ewedu | nigeriaans | https://www.myactivekitchen.com/ewedu-soup/ | Ewedu, Nigeriaanse soep van jutebladeren |
| Briouats met amandel | marokkaans | https://tasteofmaroc.com/almond-briouat-recipe/ | Briouats met amandel, Marokkaanse honinggebakjes |
| Wit brood | nederlands | https://rutgerbakt.nl/brood-recepten/basisrecept-voor-wit-brooddeeg/ | Wit brood, basisrecept |
| Volkorenbrood | nederlands | https://rutgerbakt.nl/brood-recepten/volkoren-brood-recept/ | Volkorenbrood, basisrecept |
| Zuurdesemstarter | nederlands | https://rutgerbakt.nl/brood-recepten/how-to-zuurdesemstarter-maken/ | Zuurdesemstarter maken |
| Zuurdesembrood | nederlands | https://rutgerbakt.nl/brood-recepten/zuurdesembrood-maken/ | Zuurdesembrood, basisrecept |
| Brioche | frans | https://rutgerbakt.nl/brood-recepten/brioche-brood-recept/ | Brioche, basisrecept |
| Banketbakkersroom | frans | https://rutgerbakt.nl/basisrecepten/how-to-banketbakkersroom/ | Banketbakkersroom, basisrecept |
| Soezendeeg | frans | https://rutgerbakt.nl/basisrecepten/how-to-soezendeeg/ | Soezendeeg, basisrecept |
| Cake, basisrecept | nederlands | https://rutgerbakt.nl/basisrecepten/cake-basisrecept/ | Cake, basisrecept |
| Appeltaart | nederlands | https://rutgerbakt.nl/taart-recepten/appeltaart/recept-de-lekkerste-appeltaart/ | Appeltaart met amandelspijs |
| Biscuit | nederlands | zoek op https://rutgerbakt.nl/taart-recepten/slagroomtaart/klassieke-slagroomtaart-recept/ | Biscuit, basisrecept |
| Trempeersiroop | nederlands | zoek op https://rutgerbakt.nl/taart-recepten/slagroomtaart/klassieke-slagroomtaart-recept/ | Trempeersiroop, basisrecept |
| Vlaaideeg | nederlands | zoek op https://rutgerbakt.nl/taart-recepten/vlaai-recepten/kruimelvlaai-recept/ | Vlaaideeg, basisrecept |
| Slagroomtaart | nederlands | https://rutgerbakt.nl/taart-recepten/slagroomtaart/klassieke-slagroomtaart-recept/ | Klassieke slagroomtaart |
| Kruimelvlaai | nederlands | https://rutgerbakt.nl/taart-recepten/vlaai-recepten/kruimelvlaai-recept/ | Kruimelvlaai |
| Boterkoek | nederlands | https://rutgerbakt.nl/koek-recepten/recept-de-perfecte-boterkoek/ | Boterkoek |
| Zandkoekjes | nederlands | https://rutgerbakt.nl/koek-recepten/zandkoekjes-bakken-recept/ | Zandkoekjes |
| Jan Hagel | nederlands | https://rutgerbakt.nl/koek-recepten/jan-hagel-recept-rutgerbakt-nl/ | Jan Hagel |
| Sandwichbrood | nederlands | https://www.weekendbakery.com/posts/ons-favoriete-sandwichbrood/ | Sandwichbrood |
| Zuurdesembrood met volkoren | nederlands | https://www.weekendbakery.com/posts/ons-favoriete-tarwe-volkoren-zuurdesembrood/ | Volkoren zuurdesembrood met voordeeg |
| Krentenbollen | nederlands | https://www.weekendbakery.com/posts/echt-lekkere-krentenbollen-bak-je-zelf/ | Krentenbollen |
| Croissants | frans | https://www.weekendbakery.com/posts/het-recept-voor-klassieke-franse-croissants/ | Croissants |
| Snel bladerdeeg | frans | https://www.weekendbakery.com/posts/heb-je-even-zelf-snel-bladerdeeg-maken-doe-je-zo/ | Snel bladerdeeg |
| Amandelspijs | nederlands | https://www.weekendbakery.com/posts/zelf-amandelspijs-maken-2/ | Amandelspijs maken |
| Roze koeken | nederlands | https://www.weekendbakery.com/posts/roze-koeken/ | Roze koeken |
| Mole poblano | mexicaans | https://patijinich.com/mole_poblano_de_los_angeles/ | Mole poblano |
| Tacos al pastor | mexicaans | https://patijinich.com/tacos-al-pastor/ | Tacos al pastor |
| Carnitas | mexicaans | https://patijinich.com/carnitas/ | Carnitas |
| Rode pozole | mexicaans | https://patijinich.com/red-pozole-with-traditional-garnishes/ | Rode pozole met kip |
| Tortillasoep | mexicaans | https://patijinich.com/tortilla-soup/ | Tortillasoep |
| Sopa de lima | mexicaans | https://patijinich.com/lima-soup/ | Sopa de lima, kippensoep met limoen uit Yucatán |
| Huevos motuleños | mexicaans | https://patijinich.com/motuleno-eggs/ | Huevos motuleños |
| Birriadillas | mexicaans | https://patijinich.com/birriadillas/ | Birria uit Jalisco |
| Tacos gobernador | mexicaans | https://patijinich.com/governor-shrimp-tacos/ | Tacos gobernador met garnalen |
| Vistaco's uit Baja | mexicaans | https://patijinich.com/cali-baja-fish-tacos/ | Vistaco's uit Baja met romige koolsla |
| Witloof met hesp en kaas | belgisch | https://dagelijksekost.vrt.be/gerechten/witloof-met-hesp-en-kaas | Witlof met ham en kaas uit de oven |
| Stoofvlees met friet | belgisch | https://dagelijksekost.vrt.be/gerechten/stoofvlees-met-friet | Vlaams stoofvlees met friet |
| Vol-au-vent | belgisch | https://dagelijksekost.vrt.be/gerechten/vol-au-vent | Vol-au-vent |
| Garnaalkroketten | belgisch | https://dagelijksekost.vrt.be/gerechten/garnaalkroketten | Garnaalkroketten |
| Konijn met pruimen | belgisch | https://dagelijksekost.vrt.be/gerechten/konijn-met-pruimen | Konijn met pruimen |
| Balletjes in tomatensaus | belgisch | https://dagelijksekost.vrt.be/gerechten/balletjes-in-tomatensaus | Vlaamse balletjes in tomatensaus |
| Mosselen met friet | belgisch | https://dagelijksekost.vrt.be/gerechten/mosselen-friet | Mosselen met friet |
| Asperges op Vlaamse wijze | belgisch | https://dagelijksekost.vrt.be/gerechten/asperges-op-vlaamse-wijze | Asperges op Vlaamse wijze |
| Tomaat-garnaal | belgisch | https://dagelijksekost.vrt.be/gerechten/tomaat-garnaal | Tomaat-garnaal |
| Scampi diabolique | belgisch | https://dagelijksekost.vrt.be/gerechten/gegratineerde-scampi-diabolique | Gegratineerde scampi diabolique |
| Vispotje met venkel | nederlands | https://www.vpro.nl/koken-met-van-boven/artikelen/recept-vispotje | Vispotje met venkel en bladerdeeg |
| Farinata | italiaans | https://www.vpro.nl/koken-met-van-boven/artikelen/recept-farinata | Farinata met spinazie en feta |
| Irish stew met Guinness | iers | https://www.vpro.nl/koken-met-van-boven/artikelen/recept-irish-stew-met-guinness-en-pastinaak-gnocchi | Irish stew met Guinness en pastinaakgnocchi |
| Pastinaak-appelsoep | nederlands | https://www.vpro.nl/koken-met-van-boven/artikelen/recept-pastinaak-appelsoep | Pastinaak-appelsoep met selderij-walnootolie |
| Farrotto | italiaans | https://www.vpro.nl/koken-met-van-boven/artikelen/recept-farrotto-met-shiitake-en-asperges | Farrotto met shiitake, asperges en gepocheerd ei |
| Escabeche van panharing | spaans | https://www.vpro.nl/koken-met-van-boven/artikelen/recept-escabeche-van-panharing | Escabeche van panharing |
| Orecchiette cime di rapa | italiaans | https://www.vpro.nl/koken-met-van-boven/artikelen/recept-orecchiette-cime-di-rapa-en-pangrattato-volgens-river-cafe | Orecchiette met raapstelen en broodkruim |
| Fruit-amandelclafoutis | frans | https://www.vpro.nl/koken-met-van-boven/artikelen/recept-fruit-amandelclafoutis | Fruit-amandelclafoutis |
| Chili met chocolade | mexicaans | https://www.vpro.nl/koken-met-van-boven/artikelen/recept-chili-met-chocolade | Chili met chocolade en maisbrood |
| Broodpuddingtaart | nederlands | https://www.vpro.nl/koken-met-van-boven/artikelen/recept-broodpuddingtaart | Broodpuddingtaart |
| Achiote marinade | mexicaans | zoek op https://patijinich.com/tacos-al-pastor/ | Achiote-adobomarinade |
| Birria jalisco | mexicaans | zoek op https://patijinich.com/birriadillas/ | Birria uit Jalisco |
| Creamy slaw | mexicaans | zoek op https://patijinich.com/cali-baja-fish-tacos/ | Vistaco's uit Baja met romige koolsla |
| Zuurdesembrood met 90% rogge | duits | https://www.theperfectloaf.com/sourdough-90-rye-bread-recipe/ | Zuurdesembrood met 90% rogge |
| Spelt zuurdesembrood | amerikaans | https://www.theperfectloaf.com/spelt-sourdough/ | Zuurdesembrood met spelt |
| Zuurdesembrood met walnoot en cranberry | amerikaans | https://www.theperfectloaf.com/walnut-cranberry-sourdough/ | Zuurdesembrood met walnoot en cranberry |
| Zuurdesembrood met olijven en kruiden | mediterraans | https://www.theperfectloaf.com/green-olive-and-herb-sourdough-bread/ | Zuurdesembrood met groene olijven en kruiden |
| Zuurdesembrood met zaden | amerikaans | https://www.theperfectloaf.com/seeded-sourdough/ | Zuurdesembrood met zaden |
| Desembaguettes | frans | https://www.theperfectloaf.com/sourdough-baguettes/ | Desembaguettes |
| Desemciabatta | italiaans | https://www.theperfectloaf.com/ciabatta-bread-recipe/ | Desemciabatta |
| Desemfocaccia | italiaans | https://www.theperfectloaf.com/a-simple-focaccia/ | Desemfocaccia |
| Zuurkool uit de Elzas | frans | https://revolutionfermentation.com/en/blogs/fermented-vegetables/traditional-alsatian-sauerkraut-raw/ | Zuurkool maken |
| Snelle kimchi | koreaans | https://revolutionfermentation.com/en/blogs/fermented-vegetables/quick-easy-kimchi-recipe/ | Snelle kimchi |
| Gefermenteerde bieten | europees | https://revolutionfermentation.com/en/blogs/fermented-vegetables/fermented-beetroot-recipe/ | Gefermenteerde bieten |
| Gefermenteerde knoflook | europees | https://revolutionfermentation.com/en/blogs/fermented-vegetables/fermented-garlic-recipe/ | Gefermenteerde knoflook |
| Zure augurken | europees | https://revolutionfermentation.com/en/blogs/fermented-vegetables/how-to-make-crunchy-pickles/ | Knapperige zure augurken |
| Ingelegde citroenen | marokkaans | https://revolutionfermentation.com/en/blogs/fermented-vegetables/preserved-lemons-recipe/ | Ingelegde citroenen |
| Gemberkombucha | europees | https://revolutionfermentation.com/en/blogs/kombucha/ginger-kombucha-recipe/ | Gemberkombucha |
| Moussaka | grieks | https://miakouppa.com/moussaka/ | Moussaka |
| Mapo tofu | chinees | https://www.chinasichuanfood.com/mapo-tofu-recipe/ | Mapo tofu |
| Lahmacun | turks | https://ozlemsturkishtable.com/2013/11/lahmacun-turkish-thin-pizza-with-ground-lamb-topping/ | Lahmacun, Turkse pizza met lamsgehakt |
| Spaghetti alla carbonara | italiaans | https://www.the-pasta-project.com/spaghetti-alla-carbonara/ | Spaghetti alla carbonara |
| Kip yassa | senegalees | https://www.africanbites.com/yassa-chickenpoulet-au-yassa/ | open |
| Tortilla de patatas | spaans | https://spainonafork.com/authentic-spanish-tortilla-de-patatas-potato-omelette/ | open |
| Pastel de choclo | chileens | https://www.chileanfoodandgarden.com/chilean-corn-pie/ | open |
| Ropa vieja | cubaans | https://salimaskitchen.com/ropa-vieja/ | open |
| Lomo saltado | peruaans | https://www.laylita.com/recipes/peruvian-lomo-saltado-beef-stir-fry-with-fries/ | open |
| Doro wat | ethiopisch | https://www.africanbites.com/doro-wat-ethiopian-chicken-stew/ | open |
| Injera | ethiopisch | https://www.africanbites.com/injera/ | open |
| Pastitsio | grieks | https://miakouppa.com/pastitsio/ | open |
| Kung pao kip | chinees | https://www.chinasichuanfood.com/kung-pao-chicken/ | open |
| Turkse rodelinzensoep | turks | https://ozlemsturkishtable.com/2010/11/hearty-red-lentil-soup-kirmizi-mercimek-corbasi/ | open |
| Risotto alla milanese | italiaans | https://italianfoodforever.com/2008/05/risotto-milanese/ | open |
| Ossobuco alla milanese | italiaans | https://italianfoodforever.com/2012/01/osso-buco-milanese/ | open |
| Waakye | ghanees | https://www.africanbites.com/african-rice-and-beanswaakye/ | open |
| Kelewele | ghanees | https://www.africanbites.com/kelewele-or-alocospicy-fried-plantains/ | open |
| Gazpacho andaluz | spaans | https://spainonafork.com/authentic-spanish-gazpacho-recipe/ | open |
| Paella met zeevruchten | spaans | https://spainonafork.com/authentic-spanish-seafood-paella-recipe/ | open |
| Empanadas de pino | chileens | https://www.chileanfoodandgarden.com/chilean-beef-empanadas/ | open |
| Pebre | chileens | https://www.chileanfoodandgarden.com/chilean-pebre-sauce/ | open |
| Mofongo | puerto ricaans | https://salimaskitchen.com/mofongo/ | open |
| Arroz con gandules | puerto ricaans | https://salimaskitchen.com/puerto-rican-rice-and-beans/ | open |
| Peruaanse ceviche | peruaans | https://www.laylita.com/recipes/peruvian-fish-cebiche-or-ceviche/ | open |
| Empanadas mendocinas | argentijns | https://www.laylita.com/recipes/empanadas-mendocinas/ | open |
| Spanakopita | grieks | https://miakouppa.com/spanakopita-%CF%83%CF%80%CE%B1%CE%BD%CE%B1%CE%BA%CF%8C%CF%80%CE%B9%CF%84%CE%B1/ | open |
| Dan dan noedels | chinees | https://www.chinasichuanfood.com/dan-dan-noodles/ | open |
| Imam bayildi | turks | https://ozlemsturkishtable.com/2013/07/a-turkish-classic-eggplants-stuffed-with-onion-garlic-and-tomatoes-in-olive-oil-imam-bayildi/ | open |
| Pasta all'amatriciana | italiaans | https://www.the-pasta-project.com/amatriciana/ | open |
| Thieboudienne | senegalees | https://www.africanbites.com/thieboudienne-ceebu-jen-poisson-au-riz/ | open |
| Maafe | senegalees | https://www.africanbites.com/maafe-west-african-peanut-soup/ | open |
| Patatas bravas | spaans | https://spainonafork.com/the-authentic-patatas-bravas-served-in-madrid-spain/ | open |
| Cazuela de vacuno | chileens | https://www.chileanfoodandgarden.com/chilean-beef-cazuela/ | open |
| Avgolemono met kip | grieks | https://miakouppa.com/avgolemono-egg-and-lemon-soup-with-chicken/ | open |
| Kipsouvlaki | grieks | https://miakouppa.com/chicken-souvlaki/ | open |
| Tweemaal gebakken varkensvlees | chinees | https://www.chinasichuanfood.com/twice-cooked-pork-recipe/ | open |
| Char siu | chinees | https://www.chinasichuanfood.com/char-siu-chinese-bbq-pork/ | open |
| Manti | turks | https://ozlemsturkishtable.com/2013/12/manti-the-tiny-treasuresturkish-dumplings-stuffed-with-ground-meat-in-garlic-yoghurt-and-spices/ | open |
| Tiramisu | italiaans | https://italianfoodforever.com/2008/05/tiramisu/ | open |
| Panna cotta | italiaans | https://italianfoodforever.com/2008/06/panna-cotta/ | open |
| Locro de papa | ecuadoriaans | https://www.laylita.com/recipes/locro-de-papa-creamy-potato-soup-with-cheese/ | open |

## Overgeslagen links

| datum | link | reden |
|---|---|---|
| 2026-12-27 | https://cheflolaskitchen.com/10-christmas-chicken-recipes-for-a-festive-holiday-dinner/ | verzamelartikel |
| 2026-12-27 | https://italianfoodforever.com/2026/12/an-italian-christmas/ | artikel zonder recept |
| 2026-12-27 | https://italianfoodforever.com/2026/12/feast-of-the-seven-fishes/ | verzamelartikel |
| 2026-12-27 | https://cheflolaskitchen.com/christmas-salad-recipes/ | verzamelartikel |
| 2026-12-27 | https://www.saveur.com/recipes/most-popular-recipes-2026/ | verzamelartikel |
| 2026-12-27 | https://www.saveur.com/culture/amused-bouche-tom-colicchio/ | artikel zonder recept |
| 2026-12-27 | https://www.saveur.com/culture/best-food-travel-stories-2026/ | artikel zonder recept |
| 2026-12-27 | https://www.mycolombianrecipes.com/weekly-dinner-ideas-9/ | verzamelartikel |
| 2026-12-27 | https://www.themediterraneandish.com/healthy-air-fryer-recipes/ | verzamelartikel |
| 2026-12-29 | https://www.weekendbakery.com/posts/sugar-plum-sourdough/ | dubbel van Zuurdesembrood met pruimen, kersen en kaneel (Engelse versie) |
| 2026-12-29 | https://www.saveur.com/travel/best-hotels-2026/ | artikel zonder recept |
| 2026-12-31 | https://italianfoodforever.com/2026/12/light-healthy-italian/ | artikel zonder recept |
| 2026-12-31 | https://www.saveur.com/events/twelve-american-cocktails-book-party-recap/ | artikel zonder recept |
| 2027-01-01 | https://www.weekendbakery.com/posts/best-flour-mills-in-holland/ | artikel zonder recept |
| 2027-01-01 | https://www.weekendbakery.com/posts/de-beste-molens-voor-je-meel/ | artikel zonder recept |
