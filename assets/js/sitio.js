/* =====================================================================
   AADESU · Núcleo del sitio público
   Cabecera, pie, ticker de tiempos, semáforo de largada, cuenta regresiva,
   cuentakilómetros, apariciones al hacer scroll y utilidades compartidas.
   ===================================================================== */
(function () {
  const A = (window.AADESU = window.AADESU || {});
  const db = () => A.db;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- utilidades ---------- */
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const MESES_L = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function fechaCorta(iso) { if (!iso) return ""; const [y, m, d] = iso.slice(0, 10).split("-"); return `${+d} ${MESES[+m - 1]} ${y}`; }
  function fechaLarga(iso) { if (!iso) return ""; const [y, m, d] = iso.slice(0, 10).split("-"); return `${+d} de ${MESES_L[+m - 1]} de ${y}`; }
  function partesFecha(iso) { if (!iso) return null; const [y, m, d] = iso.slice(0, 10).split("-"); return { d: +d, m: MESES[+m - 1], y }; }

  /* tiempos: "45:13.86" | "1:31:24.4" → centésimas ; formato boliviano 45'13"86 */
  function aCentesimas(t) {
    if (!t) return null; const p = String(t).split(":"); let h = 0, m, s;
    if (p.length === 3) { h = +p[0]; m = +p[1]; s = parseFloat(p[2]); } else { m = +p[0]; s = parseFloat(p[1]); }
    if ([h, m, s].some(isNaN)) return null;
    return Math.round(((h * 60 + m) * 60 + s) * 100);
  }
  function fmtTiempo(cs) {
    if (cs == null) return "";
    const h = Math.floor(cs / 360000), m = Math.floor(cs % 360000 / 6000), s = Math.floor(cs % 6000 / 100), c = cs % 100;
    return (h ? h + "h" + String(m).padStart(2, "0") : m) + "'" + String(s).padStart(2, "0") + '"' + String(c).padStart(2, "0");
  }
  function fmtDif(cs) {
    if (cs == null) return ""; if (cs === 0) return "—";
    const m = Math.floor(cs / 6000), s = Math.floor(cs % 6000 / 100), c = cs % 100;
    return "+" + (m ? m + "'" + String(s).padStart(2, "0") : s) + '"' + String(c).padStart(2, "0");
  }
  function partirNombre(n) {
    const p = String(n).trim().split(/\s+/);
    if (p.length === 1) return { pila: "", apellido: p[0] };
    const corte = p.length >= 4 ? 2 : p.length - 1;
    return { pila: p.slice(0, corte).join(" "), apellido: p.slice(corte).join(" ") };
  }
  const COLOR_DEP = { "Chuquisaca": "#E30B17", "Potosí": "#C9A227", "Santa Cruz": "#00A651", "La Paz": "#3D7BFF", "Cochabamba": "#4FC3F7",
    "Oruro": "#FF7A00", "Tarija": "#B43CFF", "Perú (invitado)": "#FFFFFF" };
  const colorDep = d => COLOR_DEP[d] || "#6E717C";
  const param = k => new URLSearchParams(location.search).get(k);

  const CASCO = `<svg viewBox="0 0 120 100" aria-hidden="true"><path fill="currentColor" d="M60 6C30 6 8 28 8 58v14c0 6 4 10 10 10h56l8 12h20c6 0 10-4 10-10V58C112 28 90 6 60 6Zm-30 40c4-14 16-24 30-24 10 0 19 4 25 11H48c-8 0-14 5-18 13Zm2 6h60c4 0 7 3 7 7v6c0 3-2 5-5 5H40c-5 0-9-4-9-9v-2c0-4 1-5 1-7Z"/><path fill="#E30B17" d="M8 60h104v6H8z" opacity=".6"/></svg>`;
  function fotoPiloto(p, clase = "") {
    const src = p.foto_url || p.foto_accion_url;
    if (src) return `<img class="${clase}" src="${esc(src)}" alt="${esc(p.nombre)}" loading="lazy">`;
    return `<div class="sin-foto">${CASCO}<span>Foto pendiente</span></div>`;
  }
  function tarjetaPiloto(p) {
    const n = partirNombre(p.nombre);
    return `<a class="piloto hud" href="piloto.html?id=${encodeURIComponent(p.id)}" style="--c:${colorDep(p.departamento)}">
      <span class="franja"></span>
      <div class="foto">${fotoPiloto(p)}${p.dorsal ? `<span class="dorsal">${esc(p.dorsal)}</span>` : ""}</div>
      <div class="cuerpo">
        <div class="nombre"><span class="pila">${esc(n.pila)}</span><span class="apellido">${esc(n.apellido)}</span></div>
        ${p.apodo ? `<div class="texto-gris" style="font-size:14px">“${esc(p.apodo)}”</div>` : ""}
        <div class="meta"><span class="chip">${esc(p.departamento)}</span>${p.rol !== "Piloto" ? `<span class="chip amarillo">${esc(p.rol)}</span>` : ""}${(p.categorias || []).slice(0, 2).map(c => `<span class="chip">${esc(c)}</span>`).join("")}</div>
      </div></a>`;
  }
  function tarjetaEvento(e) {
    const st = { proximo: "Próximo", en_curso: "En curso", finalizado: "Finalizado" }[e.situacion] || "";
    return `<a class="evento hud" href="evento.html?id=${encodeURIComponent(e.id)}">
      <div class="imagen"><span class="estado-chip ${e.situacion}">${st}</span>
        ${e.afiche_url ? `<img src="${esc(e.afiche_url)}" alt="Afiche de ${esc(e.nombre)}" loading="lazy">` : `<div class="sin-imagen"><span class="tipo">${esc(e.tipo || "Rally")}</span>${esc(e.organizador || "")}</div>`}</div>
      <div class="cuerpo"><span class="rotulo rojo">${esc(e.fecha_texto || fechaCorta(e.fecha_inicio))} · ${esc(e.lugar || "")}</span>
        <h3>${esc(e.nombre)}</h3><p class="texto-gris" style="font-size:15px">${esc(e.edicion || "")}${e.organizador ? " · " + esc(e.organizador) : ""}</p></div></a>`;
  }
  function tarjetaNoticia(n) {
    return `<a class="noticia hud" href="noticias.html?id=${encodeURIComponent(n.id)}">
      <div class="imagen">${n.imagen_url ? `<img src="${esc(n.imagen_url)}" alt="" loading="lazy">` : `<div class="sin-imagen"><span class="tipo">AADESU</span>Informa</div>`}</div>
      <div class="cuerpo"><span class="rotulo rojo">${esc(fechaLarga(n.fecha))}</span><h3>${esc(n.titulo)}</h3><p class="texto-gris">${esc(n.resumen || "")}</p></div></a>`;
  }

  /* ---------- tabla de tiempos con diferencias ---------- */
  function tablaTiempos(filas, pilotosPorId) {
    const tiempos = filas.map(f => aCentesimas(f.tiempo));
    const lider = tiempos[0];
    const peor = Math.max(1, ...tiempos.filter(t => t != null && lider != null).map(t => t - lider));
    const cuerpo = filas.map((f, i) => {
      const p = pilotosPorId[f.piloto_id] || { nombre: f.piloto_id, departamento: "" };
      const t = tiempos[i], ant = i > 0 ? tiempos[i - 1] : null;
      const conT = t != null && lider != null;
      return `<tr class="p${f.posicion}"><td class="pos">${f.posicion ?? "—"}</td>
        <td><a href="piloto.html?id=${encodeURIComponent(f.piloto_id)}">${esc(p.nombre)}</a>${f.navegante ? `<span class="nav-n">Nav. ${esc(f.navegante)}</span>` : ""}</td>
        <td class="texto-gris">${esc(p.departamento)}</td>
        <td class="t">${t != null ? fmtTiempo(t) : `<span class="sin-dato">${i === 0 ? "GANADOR" : "SIN TIEMPO"}</span>`}</td>
        <td class="dif">${conT ? fmtDif(t - lider) : esc(f.nota || "")}</td>
        <td class="dif">${conT && ant != null ? fmtDif(t - ant) : ""}</td>
        <td class="brecha">${conT ? `<i><b style="width:${Math.max(4, (1 - (t - lider) / peor) * 100)}%"></b></i>` : ""}</td></tr>`;
    }).join("");
    return `<div class="marco-tabla"><table class="tabla-tiempos"><thead><tr><th>Pos</th><th>Binomio</th><th>Origen</th><th class="der">Tiempo</th><th class="der">Dif. 1º</th><th class="der">Dif. ant.</th><th>Brecha</th></tr></thead><tbody>${cuerpo}</tbody></table></div>`;
  }

  /* ---------- cabecera y pie ---------- */
  const NAV = [["index.html", "Inicio", "inicio"], ["historia.html", "Historia", "historia"], ["circuito.html", "Oscar Crespo", "circuito"],
    ["calendario.html", "Calendario", "calendario"], ["pilotos.html", "Pilotos", "pilotos"], ["tiempos.html", "Tiempos", "tiempos"],
    ["campeones.html", "Campeones", "campeones"], ["galeria.html", "Galería", "galeria"], ["noticias.html", "Noticias", "noticias"]];

  async function pintarCabecera() {
    const actual = document.body.dataset.pagina;
    const cab = $("#sitio-cabecera"); if (!cab) return;
    cab.innerHTML = `
      <div class="ticker" role="marquee" aria-label="Últimos resultados"><span class="etiqueta"><span class="punto"></span>Tiempos</span><div class="cinta" id="cinta"></div></div>
      <header class="cabecera"><div class="envoltura">
        <a class="marca" href="index.html" aria-label="AADESU, inicio"><img src="assets/img/logos/aadesu-logo-blanco.png" alt="AADESU" width="120" height="46"></a>
        <button class="boton-menu" type="button" aria-expanded="false" aria-controls="menu">Menú</button>
        <nav class="nav" id="menu" aria-label="Principal">${NAV.map(([h, t, k]) => `<a href="${h}"${k === actual ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
        <a class="btn chico contorno panel-link" href="admin/">Panel</a>
      </div></header>`;
    const bm = $(".boton-menu"), menu = $("#menu");
    bm.addEventListener("click", () => { const a = menu.classList.toggle("abierto"); bm.setAttribute("aria-expanded", a); bm.textContent = a ? "Cerrar" : "Menú"; });
    // ticker con los ganadores más recientes
    try {
      const [res, pil, ev] = await Promise.all([db().listar("resultados", { filtro: { posicion: 1 } }), db().listar("pilotos"), db().listar("eventos", { orden: "fecha_inicio desc" })]);
      const P = Object.fromEntries(pil.map(p => [p.id, p])), E = Object.fromEntries(ev.map(e => [e.id, e]));
      const items = res.filter(r => E[r.evento_id]).sort((a, b) => (E[b.evento_id].fecha_inicio || "").localeCompare(E[a.evento_id].fecha_inicio || "")).slice(0, 14)
        .map(r => `<span>${esc(E[r.evento_id].nombre)} · ${esc(r.categoria)} · ${esc((P[r.piloto_id] || {}).nombre || r.piloto_id)}${r.tiempo ? `<b>${fmtTiempo(aCentesimas(r.tiempo))}</b>` : ""}</span>`).join("");
      $("#cinta").innerHTML = items + items; // duplicado para el bucle continuo
    } catch (e) { $("#cinta").textContent = "Asociación de Automovilismo Departamental Deportivo Sucre"; }
  }

  async function pintarPie() {
    const pie = $("#sitio-pie"); if (!pie) return;
    let redes = {}, contacto = {}, lema = "Somos historia, somos orgullo, somos departamental";
    try {
      const conf = Object.fromEntries((await db().listar("configuracion")).map(c => [c.clave, c.valor]));
      redes = conf.redes || {}; contacto = conf.contacto || {}; lema = (conf.lema || {}).texto || lema;
    } catch (e) {}
    const r = Object.entries(redes).filter(([, u]) => u).map(([k, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${k[0].toUpperCase() + k.slice(1)}</a></li>`).join("");
    pie.innerHTML = `<div class="franja-cuadros"></div><footer class="pie"><div class="envoltura">
      <div><img class="escudo" src="assets/img/logos/aadesu-escudo.png" alt="Escudo de AADESU" width="110" height="110" loading="lazy">
        <p class="lema">${esc(lema)}</p>
        <p class="texto-gris" style="margin-top:10px;font-size:14px">Asociación de Automovilismo Departamental Deportivo Sucre. Afiliada a la Federación Boliviana de Automovilismo Deportivo (FEBAD).</p></div>
      <div><h4>Explorar</h4><ul>${NAV.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join("")}</ul></div>
      <div><h4>Contacto</h4><ul>
        ${contacto.direccion ? `<li>${esc(contacto.direccion)}</li>` : ""}
        ${contacto.telefono ? `<li>Tel. ${esc(contacto.telefono)} · <a href="https://wa.me/591${esc(String(contacto.telefono).replace(/\D/g, ""))}" target="_blank" rel="noopener">WhatsApp</a></li>` : ""}
        ${contacto.correo ? `<li><a href="mailto:${esc(contacto.correo)}">${esc(contacto.correo)}</a></li>` : ""}
        ${r || `<li class="texto-gris">Las redes oficiales se configuran desde el panel.</li>`}
        <li style="margin-top:12px"><a href="admin/">Acceso del personal →</a></li></ul></div>
      <div class="legal"><span>© ${new Date().getFullYear()} AADESU · Sucre, Bolivia</span><span>Datos: prensa boliviana, eWRC-results y archivo AADESU · Fotos libres: Wikimedia Commons (créditos en Galería)</span></div>
    </div></footer>`;
  }

  /* ---------- semáforo de largada (una vez por sesión) ---------- */
  function semaforo() {
    let visto = false; try { visto = sessionStorage.getItem("aadesu-largada") === "1"; } catch (e) {}
    if (visto || reducido || document.body.dataset.intro !== "si") return Promise.resolve();
    try { sessionStorage.setItem("aadesu-largada", "1"); } catch (e) {}
    const el = document.createElement("div"); el.className = "semaforo"; el.setAttribute("role", "presentation");
    el.innerHTML = `<div class="rotulo rojo">Asociación de Automovilismo Departamental Deportivo Sucre</div>
      <div class="luces">${"<span class='luz'></span>".repeat(5)}</div><div class="texto" aria-live="polite">&nbsp;</div>
      <button class="btn chico contorno saltar" type="button">Saltar</button>`;
    document.body.appendChild(el);
    return new Promise(listo => {
      const luces = $$(".luz", el); const txt = $(".texto", el); let terminado = false;
      const fin = () => { if (terminado) return; terminado = true; el.classList.add("fuera"); setTimeout(() => el.remove(), 750); listo(); };
      $(".saltar", el).addEventListener("click", fin);
      luces.forEach((l, i) => setTimeout(() => l.classList.add("on"), 350 + i * 380));
      const apagar = 350 + 5 * 380 + 500 + Math.random() * 500;
      setTimeout(() => { luces.forEach(l => l.classList.remove("on")); txt.textContent = "¡Largada!"; }, apagar);
      setTimeout(fin, apagar + 650);
    });
  }

  /* ---------- transición de cuadros entre páginas ---------- */
  function cortina() {
    if (reducido) return;
    const c = document.createElement("div"); c.className = "cortina"; c.innerHTML = "<i></i><i></i><i></i>"; document.body.appendChild(c);
    document.addEventListener("click", e => {
      const a = e.target.closest("a[href]"); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || url.hash && url.pathname === location.pathname) return;
      e.preventDefault(); c.classList.add("entra"); setTimeout(() => { location.href = a.href; }, 360);
    });
    addEventListener("pageshow", () => c.classList.remove("entra"));
  }

  /* ---------- aparición al hacer scroll (todo visible si no hay JS) ---------- */
  function revelar(raiz = document) {
    if (reducido || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(ents => ents.forEach(en => { if (en.isIntersecting) { en.target.classList.remove("oculto"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
    $$(".revelar, .barrido", raiz).forEach((el, i) => {
      const r = el.getBoundingClientRect();
      if (r.top > innerHeight) { el.classList.add("oculto"); el.style.transitionDelay = (i % 4) * 70 + "ms"; io.observe(el); }
    });
  }

  /* ---------- cuentakilómetros ---------- */
  function cuentakilometros(raiz = document) {
    const correr = el => {
      const fin = parseFloat(el.dataset.valor); if (isNaN(fin)) return;
      if (reducido) { el.firstChild.textContent = fin.toLocaleString("es-BO"); return; }
      const dur = 1400, t0 = performance.now();
      const paso = t => { const k = Math.min(1, (t - t0) / dur); const v = Math.round(fin * (1 - Math.pow(1 - k, 4)));
        el.firstChild.textContent = v.toLocaleString("es-BO"); if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    };
    const els = $$("[data-valor]", raiz);
    if (!("IntersectionObserver" in window)) return els.forEach(correr);
    const io = new IntersectionObserver(ents => ents.forEach(en => { if (en.isIntersecting) { correr(en.target); io.unobserve(en.target); } }));
    els.forEach(el => io.observe(el));
  }

  /* ---------- cuenta regresiva con dígitos que voltean ---------- */
  function cuentaRegresiva(el, objetivoISO) {
    const objetivo = new Date(objetivoISO).getTime(); if (isNaN(objetivo)) return;
    const U = [["d", "Días"], ["h", "Horas"], ["m", "Min"], ["s", "Seg"]];
    el.innerHTML = U.map(([k, l], i) => `${i ? '<span class="sep">:</span>' : ""}<div class="u"><div class="digitos" data-u="${k}"><span class="d">0</span><span class="d">0</span></div><span class="lbl">${l}</span></div>`).join("");
    const previo = {};
    const tic = () => {
      let r = Math.max(0, objetivo - Date.now());
      const v = { d: Math.floor(r / 864e5), h: Math.floor(r % 864e5 / 36e5), m: Math.floor(r % 36e5 / 6e4), s: Math.floor(r % 6e4 / 1e3) };
      for (const [k] of U) {
        const txt = String(v[k]).padStart(2, "0"); const cont = $(`[data-u="${k}"]`, el);
        while (cont.children.length < txt.length) cont.insertAdjacentHTML("afterbegin", '<span class="d">0</span>');
        [...cont.children].forEach((d, i) => { const c = txt[i]; if (d.textContent !== c) { d.textContent = c; if (previo[k] != null && !reducido) { d.classList.remove("cambia"); void d.offsetWidth; d.classList.add("cambia"); } } });
        previo[k] = txt;
      }
      if (r === 0) { el.classList.add("largada"); return; }
      setTimeout(tic, 1000 - (Date.now() % 1000));
    };
    tic();
  }

  /* ---------- líneas de velocidad ---------- */
  function lineasVelocidad(cont, n = 10) {
    if (reducido) return; const v = document.createElement("div"); v.className = "velocidad";
    for (let i = 0; i < n; i++) { const l = document.createElement("i"); l.style.cssText = `top:${Math.random() * 100}%;width:${10 + Math.random() * 25}vw;animation-duration:${1.2 + Math.random() * 2.4}s;animation-delay:${-Math.random() * 3}s;opacity:${.2 + Math.random() * .5}`; v.appendChild(l); }
    cont.appendChild(v);
  }

  /* ---------- velocímetro ligado al scroll ---------- */
  function velocimetro(svg) {
    const aguja = svg.querySelector(".aguja"); const lect = svg.querySelector(".lectura");
    const mover = () => {
      const max = document.documentElement.scrollHeight - innerHeight; const k = max > 0 ? scrollY / max : 0;
      aguja.style.transform = `rotate(${-120 + k * 240}deg)`; if (lect) lect.textContent = String(Math.round(k * 220)).padStart(3, "0");
    };
    addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true }); mover();
  }
  const SVG_VELOCIMETRO = (() => {
    let marcas = "";
    for (let i = 0; i <= 22; i++) {
      const a = (-210 + i * (240 / 22)) * Math.PI / 180, r1 = i % 2 ? 160 : 150, r2 = 172;
      const col = i > 15 ? "#E30B17" : "#F3F3EF";
      marcas += `<line x1="${200 + r1 * Math.cos(a)}" y1="${200 + r1 * Math.sin(a)}" x2="${200 + r2 * Math.cos(a)}" y2="${200 + r2 * Math.sin(a)}" stroke="${col}" stroke-width="${i % 2 ? 3 : 6}"/>`;
      if (i % 4 === 0) marcas += `<text x="${200 + 128 * Math.cos(a)}" y="${205 + 128 * Math.sin(a)}" text-anchor="middle">${i * 10}</text>`;
    }
    return `<svg class="velocimetro" viewBox="0 0 400 330" role="img" aria-label="Velocímetro: avanza a medida que recorres la página">
      <path d="M 50.9 286 A 172 172 0 1 1 349.1 286" fill="none" stroke="#2D2F38" stroke-width="18"/>
      <path d="M 340 100 A 172 172 0 0 1 349.1 286" fill="none" stroke="#E30B17" stroke-width="18"/>
      ${marcas}
      <g class="aguja"><polygon points="196,200 204,200 201,50 199,50" fill="#F3F3EF"/><circle cx="200" cy="200" r="16" fill="#E30B17"/></g>
      <text class="lectura" x="200" y="262" text-anchor="middle" style="font-size:44px;fill:#F3F3EF">000</text>
      <text x="200" y="290" text-anchor="middle" style="letter-spacing:.3em">KM/H</text></svg>`;
  })();

  /* ---------- visor de fotos ---------- */
  function visor(items) {
    let v = $("#visor");
    if (!v) {
      v = document.createElement("div"); v.id = "visor"; v.className = "visor"; v.hidden = true; v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true");
      v.innerHTML = `<button class="btn chico cerrar" type="button">Cerrar</button><button class="btn chico contorno ant" type="button" aria-label="Anterior">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="btn chico contorno sig" type="button" aria-label="Siguiente">›</button>`;
      document.body.appendChild(v);
    }
    let i = 0;
    const ver = k => { i = (k + items.length) % items.length; const it = items[i]; $("img", v).src = it.url; $("img", v).alt = it.titulo || ""; $("figcaption", v).innerHTML = `<b>${esc(it.titulo || "")}</b>${it.credito ? " · " + esc(it.credito) : ""}`; };
    $(".cerrar", v).onclick = () => (v.hidden = true);
    $(".ant", v).onclick = () => ver(i - 1); $(".sig", v).onclick = () => ver(i + 1);
    v.onclick = e => { if (e.target === v) v.hidden = true; };
    document.onkeydown = e => { if (v.hidden) return; if (e.key === "Escape") v.hidden = true; if (e.key === "ArrowLeft") ver(i - 1); if (e.key === "ArrowRight") ver(i + 1); };
    return k => { ver(k); v.hidden = false; $(".cerrar", v).focus(); };
  }

  async function iniciar() {
    await Promise.all([pintarCabecera(), pintarPie()]);
    cortina();
    await semaforo();
  }
  function listo(fn) { const go = () => iniciar().then(fn).then(() => { revelar(); cuentakilometros(); }).catch(e => { console.error(e); const m = $("#contenido"); if (m) m.insertAdjacentHTML("afterbegin", `<div class="envoltura"><p class="aviso" style="margin-top:24px">No se pudieron cargar los datos: ${esc(e.message)}</p></div>`); });
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", go) : go(); }

  A.sitio = { esc, $, $$, fechaCorta, fechaLarga, partesFecha, aCentesimas, fmtTiempo, fmtDif, partirNombre, colorDep, param, fotoPiloto,
    tarjetaPiloto, tarjetaEvento, tarjetaNoticia, tablaTiempos, cuentaRegresiva, lineasVelocidad, velocimetro, SVG_VELOCIMETRO, visor,
    revelar, cuentakilometros, listo, CASCO };
})();
