import { describe, it, expect } from "vitest";
import { flowChartTemplate } from "../../../src/templates/flow-chart.js";

describe("flowChartTemplate", () => {
  it("generates valid SVG with defaults", () => {
    const svg = flowChartTemplate.generate({});

    expect(svg).toMatch(/^<svg/);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain("</svg>");
  });

  it("contains rect elements for nodes", () => {
    const svg = flowChartTemplate.generate({});

    expect(svg).toContain("<rect");
  });

  it("contains line elements for arrows", () => {
    const svg = flowChartTemplate.generate({});

    expect(svg).toContain("<line");
  });

  it("contains arrow marker definition", () => {
    const svg = flowChartTemplate.generate({});

    expect(svg).toContain("<defs>");
    expect(svg).toContain("<marker");
    expect(svg).toContain('id="arrowhead"');
  });

  it("supports TB direction (top-to-bottom)", () => {
    const svg = flowChartTemplate.generate({ direction: "TB" });

    expect(svg).toContain("TB");
  });

  it("supports LR direction (left-to-right)", () => {
    const svg = flowChartTemplate.generate({ direction: "LR" });

    expect(svg).toContain("LR");
  });

  it("creates correct number of nodes for default nodeCount", () => {
    const svg = flowChartTemplate.generate({});

    // Default nodeCount is 4 — one rect per node
    const rectMatches = svg.match(/<rect /g) ?? [];
    expect(rectMatches.length).toBe(4);
  });

  it("creates correct number of nodes for custom nodeCount", () => {
    const svg = flowChartTemplate.generate({ nodeCount: "6" });

    const rectMatches = svg.match(/<rect /g) ?? [];
    expect(rectMatches.length).toBe(6);
  });

  it("creates correct number of arrows between nodes", () => {
    const svg = flowChartTemplate.generate({ nodeCount: "4" });

    // 4 nodes => 3 connecting arrows
    const lineMatches = svg.match(/<line /g) ?? [];
    expect(lineMatches.length).toBe(3);
  });

  it("TB layout has vertical orientation with taller total height", () => {
    const tbSvg = flowChartTemplate.generate({
      direction: "TB",
      nodeCount: "3",
    });
    const lrSvg = flowChartTemplate.generate({
      direction: "LR",
      nodeCount: "3",
    });

    const tbHeight = parseInt(
      (tbSvg.match(/height="(\d+)"/) ?? [])[1] ?? "0",
      10,
    );
    const lrHeight = parseInt(
      (lrSvg.match(/height="(\d+)"/) ?? [])[1] ?? "0",
      10,
    );

    expect(tbHeight).toBeGreaterThan(lrHeight);
  });

  it("LR layout has wider total width than TB", () => {
    const tbSvg = flowChartTemplate.generate({
      direction: "TB",
      nodeCount: "3",
    });
    const lrSvg = flowChartTemplate.generate({
      direction: "LR",
      nodeCount: "3",
    });

    const tbWidth = parseInt(
      (tbSvg.match(/width="(\d+)"/) ?? [])[1] ?? "0",
      10,
    );
    const lrWidth = parseInt(
      (lrSvg.match(/width="(\d+)"/) ?? [])[1] ?? "0",
      10,
    );

    expect(lrWidth).toBeGreaterThan(tbWidth);
  });

  it("labels nodes as Step 1, Step 2, etc.", () => {
    const svg = flowChartTemplate.generate({ nodeCount: "3" });

    expect(svg).toContain("Step 1");
    expect(svg).toContain("Step 2");
    expect(svg).toContain("Step 3");
  });
});
