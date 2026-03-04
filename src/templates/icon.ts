import { z } from "zod";
import type { TemplateDefinition } from "../types.js";

export const iconParamsSchema = z.object({
  size: z.string().optional().default("24"),
  strokeWidth: z.string().optional().default("2"),
});

export const iconTemplate: TemplateDefinition = {
  name: "icon",
  description: "24x24 icon canvas, stroke-based, currentColor",
  schema: iconParamsSchema,
  generate(params: Record<string, string>): string {
    const { size, strokeWidth } = iconParamsSchema.parse(params);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">
  <desc>Icon</desc>
</svg>`;
  },
};
