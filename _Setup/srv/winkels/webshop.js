// Webshops op WooCommerce of Shopify. Beide hebben een open zoekdienst en een link die het mandje vult, zonder account.
// Een webshop erbij: één regel onderaan. De verzoeken gaan rustig achter elkaar, want kleine winkels knijpen snel af.
import { maakInfo, regel } from './info.js';
export const plat = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const TEKEN = { amp: '&', quot: '"', apos: "'", nbsp: ' ', lt: '<', gt: '>', euml: 'ë', eacute: 'é', plusmn: '±' };
const tekst = (t) => String(t ?? '').replace(/<[^>]*>/g, ' ').replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => { const c = parseInt(n, x ? 16 : 10); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; }).replace(/&(\w+);/g, (m, n) => TEKEN[n] ?? ' ').replace(/\s+/g, ' ').trim();
const GEWICHT = /(\d+(?:[.,]\d+)?)\s?-?(kg|kilo|gram|gr|g|ml|cl|liter|ltr|l)\b/i;
const maatUit = (...bronnen) => { for (const b of bronnen) { const m = tekst(b).match(GEWICHT); if (m) return `${m[1]} ${{ kilo: 'kg', gram: 'g', gr: 'g', liter: 'l', ltr: 'l' }[m[2].toLowerCase()] || m[2].toLowerCase()}`; } return 'per stuk'; };
// Een bewerkte variant is zelden wat er in een recept staat, tenzij je erom vraagt.
const ANDERS = /gerookt|sashimi|crispy|spies|surprise|salade|kroket|kruiden met|gedroogd|gemalen|poeder|diepvries|mix\b/gi;
const punt = (naam, q) => { const n = plat(naam), z = plat(q); return (n.startsWith(z) ? 1.5 : 0) + (plat(naam.split(/[\s,]+/).slice(0, 2).join('')).includes(z) ? 1 : 0) - (naam.match(ANDERS) || []).filter((x) => !q.toLowerCase().includes(x.toLowerCase())).length; };
const past = (naam, q) => { const n = plat(naam), w = q.split(/\s+/).map(plat).filter((x) => x.length > 2); return w.length ? w.every((x) => n.includes(x)) : n.includes(plat(q)); };

export function rustig(naam, basis, pauze) {
  let rij = Promise.resolve(), dicht = 0;
  const stop = () => { if (Date.now() < dicht) throw Object.assign(new Error(`${naam} houdt zoekopdrachten nu even tegen. Probeer het over een kwartier nog eens.`), { voorApp: true }); };
  const vraag = async (pad, vorm) => {
    stop();
    const r = await fetch(basis() + pad, { headers: { Accept: vorm === 'text' ? 'text/html, application/xml' : 'application/json', 'User-Agent': 'weekmenu/1.0 (persoonlijk gebruik)' }, signal: AbortSignal.timeout(12000) });
    if (r.status === 429 || r.status === 403) { dicht = Date.now() + 15 * 6e4; stop(); }
    if (!r.ok) throw new Error(`${naam} ${r.status}`);
    return vorm === 'text' ? r.text() : r.json();
  };
  return (pad, vorm) => { const v = rij.then(() => vraag(pad, vorm)); rij = v.catch(() => {}).then(() => new Promise((k) => setTimeout(k, process.env.WEBSHOP_URL ? 0 : pauze))); return v; };
}
export const huis = (h) => () => (process.env.WEBSHOP_URL ? process.env.WEBSHOP_URL + '/' + new URL(h).hostname : h);

const beeldWoo = (url, p) => { const b = p.images?.[0]?.thumbnail || p.images?.[0]?.src; return typeof b === 'string' && b.startsWith(new URL(url).origin + '/') && b.length <= 400 ? b : null; };
export const maakWoo = (url, p, bij = '') => ({ id: String(p.id), titel: tekst(p.name).split(/,\s/)[0].slice(0, 140), maat: maatUit(bij, p.name, p.short_description, p.description), prijs: Math.round(Number(p.prices?.price) / 10 ** ((p.prices?.currency_minor_unit ?? 2) - 2)) || null, img: beeldWoo(url, p) });

// De productpagina van WooCommerce. Een gewicht (variant) heeft zelf weinig tekst; die staat bij het hoofdproduct.
export async function infoWoo(url, haal, id) {
  const API = '/wp-json/wc/store/v1/products/', x = await haal(API + id), h = x.type === 'variation' && x.parent ? await haal(API + x.parent) : x, eerst = (...l) => l.find((y) => y && (!Array.isArray(y) || y.length)), deel = 10 ** ((x.prices?.currency_minor_unit ?? 2) - 2), eigen = new URL(url).origin + '/';
  return maakInfo({ titel: tekst(h.name), merk: h.brands?.[0]?.name, maat: maakWoo(url, x, x.variation).maat, prijs: x.prices?.price / deel, was: x.prices?.regular_price / deel, weg: x.is_in_stock === false, beelden: [...(x.images || []), ...(h.images || [])].map((b) => b.src || b.thumbnail).filter((b) => String(b).startsWith(eigen)),
    tekst: [eerst(x.short_description, h.short_description), eerst(h.description, x.description)], extra: [...(h.attributes || []).filter((a) => a.terms?.length && !a.has_variations).map((a) => ({ kop: a.name, tekst: a.terms.map((t) => t.name).join(', ') })), { kop: 'Soort', tekst: (h.categories || []).map((c) => regel(c.name)).join(', ') }, { kop: 'Voorraad', tekst: x.low_stock_remaining ? `Nog ${x.low_stock_remaining}` : '' }, { kop: 'Beoordeling', tekst: h.review_count > 0 ? `${String(h.average_rating).replace('.', ',')} van 5, ${h.review_count} beoordelingen` : '' }, { kop: 'Artikelnummer', tekst: x.sku }],
    link: String(h.permalink).startsWith(eigen) ? h.permalink : '' });
}

// heet: hoe de winkel iets noemt. nietMee: categorieën die niet met de post meekunnen.
export function woo({ id, naam, kort, url, pauze = 700, heet = {}, nietMee = null }) {
  const haal = rustig(naam, huis(url), pauze), API = '/wp-json/wc/store/v1/products?', goed = (p) => p.is_in_stock !== false && p.is_purchasable !== false && /^\d+$/.test(String(p.id));
  const maak = (p, bij) => maakWoo(url, p, bij);
  return {
    id, naam, kort, beeld: [new URL(url).origin], tegelijk: 1,
    link: { begin: url + '/checkout-link/?products=', deel: '{id}:{aantal}', tussen: ',', max: 100 },
    async zoek(q) {
      q = heet[q.toLowerCase().trim()] || q;
      const alle = await haal(API + new URLSearchParams({ search: q, per_page: '20' })), uit = [];
      const lijst = (Array.isArray(alle) ? alle : []).filter((p) => p.name && p.is_in_stock !== false && !(nietMee && (p.categories || []).some((c) => nietMee.test(c.name))) && past(tekst(p.name), q)).map((p, i) => [p, punt(tekst(p.name), q), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]);
      let keuzes = 0;
      for (const p of lijst.slice(0, 12)) {
        if (p.type === 'simple') { if (goed(p)) uit.push(maak(p)); } else if (p.type === 'variable' && keuzes < 2) {
          // Per gewicht een eigen nummer; het kleinste pak eerst.
          keuzes += 1; const v = await haal(API + new URLSearchParams({ type: 'variation', parent: p.id, per_page: '20' }));
          uit.push(...(Array.isArray(v) ? v : []).filter(goed).map((x) => maak(x, x.variation)).sort((a, b) => (a.prijs || 0) - (b.prijs || 0)).slice(0, 4));
        }
      }
      return uit.slice(0, 12);
    },
    info: (nr) => infoWoo(url, haal, nr)
  };
}

// taal: het pad van de Nederlandse winkel. heet: hoe de winkel iets noemt. nietMee: labels van producten die niet met de post meekunnen.
export function shopify({ id, naam, kort, url, pauze = 300, taal = '', heet = {}, nietMee = [] }) {
  const haal = rustig(naam, huis(url), pauze), pagina = new Map(), beeld = (b, breed = 256) => { const x = typeof b === 'string' && b.startsWith('//') ? 'https:' + b : b; return typeof x === 'string' && x.startsWith('https://cdn.shopify.com/') && x.length <= 380 ? x + (x.includes('?') ? '&' : '?') + 'width=' + breed : null; };
  return {
    id, naam, kort, beeld: ['https://cdn.shopify.com'], tegelijk: 1,
    link: { begin: url + '/cart/', deel: '{id}:{aantal}', tussen: ',', einde: '?storefront=true', max: 100 },
    async zoek(q) {
      q = heet[q.toLowerCase().trim()] || q;
      const d = await haal(taal + '/search/suggest.json?' + new URLSearchParams({ q, 'resources[type]': 'product', 'resources[limit]': '10' })), uit = [];
      const lijst = (d?.resources?.results?.products || []).filter((p) => p.available && /^[\w%-]+$/.test(p.handle || '') && past(p.title + ' ' + p.handle, q)).map((p, i) => [p, punt(p.title, q), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]);
      // Het mandje werkt met het nummer van de variant, en dat staat alleen bij het product zelf.
      let goed = 0;
      for (const p of lijst) {
        if (goed === 5) break;
        const x = await haal(`${taal}/products/${p.handle}.js`);
        if ((x?.tags || []).some((t) => nietMee.includes(String(t).toLowerCase()))) continue;
        goed += 1; const v = (x?.variants || []).filter((y) => y.available && /^\d+$/.test(String(y.id)));
        if (pagina.size > 3000) pagina.clear();
        v.forEach((y) => pagina.set(String(y.id), p.handle));
        uit.push(...v.slice(0, 3).map((y) => ({ id: String(y.id), titel: tekst(x.title).slice(0, 140), maat: maatUit(y.title, x.title, p.handle.replace(/(\d)-(?=\d*(?:kg|g|ml|l)$)/, '$1.')), prijs: Number.isInteger(y.price) ? y.price : null, img: beeld(x.featured_image) })));
      }
      return uit;
    },
    // De winkel kent een product alleen op naam. Is die niet bekend, dan zoeken we hem terug op de titel.
    async info(nr, titel) {
      let x = null, h = pagina.get(nr), v = null; const pak = async (p) => { x = await haal(`${taal}/products/${p}.js`); h = p; v = (x?.variants || []).find((y) => String(y.id) === nr); };
      if (h) await pak(h);
      else if (titel) { const d = await haal(taal + '/search/suggest.json?' + new URLSearchParams({ q: titel, 'resources[type]': 'product', 'resources[limit]': '5' })); for (const p of (d?.resources?.results?.products || []).filter((y) => /^[\w%-]+$/.test(y.handle || ''))) { await pak(p.handle); if (v) break; } }
      if (!v) throw Object.assign(new Error(`${naam} heeft dit product nu niet.`), { voorApp: true });
      pagina.set(nr, h);
      return maakInfo({ titel: tekst(x.title), merk: x.vendor, maat: maatUit(v.title, x.title, h), prijs: v.price, was: v.compare_at_price, weg: !v.available, beelden: [v.featured_image?.src, ...(x.images || [])].map((b) => beeld(b, 800)), tekst: [x.description], extra: [{ kop: 'Artikelnummer', tekst: v.sku }, { kop: 'Barcode', tekst: v.barcode }], link: `${url}${taal}/products/${h}?variant=${nr}` });
    }
  };
}

export const afslag = woo({ id: 'afslag', naam: 'Vis van de Afslag', kort: 'Afslag', url: 'https://www.visvandeafslag.nl' });
export const mittal = woo({ id: 'mittal', naam: 'Supermarkt Mittal', kort: 'Mittal', url: 'https://supermarktmittal.nl' });
// Diepvries verkoopt Highway alleen in de winkel in Rotterdam en Spijkenisse.
export const highway = woo({ id: 'highway', naam: 'Highway Tropische Supermarkt', kort: 'Highway', url: 'https://highwaysupermarkt.nl', nietMee: /diepvries/i, heet: { palmolie: 'palm oil', 'zwarte-ogenbonen': 'black eye beans' } });
export const milobi = shopify({ id: 'milobi', naam: 'Toko Milobi', kort: 'Milobi', url: 'https://tokomilobi.nl', heet: {
  'masa harina': 'maseca', hominy: 'maiz pozolero', tomatillo: 'tomatillo entero', annattopoeder: 'achiote molido', 'ancho chili': 'chile ancho', 'guajillo chili': 'chile guajillo', 'pasilla chili': 'chile pasilla', 'árbol-peper': 'chile arbol', chipotlepeper: 'chile chipotle',
  'tajín kruiden': 'tajin clasico', 'tajín-kruiden': 'tajin clasico', palmolie: 'palm oil', 'zwarte-ogenbonen': 'black eye', ebi: 'crayfish'
} });
export const tjin = shopify({ id: 'tjin', naam: "Tjin's Toko", kort: "Tjin's", url: 'https://www.tjinstoko.com' });
// Vers en diepvries bezorgt Dun Yong alleen in Amsterdam, dus dat stelt de app niet voor.
export const dunyong = shopify({ id: 'dunyong', naam: 'Toko Dun Yong', kort: 'Dun Yong', url: 'https://dunyong.com', taal: '/nl', nietMee: ['refrigerated', 'frozen'], heet: { trassi: 'trassie belachan', terasi: 'trassie belachan', trassie: 'trassie belachan', ketjap: 'ketjap manis zoete', 'ketjap manis': 'ketjap manis zoete' } });
export const broodbakken = shopify({ id: 'broodbakken', naam: 'Zelfbroodbakken', kort: 'Zelfbroodbakken', url: 'https://www.zelfbroodbakken.nl', heet: {
  bloem: 'universeel bloem', speltbloem: 'spelt bloem', basterdsuiker: 'bastardsuiker wit', 'witte basterdsuiker': 'bastardsuiker wit', 'bruine basterdsuiker': 'bastardsuiker bruin', 'donkerbruine basterdsuiker': 'bastardsuiker bruin', 'lichtbruine basterdsuiker': 'bastardsuiker geel',
  'baking soda': 'natriumbicarbonaat', gist: 'bruggeman gist', instantgist: 'bruggeman gist', vanillesuiker: 'vanille suiker', amandelschaafsel: 'amandel schaafsel', chocolade: 'smelt chocolade puur', 'pure chocolade': 'smelt chocolade puur', melkchocolade: 'smelt chocolade melk', 'witte chocolade': 'smelt chocolade wit'
} });
