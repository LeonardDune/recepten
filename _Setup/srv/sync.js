// Houdt de opslag van de app en de vault gelijk, in beide richtingen.
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { leesVault, zetSter, GROEPBESTANDEN, BASIS } from './vault.js';
import { geldig } from './opslag.js';
import { soort, hash, isApp, leesWeek, leesMenu, leesLijst, menuId, menuBestand, schrijfWeek, schrijfMenu, schrijfLijst, zetOordeel, zetVink } from './plannen.js';
import { weekVan, vandaag } from '../shared/datum.js';
import { zetNotitie } from '../shared/notities.js';

import { WINKELS, winkel } from './winkels/index.js';

const RECEPTEN = '01 Recipes', PLAN = '03 Weekly Plans', PRODUCTEN = '_Setup/Winkelproducten.md';
const cel = (t) => String(t ?? '').replace(/[|\n\r]/g, ' ').trim();
// De tabel met winkelproducten als Map van 'winkel:ingrediënt' naar cellen. `mis`: ingrediënten met een regel die niet te lezen is.
function leesTabel(t) {
  const rijen = new Map(), mis = new Set(), r = String(t ?? '').normalize('NFC').split(/\r?\n/), kop = r.findIndex((x) => /^\|\s*Ingrediënt\s*\|/.test(x));
  if (kop < 0 || r.some((x) => /^(<{7}|>{7})/.test(x))) return null;
  for (const x of r.slice(kop + 1)) {
    if (!x.startsWith('|') || /^\|[\s:|-]+$/.test(x)) continue;
    const c = x.trim().replace(/^\||\|$/g, '').split('|').map((y) => y.trim()), w = WINKELS.find((y) => y.naam === c[1] || y.id === c[1]) || WINKELS.find((y) => y.oud?.includes(c[1]));
    if (c.length !== 6 || !c[0] || !w || !c[2] || !c[4] || rijen.has(`${w.id}:${c[0]}`)) mis.add(c[0]); else rijen.set(`${w.id}:${c[0]}`, c);
  }
  return { rijen, mis };
}
export class Sync {
  constructor({ git, opslag, schrijven }) {
    Object.assign(this, { git, op: opslag, schrijven }); this.versie = ''; this.fout = ''; this.laatst = 0; this.keten = Promise.resolve();
  }
  // Nooit twee rondes tegelijk.
  ronde() { this.keten = this.keten.catch(() => {}).then(() => this.#ronde()); return this.keten; }
  // Nieuwe bestanden in de vault. `maak` krijgt de verse stand en geeft [bestanden, bericht]; bij een botsing met GitHub gebeurt het opnieuw.
  voegToe(maak, pogingen = 4) {
    if (!this.schrijven) return Promise.reject(Object.assign(new Error('Alleen lezen: er is geen GitHub-token ingesteld.'), { voorApp: true }));
    const werk = this.keten.catch(() => {}).then(async () => {
      for (let i = 1; ; i++) {
        await this.git.haal();
        const [bestanden, bericht] = maak((p) => existsSync(join(this.git.map, p)), leesVault(this.git.map).bronnen), namen = Object.keys(bestanden); if (!namen.length) return;
        for (const n of namen) { mkdirSync(dirname(join(this.git.map, n)), { recursive: true }); writeFileSync(join(this.git.map, n), bestanden[n]); }
        try { await this.git.stuur(namen, bericht); return; } catch (e) { if (i >= pogingen) throw e; }
      }
    });
    this.keten = werk; return werk.then(() => this.ronde().catch(() => {}));
  }
  async #ronde() {
    try {
      for (let poging = 1; ; poging++) {
        await this.git.haal();
        await this.#recepten();
        this.#lees(); this.#leesNotities(); this.#leesProducten(); this.#verhuis(); this.#bijwerken();
        const vuil = { ...this.op.vuil };
        if (!this.schrijven) break;
        const recepten = this.#notities(vuil), extra = this.#producten().concat(recepten);
        if (!Object.keys(vuil).length && !extra.length) { this.#onthoud(); break; }
        const w = this.#schrijf(vuil);
        try { if (w.namen.length + extra.length) await this.git.stuur(w.namen.map((n) => `${PLAN}/${n}`).concat(extra), 'weekmenu-app: ' + (w.namen.map((n) => n.slice(0, -3)).slice(0, 3).join(', ') || (recepten.length ? (Object.keys(vuil).some((k) => k.startsWith('notitie:')) ? 'notitie bij ' : 'beoordeling van ') + recepten.map((n) => n.slice(RECEPTEN.length + 1, -3)).slice(0, 3).join(', ') : 'winkelproducten'))); }
        catch (e) { if (poging < 4) continue; throw e; }
        for (const [n, h] of Object.entries(w.hash)) { if (h) this.op.hash[n] = h; else delete this.op.hash[n]; }
        this.op.schoon(vuil); this.op.bewaar(); this.#onthoud();
        break;
      }
      this.fout = ''; this.laatst = Date.now();
    } catch (e) { this.fout = e.message; console.error(new Date().toISOString(), e.message); throw e; }
  }
  // Een naam die een synoniem is geworden: vinkjes en productkeuzes verhuizen mee naar de hoofdnaam.
  #verhuis() {
    const zet = {}, nu = (n) => this.V.namen.get(n) || n;
    for (const k of Object.keys(this.op.k)) {
      const w = this.op.get(k), m = k.match(/^(af:[^:]+:|winkel:|mee:[^:]+:|product:[^:]+:|aantal:[^:]+:[^:]+:)(.+)$/s);
      if (w === null) continue;
      if (m && nu(m[2]) !== m[2]) {
        const n = nu(m[2]), doel = m[1] + n; zet[k] = null;
        // Stond de hoofdnaam nog open op de lijst, dan blijft hij open.
        const open = k.startsWith('af:') && new RegExp(`^- \\[ \\] \\[\\[${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]\\]`, 'm').test(this.tekst(`Week ${k.slice(3, 11)} Boodschappen.md`) || '');
        if (this.op.get(doel) === null && !(doel in zet) && !open) zet[doel] = w;
      } else if (k.startsWith('verstuurd:') && w.some((n) => nu(n) !== n)) zet[k] = [...new Set(w.map(nu))];
      else if (k.startsWith('week:') && (w.extra || []).some((x) => nu(x.n) !== x.n)) zet[k] = { ...w, extra: w.extra.map((x) => ({ ...x, n: nu(x.n) })) };
    }
    // Samengevoegd terwijl één van de twee nog niet gekocht was: dan staat de regel weer open.
    for (const f of readdirSync(this.pad('')).filter((n) => /^Week \d{4}-W\d{2} Boodschappen\.md$/.test(n))) {
      const t = this.tekst(f); if (f.slice(5, 13) < weekVan(vandaag()) || !isApp(t)) continue;
      for (const m of t.matchAll(/^- \[ \] \[\[([^\]|]+)\]\]/gm)) { const k = `af:${f.slice(5, 13)}:${nu(m[1])}`; if (nu(m[1]) !== m[1] && (zet[k] ?? this.op.get(k))) zet[k] = null; }
    }
    // Lijsten van voorbije weken worden niet opnieuw geschreven; daar staat vaak meer in dan de app weet.
    const nuWeek = weekVan(vandaag()), oud = (k) => /^(af|week):/.test(k) && k.split(':')[1] < nuWeek, deel = (f) => Object.fromEntries(Object.entries(zet).filter(([k]) => oud(k) === f));
    if (Object.keys(zet).length) { this.op.zet(deel(true), false); this.op.zet(deel(false), true); }
  }
  // Zijn recepten of ingrediëntnamen veranderd, dan gaan de lijsten van deze en komende weken mee.
  #bijwerken() {
    if (this.bij === this.versie) return;
    for (const f of readdirSync(this.pad('')).filter((n) => /^Week \d{4}-W\d{2} Boodschappen\.md$/.test(n) && n.slice(5, 13) >= weekVan(vandaag()))) {
      const w = f.slice(5, 13), t = this.tekst(f);
      if (isApp(t) && schrijfLijst(w, this.op, this.V, t) !== t) this.op.vuil['week:' + w] ??= this.op.rev;
    }
    this.bij = this.versie;
  }
  async #recepten() {
    const ing = existsSync(join(this.git.map, '02 Ingredients')) ? await this.git.stand('02 Ingredients') : '';
    const v = ing + (await this.git.stand('01 Recipes')) + (existsSync(join(this.git.map, BASIS)) ? await this.git.stand(BASIS) : '') + (existsSync(join(this.git.map, PLAN, '_Voorkeuren.md')) ? await this.git.stand(`${PLAN}/_Voorkeuren.md`) : '') + (await Promise.all(GROEPBESTANDEN.map((f) => (existsSync(join(this.git.map, f)) ? this.git.stand(f) : '')))).join('');
    if (v === this.versie) return;
    const V = leesVault(this.git.map);
    if (!V.recepten.length) throw new Error('geen recepten gevonden in de vault');
    V.opNaam = new Map(V.recepten.map((r) => [r.sleutel, r])); V.ING = V.ingr.map(([n, a, x]) => ({ n, a, k: x?.k })); V.NR = Object.fromEntries(V.ingr.map(([n], i) => [n, i]));
    // Een volgnummer: hoe hoger, hoe later in de vault gekomen. Eerst telt het eigen tijdstip (added_at), anders de geschiedenis. Lukt dat niet, dan blijft alleen de datum over.
    const erbij = await this.git.toegevoegd(RECEPTEN).catch((e) => (console.error('volgorde van toevoegen:', e.message), new Map())), op = (r) => (r.tijd ? [r.tijd, -1] : erbij.get(r.sleutel) || [0, -1]);
    const rij = [...V.recepten].sort((a, b) => op(a)[0] - op(b)[0] || op(a)[1] - op(b)[1]); let nr = 0;
    rij.forEach((r, i) => { if (i && String(op(r)) !== String(op(rij[i - 1]))) nr += 1; r.volg = nr; });
    V.fout.forEach((f) => console.error('niet gelezen:', f));
    this.V = V; this.versie = v; this.json = null;
  }
  voorApp() {
    const { keukens, ingr, recepten, alias, zin, groep, basis } = this.V;
    return (this.json ||= JSON.stringify({ versie: this.versie, keukens, ingr, alias, zin, groep, basis, rec: recepten.map((r) => [r.sleutel, r.titel === r.sleutel ? 0 : r.titel, r.keuken, r.gang, r.min, r.schat ? 1 : 0, r.hoofd, r.methode, r.pers, r.ings.map((i) => (i.kop ? [i.i, i.q, i.u, i.kop] : [i.i, i.q, i.u])), r.stappen, r.cat, r.bron, r.url, r.notities, r.sinds, r.namen, r.volg, r.ster, r.verwijst]) }));
  }
  // Notities bij recepten. De vault is de baas zodra een wijziging uit de app daar staat; de sleutel volgt dan wat er in het bestand staat.
  #leesNotities() {
    const zet = {};
    for (const k of this.op.sleutels('ster:')) { const r = this.V.opNaam.get(k.slice(5)); if (r && !(k in this.op.vuil)) zet[k] = r.ster; }
    for (const k of this.op.sleutels('notitie:')) {
      const r = this.V.opNaam.get(k.slice(8)); if (!r || k in this.op.vuil) continue;
      if (JSON.stringify(this.op.get(k).nieuw) !== JSON.stringify(r.notities)) zet[k] = { oud: [], nieuw: r.notities };
    }
    this.op.zet(zet, false);
  }
  // Schrijft alleen onder het kopje Notities en de beoordeling in de kop. De rest van het recept blijft letterlijk gelijk.
  #notities(vuil) {
    const uit = [], ks = Object.keys(vuil).filter((k) => /^(notitie|ster):/.test(k) && this.op.get(k) !== null); if (!ks.length) return uit;
    const op = new Map(readdirSync(join(this.git.map, RECEPTEN)).map((f) => [f.normalize('NFC'), f]));
    for (const k of ks) {
      const ster = k.startsWith('ster:'), f = op.get(k.slice(ster ? 5 : 8).normalize('NFC') + '.md'); if (!f) { console.error('recept niet gevonden voor een notitie of beoordeling'); continue; }
      const p = join(this.git.map, RECEPTEN, f), t = readFileSync(p, 'utf8'), n = ster ? zetSter(t, this.op.get(k)) : zetNotitie(t, this.op.get(k)), pad = `${RECEPTEN}/${f}`;
      if (n !== t) { writeFileSync(p, n); if (!uit.includes(pad)) uit.push(pad); }
    }
    return uit;
  }
  // Een productregel zoals hij in de vault staat.
  #rij(k) { const w = k.split(':')[1], p = this.op.get(k); return [k.slice(9 + w.length), winkel(w)?.naam || w, p.titel, p.maat, p.id, p.zelf ? 'zelf gekozen' : 'voorgesteld']; }
  // Wat in de vault aan de productregels is gewijzigd sinds de app ze schreef, gaat naar de app. Is dezelfde regel ook in de app gewijzigd, dan wint de app.
  #leesProducten() {
    const p = join(this.git.map, PRODUCTEN), t = existsSync(p) ? readFileSync(p, 'utf8') : null;
    if (t === null || this.op.prod === null || t === this.op.prod) return;
    const oud = leesTabel(this.op.prod), nieuw = leesTabel(t), zet = {}; if (!oud || !nieuw) return;
    const gelijk = (a, b) => (!a && !b) || (!!a && !!b && a.slice(2).join('|') === b.slice(2).join('|'));
    const app = new Map(this.op.sleutels('product:').map((k) => { const r = this.#rij(k).map((x) => cel(x).normalize('NFC')); return [`${k.split(':')[1]}:${r[0]}`, { k, r }]; }));
    for (const s of new Set([...oud.rijen.keys(), ...nieuw.rijen.keys()])) {
      const a = oud.rijen.get(s), b = nieuw.rijen.get(s), nu = app.get(s), n = s.slice(s.indexOf(':') + 1);
      if (gelijk(a, b) || !gelijk(a, nu?.r) || nieuw.mis.has(n)) continue;
      const k = nu?.k || 'product:' + s;
      if (!b) { zet[k] = null; continue; }
      // Een andere titel bij hetzelfde nummer zou stil het oude product bestellen.
      if (a && a[4] === b[4] && a[2] !== b[2]) continue;
      const v = a && a[4] === b[4] ? { ...this.op.get(k), maat: b[3], zelf: b[5] === 'zelf gekozen' } : { id: b[4], titel: b[2], maat: b[3], prijs: null, img: null, zelf: true };
      if (geldig(k, v)) zet[k] = v;
    }
    this.op.zet(zet, false);
  }
  // Hoe de productlijst nu in de vault staat; hiermee wordt een wijziging in de vault herkend.
  #onthoud() { if (this.op.prod !== this.prodNu) { this.op.prod = this.prodNu; this.op.bewaar(); } }
  // De gekozen winkelproducten staan leesbaar in de vault, ook om synoniemen uit af te leiden.
  #producten() {
    const rijen = this.op.sleutels('product:').map((k) => this.#rij(k));
    const niet = this.op.sleutels('winkel:').filter((k) => this.op.get(k) === 'niet').map((k) => k.slice(7)).sort((a, b) => a.localeCompare(b, 'nl')), p = join(this.git.map, PRODUCTEN), oud = existsSync(p) ? readFileSync(p, 'utf8') : null;
    this.prodNu = null; if (!rijen.length && !niet.length && oud === null) return [];
    const t = ['# Winkelproducten', '', 'Bijgehouden door de weekmenu-app. Klopt een product niet, haal de regel dan weg: de app stelt een nieuw product voor. Of vul een ander product in, met het nummer erbij. Niet bestellen wijzig je in de app.', '', '| Ingrediënt | Winkel | Product | Maat | Nummer | Keuze |', '|---|---|---|---|---|---|', ...rijen.sort((a, b) => a[0].localeCompare(b[0], 'nl') || a[1].localeCompare(b[1])).map((r) => `| ${r.map(cel).join(' | ')} |`), '', ...(niet.length ? ['**Niet bestellen:** ' + niet.join(', '), ''] : [])].join('\n');
    this.prodNu = t; if (t === oud) return [];
    mkdirSync(join(this.git.map, '_Setup'), { recursive: true }); writeFileSync(p, t); return [PRODUCTEN];
  }
  pad(n) { return join(this.git.map, PLAN, n); }
  tekst(n) { return existsSync(this.pad(n)) ? readFileSync(this.pad(n), 'utf8') : null; }

  // Wat in Obsidian of door Claude is gewijzigd, komt hier binnen. Wat in de app nog niet is opgeslagen, wint.
  #lees() {
    if (!existsSync(this.pad(''))) mkdirSync(this.pad(''), { recursive: true });
    const namen = readdirSync(this.pad('')).map((n) => n.normalize('NFC')).filter((n) => soort(n)).sort((a, b) => 'week menu lijst'.indexOf(soort(a)) - 'week menu lijst'.indexOf(soort(b)) || a.localeCompare(b));
    const zet = {}, rust = (k) => !(k in this.op.vuil);
    for (const n of namen) {
      const t = this.tekst(n), h = hash(t);
      if (this.op.hash[n] === h) continue;
      const nieuw = {};
      try {
        if (soort(n) === 'week') {
          const r = leesWeek(n, t), week = n.slice(5, 13), oud = this.op.get('week:' + week);
          Object.assign(nieuw, r.zet); Object.assign(this.op.plek, r.plek);
          if (nieuw['week:' + week] && oud) nieuw['week:' + week] = { ...oud, personen: nieuw['week:' + week].personen, los: nieuw['week:' + week].los };
          for (const k of Object.keys(r.plek)) { const o = this.op.get(k); if (o) nieuw[k] = { ...nieuw[k], snel: !!o.snel, wv: !!o.wv, wb: !!o.wb, wn: !!o.wn, vast: isApp(t) ? !!o.vast : true }; }
          // Dagen die uit een bestand van de app zijn gehaald, zijn ook in de app weg.
          if (isApp(t)) for (const k of Object.keys(this.op.plek)) if (this.op.plek[k] === n && !r.plek[k] && this.op.get(k)) nieuw[k] = null;
        } else if (soort(n) === 'menu') {
          const k = this.op.sleutels('menu:').find((x) => this.op.get(x).bestand === n) || 'menu:' + menuId(n.slice(0, -3)), oud = this.op.get(k);
          if (oud?.weg) { this.op.hash[n] = h; continue; }
          const r = leesMenu(n, t, oud);
          if (r) { nieuw[k] = r.menu; r.oordelen.forEach(([o, x]) => { nieuw[o] = x; }); }
        } else {
          const week = (t.match(/^week: (\d{4}-W\d{2})/m) || [])[1] || this.op.sleutels('menu:').map((k) => this.op.get(k)).filter((m) => m.datum && m.bestand && m.bestand.slice(0, -3) + ' Boodschappen.md' === n).map((m) => weekVan(m.datum))[0];
          if (week) {
            const r = leesLijst(t, week, this.V.naam), w = { personen: 4, keuken: [], los: [], extra: [], ...this.op.get('week:' + week), ...zet['week:' + week] };
            Object.assign(nieuw, r.zet);
            if (isApp(t)) for (const k of this.op.sleutels(`af:${week}:`)) if (!(k in r.zet)) nieuw[k] = null;
            // Eigen regels: in een bestand van de app is de lijst volledig, in andere bestanden komt er alleen bij.
            const extra = isApp(t) ? w.extra.filter((x) => this.V.NR[x.n] != null || r.extra.some((y) => y.n === x.n)).concat(r.extra.filter((y) => !w.extra.some((x) => x.n === y.n))) : w.extra.concat(r.extra.filter((y) => !w.extra.some((x) => x.n === y.n)));
            if (JSON.stringify(extra) !== JSON.stringify(w.extra)) nieuw['week:' + week] = { ...w, extra };
          }
        }
      } catch (e) { console.error(`${n} niet gelezen: ${e.message}`); continue; }
      for (const [k, v] of Object.entries(nieuw)) if (rust(k)) zet[k] = v;
      this.op.hash[n] = h;
    }
    this.op.zet(zet, false); this.op.bewaar();
  }

  #schrijf(vuil) {
    const weken = new Set(), lijsten = new Set(), menus = new Set(), oordelen = [], vinken = [], uit = { namen: [], hash: {} };
    for (const k of Object.keys(vuil)) {
      const [s, a] = k.split(':'), rest = k.slice(s.length + a.length + 2);
      if (s === 'dag') { const p = this.op.plek[k]; weken.add(p ? p.slice(5, 13) : weekVan(a)); lijsten.add(weekVan(a)); }
      if (s === 'week') { weken.add(a); lijsten.add(a); }
      if (s === 'menu') { menus.add(k); const m = this.op.get(k); if (m?.datum) lijsten.add(weekVan(m.datum)); if (m?.wasDatum) lijsten.add(weekVan(m.wasDatum)); }
      if (s === 'oordeel') oordelen.push([a, rest, this.op.get(k)]);
      if (s === 'af') vinken.push([a, rest, !!this.op.get(k)]);
    }
    const zet = (n, t) => {
      const oud = this.tekst(n);
      if (t === null) { if (oud === null || !isApp(oud)) return; rmSync(this.pad(n)); uit.hash[n] = null; } else { if (oud !== t) writeFileSync(this.pad(n), t); uit.hash[n] = hash(t); if (oud === t) return; }
      if (!uit.namen.includes(n)) uit.namen.push(n);
    };
    for (const k of menus) {
      const m = this.op.get(k);
      if (!m || m.weg) { if (m?.bestand) zet(m.bestand, null); continue; }
      let n = m.bestand;
      if (!n) { n = menuBestand(m); for (let i = 2; this.tekst(n) !== null; i++) n = menuBestand(m).replace(/\.md$/, ` (${i}).md`); this.op.zet({ [k]: { ...m, bestand: n } }, false); }
      zet(n, schrijfMenu(m, this.op, this.tekst(n)));
    }
    for (const [iso, naam, x] of oordelen) {
      const wk = this.op.plek['dag:' + iso] || `Week ${weekVan(iso)}.md`, namen = [naam, ...Object.keys(this.V.alias).filter((a) => this.V.alias[a] === naam)];
      const t = this.tekst(wk);
      if (t !== null) zet(wk, zetOordeel(t, namen, x, iso));
      this.op.sleutels('menu:').map((k) => this.op.get(k)).filter((m) => !m.weg && m.datum === iso && m.bestand).forEach((m) => { const mt = this.tekst(m.bestand); if (mt !== null) zet(m.bestand, zetOordeel(mt, namen, x)); });
    }
    for (const w of weken) {
      const n = `Week ${w}.md`, t = this.tekst(n), r = schrijfWeek(w, this.op, t, Object.keys(this.op.plek).filter((k) => this.op.plek[k] === n).map((k) => k.slice(4)));
      zet(n, r);
      if (r) for (const k of Object.keys(leesWeek(n, r).plek)) this.op.plek[k] = n;
    }
    for (const [w, naam, aan] of vinken) {
      const n = `Week ${w} Boodschappen.md`, t = this.tekst(n);
      if (t === null || isApp(t)) lijsten.add(w); else if (!lijsten.has(w)) zet(n, zetVink(t, this.V.naam, naam, aan));
    }
    for (const w of lijsten) { const n = `Week ${w} Boodschappen.md`; zet(n, schrijfLijst(w, this.op, this.V, this.tekst(n))); }
    return uit;
  }
}
