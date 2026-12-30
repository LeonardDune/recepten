// De tips onder het kopje Notities van een recept. De app kent alleen de tekst per regel; opmaak en opmerkingen in het bestand blijven staan.
const KOP = /^## Notit[^\n]*\n/m;
export const schoon = (r) => r.replace(/<!--|-->/g, '').replace(/\s+/g, ' ').trim().slice(0, 1000);
const tekst = (r) => r.replace(/^\s*(?:[-*+]|\d+[.)]|#{1,6}|>)\s+/, '').replace(/\s+/g, ' ').trim();
function knip(body) {
  const m = body.match(KOP); if (!m) return null;
  const van = m.index + m[0].length, rest = body.slice(van), e = rest.search(/^## /m), tot = e < 0 ? body.length : van + e, blok = body.slice(van, tot);
  const opm = blok.match(/<!--[\s\S]*?-->/g) || [], ruw = blok.replace(/<!--[\s\S]*?-->/g, '').split('\n').map((r) => r.trimEnd()).filter((r) => r.trim() && !/^\s*-{3,}$/.test(r));
  return { van, tot, opm, ruw };
}
export const leesNotitie = (body) => (knip(body)?.ruw || []).map(tekst).filter(Boolean);
// `oud`: wat de app liet zien, `nieuw`: wat er moet staan. Wat intussen in Obsidian is bijgeschreven, blijft staan.
export function zetNotitie(bestand, { oud, nieuw }) {
  const crlf = bestand.includes('\r\n'), t = bestand.replace(/\r\n/g, '\n'), fm = (t.match(/^\uFEFF?---\n[\s\S]*?\n---[ \t]*(?:\n|$)/) || [''])[0], body = t.slice(fm.length);
  const k = knip(body), vrij = (k?.ruw || []).map((r) => ({ r, t: tekst(r) })).filter((x) => x.t), was = new Set(oud), wens = nieuw.map(schoon).filter(Boolean);
  if (JSON.stringify(vrij.map((x) => x.t)) === JSON.stringify(wens)) return bestand;
  const regels = wens.map((n) => { const i = vrij.findIndex((x) => x.t === n); return i < 0 ? '- ' + n : vrij.splice(i, 1)[0].r; });
  vrij.forEach((x) => { if (!was.has(x.t) && !wens.includes(x.t)) regels.push(x.r); });
  const punt = (r) => /^\s*[-*+] /.test(r), lijst = regels.reduce((uit, r, i) => uit + (i ? (punt(r) && punt(regels[i - 1]) ? '\n' : '\n\n') : '') + r, '');
  const blok = [lijst, ...(k?.opm || [])].filter(Boolean).join('\n\n');
  const b = k ? body.slice(0, k.van) + '\n' + blok + (blok ? '\n' : '') + (k.tot < body.length ? '\n' : '') + body.slice(k.tot) : body.replace(/\s*$/, '') + '\n\n## Notities\n\n' + blok + '\n';
  return crlf ? (fm + b).replace(/\n/g, '\r\n') : fm + b;
}
