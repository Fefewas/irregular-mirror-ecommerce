// @vitest-environment node
import { describe, expect, it } from "vitest";

const sources = import.meta.glob<string>("./**/*.{ts,tsx}", {
  eager: true,
  query: "?raw",
  import: "default",
});

/** Capas de las que puede depender cada capa. Las flechas apuntan al dominio. */
const allowed: Record<string, string[]> = {
  domain: ["domain"],
  application: ["application", "domain"],
  infrastructure: ["infrastructure", "application", "domain"],
  presentation: ["presentation", "application", "domain"],
};

function layerOf(importer: string, specifier: string): string {
  return new URL(specifier, `file:///${importer.slice(2)}`).pathname.split("/")[1];
}

describe("regla de dependencias", () => {
  it.each(Object.entries(allowed))("la capa %s la respeta", (layer, targets) => {
    const files = Object.entries(sources).filter(
      ([file]) => file.startsWith(`./${layer}/`) && !file.includes(".test."),
    );
    expect(files.length).toBeGreaterThan(0);

    const violations = files.flatMap(([file, code]) =>
      [...code.matchAll(/(?:from|import)\s+"([^"]+)"/g)]
        .map((match) => match[1])
        .filter((specifier) =>
          specifier.startsWith(".")
            ? !targets.includes(layerOf(file, specifier))
            : // El núcleo no depende de ningún paquete externo.
              layer === "domain" || layer === "application",
        )
        .map((specifier) => `${file} → ${specifier}`),
    );
    expect(violations).toEqual([]);
  });
});
