/* =====================================================================
   AADESU · Panel de administración
   Roles:  admin (central) · editor · cronometrista
   Rutas:  #inicio · #t/<tabla> · #t/<tabla>/nuevo · #t/<tabla>/<id>
           #tiempos · #inscripciones · #aprobaciones · #propuestas
           #usuarios · #configuracion · #cambios
   ===================================================================== */
(function () {
  const db = AADESU.db;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const src = u => !u ? "" : /^(https?:|data:|blob:)/.test(u) ? u : "../" + u;
  const slug = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const RE_TIEMPO = /^\d{1,2}(:\d{2}){1,2}(\.\d{1,2})?$/;
  let U = null;

  /* ---------- catálogos ---------- */
  const DEPS = ["Chuquisaca", "Potosí", "Santa Cruz", "La Paz", "Cochabamba", "Oruro", "Tarija", "Beni", "Pando", "Sin dato", "Perú (invitado)"];
  const CATS = ["RC2", "RC2N", "R2B", "R1B", "RC4", "RC5", "Proto", "Open", "Buggies", "Senior", "Senior R2B", "Promocional", "Invitada", "R5", "Antaño", "Navegante", "Circuito", "Codasur", "WRC2", "ERC"];
  const CON_ESTADO = ["pilotos", "eventos", "noticias", "galeria", "hitos"];

  /* ---------- esquemas de las tablas editables ---------- */
  const ESQ = {
    pilotos: { titulo: "Pilotos y navegantes", uno: "ficha", clave: "id", slugDe: "nombre", roles: ["admin", "editor"], orden: "nombre",
      lista: [["foto_url", "Foto", "foto"], ["nombre", "Nombre"], ["departamento", "Depto."], ["rol", "Rol"], ["dorsal", "Dorsal"], ["estado", "Estado", "estado"]],
      filtros: [["sin-foto", "Sin foto", r => !r.foto_url], ["por-confirmar", "Por confirmar", r => r.verificacion === "p"]],
      campos: [{ k: "nombre", l: "Nombre completo", req: 1 }, { k: "id", l: "Identificador web", t: "slug", ayuda: "Se genera solo a partir del nombre. Ejemplo: stefano-careaga." },
        { k: "apodo", l: "Apodo" }, { k: "departamento", l: "Departamento", t: "select", ops: DEPS }, { k: "rol", l: "Rol", t: "select", ops: ["Piloto", "Navegante", "Leyenda"] },
        { k: "familia", l: "Familia", ayuda: "Agrupa a pilotos de la misma familia (Careaga, Tarqui…)." }, { k: "categorias", l: "Categorías", t: "tags", ops: CATS, ancho: 1 },
        { k: "dorsal", l: "Dorsal" }, { k: "auto", l: "Auto" }, { k: "navegante", l: "Compañero de binomio", ayuda: "Navegante (o piloto, si la ficha es de un navegante)." },
        { k: "verificacion", l: "Verificación", t: "select", ops: [["v", "Confirmado en prensa"], ["p", "Por confirmar"]] },
        { k: "destacado", l: "Frase destacada", ancho: 1, ayuda: "Una línea que aparece en la tarjeta." }, { k: "biografia", l: "Biografía", t: "area", ancho: 1 },
        { k: "foto_url", l: "Retrato", t: "foto", ancho: 1 }, { k: "foto_accion_url", l: "Foto en carrera", t: "foto", ancho: 1 }, { k: "estado", l: "Estado", t: "estado" }],
      hijos: { tabla: "historial_piloto", col: "piloto_id", titulo: "Historial por año", campos: [["anio", "Año"], ["evento", "Competencia"], ["resultado", "Resultado"]] } },
    eventos: { titulo: "Competencias", uno: "competencia", clave: "id", slugDe: "nombre", roles: ["admin", "editor"], orden: "fecha_inicio desc",
      lista: [["afiche_url", "Afiche", "foto"], ["nombre", "Nombre"], ["fecha_texto", "Fecha"], ["situacion", "Situación"], ["estado", "Estado", "estado"]],
      campos: [{ k: "nombre", l: "Nombre", req: 1 }, { k: "id", l: "Identificador web", t: "slug" }, { k: "edicion", l: "Edición / versión" },
        { k: "tipo", l: "Tipo", t: "select", ops: ["Circuito", "Rally", "Ruta-Circuito", "Exhibición"] }, { k: "fecha_inicio", l: "Fecha de inicio", t: "fecha", req: 1 },
        { k: "fecha_texto", l: "Fecha como se muestra", ayuda: "Ejemplo: 28-29 nov 2026" }, { k: "lugar", l: "Lugar" }, { k: "organizador", l: "Organiza", ayuda: "Ejemplo: AADESU, AADESU · FEBAD, FIA Codasur" },
        { k: "situacion", l: "Situación", t: "select", ops: [["proximo", "Próxima"], ["en_curso", "En curso (activa tiempos en vivo)"], ["finalizado", "Finalizada"]] },
        { k: "nota", l: "Descripción", t: "area", ancho: 1 }, { k: "afiche_url", l: "Afiche", t: "foto", ancho: 1 }, { k: "estado", l: "Estado", t: "estado" }] },
    noticias: { titulo: "Noticias", uno: "noticia", clave: "id", slugDe: "titulo", roles: ["admin", "editor"], orden: "fecha desc",
      lista: [["imagen_url", "Imagen", "foto"], ["titulo", "Título"], ["fecha", "Fecha"], ["estado", "Estado", "estado"]],
      campos: [{ k: "titulo", l: "Título", req: 1, ancho: 1 }, { k: "id", l: "Identificador web", t: "slug" }, { k: "fecha", l: "Fecha", t: "fecha", req: 1 },
        { k: "resumen", l: "Resumen", ancho: 1 }, { k: "cuerpo", l: "Texto", t: "area", ancho: 1, ayuda: "Separa los párrafos con una línea en blanco." },
        { k: "imagen_url", l: "Imagen", t: "foto", ancho: 1 }, { k: "fuente_url", l: "Enlace a la fuente" }, { k: "estado", l: "Estado", t: "estado" }] },
    galeria: { titulo: "Galería", uno: "foto", clave: "id", roles: ["admin", "editor"], orden: "orden",
      lista: [["url", "Foto", "foto"], ["titulo", "Título"], ["credito", "Crédito"], ["estado", "Estado", "estado"]],
      campos: [{ k: "url", l: "Foto", t: "foto", req: 1, ancho: 1 }, { k: "titulo", l: "Título", ancho: 1 }, { k: "evento_id", l: "Competencia", t: "ref", tabla: "eventos", txt: "nombre" },
        { k: "piloto_id", l: "Piloto", t: "ref", tabla: "pilotos", txt: "nombre" }, { k: "credito", l: "Crédito / autor", ayuda: "Quién tomó la foto y su licencia." }, { k: "orden", l: "Orden", t: "num" }, { k: "estado", l: "Estado", t: "estado" }] },
    hitos: { titulo: "Historia", uno: "hito", clave: "id", roles: ["admin", "editor"], orden: "anio",
      lista: [["imagen_url", "Imagen", "foto"], ["anio", "Año"], ["titulo", "Título"], ["estado", "Estado", "estado"]],
      campos: [{ k: "anio", l: "Año", t: "num", req: 1 }, { k: "titulo", l: "Título", req: 1 }, { k: "texto", l: "Texto", t: "area", ancho: 1 },
        { k: "imagen_url", l: "Imagen", t: "foto", ancho: 1 }, { k: "orden", l: "Orden", t: "num" }, { k: "estado", l: "Estado", t: "estado" }] },
    campeones: { titulo: "Campeones", uno: "título", clave: "id", roles: ["admin"], orden: "anio desc",
      lista: [["anio", "Año"], ["modalidad", "Modalidad"], ["clase", "Clase"], ["piloto_id", "Piloto", "ref"]],
      campos: [{ k: "anio", l: "Temporada", t: "num", req: 1 }, { k: "modalidad", l: "Modalidad", t: "select", ops: ["Rally", "Circuito", "Codasur", "Nacional"] },
        { k: "clase", l: "Clase", t: "select", ops: ["—", ...CATS, "General"] }, { k: "piloto_id", l: "Campeón", t: "ref", tabla: "pilotos", txt: "nombre", req: 1 }] },
    auspiciadores: { titulo: "Auspiciadores", uno: "auspiciador", clave: "id", roles: ["admin"], orden: "orden",
      lista: [["logo_url", "Logo", "foto"], ["nombre", "Nombre"], ["nivel", "Nivel"], ["orden", "Orden"]],
      campos: [{ k: "nombre", l: "Nombre", req: 1 }, { k: "nivel", l: "Nivel", t: "select", ops: ["institucional", "principal", "oficial"] },
        { k: "url", l: "Sitio web" }, { k: "orden", l: "Orden", t: "num" }, { k: "logo_url", l: "Logo", t: "foto", ancho: 1 }] },
    presidentes: { titulo: "Presidentes", uno: "presidente", clave: "id", roles: ["admin"], orden: "orden",
      lista: [["nombre", "Nombre"], ["referencia", "Referencia"], ["orden", "Orden"]],
      campos: [{ k: "nombre", l: "Nombre", req: 1 }, { k: "referencia", l: "Años de referencia" }, { k: "orden", l: "Orden", t: "num" }] },
  };

  /* ---------- menú según rol ---------- */
  const MENU = [
    ["", [["inicio", "Inicio", ["admin", "editor", "cronometrista"]]]],
    ["Contenido", [["t/pilotos", "Pilotos", ["admin", "editor"]], ["t/eventos", "Competencias", ["admin", "editor"]], ["t/noticias", "Noticias", ["admin", "editor"]],
      ["t/galeria", "Galería", ["admin", "editor"]], ["t/hitos", "Historia", ["admin", "editor"]], ["propuestas", "Mis propuestas", ["editor"]]]],
    ["Cronometraje", [["tiempos", "Cargar tiempos", ["admin", "cronometrista"]], ["inscripciones", "Inscripciones", ["admin", "cronometrista"]]]],
    ["Central", [["aprobaciones", "Aprobaciones", ["admin"]], ["t/campeones", "Campeones", ["admin"]], ["t/auspiciadores", "Auspiciadores", ["admin"]],
      ["t/presidentes", "Presidentes", ["admin"]], ["configuracion", "Configuración", ["admin"]], ["usuarios", "Usuarios", ["admin"]], ["cambios", "Historial de cambios", ["admin"]]]],
  ];
  const puede = ruta => MENU.flatMap(g => g[1]).some(([r, , roles]) => ruta.startsWith(r) && roles.includes(U.rol));

  /* ---------- avisos ---------- */
  let tToast;
  function aviso(msg, mal) { const t = $("#toast"); t.textContent = msg; t.className = "aviso-flotante" + (mal ? " mal" : ""); t.hidden = false; clearTimeout(tToast); tToast = setTimeout(() => (t.hidden = true), mal ? 7000 : 3500); }
  const intentar = fn => async (...a) => { try { return await fn(...a); } catch (e) { console.error(e); aviso(e.message || String(e), true); } };

  /* ---------- entrada ---------- */
  async function arrancar() {
    if (db.esDemo) { $("#aviso-demo").hidden = false; $("#campo-rol").hidden = false; $("#chip-demo").hidden = false; }
    U = await db.usuario().catch(() => null);
    if (!U) return mostrarEntrada();
    entrarPanel();
  }
  function mostrarEntrada() { $("#panel").hidden = true; $("#entrada").hidden = false; $("#e-correo").focus(); }
  $("#form-entrada").addEventListener("submit", async e => {
    e.preventDefault(); $("#e-error").textContent = "";
    const correo = $("#e-correo").value.trim(), clave = $("#e-clave").value;
    if (!correo || (!db.esDemo && !clave)) { $("#e-error").textContent = "Escribe tu correo y tu contraseña."; return; }
    try { U = await db.entrar(correo, clave, $("#e-rol").value); entrarPanel(); }
    catch (err) { $("#e-error").textContent = err.message; }
  });
  $("#salir").addEventListener("click", async () => { await db.salir(); U = null; location.hash = ""; mostrarEntrada(); });
  $("#abrir-menu").addEventListener("click", () => { const a = $("#lateral").classList.toggle("abierto"); $("#abrir-menu").setAttribute("aria-expanded", a); });

  function entrarPanel() {
    $("#entrada").hidden = true; $("#panel").hidden = false;
    $("#quien-nombre").textContent = U.nombre || U.correo;
    $("#quien-rol").textContent = { admin: "Central", editor: "Editor", cronometrista: "Cronometrista" }[U.rol];
    pintarMenu(); ruta();
  }
  async function pintarMenu() {
    let pend = 0;
    if (U.rol === "admin") try { pend = (await pendientes()).total; } catch (e) {}
    const actual = (location.hash || "#inicio").slice(1);
    $("#menu-panel").innerHTML = MENU.map(([g, items]) => {
      const vis = items.filter(([, , roles]) => roles.includes(U.rol)); if (!vis.length) return "";
      return (g ? `<span class="grupo">${g}</span>` : "") + vis.map(([r, t]) => `<a href="#${r}"${actual === r || actual.startsWith(r + "/") ? ' aria-current="page"' : ""}>${t}${r === "aprobaciones" && pend ? `<span class="insignia">${pend}</span>` : ""}</a>`).join("");
    }).join("");
  }
  addEventListener("hashchange", () => { if (U) { ruta(); pintarMenu(); $("#lateral").classList.remove("abierto"); } });

  /* ---------- enrutador ---------- */
  const V = () => $("#vista");
  async function ruta() {
    const h = (location.hash || "#inicio").slice(1); const p = h.split("/");
    if (!puede(h)) { V().innerHTML = `<div class="vacio">Tu rol no tiene acceso a esta sección.</div>`; return; }
    V().innerHTML = `<p class="texto-gris">Cargando…</p>`;
    try {
      if (p[0] === "inicio") await vInicio();
      else if (p[0] === "t" && ESQ[p[1]]) p[2] ? await vForm(p[1], p[2] === "nuevo" ? null : decodeURIComponent(p.slice(2).join("/"))) : await vLista(p[1]);
      else if (p[0] === "tiempos") await vTiempos();
      else if (p[0] === "inscripciones") await vInscripciones();
      else if (p[0] === "aprobaciones") await vAprobaciones();
      else if (p[0] === "propuestas") await vPropuestas();
      else if (p[0] === "usuarios") await vUsuarios();
      else if (p[0] === "configuracion") await vConfig();
      else if (p[0] === "cambios") await vCambios();
      else V().innerHTML = `<div class="vacio">Sección no encontrada.</div>`;
      V().focus({ preventScroll: true }); scrollTo(0, 0);
    } catch (e) { console.error(e); V().innerHTML = `<div class="aviso">No se pudo cargar: ${esc(e.message)}</div>`; }
  }

  /* ---------- INICIO ---------- */
  async function pendientes() {
    const filas = (await Promise.all(CON_ESTADO.map(t => db.listar(t, { publicado: false, filtro: { estado: "pendiente" } }).then(r => r.map(x => Object.assign({ _t: t }, x)))))).flat();
    const prop = await db.listar("propuestas", { filtro: { estado: "pendiente" } });
    return { filas, prop, total: filas.length + prop.length };
  }
  async function vInicio() {
    const [pil, ev] = await Promise.all([db.listar("pilotos", { publicado: false }), db.listar("eventos", { publicado: false, orden: "fecha_inicio" })]);
    const sinFoto = pil.filter(p => !p.foto_url).length;
    const prox = ev.filter(e => e.situacion !== "finalizado");
    let pend = { total: 0 }; if (U.rol === "admin") pend = await pendientes();
    const tarjetas = [];
    if (U.rol !== "cronometrista") tarjetas.push(`<a href="#t/pilotos"><span class="n">${pil.length}</span><span class="rotulo">Fichas de pilotos</span></a>`,
      `<a href="#t/pilotos" class="${sinFoto ? "alerta" : ""}" data-filtro="sin-foto"><span class="n">${sinFoto}</span><span class="rotulo">Fichas sin foto</span></a>`);
    tarjetas.push(`<a href="#${U.rol === "editor" ? "t/eventos" : "tiempos"}"><span class="n">${prox.length}</span><span class="rotulo">Competencias próximas o en curso</span></a>`);
    if (U.rol === "admin") tarjetas.push(`<a href="#aprobaciones" class="${pend.total ? "alerta" : ""}"><span class="n">${pend.total}</span><span class="rotulo">Pendientes de aprobar</span></a>`);
    const guia = {
      admin: "Revisa las aprobaciones, publica contenido y gestiona usuarios. Todo lo que publicas aparece al instante en el sitio.",
      editor: "Carga y corrige fichas, noticias, fotos y competencias. Lo nuevo queda pendiente y, si cambias algo ya publicado, se envía como propuesta a la central.",
      cronometrista: "Carga las inscripciones y los tiempos de cada categoría. Si la competencia está “en curso”, el público ve los tiempos en vivo.",
    }[U.rol];
    V().innerHTML = `<div class="titulo-vista"><div><span class="rotulo rojo">Hola, ${esc(U.nombre || U.correo)}</span><h1>Panel AADESU</h1></div></div>
      <div class="resumen">${tarjetas.join("")}</div>
      <div class="tarjeta"><span class="rotulo">Qué puedes hacer</span><p>${guia}</p></div>
      ${prox.length ? `<h2 style="font-size:32px;margin:32px 0 14px">Próximas competencias</h2><div class="marco-tabla"><table class="tabla-panel"><tbody>
        ${prox.map(e => `<tr><td><b>${esc(e.nombre)}</b><div class="texto-gris" style="font-size:13px">${esc(e.fecha_texto || e.fecha_inicio)} · ${esc(e.lugar || "")}</div></td><td>${esc(e.situacion === "en_curso" ? "En curso" : "Próxima")}</td>
          <td style="text-align:right">${U.rol !== "editor" ? `<a class="enlace" href="#tiempos" data-ev="${esc(e.id)}">Cargar tiempos</a>` : `<a class="enlace" href="#t/eventos/${encodeURIComponent(e.id)}">Editar</a>`}</td></tr>`).join("")}</tbody></table></div>` : ""}
      ${db.esDemo && U.rol === "admin" ? `<div class="tarjeta" style="margin-top:28px"><span class="rotulo">Modo demostración</span><p>Los cambios se guardan solo en este navegador. Para volver a los datos originales:</p><div><button class="btn chico contorno" id="reiniciar-demo" type="button">Restablecer datos de demostración</button></div></div>` : ""}`;
    $$("[data-filtro]").forEach(a => a.addEventListener("click", () => sessionStorage.setItem("aadesu-filtro", a.dataset.filtro)));
    $$("[data-ev]").forEach(a => a.addEventListener("click", () => sessionStorage.setItem("aadesu-ev", a.dataset.ev)));
    const r = $("#reiniciar-demo"); if (r) r.addEventListener("click", () => { db.reiniciarDemo(); aviso("Datos de demostración restablecidos."); ruta(); });
  }

  /* ---------- LISTA genérica ---------- */
  const celdaEstado = e => `<span class="estado ${esc(e)}">${esc(e || "")}</span>`;
  async function vLista(tabla) {
    const E = ESQ[tabla];
    const [filas, pil] = await Promise.all([db.listar(tabla, { publicado: false, orden: E.orden }), tabla === "campeones" ? db.listar("pilotos", { publicado: false }) : []]);
    const P = Object.fromEntries(pil.map(p => [p.id, p.nombre]));
    let filtro = sessionStorage.getItem("aadesu-filtro") || ""; sessionStorage.removeItem("aadesu-filtro");
    V().innerHTML = `<div class="titulo-vista"><div><span class="rotulo rojo">${filas.length} registros</span><h1>${E.titulo}</h1></div>
        <div class="acciones-fila">${E.roles.includes(U.rol) ? `<a class="btn" href="#t/${tabla}/nuevo">Nuevo ${E.uno} <span class="flecha">+</span></a>` : ""}</div></div>
      <div class="filtros"><div class="campo"><label for="buscar">Buscar</label><input type="search" id="buscar" placeholder="Escribe para filtrar"></div>
        ${CON_ESTADO.includes(tabla) ? `<div class="campo"><label for="f-estado">Estado</label><select id="f-estado"><option value="">Todos</option>${["publicado", "pendiente", "borrador", "rechazado"].map(s => `<option>${s}</option>`).join("")}</select></div>` : ""}
        ${(E.filtros || []).map(([k, t]) => `<button class="pestana" type="button" data-f="${k}" aria-pressed="${filtro === k}">${t}</button>`).join("")}
        <span class="contador" id="cuenta"></span></div>
      <div class="marco-tabla"><table class="tabla-panel"><thead><tr>${E.lista.map(([, t]) => `<th>${t}</th>`).join("")}<th></th></tr></thead><tbody id="filas"></tbody></table></div>`;
    const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const pintar = () => {
      const q = norm($("#buscar").value), est = $("#f-estado") ? $("#f-estado").value : "";
      const fx = (E.filtros || []).find(f => f[0] === filtro);
      const l = filas.filter(r => (!q || norm(Object.values(r).join(" ")).includes(q)) && (!est || r.estado === est) && (!fx || fx[2](r)));
      $("#cuenta").textContent = `${l.length} de ${filas.length}`;
      $("#filas").innerHTML = l.map(r => `<tr>${E.lista.map(([k, , tipo]) => {
        const v = r[k];
        if (tipo === "foto") return `<td>${v ? `<img class="mini" src="${esc(src(v))}" alt="" loading="lazy">` : `<span class="mini vacia">SIN<br>FOTO</span>`}</td>`;
        if (tipo === "estado") return `<td>${celdaEstado(v)}</td>`;
        if (tipo === "ref") return `<td>${esc(P[v] || v)}</td>`;
        return `<td>${esc(Array.isArray(v) ? v.join(", ") : v ?? "")}</td>`;
      }).join("")}<td style="text-align:right"><a class="enlace" href="#t/${tabla}/${encodeURIComponent(r[E.clave])}">Editar</a></td></tr>`).join("") || `<tr><td colspan="9" class="texto-gris">Sin resultados.</td></tr>`;
    };
    $("#buscar").addEventListener("input", pintar); if ($("#f-estado")) $("#f-estado").addEventListener("input", pintar);
    $$("[data-f]").forEach(b => b.addEventListener("click", () => { filtro = filtro === b.dataset.f ? "" : b.dataset.f; $$("[data-f]").forEach(x => x.setAttribute("aria-pressed", x.dataset.f === filtro)); pintar(); }));
    pintar();
  }

  /* ---------- FORMULARIO genérico ---------- */
  async function vForm(tabla, id) {
    const E = ESQ[tabla];
    const reg = id ? await db.obtener(tabla, id) : null;
    if (id && !reg) { V().innerHTML = `<div class="vacio">No se encontró el registro.</div>`; return; }
    const r = reg || { estado: U.rol === "admin" ? "borrador" : "pendiente", rol: "Piloto", departamento: "Chuquisaca", verificacion: "p", categorias: [], situacion: "proximo", nivel: "oficial" };
    const refs = {};
    for (const c of E.campos.filter(c => c.t === "ref")) refs[c.k] = await db.listar(c.tabla, { publicado: false, orden: c.txt });
    const hijos = E.hijos && id ? await db.listar(E.hijos.tabla, { filtro: { [E.hijos.col]: id }, orden: "orden" }) : [];
    const esAdmin = U.rol === "admin";
    const publicado = reg && reg.estado === "publicado";
    const soloLectura = !E.roles.includes(U.rol);

    const campo = c => {
      const v = r[c.k]; const id_ = "c-" + c.k; const cls = "campo" + (c.ancho || c.t === "area" || c.t === "foto" ? " ancho" : "");
      const ayuda = c.ayuda ? `<span class="ayuda">${c.ayuda}</span>` : "";
      const lbl = `<label for="${id_}">${c.l}${c.req ? " *" : ""}</label>`;
      if (c.t === "estado") {
        if (!CON_ESTADO.includes(tabla)) return "";
        const ops = esAdmin ? ["borrador", "pendiente", "publicado", "rechazado"] : ["borrador", "pendiente"];
        return `<div class="${cls}">${lbl}<select id="${id_}" data-k="estado">${ops.map(o => `<option${o === v ? " selected" : ""}>${o}</option>`).join("")}</select>
          <span class="ayuda">${esAdmin ? "Solo lo publicado aparece en el sitio." : "Al guardar queda pendiente hasta que la central lo publique."}</span></div>`;
      }
      if (c.t === "select") return `<div class="${cls}">${lbl}<select id="${id_}" data-k="${c.k}">${c.ops.map(o => { const [val, txt] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}"${String(val) === String(v ?? "") ? " selected" : ""}>${esc(txt)}</option>`; }).join("")}</select>${ayuda}</div>`;
      if (c.t === "ref") return `<div class="${cls}">${lbl}<select id="${id_}" data-k="${c.k}"><option value="">— Ninguno —</option>${refs[c.k].map(o => `<option value="${esc(o.id)}"${o.id === v ? " selected" : ""}>${esc(o[c.txt])}</option>`).join("")}</select>${ayuda}</div>`;
      if (c.t === "area") return `<div class="${cls}">${lbl}<textarea id="${id_}" data-k="${c.k}" rows="6">${esc(v)}</textarea>${ayuda}</div>`;
      if (c.t === "fecha") return `<div class="${cls}">${lbl}<input id="${id_}" data-k="${c.k}" type="date" value="${esc((v || "").slice(0, 10))}">${ayuda}</div>`;
      if (c.t === "num") return `<div class="${cls}">${lbl}<input id="${id_}" data-k="${c.k}" type="number" value="${esc(v)}">${ayuda}</div>`;
      if (c.t === "slug") return `<div class="${cls}">${lbl}<input id="${id_}" data-k="${c.k}" value="${esc(v)}" ${id ? "readonly" : ""} pattern="[a-z0-9-]+">${id ? `<span class="ayuda">El identificador no se cambia después de crear el registro.</span>` : ayuda}</div>`;
      if (c.t === "tags") return `<div class="${cls}"><label>${c.l}</label><div class="etiquetas" id="${id_}" data-k="${c.k}" data-tags="${esc(JSON.stringify(v || []))}"></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><select id="${id_}-add" aria-label="Agregar categoría"><option value="">+ Agregar…</option>${c.ops.map(o => `<option>${esc(o)}</option>`).join("")}</select></div></div>`;
      if (c.t === "foto") return `<div class="${cls}"><label for="${id_}">${c.l}${c.req ? " *" : ""}</label><div class="foto-campo">
          <div class="previa" id="${id_}-previa">${v ? `<img src="${esc(src(v))}" alt="">` : "Sin imagen"}</div>
          <div class="controles"><span class="btn chico subir">Subir foto<input type="file" accept="image/*" data-subir="${c.k}" aria-label="Subir ${c.l}"></span>
            <input id="${id_}" data-k="${c.k}" value="${esc(v)}" placeholder="o pega la dirección de una imagen">
            <span class="ayuda">JPG o PNG. Se reduce automáticamente antes de subir.</span>
            ${v ? `<button class="enlace peligro" type="button" data-quitar="${c.k}" style="justify-self:start">Quitar imagen</button>` : ""}</div></div></div>`;
      return `<div class="${cls}">${lbl}<input id="${id_}" data-k="${c.k}" value="${esc(v)}">${ayuda}</div>`;
    };

    V().innerHTML = `<div class="titulo-vista"><div><a class="rotulo" href="#t/${tabla}" style="text-decoration:none">← ${E.titulo}</a>
        <h1 style="margin-top:6px">${reg ? esc(reg.nombre || reg.titulo || ("#" + reg.id)) : "Nuevo " + E.uno}</h1></div>
        <div class="acciones-fila">${reg && reg.estado ? celdaEstado(reg.estado) : ""}${reg && tabla === "pilotos" ? `<a class="btn chico contorno" href="../piloto.html?id=${encodeURIComponent(reg.id)}" target="_blank" rel="noopener">Ver en el sitio</a>` : ""}</div></div>
      ${publicado && !esAdmin ? `<div class="aviso" style="margin-bottom:16px">Este registro ya está publicado. Tus cambios se enviarán a la central como propuesta y se aplicarán cuando los apruebe.</div>` : ""}
      <form class="formulario" id="form" novalidate>
        ${E.campos.map(campo).join("")}
        ${E.hijos ? `<div class="campo ancho"><label>${E.hijos.titulo}</label><div class="hijos" id="hijos"></div><button class="btn chico contorno" type="button" id="hijo-mas" style="justify-self:start">+ Agregar fila</button></div>` : ""}
        <div class="pie-form">${soloLectura ? "" : `<button class="btn" type="submit">${publicado && !esAdmin ? "Enviar propuesta" : "Guardar"}</button>`}
          <a class="btn contorno" href="#t/${tabla}">Cancelar</a><span style="flex:1"></span>
          ${reg && esAdmin ? `<button class="enlace peligro" type="button" id="borrar">Borrar</button>` : ""}</div>
      </form>`;

    // etiquetas
    $$("[data-tags]").forEach(box => {
      let tags = JSON.parse(box.dataset.tags);
      const pintarT = () => { box.innerHTML = tags.map((t, i) => `<span class="chip">${esc(t)}<button type="button" data-i="${i}" aria-label="Quitar ${esc(t)}">×</button></span>`).join("") || `<span class="texto-gris" style="font-size:14px">Sin categorías</span>`; box.dataset.tags = JSON.stringify(tags); };
      box.addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if (b) { tags.splice(+b.dataset.i, 1); pintarT(); } });
      $("#" + box.id + "-add").addEventListener("change", e => { const v = e.target.value; if (v && !tags.includes(v)) tags.push(v); e.target.value = ""; pintarT(); });
      pintarT();
    });
    // identificador automático
    const sl = $('[data-k="id"]');
    if (sl && !id && E.slugDe) { const base = $(`[data-k="${E.slugDe}"]`); let tocado = false; sl.addEventListener("input", () => (tocado = true)); base.addEventListener("input", () => { if (!tocado) sl.value = slug(base.value); }); }
    // fotos
    $$("[data-subir]").forEach(inp => inp.addEventListener("change", intentar(async () => {
      const f = inp.files[0]; if (!f) return; const k = inp.dataset.subir;
      $("#c-" + k + "-previa").textContent = "Subiendo…";
      const url = await db.subirFoto(f, tabla);
      $("#c-" + k).value = url; $("#c-" + k + "-previa").innerHTML = `<img src="${esc(src(url))}" alt="">`; aviso("Foto lista. Recuerda guardar.");
    })));
    $$("[data-quitar]").forEach(b => b.addEventListener("click", () => { const k = b.dataset.quitar; $("#c-" + k).value = ""; $("#c-" + k + "-previa").textContent = "Sin imagen"; }));
    $$('.foto-campo input[data-k]').forEach(i => i.addEventListener("change", () => { $("#" + i.id + "-previa").innerHTML = i.value ? `<img src="${esc(src(i.value))}" alt="">` : "Sin imagen"; }));
    // historial (filas hijas)
    if (E.hijos) {
      const caja = $("#hijos");
      const fila = (h = {}) => { const d = document.createElement("div"); d.className = "fila-hijo";
        d.innerHTML = E.hijos.campos.map(([k, t]) => `<input data-h="${k}" placeholder="${t}" aria-label="${t}" value="${esc(h[k])}">`).join("") + `<button class="enlace peligro" type="button" aria-label="Quitar fila">Quitar</button>`;
        d.querySelector("button").onclick = () => d.remove(); caja.appendChild(d); };
      hijos.forEach(fila); $("#hijo-mas").addEventListener("click", () => fila());
    }
    // borrar
    const bb = $("#borrar");
    if (bb) bb.addEventListener("click", intentar(async () => {
      if (bb.dataset.confirmar !== "1") { bb.dataset.confirmar = "1"; bb.textContent = "Toca otra vez para borrar definitivamente"; return; }
      await db.borrar(tabla, reg[E.clave]); aviso("Registro borrado."); location.hash = "#t/" + tabla;
    }));
    // guardar
    $("#form").addEventListener("submit", intentar(async ev => {
      ev.preventDefault();
      const datos = {};
      $$("[data-k]", $("#form")).forEach(el => { const k = el.dataset.k;
        if (el.dataset.tags) datos[k] = JSON.parse(el.dataset.tags);
        else if (el.type === "number") datos[k] = el.value === "" ? null : +el.value;
        else datos[k] = el.value.trim() === "" ? null : el.value.trim(); });
      const faltan = E.campos.filter(c => c.req && (datos[c.k] == null || datos[c.k] === ""));
      if (faltan.length) { aviso("Completa: " + faltan.map(c => c.l).join(", "), true); return; }
      if (E.slugDe && !id) {
        datos.id = slug(datos.id || datos[E.slugDe]);
        if (!datos.id) { aviso("Escribe un nombre para generar el identificador.", true); return; }
        if (await db.obtener(tabla, datos.id)) { aviso("Ya existe un registro con el identificador “" + datos.id + "”. Cámbialo.", true); return; }
      }
      if (id) datos[E.clave] = reg[E.clave];
      const historial = E.hijos ? $$(".fila-hijo").map(d => Object.fromEntries($$("[data-h]", d).map(i => [i.dataset.h, i.value.trim()]))).filter(h => Object.values(h).some(Boolean)) : null;
      if (historial && historial.some(h => !h.anio || !h.evento || !h.resultado)) { aviso("Completa año, competencia y resultado en cada fila del historial.", true); return; }

      if (publicado && !esAdmin) {
        const cambios = {}; Object.keys(datos).forEach(k => { if (JSON.stringify(datos[k] ?? null) !== JSON.stringify(reg[k] ?? null) && k !== "estado") cambios[k] = datos[k]; });
        if (historial && JSON.stringify(historial) !== JSON.stringify(hijos.map(h => ({ anio: h.anio, evento: h.evento, resultado: h.resultado })))) cambios.historial = historial;
        if (!Object.keys(cambios).length) { aviso("No hay cambios para enviar."); return; }
        await db.proponer(tabla, String(reg[E.clave]), cambios, null);
        aviso("Propuesta enviada a la central."); location.hash = "#propuestas"; return;
      }
      if (!esAdmin && CON_ESTADO.includes(tabla) && datos.estado !== "borrador") datos.estado = "pendiente";
      const guardado = await db.guardar(tabla, datos);
      if (historial) await db.reemplazarHijos(E.hijos.tabla, E.hijos.col, guardado[E.clave], historial.map((h, i) => Object.assign(h, { orden: i })));
      aviso(guardado.estado === "pendiente" ? "Guardado. Queda pendiente de aprobación de la central." : "Guardado.");
      location.hash = "#t/" + tabla + "/" + encodeURIComponent(guardado[E.clave]);
      if (id) ruta();
    }));
  }

  /* ---------- TIEMPOS (cronometrista) ---------- */
  async function selectorEvento(ev) {
    const elegido = sessionStorage.getItem("aadesu-ev"); sessionStorage.removeItem("aadesu-ev");
    const orden = [...ev].sort((a, b) => (a.situacion === "finalizado") - (b.situacion === "finalizado") || (b.fecha_inicio || "").localeCompare(a.fecha_inicio || ""));
    return { html: orden.map(e => `<option value="${esc(e.id)}"${e.id === elegido ? " selected" : ""}>${esc(e.nombre)}${e.situacion === "en_curso" ? " · EN CURSO" : ""}</option>`).join(""), primero: elegido || (orden[0] || {}).id };
  }
  const aCs = t => { if (!t) return null; const p = t.split(":"); let h = 0, m, s; if (p.length === 3) { h = +p[0]; m = +p[1]; s = +p[2]; } else { m = +p[0]; s = +p[1]; } return Math.round(((h * 60 + m) * 60 + s) * 100); };

  async function vTiempos() {
    const [ev, pil] = await Promise.all([db.listar("eventos", { publicado: false }), db.listar("pilotos", { publicado: false, orden: "nombre" })]);
    const sel = await selectorEvento(ev);
    const opP = `<option value="">— Elegir —</option>` + pil.map(p => `<option value="${esc(p.id)}">${esc(p.nombre)}${p.dorsal ? " #" + esc(p.dorsal) : ""}</option>`).join("");
    V().innerHTML = `<div class="titulo-vista"><div><span class="rotulo rojo">Cronometraje</span><h1>Cargar tiempos</h1></div></div>
      <div class="filtros"><div class="campo"><label for="t-ev">Competencia</label><select id="t-ev">${sel.html}</select></div>
        <div class="campo"><label for="t-cat">Categoría</label><select id="t-cat"></select></div>
        <div class="campo"><label for="t-nueva">o nueva categoría</label><input id="t-nueva" list="cats" placeholder="Ej.: R1B"><datalist id="cats">${CATS.map(c => `<option>${c}</option>`).join("")}</datalist></div></div>
      <p class="texto-gris" style="font-size:14px;margin-bottom:12px">Formato del tiempo: <span class="crono">45:13.86</span> (minutos:segundos.centésimas) o <span class="crono">1:31:24.4</span> con horas. Deja el tiempo vacío si solo conoces la posición.</p>
      <div class="marco-tabla"><table class="tabla-panel"><thead><tr><th style="width:70px">Pos</th><th>Piloto</th><th>Navegante</th><th style="width:150px">Tiempo</th><th>Nota</th><th></th></tr></thead><tbody id="t-filas"></tbody></table></div>
      <div class="acciones-fila" style="margin-top:14px"><button class="btn chico contorno" id="t-mas" type="button">+ Agregar binomio</button>
        <button class="btn chico contorno" id="t-ordenar" type="button">Ordenar por tiempo</button><span style="flex:1"></span>
        <button class="btn" id="t-guardar" type="button">Guardar categoría</button></div>`;
    let originales = [];
    const cargarCats = async () => {
      const filas = await db.listar("resultados", { filtro: { evento_id: $("#t-ev").value } });
      const cats = [...new Set(filas.map(r => r.categoria))];
      $("#t-cat").innerHTML = cats.length ? cats.map(c => `<option>${esc(c)}</option>`).join("") : `<option value="">(sin categorías todavía)</option>`;
      await cargarFilas();
    };
    const filaHtml = (r = {}) => `<tr data-id="${esc(r.id ?? "")}"><td><input type="number" min="1" data-c="posicion" value="${esc(r.posicion)}" aria-label="Posición"></td>
      <td><select data-c="piloto_id" aria-label="Piloto">${opP.replace(`value="${esc(r.piloto_id)}"`, `value="${esc(r.piloto_id)}" selected`)}</select></td>
      <td><input data-c="navegante" value="${esc(r.navegante)}" aria-label="Navegante"></td>
      <td><input class="crono" data-c="tiempo" value="${esc(r.tiempo)}" placeholder="mm:ss.cc" aria-label="Tiempo"></td>
      <td><input data-c="nota" value="${esc(r.nota)}" aria-label="Nota"></td>
      <td><button class="enlace peligro" type="button" data-quitar aria-label="Quitar fila">Quitar</button></td></tr>`;
    let catCargada = null;
    const cargarFilas = async (forzar) => {
      const cat = $("#t-nueva").value.trim() || $("#t-cat").value;
      const clave = $("#t-ev").value + "|" + cat;
      if (!forzar && clave === catCargada) return;   // evita borrar lo que se está escribiendo
      catCargada = clave;
      originales = cat ? await db.listar("resultados", { filtro: { evento_id: $("#t-ev").value, categoria: cat }, orden: "posicion" }) : [];
      $("#t-filas").innerHTML = originales.map(filaHtml).join("") || filaHtml();
    };
    $("#t-ev").addEventListener("change", () => { $("#t-nueva").value = ""; cargarCats(); });
    $("#t-cat").addEventListener("change", () => { $("#t-nueva").value = ""; cargarFilas(); });
    $("#t-nueva").addEventListener("change", () => cargarFilas());
    $("#t-mas").addEventListener("click", () => $("#t-filas").insertAdjacentHTML("beforeend", filaHtml({ posicion: $$("#t-filas tr").length + 1 })));
    $("#t-filas").addEventListener("click", e => { if (e.target.closest("[data-quitar]")) e.target.closest("tr").remove(); });
    $("#t-filas").addEventListener("input", e => { if (e.target.dataset.c === "tiempo") e.target.classList.toggle("invalido", !!e.target.value && !RE_TIEMPO.test(e.target.value.trim())); });
    $("#t-ordenar").addEventListener("click", () => {
      const trs = $$("#t-filas tr").sort((a, b) => (aCs($("[data-c=tiempo]", a).value.trim()) ?? 1e12) - (aCs($("[data-c=tiempo]", b).value.trim()) ?? 1e12));
      trs.forEach((tr, i) => { $("[data-c=posicion]", tr).value = i + 1; $("#t-filas").appendChild(tr); });
    });
    $("#t-guardar").addEventListener("click", intentar(async () => {
      const evento_id = $("#t-ev").value, categoria = $("#t-nueva").value.trim() || $("#t-cat").value;
      if (!categoria) { aviso("Elige o escribe una categoría.", true); return; }
      const filas = $$("#t-filas tr").map(tr => ({ id: tr.dataset.id ? +tr.dataset.id || tr.dataset.id : null, evento_id, categoria,
        posicion: +$("[data-c=posicion]", tr).value || null, piloto_id: $("[data-c=piloto_id]", tr).value, navegante: $("[data-c=navegante]", tr).value.trim() || null,
        tiempo: $("[data-c=tiempo]", tr).value.trim() || null, nota: $("[data-c=nota]", tr).value.trim() || null })).filter(f => f.piloto_id);
      const malos = filas.filter(f => f.tiempo && !RE_TIEMPO.test(f.tiempo));
      if (malos.length) { aviso("Revisa el formato de los tiempos marcados en rojo (ej.: 45:13.86).", true); return; }
      const quedan = new Set(filas.filter(f => f.id != null).map(f => String(f.id)));
      for (const o of originales) if (!quedan.has(String(o.id))) await db.borrar("resultados", o.id);
      for (const f of filas) { if (f.id == null) delete f.id; await db.guardar("resultados", f); }
      aviso(`Guardados ${filas.length} tiempos de ${categoria}.`); $("#t-nueva").value = ""; await cargarCats(); $("#t-cat").value = categoria; await cargarFilas(true);
    }));
    if (sel.primero) $("#t-ev").value = sel.primero;
    await cargarCats();
  }

  /* ---------- INSCRIPCIONES ---------- */
  async function vInscripciones() {
    const [ev, pil] = await Promise.all([db.listar("eventos", { publicado: false }), db.listar("pilotos", { publicado: false, orden: "nombre" })]);
    const sel = await selectorEvento(ev);
    const opP = `<option value="">— Elegir —</option>` + pil.map(p => `<option value="${esc(p.id)}">${esc(p.nombre)}</option>`).join("");
    V().innerHTML = `<div class="titulo-vista"><div><span class="rotulo rojo">Cronometraje</span><h1>Inscripciones</h1></div></div>
      <div class="filtros"><div class="campo"><label for="i-ev">Competencia</label><select id="i-ev">${sel.html}</select></div></div>
      <div class="marco-tabla"><table class="tabla-panel"><thead><tr><th style="width:90px">Dorsal</th><th>Piloto</th><th>Navegante</th><th>Categoría</th><th></th></tr></thead><tbody id="i-filas"></tbody></table></div>
      <div class="acciones-fila" style="margin-top:14px"><button class="btn chico contorno" id="i-mas" type="button">+ Agregar inscrito</button><span style="flex:1"></span><button class="btn" id="i-guardar" type="button">Guardar inscripciones</button></div>
      <p class="texto-gris" style="font-size:14px;margin-top:12px">¿El piloto no está en la lista? Crea primero su ficha en <a href="#t/pilotos/nuevo" class="enlace">Pilotos</a>${U.rol === "cronometrista" ? " (pídeselo a un editor)" : ""}.</p>`;
    let originales = [];
    const fila = (r = {}) => `<tr data-id="${esc(r.id ?? "")}"><td><input data-c="dorsal" value="${esc(r.dorsal)}" aria-label="Dorsal"></td>
      <td><select data-c="piloto_id" aria-label="Piloto">${opP.replace(`value="${esc(r.piloto_id)}"`, `value="${esc(r.piloto_id)}" selected`)}</select></td>
      <td><input data-c="navegante" value="${esc(r.navegante)}" aria-label="Navegante"></td>
      <td><input data-c="categoria" value="${esc(r.categoria)}" list="cats2" aria-label="Categoría"></td>
      <td><button class="enlace peligro" type="button" data-quitar>Quitar</button></td></tr>`;
    V().insertAdjacentHTML("beforeend", `<datalist id="cats2">${CATS.map(c => `<option>${c}</option>`).join("")}</datalist>`);
    const cargar = async () => { originales = await db.listar("inscripciones", { filtro: { evento_id: $("#i-ev").value } }); $("#i-filas").innerHTML = originales.map(fila).join("") || fila(); };
    $("#i-ev").addEventListener("change", cargar);
    $("#i-mas").addEventListener("click", () => $("#i-filas").insertAdjacentHTML("beforeend", fila()));
    $("#i-filas").addEventListener("click", e => { if (e.target.closest("[data-quitar]")) e.target.closest("tr").remove(); });
    $("#i-guardar").addEventListener("click", intentar(async () => {
      const evento_id = $("#i-ev").value;
      const filas = $$("#i-filas tr").map(tr => ({ id: tr.dataset.id ? +tr.dataset.id || tr.dataset.id : null, evento_id, dorsal: $("[data-c=dorsal]", tr).value.trim() || null,
        piloto_id: $("[data-c=piloto_id]", tr).value, navegante: $("[data-c=navegante]", tr).value.trim() || null, categoria: $("[data-c=categoria]", tr).value.trim() || null })).filter(f => f.piloto_id);
      const quedan = new Set(filas.filter(f => f.id != null).map(f => String(f.id)));
      for (const o of originales) if (!quedan.has(String(o.id))) await db.borrar("inscripciones", o.id);
      for (const f of filas) { if (f.id == null) delete f.id; await db.guardar("inscripciones", f); }
      aviso(`Guardadas ${filas.length} inscripciones.`); cargar();
    }));
    if (sel.primero) $("#i-ev").value = sel.primero;
    cargar();
  }

  /* ---------- APROBACIONES (central) ---------- */
  async function vAprobaciones() {
    const { filas, prop } = await pendientes();
    const actuales = {};
    for (const p of prop) actuales[p.id] = await db.obtener(p.tabla, p.registro_id);
    const nom = r => r.nombre || r.titulo || r.url || ("#" + r.id);
    const vis = v => Array.isArray(v) ? (v.length && typeof v[0] === "object" ? v.length + " filas" : v.join(", ")) : String(v ?? "—");
    V().innerHTML = `<div class="titulo-vista"><div><span class="rotulo rojo">Central</span><h1>Aprobaciones</h1></div></div>
      <h2 style="font-size:30px;margin-bottom:12px">Contenido nuevo (${filas.length})</h2>
      ${filas.length ? `<div class="marco-tabla"><table class="tabla-panel"><thead><tr><th>Sección</th><th>Registro</th><th></th></tr></thead><tbody>
        ${filas.map(r => `<tr><td>${ESQ[r._t].titulo}</td><td><b>${esc(nom(r))}</b></td><td style="text-align:right;white-space:nowrap">
          <a class="enlace" href="#t/${r._t}/${encodeURIComponent(r.id)}">Revisar</a> &nbsp; <button class="btn chico" type="button" data-pub="${r._t}|${esc(r.id)}">Publicar</button>
          <button class="enlace peligro" type="button" data-rech="${r._t}|${esc(r.id)}">Rechazar</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="vacio">No hay contenido nuevo esperando.</div>`}
      <h2 style="font-size:30px;margin:36px 0 12px">Cambios propuestos (${prop.length})</h2>
      <div style="display:grid;gap:14px">${prop.map(p => { const a = actuales[p.id] || {};
        return `<div class="tarjeta"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><span class="rotulo">${ESQ[p.tabla] ? ESQ[p.tabla].titulo : p.tabla} · por ${esc(p.autor || "editor")}</span><h3 style="font-size:26px">${esc(nom(a) || p.registro_id)}</h3></div>
          <div class="acciones-fila"><button class="btn chico" type="button" data-aprobar="${p.id}">Aprobar y aplicar</button><input id="motivo-${p.id}" placeholder="Motivo del rechazo (opcional)" style="font:inherit;font-size:14px;background:var(--negro);color:var(--blanco);border:1px solid var(--linea);padding:8px"><button class="enlace peligro" type="button" data-rechazar="${p.id}">Rechazar</button></div></div>
          <div class="dif">${Object.entries(p.datos).map(([k, v]) => `<div><b>${esc(k)}</b><span class="antes">${esc(vis(a[k]))}</span><span class="despues">${esc(vis(v))}</span></div>`).join("")}</div></div>`; }).join("") || `<div class="vacio">No hay cambios propuestos.</div>`}</div>`;
    $$("[data-pub],[data-rech]").forEach(b => b.addEventListener("click", intentar(async () => {
      const [t, id] = (b.dataset.pub || b.dataset.rech).split("|"); const reg = await db.obtener(t, id);
      await db.guardar(t, Object.assign({}, reg, { estado: b.dataset.pub ? "publicado" : "rechazado" }));
      aviso(b.dataset.pub ? "Publicado en el sitio." : "Rechazado."); ruta(); pintarMenu();
    })));
    $$("[data-aprobar]").forEach(b => b.addEventListener("click", intentar(async () => { await db.aprobar(+b.dataset.aprobar); aviso("Cambio aplicado."); ruta(); pintarMenu(); })));
    $$("[data-rechazar]").forEach(b => b.addEventListener("click", intentar(async () => { await db.rechazar(+b.dataset.rechazar, $("#motivo-" + b.dataset.rechazar).value.trim()); aviso("Propuesta rechazada."); ruta(); pintarMenu(); })));
  }

  async function vPropuestas() {
    const prop = (await db.listar("propuestas", { orden: "id desc" })).filter(p => !U.id || p.autor === U.id || p.autor === U.correo);
    V().innerHTML = `<div class="titulo-vista"><div><span class="rotulo rojo">Editor</span><h1>Mis propuestas</h1></div></div>
      <p class="texto-gris" style="margin-bottom:16px">Cambios que enviaste sobre contenido ya publicado. La central los aprueba o rechaza.</p>
      ${prop.length ? `<div class="marco-tabla"><table class="tabla-panel"><thead><tr><th>Sección</th><th>Registro</th><th>Campos</th><th>Estado</th><th>Comentario</th></tr></thead><tbody>
      ${prop.map(p => `<tr><td>${esc(ESQ[p.tabla] ? ESQ[p.tabla].titulo : p.tabla)}</td><td>${esc(p.registro_id)}</td><td>${esc(Object.keys(p.datos).join(", "))}</td>
        <td><span class="estado ${p.estado === "aprobada" ? "publicado" : p.estado === "rechazada" ? "rechazado" : "pendiente"}">${esc(p.estado)}</span></td><td class="texto-gris">${esc(p.comentario || "")}</td></tr>`).join("")}</tbody></table></div>` : `<div class="vacio">Todavía no enviaste propuestas.</div>`}`;
  }

  /* ---------- USUARIOS (central) ---------- */
  async function vUsuarios() {
    const perf = await db.listar("perfiles", { orden: "correo" });
    V().innerHTML = `<div class="titulo-vista"><div><span class="rotulo rojo">Central</span><h1>Usuarios</h1></div></div>
      <div class="tarjeta" style="margin-bottom:20px"><span class="rotulo">Cómo dar acceso a una persona</span>
        <ol style="margin:0;padding-left:20px;display:grid;gap:6px">
          <li>En Supabase, entra a <b>Authentication → Users → Add user</b>, escribe su correo y una contraseña, y marca <i>Auto Confirm User</i>.</li>
          <li>La persona aparece aquí como <b>inactiva</b>.</li>
          <li>Elige su rol y márcala como activa. Ya puede entrar al panel.</li></ol>
        <p class="texto-gris" style="font-size:14px"><b>Central</b>: todo, incluso publicar y aprobar. <b>Editor</b>: carga contenido que queda pendiente. <b>Cronometrista</b>: solo tiempos e inscripciones.</p></div>
      ${db.esDemo ? `<div class="aviso" style="margin-bottom:16px">En modo demostración no hay usuarios reales: esta lista se llenará cuando conectes Supabase.</div>` : ""}
      <div class="marco-tabla"><table class="tabla-panel"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Activo</th><th></th></tr></thead><tbody>
      ${perf.map(p => `<tr data-id="${esc(p.id)}"><td><input data-c="nombre" value="${esc(p.nombre)}" aria-label="Nombre"></td><td>${esc(p.correo)}</td>
        <td><select data-c="rol" aria-label="Rol">${[["admin", "Central"], ["editor", "Editor"], ["cronometrista", "Cronometrista"]].map(([v, t]) => `<option value="${v}"${p.rol === v ? " selected" : ""}>${t}</option>`).join("")}</select></td>
        <td><input type="checkbox" data-c="activo" ${p.activo ? "checked" : ""} aria-label="Activo" style="width:auto"></td>
        <td><button class="btn chico" type="button" data-guardar ${p.id === U.id ? 'title="Es tu propia cuenta"' : ""}>Guardar</button></td></tr>`).join("") || `<tr><td colspan="5" class="texto-gris">Sin usuarios todavía.</td></tr>`}</tbody></table></div>`;
    $$("[data-guardar]").forEach(b => b.addEventListener("click", intentar(async () => {
      const tr = b.closest("tr"); const datos = { id: tr.dataset.id, nombre: $("[data-c=nombre]", tr).value.trim(), rol: $("[data-c=rol]", tr).value, activo: $("[data-c=activo]", tr).checked };
      if (datos.id === U.id && (datos.rol !== "admin" || !datos.activo)) { aviso("No puedes quitarte a ti mismo el rol de central.", true); return; }
      await db.guardar("perfiles", datos); aviso("Usuario actualizado.");
    })));
  }

  /* ---------- CONFIGURACIÓN (central) ---------- */
  async function vConfig() {
    const [conf, ev] = await Promise.all([db.listar("configuracion"), db.listar("eventos", { publicado: false, orden: "fecha_inicio desc" })]);
    const C = Object.fromEntries(conf.map(c => [c.clave, c.valor || {}]));
    const px = C.proxima_carrera || {}, redes = C.redes || {}, ct = C.contacto || {};
    const largadaLocal = (px.largada || "").slice(0, 16);
    V().innerHTML = `<div class="titulo-vista"><div><span class="rotulo rojo">Central</span><h1>Configuración</h1></div></div>
      <form class="formulario" id="form-conf" novalidate>
        <div class="campo"><label for="cf-ev">Próxima competencia (portada)</label><select id="cf-ev">${ev.map(e => `<option value="${esc(e.id)}"${e.id === px.evento_id ? " selected" : ""}>${esc(e.nombre)}</option>`).join("")}</select></div>
        <div class="campo"><label for="cf-larg">Largada (hora de Bolivia)</label><input id="cf-larg" type="datetime-local" value="${esc(largadaLocal)}"><span class="ayuda">La cuenta regresiva de la portada apunta a esta hora.</span></div>
        <div class="campo ancho"><label for="cf-lema">Lema</label><input id="cf-lema" value="${esc((C.lema || {}).texto)}"></div>
        ${["facebook", "instagram", "tiktok", "youtube"].map(r => `<div class="campo"><label for="cf-${r}">${r[0].toUpperCase() + r.slice(1)}</label><input id="cf-${r}" type="url" value="${esc(redes[r])}" placeholder="https://…"></div>`).join("")}
        <div class="campo ancho"><label for="cf-dir">Dirección</label><input id="cf-dir" value="${esc(ct.direccion)}"></div>
        <div class="campo"><label for="cf-tel">Teléfono</label><input id="cf-tel" value="${esc(ct.telefono)}"></div>
        <div class="campo"><label for="cf-mail">Correo</label><input id="cf-mail" type="email" value="${esc(ct.correo)}"></div>
        <div class="pie-form"><button class="btn" type="submit">Guardar configuración</button></div>
      </form>`;
    $("#form-conf").addEventListener("submit", intentar(async e => {
      e.preventDefault();
      const v = id => $(id).value.trim();
      await db.guardar("configuracion", { clave: "proxima_carrera", valor: { evento_id: v("#cf-ev"), largada: v("#cf-larg") ? v("#cf-larg") + ":00-04:00" : null } });
      await db.guardar("configuracion", { clave: "lema", valor: { texto: v("#cf-lema") } });
      await db.guardar("configuracion", { clave: "redes", valor: { facebook: v("#cf-facebook"), instagram: v("#cf-instagram"), tiktok: v("#cf-tiktok"), youtube: v("#cf-youtube") } });
      await db.guardar("configuracion", { clave: "contacto", valor: { direccion: v("#cf-dir"), telefono: v("#cf-tel"), correo: v("#cf-mail") } });
      aviso("Configuración guardada.");
    }));
  }

  /* ---------- HISTORIAL DE CAMBIOS ---------- */
  async function vCambios() {
    const c = await db.listar("cambios", { orden: "id desc", limite: 150 });
    const perf = db.esDemo ? [] : await db.listar("perfiles");
    const N = Object.fromEntries(perf.map(p => [p.id, p.nombre || p.correo]));
    V().innerHTML = `<div class="titulo-vista"><div><span class="rotulo rojo">Central</span><h1>Historial de cambios</h1></div></div>
      <div class="marco-tabla"><table class="tabla-panel"><thead><tr><th>Cuándo</th><th>Quién</th><th>Acción</th><th>Sección</th><th>Registro</th></tr></thead><tbody>
      ${c.map(x => `<tr><td class="crono" style="white-space:nowrap">${esc((x.en || "").replace("T", " ").slice(0, 16))}</td><td>${esc(N[x.usuario] || x.usuario || "sistema")}</td>
        <td>${esc({ insert: "Creó", update: "Modificó", delete: "Borró" }[x.accion] || x.accion)}</td><td>${esc(x.tabla)}</td><td>${esc(x.registro_id)}</td></tr>`).join("") || `<tr><td colspan="5" class="texto-gris">Sin cambios registrados.</td></tr>`}</tbody></table></div>`;
  }

  arrancar();
})();
