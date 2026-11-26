/* =====================================================================
   AADESU · Capa de datos
   Misma interfaz para dos orígenes:
     - Supabase (cuando config.js tiene URL y clave)
     - Local (datos-semilla.js + cambios guardados en este navegador)
   Uso:  const pilotos = await AADESU.db.listar("pilotos", { orden: "nombre" });
   ===================================================================== */
(function () {
  const CFG = window.AADESU_CONFIG || {};
  const conSupabase = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase);
  const CON_ESTADO = ["pilotos", "eventos", "noticias", "hitos", "galeria"];
  const IDENTIDAD = ["historial_piloto", "resultados", "inscripciones", "campeones", "hitos", "presidentes", "galeria", "auspiciadores", "propuestas", "cambios"];
  const CLAVE = { configuracion: "clave", piloto_fuentes: null };

  /* ---------------- Origen LOCAL ---------------- */
  const LS = "aadesu-demo-v1";
  function cargarLocal() {
    let guardado = null;
    try { guardado = JSON.parse(localStorage.getItem(LS) || "null"); } catch (e) {}
    const base = JSON.parse(JSON.stringify(window.AADESU_SEMILLA || {}));
    IDENTIDAD.forEach(t => { base[t] = base[t] || []; base[t].forEach((f, i) => { if (f.id == null) f.id = i + 1; }); });
    base.propuestas = base.propuestas || []; base.cambios = base.cambios || []; base.perfiles = base.perfiles || [];
    if (guardado && guardado.tablas) Object.assign(base, guardado.tablas);
    return base;
  }
  let L = null;
  const local = () => (L = L || cargarLocal());
  function persistir(tabla) {
    try {
      const g = JSON.parse(localStorage.getItem(LS) || '{"tablas":{}}');
      g.tablas[tabla] = L[tabla];
      localStorage.setItem(LS, JSON.stringify(g));
    } catch (e) { console.warn("No se pudo guardar en este navegador:", e); }
  }
  const sesionLocal = () => { try { return JSON.parse(sessionStorage.getItem("aadesu-demo-sesion") || "null"); } catch (e) { return null; } };

  function aplicarFiltro(filas, o) {
    let r = filas.slice();
    if (o.filtro) for (const [k, v] of Object.entries(o.filtro)) r = r.filter(f => Array.isArray(v) ? v.includes(f[k]) : f[k] === v);
    if (o.publicado !== false && CON_ESTADO.includes(o.tabla)) r = r.filter(f => f.estado === "publicado");
    if (o.orden) {
      const [col, dir] = o.orden.split(" ");
      r.sort((a, b) => { const x = a[col], y = b[col]; const c = x == null ? 1 : y == null ? -1 : (x > y ? 1 : x < y ? -1 : 0); return dir === "desc" ? -c : c; });
    }
    if (o.limite) r = r.slice(0, o.limite);
    return r;
  }
  const claveDe = t => (t in CLAVE ? CLAVE[t] : "id");

  const origenLocal = {
    modo: "local",
    async listar(tabla, o = {}) { return aplicarFiltro(local()[tabla] || [], Object.assign({ tabla }, o)); },
    async obtener(tabla, id) { const k = claveDe(tabla); return (local()[tabla] || []).find(f => String(f[k]) === String(id)) || null; },
    async guardar(tabla, fila) {
      const db = local(); db[tabla] = db[tabla] || []; const k = claveDe(tabla); const s = sesionLocal();
      if (CON_ESTADO.includes(tabla) && s && s.rol !== "admin" && !["borrador", "pendiente"].includes(fila.estado)) fila.estado = "pendiente";
      if (IDENTIDAD.includes(tabla) && fila.id == null) fila.id = Math.max(0, ...db[tabla].map(f => +f.id || 0)) + 1;
      const i = db[tabla].findIndex(f => String(f[k]) === String(fila[k]));
      if (i >= 0) db[tabla][i] = Object.assign({}, db[tabla][i], fila); else db[tabla].push(Object.assign({ creado_por: s && s.id }, fila));
      db.cambios.push({ id: db.cambios.length + 1, tabla, registro_id: String(fila[k]), accion: i >= 0 ? "update" : "insert", usuario: s && s.correo, en: new Date().toISOString() });
      persistir(tabla); persistir("cambios");
      return db[tabla][i >= 0 ? i : db[tabla].length - 1];
    },
    async borrar(tabla, id) {
      const db = local(); const k = claveDe(tabla);
      db[tabla] = (db[tabla] || []).filter(f => String(f[k]) !== String(id));
      db.cambios.push({ id: db.cambios.length + 1, tabla, registro_id: String(id), accion: "delete", usuario: (sesionLocal() || {}).correo, en: new Date().toISOString() });
      persistir(tabla); persistir("cambios");
    },
    async reemplazarHijos(tabla, col, valor, filas) {
      const db = local(); db[tabla] = (db[tabla] || []).filter(f => f[col] !== valor);
      let n = Math.max(0, ...db[tabla].map(f => +f.id || 0));
      filas.forEach(f => db[tabla].push(Object.assign({ id: ++n }, f, { [col]: valor }))); persistir(tabla);
    },
    async subirFoto(archivo) {
      // en demostración la foto se guarda reducida dentro del navegador
      return await reducirImagen(archivo, 900, .8);
    },
    async proponer(tabla, registro_id, datos, comentario) {
      const s = sesionLocal(); return origenLocal.guardar("propuestas", { tabla, registro_id, datos, comentario, estado: "pendiente", autor: s && s.correo, creado_en: new Date().toISOString() });
    },
    async aprobar(id) {
      const p = await origenLocal.obtener("propuestas", id); if (!p) return;
      const { historial, ...resto } = p.datos;
      await origenLocal.guardar(p.tabla, Object.assign({ id: p.registro_id }, resto));
      if (historial) await origenLocal.reemplazarHijos("historial_piloto", "piloto_id", p.registro_id, historial);
      await origenLocal.guardar("propuestas", { id, estado: "aprobada", revisado_en: new Date().toISOString() });
    },
    async rechazar(id, motivo) { await origenLocal.guardar("propuestas", { id, estado: "rechazada", comentario: motivo || "Rechazada" }); },
    async entrar(correo, _clave, rol) {
      const s = { id: "demo-" + rol, correo, nombre: correo.split("@")[0], rol: rol || "admin", activo: true };
      sessionStorage.setItem("aadesu-demo-sesion", JSON.stringify(s)); return s;
    },
    async salir() { sessionStorage.removeItem("aadesu-demo-sesion"); },
    async usuario() { return sesionLocal(); },
    suscribirResultados() { return () => {}; },
    reiniciarDemo() { localStorage.removeItem(LS); L = null; },
  };

  /* ---------------- Origen SUPABASE ---------------- */
  let sb = null;
  const cliente = () => (sb = sb || window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY));
  const err = (r) => { if (r.error) throw new Error(traducirError(r.error.message)); return r.data; };
  function traducirError(m) {
    if (/row-level security|permission denied/i.test(m)) return "No tienes permiso para esta acción. Pide a la administración central que revise tu rol.";
    if (/Invalid login/i.test(m)) return "Correo o contraseña incorrectos.";
    if (/duplicate key/i.test(m)) return "Ya existe un registro con ese identificador. Cambia el identificador (slug).";
    return m;
  }

  const origenSupabase = {
    modo: "supabase",
    async listar(tabla, o = {}) {
      let q = cliente().from(tabla).select("*");
      // el sitio público muestra solo lo publicado aunque el personal haya iniciado sesión
      if (o.publicado !== false && CON_ESTADO.includes(tabla)) q = q.eq("estado", "publicado");
      if (o.filtro) for (const [k, v] of Object.entries(o.filtro)) q = Array.isArray(v) ? q.in(k, v) : q.eq(k, v);
      if (o.orden) { const [col, dir] = o.orden.split(" "); q = q.order(col, { ascending: dir !== "desc", nullsFirst: false }); }
      if (o.limite) q = q.limit(o.limite);
      return err(await q);
    },
    async obtener(tabla, id) { return err(await cliente().from(tabla).select("*").eq(claveDe(tabla), id).maybeSingle()); },
    async guardar(tabla, fila) {
      const k = claveDe(tabla);
      const limpio = Object.assign({}, fila); ["creado_en", "actualizado_en", "creado_por"].forEach(c => delete limpio[c]);
      const valor = limpio[k];
      // actualizar si ya existe; crear si no (los id automáticos no se envían al crear)
      const existe = valor != null && (await cliente().from(tabla).select(k).eq(k, valor).maybeSingle()).data;
      if (existe) { const cambios = Object.assign({}, limpio); delete cambios[k]; return err(await cliente().from(tabla).update(cambios).eq(k, valor).select().single()); }
      if (IDENTIDAD.includes(tabla)) delete limpio.id;
      return err(await cliente().from(tabla).insert(limpio).select().single());
    },
    async borrar(tabla, id) { err(await cliente().from(tabla).delete().eq(claveDe(tabla), id)); },
    async reemplazarHijos(tabla, col, valor, filas) {
      err(await cliente().from(tabla).delete().eq(col, valor));
      if (filas.length) err(await cliente().from(tabla).insert(filas.map(f => { const x = Object.assign({}, f, { [col]: valor }); delete x.id; return x; })));
    },
    async subirFoto(archivo, carpeta = "subidas") {
      const blob = await reducirImagen(archivo, 1800, .85, true);
      const ruta = `${carpeta}/${Date.now()}-${archivo.name.replace(/[^a-z0-9.\-]/gi, "_").toLowerCase()}`;
      err(await cliente().storage.from(CFG.BUCKET_FOTOS || "medios").upload(ruta, blob, { contentType: blob.type, upsert: false }));
      return cliente().storage.from(CFG.BUCKET_FOTOS || "medios").getPublicUrl(ruta).data.publicUrl;
    },
    async proponer(tabla, registro_id, datos, comentario) {
      const u = await origenSupabase.usuario();
      return err(await cliente().from("propuestas").insert({ tabla, registro_id, datos, comentario, autor: u && u.id }).select().single());
    },
    async aprobar(id) { err(await cliente().rpc("aprobar_propuesta", { p_id: id })); },
    async rechazar(id, motivo) { err(await cliente().rpc("rechazar_propuesta", { p_id: id, p_motivo: motivo || null })); },
    async entrar(correo, clave) {
      err(await cliente().auth.signInWithPassword({ email: correo, password: clave }));
      const u = await origenSupabase.usuario();
      if (!u) { await cliente().auth.signOut(); throw new Error("Tu usuario existe pero la administración central aún no lo activó."); }
      return u;
    },
    async salir() { await cliente().auth.signOut(); },
    async usuario() {
      const { data } = await cliente().auth.getUser(); if (!data || !data.user) return null;
      const p = (await cliente().from("perfiles").select("*").eq("id", data.user.id).maybeSingle()).data;
      return p && p.activo ? p : null;
    },
    suscribirResultados(eventoId, cb) {
      const canal = cliente().channel("tiempos-" + eventoId)
        .on("postgres_changes", { event: "*", schema: "public", table: "resultados", filter: `evento_id=eq.${eventoId}` }, cb).subscribe();
      return () => cliente().removeChannel(canal);
    },
  };

  /* ---------------- utilidades ---------------- */
  function reducirImagen(archivo, max, calidad, comoBlob) {
    return new Promise((ok, mal) => {
      if (!/^image\//.test(archivo.type)) return mal(new Error("El archivo no es una imagen (usa JPG, PNG o WEBP)."));
      const img = new Image(); const url = URL.createObjectURL(archivo);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        if (comoBlob) c.toBlob(b => ok(b), "image/jpeg", calidad); else ok(c.toDataURL("image/jpeg", calidad));
      };
      img.onerror = () => mal(new Error("No se pudo leer la imagen."));
      img.src = url;
    });
  }

  window.AADESU = window.AADESU || {};
  window.AADESU.db = conSupabase ? origenSupabase : origenLocal;
  window.AADESU.db.esDemo = !conSupabase;
})();
