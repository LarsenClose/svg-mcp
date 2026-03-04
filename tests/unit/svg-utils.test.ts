import { describe, it, expect } from "vitest";
import { parse as parseSvg } from "svgson";
import {
  sanitizeSvg,
  validateSvg,
  computeMetrics,
  describeSvg,
  buildTreeOutline,
} from "../../src/svg-utils.js";

const SIMPLE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
  '<rect id="r1" class="box" x="10" y="10" width="80" height="80" fill="red" />' +
  '<circle id="c1" cx="50" cy="50" r="20" fill="blue" />' +
  '<text id="t1" x="50" y="50">Hello</text>' +
  "</svg>";

describe("sanitizeSvg", () => {
  it("removes script elements", () => {
    const malicious =
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect /></svg>';
    const result = sanitizeSvg(malicious);
    expect(result).not.toContain("<script");
    expect(result).not.toContain("alert(1)");
  });

  it("removes event handler attributes", () => {
    const malicious =
      '<svg xmlns="http://www.w3.org/2000/svg"><rect onclick="alert(1)" onmouseover="bad()" /></svg>';
    const result = sanitizeSvg(malicious);
    expect(result).not.toContain("onclick");
    expect(result).not.toContain("onmouseover");
  });

  it("preserves valid SVG elements and attributes", () => {
    const result = sanitizeSvg(SIMPLE_SVG);
    expect(result).toContain("<rect");
    expect(result).toContain("<circle");
    expect(result).toContain("<text");
    expect(result).toContain('fill="red"');
    expect(result).toContain('fill="blue"');
    expect(result).toContain("viewBox");
  });

  it("preserves nested structural elements", () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="clip"><rect width="50" height="50" /></clipPath></defs></svg>';
    const result = sanitizeSvg(svg);
    expect(result).toContain("defs");
    expect(result).toContain("clipPath");
  });
});

describe("validateSvg", () => {
  it("accepts valid SVG starting with <svg", () => {
    expect(() => validateSvg(SIMPLE_SVG)).not.toThrow();
  });

  it("accepts valid SVG starting with <?xml declaration", () => {
    const xmlSvg =
      '<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg"><rect /></svg>';
    expect(() => validateSvg(xmlSvg)).not.toThrow();
  });

  it("rejects non-SVG strings", () => {
    expect(() => validateSvg("<div>not svg</div>")).toThrow(
      "Invalid SVG: must start with <svg or <?xml declaration",
    );
  });

  it("rejects empty string", () => {
    expect(() => validateSvg("")).toThrow(
      "Invalid SVG: must start with <svg or <?xml declaration",
    );
  });

  it("rejects strings without closing tag", () => {
    // A string that starts with <svg but has no closing tag or self-close
    expect(() =>
      validateSvg("<svg xmlns='http://www.w3.org/2000/svg'>no close"),
    ).toThrow("Invalid SVG: missing closing </svg> tag");
  });
});

describe("computeMetrics", () => {
  it("returns correct element count", async () => {
    const tree = await parseSvg(SIMPLE_SVG);
    const metrics = computeMetrics(SIMPLE_SVG, tree);
    // svg + rect + circle + text element + text node "Hello" = 5 nodes
    expect(metrics.elementCount).toBe(5);
  });

  it("returns correct byte count", async () => {
    const tree = await parseSvg(SIMPLE_SVG);
    const metrics = computeMetrics(SIMPLE_SVG, tree);
    expect(metrics.byteCount).toBe(Buffer.byteLength(SIMPLE_SVG, "utf-8"));
  });

  it("returns estimated tokens as ceil of byteCount / 4", async () => {
    const tree = await parseSvg(SIMPLE_SVG);
    const metrics = computeMetrics(SIMPLE_SVG, tree);
    expect(metrics.estimatedTokens).toBe(
      Math.ceil(Buffer.byteLength(SIMPLE_SVG, "utf-8") / 4),
    );
  });

  it("returns pathDataChars for SVGs with paths", async () => {
    const pathSvg =
      '<svg xmlns="http://www.w3.org/2000/svg"><path d="M10 10 L90 90 Z" /></svg>';
    const tree = await parseSvg(pathSvg);
    const metrics = computeMetrics(pathSvg, tree);
    expect(metrics.pathDataChars).toBe("M10 10 L90 90 Z".length);
  });

  it("returns zero pathDataChars when no paths", async () => {
    const tree = await parseSvg(SIMPLE_SVG);
    const metrics = computeMetrics(SIMPLE_SVG, tree);
    expect(metrics.pathDataChars).toBe(0);
  });

  it("returns nesting depth", async () => {
    const tree = await parseSvg(SIMPLE_SVG);
    const metrics = computeMetrics(SIMPLE_SVG, tree);
    // svg (0) -> rect/circle/text-element (1) -> text-node "Hello" (2), so depth is 2
    expect(metrics.nestingDepth).toBe(2);
  });
});

describe("describeSvg", () => {
  it("returns compact description containing dimensions", async () => {
    const tree = await parseSvg(SIMPLE_SVG);
    const desc = describeSvg(tree);
    expect(desc).toContain("SVG 100x100");
  });

  it("includes viewBox in description", async () => {
    const tree = await parseSvg(SIMPLE_SVG);
    const desc = describeSvg(tree);
    expect(desc).toContain("viewBox 0 0 100 100");
  });

  it("lists element type counts", async () => {
    const tree = await parseSvg(SIMPLE_SVG);
    const desc = describeSvg(tree);
    expect(desc).toContain("rect");
    expect(desc).toContain("circle");
    expect(desc).toContain("text");
  });

  it("includes path data size when paths present", async () => {
    const pathSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
      '<path d="M10 10 L90 90 Z" />' +
      "</svg>";
    const tree = await parseSvg(pathSvg);
    const desc = describeSvg(tree);
    expect(desc).toContain("path data");
    expect(desc).toContain("ch");
  });

  it("shows auto for missing width/height", async () => {
    const noSizeSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect /></svg>';
    const tree = await parseSvg(noSizeSvg);
    const desc = describeSvg(tree);
    expect(desc).toContain("SVG auto");
  });
});

describe("buildTreeOutline", () => {
  it("returns indented outline of element hierarchy", async () => {
    const tree = await parseSvg(SIMPLE_SVG);
    const outline = buildTreeOutline(tree);
    expect(outline).toContain("svg");
    expect(outline).toContain("  rect#r1.box");
    expect(outline).toContain("  circle#c1");
    expect(outline).toContain("  text#t1");
  });

  it("indents children relative to parent", async () => {
    const nestedSvg =
      '<svg xmlns="http://www.w3.org/2000/svg">' +
      '<g id="group"><rect id="r1" /></g>' +
      "</svg>";
    const tree = await parseSvg(nestedSvg);
    const outline = buildTreeOutline(tree);
    const lines = outline.split("\n");
    const gLine = lines.find((l) => l.includes("g#group"));
    const rectLine = lines.find((l) => l.includes("rect#r1"));
    expect(gLine).toBeDefined();
    expect(rectLine).toBeDefined();
    // rect should be indented more than g
    const gIndent = gLine!.length - gLine!.trimStart().length;
    const rectIndent = rectLine!.length - rectLine!.trimStart().length;
    expect(rectIndent).toBeGreaterThan(gIndent);
  });

  it("includes id and class decorators in labels", async () => {
    const tree = await parseSvg(SIMPLE_SVG);
    const outline = buildTreeOutline(tree);
    // r1 has both id and class
    expect(outline).toContain("rect#r1.box");
  });
});
