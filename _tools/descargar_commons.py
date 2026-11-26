"""Descarga imágenes de Wikimedia Commons (licencia libre) y guarda sus créditos."""
import json, re, sys, urllib.parse, urllib.request, pathlib
UA = {"User-Agent": "AADESU-web-builder/1.0 (sitio deportivo)"}
OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
ARCHIVOS = {
 "sucre-plaza-25-de-mayo": "Plaza 25 de Mayo Sucre.jpg",
 "sucre-ciudad-blanca": "20170805 Bolivia 1168 crop Sucre sRGB (24128543338).jpg",
 "sucre-casa-libertad": "20170805 Bolivia 1195 crop Sucre sRGB (26204170499).jpg",
 "sucre-catedral": "Catedral Metropolitana de Sucre.JPG",
 "sucre-panorama": "Panorama, Sucre, Bolivia.jpg",
 "jaguar-e-type-1963": "1963 Jaguar XKE (36361803993).jpg",
 "marco-bulacia-croacia-2021": "Croatia Rally 2021 - Marco Bulacia Wilkinson.jpg",
 "marco-bulacia-finlandia-2023": "Marco Bulacia Rally Finland 2023 Rannankylä.jpg",
 "dakar-monumento-uyuni": "Monumento al Dakar, Salar de Uyuni, Bolivia, 2016-02-04, DD 47.JPG",
 "dakar-2018-altiplano": "Global IPCS (Camiones) - Dakar 2018 - Bolivia Altiplano - Kamaz.jpg",
}
creditos = {}
for clave, nombre in ARCHIVOS.items():
    q = urllib.parse.quote("File:" + nombre)
    url = f"https://commons.wikimedia.org/w/api.php?action=query&titles={q}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1800&format=json"
    d = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA)))
    p = next(iter(d["query"]["pages"].values()))
    if "imageinfo" not in p: print("NO", nombre); continue
    i = p["imageinfo"][0]; m = i["extmetadata"]
    g = lambda k: re.sub(r"<[^>]+>", "", m.get(k, {}).get("value", "")).strip()
    data = urllib.request.urlopen(urllib.request.Request(i["thumburl"], headers=UA)).read()
    (OUT / f"{clave}.jpg").write_bytes(data)
    creditos[clave] = {"archivo": nombre, "autor": g("Artist"), "licencia": g("LicenseShortName"),
                       "fuente": i["descriptionurl"]}
    print("OK", clave, creditos[clave]["licencia"], len(data)//1024, "KB")
(OUT / "creditos.json").write_text(json.dumps(creditos, ensure_ascii=False, indent=1), encoding="utf-8")
