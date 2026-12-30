// Hoeveel verpakkingen zijn er nodig? `h` is de opgetelde behoefte per eenheid, `maat` de tekst op het schap.
const getal = (t) => parseFloat(t.replace(',', '.'));
const NAAR = { g: ['g', 1], gram: ['g', 1], gr: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], cl: ['ml', 10], dl: ['ml', 100], l: ['ml', 1000], liter: ['ml', 1000], el: ['ml', 15], tl: ['ml', 5], stuk: ['', 1], stuks: ['', 1], st: ['', 1], '': ['', 1] };
const VERPAKT = /^(pak(ken|jes?)?|blik(ken|jes?)?|fles(sen|jes?)?|pot(ten|jes?)?|zak(ken|jes?)?|bos(sen|jes?)?|bakjes?|dozen|doos(jes?)?|krop(pen)?|rol(len|letjes?)?|tubes?|netjes?|krat(ten|jes?)?)$/;
export function inhoud(maat) {
  const t = String(maat || '').toLowerCase().replace(/^(ca\.?|circa|per)\s+/, '').trim();
  const m = t.match(/^(?:(\d+)\s*x\s*)?([\d.,]+)\s*([a-z]*)/);
  if (m && NAAR[m[3]] && getal(m[2]) > 0) return { q: (Number(m[1]) || 1) * getal(m[2]) * NAAR[m[3]][1], u: NAAR[m[3]][0] };
  return /^(stuk|bos|krop)/.test(t) ? { q: 1, u: '' } : null;
}
// `zeker` is onwaar als behoefte en verpakking niet te vergelijken zijn, of als er opvallend veel uitkomt.
export function pakken(h, maat) {
  const p = inhoud(maat); let n = 0, los = 0, zeker = true;
  for (const [u, q] of Object.entries(h || {})) {
    const x = NAAR[u];
    if (VERPAKT.test(u)) los += q;
    else if (!x) { if (q > 12) zeker = false; } // tenen, takjes en snufjes: één verpakking is genoeg
    else if (p && (x[0] === p.u || (x[0] && p.u))) n += (q * x[1]) / p.q;
    else if (!(x[0] === 'ml' && q * x[1] <= 60) && !(x[0] === '' && q <= 2)) zeker = false;
  }
  const uit = Math.max(1, Math.ceil(n - 0.03), Math.ceil(los));
  return { aantal: Math.min(99, uit), zeker: zeker && uit <= 10 };
}
