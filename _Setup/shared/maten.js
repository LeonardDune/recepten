// Eenheden voor wat je zelf op de lijst zet. Elke schrijfwijze gaat terug naar één vorm: 'pakjes', 'pk' en 'pakken' zijn 'pak'.
export const EENHEDEN = ['', 'pak', 'zak', 'fles', 'pot', 'blik', 'doos', 'bos', 'rol', 'krat', 'g', 'kg', 'ml', 'l'];
export const MV = { teen: 'tenen', stengel: 'stengels', zakje: 'zakjes', bosje: 'bosjes', takje: 'takjes', plak: 'plakken', kop: 'koppen', blik: 'blikken', blok: 'blokken', pak: 'pakken', zak: 'zakken', fles: 'flessen', pot: 'potten', doos: 'dozen', bos: 'bossen', rol: 'rollen', krat: 'kratten' };
const VORM = { stuk: '', stuks: '', st: '', x: '', '×': '', gram: 'g', gr: 'g', g: 'g', kilo: 'kg', kilogram: 'kg', kg: 'kg', milliliter: 'ml', ml: 'ml', liter: 'l', liters: 'l', ltr: 'l', l: 'l', pk: 'pak', pakje: 'pak', pakjes: 'pak', flesje: 'fles', flesjes: 'fles', potje: 'pot', potjes: 'pot', blikje: 'blik', blikjes: 'blik', doosje: 'doos', doosjes: 'doos', rolletje: 'rol', rolletjes: 'rol', kratje: 'krat', kratjes: 'krat', teentje: 'teen', teentjes: 'teen', plakje: 'plak', plakjes: 'plak' };
Object.entries(MV).forEach(([e, m]) => { VORM[e] = e; VORM[m] = e; });
export const eenheid = (t) => VORM[t.trim().toLowerCase()];
export const eenheidNaam = (u, q) => (u === '' ? (q > 1 ? 'stuks' : 'stuk') : q > 1 && MV[u] ? MV[u] : u);
// Kilo's en liters worden als gram en milliliter bewaard, zodat optellen klopt.
export const vast = (q, u) => (!q ? {} : u === 'kg' ? { q: Math.round(q * 1000), u: 'g' } : u === 'l' ? { q: Math.round(q * 1000), u: 'ml' } : { q, u });
export const los = (q, u) => ((u === 'g' || u === 'ml') && q >= 1000 ? { q: q / 1000, u: u === 'g' ? 'kg' : 'l' } : { q: q || 0, u: u || '' });

// Waar iets meestal in zit. Alleen om de goede keuze vooraan te zetten; er wordt niets ingevuld.
const GOK = [
  ['krat', /^(.* )?(speciaal)?(bier|pils)( .*)?$/], ['zak', /chips|snoep|drop$|winegum|noot(jes)?$|noten$|pinda'?s|popcorn|kroepoek|spinazie|rucola|(ijsberg|veld|blad|krul|boeren|eikenblad)?sla$|aardappel|diepvries|kattenbak|brokken|vuilniszak|rozijnen/],
  ['rol', /(bak|keuken|toilet|wc[- ]?)papier|folie|beschuit|koekrol/], ['pot', /jam|pindakaas|mayonaise|mosterd|augurk|olijven|pesto|honing|appelmoes|kappertjes|tapenade|kruiden$/],
  ['fles', /wijn|spa\b|water$|\bcola|fanta|sprite|sinas|tonic|limonade|siroop|olie$|azijn|ketjap|sojasaus|ketchup|shampoo|douche|wasmiddel|wasverzachter|afwasmiddel|reiniger|zeep|prosecco|champagne/],
  ['blik', /tonijn|mais|ma[iï]s|kikkererwt|(bruine|witte|zwarte|kidney)\s?bonen|tomatenblok|gepelde tomaten|kokosmelk|soep/], ['doos', /^ei(eren)?$|eieren|cornflakes|tissue|theezak|thee$|bonbon/], ['bos', /radijs|bosui|lente-?ui|bloemen|tulpen|rozen$|asperges/],
  ['pak', /vlokken|hagelslag|muesli|brinta|melk|vla$|sap$|yoghurt|kwark|room$|rijst|pasta|spaghetti|macaroni|noedels|bloem$|meel$|suiker|koffie|koek|crackers|wafels|chocola|boter|servet|tortilla|couscous|havermout|luiers|vaatwas/],
  ['g', /gehakt|kaas|ham$|vleeswaren|filet|worst|vlees|spek/]
];
export const gokEenheid = (n) => (GOK.find(([, r]) => r.test(n.trim().toLowerCase())) || [''])[0];
// '2 pakken vlokken' en 'vlokken 2 pakken' worden naam en hoeveelheid. '0,0 bier' en '7-up' blijven wat ze zijn.
export function splits(t) {
  const s = t.trim(), G = '(\\d{1,4}(?:[.,]\\d{1,2})?)', getal = (x) => parseFloat(x.replace(',', '.'));
  let m = s.match(new RegExp(`^${G}\\s*([\\p{L}×]+)\\s+(.+)$`, 'u')); if (m && getal(m[1]) > 0 && eenheid(m[2]) != null) return { n: m[3], q: getal(m[1]), u: eenheid(m[2]) };
  m = s.match(new RegExp(`^(.+?)\\s+${G}\\s*([\\p{L}]+)$`, 'u')); if (m && getal(m[2]) > 0 && eenheid(m[3]) != null) return { n: m[1], q: getal(m[2]), u: eenheid(m[3]) };
  m = s.match(/^(\d{1,3})\s+(\p{L}{3,}.*)$/u); if (m && Number(m[1]) > 0) return { n: m[2], q: Number(m[1]), u: '' };
  return { n: s, q: 0, u: '' };
}
