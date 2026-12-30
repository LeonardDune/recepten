import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import { Git } from './git.js';
import { Opslag, geldig } from './opslag.js';
import { Sync } from './sync.js';
import { WINKELS, winkel, voorApp, zoek, voorstellen, info } from './winkels/index.js';
import { Bronnen } from './bronnen.js';
import { zetEigen, bewaar as bewaarWinkel, haalWeg } from './winkels/eigen.js';

const E = process.env, WEB = join(dirname(fileURLToPath(import.meta.url)), '../dist'), DATA = E.DATA_MAP || '/data';
const WACHTWOORD = E.APP_WACHTWOORD || '';
if (WACHTWOORD.length < 10) { console.error('Zet APP_WACHTWOORD (minstens 10 tekens).'); process.exit(1); }
const SLEUTEL = createHash('sha256').update('weekmenu-sessie:' + (E.SESSIE_SLEUTEL || '') + ':' + WACHTWOORD).digest();
const DAGEN = 90, MAX = 1 << 20;

const opslag = new Opslag(join(DATA, 'weekmenu.json')); zetEigen(opslag);
const git = new Git({ map: join(DATA, 'vault'), url: E.VAULT_URL || 'https://github.com/LeonardDune/recepten.git', tak: E.VAULT_TAK || 'main', token: E.GITHUB_TOKEN });
const sync = new Sync({ git, opslag, schrijven: !!E.GITHUB_TOKEN || E.ALLEEN_LEZEN === 'nee' });
const bronnen = new Bronnen({ sync });

// Opslaan gebeurt kort na de laatste wijziging, zodat een reeks tikken één commit wordt.
let klok = null, eerste = 0;
const plan = () => { eerste ||= Date.now(); clearTimeout(klok); klok = setTimeout(() => { eerste = 0; sync.ronde().catch(() => { klok = setTimeout(plan, 60000); }); }, Math.max(1000, Math.min(Number(E.WACHT_MS || 20000), eerste + 120000 - Date.now()))); };
const fris = (ms) => { if (Date.now() - sync.laatst > ms && !fris.bezig) { fris.bezig = true; sync.ronde().catch(() => {}).finally(() => { fris.bezig = false; }); } };
setInterval(() => fris(150000), 180000).unref();

const teken = (tot) => createHmac('sha256', SLEUTEL).update(String(tot)).digest('base64url');
const gelijk = (a, b) => { const x = createHash('sha256').update(a).digest(), y = createHash('sha256').update(b).digest(); return timingSafeEqual(x, y); };
const binnen = (req) => { const c = (req.headers.cookie || '').match(/(?:^|; )wm=(\d+)\.([\w-]+)/); return !!c && Number(c[1]) > Date.now() && gelijk(c[2], teken(c[1])); };
const pogingen = new Map();
const mag = (ip) => { const nu = Date.now(), p = (pogingen.get(ip) || []).filter((t) => nu - t < 9e5); pogingen.set(ip, p); if (pogingen.size > 5000) pogingen.clear(); return p.length < 10; };
const wie = (req) => (E.ACHTER_PROXY === 'nee' ? '' : (req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress;

// Een zelf toegevoegde winkel kan foto's van een nieuw adres hebben, dus dit wordt per verzoek gemaakt.
const veilig = () => ({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: " + WINKELS.flatMap((w) => w.beeld || []).join(' ') + "; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" });
const stuur = (req, res, code, body, kop = {}) => {
  let b = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  const h = { ...veilig(), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...kop };
  if (b.length > 1400 && /gzip/.test(req.headers['accept-encoding'] || '') && !/woff2|png/.test(h['Content-Type'])) { b = gzipSync(b); h['Content-Encoding'] = 'gzip'; h.Vary = 'Accept-Encoding'; }
  res.writeHead(code, { ...h, 'Content-Length': b.length }); res.end(req.method === 'HEAD' ? undefined : b);
};
const lees = (req) => new Promise((ok, nee) => {
  if (!/^application\/json/.test(req.headers['content-type'] || '')) return nee(Object.assign(new Error('json verwacht'), { code: 415 }));
  let n = 0; const d = [];
  req.on('data', (c) => { n += c.length; if (n > MAX) { nee(Object.assign(new Error('te groot'), { code: 413 })); req.destroy(); } else d.push(c); });
  req.on('end', () => { try { const x = JSON.parse(Buffer.concat(d).toString('utf8')); if (!x || typeof x !== 'object') throw 0; ok(x); } catch { nee(Object.assign(new Error('geen geldige json'), { code: 400 })); } });
  req.on('error', nee);
});
const stand = (r) => ({ rev: opslag.rev, set: opslag.sinds(r), vault: sync.versie, wacht: Object.keys(opslag.vuil).length, fout: !sync.schrijven ? 'Alleen lezen: er is geen GitHub-token ingesteld.' : sync.fout ? 'De vault is nu niet bereikbaar. Wijzigingen blijven bewaard.' : '' });

const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
function bestand(req, res, pad) {
  let p = normalize(join(WEB, pad === '/' ? 'index.html' : decodeURIComponent(pad)));
  if (!p.startsWith(WEB) || !existsSync(p) || !statSync(p).isFile()) { if (extname(pad)) return stuur(req, res, 404, { fout: 'niet gevonden' }); p = join(WEB, 'index.html'); }
  stuur(req, res, 200, readFileSync(p), { 'Content-Type': TYPE[extname(p)] || 'application/octet-stream', 'Cache-Control': /\/assets\//.test(p) ? 'public, max-age=31536000, immutable' : 'no-cache' });
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'), p = u.pathname, wat = `${req.method} ${p}`;
    if (p === '/api/gezond') return stuur(req, res, sync.V ? 200 : 503, { ok: !!sync.V });
    if (!p.startsWith('/api/')) return req.method === 'GET' || req.method === 'HEAD' ? bestand(req, res, p) : stuur(req, res, 405, { fout: 'niet toegestaan' });
    const slot = `HttpOnly; SameSite=Lax; Path=/${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`;
    if (wat === 'POST /api/login') {
      const ip = wie(req);
      if (!mag(ip)) return stuur(req, res, 429, { fout: 'Te vaak geprobeerd. Wacht een kwartier.' });
      const { wachtwoord } = await lees(req);
      if (typeof wachtwoord !== 'string' || !gelijk(wachtwoord, WACHTWOORD)) { pogingen.get(ip).push(Date.now()); return stuur(req, res, 401, { fout: 'Dat wachtwoord klopt niet.' }); }
      pogingen.delete(ip); const tot = Date.now() + DAGEN * 864e5;
      return stuur(req, res, 200, { ok: true }, { 'Set-Cookie': `wm=${tot}.${teken(tot)}; Max-Age=${DAGEN * 86400}; ${slot}` });
    }
    if (!binnen(req)) return stuur(req, res, 401, { fout: 'Log in.' });
    if (wat === 'POST /api/uit') return stuur(req, res, 200, { ok: true }, { 'Set-Cookie': `wm=; Max-Age=0; ${slot}` });
    if (!sync.V) return stuur(req, res, 503, { fout: sync.fout ? 'De recepten zijn nu niet op te halen.' : 'De recepten worden geladen.' });
    if (wat === 'GET /api/vault') {
      const tag = `"${sync.versie.slice(0, 40)}${sync.versie.slice(40, 52)}-9"`; // Het cijfer gaat omhoog als er andere gegevens per recept meegaan.
      return req.headers['if-none-match'] === tag ? (res.writeHead(304, { ETag: tag }), res.end()) : stuur(req, res, 200, sync.voorApp(), { ETag: tag, 'Cache-Control': 'private, no-cache' });
    }
    if (wat === 'GET /api/plan') { fris(60000); return stuur(req, res, 200, stand(Number(u.searchParams.get('sinds')) || 0)); }
    if (wat === 'POST /api/plan') {
      const { set, sinds } = await lees(req);
      if (!set || typeof set !== 'object' || Object.keys(set).length > 500) return stuur(req, res, 400, { fout: 'ongeldig' });
      const fout = Object.entries(set).find(([k, v]) => !geldig(k, v));
      if (fout) return stuur(req, res, 400, { fout: 'ongeldig: ' + fout[0].slice(0, 80) });
      if (opslag.zet(set, true)) plan();
      return stuur(req, res, 200, stand(Number(sinds) || 0));
    }
    if (wat === 'GET /api/winkels') return stuur(req, res, 200, { winkels: voorApp() });
    if (wat === 'POST /api/winkels' || wat === 'POST /api/winkels/weg') {
      const d = await lees(req), klaar = (id) => { plan(); return stuur(req, res, 200, { id, winkels: voorApp() }); };
      if (d.id != null && !/^eigen[a-z]{8}$/.test(d.id)) return stuur(req, res, 400, { fout: 'ongeldig' });
      try { return klaar(wat.endsWith('weg') ? haalWeg(opslag, d.id) : await bewaarWinkel(opslag, d)); } catch (e) { if (!e.voorApp) throw e; return stuur(req, res, 422, { fout: e.message, kanLijst: !!e.kanLijst }); }
    }
    if (wat === 'GET /api/bron') return stuur(req, res, 200, { sites: bronnen.sites().map((s) => s.naam) });
    if (wat === 'GET /api/bron/zoek') {
      const s = bronnen.sites().find((x) => x.naam === u.searchParams.get('site')), namen = u.searchParams.getAll('i').filter((n) => sync.V.namen.has(n)).slice(0, 5);
      if (!s || !namen.length) return stuur(req, res, 400, { fout: 'ongeldig' });
      try { return stuur(req, res, 200, { recepten: await bronnen.zoek(s, namen) }); } catch (e) { console.error(`${s.naam}:`, e.message); return stuur(req, res, 502, { fout: `${s.naam} geeft geen antwoord.` }); }
    }
    if (wat === 'POST /api/bron/neem') {
      const { links } = await lees(req);
      if (!Array.isArray(links) || !links.length || links.length > 20 || !links.every((x) => typeof x === 'string' && x.length < 500)) return stuur(req, res, 400, { fout: 'ongeldig' });
      try { return stuur(req, res, 200, { gezet: await bronnen.neem(links) }); } catch (e) { if (!e.voorApp) console.error('recept toevoegen:', e.message); return stuur(req, res, 502, { fout: e.voorApp ? e.message : 'De vault is nu niet bereikbaar. Probeer het later opnieuw.' }); }
    }
    const wm = p.match(/^\/api\/winkels\/([a-z]+)\/(zoek|product|voorstel|inloggen|code|uitloggen|mandje)$/), w = wm && winkel(wm[1]);
    if (w) {
      const weg = (e) => { if (!e?.voorApp) console.error(`${w.naam}:`, e?.status || e?.message); return stuur(req, res, 502, { fout: e?.voorApp ? e.message : `${w.naam} is nu niet bereikbaar.`, inlog: !!e?.inlog }); };
      if (w.inlog && req.method === 'POST' && ['inloggen', 'code', 'uitloggen'].includes(wm[2])) {
        const d = await lees(req), t = (x, n) => typeof x === 'string' && x.length > 0 && x.length <= n, ip = 'winkel:' + wie(req);
        if (wm[2] === 'uitloggen') return w.uitloggen().then((r) => stuur(req, res, 200, r), weg);
        if (!mag(ip)) return stuur(req, res, 429, { fout: 'Te vaak geprobeerd. Wacht een kwartier.' });
        pogingen.get(ip).push(Date.now());
        if (wm[2] === 'inloggen' ? !t(d.email, 200) || (!w.mailcode && !t(d.wachtwoord, 200)) : !/^[A-Za-z0-9-]{3,12}$/.test(d.code || '')) return stuur(req, res, 400, { fout: 'Vul alles in.' });
        return (wm[2] === 'inloggen' ? w.inloggen(d.email.trim(), d.wachtwoord) : w.code(d.code)).then((r) => stuur(req, res, 200, r), weg);
      }
      if (wm[2] === 'mandje' && w.mandje && req.method === 'POST') {
        const { regels } = await lees(req);
        if (!Array.isArray(regels) || !regels.length || regels.length > 10 || !regels.every((x) => x && /^[\w-]{1,40}$/.test(x.id) && Number.isInteger(x.aantal) && x.aantal >= 1 && x.aantal <= 99)) return stuur(req, res, 400, { fout: 'ongeldig' });
        return w.mandje(regels).then((r) => stuur(req, res, 200, r), weg);
      }
      if (wm[2] === 'zoek' && w.zoek && req.method === 'GET') { const q = (u.searchParams.get('q') || '').trim().slice(0, 300); return q ? zoek(w, q).then((producten) => stuur(req, res, 200, { producten }), weg) : stuur(req, res, 200, { producten: [] }); }
      if (wm[2] === 'product' && w.info && req.method === 'GET') { const id = u.searchParams.get('id') || ''; return /^[\w-]{1,40}$/.test(id) ? info(w, id, (u.searchParams.get('titel') || '').trim().slice(0, 150)).then((product) => stuur(req, res, 200, { product }), weg) : stuur(req, res, 400, { fout: 'ongeldig' }); }
      if (wm[2] === 'voorstel' && w.zoek && req.method === 'POST') {
        const { regels } = await lees(req);
        if (!Array.isArray(regels) || regels.length > 20 || !regels.every((x) => x && typeof x.n === 'string' && x.n && x.n.length <= 300)) return stuur(req, res, 400, { fout: 'ongeldig' });
        return voorstellen(w, regels.map((x) => ({ n: x.n, a: String(x.a || '').slice(0, 1), q: typeof x.q === 'string' && x.q.trim() ? x.q.trim().slice(0, 300) : x.n, al: (Array.isArray(x.al) ? x.al : []).filter((y) => typeof y === 'string' && y.trim()).slice(0, 3).map((y) => y.trim().slice(0, 100)) }))).then((v) => stuur(req, res, 200, { voorstel: v }), weg);
      }
    }
    stuur(req, res, 404, { fout: 'niet gevonden' });
  } catch (e) { if (!e.code || typeof e.code !== 'number') console.error(e); if (!res.headersSent) stuur(req, res, typeof e.code === 'number' ? e.code : 500, { fout: typeof e.code === 'number' ? e.message : 'Er ging iets mis.' }); }
});
server.listen(Number(E.PORT || 3000), () => console.log(`weekmenu luistert op ${server.address().port}`));
const start = () => sync.ronde().then(() => { console.log(`${sync.V.recepten.length} recepten geladen`); if (Object.keys(opslag.vuil).length) plan(); }).catch(() => setTimeout(start, 15000));
start();
const stop = () => { clearTimeout(klok); const klaar = Object.keys(opslag.vuil).length && sync.V ? sync.ronde().catch(() => {}) : Promise.resolve(); klaar.finally(() => process.exit(0)); setTimeout(() => process.exit(0), 9000).unref(); };
process.on('SIGTERM', stop); process.on('SIGINT', stop);
