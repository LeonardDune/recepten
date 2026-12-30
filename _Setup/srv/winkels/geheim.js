// Inloggegevens van winkels die een account vragen. Alleen de toegangssleutel, nooit het wachtwoord.
// Staat naast de opslag op de server, gaat niet naar de telefoon en niet naar de vault.
import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const pad = () => join(process.env.DATA_MAP || '/data', 'winkels.json');
const alles = () => { try { return JSON.parse(readFileSync(pad(), 'utf8')); } catch { return {}; } };
export const lees = (id) => alles()[id] || {};
export function zet(id, v) {
  const d = { ...alles(), [id]: v }, t = pad() + '.tmp';
  mkdirSync(process.env.DATA_MAP || '/data', { recursive: true }); writeFileSync(t, JSON.stringify(d), { mode: 0o600 }); renameSync(t, pad());
}
