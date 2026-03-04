import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { createSessionState } from "./state.js";
import { OperationSchema } from "./types.js";
import { handleSvgCreate } from "./handlers/svg-create.js";
import { handleSvgEdit } from "./handlers/svg-edit.js";
import { handleSvgOptimize } from "./handlers/svg-optimize.js";
import { handleSvgAnalyze } from "./handlers/svg-analyze.js";
import { handleSvgRender } from "./handlers/svg-render.js";
import { handleSvgDiff } from "./handlers/svg-diff.js";
import { handleSvgGet } from "./handlers/svg-get.js";

export function createServer(): McpServer {
  const server = new McpServer({
    name: "svg",
    version: "0.1.0",
  });

  const state = createSessionState();

  server.tool(
    "svg_create",
    "Initialize or replace the working SVG. Provide raw SVG string or a template name with optional parameters. Returns complexity metrics and compact description.",
    {
      svg: z.string().optional().describe("Raw SVG string"),
      template: z.string().optional().describe("Template name"),
      params: z.record(z.string()).optional().describe("Template parameters"),
    },
    {
      destructiveHint: true,
      readOnlyHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    async (args) => handleSvgCreate(args, state),
  );

  server.tool(
    "svg_edit",
    "Apply targeted edits to the working SVG. Supports setAttribute, removeAttribute, addElement, removeElement, replaceElement, setTextContent, moveElement. Operations applied sequentially and atomically.",
    {
      operations: z
        .array(OperationSchema)
        .min(1)
        .describe("Edit operations to apply"),
    },
    {
      destructiveHint: false,
      readOnlyHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    async (args) => handleSvgEdit(args, state),
  );

  server.tool(
    "svg_optimize",
    "Run SVGO optimization on the working SVG. Presets: 'default' (AI-friendly, preserves shapes), 'conservative' (maximum editability), 'aggressive' (maximum compression).",
    {
      preset: z
        .enum(["default", "conservative", "aggressive"])
        .optional()
        .default("default")
        .describe("Optimization preset"),
      overrides: z
        .record(z.unknown())
        .optional()
        .describe("SVGO plugin overrides"),
    },
    {
      readOnlyHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    async (args) => handleSvgOptimize(args, state),
  );

  server.tool(
    "svg_analyze",
    "Get complexity metrics and compact structural description of the working SVG. Optionally include element tree outline.",
    {
      includeTree: z
        .boolean()
        .optional()
        .default(false)
        .describe("Include element tree outline"),
    },
    {
      readOnlyHint: true,
      openWorldHint: false,
    },
    async (args) => handleSvgAnalyze(args, state),
  );

  server.tool(
    "svg_render",
    "Render the working SVG to a PNG image. Returns base64 image content.",
    {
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
    },
    {
      readOnlyHint: true,
      openWorldHint: false,
    },
    async (args) => handleSvgRender(args, state),
  );

  server.tool(
    "svg_diff",
    "Compare two SVGs structurally and visually. If svgA is omitted, compares against the working SVG.",
    {
      svgA: z
        .string()
        .optional()
        .describe("First SVG (defaults to working SVG)"),
      svgB: z.string().describe("Second SVG to compare"),
    },
    {
      readOnlyHint: true,
      openWorldHint: false,
    },
    async (args) => handleSvgDiff(args, state),
  );

  server.tool(
    "svg_get",
    "Export the current working SVG string with complexity metrics. Optionally optimize before export.",
    {
      optimized: z
        .boolean()
        .optional()
        .default(false)
        .describe("Run default optimization before export"),
    },
    {
      readOnlyHint: true,
      openWorldHint: false,
    },
    async (args) => handleSvgGet(args, state),
  );

  return server;
}
