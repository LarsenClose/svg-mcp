import { optimize } from "svgo";
import type { SessionState } from "../types.js";
import { requireWorkingSvg } from "../state.js";
import { computeMetrics } from "../svg-utils.js";
import { parse as parseSvg } from "svgson";

export async function handleSvgGet(
  args: { optimized?: boolean },
  state: SessionState,
) {
  try {
    const { svg, tree } = requireWorkingSvg(state);

    let outputSvg = svg;
    let outputTree = tree;

    if (args.optimized) {
      const result = optimize(svg, {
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
      });
      outputSvg = result.data;
      outputTree = await parseSvg(outputSvg);
    }

    const metrics = computeMetrics(outputSvg, outputTree);

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify({ svg: outputSvg, metrics }, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text" as const,
          text: `Export failed: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}
