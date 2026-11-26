/* Portada */
AADESU.sitio.listo(async () => {
  const S = AADESU.sitio, db = AADESU.db, { esc, $ } = S;
  const [conf, eventos, pilotos, resultados, noticias, galeria, ausp] = await Promise.all([
    db.listar("configuracion"), db.listar("eventos", { orden: "fecha_inicio desc" }), db.listar("pilotos"),
    db.listar("resultados"), db.listar("noticias", { orden: "fecha desc", limite: 3 }), db.listar("galeria", { orden: "orden" }),
    db.listar("auspiciadores", { orden: "orden" })]);
  const C = Object.fromEntries(conf.map(c => [c.clave, c.valor]));
  const P = Object.fromEntries(pilotos.map(p => [p.id, p]));

  /* próxima competencia + cuenta regresiva */
  const prox = C.proxima_carrera || {};
  const ev = eventos.find(e => e.id === prox.evento_id) || eventos.filter(e => e.situacion === "proximo").sort((a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio))[0];
  if (ev) {
    const f = S.partesFecha(ev.fecha_inicio);
    $("#proxima").innerHTML = `<div class="fecha"><span class="dia">${f.d}</span><span class="mes">${f.m} ${f.y}</span></div>
      <div class="info"><span class="rotulo rojo">Próxima competencia · ${esc(ev.edicion || "")}</span>
      <h3><a href="evento.html?id=${encodeURIComponent(ev.id)}" style="text-decoration:none">${esc(ev.nombre)}</a></h3>
      <span class="texto-gris" style="font-size:15px">${esc(ev.lugar || "")} · ${esc(ev.fecha_texto || "")}</span>
      <div class="cuenta" id="cuenta"></div></div>`;
    S.cuentaRegresiva($("#cuenta"), prox.largada || ev.fecha_inicio + "T08:00:00-04:00");
  }
  $("#n-pilotos").dataset.valor = pilotos.length; $("#n-pilotos").textContent = pilotos.length;

  /* velocímetro */
  $("#velocimetro").innerHTML = S.SVG_VELOCIMETRO; S.velocimetro($("#velocimetro svg"));

  /* calendario: próximos primero, luego los más recientes */
  const proximos = eventos.filter(e => e.situacion !== "finalizado").sort((a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio));
  const recientes = eventos.filter(e => e.situacion === "finalizado" && /AADESU/.test(e.organizador || ""));
  $("#eventos").innerHTML = [...proximos.filter(e => /AADESU/.test(e.organizador || "")), ...recientes].slice(0, 4).map(S.tarjetaEvento).join("");

  /* podio del último evento AADESU con tiempos */
  const conTiempo = eventos.filter(e => resultados.some(r => r.evento_id === e.id && r.tiempo));
  const ult = conTiempo[0];
  if (ult) {
    const filasEv = resultados.filter(r => r.evento_id === ult.id);
    const cat = filasEv.some(r => r.categoria === "RC2") ? "RC2" : filasEv[0].categoria;
    const top = filasEv.filter(r => r.categoria === cat).sort((a, b) => a.posicion - b.posicion).slice(0, 3);
    $("#tiempos-rotulo").textContent = `${ult.nombre} · ${cat}`;
    $("#tiempos-titulo").textContent = "Podio " + cat;
    const orden = top.length === 3 ? [top[1], top[0], top[2]] : top;
    $("#podio").innerHTML = orden.map(r => { const p = P[r.piloto_id] || { nombre: r.piloto_id };
      return `<a class="lugar l${r.posicion} hud revelar" href="piloto.html?id=${encodeURIComponent(r.piloto_id)}"><span class="n">${r.posicion}</span>
        <span class="rotulo">${esc(p.departamento || "")}</span><b>${esc(p.nombre)}</b><span class="t">${r.tiempo ? S.fmtTiempo(S.aCentesimas(r.tiempo)) : "—"}</span></a>`; }).join("");
  }

  /* pilotos: primero los que tienen foto, luego campeones recientes */
  const prioridad = p => (p.foto_url ? 3 : 0) + (p.foto_accion_url ? 2 : 0) + (p.departamento === "Chuquisaca" ? 1 : 0);
  $("#pilotos").innerHTML = pilotos.filter(p => p.rol !== "Leyenda").sort((a, b) => prioridad(b) - prioridad(a)).slice(0, 8).map(S.tarjetaPiloto).join("");

  $("#noticias").innerHTML = noticias.map(S.tarjetaNoticia).join("");

  const fotos = galeria.filter(g => /accion|afiches\/(icla|campeones|mosoj-llajta-2026-faltan)|epoca|plaza/.test(g.url)).slice(0, 6);
  $("#tira").innerHTML = fotos.map(g => `<a href="galeria.html" title="${esc(g.titulo)}"><img src="${esc(g.url)}" alt="${esc(g.titulo)}" loading="lazy"></a>`).join("");

  $("#auspiciadores").innerHTML = ausp.map(a => {
    const dentro = a.logo_url ? `<img src="${esc(a.logo_url)}" alt="${esc(a.nombre)}" loading="lazy">` : esc(a.nombre);
    return a.url ? `<a class="marca-ausp ${a.nivel}" href="${esc(a.url)}" target="_blank" rel="noopener">${dentro}</a>` : `<div class="marca-ausp ${a.nivel}">${dentro}</div>`;
  }).join("");

  S.lineasVelocidad($("#heroe"), 12);
});
