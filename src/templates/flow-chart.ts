import { z } from "zod";
import type { TemplateDefinition } from "../types.js";

export const flowChartParamsSchema = z.object({
  direction: z.string().optional().default("TB"),
  nodeCount: z.string().optional().default("4"),
  nodeWidth: z.string().optional().default("120"),
  nodeHeight: z.string().optional().default("50"),
});

export const flowChartTemplate: TemplateDefinition = {
  name: "flow-chart",
  description: "Directed flow with boxes and arrows",
  schema: flowChartParamsSchema,
  generate(params: Record<string, string>): string {
    const parsed = flowChartParamsSchema.parse(params);
    const dir = parsed.direction;
    const count = parseInt(parsed.nodeCount, 10);
    const nw = parseInt(parsed.nodeWidth, 10);
    const nh = parseInt(parsed.nodeHeight, 10);
    const gap = 60;

    const isVertical = dir === "TB" || dir === "BT";
    const totalW = isVertical ? nw + 80 : count * (nw + gap) + 40;
    const totalH = isVertical ? count * (nh + gap) + 40 : nh + 80;

    const elements: string[] = [];

    // Arrow marker
    elements.push(
      `  <defs>`,
      `    <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">`,
      `      <polygon points="0 0, 10 3.5, 0 7" fill="#333" />`,
      `    </marker>`,
      `  </defs>`,
    );

    for (let i = 0; i < count; i++) {
      const x = isVertical ? 40 : 20 + i * (nw + gap);
      const y = isVertical ? 20 + i * (nh + gap) : 40;

      elements.push(
        `  <rect id="node-${i}" x="${x}" y="${y}" width="${nw}" height="${nh}" rx="6" fill="white" stroke="#333" stroke-width="2" />`,
      );
      elements.push(
        `  <text x="${x + nw / 2}" y="${y + nh / 2 + 5}" text-anchor="middle" font-size="14">Step ${i + 1}</text>`,
      );

      // Arrow to next node
      if (i < count - 1) {
        if (isVertical) {
          const ax = x + nw / 2;
          const ay1 = y + nh;
          const ay2 = y + nh + gap;
          elements.push(
            `  <line x1="${ax}" y1="${ay1}" x2="${ax}" y2="${ay2}" stroke="#333" stroke-width="2" marker-end="url(#arrowhead)" />`,
          );
        } else {
          const ax1 = x + nw;
          const ax2 = x + nw + gap;
          const ay = y + nh / 2;
          elements.push(
            `  <line x1="${ax1}" y1="${ay}" x2="${ax2}" y2="${ay}" stroke="#333" stroke-width="2" marker-end="url(#arrowhead)" />`,
          );
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <desc>Flow Chart (${dir}, ${count} nodes)</desc>
${elements.join("\n")}
</svg>`;
  },
};
