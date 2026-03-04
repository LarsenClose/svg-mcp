import { describe, it, expect } from "vitest";
import { iterationChainTemplate } from "../../../src/templates/iteration-chain.js";

describe("iterationChainTemplate", () => {
  it("generates valid SVG with defaults", () => {
    const svg = iterationChainTemplate.generate({});

    expect(svg).toMatch(/^<svg/);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain("</svg>");
  });

  it("contains circle elements for nodes", () => {
    const svg = iterationChainTemplate.generate({});

    expect(svg).toContain("<circle");
  });

  it("contains line elements for transitions", () => {
    const svg = iterationChainTemplate.generate({});

    expect(svg).toContain("<line");
  });

  it("contains arrow marker definition", () => {
    const svg = iterationChainTemplate.generate({});

    expect(svg).toContain("<defs>");
    expect(svg).toContain("<marker");
    expect(svg).toContain('id="chain-arrow"');
  });

  it("creates correct number of circles for default steps", () => {
    const svg = iterationChainTemplate.generate({});

    // Default is 4 steps
    const circleMatches = svg.match(/<circle /g) ?? [];
    expect(circleMatches.length).toBe(4);
  });

  it("creates correct number of circles for custom steps", () => {
    const svg = iterationChainTemplate.generate({ steps: "6" });

    const circleMatches = svg.match(/<circle /g) ?? [];
    expect(circleMatches.length).toBe(6);
  });

  it("creates correct number of transition arrows between nodes", () => {
    const svg = iterationChainTemplate.generate({ steps: "4" });

    // 4 nodes => 3 arrows
    const lineMatches = svg.match(/<line /g) ?? [];
    expect(lineMatches.length).toBe(3);
  });

  it("accepts custom nodeRadius", () => {
    const svg = iterationChainTemplate.generate({ nodeRadius: "30" });

    expect(svg).toContain('r="30"');
  });

  it("accepts custom spacing affecting total width", () => {
    const defaultSvg = iterationChainTemplate.generate({
      steps: "3",
      spacing: "100",
    });
    const wideSvg = iterationChainTemplate.generate({
      steps: "3",
      spacing: "200",
    });

    const defaultWidth = parseInt(
      (defaultSvg.match(/width="(\d+)"/) ?? [])[1] ?? "0",
      10,
    );
    const wideWidth = parseInt(
      (wideSvg.match(/width="(\d+)"/) ?? [])[1] ?? "0",
      10,
    );

    expect(wideWidth).toBeGreaterThan(defaultWidth);
  });

  it("labels nodes starting from 0", () => {
    const svg = iterationChainTemplate.generate({ steps: "3" });

    expect(svg).toContain(">0<");
    expect(svg).toContain(">1<");
    expect(svg).toContain(">2<");
  });

  it("labels transitions as t0, t1, etc.", () => {
    const svg = iterationChainTemplate.generate({ steps: "3" });

    expect(svg).toContain(">t0<");
    expect(svg).toContain(">t1<");
  });

  it("assigns step ids to circle elements", () => {
    const svg = iterationChainTemplate.generate({ steps: "2" });

    expect(svg).toContain('id="step-0"');
    expect(svg).toContain('id="step-1"');
  });

  it("viewBox reflects computed dimensions", () => {
    // steps=2, nodeRadius=20, spacing=100, padding=40
    // totalW = (2-1)*100 + 20*2 + 40*2 = 100 + 40 + 80 = 220
    // totalH = 20*2 + 40*2 + 30 = 40 + 80 + 30 = 150
    const svg = iterationChainTemplate.generate({
      steps: "2",
      nodeRadius: "20",
      spacing: "100",
    });

    expect(svg).toContain('viewBox="0 0 220 150"');
  });
});
