"""Eenmalig: haalt de bronpagina's op om de indeling van de ingrediënten terug te vinden."""
import json, re, time, urllib.request, urllib.robotparser
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
M = Path(__file__).resolve().parent
AGENT = "ReceptMonitor/1.0 (persoonlijk gebruik)"
class P(HTMLParser):
    WEG = {"script", "style", "noscript", "svg", "nav", "footer", "form", "iframe"}
    def __init__(s):
        super().__init__(); s.d = 0; s.t = []
    def handle_starttag(s, t, a):
        if t in s.WEG: s.d += 1
        if s.d: return
        if re.fullmatch("h[1-6]", t): s.t.append("\n# ")
        elif t == "li": s.t.append("\n- ")
        elif t in ("p", "div", "br", "tr", "ul", "ol"): s.t.append("\n")
        elif t in ("strong", "b"): s.t.append("**")
    def handle_endtag(s, t):
        if t in s.WEG and s.d: s.d -= 1; return
        if s.d: return
        if re.fullmatch("h[1-6]", t) or t in ("p", "div", "ul", "ol", "li"): s.t.append("\n")
        elif t in ("strong", "b"): s.t.append("**")
    def handle_data(s, x):
        if not s.d: s.t.append(re.sub(r"\s+", " ", x))
robots, gezien, uit = {}, {}, []
def mag(u):
    h = urlsplit(u).netloc
    if h not in robots:
        r = urllib.robotparser.RobotFileParser()
        try:
            q = urllib.request.Request(f"https://{h}/robots.txt", headers={"User-Agent": AGENT})
            r.parse(urllib.request.urlopen(q, timeout=20).read().decode("utf-8", "replace").splitlines())
        except Exception as e:
            if getattr(e, "code", 0) in (401, 403): r.disallow_all = True
            else: r.allow_all = True
        robots[h] = r
    return robots[h].can_fetch(AGENT, u)
for k in json.loads((M / "onderdelen_lijst.json").read_text("utf-8")):
    u = k["url"]
    if u not in gezien:
        try:
            if not mag(u): raise ValueError("robots.txt")
            r = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": AGENT}), timeout=40)
            p = P(); p.feed(r.read(8_000_000).decode(r.headers.get_content_charset() or "utf-8", "replace"))
            t = re.sub(r"\*\*\s*\*\*", "", "".join(p.t)); t = "\n".join(x.strip() for x in t.split("\n") if x.strip(" *#-"))
            gezien[u] = {"eind": r.url, "tekst": t[:60000]}
        except Exception as e:
            gezien[u] = {"fout": str(e)[:200]}
        time.sleep(2)
    uit.append({**k, **gezien[u]})
(M / "onderdelen.json").write_text(json.dumps(uit, ensure_ascii=False), "utf-8")
print(len(uit), sum("fout" in x for x in uit))
