// De winkels waar je kunt bestellen. Een winkel erbij: maak hiernaast een bestand en zet hem in de lijst.
//   id, naam, kort      hoe hij heet; `id` staat ook in de opgeslagen keuzes, dus verander die niet
//   zoek(tekst, afd)    geeft [{ id, titel, maat, prijs (in centen) }], de beste eerst
//   info(id, titel)     alles over één product, zie info.js
//   beeld               adressen waar de productfoto's vandaan komen, mag leeg blijven
//   link                { begin, deel, tussen, einde, max }: de webpagina die `max` producten tegelijk in het mandje zet
//   inlog, klaar        de winkel vraagt een account; dan ook inloggen(email, wachtwoord), code(code), uitloggen()
//   mailcode            inloggen gaat met een code per mail, zonder wachtwoord
//   mandje(regels)      in plaats van link: zet [{ id, aantal }] in het mandje, geeft { gelukt, mislukt }
//   tegelijk, pauze     hoeveel zoekopdrachten naast elkaar, en hoeveel ms ertussen
//   groep               trage winkel: zoveel ingrediënten per verzoek en zoveel voorstellen per ingrediënt
//   lijst               winkel zonder koppeling, zie lijstjes.js
//   eigen, site         zelf toegevoegd in de app, zie eigen.js
// De app zelf hoeft niet te veranderen: die toont wat hier staat.
import { nietVers } from '../../shared/soort.js';
import ah from './ah.js';
import picnic from './picnic.js';
import crisp from './crisp.js';
import { afslag, mittal, highway, milobi, tjin, dunyong, broodbakken } from './webshop.js';
import casabase from './casabase.js';
import lijstjes from './lijstjes.js';

export const WINKELS = [ah, picnic, crisp, afslag, mittal, tjin, dunyong, milobi, highway, casabase, broodbakken, ...lijstjes];
export const winkel = (id) => WINKELS.find((w) => w.id === id);
export const voorApp = () => WINKELS.map(({ id, naam, kort, link, inlog, mailcode, klaar, lijst, mail, tel, groep, eigen, site }) => ({ eigen, site, id, naam, kort, link, groep, lijst: !!lijst, mail, tel, inlog: !!inlog, mailcode: !!mailcode, klaar: klaar ? klaar() : true }));

const bewaard = new Map(), DAG = 864e5;
export async function zoek(w, q, afd = '', max) {
  const s = `${w.id}:${w.site || ''}:${afd}:${max || ''}:${q.toLowerCase()}`, b = bewaard.get(s);
  if (b && Date.now() - b.t < DAG) return b.v;
  const v = await w.zoek(q, afd, max);
  if (bewaard.size > 3000) bewaard.clear();
  bewaard.set(s, { t: Date.now(), v }); return v;
}
export async function info(w, id, titel) {
  const s = `info:${w.id}:${w.site || ''}:${id}`, b = bewaard.get(s);
  if (b && Date.now() - b.t < DAG / 4) return b.v;
  const v = await w.info(id, titel); bewaard.set(s, { t: Date.now(), v }); return v;
}
// Meerdere ingrediënten tegelijk. Kent de winkel de naam niet, dan volgen de synoniemen (`al`). Wat mislukt, ontbreekt in het antwoord.
export async function voorstellen(w, regels) {
  const uit = {}, rij = [...regels]; let fout = null;
  await Promise.all(Array.from({ length: w.tegelijk || 4 }, async () => { while (rij.length && !fout) { const { n, a, q, al = [] } = rij.shift(); try { for (const z of [q || n, ...al]) { const v = await zoek(w, z, a, w.groep); uit[n] = (a === 'G' ? [...v].sort((x, y) => nietVers(x.titel, n) - nietVers(y.titel, n)) : v).slice(0, 5); if (uit[n].length) break; } } catch (e) { fout = e; } if (w.pauze && rij.length) await new Promise((k) => setTimeout(k, w.pauze)); } }));
  if (fout) { console.error(`${w.naam}: ${fout.message}`); if (!Object.keys(uit).length) throw fout; }
  return uit;
}
