/* Pantalla de tiempos (antes "PARCIAL") */
AADESU.sitio.listo(async () => {
  const S = AADESU.sitio, db = AADESU.db, { esc, $ } = S;
  const [eventosTodos, pil] = await Promise.all([db.listar("eventos", { orden: "fecha_inicio desc" }), db.listar("pilotos")]);
  const P = Object.fromEntries(pil.map(p => [p.id, p]));
  let resultados = await db.listar("resultados");
  // competencias con tiempos, más las de AADESU en curso (para cronometrar en vivo)
  const eventos = eventosTodos.filter(e => resultados.some(r => r.evento_id === e.id) || (e.situacion === "en_curso" && /AADESU/.test(e.organizador || "")));
  let ev = eventos.find(e => e.id === S.param("evento")) || eventos.find(e => e.situacion === "en_curso" && resultados.some(r => r.evento_id === e.id)) || eventos[0];
  let cat = null, desuscribir = () => {};

  $("#sel-ev").innerHTML = eventos.map(e => `<option value="${e.id}">${esc(e.nombre)}</option>`).join("");
  $("#sel-ev").addEventListener("change", () => { ev = eventos.find(e => e.id === $("#sel-ev").value); cat = null; pintarEvento(); });

  function pintarEvento() {
    $("#sel-ev").value = ev.id;
    history.replaceState(null, "", "?evento=" + encodeURIComponent(ev.id));
    $("#ev-rotulo").textContent = `${ev.tipo || ""} · ${ev.edicion || ""} · ${ev.fecha_texto || ""}`;
    $("#ev-titulo").textContent = ev.nombre;
    $("#ev-meta").textContent = [ev.lugar, ev.nota].filter(Boolean).join(". ");
    const filas = resultados.filter(r => r.evento_id === ev.id);
    let mejor = null;
    filas.forEach(r => { const t = S.aCentesimas(r.tiempo); if (t != null && r.categoria !== "Clasificación" && (!mejor || t < mejor.t)) mejor = { t, r }; });
    $("#mejor").textContent = mejor ? S.fmtTiempo(mejor.t) : "--'--\"--";
    $("#mejor-quien").textContent = mejor ? `Mejor tiempo · ${(P[mejor.r.piloto_id] || {}).nombre || ""} (${mejor.r.categoria})` : "Sin tiempos publicados";
    const cats = [...new Set(filas.map(r => r.categoria))];
    if (!cat || !cats.includes(cat)) cat = cats[0];
    $("#cats").innerHTML = cats.map(c => `<button class="pestana" role="tab" type="button" aria-selected="${c === cat}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
    pintarCategoria();
    // tiempos en vivo (solo con Supabase y si la competencia está en curso)
    desuscribir();
    const enVivo = !db.esDemo && ev.situacion === "en_curso";
    $("#vivo").className = "vivo" + (enVivo ? " on" : ""); $("#vivo").textContent = enVivo ? "En vivo" : "Resultados publicados";
    if (enVivo) desuscribir = db.suscribirResultados(ev.id, async cambio => {
      resultados = await db.listar("resultados"); const idNuevo = cambio.new && cambio.new.id; pintarEvento();
      if (idNuevo) { const tr = document.querySelector(`[data-rid="${idNuevo}"]`); if (tr) tr.classList.add("nuevo"); }
    });
  }
  $("#cats").addEventListener("click", e => { const b = e.target.closest(".pestana"); if (!b) return; cat = b.dataset.c;
    document.querySelectorAll("#cats .pestana").forEach(x => x.setAttribute("aria-selected", x === b)); pintarCategoria(); });

  function pintarCategoria() {
    const filas = resultados.filter(r => r.evento_id === ev.id && r.categoria === cat).sort((a, b) => (a.posicion ?? 99) - (b.posicion ?? 99));
    $("#tabla").innerHTML = filas.length ? S.tablaTiempos(filas, P) : `<p class="texto-gris">Aún no hay tiempos en esta categoría.</p>`;
    // marca cada fila con su id para el destello en vivo
    document.querySelectorAll("#tabla tbody tr").forEach((tr, i) => { if (filas[i]) tr.dataset.rid = filas[i].id; });
    $("#nota").textContent = filas.some(r => !r.tiempo) ? "Las filas sin tiempo son posiciones confirmadas por la prensa cuyo tiempo no se publicó." : "Tiempo total de carrera. La barra muestra la distancia al ganador.";
  }
  if (ev) pintarEvento();

  /* ---------- simulador (datos ficticios) ---------- */
  const N = 8; let sim, t = 0, raf = null, ult = 0;
  const nuevoSim = () => Array.from({ length: N }, (_, i) => ({ n: "Auto " + (101 + i), sale: i * 3000, dura: 19400 + Math.floor(Math.random() * 1800) }));
  const fin = () => sim[N - 1].sale + sim[N - 1].dura;
  function pintarSim() {
    const filas = sim.map(c => { const e = t - c.sale; return Object.assign({}, c, { e, st: e < 0 ? "Por largar" : e < c.dura ? "En tramo" : "Llegó", tt: e >= c.dura ? c.dura : null }); });
    const lleg = filas.filter(f => f.tt != null).sort((a, b) => a.tt - b.tt), resto = filas.filter(f => f.tt == null);
    const lider = lleg[0] && lleg[0].tt, peor = Math.max(1, ...lleg.map(f => f.tt - lider));
    $("#sim").innerHTML = [...lleg, ...resto].map((f, i) => { const ok = f.tt != null;
      return `<tr class="${ok ? "p" + (i + 1) : ""}"><td class="pos">${ok ? i + 1 : ""}</td><td><b>${f.n}</b></td>
        <td><span class="estado ${f.st === "En tramo" ? "run" : ok ? "fin" : ""}">${f.st}</span></td>
        <td class="t">${ok ? S.fmtTiempo(f.tt) : f.st === "En tramo" ? `<span class="texto-gris">${S.fmtTiempo(f.e)}</span>` : ""}</td>
        <td class="dif">${ok ? S.fmtDif(f.tt - lider) : ""}</td>
        <td class="brecha">${ok ? `<i><b style="width:${Math.max(4, (1 - (f.tt - lider) / peor) * 100)}%"></b></i>` : ""}</td></tr>`; }).join("");
    $("#reloj").textContent = S.fmtTiempo(Math.max(0, t));
  }
  function tic(ts) { if (!ult) ult = ts; t += Math.round((ts - ult) / 10) * 10; ult = ts; pintarSim();
    if (t < fin()) raf = requestAnimationFrame(tic); else { raf = null; $("#sim-largar").textContent = "Largar tramo"; } }
  $("#sim-largar").addEventListener("click", () => {
    if (raf) { cancelAnimationFrame(raf); raf = null; $("#sim-largar").textContent = "Continuar"; return; }
    if (t >= fin()) { sim = nuevoSim(); t = 0; }
    ult = 0; $("#sim-largar").textContent = "Pausar"; raf = requestAnimationFrame(tic);
  });
  $("#sim-reiniciar").addEventListener("click", () => { if (raf) cancelAnimationFrame(raf); raf = null; sim = nuevoSim(); t = 0; $("#sim-largar").textContent = "Largar tramo"; pintarSim(); });
  sim = nuevoSim(); t = sim[4].sale + sim[4].dura + 500; pintarSim();
});
