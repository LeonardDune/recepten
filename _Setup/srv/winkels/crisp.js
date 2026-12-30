// Crisp. Heeft geen webwinkel en geen officiële koppeling; dit praat met dezelfde dienst als de app van Crisp.
// Werkwijze overgenomen uit MealieShopper en home-assistant-crisp (beide MIT). Inloggen gaat met een code per mail.
// Deze server zet producten in het mandje. Afrekenen gebeurt altijd in de app van Crisp zelf.
import { randomInt } from 'node:crypto';
import { lees, zet } from './geheim.js';
import { maakInfo } from './info.js';
const HUIS = 'https://crispapp.nl', BASIS = () => process.env.CRISP_URL || HUIS + '/v1', TEKENS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const fout = (tekst, x = {}) => Object.assign(new Error(tekst), { voorApp: true, ...x });
let wacht = null, dicht = 0;
const sleutel = () => lees('crisp').sleutel, klaar = () => !!sleutel(), bewaar = (s) => zet('crisp', s ? { sleutel: s } : {});

async function vraag(methode, pad, body, s = sleutel()) {
  if (Date.now() < dicht) throw fout('Crisp houdt verzoeken nu tegen. Probeer het over een uur nog eens.');
  if (!s) throw fout('Log in bij Crisp.', { inlog: true });
  const r = await fetch(BASIS() + pad, { method: methode, signal: AbortSignal.timeout(15000), headers: { Origin: HUIS, Authorization: 'bearer ' + s, 'X-Crisp-Agent': 'crisp/app/android/667', 'User-Agent': 'weekmenu/1.0 (persoonlijk gebruik)', Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 429) { dicht = Date.now() + 30 * 6e4; throw fout('Crisp houdt verzoeken nu tegen. Probeer het over een uur nog eens.'); }
  if (r.status === 401 || r.status === 403) { if (s === sleutel()) bewaar(null); throw fout('Log opnieuw in bij Crisp.', { inlog: true }); }
  if (!r.ok) throw Object.assign(new Error('Crisp ' + r.status), { status: r.status });
  return r.json();
}
const beeld = (p) => { const b = (p.images || []).find((x) => typeof x === 'string' && x); return !b ? null : b.startsWith(HUIS + '/') ? b : /^[^\s:/?#]{1,200}$/.test(b) ? `${HUIS}/blob/${encodeURIComponent(b)}?thumb=256` : null; };
// Crisp beschrijft zijn dienst nergens. Naam, prijs, leverancier en actie staan vast; voor de rest kijkt dit naar de
// namen die voor de hand liggen, en wat er niet is, laat de app weg.
const woord = (x) => (Array.isArray(x) ? x.map(woord).filter(Boolean).join(', ') : x && typeof x === 'object' ? woord(x.title ?? x.label ?? x.name ?? x.text ?? x.description) : typeof x === 'string' || typeof x === 'number' ? String(x) : ''), een = (p, ...n) => n.map((k) => woord(p[k])).find(Boolean) || '';
const rijtje = (x) => (Array.isArray(x) ? x.map(woord) : typeof x === 'string' ? x.split(/,\s*/) : []), gezien = new Map();
export function uitCrisp(p) {
  const v = [p.nutrition, p.nutritionalValues, p.nutrients, p.nutritionFacts].find((x) => x && typeof x === 'object'), prijs = parseFloat(p.price) * 100, m = p.supplier && typeof p.supplier === 'object' ? p.supplier : {};
  return maakInfo({ titel: p.title, merk: woord(p.supplier), maat: p.weightIndication || 'per stuk', prijs, was: parseFloat(p.basePrice) * 100, per: een(p, 'unitPrice', 'pricePerUnit'), actie: p.promotion?.isEmptyPromo ? '' : woord(p.promotion?.label) || woord(p.promotion?.title), weg: p.deliverable === false || !!p.unpublished,
    beelden: (p.images || []).map((b) => beeld({ images: [b] })?.replace('thumb=256', 'thumb=1024')), kenmerken: rijtje(p.labels), tekst: [een(p, 'description', 'descr', 'descrLong'), een(p, 'descrShort', 'subtitle')], ingredienten: een(p, 'ingredients', 'ingredientsText', 'ingredientDeclaration'), bevat: rijtje(p.allergens), mogelijk: rijtje(p.mayContain),
    voeding: v && { per: '', regels: Array.isArray(v) ? v.map((x) => ({ naam: x?.title ?? x?.name ?? x?.label, waarde: [x?.value ?? x?.amount, x?.unit].filter((y) => y != null).join(' ') })) : Object.entries(v).map(([naam, w]) => ({ naam, waarde: woord(w) })) },
    extra: [{ kop: 'Bewaren', tekst: een(p, 'storage', 'storageAdvice', 'preservation') }, { kop: 'Bereiding', tekst: een(p, 'preparation', 'usage') }, { kop: 'Herkomst', tekst: een(p, 'origin', 'country') }, { kop: 'Leverancier', tekst: een(m, 'description', 'descr', 'descrShort') }] });
}
const tel = (m, id) => { const p = m?.products?.[id]; return Math.max(0, Number(p?.count) || 0); };

export default {
  id: 'crisp', naam: 'Crisp', kort: 'Crisp', beeld: [HUIS], inlog: true, mailcode: true, tegelijk: 1, pauze: 350,
  klaar,
  async inloggen(email) {
    const s = Array.from({ length: 20 }, () => TEKENS[randomInt(TEKENS.length)]).join(''), d = await vraag('POST', '/user/login', { email, country: 'nl' }, s);
    if (d?.id) { bewaar(s); return { klaar: true }; }
    if (d?.error) throw fout(d.error === 'webLogin' ? 'Crisp kent dit e-mailadres niet. Maak eerst een account in de app van Crisp.' : 'Crisp weigert dit e-mailadres.');
    wacht = { s, email, tot: Date.now() + 15 * 6e4 }; return { code: true };
  },
  async code(code) {
    if (!wacht || wacht.tot < Date.now()) throw fout('Vraag een nieuwe code aan.', { inlog: true });
    const d = await vraag('POST', '/user/login', { email: wacht.email, code, country: 'nl' }, wacht.s);
    if (!d?.id) throw fout('Die code klopt niet.');
    bewaar(wacht.s); wacht = null; return { klaar: true };
  },
  async uitloggen() { if (klaar()) await vraag('POST', '/user/login', { logout: true }).catch(() => {}); bewaar(null); wacht = null; return { klaar: false }; },
  async zoek(q) {
    const d = await vraag('POST', '/search', { query: q, cursor: false, limit: 12 });
    if (gezien.size > 2000) gezien.clear();
    (d?.data || []).forEach((p) => gezien.set(String(p?.id), p));
    return (d?.data || []).filter((p) => (p.itemType || 'product') === 'product' && /^\d{1,12}$/.test(String(p.id)) && p.title && p.deliverable !== false && !p.unpublished)
      .map((p) => ({ id: String(p.id), titel: String(p.title).slice(0, 140), maat: String(p.weightIndication || 'per stuk').slice(0, 40), prijs: Math.round(parseFloat(p.price) * 100) || null, img: beeld(p) }));
  },
  async info(id) {
    let d; try { d = await vraag('GET', '/product/' + id); } catch (e) { if (e.voorApp || !gezien.has(id)) throw e; }
    const p = { ...gezien.get(id), ...(d?.product || d?.data || d) }; if (!p.title) throw fout('Crisp heeft dit product nu niet.');
    return uitCrisp(p);
  },
  // Crisp wil het nieuwe totaal per product. Weigert hij een groepje, dan gaan ze een voor een.
  async mandje(regels) {
    const wil = new Map(); regels.forEach(({ id, aantal }) => wil.set(id, (wil.get(id) || 0) + aantal));
    const gelukt = [], mislukt = [];
    const leg = async (ids) => {
      const voor = await vraag('GET', '/basket/main'), na = await vraag('PUT', '/basket/main', { products: Object.fromEntries(ids.map((id) => [id, { count: tel(voor, id) + wil.get(id), from: { screenName: 'weekmenu' } }])) });
      if (na?._error) return false;
      ids.forEach((id) => (tel(na, id) > tel(voor, id) ? gelukt : mislukt).push(id)); return true;
    };
    try { const ids = [...wil.keys()]; if (!(await leg(ids))) { if (ids.length === 1) mislukt.push(ids[0]); else for (const id of ids) if (!(await leg([id]))) mislukt.push(id); } } catch (e) {
      if (!e.voorApp && !gelukt.length) throw e;
      return { gelukt, mislukt, fout: e.voorApp ? e.message : 'Crisp is nu niet bereikbaar. Kijk in de app van Crisp wat er al in je mandje ligt.', inlog: !!e.inlog };
    }
    return { gelukt, mislukt };
  }
};
