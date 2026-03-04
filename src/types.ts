import { z } from "zod";
import type { INode } from "svgson";

// ─── Constants ───────────────────────────────────────────────────────────────

/** Maximum output size in bytes (3.5 MB raw -> ~4.67 MB base64). */
export const MAX_OUTPUT_BYTES = 3.5 * 1024 * 1024;

/** Maximum history entries for undo stack. */
export const MAX_HISTORY = 20;

// ─── Session State ───────────────────────────────────────────────────────────

export interface SessionState {
  workingSvg: string | null;
  workingTree: INode | null;
  history: string[];
  maxHistory: number;
}

// ─── Complexity Metrics ──────────────────────────────────────────────────────

export interface ComplexityMetrics {
  byteCount: number;
  elementCount: number;
  pathDataChars: number;
  nestingDepth: number;
  estimatedTokens: number;
}

// ─── Operation Types ─────────────────────────────────────────────────────────

export const SetAttributeOpSchema = z.object({
  op: z.literal("setAttribute"),
  selector: z.string().describe("CSS-subset selector targeting element(s)"),
  attribute: z.string().describe("Attribute name to set"),
  value: z.string().describe("Attribute value"),
});

export const RemoveAttributeOpSchema = z.object({
  op: z.literal("removeAttribute"),
  selector: z.string().describe("CSS-subset selector targeting element(s)"),
  attribute: z.string().describe("Attribute name to remove"),
});

export const AddElementOpSchema = z.object({
  op: z.literal("addElement"),
  parentSelector: z
    .string()
    .describe("CSS-subset selector for the parent element"),
  element: z.string().describe("SVG tag name of the new element"),
  attributes: z
    .record(z.string())
    .optional()
    .describe("Attributes for the new element"),
  position: z
    .union([z.literal("prepend"), z.literal("append"), z.number().int().min(0)])
    .optional()
    .default("append")
    .describe("Where to insert: 'prepend', 'append', or numeric index"),
});

export const RemoveElementOpSchema = z.object({
  op: z.literal("removeElement"),
  selector: z.string().describe("CSS-subset selector for element to remove"),
});

export const ReplaceElementOpSchema = z.object({
  op: z.literal("replaceElement"),
  selector: z.string().describe("CSS-subset selector for element to replace"),
  newElement: z.string().describe("Raw SVG string of the replacement element"),
});

export const SetTextContentOpSchema = z.object({
  op: z.literal("setTextContent"),
  selector: z.string().describe("CSS-subset selector for element"),
  text: z.string().describe("New text content"),
});

export const MoveElementOpSchema = z.object({
  op: z.literal("moveElement"),
  selector: z.string().describe("CSS-subset selector for element to move"),
  parentSelector: z.string().describe("CSS-subset selector for the new parent"),
  position: z
    .union([z.literal("prepend"), z.literal("append"), z.number().int().min(0)])
    .optional()
    .default("append")
    .describe("Where to insert in new parent"),
});

export const OperationSchema = z.discriminatedUnion("op", [
  SetAttributeOpSchema,
  RemoveAttributeOpSchema,
  AddElementOpSchema,
  RemoveElementOpSchema,
  ReplaceElementOpSchema,
  SetTextContentOpSchema,
  MoveElementOpSchema,
]);

export type Operation = z.infer<typeof OperationSchema>;

// ─── Tool Input Schemas ──────────────────────────────────────────────────────

export const SvgCreateInputSchema = z
  .object({
    svg: z.string().optional().describe("Raw SVG string"),
    template: z.string().optional().describe("Template name"),
    params: z.record(z.string()).optional().describe("Template parameters"),
  })
  .refine((data) => data.svg != null || data.template != null, {
    message: "Either 'svg' or 'template' must be provided",
  });
export type SvgCreateInput = z.infer<typeof SvgCreateInputSchema>;

export const SvgEditInputSchema = z.object({
  operations: z
    .array(OperationSchema)
    .min(1)
    .describe("Array of edit operations to apply sequentially"),
});
export type SvgEditInput = z.infer<typeof SvgEditInputSchema>;

export const SvgOptimizeInputSchema = z.object({
  preset: z
    .enum(["default", "conservative", "aggressive"])
    .optional()
    .default("default")
    .describe("Optimization preset"),
  overrides: z.record(z.unknown()).optional().describe("SVGO plugin overrides"),
});
export type SvgOptimizeInput = z.infer<typeof SvgOptimizeInputSchema>;

export const SvgAnalyzeInputSchema = z.object({
  includeTree: z
    .boolean()
    .optional()
    .default(false)
    .describe("Include element tree outline"),
});
export type SvgAnalyzeInput = z.infer<typeof SvgAnalyzeInputSchema>;

export const SvgRenderInputSchema = z.object({
  width: z
    .number()
    .int()
    .positive()
    .optional()
    .describe("Output width in pixels"),
  height: z
    .number()
    .int()
    .positive()
    .optional()
    .describe("Output height in pixels"),
  background: z
    .string()
    .optional()
    .default("white")
    .describe("Background color"),
});
export type SvgRenderInput = z.infer<typeof SvgRenderInputSchema>;

export const SvgDiffInputSchema = z.object({
  svgA: z.string().optional().describe("First SVG (defaults to working SVG)"),
  svgB: z.string().describe("Second SVG to compare"),
});
export type SvgDiffInput = z.infer<typeof SvgDiffInputSchema>;

export const SvgGetInputSchema = z.object({
  optimized: z
    .boolean()
    .optional()
    .default(false)
    .describe("Run default optimization before export"),
});
export type SvgGetInput = z.infer<typeof SvgGetInputSchema>;

// ─── Template Types ──────────────────────────────────────────────────────────

export interface TemplateDefinition {
  name: string;
  description: string;
  schema: z.ZodType;
  generate: (params: Record<string, string>) => string;
}

// ─── Utility Types ───────────────────────────────────────────────────────────

export interface DiffResult {
  structural: StructuralDiff[];
  visualDiffPercent: number;
  metricsA: ComplexityMetrics;
  metricsB: ComplexityMetrics;
}

export interface StructuralDiff {
  type: "added" | "removed" | "changed";
  path: string;
  detail: string;
}

/** Format bytes as a human-readable string. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
