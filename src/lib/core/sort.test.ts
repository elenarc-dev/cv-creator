import { describe, expect, it } from "vitest";
import { sortByName } from "./sort";

describe("sortByName", () => {
  it("ordena por nombre ignorando mayúsculas y acentos", () => {
    const skills = [{ name: "zen" }, { name: "Angular" }, { name: "Ágil" }, { name: "bash" }];
    expect(sortByName(skills).map((s) => s.name)).toEqual([
      "Ágil",
      "Angular",
      "bash",
      "zen",
    ]);
  });

  it("ordena los números por valor, no por carácter", () => {
    expect(sortByName([{ name: "Vue 10" }, { name: "Vue 2" }]).map((s) => s.name)).toEqual([
      "Vue 2",
      "Vue 10",
    ]);
  });

  it("no muta el array original", () => {
    const items = [{ name: "b" }, { name: "a" }];
    sortByName(items);
    expect(items.map((i) => i.name)).toEqual(["b", "a"]);
  });
});
