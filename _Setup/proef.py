import re,time,sys,json
sys.path.insert(0,'_Setup'); import feeds_ophalen as f
D='https://dagelijksekost.vrt.be'
def g(u):
    time.sleep(1)
    try: return f.haal(u)[0]
    except Exception as e: return ''
for p in ['klassieke-gerechten','friet','kalkoen-recepten','studentenrecepten','bakken','stoofpotjes','witloof','vlaamse-klassiekers']:
    t=g(D+'/themas/'+p); print('PAG',p,len(t),sorted(set(re.findall(r'/gerechten/([a-z0-9-]{6,})',t))))
t=g(D+'/gerechten'); 
for m in list(re.finditer(r'gegratineerde-scampi-diabolique',t))[:2]: print('CTX',t[max(0,m.start()-300):m.end()+200].replace('\n',' '))
for s in '''stoofvlees stoofvlees-met-friet stoofvlees-met-frieten stoofvlees-met-frietjes vlaamse-stoofvlees stoofvlees-friet vlaams-stoofvlees vol-au-vent vol-au-vent-met-friet videe koninginnenhapje garnaalkroketten garnaalkroket konijn-met-pruimen gentse-waterzooi waterzooi-van-kip gentse-waterzooi-van-kip waterzooi balletjes-in-tomatensaus balletjes-in-tomatensaus-met-puree balletjes-met-krieken hutsepot asperges-op-zn-vlaams asperges-op-vlaamse-wijze scampi-diabolique tomaat-garnaal kip-met-appelmoes spaghetti-bolognaise paling-in-t-groen'''.split():
    t=g(D+'/gerechten/'+s); m=re.search(r'<title[^>]*>(.*?)</title>',t); 
    if t and 'recipeIngredient' in t: print('OK',s,m and m[1],f.verschenen(t))
