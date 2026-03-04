import type { SessionState } from "../types.js";
import { requireWorkingSvg } from "../state.js";
import { computeMetrics, describeSvg, buildTreeOutline } from "../svg-utils.js";

export async function handleSvgAnalyze(
  args: { includeTree?: boolean },
  state: SessionState,
) {
  try {
    const { svg, tree } = requireWorkingSvg(state);
    const metrics = computeMetrics(svg, tree);
    const description = describeSvg(tree);

    const result: Record<string, unknown> = {
      ...metrics,
      description,
    };

    if (args.includeTree) {
      result.tree = buildTreeOutline(tree);
    }

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text" as const,
          text: `Analysis failed: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}
