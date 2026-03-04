import { z } from "zod";
import type { TemplateDefinition } from "../types.js";

export const commutativeDiagramParamsSchema = z.object({
  rows: z.string().optional().default("2"),
  cols: z.string().optional().default("2"),
  labelPositions: z.string().optional().default(""),
});

export const commutativeDiagramTemplate: TemplateDefinition = {
  name: "commutative-diagram",
  description: "Mathematical commutative diagram",
  schema: commutativeDiagramParamsSchema,
  generate(params: Record<string, string>): string {
    const parsed = commutativeDiagramParamsSchema.parse(params);
    const rows = parseInt(parsed.rows, 10);
    const cols = parseInt(parsed.cols, 10);

    const cellW = 120;
    const cellH = 100;
    const padding = 40;
    const totalW = cols * cellW + padding * 2;
    const totalH = rows * cellH + padding * 2;

    const elements: string[] = [];

    // Arrow marker
    elements.push(
      `  <defs>`,
      `    <marker id="cd-arrow" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">`,
      `      <polygon points="0 0, 8 3, 0 6" fill="#333" />`,
      `    </marker>`,
      `  </defs>`,
    );

    // Object labels (letters A, B, C, ...)
    const labels = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    let labelIdx = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = padding + c * cellW + cellW / 2;
        const y = padding + r * cellH + cellH / 2;
        const label = labels[labelIdx++ % labels.length];

        elements.push(
          `  <text id="obj-${label}" x="${x}" y="${y + 5}" text-anchor="middle" font-size="18" font-style="italic">${label}</text>`,
        );

        // Horizontal arrow (right)
        if (c < cols - 1) {
          const ax1 = x + 15;
          const ax2 = x + cellW - 15;
          elements.push(
            `  <line x1="${ax1}" y1="${y}" x2="${ax2}" y2="${y}" stroke="#333" stroke-width="1.5" marker-end="url(#cd-arrow)" />`,
          );
          // Arrow label
          elements.push(
            `  <text x="${(ax1 + ax2) / 2}" y="${y - 10}" text-anchor="middle" font-size="12" font-style="italic">f</text>`,
          );
        }

        // Vertical arrow (down)
        if (r < rows - 1) {
          const ay1 = y + 15;
          const ay2 = y + cellH - 15;
          elements.push(
            `  <line x1="${x}" y1="${ay1}" x2="${x}" y2="${ay2}" stroke="#333" stroke-width="1.5" marker-end="url(#cd-arrow)" />`,
          );
          // Arrow label
          elements.push(
            `  <text x="${x + 12}" y="${(ay1 + ay2) / 2 + 4}" font-size="12" font-style="italic">g</text>`,
          );
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <desc>Commutative Diagram ${rows}x${cols}</desc>
${elements.join("\n")}
</svg>`;
  },
};
