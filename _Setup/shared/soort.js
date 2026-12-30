// Bij welk soort winkel hoort een ingrediënt? Elke soort heeft een voorkeurswinkel, die je in de app kunt wijzigen.
//   naam, [winkels waar het standaard heen gaat, de eerste die er is]; leeg is de gewone supermarkt
export const SOORTEN = {
  groente: ['Groente, fruit en verse kruiden', 'farmshop'], zuivel: ['Zuivel, kaas en eieren', 'farmshop'], brood: ['Brood', 'eshuis'], vlees: ['Vlees', 'slager'], vis: ['Vis', 'afslag'],
  tokovers: ['Toko, vers', 'mittal'], toko: ['Toko, houdbaar', 'dunyong', 'mittal'], italiaans: ['Italiaanse voorraad', 'casabase'], afrikaans: ['Afrikaans', 'highway', 'milobi'], latijns: ['Midden- en Zuid-Amerikaans', 'milobi'], bakken: ['Bakproducten', 'broodbakken'], drank: ['Dranken', 'picnic'], huis: ['Huishouden en verzorging'], overig: ['Al het andere']
};
const VERS = /^(sereh|laos|citroengras|galanga|kentjoer|kencur|temoe|verse? (kurkuma|koenjit)|koenjit|djeroek|jeruk|kemangi|pandan|daun|tempeh?|koetjai|(rode |groene )?lombok|chinese kool|kousenband|bittermeloen|sop ?ropen|kangkung|kailan|choi ?sum|petehbo|peteh|petai|nangka|jackfruit|papaja|bananenblad|rawit|cabe|rode rawit|sjalotjes, aziatisch|thaise basilicum|rijstcake|enoki|shiitake)/;
const HOUDBAAR = /(limoenblad|trass?i|terasi|ketjap|sambal|petis|taotjo|tauco|kemiri|kecap|ebi$|^ebi|\bteri\b|ikan|kroepoek|krupuk|emping|serundeng|seroendeng|santen|kokos(melk|room|rasp)|asem|tamarinde|goela|gula|javaanse suiker|palmsuiker|salamblad|laos|kentjoer|ketoembar|djinten|temoe|bumbu|boemboe|bihun|mihoen|laksa|soe?un|glasnoedel|rijstnoedel|miso|mirin|sake|dashi|nori|wakame|kombu|gochu|garnalenpasta|ssamjang|vissaus|oestersaus|hoisin|sojasaus|shaoxing|rijstazijn|szechuan|sichuan|doubanjiang|kimchi|currypasta|wonton|loempiavel|rijstvel|rijstpapier|agar|ketan|kleefrijst|tapioca|steranijs|garam masala|fenegriek|kardemom|panko|srirach|zwarte bonen ?saus|vijfkruiden|5-spice|five spice)/;
// Alleen wat in de voorraadkast staat. Kaas en vleeswaren horen bij zuivel en vlees.
const ITALIAANS = /(^|\s)pasta$|strikjespasta|spaghett|macaroni|penne|rigat|farfalle|fusilli|orecchiette|conchiglie|linguine|bucatini|tagliatelle|tagliolini|pappardelle|lasagnevel|orzo|fregola|risotto|arborio|carnaroli|polenta|semola|gepelde tomaten|tomatenblokjes$|passata|tomatenpuree|zongedroogde tomaten|pesto|^(groene |zwarte )?olijven$|kappertjes|^ansjovis|balsamico|olijfolie|truffelolie|artisjokharten|antipasti|eekhoorntjesbrood|^rode wijnazijn$/;
const BAKKEN = /^((\p{L}+ )?(bloem|speltbloem|roggebloem|tarwebloem|patentbloem|broodmeel|speltmeel|roggemeel|volkorenmeel|amandelmeel|bakmeel)|gist|instantgist|bakpoeder|baking soda|custardpoeder|cacaopoeder|gelatine|((donker|licht)?bruine |witte )?basterdsuiker|demerara suiker|muscovadosuiker|poedersuiker|vanillesuiker|rozenextract|citroenaroma|voedselkleurstof|(pure |melk|witte )chocolade|melkchocolade|chocolade|chocoladeschilfers|amandelschaafsel|amandelspijs|marsepein|sprinkles|zilveren parels|gekonfijte gember|gedroogd fruit|rozijnen|krenten|malted milk poeder)$/u;
const VIS = /\bvis(?!saus|bouillon)|visfilet|zalm|tonijn|makreel|kabeljauw|garna(?!len(pasta|poeder))|gamba|krab|mossel|schelvis|heilbot|tilapia|pangasius|zeebaars|dorade|inktvis|octopus|sint-jakob|coquille|oester(?!saus|zwam)|kreeft|haring|forel|sardine|wijting|^schol(filet)?$|^(zee)?tong(filet)?$|paling|kokkel|vongole|scampi|tarbot|koolvis|lekkerbek|zeevruchten/;
const BROOD = /brood(?!kruim|meel)|baguette|ciabatta|focaccia|croissant|(^|\s)naan|pitabrood|brioche|beschuit|(bolletjes|puntjes)$/;
const VLEES = /entrecote|schenkel|saucijs|mortadella|reuzel|gehakt|biefstuk|kipfilet/;
const ZUIVEL = /(^|\s)(melk|karnemelk|boter|roomboter|room|slagroom|yoghurt|kwark|kaas|eieren|ei|vla)$|kwartelei|eendenei|gorgonzola|provolone|monterey jack|bocconcini|cotija|cr[eè]me fra[iî]che|^crema$|geitenkaas|roomkaas/;
const GROEN = /^raap$|aardappel|aardbei|ananas|andijvie|appel|artisjok|asperge|aubergine|avocado|banaan|(^|\s)bes(sen)?$|biet|bosui|champignon|citroen|courgette|cranberr|doperwt|druif|druiven|framboos|frambozen|^gember$|habanero|jalape|jicama|(^|\s|chili)pepers?$|kers(en)?$|kiwi|^knoflook$|komkommer|kool|kruisbes|(^|-|\s)ui(en)?$|limoen|little gem|madame jeanette|mandarijn|mango|ma[iï]s(kolf)?$|meloen|paddenstoel|paprika|pastinaak|peer|peren|perzik|peultjes|pompoen|prei|pruim|raapstelen|radijs|rucola|selderij|sinaasappel|sjalot|(^|\s|veld)sla$|sperziebonen|spinazie|stervrucht|tomaat|tomaatjes|tomatillo|tuinbonen|venkel|waterkers|witlof|wortel|yam|zeekraal/;
const KRUID = /^(verse )?(\p{L}+ )?(peterselie|koriander|basilicum|munt|bieslook|dille|tijm|rozemarijn|salie|dragon|kervel|laurierblad vers|perilla)$/u;
// Bewerkte producten koop je in de supermarkt, ook als er groente of melk in de naam staat.
const BEWERKT = /(bouillon|tomaten|ijs)blokje|poeder|saus|salsa|pitten|zaad|gebakken|ingelegd|gekonfijt|friet|geroosterd|gedroogd|aroma|melasse|jam|marmelade|mix|puree|soep$|cocktail|harten|stroop|siroop|azijn|sap$|chocola|pindakaas|gecondenseerd|pesto|bouillon|vegetarisch|(witte|zwarte|gemalen) peper|^peper/;
export function soort(n, a) {
  if (a === 'H') return 'huis';
  if (a === 'R') return 'drank';
  if (/^(pandanrijst|glasmie|kloewak|sedep malam|zoete aardappelnoedels|droge vis|rotibrood|ikan)/.test(n)) return 'toko';
  if (/^(paksoi|tah(oe|u)|tof[ue]|taug[eé])(?!\p{L})/u.test(n)) return 'overig'; // de supermarkt heeft het, de webtoko's niet
  if (/^(egusi|iru|palmolie|ponmo|zwarte-ogenbonen|ogbono|gari|fufu(meel)?|yammeel)$/.test(n)) return 'afrikaans';
  if (/^(masa harina|masarepa|hominy|tomatillo|annattopoeder|(ancho|guajillo|pasilla) chili|ancho chilipoeder|árbol-peper|chipotle(peper|pasta|pepers in adobosaus)|tajín[ -]kruiden|mexicaanse oregano|gedroogde maïsbladeren|dulce de leche|ají amarillo)$/.test(n)) return 'latijns';
  if (VERS.test(n) && !/poeder|gedroogd|gemalen|extract/.test(n)) return 'tokovers';
  if (HOUDBAAR.test(n)) return 'toko';
  if (ITALIAANS.test(n)) return 'italiaans';
  if (BAKKEN.test(n)) return 'bakken';
  if (/^(koolsalade mix|kokosnoot|ontkiemmengsel)$/.test(n)) return 'groente';
  if (BEWERKT.test(n)) return 'overig';
  if (VIS.test(n)) return 'vis';
  if (BROOD.test(n)) return 'brood';
  if (ZUIVEL.test(n) || a === 'Z') return 'zuivel';
  if (GROEN.test(n) || KRUID.test(n)) return 'groente';
  if (VLEES.test(n) || (a === 'V' && !/ansjovis/.test(n))) return 'vlees';
  return 'overig';
}
// Groente en kruiden liefst vers: geen blik, pot of diepvries als er iets anders is, tenzij het ingrediënt zelf zo heet.
const BEWERKT_PRODUCT = /geroosterd|gebroken|diepvries|ingevroren|\bblik|\bpot\b|ingelegd|gedroogd|gemalen|zoetzuur|tafelzuur|\bzuur\b|extra fijn|zeer fijn|gekookt|voorgekookt|gesneden|\bmix\b|kruidenmix|poeder|puree|sap\b|soep|chips|gefrituurd/i;
export const nietVers = (titel, naam) => { const m = String(titel).match(BEWERKT_PRODUCT); return !!m && !naam.toLowerCase().includes(m[0].toLowerCase()); };
export const standaardWinkel = (s, ids) => SOORTEN[s]?.slice(1).find((w) => ids.includes(w));
