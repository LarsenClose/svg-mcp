import { describe, it, expect } from "vitest";
import { optimize } from "svgo";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { Config } from "svgo";

const FIXTURES = resolve(import.meta.dirname, "../fixtures");

const simpleIconSvg = readFileSync(
  resolve(FIXTURES, "simple-icon.svg"),
  "utf-8",
);
const complexDiagramSvg = readFileSync(
  resolve(FIXTURES, "complex-diagram.svg"),
  "utf-8",
);

function buildPresetConfig(
  preset: "default" | "conservative" | "aggressive",
): Config {
  switch (preset) {
    case "conservative":
      return {
        multipass: true,
        plugins: [
          {
            name: "preset-default",
            params: {
              overrides: {
                convertShapeToPath: false,
                mergePaths: false,
                removeDesc: false,
                collapseGroups: false,
                moveElemsAttrsToGroup: false,
                moveGroupAttrsToElems: false,
                cleanupNumericValues: { floatPrecision: 2 },
                convertPathData: { floatPrecision: 2 },
              },
            },
          },
        ],
      };

    case "aggressive":
      return {
        multipass: true,
        plugins: [
          {
            name: "preset-default",
            params: {
              overrides: {
                cleanupNumericValues: { floatPrecision: 1 },
                convertPathData: { floatPrecision: 1 },
              },
            },
          },
        ],
      };

    case "default":
    default:
      return {
        multipass: true,
        plugins: [
          {
            name: "preset-default",
            params: {
              overrides: {
                convertShapeToPath: false,
                mergePaths: false,
                removeDesc: false,
                cleanupNumericValues: { floatPrecision: 2 },
                convertPathData: { floatPrecision: 2 },
              },
            },
          },
        ],
      };
  }
}

const presets = ["default", "conservative", "aggressive"] as const;

describe("optimization snapshot regression — simple-icon.svg", () => {
  for (const preset of presets) {
    it(`preset "${preset}" output is stable`, () => {
      const config = buildPresetConfig(preset);
      const result = optimize(simpleIconSvg, config);
      expect(result.data).toMatchSnapshot();
    });
  }
});

describe("optimization snapshot regression — complex-diagram.svg", () => {
  for (const preset of presets) {
    it(`preset "${preset}" output is stable`, () => {
      const config = buildPresetConfig(preset);
      const result = optimize(complexDiagramSvg, config);
      expect(result.data).toMatchSnapshot();
    });
  }
});
