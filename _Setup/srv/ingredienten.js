// Leest ingrediëntregels uit de recepten: hoeveelheid, eenheid, naam en winkelafdeling.
import { isDrank } from '../shared/lijst.js';
import { readFileSync } from 'node:fs';
const { synoniem: SYN, eenheid: U, breuk: FR, engels: ENG } = JSON.parse(readFileSync(new URL('./woorden.json', import.meta.url), 'utf8'));
const num = (s) => parseFloat(s.replace(',', '.'));

export function hoeveel(t) {
  t = t.trim();
  let m;
  if ((m = t.match(/^(halve|half|een half)\b/i))) return [0.5, t.slice(m[0].length)];
  if ((m = t.match(/^(\d+)\s*([½¼¾⅓⅔⅛])/))) return [Number(m[1]) + FR[m[2]], t.slice(m[0].length)];
  if (FR[t[0]]) return [FR[t[0]], t.slice(1)];
  if ((m = t.match(/^(\d+)\s+(\d+)\/(\d+)/))) return [Number(m[1]) + m[2] / m[3], t.slice(m[0].length)];
  if ((m = t.match(/^(\d+)\/(\d+)/))) return [m[1] / m[2], t.slice(m[0].length)];
  if ((m = t.match(/^(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|à|a|tot|of|to)\s*(\d+(?:[.,]\d+)?))?/))) return [num(m[2] || m[1]), t.slice(m[0].length)];
  return [null, t];
}
// Amerikaanse maten volgens NIST en de FDA (1 cup = 240 ml, 1 ounce = 28 g). Britse pints staan al in ml in de recepten.
const OM = { kg: [1000, 'g'], pond: [500, 'g'], oz: [28.35, 'g'], lb: [453.6, 'g'], cup: [240, 'ml'], floz: [30, 'ml'], pint: [480, 'ml'], quart: [950, 'ml'], l: [1000, 'ml'], dl: [100, 'ml'], cl: [10, 'ml'] };
// 'sap van een halve citroen' wordt een halve citroen.
const sapVan = (t) => {
  const m = t.match(/^(?:the )?(?:sap van|juice of)\s+(.+)$/i);
  if (!m) return null;
  return m[1].replace(/^(?:een kwart|a quarter (?:of an? )?)\s*/i, '¼ ').replace(/^(?:een halve|half an?|½ an?)\s+/i, '½ ').replace(/^(?:een|an?)\s+/i, '1 ').replace(/^(\S+)\s+an?\s+/, '$1 ');
};
// Een link midden in een woord (c[[ham]]pignons) wijst naar het verkeerde ingrediënt: dan telt het woord, niet de link.
const heelWoord = (s) => { for (let v; v !== s;) { v = s; s = s.replace(/(?<=\p{L}|\[\[[^[\]]*)\[\[(?:[^[\]|]*\|)?([^[\]|]*)\]\]/gu, '$1'); } return s; };
export function ontleed(raw) {
  raw = heelWoord(raw.replace(/\*\*/g, '').trim());
  const w = [...raw.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)];
  const txt = raw.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a).trim();
  let [q, rest] = hoeveel((sapVan(txt) || txt.replace(/^(ca\.?|ongeveer|circa|een)\s+/, '')).replace(/(cups?)\s*\/\s*[\d.]+\s*fl\.? ?oz\b/i, '$1').replace(/\bfl\.? ?oz\b\.?/i, 'floz')), u = '';
  const m = rest.match(/^\s*([a-zA-Zë]+)\.?(?![\p{L}\p{N}_])/u);
  if (q != null && m && Object.hasOwn(U, m[1].toLowerCase())) u = U[m[1].toLowerCase()];
  if (q != null && !u && w.length && w[0][1].toLowerCase().startsWith('knoflook')) u = 'teen';
  if (Object.hasOwn(OM, u)) { q *= OM[u][0]; u = OM[u][1]; }
  let n;
  if (w.length) n = w[0][1].trim().toLowerCase();
  else {
    n = (q != null ? rest : txt).replace(/\(.*?\)|,.*$/g, '');
    if (u) n = n.replace(/^\s*[a-zA-Zë]+\.?\s*(of |van )?/, '');
    n = n.trim().toLowerCase();
    if (!n || n.length > 32 || n.endsWith(':')) return null;
  }
  return { n, q: q ? Math.round(q * 1000) / 1000 : 0, u };
}

const BIJV = /^(half|halve|gesnipperde?|fijngehakte?|fijngesneden|gehakte?|gesneden|geperste?|geraspte?|gepelde|gekneusde|uitgeperste?|verse?|vers|rijpe|grote?|kleine?|middelgrote?|flinke|dikke|dunne|fijne?|grof|grove|versgemalen|gebakken|gekookte|gemalen|chopped|sliced|minced|fresh|ground|small|large|cloves? of|snufje|mespuntje|handje|handvol|beetje|extra|ongezouten|koosjer|van|of|een|wat|tot|\d+)\s+/;
// Een deel van de recepten staat in het Engels. Alleen woorden uit de lijst worden vertaald, de rest blijft staan.
const ENG_VOOR = /^(?:\d+(?:\/\d+)?|a|an|some|the|of|about|piece|pieces|pinch|handful|two hands|stalk|slices?|block|knob|can|cups?|cups\/[\d.]+ fl oz|tsp|cm|deciliter|milliliters?|juice|cloves?|quarter|half|large|big|small|medium|fresh|dried|finely|roughly|chopped|shredded|squeezed|roasted|puffed|toasted|unsalted|softened|store-bought|reserved|to|kopjes|white(?= caster))\s+/;
export function engels(n) {
  let x = n.replace(/\s+/g, ' ');
  for (let i = 0; i < 8; i++) {
    for (const k of [x, x.replace(/ies$/, 'y').replace(/leaves$/, 'leaf'), x.replace(/oes$/, 'o'), x.replace(/s$/, '')]) if (Object.hasOwn(ENG, k)) return ENG[k];
    const y = x.replace(ENG_VOOR, '').replace(/\s+(finely chopped|finely sliced|roughly chopped|chopped|sliced|grated|cloves?|only|for drizzling|to serve|to decorate|to cover the scones|of (?:about )?\d.*)$/, '');
    if (y === x) return n;
    x = y;
  }
  return n;
}
const syn = (n) => (Object.hasOwn(SYN, n) ? SYN[n] : n);
function schoon(n) {
  if (/^(zout en peper|peper en zout)/.test(n)) return 'peper';
  n = n.replace(/^sap van .*?(citroen|limoen|knoflook|sinaasappel).*$/, '$1').replace(/\s+(naar smaak|naar wens|optioneel)$/, '');
  for (let i = 0; i < 3; i++) n = n.replace(BIJV, '');
  return n.trim();
}
// Toevoegingen die niets over het ingrediënt zeggen.
const kaal = (n) => n.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').replace(/\s*[-–]\s*(?:variant|versie|heel laten|niet gehakt|not chopped).*$/, '').replace(/^(?:optioneel|optional|eventueel):?\s+/, '').replace(/\s+(?:ter grootte van|in the size of|om te|om de|om erbij|voor het|voor de|voor erbij|ter garnering|to serve|for garnish).*$/, '').trim();
// Brengt schrijfwijzen terug tot één naam. `alles` telt hoe vaak een naam in de vault voorkomt.
// `alias` komt uit de notities in 02 Ingredients en gaat voor op de woordenlijst van de app.
export function basisnaam(naam, alles, alias = new Map()) {
  const k = kaal(naam);
  for (const x of [k, schoon(k), engels(k), schoon(engels(k))]) if (alias.has(x)) return alias.get(x);
  const uit = woordenlijst(k, alles);
  return alias.get(uit) || uit;
}
function woordenlijst(naam, alles) {
  const n = syn(schoon(syn(engels(naam))));
  for (const suf of ['s', 'en', 'n']) {
    if (!n.endsWith(suf) || n.length <= 4) continue;
    const k = n.slice(0, -suf.length), kan = [k];
    if (k.length > 2 && k.at(-1) === k.at(-2)) kan.push(k.slice(0, -1));
    if (suf === 'en' && /[^aeiou][aeou][^aeiou]$/.test(k)) kan.push(k.slice(0, -1) + k.at(-2) + k.at(-1));
    for (const z of kan) if (alles.get(z)) return syn(z);
  }
  return n;
}

// De eerste regel die past, geldt. Verse groente, fruit en kruiden staan bij elkaar: daar koop je ze ook.
const AFDELING = [
  ['D', /^(couscous|gedroogde tuinbonen|zwarte-ogenbonen|egusi|iru)$/], ['Z', /^smen$/], ['B', /^(harissa|oranjebloesemwater)$/], ['V', /^(gerookte kalkoen|ponmo)$/],
  ['G', /^(sperziebonen|snijbonen|tuinbonen|petehbonen|haricots verts|kousenband|kokosnoot|verse .*bonen)$/],
  ['Z', /^(gezouten eidooiers|kwartelei|eendenei|ghee|margarine|crema|cotija|provolone|gorgonzola|monterey jack|bocconcini|ijs|whey)$|cr[eè]me fra[iî]che/],
  ['V', /^(mortadella|saucijsjes|schenkel|entrecote|stokvis|lekkerbekjes|zeevruchten|reuzel|zeebaars|schelvis|schol|rivierkreeft|dorade|heilbot|wijting|inktvis|octopus|haring|forel)$/],
  ['S', /^(ancho chili|pasilla chili|guajillo chili|árbol-peper|chipotlepeper|cayennepeper|witte peper|zwarte peper|anijs|chaat masala|garam masala|gemengde specerijen|hibiscusbloemen|kloewak|sedep malam|serundeng|rozenbottels)$/],
  ['B', /kokos(melk|room)$|pindakaas|gecondenseerde|soep$|chutney|salsa|pesto|pico de gallo|melasse|spread|lemon curd|^hot honey|cr[eè]me$|peperdrupjes|harten|antipasti|augurk|^(geroosterde|ingelegde|gebakken) |tomatenblokjes|kapucijners|hominy|gochujang|kimchi|sriracha|tamarinde|dashi|tahin|vossenbessen|cocktailkersjes|bakgember|stemgember/],
  ['D', /melkchocolade|deeg|^pandanrijst|ciabatta|(^|\s)naan$|focaccia|^(baking soda|bami|nasi goreng|conchiglie|orecchiette|panko|emping|wakame|masa harina|flatbread|gedroogd fruit|gekonfijte gember|gemengde zaden|zonnebloempitten|pijnboompitten|pompoenpitten|kenari|maltesers|mini marshmallows|sprinkles|zilveren parels|voedselkleurstof|citroenaroma|dadel|omelet)$/],
  ['B', /bouillon/], ['X', /^(zout|peper|olie|olijfolie|zonnebloemolie|water|arachideolie|plantaardige olie|kokend water|warm water|oil|salt|pepper|suiker)$/],
  ['V', /kip|vlees|gehakt|spek|ham\b|worst|bacon|chorizo|pancetta|guanciale|nduja|salami|(?<!ja)lap|kotelet|karbonade|rund|varken|\blam|eend|\bvis(?!saus)|filet|zalm|tonijn|makreel|kabeljauw|garnal|krab|mossel|ansjovis|lever|poten|dijen|ribs|\bebi|teri|pork|chicken|beef|shrimp|prosciutto|biefstuk/],
  ['S', /poeder|zaad|vlokken|kaneel|nootmuskaat|kruidnagel|ketoembar|djinten|kurkuma|^laos|kentjoer|asem|saffraan|oregano|laurier|salamblad|kardemom|steranijs|piment|peperkorrel|vetsin|foelie|gedroogde|kruiden|sumak|vanille/],
  ['Z', /boter|room|melk(?!poeder)|kaas|yoghurt|yogurt|^ei$|eidooier|eiwit|mascarpone|ricotta|feta|mozzarella|burrata|parm|pecorino|kwark|cheddar|gruy|emmentaler|eggs?$|boursin|queso/],
  ['B', /santen|kokosmelk|kokosroom|saus|ketjap|sambal|azijn|bouillon|puree|passata|blik|terasi|petis|mosterd|mayo|olijven|wijn|sherry|mirin|sake|jam|marmelade|honing|siroop|bonen\b|linzen|kikkererwt|taotjo|tauco|kappertjes|miso|olie|gula|stroop|extract|gepelde|marsala|pasta van|ketchup|curry/],
  ['G', /peterselie|koriander$|basilicum|munt|bieslook|dille|tijm|rozemarijn|salie|selderij|djeroek|jeruk|limoenblad|pandan|kemangi|dragon/],
  ['D', /meel|bloem$|bloem\b(?!kool)|suiker|rijst|pasta|spaghetti|noedel|mie|bihun|laksa|brood|gist|bakpoeder|noot|noten|pinda|amandel|rozijn|havermout|cacao|chocola|farfalle|taglio|lasagne|orzo|penne|rigat|macaroni|tortilla|bakmeel|maizena|kokos|cracker|koek|zetmeel|sesam|agar|kroepoek|paneermeel|gort|farro|vellen/]
];
export const afdeling = (n) => (isDrank(n) ? 'R' : (AFDELING.find(([, r]) => r.test(n)) || ['G'])[0]);
