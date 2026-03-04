import type { SessionState } from "../types.js";
import { pushHistory, setWorkingSvg } from "../state.js";
import {
  sanitizeSvg,
  validateSvg,
  computeMetrics,
  describeSvg,
} from "../svg-utils.js";
import { getTemplate } from "../templates/index.js";

export async function handleSvgCreate(
  args: { svg?: string; template?: string; params?: Record<string, string> },
  state: SessionState,
) {
  let svgString: string;

  if (args.svg) {
    svgString = args.svg;
  } else if (args.template) {
    const tmpl = getTemplate(args.template);
    svgString = tmpl.generate(args.params ?? {});
  } else {
    return {
      content: [
        {
          type: "text" as const,
          text: "Either 'svg' or 'template' must be provided",
        },
      ],
      isError: true,
    };
  }

  try {
    validateSvg(svgString);
    const sanitized = sanitizeSvg(svgString);
    pushHistory(state);
    await setWorkingSvg(state, sanitized);

    const metrics = computeMetrics(state.workingSvg!, state.workingTree!);
    const description = describeSvg(state.workingTree!);

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify({ description, metrics }, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text" as const,
          text: `Failed to create SVG: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}
