import urllib.request, re
def haal(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'weekmenu/1.0 (persoonlijk gebruik)'}),timeout=25); return r.status,r.url,r.read(9000000).decode('utf-8','replace')
    except Exception as e: return getattr(e,'code',str(e)[:60]),u,''
for u in ['https://www.laylita.com/recipes/post-sitemap.xml','https://www.laylita.com/recipes/sitemap_index.xml','https://www.saveur.com/post-sitemap14.xml','https://rutgerbakt.nl/sitemap-recepten.xml','https://www.vpro.nl/koken-met-van-boven/artikelen/contenttype/recept?page=2','https://miakouppa.com/post-sitemap.xml']:
    c,e,t=haal(u); L=re.findall(r'<loc>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*</loc>',t); print('@@',c,e,len(L),L[:2],L[-1:], len(set(re.findall(r'/koken-met-van-boven/artikelen/recept-[\w-]+',t))))
for b in ['https://smittenkitchen.com','https://pisangsusu.com','https://ozlemsturkishtable.com','https://revolutionfermentation.com/en','https://www.themediterraneandish.com','https://eatwithafia.com']:
    q='prei' if 'pisang' in b else 'leek'
    c,e,t=haal(f'{b}/wp-json/wp/v2/search?search={q}&per_page=6&type=post&subtype=post&_fields=title,url'); print('##',c,t[:900])
    m=re.search(r'"url":"(.*?)"',t)
    if m:
        c,e,t=haal(m[1].replace('\\/','/')); i=[x.start() for x in re.finditer(r'(?i)(instructions|directions|bereiding|werkwijze|jetpack-recipe-directions|itemprop="recipeInstructions)',t)]; print(c,e,len(t)); 
        for k in i[:3]: print('   ',re.sub(r'\s+',' ',t[max(0,k-120):k+350]))
        for p in ['prepTime','totalTime','recipeYield','og:title']: 
            k=t.find(p); print('   ',p,re.sub(r'\s+',' ',t[max(0,k-60):k+110]) if k>0 else '-')
