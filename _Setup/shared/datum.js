// Datums als 'JJJJ-MM-DD', altijd gerekend in UTC zodat zomertijd niets verschuift.
export const DAGEN = ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'];
export const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const KORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const uit = (iso) => new Date(iso + 'T00:00:00Z');
export const isoVan = (d) => d.toISOString().slice(0, 10);
export const plus = (iso, n) => { const d = uit(iso); d.setUTCDate(d.getUTCDate() + n); return isoVan(d); };
export const dagNr = (iso) => (uit(iso).getUTCDay() + 6) % 7;
export const maandagVan = (iso) => plus(iso, -dagNr(iso));
export const kort = (iso) => (iso ? uit(iso).getUTCDate() + ' ' + KORT[uit(iso).getUTCMonth()] : '');
export const lang = (iso) => { const d = uit(iso); return `${DAGEN[dagNr(iso)]} ${d.getUTCDate()} ${MAANDEN[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
// ISO-week: de donderdag bepaalt het jaar.
export const weekVan = (iso) => {
  const doi = plus(maandagVan(iso), 3), jaar = doi.slice(0, 4);
  const nr = 1 + Math.round((uit(maandagVan(iso)) - uit(maandagVan(jaar + '-01-04'))) / 6048e5);
  return `${jaar}-W${String(nr).padStart(2, '0')}`;
};
export const maandagVanWeek = (w) => plus(maandagVan(w.slice(0, 4) + '-01-04'), 7 * (Number(w.slice(6)) - 1));
export const vandaag = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' }).format(new Date());

const pasen = (j) => {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return `${j}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String((n % 31) + 1).padStart(2, '0')}`;
};
const nZondag = (j, maand, n) => { const d = `${j}-${maand}-01`; return plus(d, ((6 - dagNr(d)) % 7) + 7 * (n - 1)); };
export const feestdagen = (vanaf) => {
  const j = Number(vanaf.slice(0, 4));
  return [j, j + 1].flatMap((x) => {
    const p = pasen(x), kd = `${x}-04-27`;
    return [['Eerste paasdag', p], ['Tweede paasdag', plus(p, 1)], ['Koningsdag', dagNr(kd) === 6 ? `${x}-04-26` : kd], ['Moederdag', nZondag(x, '05', 2)], ['Eerste pinksterdag', plus(p, 49)], ['Vaderdag', nZondag(x, '06', 3)], ['Eerste kerstdag', `${x}-12-25`], ['Tweede kerstdag', `${x}-12-26`], ['Oudejaarsavond', `${x}-12-31`]];
  }).filter((f) => f[1] >= vanaf).sort((a, b) => a[1].localeCompare(b[1]));
};
