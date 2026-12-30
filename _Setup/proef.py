import urllib.request, urllib.parse, json, re, sys, concurrent.futures as cf, time
S='''www.saveur.com smittenkitchen.com www.the-pasta-project.com italianfoodforever.com www.chinasichuanfood.com spanishsabores.com www.isabeleats.com muybuenoblog.com spainonafork.com cheflolaskitchen.com www.africanbites.com eatwithafia.com www.themediterraneandish.com ozlemsturkishtable.com www.miakouppa.com salimaskitchen.com www.laylita.com/recipes www.mycolombianrecipes.com www.chileanfoodandgarden.com rutgerbakt.nl www.weekendbakery.com patijinich.com tasteofmaroc.com www.myactivekitchen.com www.theperfectloaf.com revolutionfermentation.com/en pisangsusu.com dagelijksekost.vrt.be www.vpro.nl'''.split()
def haal(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'weekmenu/1.0 (persoonlijk gebruik)'}),timeout=25)
        return r.status,r.url,r.read(4000000).decode('utf-8','replace')
    except Exception as e: return getattr(e,'code',str(e)[:60]),u,''
def een(s):
    uit=['### '+s]; b='https://'+s; h='https://'+s.split('/')[0]
    c,_,t=haal(h+'/robots.txt'); blok=[];ag=[];kop=False
    for l in t.splitlines():
        l=l.split('#')[0].strip()
        if re.match('user-agent',l,re.I):
            if not kop: ag=[]
            ag.append(l.split(':',1)[1].strip());kop=True;continue
        kop=False
        if '*' in ag and re.match('(dis)?allow|crawl',l,re.I): blok.append(l)
    uit.append(f'robots {c}: '+' ; '.join(blok)[:900])
    nl=s in('rutgerbakt.nl','www.weekendbakery.com','pisangsusu.com','dagelijksekost.vrt.be','www.vpro.nl')
    q='appel' if nl else 'lemon'
    links=[]
    for naam,u in(('rest',f'{b}/wp-json/wp/v2/search?search={q}&per_page=5&subtype=any'),('posts',f'{b}/wp-json/wp/v2/posts?search={q}&per_page=5&_fields=title,link'),('rss',f'{b}/?s={q}&feed=rss2')):
        c,e,t=haal(u); L=[]
        if naam!='rss':
            try: j=json.loads(t); L=[x.get('url') or x.get('link') for x in j] if isinstance(j,list) else []
            except Exception: pass
        else: L=re.findall(r'<item>.*?<link>(.*?)</link>',t,re.S)
        uit.append(f'{naam} {c} {len(L)} '+' '.join(map(str,L[:3]))); links=links or L; time.sleep(1)
    if links:
        for l in links[:2]:
            c,_,t=haal(l); uit.append(f'pagina {c} ld-recept={bool(re.search(chr(34)+"@type"+chr(34)+r"\s*:\s*\[?\s*"+chr(34)+"Recipe",t))} ingr={"recipeIngredient" in t} {l}')
    return '\n'.join(uit)
with cf.ThreadPoolExecutor(8) as p:
    for r in p.map(een,S): print(r,flush=True)
