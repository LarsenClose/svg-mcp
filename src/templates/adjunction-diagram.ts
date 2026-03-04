import { z } from "zod";
import type { TemplateDefinition } from "../types.js";

export const adjunctionDiagramParamsSchema = z.object({
  categories: z.string().optional().default("C,D"),
  functors: z.string().optional().default("F,G"),
});

export const adjunctionDiagramTemplate: TemplateDefinition = {
  name: "adjunction-diagram",
  description:
    "Category theory adjunction with functors and natural transformations",
  schema: adjunctionDiagramParamsSchema,
  generate(params: Record<string, string>): string {
    const parsed = adjunctionDiagramParamsSchema.parse(params);
    const cats = parsed.categories.split(",").map((c) => c.trim());
    const funcs = parsed.functors.split(",").map((f) => f.trim());

    const catA = cats[0] ?? "C";
    const catB = cats[1] ?? "D";
    const funcF = funcs[0] ?? "F";
    const funcG = funcs[1] ?? "G";

    const totalW = 300;
    const totalH = 160;
    const cx1 = 80;
    const cx2 = 220;
    const cy = 80;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <desc>Adjunction: ${funcF} &#x22A3; ${funcG}</desc>
  <defs>
    <marker id="adj-arrow" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
      <polygon points="0 0, 8 3, 0 6" fill="#333" />
    </marker>
  </defs>
  <!-- Categories -->
  <text id="cat-${catA}" x="${cx1}" y="${cy + 6}" text-anchor="middle" font-size="20" font-weight="bold" font-style="italic">${catA}</text>
  <text id="cat-${catB}" x="${cx2}" y="${cy + 6}" text-anchor="middle" font-size="20" font-weight="bold" font-style="italic">${catB}</text>
  <!-- Functor F (top arrow, left to right) -->
  <line x1="${cx1 + 20}" y1="${cy - 15}" x2="${cx2 - 20}" y2="${cy - 15}" stroke="#333" stroke-width="1.5" marker-end="url(#adj-arrow)" />
  <text x="${(cx1 + cx2) / 2}" y="${cy - 25}" text-anchor="middle" font-size="14" font-style="italic">${funcF}</text>
  <!-- Functor G (bottom arrow, right to left) -->
  <line x1="${cx2 - 20}" y1="${cy + 15}" x2="${cx1 + 20}" y2="${cy + 15}" stroke="#333" stroke-width="1.5" marker-end="url(#adj-arrow)" />
  <text x="${(cx1 + cx2) / 2}" y="${cy + 38}" text-anchor="middle" font-size="14" font-style="italic">${funcG}</text>
  <!-- Adjunction symbol -->
  <text x="${(cx1 + cx2) / 2}" y="${cy + 8}" text-anchor="middle" font-size="16">&#x22A3;</text>
</svg>`;
  },
};
