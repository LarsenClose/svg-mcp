import { optimize } from "svgo";
import type { SessionState } from "../types.js";
import { pushHistory, requireWorkingSvg, setWorkingSvg } from "../state.js";
import { computeMetrics } from "../svg-utils.js";

import type { Config } from "svgo";

function getPresetConfig(
  preset: string,
  overrides?: Record<string, unknown>,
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
                ...overrides,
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
                ...overrides,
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
                ...overrides,
              },
            },
          },
        ],
      };
  }
}

export async function handleSvgOptimize(
  args: { preset?: string; overrides?: Record<string, unknown> },
  state: SessionState,
) {
  try {
    const { svg } = requireWorkingSvg(state);
    const beforeBytes = Buffer.byteLength(svg, "utf-8");
    const beforeMetrics = computeMetrics(svg, state.workingTree!);

    const config = getPresetConfig(args.preset ?? "default", args.overrides);
    const result = optimize(svg, config);

    pushHistory(state);
    await setWorkingSvg(state, result.data);

    const afterBytes = Buffer.byteLength(result.data, "utf-8");
    const afterMetrics = computeMetrics(state.workingSvg!, state.workingTree!);
    const reduction = (
      ((beforeBytes - afterBytes) / beforeBytes) *
      100
    ).toFixed(1);

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              before: {
                bytes: beforeBytes,
                elements: beforeMetrics.elementCount,
                estimatedTokens: beforeMetrics.estimatedTokens,
              },
              after: {
                bytes: afterBytes,
                elements: afterMetrics.elementCount,
                estimatedTokens: afterMetrics.estimatedTokens,
              },
              reduction: `${reduction}%`,
            },
            null,
            2,
          ),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text" as const,
          text: `Optimization failed: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}
