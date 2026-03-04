import DOMPurify from "isomorphic-dompurify";
import type { INode } from "svgson";
import type { ComplexityMetrics } from "./types.js";

/**
 * Sanitize SVG string to remove XSS vectors.
 * Strips script elements, event handlers, and dangerous URIs.
 */
export function sanitizeSvg(svg: string): string {
  return DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ["use", "symbol", "defs", "clipPath", "mask", "pattern"],
    ADD_ATTR: [
      "viewBox",
      "xmlns",
      "xmlns:xlink",
      "fill",
      "stroke",
      "stroke-width",
      "stroke-linecap",
      "stroke-linejoin",
      "d",
      "transform",
      "opacity",
      "font-size",
      "font-family",
      "font-weight",
      "text-anchor",
      "dominant-baseline",
      "marker-start",
      "marker-mid",
      "marker-end",
      "clip-path",
      "mask",
      "filter",
      "gradientUnits",
      "gradientTransform",
      "patternUnits",
      "patternTransform",
      "cx",
      "cy",
      "r",
      "rx",
      "ry",
      "x",
      "y",
      "x1",
      "y1",
      "x2",
      "y2",
      "dx",
      "dy",
      "width",
      "height",
      "points",
      "preserveAspectRatio",
      "refX",
      "refY",
      "markerWidth",
      "markerHeight",
      "orient",
      "offset",
      "stop-color",
      "stop-opacity",
      "startOffset",
      "textLength",
      "lengthAdjust",
      "rotate",
    ],
  });
}

/**
 * Validate that a string is well-formed SVG.
 * Throws an error if the string doesn't contain an SVG root element.
 */
export function validateSvg(svg: string): void {
  const trimmed = svg.trim();
  if (!trimmed.startsWith("<svg") && !trimmed.startsWith("<?xml")) {
    throw new Error("Invalid SVG: must start with <svg or <?xml declaration");
  }
  if (!trimmed.includes("</svg>") && !trimmed.includes("/>")) {
    throw new Error("Invalid SVG: missing closing </svg> tag");
  }
}

/**
 * Count elements in a svgson tree.
 */
function countElements(node: INode): number {
  let count = 1;
  for (const child of node.children ?? []) {
    count += countElements(child);
  }
  return count;
}

/**
 * Calculate max nesting depth of a svgson tree.
 */
function maxDepth(node: INode, current: number = 0): number {
  let max = current;
  for (const child of node.children ?? []) {
    const childDepth = maxDepth(child, current + 1);
    if (childDepth > max) max = childDepth;
  }
  return max;
}

/**
 * Sum up all path `d` attribute character counts.
 */
function totalPathDataChars(node: INode): number {
  let total = 0;
  if (node.name === "path" && node.attributes?.d) {
    total += node.attributes.d.length;
  }
  for (const child of node.children ?? []) {
    total += totalPathDataChars(child);
  }
  return total;
}

/**
 * Compute complexity metrics for an SVG string and its parsed tree.
 */
export function computeMetrics(svg: string, tree: INode): ComplexityMetrics {
  const byteCount = Buffer.byteLength(svg, "utf-8");
  const elementCount = countElements(tree);
  const pathDataChars = totalPathDataChars(tree);
  const nestingDepth = maxDepth(tree);
  // Rough token estimate: ~4 chars per token for SVG markup
  const estimatedTokens = Math.ceil(byteCount / 4);

  return {
    byteCount,
    elementCount,
    pathDataChars,
    nestingDepth,
    estimatedTokens,
  };
}

/**
 * Generate a compact structural description of an SVG.
 */
export function describeSvg(tree: INode): string {
  const viewBox = tree.attributes?.viewBox ?? "none";
  const width = tree.attributes?.width ?? "auto";
  const height = tree.attributes?.height ?? "auto";

  // Count element types
  const typeCounts = new Map<string, number>();
  countElementTypes(tree, typeCounts);

  // Remove the root svg from counts
  typeCounts.delete("svg");

  const parts: string[] = [];
  parts.push(`SVG ${width}x${height}`);

  const typeStr = Array.from(typeCounts.entries())
    .filter(([_, count]) => count > 0)
    .map(([type, count]) => `${count} ${type}`)
    .join(", ");

  if (typeStr) parts.push(typeStr);

  const pathChars = totalPathDataChars(tree);
  if (pathChars > 0) {
    parts.push(`path data ${pathChars}ch`);
  }

  parts.push(`viewBox ${viewBox}`);

  const fill = tree.attributes?.fill;
  const stroke = tree.attributes?.stroke;
  if (fill) parts.push(`fill ${fill}`);
  if (stroke) parts.push(`stroke ${stroke}`);

  return parts.join(". ");
}

function countElementTypes(node: INode, counts: Map<string, number>): void {
  if (node.name && node.type === "element") {
    counts.set(node.name, (counts.get(node.name) ?? 0) + 1);
  }
  for (const child of node.children ?? []) {
    countElementTypes(child, counts);
  }
}

/**
 * Build an indented tree outline of the element hierarchy.
 */
export function buildTreeOutline(node: INode, indent: number = 0): string {
  const lines: string[] = [];
  const prefix = "  ".repeat(indent);
  let label = node.name;

  if (node.attributes?.id) label += `#${node.attributes.id}`;
  if (node.attributes?.class) label += `.${node.attributes.class}`;

  lines.push(`${prefix}${label}`);

  for (const child of node.children ?? []) {
    if (child.type === "element") {
      lines.push(buildTreeOutline(child, indent + 1));
    }
  }

  return lines.join("\n");
}
