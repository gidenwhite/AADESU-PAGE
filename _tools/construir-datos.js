/* Genera los datos iniciales del sitio a partir de la investigación (parcial/datos.js)
   más lo aportado por los afiches de AADESU.
   Salidas:
     assets/js/datos-semilla.js   → datos locales (el sitio funciona sin Supabase)
     supabase/03_datos_iniciales.sql → mismos datos para cargar en Supabase
   Uso:  node _tools/construir-datos.js                                           */
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..");
global.window = {};
require(path.join(RAIZ, "..", "parcial", "datos.js"));
const P = window.PARCIAL;

/* ---------------- PILOTOS ---------------- */
const pilotos = [], historial = [], pilotoFuentes = [];
const ROL = { "Leyenda": "Leyenda", "Piloto": "Piloto", "Navegante": "Navegante" };
for (const p of P.pilotos) {
  pilotos.push({ id: p.id, nombre: p.n, apodo: p.a || null, departamento: p.d, rol: ROL[p.r] || "Piloto",
    familia: p.f || null, categorias: p.cat, destacado: p.h, biografia: p.bio, foto_url: null, foto_accion_url: null,
    dorsal: null, auto: null, navegante: null, verificacion: p.v, estado: "publicado" });
  p.hist.forEach((h, i) => historial.push({ piloto_id: p.id, anio: h[0], evento: h[1], resultado: h[2], orden: i }));
  p.src.forEach(s => pilotoFuentes.push({ piloto_id: p.id, fuente_id: s }));
}
const byId = id => pilotos.find(p => p.id === id);
const addHist = (id, anio, evento, resultado) =>
  historial.push({ piloto_id: id, anio, evento, resultado, orden: historial.filter(h => h.piloto_id === id).length });
const nuevo = o => { pilotos.push(Object.assign({ apodo: null, familia: null, foto_url: null, foto_accion_url: null,
  dorsal: null, auto: null, navegante: null, verificacion: "p", estado: "publicado" }, o)); return o.id; };

/* Correcciones y fotos a partir de los afiches de AADESU */
Object.assign(byId("franz-torrico"), { nombre: "Franz Torrico Camacho", navegante: "Norberto Machuca", dorsal: "483",
  foto_accion_url: "assets/img/fotos/accion-torrico-r1b.jpg" });
addHist("franz-torrico", "2026", "Rally Pre Oscar Crespo (Sucre)", "Inscrito R1B #483 con Norberto Machuca");
Object.assign(byId("norberto-machuca"), { rol: "Navegante", categorias: ["R1B"], destacado: "Navegante de Franz Torrico Camacho en la R1B.",
  biografia: "Cochabambino. El afiche oficial del Rally Pre Oscar Crespo 2026 lo presenta como navegante de Franz Torrico Camacho en la R1B (auto #483). Correo del Sur lo destacó en 2024 en una clase de 62 inscritos corrida en tres mangas; la nota resumida no aclara si como piloto o navegante." });
addHist("norberto-machuca", "2026", "Rally Pre Oscar Crespo (Sucre)", "Navegante de F. Torrico, R1B #483");
pilotoFuentes.push({ piloto_id: "norberto-machuca", fuente_id: "afiche-preoc26" }, { piloto_id: "franz-torrico", fuente_id: "afiche-preoc26" });

Object.assign(byId("mauricio-uribe"), { navegante: "Richard Fuentes", dorsal: "837", auto: "Buggy",
  foto_accion_url: "assets/img/fotos/accion-uribe-buggy.jpg" });
addHist("mauricio-uribe", "2025", "Ruta-Circuito Icla 'A todo maní'", "Inscrito Buggies #837 con Richard Fuentes");
pilotoFuentes.push({ piloto_id: "mauricio-uribe", fuente_id: "afiche-icla25" });

Object.assign(byId("kenny-prieto"), { navegante: "Vladimir Lara", dorsal: "820", auto: "Buggy",
  foto_accion_url: "assets/img/fotos/accion-prieto-buggy.jpg",
  biografia: byId("kenny-prieto").biografia + " El afiche de la Ruta-Circuito Icla 2025 lo presenta como 'Kenny Douglas', con Vladimir Lara de navegante." });
addHist("kenny-prieto", "2025", "Ruta-Circuito Icla 'A todo maní'", "Inscrito Buggies #820 con Vladimir Lara");
pilotoFuentes.push({ piloto_id: "kenny-prieto", fuente_id: "afiche-icla25" });

Object.assign(byId("joaquin-sandoval"), { foto_url: "assets/img/pilotos/joaquin-sandoval.jpg", navegante: "Gonzalo Rendón", dorsal: "501",
  foto_accion_url: "assets/img/fotos/accion-sandoval-501.jpg", verificacion: "v",
  destacado: "Campeón nacional de circuitos en R1B con Gonzalo Rendón.",
  biografia: "Joven piloto chuquisaqueño. Ganó la R1B del Circuito Oscar Crespo 2026, la categoría más numerosa (46 binomios), por delante de Kevin Canedo y Carlos Calderón. Con Gonzalo Rendón de navegante, AADESU lo presenta como campeón nacional de circuitos en la R1B. Corre con el auto #501." });
addHist("joaquin-sandoval", "2026", "Campeonato Nacional de Circuitos", "Campeón R1B (con Gonzalo Rendón)");
pilotoFuentes.push({ piloto_id: "joaquin-sandoval", fuente_id: "afiche-campeones-r1b" });

Object.assign(byId("diego-carvallo"), { foto_url: "assets/img/pilotos/diego-carvallo.jpg", dorsal: "884",
  foto_accion_url: "assets/img/fotos/accion-carvallo-884.jpg", apodo: null,
  destacado: "Piloto histórico de AADESU: cuatro títulos seguidos en el circuito.",
  biografia: "AADESU lo reconoce como 'piloto histórico' de la asociación. La prensa le atribuye cuatro títulos consecutivos en el Circuito Oscar Crespo, el primero a los 17 años, al volante del auto #884 con los colores de Chuquisaca. Los años exactos están por confirmar con la asociación." });
pilotoFuentes.push({ piloto_id: "diego-carvallo", fuente_id: "afiche-carvallo" });

Object.assign(byId("marco-bulacia"), { foto_accion_url: "assets/img/fotos/marco-bulacia-finlandia-2023.jpg" });
Object.assign(byId("oscar-crespo"), { foto_accion_url: "assets/img/fotos/circuito-oscar-crespo-epoca.jpg", auto: "Jaguar E-Type (1968)" });

nuevo({ id: "gonzalo-rendon", nombre: "Gonzalo Rendón", departamento: "Chuquisaca", rol: "Navegante", categorias: ["R1B"],
  foto_url: "assets/img/pilotos/gonzalo-rendon.jpg", verificacion: "v",
  destacado: "Navegante campeón nacional de circuitos en R1B.",
  biografia: "Navegante de Joaquín Sandoval. AADESU presenta al binomio como campeón nacional de circuitos en la categoría R1B, con el auto #501." });
addHist("gonzalo-rendon", "2026", "Campeonato Nacional de Circuitos", "Campeón R1B (con Joaquín Sandoval)");
pilotoFuentes.push({ piloto_id: "gonzalo-rendon", fuente_id: "afiche-campeones-r1b" });

nuevo({ id: "fernanda-quispe", nombre: "Fernanda Quispe", departamento: "Chuquisaca", rol: "Navegante", categorias: ["Navegante"],
  foto_url: "assets/img/pilotos/fernanda-quispe.jpg", verificacion: "v",
  destacado: "Gran campeona navegante y socia de AADESU.",
  biografia: "La directiva de AADESU la reconoce públicamente como 'nuestra gran campeona navegante' y socia de la institución. Es una de las mujeres que compiten en el automovilismo chuquisaqueño. Sus títulos y binomios están por completar desde el panel." });
pilotoFuentes.push({ piloto_id: "fernanda-quispe", fuente_id: "afiche-fernanda" });

const binomio = (id, nombre, rol, cat, dep, extra, hist, fuente) => {
  nuevo(Object.assign({ id, nombre, departamento: dep, rol, categorias: cat }, extra));
  hist.forEach(h => addHist(id, ...h)); pilotoFuentes.push({ piloto_id: id, fuente_id: fuente });
};
binomio("richard-fuentes", "Richard Fuentes", "Navegante", ["Buggies"], "Chuquisaca",
  { destacado: "Navegante de Mauricio Uribe en Buggies.", biografia: "Navegante de Mauricio Uribe, el tricampeón de Buggies, en la Ruta-Circuito Icla 2025 (buggy #837)." },
  [["2025", "Ruta-Circuito Icla 'A todo maní'", "Navegante de M. Uribe, Buggies #837"]], "afiche-icla25");
binomio("vladimir-lara", "Vladimir Lara", "Navegante", ["Buggies"], "Chuquisaca",
  { destacado: "Navegante de Kenny Prieto en Buggies.", biografia: "Navegante de Kenny Prieto en la Ruta-Circuito Icla 2025 (buggy #820)." },
  [["2025", "Ruta-Circuito Icla 'A todo maní'", "Navegante de K. Prieto, Buggies #820"]], "afiche-icla25");
binomio("juan-benito-miranda", "Juan Benito Miranda", "Piloto", ["R1B"], "Chuquisaca",
  { dorsal: "619", navegante: "Beymar Mamani", foto_accion_url: "assets/img/fotos/accion-miranda-r1b.jpg",
    destacado: "R1B #619 en el Rally Pre Oscar Crespo 2026.", biografia: "Piloto de la R1B. Corrió el Rally Pre Oscar Crespo 2026 (16 y 17 de mayo, Sucre) con el auto rojo #619 y Beymar Mamani de navegante." },
  [["2026", "Rally Pre Oscar Crespo (Sucre)", "Inscrito R1B #619 con Beymar Mamani"]], "afiche-preoc26");
binomio("beymar-mamani", "Beymar Mamani", "Navegante", ["R1B"], "Chuquisaca",
  { destacado: "Navegante de Juan Benito Miranda.", biografia: "Navegante de Juan Benito Miranda en la R1B del Rally Pre Oscar Crespo 2026 (auto #619)." },
  [["2026", "Rally Pre Oscar Crespo (Sucre)", "Navegante de J. B. Miranda, R1B #619"]], "afiche-preoc26");
binomio("jorge-mauricio-cervantes", "Jorge Mauricio Cervantes", "Piloto", ["R1B"], "Chuquisaca",
  { familia: "Cervantes", navegante: "Walter Cervantes", foto_accion_url: "assets/img/fotos/accion-cervantes-r1b.jpg",
    destacado: "Binomio familiar Cervantes en la R1B.", biografia: "Piloto de la R1B que forma binomio familiar con Walter Cervantes. Corrió el Rally Pre Oscar Crespo 2026 con un auto negro y amarillo." },
  [["2026", "Rally Pre Oscar Crespo (Sucre)", "Inscrito R1B con Walter Cervantes"]], "afiche-preoc26");
binomio("walter-cervantes", "Walter Cervantes", "Navegante", ["R1B"], "Chuquisaca",
  { familia: "Cervantes", destacado: "Navegante de Jorge Mauricio Cervantes.", biografia: "Navegante del binomio familiar Cervantes en la R1B del Rally Pre Oscar Crespo 2026." },
  [["2026", "Rally Pre Oscar Crespo (Sucre)", "Navegante de J. M. Cervantes, R1B"]], "afiche-preoc26");
binomio("ronald-bedoya", "Ronald Bedoya", "Piloto", ["Circuito"], "Chuquisaca",
  { dorsal: "666", foto_accion_url: "assets/img/fotos/accion-bedoya-666.jpg",
    destacado: "El #666 negro de la Mosoj Llajta 2026.", biografia: "Piloto del auto negro #666 con el que AADESU promociona la 7ª Competencia Departamental Mosoj Llajta (Santa Bárbara, 28 y 29 de noviembre de 2026). Su categoría está por confirmar." },
  [["2026", "Circuito Mosoj Llajta (Santa Bárbara)", "Imagen oficial de la competencia, auto #666"]], "afiche-mosoj26");

/* ---------------- FUENTES ---------------- */
const fuentes = Object.entries(P.fuentes).map(([id, [titulo, url]]) => ({ id, titulo, url: url || null }));
fuentes.push(
  { id: "afiche-preoc26", titulo: "Afiche oficial AADESU · Rally Pre Oscar Crespo 2026", url: null },
  { id: "afiche-icla25", titulo: "Afiche oficial AADESU · Ruta-Circuito Icla 2025", url: null },
  { id: "afiche-campeones-r1b", titulo: "Afiche AADESU · Campeones nacionales de circuitos R1B", url: null },
  { id: "afiche-carvallo", titulo: "Afiche AADESU · Diego Carvallo, piloto histórico", url: null },
  { id: "afiche-fernanda", titulo: "Publicación AADESU · Fernanda Quispe", url: null },
  { id: "afiche-mosoj26", titulo: "Afiche oficial AADESU · Circuito Mosoj Llajta 2026", url: null },
  { id: "lt26pre", titulo: "Los Tiempos · 100 coches en el Pre Oscar Crespo 2026", url: "https://www.lostiempos.com/deportes/motores/20260518/rugir-motores-100-coches-animaran-este-domingo-pre-oscar-crespo-2026" });

/* ---------------- EVENTOS + RESULTADOS ---------------- */
const FECHAS = { oc2026: "2026-08-01", rsc2025: "2025-09-25", oc2025: "2025-06-07", oc2024: "2024-06-08", oc2023: "2023-06-03", oc2022: "2022-05-21", oc2021: "2021-11-07" };
const AFICHE = { oc2026: "assets/img/afiches/oscar-crespo-2026-afiche.jpg" };
const eventos = P.eventos.map(e => ({ id: e.id, nombre: e.nombre, edicion: e.ed, fecha_inicio: FECHAS[e.id], fecha_texto: e.fecha,
  lugar: e.lugar, tipo: e.tipo, organizador: e.id.startsWith("oc") || e.id === "rsc2025" ? "AADESU · FEBAD" : "FEBAD",
  nota: e.nota, afiche_url: AFICHE[e.id] || null, situacion: "finalizado", estado: "publicado" }));
eventos.push(
  { id: "mosoj2026", nombre: "Circuito Mosoj Llajta 2026", edicion: "7ª Competencia Departamental", fecha_inicio: "2026-11-28", fecha_texto: "28-29 nov 2026",
    lugar: "Santa Bárbara · Yotala, Chuquisaca", tipo: "Circuito", organizador: "AADESU",
    nota: "Versión 'Gobernador Luis Ayllón Salgueiro' - FANCESA. Con el apoyo de la Gobernación de Chuquisaca y el Gobierno Autónomo Municipal de Yotala.",
    afiche_url: "assets/img/afiches/mosoj-llajta-2026-banner.jpg", situacion: "proximo", estado: "publicado" },
  { id: "preoc2026", nombre: "Rally Pre Oscar Crespo 2026", edicion: "2ª Competencia Departamental", fecha_inicio: "2026-05-16", fecha_texto: "16-17 may 2026",
    lugar: "Sucre", tipo: "Rally", organizador: "AADESU",
    nota: "Antesala del Oscar Crespo. Unos 100 binomios, 75 de ellos de Sucre. Puntuó para el calendario municipal y departamental.",
    afiche_url: "assets/img/afiches/pre-oc-2026-torrico-machuca.jpg", situacion: "finalizado", estado: "publicado" },
  { id: "icla2025", nombre: "Ruta-Circuito Icla 2025", edicion: "'A todo maní'", fecha_inicio: "2025-07-01", fecha_texto: "2025",
    lugar: "Icla, Chuquisaca", tipo: "Ruta-Circuito", organizador: "AADESU",
    nota: "Competencia departamental organizada con el Gobierno Autónomo Municipal de Icla. Lema: 'Somos AADESU, somos Bicentenario'. Fecha exacta por confirmar.",
    afiche_url: "assets/img/afiches/icla-2025-mauricio-uribe.jpg", situacion: "finalizado", estado: "publicado" });
// calendario nacional/internacional 2026 (no AADESU)
[["andaluz2026","Rally Andaluz 2026","1ª fecha nacional","2026-03-07","mar 2026","Tarija","Rally","FEBAD","Sebastián Franco ganó de punta a punta."],
 ["erechim2026","Rally Erechim 2026","Codasur · 1ª fecha","2026-03-22","mar 2026","Erechim, Brasil","Rally","FIA Codasur","Primer triunfo boliviano en Erechim (Sebastián Franco)."],
 ["paraguay2026","Rally de Paraguay 2026","WRC","2026-08-28","ago 2026","Paraguay","Rally","FIA WRC","Marco Bulacia, 3º en WRC2 y 9º en la general."],
 ["tarija2026","Rally Tarija 2026","Final nacional + Pre Codasur Test","2026-10-15","15-18 oct 2026","Tarija","Rally","FEBAD","45 binomios. Sebastián Franco se coronó campeón nacional de RC2. Tarija recibió la fecha cedida por AADESU."],
 ["atlantico2026","Rally del Atlántico 2026","Codasur · final","2026-11-26","26-29 nov 2026","Uruguay","Rally","FIA Codasur","Cierre del Sudamericano de Rally."]]
 .forEach(([id, nombre, edicion, fecha_inicio, fecha_texto, lugar, tipo, organizador, nota]) =>
   eventos.push({ id, nombre, edicion, fecha_inicio, fecha_texto, lugar, tipo, organizador, nota, afiche_url: null,
     situacion: fecha_inicio >= "2026-11-26" ? "en_curso" : "finalizado", estado: "publicado" }));

const resultados = [];
for (const e of P.eventos) for (const [cat, filas] of Object.entries(e.cats)) filas.forEach((r, i) => {
  if (!r) return;
  resultados.push({ evento_id: e.id, categoria: cat, posicion: i + 1, piloto_id: r[0], navegante: r[2] || null,
    tiempo: r[1] && r[1][0] !== "+" ? r[1] : null, nota: r[1] && r[1][0] === "+" ? "+" + r[1].slice(1) + '" al ganador' : null });
});

const inscripciones = [
  ["preoc2026", "franz-torrico", "Norberto Machuca", "483", "R1B"],
  ["preoc2026", "juan-benito-miranda", "Beymar Mamani", "619", "R1B"],
  ["preoc2026", "jorge-mauricio-cervantes", "Walter Cervantes", null, "R1B"],
  ["icla2025", "mauricio-uribe", "Richard Fuentes", "837", "Buggies"],
  ["icla2025", "kenny-prieto", "Vladimir Lara", "820", "Buggies"],
  ["mosoj2026", "ronald-bedoya", null, "666", "Por confirmar"],
].map(([evento_id, piloto_id, navegante, dorsal, categoria]) => ({ evento_id, piloto_id, navegante, dorsal, categoria }));

/* ---------------- CAMPEONES ---------------- */
const campeones = P.campeones.map(([anio, modalidad, clase, piloto_id]) => ({ anio: +anio, modalidad, clase, piloto_id }));
campeones.push({ anio: 2026, modalidad: "Circuito", clase: "R1B", piloto_id: "joaquin-sandoval" });

/* ---------------- HISTORIA ---------------- */
const IMG = "assets/img/";
const hitos = [
 [1959, "Debut del Caballero de las Rutas", "Oscar Crespo Maurice debuta en la carrera Doble Padilla, organizada por el Automóvil Club Boliviano, con el mecánico Julián Caballero como copiloto.", null],
 [1968, "Gran Premio Nacional en Jaguar E-Type", "Crespo gana el 8º Gran Premio Nacional 'Presidente Barrientos' (La Paz - Potosí - Camiri - La Paz) al volante de un Jaguar E-Type.", IMG + "fotos/jaguar-e-type-1963.jpg"],
 [1971, "Nace la leyenda del circuito", "En los primeros años del circuito urbano de Sucre, Crespo gana en 1971, 1972 y 1973. Volverá a ganar en 1985. Suma además cuatro campeonatos nacionales.", IMG + "fotos/circuito-oscar-crespo-epoca.jpg"],
 [2009, "El Codasur llega a Sucre", "Sucre recibe por única vez una fecha del Rally Codasur, el campeonato sudamericano.", null],
 [2015, "Campeonato Departamental", "AADESU corre el circuito 'Guillermo Malpartida' en la zona de Tackos y proclama a sus campeones locales.", null],
 [2016, "48ª versión y Villa Alcalá", "El Circuito Oscar Crespo corre su 48ª versión con récord de inscritos. Villa Alcalá entra al calendario departamental.", null],
 [2018, "Edición 50 y despedida", "Oscar Crespo fallece el 27 de abril a los 91 años. La 50ª edición (1-3 de junio) le rinde homenaje y el Senado emite la Declaración Camaral 145/2018.", IMG + "fotos/sucre-plaza-25-de-mayo.jpg"],
 [2019, "Sucre defiende el circuito", "Mientras otras asociaciones apoyan el formato rally, AADESU defiende el circuito tradicional. FEBAD levanta la sanción y los buggies se suman como invitados.", null],
 [2021, "Bodas de Oro", "Tras año y medio sin carreras por la pandemia, el circuito celebra sus Bodas de Oro. Rolando Castrillo gana y se nombra la plaza 'Oscar Crespo Maurice' en La Prosperina.", null],
 [2022, "Carácter internacional", "Cinco binomios peruanos compiten en Sucre. Roberto Saba marca el récord de vuelta: 22'24\"40.", null],
 [2023, "Expo Feria del Automovilismo", "AADESU organiza una inédita expo feria en la ex Estación Aniceto Arce. Dany Pérez es el primer peruano en ganar una categoría.", null],
 [2024, "400 años de la USFX y Gala FEBAD", "El circuito homenajea a la Universidad San Francisco Xavier: 213 pilotos de 8 departamentos. Rally Pre Codasur en septiembre. Gala de Campeones FEBAD, versión 'Ali Eid Abo El Nour'.", IMG + "fotos/gala-campeones-2024.jpg"],
 [2025, "Récord y Bicentenario", "Sebastián Careaga gana y baja el récord de vuelta a 22'14\"48. Ruta-Circuito Icla 'A todo maní'. Jhonny Tarqui gana el Rally Sucre Capital.", IMG + "fotos/accion-uribe-buggy.jpg"],
 [2026, "Edición 56 y nueva generación", "Pre Oscar Crespo con unos 100 binomios (mayo). En la 56ª edición, Stefano Careaga gana con 15 años. AADESU cede el Rally Capital a Tarija y cierra el año con la Mosoj Llajta en Santa Bárbara.", IMG + "afiches/oscar-crespo-2026-afiche.jpg"],
].map(([anio, titulo, texto, imagen_url], orden) => ({ anio, titulo, texto, imagen_url, orden, estado: "publicado" }));

const presidentes = [["Ernesto Solíz", "2015 y 2022"], ["Oscar Salazar", "2019 (electo en febrero)"], ["Freddy Mora", "2022 y 2024"],
  ["Omar Aguilar", "Diciembre de 2023"], ["Marco Saavedra", "2026"]].map(([nombre, referencia], orden) => ({ nombre, referencia, orden }));

/* ---------------- NOTICIAS ---------------- */
const noticias = [
 { id: "mosoj-llajta-2026", titulo: "La Mosoj Llajta llega a Santa Bárbara", fecha: "2026-11-19",
   resumen: "La 7ª Competencia Departamental de circuito se corre el 28 y 29 de noviembre en Santa Bárbara, Yotala.",
   cuerpo: "AADESU cierra su temporada departamental con el Circuito Mosoj Llajta, versión 'Gobernador Luis Ayllón Salgueiro' - FANCESA. La competencia se disputa el 28 y 29 de noviembre de 2026 en Santa Bárbara, municipio de Yotala, con el apoyo de la Gobernación de Chuquisaca y el Gobierno Autónomo Municipal de Yotala.",
   imagen_url: IMG + "afiches/mosoj-llajta-2026-banner.jpg", fuente_url: null },
 { id: "stefano-careaga-record", titulo: "Stefano Careaga, 15 años, el ganador más joven del Oscar Crespo", fecha: "2026-08-02",
   resumen: "El sucrense ganó la RC2 de la 56ª edición con 45'13\"86.",
   cuerpo: "Stefano Careaga ganó la RC2 del Circuito Oscar Crespo 2026 con un tiempo de 45'13\"86 y se convirtió en el ganador de categoría más joven en la historia de la competencia. El podio lo completaron Mathew Careaga y el potosino Jhonny Tarqui.",
   imagen_url: IMG + "afiches/oscar-crespo-2026-afiche.jpg", fuente_url: P.fuentes.cds26rec[1] },
 { id: "campeones-r1b", titulo: "Sandoval y Rendón, campeones nacionales de circuitos en R1B", fecha: "2026-11-10",
   resumen: "El binomio del auto #501 lleva el título nacional a Chuquisaca.",
   cuerpo: "Joaquín Sandoval y su navegante Gonzalo Rendón son campeones nacionales de circuitos en la categoría R1B. Sandoval ya había ganado la R1B del Oscar Crespo 2026, la categoría más numerosa de la edición con 46 binomios. Fecha de publicación aproximada: confirmar en el panel.",
   imagen_url: IMG + "afiches/campeones-r1b-sandoval-rendon.jpg", fuente_url: null },
 { id: "franco-campeon", titulo: "Sebastián Franco, campeón nacional de rally 2026", fecha: "2026-10-19",
   resumen: "El cruceño ganó el Rally Tarija y se quedó con el título de la RC2.",
   cuerpo: "Sebastián Franco ganó de punta a punta el Rally Tarija y se proclamó campeón nacional de RC2. Otros campeones: Alan Torrez (RC2N, 17 años, Chuquisaca), Raúl Chura (Proto), Franz Torrico (R2B, tetracampeón), Ramón Tarqui (RC4) y Joaquín Aramayo (R1B).",
   imagen_url: null, fuente_url: P.fuentes.diezcamp26[1] },
 { id: "rally-capital-tarija", titulo: "AADESU cede la sede del Rally Capital a Tarija", fecha: "2026-09-29",
   resumen: "La fecha de cierre del nacional de rally se trasladó a Tarija, que busca el Codasur 2027.",
   cuerpo: "El Rally Capital, asignado inicialmente a Sucre para 2026, se corrió en Tarija. La sede tarijeña lo aprovechó como Pre Codasur Test con miras a recibir el sudamericano en 2027.",
   imagen_url: null, fuente_url: "https://elpotosi.net/deporte/20260929_el-rally-se-correra-en-tarija.html" },
 { id: "pre-oscar-crespo-2026", titulo: "Cien binomios en el Rally Pre Oscar Crespo", fecha: "2026-05-18",
   resumen: "La segunda competencia departamental reunió a unos 100 autos, 75 de ellos de Sucre.",
   cuerpo: "El Rally Pre Oscar Crespo, del 16 al 17 de mayo, fue la segunda competencia departamental y la tercera fecha del calendario municipal. Reunió a unos 100 binomios, 75 de ellos sucrenses, en la antesala del circuito más tradicional del país.",
   imagen_url: IMG + "afiches/pre-oc-2026-miranda-mamani.jpg", fuente_url: "https://www.lostiempos.com/deportes/motores/20260518/rugir-motores-100-coches-animaran-este-domingo-pre-oscar-crespo-2026" },
 { id: "gala-febad-2024", titulo: "Gala de Campeones FEBAD 2024", fecha: "2024-12-15",
   resumen: "Pilotos y navegantes de todo el país recibieron sus volantes de campeones.",
   cuerpo: "La Federación Boliviana de Automovilismo Deportivo premió a sus campeones nacionales 2024 en una gala que llevó el nombre de 'Ali Eid Abo El Nour'. AADESU estuvo presente con sus pilotos y navegantes. Fecha exacta por confirmar.",
   imagen_url: IMG + "afiches/gala-campeones-febad-2024.jpg", fuente_url: null },
].map(n => Object.assign(n, { estado: "publicado" }));

/* ---------------- GALERÍA ---------------- */
const cred = JSON.parse(fs.readFileSync(path.join(RAIZ, "assets/img/fotos/creditos-commons.json"), "utf8"));
const credito = k => cred[k] ? `${cred[k].autor} · ${cred[k].licencia} · Wikimedia Commons` : null;
const galeria = [
 ["afiches/mosoj-llajta-2026-banner.jpg", "Circuito Mosoj Llajta 2026", "mosoj2026", null, "AADESU"],
 ["afiches/mosoj-llajta-2026-bedoya.jpg", "Faltan 8 días · Ronald Bedoya #666", "mosoj2026", "ronald-bedoya", "AADESU"],
 ["afiches/mosoj-llajta-2026-faltan-9.jpg", "Faltan 9 días · Mosoj Llajta", "mosoj2026", null, "AADESU"],
 ["fotos/accion-buggy-cervantes-829.jpg", "Buggy #829 · Yotala", "mosoj2026", null, "AADESU"],
 ["afiches/oscar-crespo-2026-afiche.jpg", "Circuito Oscar Crespo · versión 56", "oc2026", null, "AADESU"],
 ["afiches/pre-oc-2026-torrico-machuca.jpg", "Pre Oscar Crespo · Torrico / Machuca #483", "preoc2026", "franz-torrico", "AADESU"],
 ["afiches/pre-oc-2026-miranda-mamani.jpg", "Pre Oscar Crespo · Miranda / Mamani #619", "preoc2026", "juan-benito-miranda", "AADESU"],
 ["afiches/pre-oc-2026-cervantes.jpg", "Pre Oscar Crespo · Cervantes / Cervantes", "preoc2026", "jorge-mauricio-cervantes", "AADESU"],
 ["afiches/icla-2025-mauricio-uribe.jpg", "Icla 2025 · Uribe / Fuentes #837", "icla2025", "mauricio-uribe", "A Todo Gas Photography · AADESU"],
 ["afiches/icla-2025-kenny-prieto.jpg", "Icla 2025 · Prieto / Lara #820", "icla2025", "kenny-prieto", "A Todo Gas Photography · AADESU"],
 ["afiches/campeones-r1b-sandoval-rendon.jpg", "Campeones R1B · Sandoval / Rendón", null, "joaquin-sandoval", "AADESU"],
 ["afiches/diego-carvallo-historico.jpg", "Diego Carvallo · piloto histórico", null, "diego-carvallo", "AADESU"],
 ["afiches/fernanda-quispe-cumpleanos.jpg", "Fernanda Quispe · campeona navegante", null, "fernanda-quispe", "AADESU"],
 ["afiches/gala-campeones-febad-2024.jpg", "Gala de Campeones FEBAD 2024", null, null, "AADESU Informa"],
 ["fotos/circuito-oscar-crespo-epoca.jpg", "Circuito Oscar Crespo · foto de época", null, "oscar-crespo", "Archivo (restauración: Mikitun)"],
 ["fotos/recreacion-artistica-sucre.jpg", "Recreación artística · Sucre en los años 60", null, null, "Ilustración de Mikitun (no es fotografía de archivo)"],
 ["fotos/sucre-plaza-25-de-mayo.jpg", "Plaza 25 de Mayo, corazón del circuito", null, null, credito("sucre-plaza-25-de-mayo")],
 ["fotos/sucre-ciudad-blanca.jpg", "Sucre, la Ciudad Blanca", null, null, credito("sucre-ciudad-blanca")],
 ["fotos/sucre-casa-libertad.jpg", "Casa de la Libertad", null, null, credito("sucre-casa-libertad")],
 ["fotos/sucre-catedral.jpg", "Catedral Metropolitana de Sucre", null, null, credito("sucre-catedral")],
 ["fotos/sucre-panorama.jpg", "Panorama de Sucre", null, null, credito("sucre-panorama")],
 ["fotos/jaguar-e-type-1963.jpg", "Jaguar E-Type, el modelo con que Crespo ganó en 1968 (auto ilustrativo)", null, "oscar-crespo", credito("jaguar-e-type-1963")],
 ["fotos/marco-bulacia-croacia-2021.jpg", "Marco Bulacia · Rally de Croacia 2021", null, "marco-bulacia", credito("marco-bulacia-croacia-2021")],
 ["fotos/marco-bulacia-finlandia-2023.jpg", "Marco Bulacia · Rally de Finlandia 2023", null, "marco-bulacia", credito("marco-bulacia-finlandia-2023")],
 ["fotos/dakar-monumento-uyuni.jpg", "Monumento al Dakar, Salar de Uyuni", null, null, credito("dakar-monumento-uyuni")],
 ["fotos/dakar-2018-altiplano.jpg", "Dakar 2018 en el altiplano boliviano", null, null, credito("dakar-2018-altiplano")],
].map(([u, titulo, evento_id, piloto_id, credito], orden) => ({ url: IMG + u, titulo, evento_id, piloto_id, credito, orden, estado: "publicado" }));

/* ---------------- AUSPICIADORES ---------------- */
const auspiciadores = [
 ["Gobierno Autónomo Departamental de Chuquisaca", "institucional"], ["Gobierno Autónomo Municipal de Sucre", "institucional"],
 ["Gobierno Autónomo Municipal de Yotala", "institucional"], ["Gobierno Autónomo Municipal de Icla", "institucional"],
 ["FEBAD", "institucional"], ["FIA Codasur", "institucional"],
 ["FANCESA", "principal"], ["Repsol", "principal"], ["Cerveza Burguesa", "principal"],
 ["Salvietti", "oficial"], ["COTES tv", "oficial"], ["Singani San Pedro", "oficial"], ["S&J Lubricentro", "oficial"],
 ["Latco", "oficial"], ["ANH", "oficial"], ["ABC", "oficial"], ["Banco Fie", "oficial"], ["Entel", "oficial"], ["Hyundai", "oficial"],
].map(([nombre, nivel], orden) => ({ nombre, nivel, logo_url: null, url: null, orden }));

/* ---------------- CONFIGURACIÓN ---------------- */
const configuracion = [
 { clave: "proxima_carrera", valor: { evento_id: "mosoj2026", largada: "2026-11-28T08:00:00-04:00" } },
 { clave: "lema", valor: { texto: "Somos historia, somos orgullo, somos departamental" } },
 { clave: "redes", valor: { facebook: "https://www.facebook.com/aadesubolivia/", instagram: "", tiktok: "", youtube: "" } },
 { clave: "contacto", valor: { direccion: "Oficinas en el estadio Patria, Sucre", telefono: "75772866", correo: "aadesuchuquisaca@gmail.com" } },
 { clave: "cifras", valor: { asociados: 200, ediciones_oc: 56, binomios_pre_oc: 100, pilotos_oc_2024: 213 } },
];

const D = { pilotos, historial_piloto: historial, fuentes, piloto_fuentes: pilotoFuentes, eventos, resultados, inscripciones,
  campeones, hitos, presidentes, noticias, galeria, auspiciadores, configuracion };

/* ---------------- SALIDA JS ---------------- */
fs.writeFileSync(path.join(RAIZ, "assets/js/datos-semilla.js"),
  "/* Generado por _tools/construir-datos.js — no editar a mano. Datos al 26/11/2026. */\n" +
  "window.AADESU_SEMILLA = " + JSON.stringify(D, null, 0).replace(/\},\{/g, "},\n{") + ";\n");

/* ---------------- SALIDA SQL ---------------- */
const q = v => v === null || v === undefined ? "null"
  : Array.isArray(v) ? "array[" + v.map(q).join(",") + "]::text[]"
  : typeof v === "object" ? "'" + JSON.stringify(v).replace(/'/g, "''") + "'::jsonb"
  : typeof v === "number" ? String(v) : "'" + String(v).replace(/'/g, "''") + "'";
let sql = "-- 03 · Datos iniciales de AADESU (generado por _tools/construir-datos.js)\n-- Ejecutar DESPUÉS de 01_esquema.sql y 02_seguridad.sql\nbegin;\n";
const orden = ["fuentes", "pilotos", "historial_piloto", "piloto_fuentes", "eventos", "resultados", "inscripciones", "campeones", "hitos", "presidentes", "noticias", "galeria", "auspiciadores", "configuracion"];
for (const t of orden) {
  const filas = D[t]; if (!filas.length) continue;
  const cols = Object.keys(filas[0]);
  sql += `\n-- ${t} (${filas.length})\ninsert into public.${t} (${cols.join(", ")}) values\n` +
    filas.map(f => "(" + cols.map(c => q(f[c])).join(", ") + ")").join(",\n") + "\non conflict do nothing;\n";
}
sql += "\ncommit;\n";
fs.mkdirSync(path.join(RAIZ, "supabase"), { recursive: true });
fs.writeFileSync(path.join(RAIZ, "supabase/03_datos_iniciales.sql"), sql);
console.log(Object.entries(D).map(([k, v]) => `${k}: ${v.length}`).join(" · "));
