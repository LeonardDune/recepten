// Albert Heijn. Zoeken gaat via de onofficiële dienst achter de AH-app, zonder account.
// Bestellen gaat via een gewone link naar ah.nl, dus daar komt deze server niet aan te pas.
import { maakInfo } from './info.js';
const BASIS = () => process.env.AH_URL || 'https://api.ah.nl', KOP = { 'User-Agent': 'Appie/8.22.3', 'x-application': 'AHWEBSHOP', 'Content-Type': 'application/json', Accept: 'application/json' };
const SOORT = { G: /groente|fruit|aardappel|salade/i, V: /vlees|kip|vis|vega/i, Z: /zuivel|eieren|kaas|boter/i, D: /pasta|rijst|wereld|bak|ontbijt|brood/i, B: /pasta|wereld|sauzen|conserven|soep|wijn|olie/i, S: /kruiden|sauzen|soep|wereld/i, H: /huishouden|drogisterij|huisdier|baby/i };
let pas = null, tot = 0, halen = null;

async function token(vers) {
  if (!vers && pas && Date.now() < tot) return pas;
  halen ||= (async () => {
    const r = await fetch(BASIS() + '/mobile-auth/v1/auth/token/anonymous', { method: 'POST', headers: KOP, body: '{"clientId":"appie"}', signal: AbortSignal.timeout(9000) });
    if (!r.ok) throw new Error('AH token ' + r.status);
    const d = await r.json(); if (!d.access_token) throw new Error('AH token ontbreekt');
    pas = d.access_token; tot = Date.now() + Math.max(60, (d.expires_in || 3600) - 300) * 1000; return pas;
  })().finally(() => { halen = null; });
  return halen;
}
async function vraag(pad, body) {
  for (const vers of [false, true]) {
    const r = await fetch(BASIS() + pad, { ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}), headers: { ...KOP, Authorization: 'Bearer ' + await token(vers) }, signal: AbortSignal.timeout(9000) });
    if ((r.status === 401 || r.status === 403) && !vers) continue;
    if (!r.ok) throw new Error('AH ' + r.status);
    return r.json();
  }
}
// Van de aangeboden formaten de kleinste die op een scherp scherm nog netjes is.
const BEELD = ['https://static.ah.nl', 'https://static.ahold.com'];
const beeld = (p) => { const l = (p.images || []).filter((x) => typeof x?.url === 'string' && BEELD.some((b) => x.url.startsWith(b + '/')) && x.url.length <= 400).sort((a, b) => a.width - b.width); return (l.find((x) => x.width >= 160) || l.at(-1))?.url || null; };
const product = (p) => ({ id: String(p.webshopId), titel: String(p.title || '').slice(0, 140), maat: String(p.salesUnitSize || '').slice(0, 40), prijs: Math.round((p.currentPrice ?? p.priceBeforeBonus ?? 0) * 100) || null, img: beeld(p), soort: String(p.mainCategory || '') });

// De productpagina. De vraag volgt NiekNijland/albert-heijn-php (MIT), daar op 7 december 2026 tegen AH getest.
const VRAAG = `query ProductDetail($productId: Int!) { product(id: $productId) {
  title brand category summary highlights additionalInformation icons salesUnitSize webPath minBestBeforeDays
  priceV2 { now { amount } was { amount } unitInfo { description price { amount } } discount { description } }
  availability { isOrderable } imagePack { large { url } }
  tradeItem { contents { netContents drainedWeight servingsPerPackage statement } ingredients { statement allergens { contains mayContain } }
    nutritions { basisQuantity preparationState nutrients { name value } } storage { lifeSpan } origin { provenance } usage { servingSuggestion precautions } contact { name address } } } }`;
const ICOON = { VEGETARIAN: 'Vegetarisch', VEGAN: 'Veganistisch', ORGANIC: 'Biologisch', PRICE_FAVORITE: 'Prijsfavoriet', FROZEN: 'Diepvries', FAIRTRADE: 'Fairtrade', GLUTEN_FREE: 'Glutenvrij', LACTOSE_FREE: 'Lactosevrij' };
const EENHEID = { KG: 'kg', LT: 'liter', ST: 'stuk' }, geld = (n) => '€ ' + n.toFixed(2).replace('.', ',');
export function uitAh(p) {
  const pr = p.priceV2 || {}, t = p.tradeItem || {}, v = t.nutritions?.[0], maat = (x) => String(x || '').replace(/(\d)[.]0\b/, '$1').replace(/\bGram\b/, 'gram').replace(/\bMilliliter\b/, 'ml'), per = EENHEID[pr.unitInfo?.description];
  const ing = String(t.ingredients?.statement || '');
  return maakInfo({ titel: p.title, merk: p.brand, maat: p.salesUnitSize, prijs: pr.now?.amount * 100, was: pr.was?.amount * 100, per: per && pr.unitInfo.price?.amount ? `${geld(pr.unitInfo.price.amount)} per ${per}` : '', actie: pr.discount?.description, weg: p.availability?.isOrderable === false,
    beelden: (p.imagePack || []).map((x) => x.large?.url).filter((x) => BEELD.some((b) => String(x).startsWith(b + '/'))), kenmerken: (p.icons || []).map((i) => (/^NUTRISCORE_[A-E]$/.test(i) ? 'Nutri-Score ' + i.at(-1) : ICOON[i])).filter(Boolean),
    tekst: [p.summary, ...(p.highlights || []), p.additionalInformation].map((x) => String(x || '').replace(/\s+/g, ' ')).filter((x) => !x.startsWith('[')), ingredienten: /^\s*(ingredi[eë]nten:)?\s*waarvan/i.test(ing) ? '' : ing, bevat: t.ingredients?.allergens?.contains, mogelijk: t.ingredients?.allergens?.mayContain,
    voeding: v && { per: 'per ' + maat(v.basisQuantity), regels: (v.nutrients || []).map((n) => ({ naam: String(n.name || '').replace(/^waarvan /, ''), waarde: String(n.value || '').replace(/(\d)[.]0\b/g, '$1').replace(/(\d)[.](\d)/g, '$1,$2'), sub: /^waarvan/.test(n.name) })) },
    extra: [{ kop: 'Uitlekgewicht', tekst: maat(t.contents?.drainedWeight) }, { kop: 'Porties per verpakking', tekst: maat(t.contents?.servingsPerPackage) }, { kop: 'Houdbaarheid', tekst: p.minBestBeforeDays ? `Minimaal ${p.minBestBeforeDays} ${p.minBestBeforeDays === 1 ? 'dag' : 'dagen'} na bezorging` : '' }, { kop: 'Bewaren', tekst: [t.storage?.lifeSpan].flat().filter((x) => typeof x === 'string') }, { kop: 'Serveren', tekst: [t.usage?.servingSuggestion].flat().filter((x) => typeof x === 'string') }, { kop: 'Let op', tekst: [t.usage?.precautions].flat().filter((x) => typeof x === 'string') }, { kop: 'Herkomst', tekst: [t.origin?.provenance].flat().filter((x) => typeof x === 'string').map((x) => x.replace(/^#Maand;.*$/m, '').replace(/^#(\w+); /gm, '$1: ')) }, { kop: 'Producent', tekst: [t.contact?.name, t.contact?.address].filter(Boolean).join(', ') }],
    link: /^\/producten\//.test(p.webPath || '') ? 'https://www.ah.nl' + p.webPath : '' });
}

export default {
  id: 'ah', naam: 'Albert Heijn', kort: 'AH', beeld: BEELD,
  link: { begin: 'https://www.ah.nl/mijnlijst/add-multiple?', deel: 'p={id}:{aantal}', max: 80 },
  async zoek(q, afd) {
    // Een geplakte productlink werkt ook als het zoeken bij AH een keer uitvalt.
    const l = q.match(/\bwi(\d{1,9})(?:\/([\w-]+))?/i);
    if (l) return [{ id: l[1], titel: l[2] ? l[2].replace(/-/g, ' ') : 'AH-product ' + l[1], maat: '', prijs: null }];
    const d = await vraag('/mobile-services/product/search/v2?' + new URLSearchParams({ query: q, sortOn: 'RELEVANCE', size: '20', page: '0' }));
    const lijst = Array.isArray(d.products) ? d.products : (d.cards || []).flatMap((c) => c.products || []);
    const woord = new RegExp('(^|\\s)' + q.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '.') + '(en|s|es)?(\\s|$)', 'u');
    const punt = (p) => (afd && SOORT[afd]?.test(p.soort) ? 2 : 0) + (woord.test(p.titel.toLowerCase()) ? 1 : 0);
    return lijst.filter((p) => p.webshopId && p.title && p.isOrderable !== false && !p.isSponsored && !p.isVirtualBundle).map((p, i) => ({ p: product(p), i }))
      .sort((a, b) => punt(b.p) - punt(a.p) || a.i - b.i).slice(0, 12).map(({ p: { soort, ...p } }) => p);
  },
  async info(id) {
    try { const d = await vraag('/graphql', { query: VRAAG, variables: { productId: Number(id) } }); if (d?.data?.product) return uitAh(d.data.product); } catch (e) { console.error('AH productpagina:', e.message); }
    // Lukt dat niet, dan de gewone productkaart: minder, maar wel prijs, foto en omschrijving.
    const [p] = await vraag('/mobile-services/product/search/v2/products?' + new URLSearchParams({ ids: id, sortOn: 'INPUT_PRODUCT_IDS' }));
    if (!p) throw Object.assign(new Error('Albert Heijn kent dit product niet meer.'), { voorApp: true });
    return maakInfo({ titel: p.title, merk: p.brand, maat: p.salesUnitSize, prijs: (p.currentPrice ?? p.priceBeforeBonus) * 100, was: p.priceBeforeBonus * 100, per: p.unitPriceDescription, actie: p.isBonus && p.bonusMechanism, weg: p.isOrderable === false, beelden: [(p.images || []).filter((x) => BEELD.some((b) => String(x?.url).startsWith(b + '/'))).sort((a, b) => b.width - a.width)[0]?.url], kenmerken: [p.nutriscore && 'Nutri-Score ' + p.nutriscore], tekst: [p.descriptionHighlights], link: `https://www.ah.nl/producten/product/wi${p.webshopId}` });
  }
};
