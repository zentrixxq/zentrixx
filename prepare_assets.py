from pathlib import Path
import math, urllib.request, re

ROOT=Path(__file__).resolve().parent
DIST=ROOT/'dist'; A=DIST/'assets';A.mkdir(exist_ok=True)
def write(name,text):(A/name).write_text(text,encoding='utf-8')

def torus(name,color,rot):
 def transform(v):
  x,y,z=v
  for axis,a in [('x',rot[0]),('y',rot[1]),('z',rot[2])]:
   c,s=math.cos(a),math.sin(a)
   if axis=='x':y,z=y*c-z*s,y*s+z*c
   elif axis=='y':x,z=x*c+z*s,-x*s+z*c
   else:x,y=x*c-y*s,x*s+y*c
  return x,y,z
 def point(u,v):return transform(((250+88*math.cos(v))*math.cos(u),(250+88*math.cos(v))*math.sin(u),88*math.sin(v)))
 quads=[];nu,nv=110,38
 for i in range(nu):
  for j in range(nv):
   u=i*math.tau/nu;v=j*math.tau/nv
   points=[point(u,v),point(u+math.tau/nu,v),point(u+math.tau/nu,v+math.tau/nv),point(u,v+math.tau/nv)]
   n=transform((math.cos(v)*math.cos(u),math.cos(v)*math.sin(u),math.sin(v)))
   light=max(0,n[0]*-.4+n[1]*-.65+n[2]*.65)
   reflection=max(0,n[0]*.4+n[1]*-.2+n[2]*.9)**14
   intensity=.22+.73*light
   rgb=[min(255,int(c*intensity+reflection*140)) for c in color]
   coords=' '.join(f'{500+x*1.24:.1f},{550+y*1.24:.1f}' for x,y,z in points)
   fill='#'+''.join(f'{c:02x}' for c in rgb)
   quads.append((sum(p[2] for p in points),f'<polygon points="{coords}" fill="{fill}" stroke="{fill}" stroke-width=".8"/>'))
 gold=name=='orbit.svg'
 lines=''.join(q[1] for q in sorted(quads))
 svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1100" viewBox="0 0 1000 1100"><defs><radialGradient id="bg"><stop stop-color="{'#37301a' if gold else '#17314e'}"/><stop offset="1" stop-color="#0d0d10"/></radialGradient><radialGradient id="sphere" cx=".3" cy=".2"><stop stop-color="#fff4c9"/><stop offset=".25" stop-color="{'#f5b800' if gold else '#88ccff'}"/><stop offset="1" stop-color="{'#3b2905' if gold else '#0a1749'}"/></radialGradient><filter id="blur"><feGaussianBlur stdDeviation="25"/></filter><pattern id="grid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80 0H0V80" fill="none" stroke="#ffffff" stroke-opacity=".025"/></pattern></defs><rect width="1000" height="1100" fill="url(#bg)"/><rect width="1000" height="1100" fill="url(#grid)"/><ellipse cx="500" cy="870" rx="320" ry="50" fill="#000" opacity=".5" filter="url(#blur)"/><g>{lines}</g><circle cx="790" cy="250" r="56" fill="url(#sphere)"/><circle cx="175" cy="755" r="27" fill="url(#sphere)"/><ellipse cx="500" cy="550" rx="435" ry="135" fill="none" stroke="{'#e6c770' if gold else '#92caff'}" stroke-opacity=".6" stroke-width="1.4" transform="rotate(-30 500 550)"/><path d="M50 935H950" stroke="#fff" stroke-opacity=".1"/></svg>'''
 write(name,svg)

torus('orbit.svg',(245,184,0),(.75,.52,-.52))
torus('forma.svg',(87,157,255),(1.05,-.4,.65))
write('type.svg','''<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="800" viewBox="0 0 1000 800"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#f5b800"/><stop offset="1" stop-color="#ffd95c"/></linearGradient></defs><rect width="1000" height="800" fill="url(#g)"/><g font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="235" letter-spacing="-16" fill="#111114"><text x="-10" y="245">TYPE.</text><text x="140" y="445">TYPE.</text><text x="-10" y="645">TYPE.</text></g><path d="M0 280L1000 0M0 800L1000 520" stroke="#111114" stroke-width="2"/><text x="65" y="745" fill="#111114" font-family="Arial" font-size="18" letter-spacing="6">EXPERIMENT 01 / ZENTRIXX</text></svg>''')
write('bold.svg','''<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="800" viewBox="0 0 1000 800"><rect width="1000" height="800" fill="#f6f5f1"/><path d="M620 -100L1050 800H850L420 -100Z" fill="#f5b800"/><g fill="#111114" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="226" letter-spacing="-14"><text x="50" y="270">BOLD</text><text x="50" y="465">TYPE</text><text x="50" y="660">KIT.</text></g><text x="58" y="740" fill="#111114" font-family="Arial" font-size="18" letter-spacing="5">ZENTRIXX / AFTER EFFECTS</text></svg>''')
write('transitions.svg','''<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="800" viewBox="0 0 1000 800"><rect width="1000" height="800" fill="#121214"/><g transform="rotate(-32 500 400)" stroke="#f5b800" fill="none"><rect x="-200" y="200" width="1400" height="80" stroke-width="2"/><rect x="-200" y="300" width="1400" height="100" fill="#f5b800"/><rect x="-200" y="420" width="1400" height="80" stroke-width="2"/><rect x="-200" y="520" width="1400" height="30" fill="#f5b800"/></g><g font-family="Arial Black,Arial" font-weight="900" fill="#f6f5f1" font-size="110" letter-spacing="-5"><text x="50" y="660">TRANSITIONS</text></g><text x="58" y="735" fill="#bdbdbd" font-family="Arial" font-size="20" letter-spacing="6">01 / ZENTRIXX</text></svg>''')
write('favicon.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0d0d0f"/><path d="M14 16H50V25L28 43H50V51H14V42L36 24H14Z" fill="#f5b800"/></svg>')

# Self-host the official Google Fonts resources for predictable rendering.
url='https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Montserrat:wght@600;700;800;900&display=swap'
try:
 req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'})
 css=urllib.request.urlopen(req,timeout=30).read().decode()
 for i,remote in enumerate(dict.fromkeys(re.findall(r'url\((https[^)]+)\)',css))):
  ext='.woff2' if '.woff2' in remote else '.ttf';name=f'font-{i}{ext}'
  (A/name).write_bytes(urllib.request.urlopen(remote,timeout=30).read());css=css.replace(remote,'/assets/'+name)
 write('fonts.css',css)
except Exception as exc:
 write('fonts.css',f'@import url("{url}");');print('Font download fallback',exc)

paths=['works','works/brand-identity-animation','works/typography','works/product-promo','products','products/after-effects-templates','products/bold-type-kit','products/transitions','services','about','contact','license','payment-and-delivery','privacy']
for path in paths:
 folder=DIST/path;folder.mkdir(parents=True,exist_ok=True)
 page=folder/'index.html'
 if not page.exists():
  page.write_bytes((DIST/'index.html').read_bytes())
print('Prepared assets and',len(paths)+1,'routes')
