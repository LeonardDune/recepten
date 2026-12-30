// Hoeveelheden optellen en opschrijven. De telefoon en de server gebruiken dezelfde code,
// zodat de boodschappenlijst in Obsidian gelijk is aan die in de app.
import { MV, eenheid, vast } from './maten.js';
export const GANGEN = ['voor', 'hoofd', 'bij', 'na'];
// Een menu heeft naast de gangen een plek voor brood, saus, gebak en drank. Die gaan per heel recept, niet per persoon.
export const MENUGANGEN = [...GANGEN, 'los'];
const PER_PERSOON = ['drank', 'cocktail', 'saus', 'snack'];
// Zelf gekozen aantal, anders genoeg voor iedereen bij drank, saus en hapjes, en één keer bij brood en gebak.
export const menuKeer = (m, naam, r) => m.keer?.[naam] || (PER_PERSOON.includes(r.cat) ? Math.max(1, Math.ceil((m.pers || 4) / r.pers)) : 1);
export const NAAM = { voor: 'Voorgerecht', hoofd: 'Hoofdgerecht', bij: 'Bijgerecht', na: 'Nagerecht' };
export const AFD = { E: ['Zelf toegevoegd'], G: ['Groente, fruit en kruiden'], V: ['Vlees en vis'], Z: ['Zuivel en eieren'], D: ['Pasta, granen, bakken'], B: ['Blik, pot, fles'], R: ['Dranken'], S: ['Specerijen'], H: ['Huishouden en verzorging'], X: ['Nog in huis?'] };
// Boodschappen die geen ingrediënt zijn. Alleen gebruikt voor zelf toegevoegde dingen die niet in een recept voorkomen.
const HUIS = /toiletpapier|wc[- ]?(papier|rol|blok|eend|reiniger)|keuken(papier|rol)|tissue|zakdoek|servet|shampoo|conditioner|cr[eè]mespoeling|douche|zeep|tandpasta|tandenborstel|flos|mondwater|^deo|scheer|watten|maandverband|tampon|inlegkruis|luier|billendoek|pleister|paracetamol|ibuprofen|bodylotion|(hand|gezichts|dag|nacht)cr[eè]me|zonnebrand|haar(gel|lak|verf)|wasmiddel|wasverzachter|wasstrip|waspoeder|afwas|vaatwas|vaatdoek|dweil|schoonmaak|reiniger|bleek(middel|water)|chloor|ontkalk|ontstopper|^(schuur)?spon(s|zen|sjes)$|vuilnis|afvalzak|pedaalemmerzak|boterhamzak|diepvrieszak|folie|bakpapier|batterij|lampen?$|kaars|lucifer|aansteker|(honden|katten|katt?e|vogel|dieren)(voer|snack|brok)|kattenbak|kattengrit|brokken$/;
// Dranken, ook als ze in een gerecht gaan. Citroen- en limoensap pers je zelf, die horen bij het fruit.
const DRANK = /^(7-up|cola|fanta|sprite|sinas|tonic|bitter lemon|ginger (ale|beer)|limonade|spa( .*)?|theezakjes?|(?!citroen|limoen)\p{L}*sap|\p{L}*(bier|bieren|pils|thee|koffie|frisdrank|wodka|vodka|whisky|whiskey|likeur|jenever)|\p{L}*(bruis|mineraal|kokos)water|((rode|witte|rosé|droge|zoete|mousserende) )?wijn|(.* )?(radler|prosecco|champagne|cava|rum|gin|bourbon|tequila|mezcal|cognac|brandy|vermouth|port|sherry|marsala|cointreau|grand marnier|amaretto|campari|aperol|limoncello|kahlua|triple sec|espresso))$/u;
// 0,0 en alcoholvrij zeggen niets over wat het is: '0,0 bier' is bier.
export const isDrank = (n) => DRANK.test(n.replace(/\b(0[.,]0 ?%?|alcoholvrije?)(?=\s|$)/g, '').replace(/\s+/g, ' ').trim());
export const zelfAfdeling = (n) => (HUIS.test(n) ? 'H' : isDrank(n) ? 'R' : 'E');

export const getal = (q) => {
  if (q >= 20) return String(Math.round(q / 5) * 5);
  if (q < 0.2) return '1/' + Math.round(1 / q);
  const x = Math.max(0.25, Math.round(q * 4) / 4), h = Math.floor(x), f = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[x - h] || '';
  return (h || '') + f;
};
export const toon = (q, u) => {
  if (!q) return '';
  if ((u === 'g' || u === 'ml') && q >= 1000) return String(Math.round(q / 100) / 10).replace('.', ',') + (u === 'g' ? ' kg' : ' l');
  // Hele stuks en pakken worden niet afgerond.
  return ((Number.isInteger(q) && !['g', 'ml', 'el', 'tl'].includes(u) ? String(q) : getal(q)) + ' ' + (q > 1 && MV[u] ? MV[u] : u || '')).trim();
};
export const maat = (t) => {
  const m = t.trim().toLowerCase().match(/^([\d.,]+)\s*(.*)$/);
  if (!m || !Number.isFinite(parseFloat(m[1].replace(',', '.')))) return t.trim() ? { vrij: t.trim() } : {};
  return vast(parseFloat(m[1].replace(',', '.')), eenheid(m[2]) ?? m[2]);
};
export const som = (h, vrij) => Object.keys(h).map((u) => toon(h[u], u)).concat(vrij || []).join(' + ');

// Wat je van één ingrediënt moet kopen als het uit iets anders komt: 4 el limoensap is 2 limoenen. Zonder maat telt het als één stuk.
const LEPEL = { el: 15, tl: 5, ml: 1 };
const stuks = (h, [, per, pu]) => { let s = 0; for (const u of Object.keys(h)) s += u === pu ? h[u] / per : LEPEL[u] && LEPEL[pu] ? (h[u] * LEPEL[u]) / (per * LEPEL[pu]) : 1; return s || 1; };

// bronnen: [{ r: recept, pers?, keer?, ... }], extra: zelf toegevoegde regels, ING: [{ n, a }], NR: naam -> nummer
export function telOp(bronnen, extra, ING, NR) {
  const tel = Object.create(null);
  const regel = (n, a) => tel[n] || (tel[n] = { a, h: {}, voor: [] });
  bronnen.forEach((b) => {
    const f = b.keer || b.pers / b.r.pers, eigen = Object.create(null);
    b.r.ings.forEach((i) => {
      const x = ING[i.i];
      if (x.n === 'water' || x.a === 'H') return;
      const e = eigen[x.n] || (eigen[x.n] = {});
      if (x.k) { if (i.q) e[i.u] = (e[i.u] || 0) + i.q * f; return; }
      const t = regel(x.n, x.a);
      if (i.q) { t.h[i.u] = (t.h[i.u] || 0) + i.q * f; e[i.u] = (e[i.u] || 0) + i.q * f; }
    });
    // Sap en schil komen van dezelfde citroen: per recept telt het grootste deel, boven op de hele stuks.
    const uit = Object.create(null);
    Object.keys(eigen).forEach((n) => { const k = ING[NR[n]].k; if (k) (uit[ING[k[0]].n] ||= []).push([n, eigen[n], stuks(eigen[n], k)]); });
    Object.keys(uit).forEach((n) => { const t = regel(n, ING[NR[n]].a); t.h[''] = (t.h[''] || 0) + Math.max(...uit[n].map((d) => d[2])); t.rond = true; });
    Object.keys(eigen).concat(Object.keys(uit).filter((n) => !eigen[n])).forEach((n) => { if (!ING[NR[n]].k) tel[n].voor.push({ b, h: eigen[n] || {}, deel: (uit[n] || []).map(([d, h]) => (som(h) + ' ' + d).trim()) }); });
  });
  Object.keys(tel).forEach((n) => { const t = tel[n]; if (t.rond) t.h[''] = Math.ceil(t.h[''] - 0.01); });
  extra.forEach((x) => {
    const t = regel(x.n, NR[x.n] != null ? ING[NR[x.n]].a : zelfAfdeling(x.n));
    if (x.q) t.h[x.u] = (t.h[x.u] || 0) + x.q;
    t.eigen = (t.eigen || []).concat(x.vrij || toon(x.q, x.u));
    if (x.vrij) t.vrij = (t.vrij || []).concat(x.vrij);
  });
  return tel;
}
