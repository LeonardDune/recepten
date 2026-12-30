// Vertaalt tussen de weekplannen in Obsidian (03 Weekly Plans) en de gegevens van de app.
import { createHash } from 'node:crypto';
import { kop } from './vault.js';
import { DAGEN, MAANDEN, plus, lang, kort, weekVan, maandagVanWeek, vandaag } from '../shared/datum.js';
import { GANGEN, MENUGANGEN, menuKeer, AFD, telOp, som, maat } from '../shared/lijst.js';

export const hash = (t) => createHash('sha1').update(t).digest('hex');
const LABEL = { voorgerecht: 'voor', antipasti: 'voor', primo: 'voor', pasta: 'voor', hoofdgerecht: 'hoofd', secondo: 'hoofd', bijgerecht: 'bij', bijgerechten: 'bij', contorni: 'bij', contorno: 'bij', dessert: 'na', nagerecht: 'na', dolce: 'na', erbij: 'los', brood: 'los', saus: 'los', sauzen: 'los', gebak: 'los', drank: 'los', drankjes: 'los' };
const TITEL = { voor: 'Voorgerecht', hoofd: 'Hoofdgerecht', bij: 'Bijgerecht', na: 'Dessert', los: 'Erbij' };
const links = (r) => [...r.matchAll(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g)].map((m) => m[1].trim().normalize('NFC'));
const WEEK = /^Week (\d{4}-W\d{2})\.md$/, LIJST = / Boodschappen\.md$/;
export const soort = (f) => (WEEK.test(f) ? 'week' : LIJST.test(f) ? 'lijst' : f.startsWith('_') || !f.endsWith('.md') ? '' : 'menu');
const OORDEEL = /^\*\*Beoordeling (.+?):\*\*\s*(\d)(?:[.,]\d)?\s*\/\s*5/;
const secties = (body) => { const d = body.split(/^(?=## )/m); return { intro: d[0], secties: d.slice(1).map((s) => { const n = s.indexOf('\n'); return { titel: s.slice(3, n < 0 ? undefined : n).trim(), tekst: n < 0 ? '' : s.slice(n + 1), ruw: s }; }) }; };
const datumUit = (t) => { const m = t.match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/i), i = m ? MAANDEN.indexOf(m[2].toLowerCase()) : -1; return i < 0 ? '' : `${m[3]}-${String(i + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`; };

// Leest gerechten uit een stuk tekst. Extra links op dezelfde regel, zoals (deeg: [[...]]), komen bij `mee`.
function gerechten(tekst, start) {
  const uit = { voor: [], hoofd: [], bij: [], na: [], los: [], keer: {}, mee: [], oordelen: [] };
  let gang = start || null;
  for (const r of tekst.split('\n')) {
    const o = r.match(OORDEEL);
    if (o) { if (Number(o[2]) >= 1 && Number(o[2]) <= 5) uit.oordelen.push([o[1].trim().normalize('NFC'), Number(o[2])]); continue; }
    if (/^\*\*Beoordeling/.test(r)) continue;
    const l = r.match(/^\*\*([^:*]+):\*\*/), g = l && LABEL[l[1].trim().toLowerCase()];
    if (l) gang = g || (l[1].trim() === 'Ook' ? 'mee' : null);
    const n = links(r);
    if (!n.length || !gang || !(l || /^\s*[-*] /.test(r))) continue;
    if (gang === 'mee') uit.mee.push(...n); else { uit[gang].push(n[0]); uit.mee.push(...n.slice(1)); const k = gang === 'los' && r.match(/\((\d+)×\)/); if (k) uit.keer[n[0]] = Number(k[1]); }
  }
  return uit;
}
const ALLES_VAST = { snel: false, wv: false, wn: false, wb: false, vast: true };

// Alleen een dag met een eigen aantal heeft de regel **Personen:**.
const persVan = (t) => { const n = Number((t.match(/^\*\*Personen:\*\*\s*(\d{1,2})\b/m) || [])[1]); return n ? { pers: Math.min(30, n) } : {}; };

export function leesWeek(f, tekst) {
  const { veld, body } = kop(tekst), week = f.match(WEEK)[1], zet = {}, plek = {}, los = [];
  for (const s of secties(body).secties) {
    if (/^Ook deze week/i.test(s.titel)) { for (const r of s.tekst.split('\n')) { const n = links(r); if (n.length) los.push({ naam: n[0], keer: Number((r.match(/\((\d+)×\)/) || [0, 1])[1]) }); } continue; }
    const iso = datumUit(s.titel);
    if (!iso) continue;
    const g = gerechten(s.tekst);
    zet['dag:' + iso] = { ...ALLES_VAST, voor: g.voor[0] || null, hoofd: g.hoofd[0] || null, bij: g.bij, na: g.na[0] || null, ...persVan(s.tekst) };
    plek['dag:' + iso] = f;
    g.oordelen.forEach(([n, x]) => { zet[`oordeel:${iso}:${n}`] = x; });
    // Losse basisrecepten horen bij de week waarin de dag valt.
    g.mee.forEach((n) => { if (weekVan(iso) === week) los.push({ naam: n, keer: 1 }); });
  }
  const pers = Number(veld('personen')) || 4;
  if (Object.keys(zet).length || los.length) zet['week:' + week] = { personen: pers, keuken: [], los, extra: [] };
  return { zet, plek };
}

export const menuId = (naam) => naam.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'menu';
export function leesMenu(f, tekst, oud) {
  const { veld, body } = kop(tekst), stam = f.slice(0, -3), m = { voor: [], hoofd: [], bij: [], na: [], los: [], keer: {} }, oordelen = [];
  for (const s of secties(body).secties) {
    const g = gerechten(s.tekst, LABEL[s.titel.toLowerCase()]);
    MENUGANGEN.forEach((k) => m[k].push(...g[k])); Object.assign(m.keer, g.keer); oordelen.push(...g.oordelen);
  }
  if (!MENUGANGEN.some((g) => m[g].length)) return null;
  const jaar = (stam.match(/\b(20\d{2})\b/) || [])[1];
  const datum = /^\d{4}-\d{2}-\d{2}$/.test(veld('datum')) ? veld('datum') : jaar && /kerst/i.test(stam) ? jaar + (/tweede/i.test(stam) ? '-12-26' : '-12-25') : oud?.datum || '';
  const naam = veld('app') ? (veld('titel') || stam) : stam;
  const alle = MENUGANGEN.flatMap((g) => m[g]);
  return { menu: { naam, datum, pers: Number(veld('personen')) || oud?.pers || 4, keuken: oud?.keuken || null, ...(oud?.niet?.length ? { niet: oud.niet } : {}), lijst: oud ? oud.lijst !== false : true, vast: alle, ...m, bestand: f }, oordelen: datum ? oordelen.map(([n, x]) => [`oordeel:${datum}:${n}`, x]) : [] };
}

export function leesLijst(tekst, week, naam) {
  const { body } = kop(tekst), zet = {}, extra = [];
  for (const m of body.matchAll(/^\s*- \[([ xX])\] (.+)$/gm)) {
    const l = links(m[2]), af = m[1] !== ' ';
    let n;
    if (l.length) n = naam(l[0].toLowerCase());
    else { const x = m[2].match(/^(.*?)(?:\s*\(([^()]*)\))?\s*$/); n = x[1].trim().toLowerCase(); if (n) extra.push({ n, ...maat(x[2] || '') }); }
    if (n && af) zet[`af:${week}:${n}`] = true;
  }
  return { zet, extra };
}

// --- schrijven ---
const isApp = (t) => /^app: weekmenu$/m.test(t || '');
const sterren = (n) => `${n || '_'}/5  `;
const bewaard = (oud, eigen) => {
  if (!oud) return { intro: '', rest: [], gemaakt: vandaag() };
  const { veld, body } = kop(oud), d = secties(body);
  return { intro: d.intro.split('\n').filter((r) => r.startsWith('>')).join('\n'), rest: d.secties.filter((s) => !eigen(s)).map((s) => s.ruw.replace(/\n-{3,}\s*$/, '').trimEnd()), gemaakt: veld('date_created') || vandaag() };
};
const gerechtRegels = (d, wie) => MENUGANGEN.flatMap((g) => [].concat(d[g] || []).map((n) => `**${TITEL[g]}:** [[${n}]]${g === 'los' && d.keer?.[n] ? ` (${d.keer[n]}×)` : ''}`)).concat('', MENUGANGEN.flatMap((g) => [].concat(d[g] || []).map((n) => `**Beoordeling ${n}:** ${sterren(wie(n))}`)));
const vol = (d) => d && GANGEN.some((g) => [].concat(d[g] || []).length);

export function schrijfWeek(week, op, oud, extraDagen = []) {
  const ma = maandagVanWeek(week), zo = plus(ma, 6), w = op.get('week:' + week) || {};
  const dagen = [...new Set([...extraDagen, ...DAGEN.map((_, i) => plus(ma, i))])].sort().map((iso) => [iso, op.get('dag:' + iso)]).filter(([, d]) => vol(d));
  if (!dagen.length && !(w.los || []).length) return null;
  const b = bewaard(oud, (s) => datumUit(s.titel) || /^Ook deze week/i.test(s.titel));
  const uit = ['---', `week: ${week}`, `date_created: ${b.gemaakt}`, 'app: weekmenu', `personen: ${w.personen || 4}`, '---', '', `# Weekmenu Week ${Number(week.slice(6))} (${kort(ma)} t/m ${kort(zo)} ${zo.slice(0, 4)})`, ''];
  if (b.intro) uit.push(b.intro, '');
  uit.push(`Boodschappenlijst: [[Week ${week} Boodschappen]]`, '', '---', '');
  for (const [iso, d] of dagen) uit.push(`## ${lang(iso)} — ${d.voor || d.na || (d.bij || []).length ? 'Uitgebreid' : 'Simpel'}`, '', ...(d.pers ? [`**Personen:** ${d.pers}`, ''] : []), ...gerechtRegels(d, (n) => op.get(`oordeel:${iso}:${n}`)), '', '---', '');
  if ((w.los || []).length) uit.push('## Ook deze week', '', ...w.los.map((x) => `- [[${x.naam}]]${x.keer > 1 ? ` (${x.keer}×)` : ''}`), '', '---', '');
  b.rest.forEach((r) => uit.push(r, '', '---', ''));
  return uit.join('\n');
}

export function schrijfMenu(m, op, oud) {
  const b = bewaard(oud, (s) => LABEL[s.titel.toLowerCase()] && links(s.tekst).length > 0 || /^(Menu)$/i.test(s.titel));
  const uit = ['---', `date_created: ${b.gemaakt}`, 'app: weekmenu', `titel: "${m.naam.replace(/"/g, "'")}"`, ...(m.datum ? [`datum: ${m.datum}`] : []), `personen: ${m.pers || 4}`, '---', '', `# ${m.naam}${m.datum ? ` (${lang(m.datum).toLowerCase()})` : ''}`, ''];
  if (b.intro) uit.push(b.intro, '');
  uit.push('---', '', '## Menu', '', ...gerechtRegels(m, (n) => (m.datum ? op.get(`oordeel:${m.datum}:${n}`) : null)), '', '---', '');
  b.rest.forEach((r) => uit.push(r, '', '---', ''));
  return uit.join('\n');
}
export const menuBestand = (m) => {
  const stam = m.naam.replace(/[:/\\*?"<>|#^[\]]/g, ' ').replace(/\s+/g, ' ').replace(/^[_.\s]+/, '').trim() || 'Menu', jaar = (m.datum || vandaag()).slice(0, 4);
  const f = (stam.includes(jaar) ? stam : `${stam} ${jaar}`) + '.md';
  return soort(f) === 'menu' ? f : 'Menu ' + f;
};

// Zelfde optelling als in de app: een dag met een menu telt alleen het menu mee.
export function weekLijst(week, op, V) {
  const ma = maandagVanWeek(week), w = op.get('week:' + week) || {}, opNaam = V.opNaam, bronnen = [], eigen = [];
  const zoek = (n) => opNaam.get(V.alias[n] || n);
  const menus = op.sleutels('menu:').map((k) => op.get(k)).filter((m) => !m.weg);
  DAGEN.forEach((_, i) => {
    const iso = plus(ma, i), d = op.get('dag:' + iso);
    if (menus.some((m) => m.datum === iso)) menus.filter((m) => m.datum === iso && m.lijst !== false).forEach((m) => MENUGANGEN.forEach((g) => (m[g] || []).forEach((n) => { const r = zoek(n); if (r) bronnen.push({ r, pers: m.pers || 4, ...(g === 'los' ? { keer: menuKeer(m, n, r) } : {}) }); })));
    else if (d) GANGEN.forEach((g) => [].concat(d[g] || []).forEach((n) => { const r = zoek(n); if (r) bronnen.push({ r, pers: d.pers || w.personen || 4 }); }));
    if (d?.pers && vol(d) && !menus.some((m) => m.datum === iso)) eigen.push(`${DAGEN[i].toLowerCase()} ${d.pers}`);
  });
  (w.los || []).forEach((x) => { const r = zoek(x.naam); if (r) bronnen.push({ r, keer: x.keer || 1 }); });
  return { tel: telOp(bronnen, w.extra || [], V.ING, V.NR), bronnen, personen: (w.personen || 4) + ' personen' + (eigen.length ? '; ' + eigen.join(', ') : '') };
}
export function schrijfLijst(week, op, V, oud) {
  const { tel, bronnen, personen } = weekLijst(week, op, V), namen = Object.keys(tel);
  if (!namen.length) return null;
  const af = (n) => (op.get(`af:${week}:${n}`) ? 'x' : ' '), ma = maandagVanWeek(week);
  const uit = ['---', `week: ${week}`, `date_created: ${(oud && kop(oud).veld('date_created')) || vandaag()}`, 'app: weekmenu', '---', '', `# Boodschappen Week ${Number(week.slice(6))} (${kort(ma)} t/m ${kort(plus(ma, 6))})`, '', `*Weekplan: [[Week ${week}]]*  `, `*Recepten: ${[...new Set(bronnen.map((b) => `[[${b.r.sleutel}]]`))].join(', ')}*`, '', `*Hoeveelheden voor ${personen}.*`, '', '---', ''];
  for (const a of Object.keys(AFD)) {
    const r = namen.filter((n) => tel[n].a === a).sort((x, y) => x.localeCompare(y, 'nl'));
    if (r.length) uit.push(`**${AFD[a][0]}**`, '', ...r.map((n) => { const h = som(tel[n].h, tel[n].vrij); return `- [${af(n)}] ${V.NR[n] != null ? `[[${n}]]` : n}${h ? ` (${h})` : ''}`; }), '');
  }
  return uit.join('\n');
}

// Bestanden die niet door de app gemaakt zijn, krijgen alleen de gewijzigde regel.
export function zetOordeel(tekst, namen, n, iso) {
  const rs = tekst.split('\n'); let hier = !iso;
  return rs.map((r) => {
    if (iso && r.startsWith('## ')) { const d = datumUit(r); hier = d === iso; }
    const m = r.match(/^\*\*Beoordeling (.+?):\*\*/);
    return hier && m && namen.includes(m[1].trim().normalize('NFC')) ? `${m[0]} ${sterren(n)}${r.endsWith('\r') ? '\r' : ''}` : r;
  }).join('\n');
}
export const zetVink = (tekst, naam, wie, aan) => tekst.replace(/^(\s*- \[)[ xX](\] )(.+)$/gm, (r, a, b, t) => { const l = links(t); const n = l.length ? naam(l[0].toLowerCase()) : t.replace(/\s*\([^()]*\)\s*$/, '').trim().toLowerCase(); return n === wie ? `${a}${aan ? 'x' : ' '}${b}${t}` : r; });
export { isApp };
