"""Optimiza las fotos de AADESU, recorta retratos y genera el logo transparente."""
import sys, pathlib
from PIL import Image, ImageDraw, ImageOps
SRC = pathlib.Path(sys.argv[1]); DL = pathlib.Path(sys.argv[2]); OUT = pathlib.Path(sys.argv[3])
for d in ["fotos", "pilotos", "afiches", "logos"]: (OUT / d).mkdir(parents=True, exist_ok=True)

def abrir(n): return ImageOps.exif_transpose(Image.open(SRC / n)).convert("RGB")
def guardar(im, ruta, maxlado=1600, q=82):
    im = im.copy(); im.thumbnail((maxlado, maxlado), Image.LANCZOS)
    im.save(OUT / ruta, "JPEG", quality=q, optimize=True, progressive=True)
def rel(im, box):  # box en fracciones (x0,y0,x1,y1)
    w, h = im.size; return im.crop((int(box[0]*w), int(box[1]*h), int(box[2]*w), int(box[3]*h)))

F = {
 "gala":      "484048675_668324125723333_6567012201023965182_n.jpg",
 "epoca":     "504378860_733844722504606_3047242466918184400_n.jpg",
 "recrea":    "505880821_733844852504593_8307845161597925649_n.jpg",
 "uribe":     "518018287_755990136956731_5533564966698170108_n.jpg",
 "kenny":     "518358008_755965370292541_8331297645369864356_n.jpg",
 "fernanda":  "648248970_946581807897562_4328705462603961752_n.jpg",
 "escudo":    "697096578_998028566086219_5948839615995711495_n.jpg",
 "torrico":   "700430992_1000488225840253_5778049427640158008_n.jpg",
 "miranda":   "700453722_1000499009172508_1714184966556347792_n.jpg",
 "cervantes": "700482477_1000527552502987_1176849160015051144_n.jpg",
 "logo":      "736032703_1040390888516653_8291093220172445320_n.jpg",
 "carvallo":  "749301194_1052180550671020_7541980696556494139_n.jpg",
 "oc2026":    "754498222_1058712143351194_1591646953441321206_n.jpg",
 "sandoval":  "825292353_1115188447703563_5591843762939759229_n.jpg",
 "mosojban":  "905072901_1159436426612098_3709322738987391936_n.jpg",
 "mosoj9":    "915023177_1166241642598243_3633496543396432937_n.jpg",
 "bedoya":    "920274151_1167475929141481_3961073018006673620_n.jpg",
}
I = {k: abrir(v) for k, v in F.items()}

# --- afiches completos (galería / eventos) ---
for k, n in [("gala","gala-campeones-febad-2024"),("uribe","icla-2025-mauricio-uribe"),("kenny","icla-2025-kenny-prieto"),
             ("fernanda","fernanda-quispe-cumpleanos"),("torrico","pre-oc-2026-torrico-machuca"),("miranda","pre-oc-2026-miranda-mamani"),
             ("cervantes","pre-oc-2026-cervantes"),("carvallo","diego-carvallo-historico"),("oc2026","oscar-crespo-2026-afiche"),
             ("sandoval","campeones-r1b-sandoval-rendon"),("mosojban","mosoj-llajta-2026-banner"),("mosoj9","mosoj-llajta-2026-faltan-9"),
             ("bedoya","mosoj-llajta-2026-bedoya")]:
    guardar(I[k], f"afiches/{n}.jpg")

# --- fotos de ambiente / historia ---
guardar(I["epoca"], "fotos/circuito-oscar-crespo-epoca.jpg")
guardar(I["recrea"], "fotos/recreacion-artistica-sucre.jpg")
guardar(rel(I["gala"], (0, .12, 1, .86)), "fotos/gala-campeones-2024.jpg")
# autos en acción (recortes de afiches)
guardar(rel(I["uribe"], (.06,.47,.80,.765)), "fotos/accion-uribe-buggy.jpg")
guardar(rel(I["kenny"], (.10,.45,.84,.77)), "fotos/accion-prieto-buggy.jpg")
guardar(rel(I["torrico"], (.26,.43,.97,.72)), "fotos/accion-torrico-r1b.jpg")
guardar(rel(I["miranda"], (.15,.40,.98,.68)), "fotos/accion-miranda-r1b.jpg")
guardar(rel(I["cervantes"], (.26,.27,.98,.66)), "fotos/accion-cervantes-r1b.jpg")
guardar(rel(I["bedoya"], (.05,.64,.97,.94)), "fotos/accion-bedoya-666.jpg")
guardar(rel(I["mosoj9"], (.08,.48,.75,.83)), "fotos/accion-salto-mosoj.jpg")
guardar(rel(I["carvallo"], (.17,.62,.93,.89)), "fotos/accion-carvallo-884.jpg")
guardar(rel(I["sandoval"], (.24,.45,.93,.80)), "fotos/accion-sandoval-501.jpg")
guardar(rel(I["mosojban"], (.72,0,1,.62)), "fotos/accion-buggy-cervantes-829.jpg")

# --- retratos de pilotos (cuadrados) ---
def sq(im, cx, cy, lado):  # fracciones; lado relativo al ancho
    w, h = im.size; L = int(lado*w); x = int(cx*w - L/2); y = int(cy*h - L/2)
    return im.crop((x, y, x+L, y+L))
guardar(sq(I["carvallo"], .515, .30, .50), "pilotos/diego-carvallo.jpg", 800)
guardar(sq(I["fernanda"], .69, .27, .36), "pilotos/fernanda-quispe.jpg", 800)
guardar(sq(I["sandoval"], .355, .19, .34), "pilotos/joaquin-sandoval.jpg", 800)
guardar(sq(I["sandoval"], .655, .22, .32), "pilotos/gonzalo-rendon.jpg", 800)

# --- logo transparente (quita el blanco) ---
lg = I["logo"].convert("RGBA"); px = lg.load(); w, h = lg.size
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        m = min(r, g, b)
        if m > 235: px[x, y] = (r, g, b, 0)
        elif m > 200 and max(r,g,b) - m < 25: px[x, y] = (r, g, b, int(255*(235-m)/35))
lg = lg.crop(lg.getbbox()); lg.thumbnail((1200, 1200), Image.LANCZOS); lg.save(OUT/"logos/aadesu-logo.png", optimize=True)
# versión blanca del logo para fondos oscuros: rojo y azul → blanco, conserva tricolor y cuadros
lw = lg.copy(); p2 = lw.load()
for y in range(lw.size[1]):
    for x in range(lw.size[0]):
        r, g, b, a = p2[x, y]
        if a and ((r > 180 and g < 90 and b < 90) or (r < 60 and g < 60 and b > 40 and b < 110)):
            p2[x, y] = (255, 255, 255, a)
lw.save(OUT/"logos/aadesu-logo-blanco.png", optimize=True)

# --- escudo circular ---
es = I["escudo"]; w, h = es.size; cx, cy, R = int(.5*w), int(.535*h), int(.455*w)
c = es.crop((cx-R, cy-R, cx+R, cy+R)).convert("RGBA")
mask = Image.new("L", c.size, 0); ImageDraw.Draw(mask).ellipse((0, 0, c.size[0]-1, c.size[1]-1), fill=255)
c.putalpha(mask); c.thumbnail((900, 900), Image.LANCZOS); c.save(OUT/"logos/aadesu-escudo.png", optimize=True)

# --- fotos de Wikimedia Commons ---
for f in DL.glob("*.jpg"):
    guardar(Image.open(f).convert("RGB"), f"fotos/{f.stem}.jpg")
# retrato Bulacia (Commons, CC0)
mb = Image.open(DL/"marco-bulacia-croacia-2021.jpg").convert("RGB")
print("bulacia size", mb.size)
print("listo")
