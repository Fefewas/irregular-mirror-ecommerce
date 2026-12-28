import assert = require("node:assert/strict");
import { readdirSync, readFileSync } from "node:fs";
import path = require("node:path");
import { test } from "node:test";

const sourceRoot = path.resolve(__dirname, "../src");

/** Capas de las que puede depender cada capa. Las flechas apuntan al dominio. */
const allowed: Record<string, string[]> = {
  domain: ["domain"],
  application: ["application", "domain"],
  infrastructure: ["infrastructure", "application", "domain"],
  presentation: ["presentation", "application", "domain"],
};

const corePackages = /^node:/;

function importsOf(file: string): string[] {
  const code = readFileSync(file, "utf8");
  return [...code.matchAll(/(?:from\s+|require\()"([^"]+)"/g)].map(
    (match) => match[1],
  );
}

for (const [layer, targets] of Object.entries(allowed)) {
  test(`the ${layer} layer respects the dependency rule`, () => {
    const files = readdirSync(path.join(sourceRoot, layer), {
      recursive: true,
      encoding: "utf8",
    }).filter((file) => file.endsWith(".ts"));
    assert.ok(files.length > 0);

    for (const file of files) {
      const fullPath = path.join(sourceRoot, layer, file);
      for (const specifier of importsOf(fullPath)) {
        if (!specifier.startsWith(".")) {
          if (layer === "domain" || layer === "application") {
            assert.match(specifier, corePackages, `${layer}/${file}`);
          }
          continue;
        }
        const target = path
          .relative(sourceRoot, path.resolve(path.dirname(fullPath), specifier))
          .split(path.sep)[0];
        assert.ok(
          targets.includes(target),
          `${layer}/${file} no puede importar ${specifier}`,
        );
      }
    }
  });
}
