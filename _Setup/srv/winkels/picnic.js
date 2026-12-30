// Picnic. Werkt met de onofficiële bibliotheek picnic-api en vraagt een account.
// Deze server zet producten in het mandje. Afrekenen gebeurt altijd in de app van Picnic zelf.
import { randomBytes } from 'node:crypto';
import bieb from 'picnic-api';
import { lees, zet } from './geheim.js';
import { maakInfo } from './info.js';
const Client = bieb.default || bieb, BEELD = 'https://storefront-prod.nl.picnicinternational.com';
const wacht = (ms) => new Promise((k) => setTimeout(k, ms));
let klant = null, dicht = 0;

function client() {
  if (klant) return klant;
  let g = lees('picnic');
  if (!g.toestel) { g = { ...g, toestel: randomBytes(8).toString('hex').toUpperCase() }; zet('picnic', g); }
  return (klant = new Client({ countryCode: 'NL', deviceId: g.toestel, timeout: 15000, ...(g.sleutel ? { authKey: g.sleutel } : {}), ...(process.env.PICNIC_URL ? { url: process.env.PICNIC_URL } : {}) }));
}
const klaar = () => !!lees('picnic').sleutel;
const bewaar = (sleutel) => zet('picnic', { toestel: lees('picnic').toestel, ...(sleutel ? { sleutel } : {}) });
const fout = (tekst, x = {}) => Object.assign(new Error(tekst), { voorApp: true, ...x });
// Vertaalt wat er misgaat naar iets waar je wat aan hebt.
async function doe(f) {
  if (Date.now() < dicht) throw fout('Picnic houdt verzoeken nu tegen. Probeer het over een uur nog eens.');
  try { return await f(client()); } catch (e) {
    if (e.voorApp) throw e;
    if (e.blocked || e.status === 429) { dicht = Date.now() + 30 * 6e4; throw fout('Picnic houdt verzoeken nu tegen. Probeer het over een uur nog eens.'); }
    if (e.status === 401 || e.status === 403) { bewaar(null); klant = null; throw fout('Log opnieuw in bij Picnic.', { inlog: true }); }
    throw e;
  }
}
const ruim = () => { if (!klaar()) throw fout('Log in bij Picnic.', { inlog: true }); };

// Picnic zet opmaak in de tekst: sterretjes, kleuren en links.
const kaal = (t) => String(t ?? '').replace(/#\(#?\w{3,9}\)/g, '').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*|__|^#+ /gm, '').replace(/^\s*[-*] /gm, '• ').trim();
export function uitPicnic(p) {
  const isIng = (s) => /ingredi/i.test(s.title), isVoed = (s) => /voedingswaarde/i.test(s.title), secties = p.infoSections || [], rijen = p.nutritionRows || [];
  return maakInfo({ titel: p.name, merk: p.brand, maat: p.unitQuantity, prijs: p.displayPrice, was: p.originalPrice, per: kaal(p.unitPrice), actie: p.promotion?.label, beelden: (p.imageIds || []).map((i) => `${BEELD}/static/images/${encodeURIComponent(i)}/large.png`),
    kenmerken: [...(p.labels || []), ...(p.tags || [])].map((x) => kaal(x.text)).filter((x) => x !== p.promotion?.label), tekst: [kaal(p.description), ...(p.highlightItems || []).map((h) => kaal(h.text))],
    ingredienten: kaal(secties.find(isIng)?.content), bevat: p.allergenGroups?.contains?.map((x) => kaal(x.text)), mogelijk: p.allergenGroups?.mayContain?.map((x) => kaal(x.text)),
    voeding: { per: rijen.find((r) => !r.value && /per/i.test(r.label))?.label.toLowerCase(), regels: rijen.filter((r) => r.value).map((r) => ({ naam: kaal(r.label).replace(/^waarvan /, ''), waarde: kaal(r.value).replace(/\s*\/$/, ''), sub: !r.isCategory })) },
    extra: secties.filter((s) => !isIng(s) && !(isVoed(s) && rijen.length)).map((s) => ({ kop: kaal(s.title), tekst: kaal(s.content) })) });
}

export default {
  id: 'picnic', naam: 'Picnic', kort: 'Picnic', beeld: [BEELD], inlog: true, tegelijk: 1, pauze: 350,
  klaar,
  async inloggen(email, wachtwoord) {
    klant = null; bewaar(null); const c = client();
    let r;
    try { r = await c.auth.login(email, wachtwoord); } catch (e) { klant = null; if (e.status === 401 || e.status === 400) throw fout('E-mailadres of wachtwoord klopt niet.'); return doe(() => { throw e; }); }
    if (r.secondFactorAuthenticationRequired) { await doe((k) => k.auth.generate2FACode('SMS')); return { code: true }; }
    bewaar(r.authKey); return { klaar: true };
  },
  async code(code) {
    if (!klant) throw fout('Begin opnieuw met inloggen.', { inlog: true });
    try { const r = await klant.auth.verify2FACode(code); bewaar(r.authKey); return { klaar: true }; } catch (e) { if (e.status === 400 || e.status === 401) throw fout('Die code klopt niet.'); throw e; }
  },
  async uitloggen() { if (klaar()) await client().auth.logout().catch(() => {}); bewaar(null); klant = null; return { klaar: false }; },
  async zoek(q) {
    ruim();
    const r = await doe((c) => c.catalog.getSearchResults(q)), gezien = new Set();
    return (r.products?.sections || []).flatMap((s) => s.products).filter((p) => !p.isUnavailable && !gezien.has(p.id) && gezien.add(p.id)).slice(0, 12)
      .map((p) => ({ id: p.id, titel: [p.namePrefix, p.name].filter(Boolean).join(' ').slice(0, 140), maat: (p.unitQuantity || '').split(', ')[0].slice(0, 40), prijs: p.displayPrice || null, img: p.imageId ? `${BEELD}/static/images/${encodeURIComponent(p.imageId)}/small.png` : null }));
  },
  async info(id) {
    ruim();
    try { return uitPicnic(await doe((c) => c.catalog.getProduct(id))); } catch (e) { if (e.name === 'ProductNotFoundError') throw fout('Picnic heeft dit product nu niet.'); throw e; }
  },
  // Zet de regels een voor een in het mandje. Wat Picnic weigert, komt terug bij `mislukt`.
  async mandje(regels) {
    ruim(); const gelukt = [], mislukt = [];
    for (const { id, aantal } of regels) {
      try { await doe((c) => c.cart.addProductToCart(id, aantal)); gelukt.push(id); } catch (e) { if (e.voorApp) return { gelukt, mislukt, fout: e.message, inlog: !!e.inlog }; console.error('Picnic mandje:', e.status || e.name); mislukt.push(id); }
      await wacht(250);
    }
    return { gelukt, mislukt };
  }
};
