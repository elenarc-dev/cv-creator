---
name: Editar y crear CVs
description: >
  Crear, editar, importar y validar CVs y perfiles en la app cv-creator: el modelo
  Profile, el workspace.json de la app, versiones de CV, plantillas y contenido
  multilingüe. Usar cuando se pida crear o modificar datos de un CV (experiencia,
  proyectos, tecnologías, certificaciones, idiomas...), generar una versión de CV
  para una oferta, importar un CV externo (JSON o Markdown) o editar directamente
  el perfil guardado por la aplicación.
---

# Editar y crear CVs en cv-creator

## Modelo base

- Un único `Profile` raíz (Zod) guarda todo: datos personales, experiencias,
  proyectos, formación, tecnologías (`skills`), idiomas, certificaciones, logros,
  ofertas y versiones de CV. Fuente de verdad: `src/lib/domain/schema.ts`.
- **Los datos no se duplican**: cada `CvVersion` referencia elementos por `id`
  (`selection`, `featured`, `overrides`, `summaryId`). Cambiar una entidad afecta
  a todas las versiones; para ajustar solo una versión usa sus `overrides`
  (solo permiten `text` y `description`, por idioma).
- Textos multilingües: `LocalizedString` (`{ "es": "...", "en": "..." }`) y
  `LocalizedList` (`{ "es": ["..."] }`). El idioma que renderiza una versión es
  su `lang`.
- Lista completa de entidades, campos y enums: [references/modelo-datos.md](references/modelo-datos.md).

## Dónde vive el perfil

| Contenido | Ruta |
| --- | --- |
| Perfil activo | `<app data>/workspace.json` — Linux: `~/.local/share/com.elenarc.cv-creator/`, Windows: `%APPDATA%\com.elenarc.cv-creator\` |
| Perfil sin foto | `<app data>/workspace.safe.json` — misma carpeta; se regenera en cada guardado (y al restaurar backup) sin `personal.photo` |
| Backups (máx. 20) | `<app data>/backups/backup-<ms>.json` |

## Reglas de oro

1. Edita `workspace.json` a mano **solo con la app cerrada** (`pgrep -f cv-creator`).
   El autosave de la app (800 ms tras cada cambio) sobrescribe ediciones ajenas.
2. Antes de tocar el archivo, haz una copia de seguridad.
3. Nunca reutilices ni inventes `id`: genera UUID (`crypto.randomUUID()`). Todas
   las entidades (`experiences`, `projects`, `skills`, versiones, enlaces...) tienen `id`.
4. Al borrar una entidad, borra también su `id` de **todas** las versiones
   (`selection`, `featured`, `overrides`) y de los `skillIds` / `projectIds` /
   `achievementIds` de experiencias y proyectos. Las referencias colgando no
   rompen el render (se ignoran en silencio) pero deben limpiarse.
5. Fechas de CV (`DateString`): `""`, `"YYYY"` o `"YYYY-MM"`. Nada de `"2024/05"`
   ni `"05-2024"`.
6. Tras cualquier edición de JSON, valida con el script de la sección E.

## Workflows

### A. Cambios pequeños: usar la UI (recomendado)

Editar en la app con las pestañas del editor y la pestaña **Versión**.
Autosave automático; pulsar **Backup** antes de cambios arriesgados;
deshacer/rehacer con Ctrl+Z / Ctrl+Shift+Z (Cmd en Mac).

### B. Cambios grandes o por script: editar `workspace.json`

1. Verificar que la app está cerrada y copiar `workspace.json` a un backup temporal.
2. Editar el JSON (el export de la app usa JSON pretty-print de 2 espacios; el
   archivo del workspace puede estar compacto — ambas formas son válidas).
3. Validar (sección E). Si falla, restaurar el backup y reintentar.
4. Decir al usuario que abra la app y revise la vista previa.

### C. Crear una versión de CV para una oferta

- **UI**: pestaña **Versión** → **Nueva versión** o **Duplicar**; ajustar nombre,
  idioma, plantilla, puesto objetivo, secciones, elementos incluidos y destacados.
  Para orientar el CV a una oferta: pestaña **Ofertas** → **Añadir oferta** →
  **Analizar** → **Aplicar a esta versión** (selecciona y destaca las tecnologías
  coincidentes).
- **JSON**: añadir a `profile.versions` una entrada con `id` nuevo (esqueleto en
  [references/modelo-datos.md](references/modelo-datos.md)). `selection` debe
  listar los ids a incluir; para incluirlos todos, replicar
  `selectAll()` de `src/lib/core/selection.ts`. Plantillas disponibles:
  `modern`, `sidebar`, `elena-pdf` (`src/lib/templates/registry.ts`).

### D. Importar un CV externo

- **JSON (recomendado)**: generar un `Profile` completo siguiendo el esqueleto de
  [references/modelo-datos.md](references/modelo-datos.md), validarlo (sección E)
  e importarlo en la app con **Importar → Importar JSON**.
- **Markdown (aproximado)**: `# Nombre Apellidos` (última palabra va a apellidos),
  párrafos previos a cualquier `##` como resumen, y `##` de sección reconocidas
  en español/inglés (Experiencia, Formación, Tecnologías, Idiomas, Proyectos,
  Certificaciones) con viñetas `- Puesto — Empresa`. Es importación best-effort:
  refinar después en la UI.

### E. Validar un JSON (paso del agente)

Copiar la plantilla de test, ejecutarla contra el archivo y eliminarla:

```bash
cp .agents/skills/edit-cv/references/validate-profile.test.ts src/lib/domain/validate-profile.test.ts
CV_WORKSPACE="<ruta del JSON a validar>" pnpm exec vitest run src/lib/domain/validate-profile.test.ts
rm src/lib/domain/validate-profile.test.ts
```

Usar la ruta absoluta del workspace (Linux: `~/.local/share/com.elenarc.cv-creator/workspace.json`)
o del JSON generado. Que el test pase significa que el archivo es un `Profile`
válido para `parseProfile` (Zod + migración de campos legacy). Los avisos
(`ids colgando`, ids duplicados) no impiden el render pero conviene corregirlos.

## Detalles de render que afectan a las ediciones

- Orden de secciones: `sections[].order` de la **versión**. Los elementos dentro
  de una sección siguen el orden del array del perfil (`experiences`, `projects`...),
  no el orden de `selection`. Solo se renderizan secciones `visible: true` con
  al menos un elemento.
- `summaryId` vacío → usa el primer `summaries` del perfil; puede sobrescribirse
  su texto con `overrides[summaryId].text`.
- `Project.hidden: true` solo lo respeta la plantilla `elena-pdf`; para las demás,
  excluir el proyecto del `selection` de la versión.
- Visibilidad de datos personales es por versión: `version.personal`
  (`photo`, `phone`, `email`, `location`, `links`).
- `commit()` de la app ordena `profile.skills` alfabéticamente; no depender del
  orden manual de esa lista.
- Exportar (HTML autocontenido, HTML paquete, PDF por impresión y JSON) se hace
  desde la app con **Exportar**; el PDF no puede generarse por CLI.
