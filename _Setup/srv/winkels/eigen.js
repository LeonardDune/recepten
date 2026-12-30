// Winkels die je zelf in de app toevoegt. Ze staan in de opslag onder 'shop:<id>' en tellen verder mee als elke andere winkel.
//   soort   lijst (zelf heen, of bellen en mailen), woo of shopify (de app zoekt er en vult het mandje)
//   oud     eerdere namen, zodat regels in de productlijst van de vault herkend blijven
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { randomInt } from 'node:crypto';
import { WINKELS } from './index.js';
import { woo, shopify, huis } from './webshop.js';

const VAST = [...WINKELS], zeg = (t, x) => Object.assign(new Error(t), { voorApp: true, ...x });
const kop = { 'User-Agent': 'weekmenu/1.0 (persoonlijk gebruik)', Accept: 'application/json, text/html' };
const net = (t, n) => (typeof t === 'string' ? t.replace(/[|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '');
const kortNaam = (t) => { if (t.length <= 14) return t; let uit = ''; for (const w of t.split(' ')) { if ((uit + ' ' + w).trim().length > 14) break; uit = (uit + ' ' + w).trim(); } return uit || t.slice(0, 13) + '…'; };
const maak = (id, x) => { const b = { id, naam: x.naam, kort: kortNaam(x.naam) }, w = x.soort === 'woo' ? woo({ ...b, url: x.url }) : x.soort === 'shopify' ? shopify({ ...b, url: x.url }) : { ...b, lijst: true, mail: x.mail, tel: x.tel }; return Object.assign(w, { eigen: true, site: x.url || '', oud: x.oud || [] }); };

// Zet de eigen winkels uit de opslag achter de vaste.
export function zetEigen(op) { WINKELS.splice(0, WINKELS.length, ...VAST, ...op.sleutels('shop:').map((k) => maak(k.slice(5), op.get(k)))); }

// Alleen gewone adressen op internet, geen apparaten in het eigen netwerk.
export const prive = (ip) => /^(0|10|127)\.|^169\.254\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^(22[4-9]|2[3-5]\d)\.|^(::|f[cde]|ff)/i.test(ip.replace(/^::ffff:(?=\d+\.)/i, ''));
async function adres(t) {
  let u; try { u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t); } catch { throw zeg('Dat is geen geldig webadres.'); }
  if (!u.hostname.includes('.') || isIP(u.hostname.replace(/[[\]]/g, '')) || (u.port && u.port !== '443' && u.port !== '80')) throw zeg('Dat is geen geldig webadres.');
  if (!process.env.WEBSHOP_URL) { const ips = await lookup(u.hostname, { all: true }).catch(() => []); if (!ips.length) throw zeg('Dit webadres bestaat niet of is nu niet bereikbaar.'); if (ips.some((x) => prive(x.address))) throw zeg('Dat is geen geldig webadres.'); }
  return 'https://' + u.hostname;
}
const haal = (h, pad) => fetch(huis(h)() + pad, { headers: kop, redirect: 'manual', signal: AbortSignal.timeout(12000) });
// Volgt een doorverwijzing van de voorpagina, bijvoorbeeld naar www. Alles daarna gaat naar dat ene adres.
async function thuis(h) {
  for (let i = 0; i < 4; i++) {
    const r = await haal(h, '/').catch(() => { throw zeg('Deze website is nu niet bereikbaar.'); }); r.body?.cancel().catch(() => {});
    if (r.status === 403 || r.status === 429) throw zeg('Deze website houdt de app tegen.', { kanLijst: true });
    const naar = r.status >= 300 && r.status < 400 && r.headers.get('location'); if (!naar) return h;
    const n = await adres(new URL(naar, h + '/').href); if (n === h) return h; h = n;
  }
  return h;
}
const json = async (h, pad) => { try { const r = await haal(h, pad); return r.ok ? await r.json() : null; } catch { return null; } };
// Welke webshopsoftware draait er, en kan een link het mandje vullen?
export async function herken(t) {
  const h = await thuis(await adres(t));
  const s = await json(h, '/search/suggest.json?' + new URLSearchParams({ q: 'a', 'resources[type]': 'product', 'resources[limit]': '1' }));
  if (Array.isArray(s?.resources?.results?.products)) return { url: h, soort: 'shopify' };
  const w = await json(h, '/wp-json/wc/store/v1/products?per_page=1');
  if (Array.isArray(w) && w[0]?.prices) {
    // Een nieuwe WooCommerce stuurt deze link door naar het mandje, met een melding dat er niets in zit. Een oudere kent hem niet.
    const r = await haal(h, '/checkout-link/?products=0:1').catch(() => null); r?.body?.cancel().catch(() => {});
    if (r && r.status >= 300 && r.status < 400 && /[?&](wc_error|session)=/.test(r.headers.get('location') || '')) return { url: h, soort: 'woo' };
  }
  throw zeg('De app kan het mandje van deze webshop niet vullen.', { kanLijst: true });
}

const plat = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), host = (t) => { try { return new URL(t).hostname.replace(/^www\./, ''); } catch { return ''; } };
// Voegt een winkel toe, of wijzigt er een (`id`). Geeft het id terug.
export async function bewaar(op, d) {
  const nu = d.id ? op.get('shop:' + d.id) : null; if (d.id && !nu) throw zeg('Deze winkel is er niet meer.');
  const naam = net(d.naam, 40), url = net(d.url, 300), mail = net(d.mail, 120), tel = net(d.tel, 20), andere = WINKELS.filter((w) => w.id !== d.id);
  if (!naam) throw zeg('Vul een naam in.');
  if (mail && !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(mail)) throw zeg('Dat e-mailadres klopt niet.');
  if (tel && !/^\+?[\d ()-]{6,}$/.test(tel)) throw zeg('Dat telefoonnummer klopt niet.');
  if (andere.some((w) => [w.naam, w.kort, w.id].some((x) => plat(x) === plat(naam)))) throw zeg('Er is al een winkel met die naam.');
  if (!d.id && op.sleutels('shop:').length >= 40) throw zeg('Er passen geen winkels meer bij.');
  let soort = 'lijst', site = '';
  if (url) {
    const a = await adres(url);
    if (nu?.url && host(nu.url) === host(a) && (nu.soort !== 'lijst' || d.alsLijst)) ({ soort, url: site } = nu);
    else if (d.alsLijst) site = a;
    else ({ soort, url: site } = await herken(url));
    const dubbel = andere.find((w) => [w.site, w.link?.begin].some((x) => x && host(x) === host(site))); if (dubbel) throw zeg(`Deze webshop staat er al: ${dubbel.naam}.`);
  }
  let id = d.id; while (!id || (!d.id && WINKELS.some((w) => w.id === id))) id = 'eigen' + Array.from({ length: 8 }, () => String.fromCharCode(97 + randomInt(26))).join('');
  const oud = [...new Set([...(nu?.oud || []), nu?.naam].filter((x) => x && x !== naam))].slice(-5);
  op.zet({ ...(nu && (nu.soort !== soort || nu.url !== site) ? wisKeuzes(op, id, /^product:/) : {}), ['shop:' + id]: { naam, soort, url: site, mail, tel, oud } }, true); zetEigen(op); return id;
}
// De keuzes die bij een winkel horen: het gekozen product, het aantal, wat er verstuurd is en welke boodschap erheen gaat.
const wisKeuzes = (op, id, welke = /./) => Object.fromEntries(['product:', 'aantal:', 'verstuurd:', 'winkel:', 'soort:', 'mee:'].flatMap((b) => op.sleutels(b)).filter((k) => welke.test(k) && (/^(winkel|soort|mee):/.test(k) ? op.get(k) === id : k.startsWith('product:') ? k.startsWith(`product:${id}:`) : k.split(':')[2] === id)).map((k) => [k, null]));
export function haalWeg(op, id) { if (!op.get('shop:' + id)) throw zeg('Deze winkel is er niet meer.'); op.zet({ ...wisKeuzes(op, id), ['shop:' + id]: null }, true); zetEigen(op); }
