import urllib.request, json, re, concurrent.futures as cf, gzip
A='www.saveur.com www.the-pasta-project.com italianfoodforever.com www.chinasichuanfood.com spanishsabores.com cheflolaskitchen.com www.miakouppa.com salimaskitchen.com www.laylita.com www.mycolombianrecipes.com rutgerbakt.nl www.vpro.nl dagelijksekost.vrt.be'.split()
def haal(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'weekmenu/1.0 (persoonlijk gebruik)'}),timeout=25); b=r.read(9000000)
        if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
        return r.status,r.url,b.decode('utf-8','replace')
    except Exception as e: return getattr(e,'code',str(e)[:60]),u,''
def ld(t): return bool(re.search(r'"@type"\s*:\s*\[?\s*"Recipe"',t))
def een(s):
    uit=['### '+s]; c,_,t=haal(f'https://{s}/robots.txt'); sm=re.findall(r'(?im)^sitemap:\s*(\S+)',t); uit.append('sitemaps '+' '.join(sm))
    for m in sm[:1] or [f'https://{s}/sitemap_index.xml']:
        c,_,t=haal(m); L=re.findall(r'<loc>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*</loc>',t); uit.append(f'{m} {c} {len(L)} index={"<sitemapindex" in t} '+' '.join(L[:14]))
        P=[x for x in L if re.search(r'post-sitemap|recept|recipe|artikel',x)] if '<sitemapindex' in t else []
        n=0;H=[]
        for x in P[:6]:
            c,_,t=haal(x); Q=re.findall(r'<loc>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*</loc>',t); n+=len(Q); H+=[q for q in Q if re.search('lemon|citroen',q)]
        uit.append(f'posts {n} lemon {len(H)} '+' '.join(H[:3]))
        for h in H[1:2]:
            c,_,t=haal(h); uit.append(f'  pagina {c} ld={ld(t)} {h}')
    return '\n'.join(uit)
with cf.ThreadPoolExecutor(8) as p:
    for r in p.map(een,A): print(r,flush=True)
for u in ['https://smittenkitchen.com/2025/02/classic-lemon-curd-tart/','https://ozlemsturkishtable.com/2026/08/sekerpare-tender-semolina-cookies-in-syrup/','https://www.weekendbakery.com/posts/spelt-speculaasjes-met-amandel-en-sinaasappel/','https://pisangsusu.com/yoghurt-muffins-met-appel/','https://www.vpro.nl/koken-met-van-boven/artikelen/recept-vispotje']:
    c,_,t=haal(u); i=t.find('ngredi'); print('@@',c,u,'ld',ld(t),'itemprop',len(re.findall('itemprop="(?:recipeI|i)ngredient',t)), 'types',set(re.findall(r'"@type"\s*:\s*"(\w+)"',t)))
    for m in list(re.finditer(r'(?i)ingredi[eë]nt|benodigd',t))[:4]: print('   ..',re.sub(r'\s+',' ',t[max(0,m.start()-80):m.start()+260]))
