# Modelo de datos de cv-creator — referencia

Fuente de verdad: `src/lib/domain/schema.ts` (Zod, `SCHEMA_VERSION = 1`).
Fábricas de valores por defecto: `src/lib/domain/defaults.ts`.

## Primitivas

| Tipo | Forma |
| --- | --- |
| `LocalizedString` | `{ "es": "...", "en": "..." }` — claves = códigos de idioma, extensible |
| `LocalizedList` | `{ "es": ["..."], "en": ["..."] }` |
| `DateString` | `""` \| `"YYYY"` \| `"YYYY-MM"` |

## Enums

- `LinkType`: `linkedin` `github` `portfolio` `website` `other`
- `WorkMode`: `remote` `hybrid` `onsite`
- `SkillLevel`: `basic` `intermediate` `advanced` `expert`
- `SectionId`: `summary` `experience` `projects` `education` `skills` `languages` `certifications` `achievements`
- Plantillas (`src/lib/templates/registry.ts`): `modern` `sidebar` `elena-pdf`

## Raíz: `Profile`

```jsonc
{
  "schemaVersion": 1,
  "personal": PersonalInfo,
  "summaries": [ProfileSummary],
  "experiences": [Experience],
  "projects": [Project],
  "education": [Education],
  "skills": [Skill],
  "languages": [Language],
  "certifications": [Certification],
  "achievements": [Achievement],
  "offers": [JobOffer],
  "versions": [CvVersion]
}
```

## Entidades

Campos marcados con `?` = opcionales. Todos los `id` son UUID.

- **PersonalInfo**: `firstName`, `headline`, `location` (LocalizedString);
  `photo?` (data URI o ruta), `phone?`, `email?`, `links[]`
- **Link**: `id`, `type` (LinkType), `url`, `label?`
- **ProfileSummary**: `id`, `title` (LS), `text` (LS)
- **Experience**: `id`, `company`, `role` (LS), `start` (Date), `end?`,
  `location` (LS), `mode` (WorkMode), `summary` (LS), `description` (LS),
  `responsibilities` (LocalizedList), `skillIds[]`, `projectIds[]`, `achievementIds[]`
- **Project**: `id`, `name`, `company?`, `client?`, `start?`, `end?`, `role` (LS),
  `description` (LS), `responsibilities` (LL), `skillIds[]`, `achievementIds[]`,
  `url?`, `repo?`, `images[]`, `extra?` (LS), `hidden` (bool)
- **Education**: `id`, `degree` (LS), `institution`, `start?`, `end?`,
  `location` (LS), `description` (LS), `level`
- **Skill**: `id`, `name`, `category`, `level` (SkillLevel), `years?` (number),
  `lastUsed?` (Date), `description` (LS)
- **Language**: `id`, `name`, `level`, `certification?`, `description` (LS)
- **Certification**: `id`, `name`, `organization`, `issueDate?`, `expiryDate?`,
  `credentialId?`, `url?`, `image?` (legacy: `document` se migra a `image` al importar)
- **Achievement**: `id`, `title` (LS), `description` (LS), `date?`, `projectId?`, `metric?`
- **JobOffer**: `id`, `title`, `company`, `description`, `requirements[]`,
  `techs[]`, `url?`

## CvVersion (referencia, no copia)

```jsonc
{
  "id": "uuid-nuevo",
  "name": "CV Senior Full Stack",
  "lang": "es",
  "targetRole": { "es": "Senior Full Stack Developer", "en": "" },
  "templateId": "modern",          // modern | sidebar | elena-pdf
  "summaryId": "id-de-summary",    // opcional; vacío → primer summaries
  "personal": { "photo": true, "phone": true, "email": true, "location": true, "links": true },
  "sections": [
    // las 8 SectionId con title (LS), order (0..7) y visible (bool)
    { "id": "summary", "title": { "es": "Perfil", "en": "Profile" }, "order": 0, "visible": true }
  ],
  "selection": {                   // ids incluidos en esta versión
    "experienceIds": [], "projectIds": [], "educationIds": [],
    "skillIds": [], "languageIds": [], "certificationIds": [], "achievementIds": []
  },
  "featured": { "skillIds": [], "experienceIds": [], "projectIds": [] },
  "overrides": {                   // parche local por elemento: { "<itemId>": { "text": LS } }
  }
}
```

`defaultSections()` de `defaults.ts` crea las 8 secciones con títulos es/en y
orden fijo (summary, experience, projects, education, skills, languages,
certifications, achievements).

## Comportamiento del render (`src/lib/core/resolver.ts`)

- `refs()` filtra por `selection` pero **conserva el orden del array del perfil**.
- Ids en `selection`/`featured`/`overrides` que ya no existen se ignoran en silencio.
- Versiones ordenadas por posición en `profile.versions`; la app abre la primera.
- Secciones vacías o `visible: false` no se renderizan.
- `overrides[itemId].text/description` sustituyen el texto base solo en esa versión
  (también aceptan el id del summary activo).
