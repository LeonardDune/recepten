// Casa Base, Italiaanse delicatessen (WooCommerce). De winkel vraagt automaten in robots.txt om adressen met een
// vraagteken over te slaan en 3 seconden te wachten tussen twee pagina's. Zoeken bij de winkel zelf kan dus niet.
// Daarom haalt dit de productenlijst uit de sitemap, zoekt daar zelf in en opent alleen de pagina's die passen.
// Alles wat gevonden is, blijft in /data staan, zodat een product de tweede keer meteen verschijnt.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { rustig, huis, plat, maakWoo, infoWoo } from './webshop.js';

const URL_ = 'https://www.casabase.nl', DAG = 864e5, haal = rustig('Casa Base', huis(URL_), 3000);
const pad = () => join(process.env.DATA_MAP || '/data', 'casabase.json');
let k = null;
const kast = () => { if (!k) { try { k = JSON.parse(readFileSync(pad(), 'utf8')); } catch { k = {}; } k = { t: 0, lijst: [], id: {}, p: {}, ...k }; } return k; };
const bewaar = () => { try { writeFileSync(pad() + '.tmp', JSON.stringify(k)); renameSync(pad() + '.tmp', pad()); } catch (e) { console.error('Casa Base bewaren:', e.message); } };

// Hoe het in de winkel heet, als dat anders is dan in de recepten.
const HEET = {
  pasta: 'penne rigate', macaroni: 'maccheroni', strikjespasta: 'farfalle', 'volkoren pasta': 'penne rigate volkoren', 'gepelde tomaten': 'san marzano tomaten', tomatenblokjes: 'tomatenpulp', tomatenpassata: 'tomaten passata', passata: 'tomaten passata', tomatenpuree: 'estratto pomodoro',
  olijfolie: 'extra vierge olijfolie', olijven: 'taggiasche olijven', 'zwarte olijven': 'taggiasche olijven', ansjovis: 'ansjovisfilet', pesto: 'pesto laboratorio', basilicumpesto: 'pesto laboratorio', 'balsamicoazijn': 'balsamico azijn', 'witte balsamicoazijn': 'witte balsamico', 'balsamico crème': 'crema aceto balsamico', appelciderazijn: 'appelazijn',
  'geroosterde paprika': 'geroosterde rode paprika', artisjokharten: 'gegrilde artisjok', risottorijst: 'carnaroli', truffelolie: 'witte truffelolie', eekhoorntjesbrood: 'porcini gedroogd', 'parmezaanse kaas': 'parmigiano reggiano', pecorino: 'pecorino romano', mozzarella: 'buffelmozzarella', burrata: 'burratina', prosciutto: 'prosciutto crudo', salami: 'salami'
};
const NIET = /pakket|pastabox|maaltijdbox|-kit|panini|accessoires|cadeau|proeverij|cafe-casabase|verse-pasta|in-olijfolie-gerookt/, APART = /truffel|peperoncino|knoflook|glutenvrij|volkoren|vegan|zwart|citroen|limoen|artisjok|pistache|walnoten|saffraan|inktvis|linzen|rode-pesto|bianco|nero|chips|taralli|focaccina|smeerpasta|jam|chutney|smaakmaker|sugo|risotto-/g;

async function lijst() {
  const c = kast();
  if (!c.lijst.length || Date.now() - c.t > 7 * DAG) {
    try {
      const uit = [...(await haal('/product-sitemap.xml', 'text')).matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*https:\/\/www\.casabase\.nl(\/[\w-]+\/[\w%-]+\/)\s*(?:\]\]>)?\s*<\/loc>/g)].map((m) => m[1]);
      if (!uit.length) throw new Error('geen producten in de sitemap');
      c.lijst = uit; c.t = Date.now(); bewaar();
    } catch (e) { if (!c.lijst.length) throw e; }
  }
  return c.lijst;
}
export function passend(paden, q) {
  const z = (HEET[q.toLowerCase().trim()] || q).toLowerCase(), w = z.split(/\s+/).map(plat).filter((x) => x.length > 2), heel = plat(z);
  if (!w.length) return [];
  return paden.filter((p) => !NIET.test(p)).map((p) => ({ p, s: p.split('/')[2] })).filter(({ s }) => w.every((x) => plat(s).includes(x)))
    .map((x) => ({ ...x, n: (plat(x.s).startsWith(heel) ? 1 : 0) + (plat(x.s).includes(heel) ? 1 : 0) - (x.s.match(APART) || []).filter((y) => !heel.includes(plat(y))).length - x.s.length / 100 })).sort((a, b) => b.n - a.n).map((x) => x.p);
}
async function nummer(p) {
  const c = kast(); if (c.id[p]) return c.id[p];
  const h = await haal(p, 'text'), m = h.match(/name=["']add-to-cart["'][^>]*?value=["'](\d+)["']/) || h.match(/value=["'](\d+)["'][^>]*?name=["']add-to-cart["']/) || h.match(/\bpostid-(\d+)\b/) || h.match(/\/wp-json\/wp\/v2\/product\/(\d+)/) || h.match(/rel=["']shortlink["'][^>]*?\?p=(\d+)/);
  if (!m) { console.error('Casa Base: geen productnummer op', p); return null; }
  c.id[p] = m[1]; bewaar(); return m[1];
}
async function product(p) {
  const c = kast(), id = await nummer(p); if (!id) return null;
  if (!c.p[id] || Date.now() - c.p[id].t > 2 * DAG) { const x = await haal('/wp-json/wc/store/v1/products/' + id); c.p[id] = { t: Date.now(), v: x?.type === 'simple' && x.is_in_stock !== false && x.is_purchasable !== false ? maakWoo(URL_, x) : null }; bewaar(); }
  return c.p[id].v;
}
export default {
  id: 'casabase', naam: 'Casa Base', kort: 'Casa Base', beeld: [URL_], tegelijk: 1, groep: 2,
  link: { begin: URL_ + '/checkout-link/?products=', deel: '{id}:{aantal}', tussen: ',', max: 100 },
  async zoek(q, afd, max = 5) {
    const uit = [];
    for (const p of passend(await lijst(), q).slice(0, max + 2)) { const x = await product(p); if (x) uit.push(x); if (uit.length >= max) break; }
    return uit;
  },
  info: (id) => infoWoo(URL_, haal, id)
};
