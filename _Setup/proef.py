import re,time,sys,json
sys.path.insert(0,'_Setup'); import feeds_ophalen as f
D='https://dagelijksekost.vrt.be'
def g(u):
    time.sleep(1)
    try: return f.haal(u)[0]
    except Exception as e: print('FOUT',u,e); return ''
for p in ['/','/gerechten','/gerechten/zoeken?sort=newest','/themas/comfort-food','/themas/mosselen-recepten','/themas/feestelijke-soepen','/themas/spruitjes']:
    t=g(D+p); l=sorted(set(re.findall(r'/gerechten/([A-Za-z0-9-]{6,})',t))); print('PAG',p,len(t),len(l),l[:40]); 
    s=sorted(set(re.findall(r'"slug\\?":\\?"([a-z0-9-]+)',t))); print('  slugs',len(s),s[:60]); print('  themas',sorted(set(re.findall(r'/themas/([a-z0-9-]+)',t)))[:80])
for u in [D+'/gerechten/soepvlees-met-gebraiseerde-prei-en-puree',D+'/gerechten/balletjes-in-tomatensaus-lekker-van-bij-ons','https://patijinich.com/red-pozole-with-traditional-garnishes/','https://www.vpro.nl/koken-met-van-boven/artikelen/recept-vispotje']:
    try:
        r=f.lees_pagina(u)[0]; b=g(u); print('REC',u,json.dumps(r['recept'],ensure_ascii=False)[:1500]); print('  TEKST',len(r['tekst']),r['tekst'][:1500].replace('\n',' / ')); print('  pub',f.verschenen(b))
    except Exception as e: print('FOUT',u,e)
t=g('https://patijinich.com/feed/'); print('FEED',[(i['titel'],str(i['datum'])[:10],i['link']) for i in f.feed_items(t)] if t else '')
