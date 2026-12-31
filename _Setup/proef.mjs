import {leesVault} from './srv/vault.js'; import {Bronnen} from './srv/bronnen.js';
const V=leesVault('.'); const b=new Bronnen({sync:{git:{map:'.'},V,versie:'x'}}); console.log('@@');
for (const [n,keuken,gang] of [['prei','italian','bij'],['citroen','italian','na'],['zoete aardappel','mexican','bij'],['paprika','indonesian','voor']]) { console.log('=== ',n,keuken,gang); await Promise.all(b.voorKeuken(keuken).map(async s=>{try{const r=await b.zoek(s,[n],{keuken,gang});console.log(s.naam,'|',r.map(x=>(x.zeker?'':'? ')+x.titel).join(' ; ')||'niets')}catch(e){console.log(s.naam,'| FOUT',e.message)}})); }
process.exit(0)
