/** Orden alfabético por `name`, insensible a mayúsculas y acentos ("Vue 2" < "Vue 10"). */
export function sortByName<T extends { name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    a.name.localeCompare(b.name, "es", { sensitivity: "base", numeric: true }),
  );
}
