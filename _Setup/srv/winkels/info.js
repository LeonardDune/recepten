// Alles wat een winkel over één product vertelt, in één vorm, zodat de app niet hoeft te weten van welke winkel het komt.
// Wat een winkel niet geeft, ontbreekt. Er wordt niets aangevuld of geraden: ontbrekende allergenen betekent onbekend.
//   titel, merk, maat, prijs en was (centen), per, actie, weg (niet leverbaar), beelden, kenmerken, tekst (alinea's),
//   ingredienten, bevat, mogelijk, voeding { per, regels: [{ naam, waarde, sub }] }, extra: [{ kop, tekst }], link
const TEKEN = { amp: '&', quot: '"', apos: "'", nbsp: ' ', lt: '<', gt: '>', euml: 'ë', eacute: 'é', egrave: 'è', iuml: 'ï', ouml: 'ö', uuml: 'ü', plusmn: '±', deg: '°', euro: '€', frac12: '½', ndash: '–', mdash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', bull: '•', hellip: '…' };
// Html wordt platte tekst, een alinea per regel. De app zet er nooit html van een winkel in.
export function alineas(html) {
  return String(html ?? '').slice(0, 60000).replace(/<(script|style|iframe|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/[ \t\r\n]+/g, (m) => (/<\w/.test(html) ? ' ' : m.includes('\n') ? '\n' : ' '))
    .replace(/<\/t[dh]>/gi, ' ').replace(/<li[^>]*>/gi, '\n• ').replace(/<(br|\/p|\/div|\/li|\/ul|\/ol|\/tr|\/h\d|p|div|h\d)\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => { const c = parseInt(n, x ? 16 : 10); return c > 31 && c < 0x110000 ? String.fromCodePoint(c) : ' '; }).replace(/&(\w+);/g, (m, n) => TEKEN[n] ?? ' ')
    .split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => /[\p{L}\p{N}]/u.test(x)).slice(0, 60).map((x) => x.slice(0, 1500));
}
export const regel = (t, n = 200) => (typeof t === 'string' || typeof t === 'number' ? alineas(t).join(' ').slice(0, n) : '');
const rij = (l, n = 40) => [...new Set((Array.isArray(l) ? l : []).map((x) => regel(x, 120)).filter(Boolean))].slice(0, n);
export function maakInfo(x) {
  const voeding = (x.voeding?.regels || []).map((r) => ({ naam: regel(r.naam, 80), waarde: regel(r.waarde, 60), sub: !!r.sub })).filter((r) => r.naam && r.waarde).slice(0, 50);
  const centen = (c) => (Number.isFinite(c) && c > 0 ? Math.round(c) : null), prijs = centen(x.prijs), was = centen(x.was);
  const uit = {
    titel: regel(x.titel), merk: regel(x.merk, 80), maat: regel(x.maat, 80), prijs, was: was && prijs && was > prijs ? was : null, per: regel(x.per, 60), actie: regel(x.actie, 100), weg: !!x.weg,
    beelden: [...new Set((x.beelden || []).filter((b) => typeof b === 'string' && b.startsWith('https://') && b.length <= 500))].slice(0, 8),
    kenmerken: rij(x.kenmerken, 12), tekst: (x.tekst || []).flatMap(alineas).filter((t, i, l) => l.indexOf(t) === i), ingredienten: regel(x.ingredienten, 4000).replace(/^ingredi[eë]nten:\s*/i, ''), bevat: rij(x.bevat), mogelijk: rij(x.mogelijk),
    voeding: voeding.length ? { per: regel(x.voeding.per, 60), regels: voeding } : null,
    extra: (x.extra || []).map((e) => ({ kop: regel(e.kop, 60), tekst: Array.isArray(e.tekst) ? e.tekst.flatMap(alineas) : alineas(e.tekst) })).filter((e) => e.kop && e.tekst.length).slice(0, 12),
    link: typeof x.link === 'string' && x.link.startsWith('https://') ? x.link.slice(0, 400) : ''
  };
  return Object.fromEntries(Object.entries(uit).filter(([, v]) => v && (!Array.isArray(v) || v.length)));
}
