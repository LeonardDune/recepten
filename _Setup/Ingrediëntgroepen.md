# Ingrediëntgroepen

Hiermee weet de weekmenu-app wat er onder "vis" of "noten" valt, bij "Eet ik niet". Een groep erbij of een ingrediënt anders: pas de tabel aan.

- **FoodEx2:** alles wat volgens de officiële indeling onder deze codes valt, hoort bij de groep. De indeling staat in `FoodEx2-groepen.csv` (EFSA, MTX 17.2, rapportagehiërarchie).
- **ook:** ingrediënten waar het in zit of vaak in zit, zoals garnalen in terasi. Hoofdnamen, met een komma ertussen.
- **niet:** uitzonderingen. Kokos valt in FoodEx2 onder noten, maar is er geen.

Een nieuw ingrediënt met een FoodEx2-code valt vanzelf in de goede groep. Is het samengesteld, zoals een saus, zet het dan zelf bij `ook`. De lijst is een hulpmiddel. Bij een allergie telt het etiket.

| groep | FoodEx2 | ook | niet |
|---|---|---|---|
| vlees | A0EZS | bouillon, bouillonblokje, gerookte kalkoen, gerookte kipfilet, kalkoengehakt, kippenbouillon, kippenbouillonblokje, reuzel, runderbouillon, runderbouillonblokje, vleesbouillon, worst, worstjes, konijnenbout, gelatine, runderbotten | |
| varkensvlees | | bacon, beenham, chorizo, gehakt, guanciale, ham, italiaanse worst, mortadella, nduja, pancetta, prosciutto, prosciutto cotto, reuzel, rookspek, salami, saucijsjes, schouderkarbonade, spareribs, spek, spekblokjes, speklap, varkensbuik, varkensgehakt, varkenskarbonade, varkenslever, varkensschouder, varkensvlees, varkensworst, worst, worstjes, jamón ibérico, gandaham | |
| rundvlees | | biefstuk, bouillon, bouillonblokje, entrecote, gehakt, kalfsvlees, mergpijp, ponmo, runderbouillon, runderbouillonblokje, rundergehakt, runderlappen, rundertong, rundvlees, schenkel, schouderlappen, soepvlees, vleesbouillon, runderbotten | |
| kip en ander gevogelte | A0EYG | gerookte kalkoen, gerookte kipfilet, kalkoengehakt, kippenbouillon, kippenbouillonblokje, kippenharties, kippenlever | |
| lamsvlees | | lamsgehakt, lamslappen, lamsvlees, schapenvlees, lamsrack | |
| orgaanvlees | A04MQ | | |
| vis | A0EZR | ansjovisolie, dashi, lekkerbekjes, petis, visbouillon, vissaus, zeevruchten, worcestersaus, panharing, visgraten | |
| schaal- en schelpdieren | A0EZQ | garnalenbouillon, kimchi, kroepoek, oestersaus, ongepelde garnalen, petis, sambal badjak, sambal terasi, terasi, zeevruchten, scampi, mosselen, garnalenschalen | |
| melk en zuivel | A0BXZ | boter, champignonroomsoep, chocoladeschilfers, custardpoeder, gezouten boter, ghee, ijs, lemon curd, malted milk koekjes, malted milk poeder, maltesers, margarine, melkchocolade, naan, pesto, basilicumpesto, smen, witte chocolade, karnemelk, bladerdeeg, knoflookboter, ravioli | |
| ei | A031E | bami, eiernoedels, ijs, lange vinger, lasagnevellen, lemon curd, mayonaise, mie, omelet, tagliolini, ravioli | |
| noten | A0EZH | amandelextract, amandelspijs, basilicumpesto, kemirinoten, kemirinotenpasta, pesto, melomakarona | kokosnoot, kokosrasp, pindakaas, tahin |
| pinda | A0DBS | pindakaas, pindaolie, serundeng | |
| sesam | A0DBQ | gemengde zaden, hoisinsaus, sesamolie, tahin | |
| soja | | sojabonen, sojaolie, tempeh, tofu, vegetarisch gehakt, hete ketjap, hoisinsaus, ketjap asin, ketjap manis, lichte sojasaus, miso, oestersaus, sojasaus, taotjo, gochujang, doubanjiang, gefermenteerde zwarte bonen | |
| gluten | A0BX1, A007D, A008G | desem, havermelk, manitobabloem, bier, bloem, bouillonblokje, broodmeel, couscous, farro, gebakken uitjes, griesmeel, havermout, lekkerbekjes, malted milk poeder, maltesers, nasi goreng, ontkiemmengsel, parelgerst, parelgort, parelspelt, roggebloem, roggemeel, saucijsjes, speltbloem, speltmeel, vegetarisch gehakt, volkorenmeel, warqa, zelfrijzend bakmeel, hete ketjap, hoisinsaus, ketjap asin, ketjap manis, lichte sojasaus, miso, oestersaus, sojasaus, taotjo, gochujang, bladerdeeg, aardappelkroketten, durummeel, biscoff spread, pizzabloem, ravioli, cracker, doubanjiang | glasmie, laksa, maïstortilla, rijstmie, rijstnoedels, rijstvellen, rijstvermicelli, zoete aardappelnoedels |
| mosterd | A015Q | dijonmosterd, ingelegde mosterdgroente, mayonaise, mosterd, kerriepoeder | |
| selderij | | bleekselderij, bouillon, bouillonblokje, groentebouillon, groentebouillonblokje, kippenbouillon, kippenbouillonblokje, runderbouillon, runderbouillonblokje, selderij, vleesbouillon, selderijzout | |
| paddenstoelen | A0ETG | champignonroomsoep, gedroogde chinese paddenstoelen, paddenstoelenbouillonblokje, truffelolie | |
| alcohol | A03LZ | madeira, pastis, sterke drank | |
| scherpe peper | | ancho chili, ancho chilipoeder, árbol-peper, cayennepeper, chili-limoen kruidenmix, chili-olie, chilipasta, chilipeper, chilipoeder, chilisaus, chilivlokken, chipotlepasta, chipotlepeper, chipotlepepers in adobosaus, gedroogde chilipeper, gochujang, groene lombok, groene peper, guajillo chili, habaneropeper, harissa, hete ketjap, hete saus, hot honey, jalapeño, kashmiri chilipoeder, kimchi, lombok, madame jeanette, nduja, pasilla chili, rawit, rode lombok, rode peper, rode thaise currypasta, sambal, sambal badjak, sambal boeboek kering, sambal goreng, sambal manis, sambal oelek, sambal terasi, sriracha, tajín-kruiden, tomatenblokjes met chilipepers, cascabel chili, mulato chili, gochugaru, creoolse kruiden, cajunkruiden, doubanjiang, aleppopeper | |
