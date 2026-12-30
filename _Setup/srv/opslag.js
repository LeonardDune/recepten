// Kleine sleutel-waardeopslag op schijf. Elke sleutel onthoudt bij welke revisie hij veranderde,
// zodat een telefoon alleen ophaalt wat nieuw is.
import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const NAAM = '[^\\u0000-\\u001f]{1,300}', ISO = '\\d{4}-\\d{2}-\\d{2}', WEEK = '\\d{4}-W\\d{2}';
const SLEUTEL = new RegExp(`^(dag:${ISO}|week:${WEEK}|af:${WEEK}:${NAAM}|oordeel:${ISO}:${NAAM}|menu:[a-z0-9-]{1,80}|winkel:${NAAM}|soort:[a-z]{1,20}|mee:${WEEK}:${NAAM}|product:[a-z]{1,20}:${NAAM}|aantal:${WEEK}:[a-z]{1,20}:${NAAM}|verstuurd:${WEEK}:[a-z]{1,20}|notitie:${NAAM}|ster:${NAAM}|eigen:(niet|huis))$`);
// Keuzes voor het bestellen komen niet in de weekplannen. Alleen de producten staan in de vault, zie sync.js.
const EIGEN = /^(winkel|soort|mee|product|aantal|verstuurd|shop|eigen):/;
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const namen = (v) => v == null || typeof v === 'string' || (Array.isArray(v) && v.length <= 40 && v.every((x) => typeof x === 'string'));
export function geldig(k, v) {
  if (!SLEUTEL.test(k)) return false;
  if (v === null) return true;
  if (k === 'eigen:niet') return namen(v) && Array.isArray(v) && v.every((x) => x.length <= 300);
  if (k === 'eigen:huis') return Array.isArray(v) && v.length <= 300 && v.every((x) => isObj(x) && typeof x.n === 'string' && x.n.length <= 300 && (x.op == null || typeof x.op === 'boolean'));
  if (k.startsWith('af:')) return v === true;
  if (/^(winkel|soort|mee):/.test(k)) return typeof v === 'string' && /^[a-z]{1,20}$/.test(v);
  if (k.startsWith('aantal:')) return Number.isInteger(v) && v >= 1 && v <= 99;
  if (k.startsWith('verstuurd:')) return Array.isArray(v) && v.length <= 400 && v.every((x) => typeof x === 'string' && x.length <= 300);
  if (k.startsWith('product:')) return !!isObj(v) && /^[\w-]{1,40}$/.test(v.id) && typeof v.titel === 'string' && v.titel.length <= 200 && typeof v.maat === 'string' && v.maat.length <= 60 && (v.prijs == null || Number.isInteger(v.prijs)) && (v.img == null || (typeof v.img === 'string' && v.img.length <= 400 && v.img.startsWith('https://')));
  if (k.startsWith('notitie:')) return !!isObj(v) && [v.oud, v.nieuw].every((l) => Array.isArray(l) && l.length <= 200 && l.every((x) => typeof x === 'string' && x.length <= 2000 && !/[\r\n]/.test(x))) && JSON.stringify(v).length <= 60000;
  if (k.startsWith('ster:')) return Number.isInteger(v) && v >= 0 && v <= 5; // 0: weer weggehaald
  if (k.startsWith('oordeel:')) return Number.isInteger(v) && v >= 1 && v <= 5;
  if (!isObj(v) || JSON.stringify(v).length > 20000) return false;
  if (k.startsWith('dag:') || k.startsWith('menu:')) return ['voor', 'hoofd', 'bij', 'na'].every((g) => namen(v[g])) && (v.pers == null || (Number.isInteger(v.pers) && v.pers >= 1 && v.pers <= 99)) && (!k.startsWith('menu:') || (namen(v.los) && (v.niet == null || (Array.isArray(v.niet) && namen(v.niet))) && (v.keer == null || (isObj(v.keer) && Object.values(v.keer).every((x) => Number.isInteger(x) && x >= 1 && x <= 99))) && typeof v.naam === 'string' && v.naam.trim().length > 0 && v.naam.length <= 80 && (!v.datum || new RegExp(`^${ISO}$`).test(v.datum))));
  return (!v.los || (Array.isArray(v.los) && v.los.every((x) => isObj(x) && typeof x.naam === 'string'))) && (!v.extra || (Array.isArray(v.extra) && v.extra.every((x) => isObj(x) && typeof x.n === 'string')));
}

export class Opslag {
  constructor(pad) {
    this.pad = pad;
    mkdirSync(dirname(pad), { recursive: true });
    const d = existsSync(pad) ? JSON.parse(readFileSync(pad, 'utf8')) : {};
    this.rev = d.rev || 0; this.k = d.k || {}; this.vuil = d.vuil || {}; this.hash = d.hash || {}; this.plek = d.plek || {}; this.prod = d.prod ?? null;
  }
  bewaar() { const t = this.pad + '.tmp'; writeFileSync(t, JSON.stringify({ rev: this.rev, k: this.k, vuil: this.vuil, hash: this.hash, plek: this.plek, prod: this.prod })); renameSync(t, this.pad); }
  get(k) { return this.k[k]?.v ?? null; }
  sleutels(begin) { return Object.keys(this.k).filter((k) => k.startsWith(begin) && this.k[k].v !== null); }
  // vanApp: dan moet de wijziging nog naar de vault.
  zet(wijzigingen, vanApp) {
    let anders = false;
    for (const [k, w] of Object.entries(wijzigingen)) {
      // De bestandsnaam van een menu bepaalt de server; een telefoon kan die nog niet kennen.
      const b = this.get(k)?.bestand, v = vanApp && w && k.startsWith('menu:') ? { ...w, bestand: b } : w;
      if (JSON.stringify(this.get(k)) === JSON.stringify(v)) continue;
      this.rev += 1; this.k[k] = { v, r: this.rev }; anders = true;
      if (vanApp && !EIGEN.test(k)) this.vuil[k] = this.rev;
    }
    if (anders) this.bewaar();
    return anders;
  }
  sinds(r) { const uit = {}; for (const [k, x] of Object.entries(this.k)) if (x.r > r && (r > 0 || x.v !== null)) uit[k] = x.v; return uit; }
  schoon(tot) { for (const [k, r] of Object.entries(tot)) if (this.vuil[k] === r) delete this.vuil[k]; }
}
