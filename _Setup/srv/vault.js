// Leest alle recepten uit de vault en maakt er de gegevens voor de app van.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ontleed, basisnaam, afdeling } from './ingredienten.js';
import { leesNotitie } from '../shared/notities.js';
const { keukens: KEUKENS, labels: LABELS } = JSON.parse(readFileSync(new URL('./keukens.json', import.meta.url), 'utf8'));

export const CATEGORIE = { voorgerecht: 'voor', soep: 'voor', hoofdgerecht: 'hoofd', bijgerecht: 'bij', salade: 'bij', nagerecht: 'na', dessert: 'na', brood: 'brood', taart: 'taart', 'cake en gebak': 'gebak', koekjes: 'koekjes', cocktail: 'cocktail', drankje: 'drank', hapje: 'snack', snack: 'snack', tapas: 'snack', 'ontbijt en lunch': 'lunch', ontbijt: 'lunch', lunch: 'lunch', saus: 'saus', inmaak: 'inmaak', 'deeg en basis': 'basis' };
const MENU = ['voor', 'hoofd', 'bij', 'na'];
const plat = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
export const keukenSleutel = (v) => LABELS[plat(v.replace(/[[\]"]/g, '').split(',')[0])] || '';

export function kop(tekst) {
  const s = tekst.replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
  const m = s.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!m) return { veld: () => '', body: s, heeftKop: false };
  const veld = (k) => { const x = m[1].match(new RegExp(`^${k}:[ \\t]*(.*)$`, 'm')); return x ? x[1].trim().replace(/^(["'])(.*)\1$/, '$2') : ''; };
  return { veld, body: s.slice(m[0].length), heeftKop: true };
}
const deel = (body, naam) => { const m = body.match(new RegExp(`^## ${naam}.*?\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm')); return m ? m[1] : ''; };
export function minuten(t) {
  const u = t.match(/(\d+)\s*(?:uur|u\b)(?:\s*(\d+))?/);
  return u ? Number(u[1]) * 60 + Number(u[2] || 0) : Number((t.match(/\d+/) || [0])[0]);
}

// Zet de beoordeling (`rating`) in de kop van een recept, en `tried` erbij: wat je beoordeelt, heb je gemaakt. De rest blijft letterlijk gelijk.
export function zetSter(tekst, n) {
  const m = tekst.match(/^\uFEFF?---\r?\n[\s\S]*?\r?\n(?=---[ \t]*(?:\r?\n|$))/); if (!m || leesSter(tekst) === n) return tekst;
  const nl = m[0].includes('\r\n') ? '\r\n' : '\n', zet = (t, k, v) => { const r = new RegExp(`^${k}:[^\\r\\n]*`, 'm'); return r.test(t) ? t.replace(r, `${k}: ${v}`.trimEnd()) : t + `${k}: ${v}`.trimEnd() + nl; };
  return zet(zet(m[0], 'rating', n || ''), 'tried', n > 0) + tekst.slice(m[0].length);
}
const leesSter = (tekst) => { const r = kop(tekst).veld('rating'); return /^[1-5]$/.test(r) ? Number(r) : 0; };

// Het eigen tijdstip van een recept, Nederlandse tijd zonder zone, als seconden. Geen of een ongeldig tijdstip: 0.
export function tijdNL(t) {
  const m = String(t).match(/^["']?(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d(?::\d\d)?)["']?$/), utc = m ? Date.parse(`${m[1]}T${m[2]}Z`) : NaN; if (Number.isNaN(utc)) return 0;
  const daar = (x) => Date.parse(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', dateStyle: 'short', timeStyle: 'medium' }).format(x).replace(' ', 'T') + 'Z');
  return (utc - (daar(utc - 36e5) - (utc - 36e5))) / 1000;
}
// De ingrediënten in volgorde. Een onderdeel ('Vulling', 'Saus') staat als `kop` bij het eerste ingrediënt dat eronder valt.
// In de vault is dat een kopje (### Vulling), een vette regel (**Vulling**) of een regel die op een dubbele punt eindigt.
export function leesRegels(tekst) {
  const uit = []; let kop = '';
  for (const l of tekst.split('\n')) {
    const b = l.match(/^\s*[-*] (.+)$/), k = l.match(/^\s*#{3,6}\s+(.+)$/) || l.match(/^\s*(?:[-*] )?\*\*([^*]+)\*\*:?\s*$/) || l.match(/^\s*[-*] ([^[\]]+):\s*$/);
    if (k && !k[1].includes('[[')) { const t = k[1].replace(/\*\*/g, '').replace(/:\s*$/, '').trim(); if (!b || /:\W*$/.test(l)) { kop = t.charAt(0).toUpperCase() + t.slice(1); continue; } }
    const x = b && ontleed(b[1]); if (x) { uit.push(kop ? { ...x, kop } : x); kop = ''; }
  }
  return uit;
}
export function leesRecept(sleutel, tekst) {
  const { veld, body, heeftKop } = kop(tekst);
  const course = veld('course').toLowerCase().replace(/[[\]"]/g, '').split(',')[0].trim();
  if (!heeftKop || course === 'artikel' || course === 'divers') return null;
  const regels = leesRegels(deel(body, 'Ingredi'));
  const stappen = deel(body, 'Bereid').split('\n').map((x) => x.replace(/^\s*(\d+[.)]|[-*])\s+/, '').replace(/<!--.*?-->/g, '').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a).replace(/\*\*/g, '').trim()).filter((x) => x && !/^-{3,}$/.test(x));
  if (!regels.length && !stappen.length) return null;
  const cat = CATEGORIE[course] || (course ? 'snack' : 'hoofd');
  const bron = body.match(/^\*\*Bron:\*\* (?:\[(.+?)\]\((https?:\/\/.+?)\)|(.*))$/m);
  const pers = Number((veld('servings').match(/\d+/) || [0])[0]);
  const dubbel = veld('dubbel_van').match(/\[\[([^\]|]+)/);
  return {
    sleutel, titel: veld('title') || sleutel, dubbel: dubbel ? dubbel[1].trim() : '', keuken: keukenSleutel(veld('cuisine')),
    gang: MENU.includes(cat) ? cat : 'los', cat, min: minuten(veld('time_total')), schat: veld('time_estimated') === 'true',
    hoofd: veld('main_ingredient').toLowerCase(), methode: veld('method').toLowerCase(), pers: pers && pers <= 12 ? pers : 4, regels, stappen,
    bron: bron && bron[1] ? bron[1] : bron && bron[3] !== 'onbekend' ? bron[3].trim() : '', url: (bron && bron[2]) || '', notities: leesNotitie(body), namen: leesNamen(tekst), sinds: (veld('date_added').match(/\d{4}-\d\d-\d\d/) || [''])[0], tijd: tijdNL(veld('added_at')), ster: /^[1-5]$/.test(veld('rating')) ? Number(veld('rating')) : 0,
    verwijst: [...new Set([...(deel(body, 'Bereid') + deel(body, 'Notit')).matchAll(/\[\[([^\]|]+)/g)].map((x) => x[1].trim().normalize('NFC')))]
  };
}

const leesZin = (map) => {
  const p = join(map, '03 Weekly Plans/_Voorkeuren.md'), zin = {};
  if (existsSync(p)) for (const m of readFileSync(p, 'utf8').matchAll(/^\|\s*([^|]+?)\s*\|\s*(\d)\s*\|/gm)) { const k = keukenSleutel(m[1]); if (k) zin[k] = Number(m[2]); }
  return zin;
};

// De notities in 02 Ingredients bepalen hoe een ingrediënt heet: de bestandsnaam is de hoofdnaam, `aliases` zijn de andere namen.
//   winkelnaam          waar de app op zoekt bij de winkel
//   koop_als, koop_per  limoensap: koop limoen, 2 el per stuk
//   geen_ingredient     bakpapier en dergelijke: niet op de boodschappenlijst
// De tekst onder "## Beschrijving" en de link achter "**Bron:**".
const leesUitleg = (t) => {
  const d = (t.match(/^## Beschrijving[ \t]*\n([\s\S]*?)(?=^#{1,6} |(?![\s\S]))/m) || [])[1]; if (!d) return {};
  const [tekst, na] = d.split(/^\*\*Bron:\*\*/m), l = na && na.match(/^[ \t]*\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)(.*)/);
  return { uitleg: tekst.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a).replace(/\s+/g, ' ').trim(), bron: l ? [l[1] + l[3].trimEnd(), l[2]] : null };
};
const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
// `season: [mei, juni]` als maandnummers.
const leesSeizoen = (v) => [...new Set(v.toLowerCase().split(/[^a-z]+/).map((x) => MAANDEN.indexOf(x) + 1).filter(Boolean))].sort((a, b) => a - b);
// Welke ingrediënten onder 'vis' of 'noten' vallen: _Setup/Ingrediëntgroepen.md met de officiële indeling in FoodEx2-groepen.csv.
export const GROEPBESTANDEN = ['_Setup/Ingrediëntgroepen.md', '_Setup/FoodEx2-groepen.csv'];
export function leesGroepen(map, N) {
  const [tabel, boom] = GROEPBESTANDEN.map((f) => join(map, f)), uit = [], fout = []; if (!existsSync(tabel)) return { uit, fout };
  const ouder = new Map(existsSync(boom) ? readFileSync(boom, 'utf8').split(/\r?\n/).slice(1).filter(Boolean).map((x) => x.split(',', 2)) : []);
  const onder = (c, codes) => { for (let i = 0; c && i < 20; i++, c = ouder.get(c)) if (codes.includes(c)) return true; return false; };
  for (const rij of readFileSync(tabel, 'utf8').normalize('NFC').matchAll(/^\|(.+)\|[ \t]*\r?$/gm)) {
    const [naam, codes, ook = '', niet = ''] = rij[1].split('|').map((x) => x.trim()); if (!naam || naam === 'groep' || /^-+$/.test(naam)) continue;
    const c = codes.match(/[A-Z0-9]{5}/g) || [], namen = (t) => t.toLowerCase().split(',').map((x) => x.trim()).filter(Boolean).map((x) => N.alias.get(x) || x), uitz = new Set(namen(niet)), leden = new Set(namen(ook));
    for (const [n, m] of N.meta) if (m.fx && onder(m.fx, c)) leden.add(n);
    uitz.forEach((n) => leden.delete(n)); if (leden.size) uit.push([naam, leden]); else fout.push(`groep ${naam} is leeg`);
  }
  return { uit, fout };
}
// De regels onder "## Vervangers": - [[filodeeg]]: twee vellen per vel warqa. (Bron: [[recept]]). Zonder link kan ook; de bron is er voor de vault.
const leesVervangers = (t) => {
  const d = (t.match(/^## Vervangers[ \t]*\n([\s\S]*?)(?=^#{1,6} |(?![\s\S]))/m) || [])[1] || '';
  return [...d.matchAll(/^[-*] (.+)$/gm)].map((x) => {
    const r = x[1].replace(/\s*\(Bron: .*\)\s*$/, ''), m = r.match(/^\[\[([^\]|]+)(?:\|[^\]]+)?\]\](?::\s*(.*))?$/) || r.match(/^([^:[\]]+)(?::\s*(.*))?$/);
    return m && { n: m[1].trim().normalize('NFC').toLowerCase(), link: r.startsWith('[['), t: (m[2] || '').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a).trim() };
  }).filter(Boolean);
};
export function leesNotities(map) {
  const dir = join(map, '02 Ingredients'), alias = new Map(), meta = new Map(), fout = [];
  if (!existsSync(dir)) return { alias, meta, fout };
  const net = (s) => s.trim().replace(/^(["'])(.*)\1$/, '$2').replace(/\\"/g, '"').replace(/^\[\[(.*)\]\]$/, '$1').normalize('NFC').toLowerCase().trim(), rij = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
    const n = f.slice(0, -3).normalize('NFC').toLowerCase(), t = readFileSync(join(dir, f), 'utf8').replace(/\r\n/g, '\n'), { veld } = kop(t), a = t.match(/^---\n[\s\S]*?^aliases:[ \t]*(.*)\n((?:[ \t]*- .*\n)*)/m);
    alias.set(n, n);
    const al = a && a.index === 0 ? (a[1].trim() ? a[1].trim().replace(/^\[(.*)\]$/, '$1').split(',') : a[2].split('\n').map((x) => x.replace(/^\s*- /, ''))).map(net).filter(Boolean) : [];
    const per = veld('koop_per').match(/^(\d+(?:[.,]\d+)?)\s*(el|tl|ml|g)?/), als = net(veld('koop_als'));
    meta.set(n, { al, engels: net(veld('engels')), winkel: net(veld('winkelnaam')), koop: als && per ? { n: als, q: Number(per[1].replace(',', '.')), u: per[2] || '' } : null, geen: veld('geen_ingredient') === 'true', ruil: leesVervangers(t), fx: veld('foodex2'), seizoen: leesSeizoen(veld('season')), ...leesUitleg(t) });
    rij.push([n, al]);
  }
  for (const [n, al] of rij) for (const x of al) { if (!alias.has(x)) alias.set(x, n); else if (alias.get(x) !== n) fout.push(`${n}: "${x}" hoort al bij ${alias.get(x)}`); }
  // De Engelse naam telt ook als andere naam, tenzij een ander ingrediënt al zo heet.
  for (const [n, m] of meta) if (m.engels && !alias.has(m.engels)) alias.set(m.engels, n);
  for (const [n, m] of meta) for (const x of m.ruil) if (x.link && !alias.has(x.n)) fout.push(`${n}: vervanger "${x.n}" heeft geen notitie`);
  return { alias, meta, fout };
}

// Andere namen van een recept, zoals de Engelse titel: `aliases` als lijst onder elkaar of tussen blokhaken.
const leesNamen = (t) => {
  const fm = (t.replace(/\r\n/g, '\n').match(/^\uFEFF?---\n([\s\S]*?)\n---/) || [])[1], a = fm && fm.match(/^aliases:[ \t]*(.*)((?:\n[ \t]*- .*)*)/m); if (!a) return [];
  const l = a[2] ? a[2].split('\n').map((x) => x.replace(/^\s*- /, '')) : a[1].match(/"(?:[^"\\]|\\.)*"|'[^']*'|[^,[\]]+/g) || [];
  return l.map((x) => x.trim().replace(/^(["'])(.*)\1$/, '$2').replace(/\\(["\\])/g, '$1').trim()).filter(Boolean);
};
// De uitleg in 05 Kookbasis: kopjes, alinea's en lijstjes. Een stuk tekst is een string, een verwijzing [naam, tekst].
export const BASIS = '05 Kookbasis';
const stukken = (t) => t.replace(/\*\*/g, '').split(/(\[\[[^\]]+\]\])/).filter(Boolean).map((x) => { const m = x.match(/^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]$/); return m ? [m[1].trim().normalize('NFC'), (m[2] || m[1]).trim()] : x; });
export function leesUitlegNotitie(sleutel, tekst) {
  const { veld, body, heeftKop } = kop(tekst); if (!heeftKop) return null;
  const blokken = [], bron = [...((body.match(/^\*\*Bron:\*\* (.*)$/m) || [])[1] || '').matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)].map((x) => [x[1], x[2]]);
  for (const r of body.split('\n').map((x) => x.trim())) {
    if (!r) { blokken.push(null); continue; } if (/^# |^\*\*Bron:|^<!--/.test(r)) continue;
    const vorig = blokken.at(-1);
    if (/^#{2,}\s/.test(r)) blokken.push(['kop', r.replace(/^#+\s+/, '')]);
    else if (/^[-*]\s/.test(r)) { const s = stukken(r.slice(2)); if (vorig?.[0] === 'lijst') vorig[1].push(s); else blokken.push(['lijst', [s]]); }
    else if (vorig?.[0] === 'tekst') vorig[1].push(' ', ...stukken(r)); else blokken.push(['tekst', stukken(r)]);
  }
  const bij = (tekst.match(/^bij:[ \t]*\r?\n((?:[ \t]*- .*\r?\n)+)/m) || ['', ''])[1].split('\n').map((x) => x.replace(/^\s*- /, '').trim()).filter(Boolean);
  return { sleutel, titel: veld('title') || sleutel, groep: veld('onderwerp') || 'algemeen', nr: Number(veld('volgorde')) || 99, kort: veld('kort'), bij, bron, blokken: blokken.filter(Boolean) };
}
function leesBasis(map, fout) {
  const dir = join(map, BASIS), uit = []; if (!existsSync(dir)) return uit;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.md'))) { try { const u = leesUitlegNotitie(f.slice(0, -3).normalize('NFC'), readFileSync(join(dir, f), 'utf8')); if (u) uit.push(u); } catch (e) { fout.push(f + ': ' + e.message); } }
  return uit.sort((a, b) => a.groep.localeCompare(b.groep, 'nl') || a.nr - b.nr || a.titel.localeCompare(b.titel, 'nl'));
}
export function leesVault(map) {
  const dir = join(map, '01 Recipes'), alle = [], fout = [], leeg = {}, bronnen = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.md')).sort((a, b) => a.localeCompare(b, 'nl'))) {
    try { const n = f.slice(0, -3).normalize('NFC'), t = readFileSync(join(dir, f), 'utf8'), r = leesRecept(n, t), s = kop(t).veld('source'); if (/^https?:/.test(s)) bronnen.push(s); if (r) alle.push(r); else { const d = kop(t).veld('dubbel_van').match(/\[\[([^\]|]+)/); if (d) leeg[n] = d[1].trim(); } } catch (e) { fout.push(f + ': ' + e.message); }
  }
  const bestaat = new Map(alle.map((r) => [r.sleutel, r])), alias = {};
  const eind = (r) => { const gezien = new Set(); while (r.dubbel && bestaat.has(r.dubbel) && !gezien.has(r.sleutel)) { gezien.add(r.sleutel); r = bestaat.get(r.dubbel); } return r; };
  const recepten = alle.filter((r) => { const e = eind(r); if (e === r) return true; alias[r.sleutel] = e.sleutel; return false; });
  for (const [n, d] of Object.entries(leeg)) if (bestaat.has(d)) alias[n] = eind(bestaat.get(d)).sleutel;
  // Verwijst een dubbele naar een recept dat niet te lezen is, dan blijft hij gewoon zichtbaar.
  const alles = new Map();
  recepten.forEach((r) => r.regels.forEach((x) => alles.set(x.n, (alles.get(x.n) || 0) + 1)));
  const ingr = [], nr = new Map(), N = leesNotities(map), naam = (n) => basisnaam(n, alles, N.alias);
  const nummer = (n) => { const b = naam(n); if (!nr.has(b)) { nr.set(b, ingr.length); ingr.push([b, N.meta.get(b)?.geen ? 'H' : afdeling(b)]); } return nr.get(b); };
  recepten.forEach((r) => { r.ings = r.regels.map((x) => ({ i: nummer(x.n), q: x.q, u: x.u, ...(x.kop ? { kop: x.kop } : {}) })); delete r.regels; delete r.dubbel; });
  for (let i = 0; i < ingr.length; i++) {
    const m = N.meta.get(ingr[i][0]), k = m?.koop && m.koop.n !== ingr[i][0] ? m.koop : null, x = {};
    if (!m) continue;
    if (m.al.length) x.al = m.al; if (m.winkel) x.w = m.winkel; if (k) x.k = [nummer(k.n), k.q, k.u];
    // Een vervanger met een notitie is een nummer, anders alleen de naam.
    const ruil = m.ruil.map((r) => [N.alias.has(r.n) ? nummer(N.alias.get(r.n)) : r.n, r.t]).filter((r) => r[0] !== i); if (ruil.length) x.v = ruil;
    if (m.seizoen.length) x.s = m.seizoen;
    if (m.uitleg) x.t = m.uitleg; if (m.bron) x.f = m.bron;
    if (Object.keys(x).length) ingr[i].push(x);
  }
  const G = leesGroepen(map, N), groep = G.uit.map(([n, leden]) => [n, ingr.flatMap((x, i) => (leden.has(x[0]) ? [i] : []))]).filter((x) => x[1].length);
  const keukens = Object.fromEntries([...new Set(['', ...recepten.map((r) => r.keuken)])].map((k) => [k, KEUKENS[k]]));
  const basis = leesBasis(map, fout), kent = new Set([...basis.map((b) => b.sleutel), ...bestaat.keys(), ...Object.keys(alias)]);
  // Uitleg hoort bij een recept door een verwijzing in de tekst, of door zijn werkwijze of een ingrediënt (`bij`). Course regelt de app zelf.
  recepten.forEach((r) => {
    const heeft = new Set(['method/' + r.methode, 'main/' + r.hoofd, ...r.ings.map((x) => 'ingredient/' + ingr[x.i][0])]), stil = new Set(basis.filter((b) => b.bij.includes('course/' + (r.cat === 'gebak' ? 'cake-en-gebak' : r.cat))).map((b) => b.sleutel));
    const past = basis.filter((b) => !stil.has(b.sleutel) && b.bij.some((t) => t.toLowerCase().split('+').every((x) => heeft.has(x.trim())))).sort((a, b) => a.bij.length - b.bij.length).map((b) => b.sleutel);
    r.verwijst = [...new Set([...r.verwijst.filter((n) => kent.has(n)), ...past.slice(0, 4)])];
  });
  const uitMeta = (f) => new Map([...N.meta].map(([n, m]) => [n, f(m)]).filter((x) => x[1]));
  return { bronnen, engels: uitMeta((m) => m.engels), winkelnaam: uitMeta((m) => m.winkel), koop: uitMeta((m) => m.koop?.n), basis, keukens, ingr, recepten, alias, zin: leesZin(map), naam, namen: N.alias, groep, fout: fout.concat(N.fout, G.fout) };
}
