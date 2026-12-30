import {leesVault} from './srv/vault.js'; import {Bronnen,maakNotitie} from './srv/bronnen.js';
const V=leesVault('.'); const b=new Bronnen({sync:{git:{map:'.'},V,versie:'x'}}); const S=b.sites(); console.log('@@ sites',S.length,V.fout.length);
let vb=0;
await Promise.all(S.map(async s=>{for(const n of [['prei'],['zoete aardappel','kikkererwten'],['kip']]){const t=Date.now();try{const r=await b.zoek(s,n);console.log(s.naam,'|',n.join('+'),((Date.now()-t)/1000).toFixed(1)+'s',r.map(x=>`${x.titel} [${x.heeft}] ${x.min}`).join(' ; ')||'niets');}catch(e){console.log(s.naam,'|',n.join('+'),'FOUT',e.message)}}}));
for (const n of ['Smitten Kitchen','Koken met Van Boven, VPRO',"Ozlem's Turkish Table",'Saveur','Dagelijkse Kost']){const s=S.find(x=>x.naam===n);const r=(await b.zoek(s,['prei']).catch(()=>[]))[0];if(r){const p=await b.pagina(r.link,s.host);console.log('=== '+n+'\n'+maakNotitie(p,{link:r.link,site:n}).slice(0,1500))}}
