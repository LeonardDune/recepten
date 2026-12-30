// De vault is een gewone git-map. GitHub is de tussenstap naar Obsidian.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HULP = join(dirname(fileURLToPath(import.meta.url)), 'askpass.sh');
export class Git {
  constructor({ map, url, tak, token }) { Object.assign(this, { map, url, tak, token }); }
  // Het token gaat alleen via de omgeving naar git en komt dus nooit in de map, een url of een foutmelding.
  run(args, cwd = this.map) {
    const env = { PATH: process.env.PATH, HOME: process.env.HOME || '/tmp', LANG: 'C.UTF-8', GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: HULP, VAULT_TOKEN: this.token || '' };
    for (const k of ['HTTPS_PROXY', 'SSL_CERT_FILE', 'GIT_SSL_CAINFO']) if (process.env[k]) env[k] = process.env[k];
    return new Promise((ok, nee) => execFile('git', ['-c', 'credential.helper=', '-c', 'core.quotepath=off', '-c', 'core.autocrlf=false', ...args], { cwd, env, timeout: 120000, maxBuffer: 1 << 26 }, (e, uit, err) => (e ? nee(new Error(`git ${args[0]}: ${(err || e.message).trim().split('\n').slice(-2).join(' ')}`)) : ok(uit))));
  }
  async haal() {
    if (!existsSync(join(this.map, '.git'))) {
      rmSync(this.map, { recursive: true, force: true }); mkdirSync(dirname(this.map), { recursive: true });
      await this.run(['clone', '--quiet', '--branch', this.tak, this.url, this.map], dirname(this.map));
      return;
    }
    // De geschiedenis is nodig om te weten wanneer een recept erbij kwam. Een oude kopie zonder geschiedenis wordt één keer aangevuld.
    if (existsSync(join(this.map, '.git', 'shallow'))) await this.run(['fetch', '--quiet', '--unshallow', 'origin', this.tak]);
    else await this.run(['fetch', '--quiet', 'origin', this.tak]);
    // De gegevens van de app staan in de opslag. Deze map mag dus altijd terug naar de stand van GitHub.
    await this.run(['reset', '--quiet', '--hard', 'FETCH_HEAD']);
    await this.run(['clean', '--quiet', '-fd']);
  }
  // Het moment waarop elk bestand in de vault kwam: [tijd, plek]. Kwamen er meer tegelijk, dan telt de volgorde in het bericht ("recept: A, B").
  async toegevoegd(pad) {
    const uit = new Map(), t = await this.run(['log', '--no-renames', '--diff-filter=A', '--format=%x01%ct %s', '--name-only', '--', pad]);
    for (const blok of t.split('\x01').slice(1)) {
      const [kop, ...regels] = blok.split('\n'), tijd = Number(kop.slice(0, kop.indexOf(' '))), bericht = ', ' + kop.slice(kop.indexOf(' ') + 1).replace(/^recept: */, '') + ',';
      for (const f of regels.filter(Boolean)) {
        const naam = f.slice(pad.length + 1).replace(/\.md$/, '').normalize('NFC'), w = naam.split(/[\s,]+/); let plek = -1;
        for (let n = w.length; n && plek < 0; n--) plek = bericht.normalize('NFC').search(new RegExp(', ' + w.slice(0, n).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s,]+') + '(?![\\p{L}\\d])', 'u'));
        if (!uit.has(naam)) uit.set(naam, [tijd, plek]);
      }
    }
    return uit;
  }
  async stand(pad) { return (await this.run(['rev-parse', pad ? `HEAD:${pad}` : 'HEAD'])).trim(); }
  async stuur(bestanden, bericht) {
    await this.run(['add', '--', ...bestanden]);
    if (!(await this.run(['status', '--porcelain', '--', ...bestanden])).trim()) return false;
    await this.run(['-c', 'user.name=Weekmenu-app', '-c', 'user.email=weekmenu@localhost', 'commit', '--quiet', '-m', bericht]);
    await this.run(['push', '--quiet', 'origin', `HEAD:${this.tak}`]);
    return true;
  }
}
