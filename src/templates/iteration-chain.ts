import { z } from "zod";
import type { TemplateDefinition } from "../types.js";

export const iterationChainParamsSchema = z.object({
  steps: z.string().optional().default("4"),
  nodeRadius: z.string().optional().default("20"),
  spacing: z.string().optional().default("100"),
});

export const iterationChainTemplate: TemplateDefinition = {
  name: "iteration-chain",
  description: "Linear chain of nodes with labeled transitions",
  schema: iterationChainParamsSchema,
  generate(params: Record<string, string>): string {
    const parsed = iterationChainParamsSchema.parse(params);
    const steps = parseInt(parsed.steps, 10);
    const r = parseInt(parsed.nodeRadius, 10);
    const spacing = parseInt(parsed.spacing, 10);

    const padding = 40;
    const totalW = (steps - 1) * spacing + r * 2 + padding * 2;
    const totalH = r * 2 + padding * 2 + 30; // Extra for labels

    const elements: string[] = [];

    // Arrow marker
    elements.push(
      `  <defs>`,
      `    <marker id="chain-arrow" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">`,
      `      <polygon points="0 0, 8 3, 0 6" fill="#333" />`,
      `    </marker>`,
      `  </defs>`,
    );

    const cy = padding + r;

    for (let i = 0; i < steps; i++) {
      const cx = padding + r + i * spacing;

      elements.push(
        `  <circle id="step-${i}" cx="${cx}" cy="${cy}" r="${r}" fill="white" stroke="#333" stroke-width="2" />`,
      );
      elements.push(
        `  <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="14">${i}</text>`,
      );

      // Arrow to next node
      if (i < steps - 1) {
        const ax1 = cx + r + 4;
        const ax2 = cx + spacing - r - 4;
        elements.push(
          `  <line x1="${ax1}" y1="${cy}" x2="${ax2}" y2="${cy}" stroke="#333" stroke-width="1.5" marker-end="url(#chain-arrow)" />`,
        );
        // Transition label
        elements.push(
          `  <text x="${(ax1 + ax2) / 2}" y="${cy - 12}" text-anchor="middle" font-size="11" font-style="italic">t${i}</text>`,
        );
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <desc>Iteration Chain (${steps} steps)</desc>
${elements.join("\n")}
</svg>`;
  },
};
