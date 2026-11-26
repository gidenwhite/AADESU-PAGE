# Sitio web de AADESU

Sitio oficial de la **Asociación de Automovilismo Departamental Deportivo Sucre** con panel de administración para el personal.

- **Sitio público:** inicio, historia, Circuito Oscar Crespo, calendario, competencias, pilotos (80 fichas), tiempos, campeones, galería y noticias.
- **Panel (`/admin`):** entrada con correo y contraseña. Hay tres roles: central, editor y cronometrista.
- **Base de datos:** Supabase. Mientras no se conecte, todo funciona en **modo demostración** con los datos incluidos.

---

## 1. Estructura

```
aadesu-web/
├─ index.html            Inicio (semáforo de largada, cuenta regresiva, velocímetro)
├─ historia.html         Línea de tiempo 1959-2026 y presidentes
├─ circuito.html         Circuito Oscar Crespo: ganadores por edición y récords
├─ calendario.html       Todas las competencias con filtros
├─ evento.html?id=…      Ficha de una competencia: inscritos, tiempos, galería
├─ pilotos.html          Grilla de pilotos y navegantes con filtros
├─ piloto.html?id=…      Ficha: foto, dorsal, historial, tiempos, fotos, fuentes
├─ tiempos.html          Pantalla de cronometraje (en vivo con Supabase)
├─ campeones.html        Campeones por temporada
├─ galeria.html          Fotos y afiches con créditos
├─ noticias.html         AADESU Informa (lista y detalle ?id=…)
├─ admin/index.html      Panel de administración
├─ assets/
│  ├─ css/aadesu.css     Diseño del sitio (colores, tipografía, animaciones)
│  ├─ css/admin.css      Diseño del panel
│  ├─ js/config.js       ← AQUÍ van la URL y la clave pública de Supabase
│  ├─ js/datos.js        Capa de datos (Supabase o modo demostración)
│  ├─ js/datos-semilla.js  Datos iniciales (generado, no editar a mano)
│  ├─ js/sitio.js        Cabecera, pie y animaciones compartidas
│  ├─ js/admin.js        Lógica del panel
│  ├─ js/paginas/        Código de la portada y de la pantalla de tiempos
│  └─ img/               logos/ · pilotos/ · afiches/ · fotos/
├─ supabase/
│  ├─ 01_esquema.sql         Tablas
│  ├─ 02_seguridad.sql       Roles, permisos, aprobaciones, almacén de fotos, tiempo real
│  └─ 03_datos_iniciales.sql Pilotos, eventos, resultados, historia, noticias…
└─ _tools/               Scripts que generaron datos e imágenes (no se publican)
```

## 2. Verlo en tu computadora

Abre una terminal en esta carpeta y ejecuta:

```bash
python -m http.server 8000
```

Luego entra a <http://localhost:8000>. En VS Code también puedes usar la extensión **Live Server**.

**Panel en modo demostración:** entra a <http://localhost:8000/admin/> con cualquier correo y elige el rol. Los cambios se guardan solo en ese navegador. Como central, puedes restablecerlos desde el Inicio del panel.

## 3. Conectar Supabase (cuando estés listo)

1. Crea un proyecto en <https://supabase.com> (región sugerida: São Paulo).
2. Ve a **SQL Editor** y ejecuta, **en este orden**, el contenido de:
   1. `supabase/01_esquema.sql`
   2. `supabase/02_seguridad.sql`
   3. `supabase/03_datos_iniciales.sql`
3. **Crea el primer usuario (la central):** entra a **Authentication → Users → Add user**, escribe correo y contraseña y marca *Auto Confirm User*. Después, en el SQL Editor:
   ```sql
   update public.perfiles set rol = 'admin', activo = true, nombre = 'Central AADESU'
   where correo = 'tu-correo@ejemplo.com';
   ```
4. Ve a **Project Settings → API** y copia en `assets/js/config.js`:
   - `Project URL` → `SUPABASE_URL`
   - `anon public` → `SUPABASE_ANON_KEY`

   ⚠️ **Nunca** pongas la clave `service_role` en el código. La clave `anon` es pública y la protegen las reglas de `02_seguridad.sql`.
5. Recarga el sitio. El aviso de "Demostración" desaparece y el panel pide contraseña real.

### Dar acceso al personal
1. Supabase → **Authentication → Users → Add user** (correo + contraseña, *Auto Confirm*).
2. Panel → **Usuarios**: la persona aparece *inactiva*. Elige su rol, márcala activa y guarda.

| Rol | Puede |
|---|---|
| **Central** (`admin`) | Todo: publicar, aprobar o rechazar, editar campeones, auspiciadores, configuración y usuarios, y ver el historial de cambios. |
| **Editor** | Crear y corregir pilotos, competencias, noticias, fotos e historia. Lo nuevo queda **pendiente**. Si cambia algo ya publicado, se envía como **propuesta** a la central. |
| **Cronometrista** | Cargar inscripciones y tiempos. Si la competencia está *En curso*, el público ve los tiempos **en vivo** en `tiempos.html`. |

Estos permisos los aplica la base de datos (Row Level Security), no solo la página.

## 4. Subir a GitHub y publicar

```bash
git init
git add .
git commit -m "Sitio AADESU"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/aadesu-web.git
git push -u origin main
```

Luego, en GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root)**. El sitio queda en `https://TU-USUARIO.github.io/aadesu-web/`. También funciona en Vercel o Netlify sin configurar nada, porque es un sitio estático.

Dominio propio (por ejemplo `aadesu.bo`): Settings → Pages → Custom domain.

## 5. Cómo se usa el panel

- **Fichas sin foto:** Panel → Inicio → "Fichas sin foto" lleva a la lista filtrada. Al abrir una ficha, usa **Subir foto** (se reduce automáticamente).
- **Próxima carrera de la portada:** Panel → Configuración (competencia y hora de largada para la cuenta regresiva).
- **Redes sociales y contacto:** Panel → Configuración. Aparecen en el pie de todas las páginas.
- **Día de carrera:** marca la competencia como *En curso* (Competencias → editar → Situación). El cronometrista carga los tiempos en Cargar tiempos. **Ordenar por tiempo** calcula las posiciones.

## 6. Datos y fotos

- **Fuentes:** prensa boliviana (Correo del Sur, El Deber, Los Tiempos, Visión 360, Diez, La Patria, El Diario, Podio.bo), eWRC-results, el dossier de AADESU y sus afiches oficiales. Cada ficha lista sus fuentes.
- **Fichas "Por confirmar":** tienen fuentes en conflicto o datos incompletos. Conviene revisarlas con la directiva.
- **Fotos de Wikimedia Commons:** Sucre, Jaguar E-Type, Marco Bulacia y Dakar. Tienen licencia libre (CC BY, CC BY-SA, CC0) y el crédito se muestra en la galería. El detalle está en `assets/img/fotos/creditos-commons.json`.
- **Afiches y fotos de AADESU:** son material de la asociación y de "A Todo Gas Photography". Antes de publicar, confirma que tienes su permiso.
- **"By Mikitun":** la imagen del auto negro "SUCRE" con público es una **recreación artística** y está rotulada como tal. La foto del cartel "Circuito Oscar Crespo" es de época, restaurada.
- **Regenerar los datos iniciales:** solo antes de conectar Supabase. Edita `_tools/construir-datos.js` y ejecuta `node _tools/construir-datos.js`. Una vez conectada la base, todo se edita desde el panel.

## 7. Diseño

- **Colores:** los del logo oficial. Rojo AADESU, negro, blanco, la bandera a cuadros y la franja tricolor como acento.
- **Tipografías (Google Fonts):**
  - *Barlow Condensed* cursiva negra para titulares, como los afiches de rally.
  - *Chakra Petch* para rótulos de estilo técnico.
  - *Share Tech Mono* para tiempos y dorsales.
  - *Barlow* para el texto.
- **Animaciones:**
  - Semáforo de largada de cinco luces al entrar.
  - Cuenta regresiva con dígitos que voltean.
  - Velocímetro que sigue el scroll.
  - Cortina de cuadros entre páginas.
  - Cifras tipo cuentakilómetros.
  - Líneas de velocidad y grano de película.
  - Todo se desactiva si el visitante pide menos movimiento en su sistema.
