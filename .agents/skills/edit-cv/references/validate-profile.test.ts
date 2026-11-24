// Plantilla de validación: copiar a src/lib/domain/validate-profile.test.ts y ejecutar
//   CV_WORKSPACE="<ruta del JSON>" pnpm exec vitest run src/lib/domain/validate-profile.test.ts
// Sin CV_WORKSPACE el test se salta (no rompe `pnpm test` si la copia queda olvidada).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseProfile } from "../import/json";

const target = process.env.CV_WORKSPACE ?? "";

describe.skipIf(!target)("Validación de perfil", () => {
  it(`${target} es un Profile válido`, () => {
    const profile = parseProfile(readFileSync(target, "utf8"));

    // ids duplicados entre entidades
    const seen = new Map<string, string>();
    const dup = (id: string, where: string) => {
      if (seen.has(id)) console.warn(`AVISO id duplicado: ${id} (${seen.get(id)} y ${where})`);
      seen.set(id, where);
    };
    profile.summaries.forEach((x) => dup(x.id, "summaries"));
    profile.experiences.forEach((x) => dup(x.id, "experiences"));
    profile.projects.forEach((x) => dup(x.id, "projects"));
    profile.education.forEach((x) => dup(x.id, "education"));
    profile.skills.forEach((x) => dup(x.id, "skills"));
    profile.languages.forEach((x) => dup(x.id, "languages"));
    profile.certifications.forEach((x) => dup(x.id, "certifications"));
    profile.achievements.forEach((x) => dup(x.id, "achievements"));
    profile.versions.forEach((x) => dup(x.id, "versions"));

    // referencias colgando en cada versión
    for (const v of profile.versions) {
      const dangling = [
        ...v.selection.experienceIds,
        ...v.selection.projectIds,
        ...v.selection.educationIds,
        ...v.selection.skillIds,
        ...v.selection.languageIds,
        ...v.selection.certificationIds,
        ...v.selection.achievementIds,
        ...v.featured.skillIds,
        ...v.featured.experienceIds,
        ...v.featured.projectIds,
        ...Object.keys(v.overrides),
        ...(v.summaryId ? [v.summaryId] : []),
      ].filter((id) => !seen.has(id));
      if (dangling.length) {
        console.warn(`AVISO versión "${v.name}" (${v.id}): ids colgando → ${dangling.join(", ")}`);
      }
    }

    expect(profile.schemaVersion).toBe(1);
    console.log(
      `OK: ${target} — ${profile.experiences.length} experiencias, ` +
        `${profile.projects.length} proyectos, ${profile.skills.length} tecnologías, ` +
        `${profile.certifications.length} certificaciones, ${profile.versions.length} versiones`
    );
  });
});
