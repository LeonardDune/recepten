// Zoekt recepten op de sites uit de tabel "## Zoeken" in _Setup/Receptfeeds.md en maakt er een voorlopige notitie van.
//   zoek   de zoekfunctie van de site; {q} is het zoekwoord
//   lijst  de openbare paginalijst (sitemap) of een overzicht met {n} als bladzijde en achter # het begin van de receptlinks
// Sites waarvan robots.txt zoeken verbiedt, staan op 'lijst'. Weigert een site, dan stopt het daar.
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { readFileSync, existsSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { prive } from './winkels/eigen.js';

const { engels: ENG } = JSON.parse(readFileSync(new URL('./woorden.json', import.meta.url), 'utf8'));
const TERUG = new Map(); for (const [e, n] of Object.entries(ENG)) if (!TERUG.has(n) || e.length < TERUG.get(n).length) TERUG.set(n, e);
const { keukens: KEUKENS, labels: LABELS } = JSON.parse(readFileSync(new URL('./keukens.json', import.meta.url), 'utf8'));
const FEEDS = '_Setup/Receptfeeds.md', IN = '_Setup/Binnengekomen', DAG = 864e5, MAXB = 8e6, OPEN = 6, DIEP = 10, GENOEG = 4, WACHT = 45000;
const zeg = (t) => Object.assign(new Error(t), { voorApp: true });
// Vers vlees en vis: wie kip heeft, is ook geholpen met een recept voor kippendij.
const VERWANT = { kip: ['kipfilet', 'kippendij', 'kippenpoten', 'kippenbouten', 'piepkuiken'], rundvlees: ['biefstuk', 'runderlappen', 'schouderlappen', 'schenkel', 'soepvlees', 'entrecote'], varkensvlees: ['varkensschouder', 'varkenskarbonade', 'schouderkarbonade', 'varkensbuik', 'speklap'], lamsvlees: ['lamslappen', 'schapenvlees'], zalm: ['zalmfilet'], gehakt: ['rundergehakt', 'varkensgehakt'], rundergehakt: ['gehakt'], paddenstoel: ['champignon', 'kastanjechampignon', 'shiitake', 'wilde paddenstoelen'], champignon: ['kastanjechampignon', 'paddenstoel'], kastanjechampignon: ['champignon', 'paddenstoel'], garnalen: ['rauwe garnalen', 'gamba', 'grote garnalen'], 'rauwe garnalen': ['garnalen', 'gamba', 'grote garnalen'], paprika: ['rode paprika', 'groene paprika', 'gele paprika', 'oranje paprika'], 'rode paprika': ['paprika'], 'gele paprika': ['paprika'], 'oranje paprika': ['paprika'], ui: ['witte ui', 'rode ui'], kool: ['witte kool', 'groene kool', 'spitskool'], 'witte kool': ['kool'], 'groene kool': ['kool'], pompoen: ['flespompoen', 'gele pompoen'], flespompoen: ['pompoen'], asperge: ['witte asperge'], tomaat: ['roma-tomaat', 'kerstomaatjes'], linzen: ['gele linzen', 'berglinzen'], bier: [], yoghurt: ['griekse yoghurt'], slagroom: ['room'], room: ['slagroom'] };

const cellen = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
export function leesSites(md) {
  const deel = String(md).split(/^## Zoeken[ \t]*\r?$/m)[1]; if (!deel) return [];
  return deel.split(/^## /m)[0].split(/\r?\n/).filter((r) => r.startsWith('|')).slice(2).map(cellen)
    .filter((c) => c[0] && c[4]?.toLowerCase() === 'ja' && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i.test(c[2]) && ['zoek', 'lijst'].includes(c[1]))
    .map(([naam, manier, adres, taal, , , keuken = '']) => ({ naam, manier, adres, taal: taal === 'nl' ? 'nl' : 'en', host: kaalHost(adres), keukens: keuken.split(',').map((x) => LABELS[x.trim().toLowerCase()]).filter(Boolean) }));
}
const kaalHost = (u) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };
export const sleutel = (u) => { try { const x = new URL(u); return kaalHost(u) + x.pathname.replace(/\/+$/, '').toLowerCase(); } catch { return ''; } };

// Haalt een pagina op, alleen bij de site zelf en nooit in het eigen netwerk.
async function haalWeb(url, host) {
  for (let i = 0; i < 5; i++) {
    const u = new URL(url);
    if (u.protocol !== 'https:' || kaalHost(url) !== host || u.port || isIP(u.hostname)) throw new Error('ander adres');
    let naar = url;
    if (process.env.BRON_URL) naar = `${process.env.BRON_URL}/${u.hostname}${u.pathname}${u.search}`;
    else if ((await lookup(u.hostname, { all: true })).some((x) => prive(x.address))) throw new Error('eigen netwerk');
    const r = await fetch(naar, { headers: { 'User-Agent': 'weekmenu/1.0 (persoonlijk gebruik)' }, redirect: 'manual', signal: AbortSignal.timeout(15000) });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { await r.body?.cancel(); url = new URL(r.headers.get('location'), url).href.replace(/^http:/, 'https:'); continue; }
    if (!r.ok) { await r.body?.cancel(); throw Object.assign(new Error('status ' + r.status), { status: r.status }); }
    const d = []; let n = 0; for await (const c of r.body) { n += c.length; if (n > MAXB) throw new Error('te groot'); d.push(c); }
    let b = Buffer.concat(d); if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b, { maxOutputLength: MAXB });
    return b.toString('utf8');
  }
  throw new Error('te veel doorverwijzingen');
}

// --- lezen van een receptpagina ---
const NAMEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', frac12: '½', frac14: '¼', frac34: '¾', deg: '°', ndash: '–', mdash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', eacute: 'é', egrave: 'è', euml: 'ë', iuml: 'ï', ntilde: 'ñ', ccedil: 'ç', times: '×', auml: 'ä', ouml: 'ö', uuml: 'ü', aacute: 'á', iacute: 'í', oacute: 'ó', uacute: 'ú' };
const teken = (n) => { try { return String.fromCodePoint(n); } catch { return ''; } };
const teksten = (t) => String(t).replace(/&#(\d+);/g, (_, n) => teken(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => teken(parseInt(n, 16))).replace(/&([a-z0-9]+);/gi, (h, n) => NAMEN[n] ?? NAMEN[n.toLowerCase()] ?? h);
const net = (t) => teksten(teksten(String(t ?? '')).replace(/<[^>]*>/g, ' ')).replace(/[[\]]/g, '').replace(/\(\(([^()]*)\)\)/g, '($1)').replace(/\s+/g, ' ').replace(/ ([,.;:)])/g, '$1').trim();
const lijst = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
function* receptenIn(o) {
  if (Array.isArray(o)) { for (const x of o) yield* receptenIn(x); return; }
  if (!o || typeof o !== 'object') return;
  if (lijst(o['@type']).includes('Recipe')) yield o;
  for (const x of Object.values(o)) if (x && typeof x === 'object') yield* receptenIn(x);
}
const minuten = (t) => { const m = String(t ?? '').match(/^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:[\d.]+S)?)?$/); return m ? (Number(m[3]) || 0) * 1440 + (Number(m[4]) || 0) * 60 + (Number(m[5]) || 0) : 0; };
const stappenIn = (x) => (typeof x === 'string' ? teksten(x).split(/<\/(?:p|li|div)>|<br\s*\/?>|\n+/i).map(net) : lijst(x).flatMap((s) => (typeof s === 'string' ? stappenIn(s) : s?.itemListElement ? stappenIn(s.itemListElement) : [net(s?.text || s?.name)]))).filter(Boolean);
const paginatekst = (h) => teksten(h.replace(/<(script|style|noscript|svg|nav|footer|form|iframe)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, '').replace(/<\/?(p|li|h[1-6]|div|br|tr|ul|ol)\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, '')).replace(/[ \t\u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
const meta = (h, n) => { const m = h.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*>`, 'i')), c = m && m[0].match(/content=(["'])([\s\S]*?)\1/i); return c ? net(c[2]) : ''; };
const soortUit = (t) => (/dessert|nagerecht|sweets/i.test(t) ? 'nagerecht' : /cake|gebak/i.test(t) ? 'cake en gebak' : /cookie|koek/i.test(t) ? 'koekjes' : /\bbread|brood/i.test(t) ? 'brood' : /cocktail/i.test(t) ? 'cocktail' : /drink|beverage/i.test(t) ? 'drankje' : /\bsoup|soep|starter|voorgerecht/i.test(t) ? 'voorgerecht' : /appetizer|snack|tapas|hapje/i.test(t) ? 'hapje' : /side|salad|bijgerecht/i.test(t) ? 'bijgerecht' : /sauce|condiment|saus/i.test(t) ? 'saus' : /breakfast|brunch|ontbijt/i.test(t) ? 'ontbijt en lunch' : 'hoofdgerecht');
// Een ruime keuken en de landen die eronder vallen: wie Afrikaans zoekt, is ook geholpen met Nigeriaans, en andersom.
const RUIM = { african: ['nigerian', 'ghanaian', 'senegalese', 'kenyan', 'cameroonian', 'ethiopian', 'south_african', 'moroccan', 'tunisian', 'algerian'], mediterranean: ['greek', 'italian', 'spanish', 'turkish', 'lebanese', 'moroccan'], asian: ['chinese', 'thai', 'japanese', 'korean', 'vietnamese', 'indonesian', 'malaysian', 'filipino', 'taiwanese'], caribbean: ['cuban', 'puerto_rican', 'jamaican'], middle_eastern: ['lebanese', 'turkish', 'syrian', 'persian', 'arab'], arab: ['lebanese', 'syrian', 'moroccan'] };
const hoort = (a, b) => a === b || RUIM[a]?.includes(b) || RUIM[b]?.includes(a) || false;
// Wat de site zelf als keuken opgeeft. Alleen 'American' zegt niets: veel sites vullen dat overal in.
export const keukensUit = (t) => { const x = ' ' + net(t).toLowerCase().replace(/(latin|south|north|central)[ -]american/g, ' ').replace(/[^\p{L}]+/gu, ' ') + ' ', uit = new Set(); for (const k of Object.keys(KEUKENS)) if (k && x.includes(` ${k.replace(/[_-]/g, ' ')} `)) uit.add(k); for (const [l, k] of Object.entries(LABELS)) if (l !== 'nl' && x.includes(` ${l.replace(/-/g, ' ')} `)) uit.add(k); if (uit.size > 1) uit.delete('american'); return [...uit]; };
const GANG = { voor: /appetizer|starter|voorgerecht|\bsoup|soep|salad|tapas|antipast|hors d|snack|hapje|borrel|first course/i, hoofd: /main|dinner|entr[eé]e|hoofdgerecht|avondeten/i, bij: /\bside|bijgerecht|salad|condiment|accompan/i, na: /dessert|nagerecht|\bsweets?\b|\bcakes?\b|cookies?\b|gebak|taart|ice cream|toetje/i };
const gangenUit = (soort, titel) => { const uit = (t) => Object.keys(GANG).filter((g) => GANG[g].test(t)); const a = uit(soort); return a.length ? a : uit(titel).filter((g) => g !== 'hoofd'); };
export function leesPagina(html) {
  let r = null;
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let o; try { o = JSON.parse(m[1].replace(/[\u0000-\u001f]+/g, ' ')); } catch { continue; }
    for (const x of receptenIn(o)) if (lijst(x.recipeIngredient).length > (r ? r.ingredienten.length : 0)) r = { titel: net(x.name), ingredienten: lijst(x.recipeIngredient).map(net).filter(Boolean), stappen: stappenIn(x.recipeInstructions), voor: minuten(x.prepTime), kook: minuten(x.cookTime), min: minuten(x.totalTime) || minuten(x.prepTime) + minuten(x.cookTime), pers: net(lijst(x.recipeYield).map(String).sort((a, b) => b.length - a.length)[0]), soort: soortUit(lijst(x.recipeCategory).join(' ')), ruw: x };
  }
  const stuk = (re) => [...html.matchAll(re)].map((m) => net(m[1])).filter(Boolean);
  if (!r) { // Kenmerken in de tekst zelf (Smitten Kitchen, Ozlem).
    const ing = stuk(/<li[^>]+itemprop=["'](?:recipeIngredient|ingredients)["'][^>]*>([\s\S]*?)<\/li>/gi);
    if (ing.length > 2) {
      const doen = html.match(/<div[^>]+class=["'][^"']*jetpack-recipe-directions[^"']*["'][^>]*>([\s\S]*?)<\/div>/i), v = (p) => (html.match(new RegExp(`<[^>]+itemprop=["']${p}["'][^>]*>([\\s\\S]*?)</`, 'i')) || ['', ''])[0];
      r = { titel: meta(html, 'og:title') || net((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]), ingredienten: ing, stappen: doen ? stappenIn(doen[1]) : stuk(/<li[^>]+itemprop=["']recipeInstructions["'][^>]*>([\s\S]*?)<\/li>/gi), min: minuten((v('totalTime').match(/datetime=["']([^"']+)/) || [])[1]), pers: net(html.match(/itemprop=["']recipeYield["'][^>]*>([\s\S]{0,80}?)<\/(?:li|span|div)>/i)?.[1]), soort: 'hoofdgerecht' };
    }
  }
  if (!r) { // Een lijst onder een kopje met 'ingrediënten' (Koken met Van Boven).
    const i = html.search(/<h[2-5][^>]*>(?:(?!<\/h)[\s\S])*?ingredi[eë]n/i);
    if (i >= 0) {
      const na = html.slice(i), j = na.search(/<h[2-5][^>]*>(?:(?!<\/h)[\s\S])*?(?:bereid|werkwijze|zo maak|aan de slag|method|instruct)/i), ing = [...(j > 0 ? na.slice(0, j) : na.slice(0, 9000)).matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => net(m[1])).filter((x) => x && x.length < 160);
      if (ing.length > 2) r = { titel: (meta(html, 'og:title') || net((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1])).replace(/^recept\s*:?\s+/i, '').replace(/\s+[|-]\s+\S.*$/, ''), ingredienten: ing, stappen: j > 0 ? [...na.slice(j).split(/<\/article>|<footer|<h2/i).slice(0, 2).join('').matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => net(m[2])).filter(Boolean).slice(0, 30) : [], min: 0, pers: '', soort: 'hoofdgerecht' };
    }
  }
  if (r) r.titel = r.titel.replace(/\s+[-–|]\s+(?:recept|recipe)$/i, '');
  if (!r || !r.titel || !r.ingredienten.length) return null;
  r.gangen = gangenUit(lijst(r.ruw?.recipeCategory).join(', '), r.titel); r.keukens = keukensUit(lijst(r.ruw?.recipeCuisine).join(', '));
  const t = paginatekst(html); return { ...r, tekst: t.slice(0, 40000), ingekort: t.length > 40000 };
}

// --- ingrediënten herkennen, in het Nederlands en het Engels ---
const enkel = (w) => [w, w.replace(/ies$/, 'y'), w.replace(/oes$/, 'o'), w.replace(/leaves$/, 'leaf'), w.replace(/(ch|sh|s|x)es$/, '$1'), w.replace(/s$/, ''), w.replace(/en$/, ''), w.replace(/([bdfgklmnprst])\1en$/, '$1')];
// De langste naam wint: 'coconut milk' is kokosmelk en geen melk.
export function vind(tekst, V) {
  const w = tekst.toLowerCase().replace(/\bcloves?\b(?=.*garlic)|(?<=garlic )cloves?\b/g, ' ').normalize('NFC').replace(/[^\p{L}\p{N}'-]+/gu, ' ').trim().split(' '), uit = new Set();
  const naam = (x) => V.namen.get(x) || (Object.hasOwn(ENG, x) ? V.namen.get(ENG[x]) || ENG[x] : null);
  for (let i = 0; i < w.length; i++) for (let n = Math.min(5, w.length - i); n; n--) {
    const voor = w.slice(i, i + n - 1).join(' '), f = enkel(w[i + n - 1]).map((l) => naam((voor + ' ' + l).trim())).find(Boolean);
    if (f) { uit.add(f); i += n - 1; break; }
  }
  return uit;
}
const past = (n, er, V) => { const k = (x) => V.koop.get(x); return [n, ...(VERWANT[n] || [])].some((m) => er.has(m)) || [...er].some((e) => k(e) === n || k(n) === e); };
export const woorden = (n, taal, V) => (taal === 'nl' ? [n, V.winkelnaam.get(n)] : [V.engels.get(n) || TERUG.get(n) || n]).filter(Boolean);
const stam = (w) => w.replace(/(?<=\w{3})y$/, ''); // strawberr vindt strawberry en strawberries
const inPad = (pad, w, taal) => { const t = w.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''), kort = t.length < 4; return t.split(/[\s-]+/).every((x) => new RegExp(`(^|[^a-z0-9])${stam(x).replace(/[^a-z0-9]/g, '.')}${taal === 'nl' ? (kort ? '(en|eren)?([^a-z]|$)' : '') : '(y|s|es|ies)?([^a-z0-9]|$)'}`).test(pad)); };

const nlTijd = (ms) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', dateStyle: 'short', timeStyle: 'medium' }).format(ms).replace(' ', 'T');
export function maakNotitie(r, { link, site, keuken = '' }, ms = Date.now()) {
  const p = Number((r.pers.match(/\d+/) || [])[0]) || '', t = nlTijd(ms), v = (k, x) => `${k}: ${x}`.trimEnd();
  return ['---', `title: ${JSON.stringify(r.titel)}`, 'aliases:', `  - ${JSON.stringify(r.titel)}`, `source: ${link}`, `date_added: ${t.slice(0, 10)}`, `added_at: ${t}`, v('cuisine', keuken && KEUKENS[keuken].n.toLowerCase()), `course: ${r.soort}`, 'main_ingredient:', 'method:', v('servings', p), v('time_prep', r.voor ? r.voor + ' min' : ''), v('time_cook', r.kook ? r.kook + ' min' : ''), v('time_total', r.min ? r.min + ' min' : ''), 'rating:', 'tried: false', 'voorlopig: true', 'tags:', '  - recipe', '---', '', `**Bron:** [${site}](${link})`, '', '## Ingrediënten', '',
    ...r.ingredienten.map((x) => '- ' + x), '', '## Bereiding', '', ...r.stappen.map((x, i) => `${i + 1}. ${x}`), '', '## Notities', '', '- Voorlopige versie, rechtstreeks van de site. De avondroutine kijkt het na en vertaalt het zo nodig.', ''].join('\n');
}
export const bestandsnaam = (t) => t.replace(/[:/\\*?"<>|#^[\]\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^\.+|[. ]+$/g, '').trim().slice(0, 110).trim();

// De keuken van een recept: wat de site erbij zet, anders de keuken van een site die er maar één heeft.
const keukenVan = (r, s) => { const k = r.keukens.filter((x) => x !== 'american'); return k.length ? k : s.keukens.length === 1 ? s.keukens : r.keukens; };
const past3 = (l, f) => (l.length ? (l.some(f) ? 1 : -1) : 0); // 1: klopt, -1: klopt niet, 0: niet opgegeven
const GANGWOORD = { voor: 'appetizer', bij: 'side dish', na: 'dessert' };

export class Bronnen {
  constructor({ sync, haal = haalWeb, bestand = '' }) {
    Object.assign(this, { sync, haalPagina: haal, bestand }); this.paginas = new Map(); this.lijsten = new Map();
    try { for (const [a, t, l] of JSON.parse(readFileSync(bestand, 'utf8'))) this.lijsten.set(a, { t, l, p: Promise.resolve(l) }); } catch { /* nog niets bewaard */ }
  }
  sites() { const p = join(this.sync.git.map, FEEDS); return existsSync(p) ? leesSites(readFileSync(p, 'utf8')) : []; }
  // Een site die zich op andere keukens richt, hoeft niet mee te doen.
  voorKeuken(k) { return this.sites().filter((s) => !k || !s.keukens.length || s.keukens.some((x) => hoort(x, k))); }
  site(link) { const h = kaalHost(link); return h && this.sites().find((s) => s.host === h); }
  // Wat al in de vault staat of deze keer al is toegevoegd, wordt niet nog eens voorgesteld.
  bekend() { if (this.bv !== this.sync.versie) { this.bv = this.sync.versie; this.bk = new Set(this.sync.V.bronnen.map(sleutel)); } return this.bk; }
  async pagina(link, host) {
    const k = sleutel(link), oud = this.paginas.get(k); if (oud && Date.now() - oud.t < DAG) return oud.r;
    const r = leesPagina(await this.haalPagina(link, host));
    this.paginas.set(k, { t: Date.now(), r }); while (this.paginas.size > 250) this.paginas.delete(this.paginas.keys().next().value);
    return r;
  }
  // Alle receptlinks van een site met een paginalijst. Blijft een week staan, ook na een herstart; twee vragen tegelijk halen hem één keer op.
  // Duurt het ophalen te lang, dan gaat het door op de achtergrond en doet de site de volgende keer mee.
  links(s) {
    const oud = this.lijsten.get(s.adres); let p = oud?.p;
    if (!p || Date.now() - oud.t > 7 * DAG) {
      const x = { t: Date.now(), l: null, p: null }; this.lijsten.set(s.adres, x);
      p = x.p = this.#links(s).then((l) => { x.l = l; this.#bewaar(); return l; }); p.catch(() => { if (this.lijsten.get(s.adres) === x) this.lijsten.delete(s.adres); });
    }
    let klok; return Promise.race([p, new Promise((_, nee) => { klok = setTimeout(() => nee(zeg('de paginalijst wordt nog opgehaald')), WACHT); })]).finally(() => clearTimeout(klok));
  }
  #bewaar() { if (!this.bestand) return; try { writeFileSync(this.bestand + '.nieuw', JSON.stringify([...this.lijsten].filter(([, x]) => x.l).map(([a, x]) => [a, x.t, x.l]))); renameSync(this.bestand + '.nieuw', this.bestand); } catch (e) { console.error('paginalijsten bewaren:', e.message); } }
  async #links(s) {
    const [adres, deel = ''] = s.adres.split('#'), uit = new Set(), loc = (x) => [...x.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*(.*?)\s*(?:\]\]>)?\s*<\/loc>/gs)].map((m) => teksten(m[1]));
    if (adres.includes('{n}')) {
      for (let n = 1; n <= 40; n++) {
        let h; try { h = await this.haalPagina(adres.replace('{n}', n), s.host); } catch (e) { if (n > 1 && e.status === 404) break; throw e; }
        const voor = uit.size; for (const m of h.matchAll(/href=["']([^"'#?]+)/g)) { const u = new URL(m[1], adres); if (u.pathname.startsWith(deel) && kaalHost(u.href) === s.host) uit.add(u.href); }
        if (uit.size === voor) break;
      }
    } else {
      const x = await this.haalPagina(adres, s.host); if (!/<loc>/.test(x)) throw new Error('geen paginalijst');
      if (x.includes('<sitemapindex')) {
        const delen = loc(x).filter((l) => /post-sitemap|recept|recipe/i.test(l.replace(/^https:\/\/[^/]+(\/recipes(?=\/[^/]+$))?/, ''))).slice(0, 20);
        for (let i = 0; i < delen.length; i += 4) (await Promise.all(delen.slice(i, i + 4).map((l) => this.haalPagina(l, s.host)))).forEach((y) => loc(y).forEach((u) => uit.add(u)));
      } else loc(x).forEach((u) => uit.add(u));
    }
    return [...uit].filter((u) => kaalHost(u) === s.host);
  }
  async #kandidaten(s, namen, { keuken, gang } = {}) {
    const V = this.sync.V, per = namen.map((n) => woorden(n, s.taal, V));
    if (s.manier === 'lijst') {
      const l = (await this.links(s)).map((u) => { const p = decodeURIComponent(new URL(u).pathname).toLowerCase(); const n = per.filter((ws) => ws.some((w) => inPad(p, w, s.taal))).length; return [u, n && n + (gang && GANG[gang].test(p.replace(/[-/]+/g, ' ')) ? 0.5 : 0) + (keuken && keukensUit(p).includes(keuken) ? 0.4 : 0)]; }).filter((x) => x[1]);
      return l.sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    }
    const vraag = async (q) => { let d; const t = await this.haalPagina(s.adres.replace('{q}', encodeURIComponent(q)), s.host); try { d = JSON.parse(t); } catch { throw new Error('geen zoekresultaat'); } return lijst(d).map((x) => x?.url).filter((u) => typeof u === 'string' && !/\/(recipe\/wprm-|video\/|category\/|tag\/|web-stories\/)/.test(u)); };
    const zin = (ws) => ws[0].split(' ').map(stam).join(' '), rijen = []; if (per.length > 1) rijen.push(await vraag(per.map(zin).join(' ')));
    const los = [], erbij = [GANGWOORD[gang], keuken && s.keukens.length !== 1 && keuken.replace(/_/g, ' ')].filter(Boolean);
    for (const e of erbij) for (const ws of per.slice(0, 3)) los.push(await vraag(zin(ws) + ' ' + e));
    for (const ws of per) los.push(await vraag(zin(ws)));
    const uit = [...(rijen[0] || []).slice(0, OPEN)]; for (let i = 0; i < 10; i++) for (const r of los) if (r[i]) uit.push(r[i]);
    return uit;
  }
  // Met een keuken of gang erbij valt weg wat de site anders opgeeft. Geeft hij niets op, dan is het resultaat niet `zeker`.
  async zoek(s, namen, { keuken = '', gang = '' } = {}) {
    const V = this.sync.V, bekend = this.bekend(), gezien = new Set(), uit = [];
    const links = (await this.#kandidaten(s, namen, { keuken, gang })).filter((u) => { const k = sleutel(u); if (!k || kaalHost(u) !== s.host || bekend.has(k) || gezien.has(k)) return false; gezien.add(k); return true; }).slice(0, (keuken || gang ? DIEP : OPEN) + (namen.length > 1 ? 2 : 0));
    let fout = null, goed = 0;
    for (let i = 0; i < links.length && uit.filter((x) => x.zeker).length < GENOEG; i += 2) await Promise.all(links.slice(i, i + 2).map(async (link) => {
      let r; try { r = await this.pagina(link, s.host); goed++; } catch (e) { fout = e; return; } if (!r) return;
      const er = new Set(r.ingredienten.flatMap((x) => [...vind(x, V)])), heeft = namen.filter((n) => past(n, er, V)), k = keuken ? past3(keukenVan(r, s).filter((x) => x !== 'american' || keuken === x), (x) => hoort(x, keuken)) : 1, g = gang ? past3(r.gangen, (x) => x === gang) : 1;
      if (heeft.length && k >= 0 && g >= 0 && !uit.some((x) => x.titel === r.titel)) uit.push({ link, titel: r.titel, min: r.min, heeft, bevat: [...er], zeker: k > 0 && g > 0 });
    }));
    if (!goed && fout) throw fout;
    return uit.sort((a, b) => b.zeker - a.zeker || b.heeft.length - a.heeft.length);
  }
  // Zet gekozen recepten in de vault: een notitie die meteen bruikbaar is, en de opgehaalde pagina voor de avondroutine.
  async neem(links) {
    const rij = [];
    for (const link of links) {
      const s = this.site(link); if (!s || !/^https:\/\/[^\s"'<>()[\]|]+$/.test(link)) throw zeg('Deze site staat niet in de lijst.');
      let r; try { r = await this.pagina(link, s.host); } catch { r = null; } if (!r) throw zeg(`${s.naam} geeft het recept nu niet.`);
      rij.push({ link, s, r });
    }
    const gezet = [];
    await this.sync.voegToe((bestaat, bronnen) => {
      const uit = {}, er = new Set(bronnen.map(sleutel)); gezet.length = 0;
      rij.forEach(({ link, s, r }, i) => {
        if (er.has(sleutel(link))) return;
        let n = bestandsnaam(r.titel) || 'Recept'; if (bestaat(`01 Recipes/${n}.md`) || uit[`01 Recipes/${n}.md`]) n += ` (${bestandsnaam(s.naam)})`; for (let k = 2; bestaat(`01 Recipes/${n}.md`) || uit[`01 Recipes/${n}.md`]; k++) n = n.replace(/( \d+)?$/, ' ' + k);
        const { ruw, tekst, ingekort } = r, velden = ruw && Object.fromEntries(['name', 'recipeYield', 'prepTime', 'cookTime', 'totalTime', 'recipeCategory', 'recipeCuisine', 'recipeIngredient', 'recipeInstructions'].filter((k) => k in ruw).map((k) => [k, ruw[k]]));
        uit[`01 Recipes/${n}.md`] = maakNotitie(r, { link, site: s.naam, keuken: keukenVan(r, s)[0] }, Date.now() + i * 1000);
        uit[`${IN}/${(new URL(link).pathname.replace(/\/+$/, '').split('/').pop().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'recept')}.json`] = JSON.stringify({ site: s.naam, soort: 'app', titel: r.titel, link, notitie: n, recept: velden ? [velden] : [], tekst, ingekort }, null, 1);
        gezet.push(n);
      });
      return [uit, 'recept: ' + gezet.join(', ')];
    });
    return rij.map((x) => x.link);
  }
}
