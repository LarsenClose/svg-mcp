import { z } from "zod";
import type { TemplateDefinition } from "../types.js";

export const comparisonTableParamsSchema = z.object({
  rows: z.string().optional().default("3"),
  cols: z.string().optional().default("2"),
  cellWidth: z.string().optional().default("200"),
  cellHeight: z.string().optional().default("40"),
  headers: z.string().optional().default(""),
});

export const comparisonTableTemplate: TemplateDefinition = {
  name: "comparison-table",
  description: "Side-by-side or grid comparison layout",
  schema: comparisonTableParamsSchema,
  generate(params: Record<string, string>): string {
    const parsed = comparisonTableParamsSchema.parse(params);
    const rows = parseInt(parsed.rows, 10);
    const cols = parseInt(parsed.cols, 10);
    const cellW = parseInt(parsed.cellWidth, 10);
    const cellH = parseInt(parsed.cellHeight, 10);
    const headerList = parsed.headers
      ? parsed.headers.split(",").map((h) => h.trim())
      : [];

    const totalW = cols * cellW;
    const totalH = (rows + 1) * cellH; // +1 for header row

    const elements: string[] = [];

    // Header row
    for (let c = 0; c < cols; c++) {
      const x = c * cellW;
      const label = headerList[c] ?? `Col ${c + 1}`;
      elements.push(
        `  <rect x="${x}" y="0" width="${cellW}" height="${cellH}" fill="#f0f0f0" stroke="#ccc" />`,
      );
      elements.push(
        `  <text x="${x + cellW / 2}" y="${cellH / 2 + 5}" text-anchor="middle" font-size="14" font-weight="bold">${label}</text>`,
      );
    }

    // Data rows
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cellW;
        const y = (r + 1) * cellH;
        elements.push(
          `  <rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="none" stroke="#ccc" />`,
        );
        elements.push(
          `  <text x="${x + cellW / 2}" y="${y + cellH / 2 + 5}" text-anchor="middle" font-size="12">Cell ${r + 1},${c + 1}</text>`,
        );
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <desc>Comparison Table ${rows}x${cols}</desc>
${elements.join("\n")}
</svg>`;
  },
};
