import { describe, it, expect } from "vitest";
import { commutativeDiagramTemplate } from "../../../src/templates/commutative-diagram.js";

describe("commutativeDiagramTemplate", () => {
  it("generates valid SVG with defaults", () => {
    const svg = commutativeDiagramTemplate.generate({});

    expect(svg).toMatch(/^<svg/);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain("</svg>");
  });

  it("contains arrow marker definition", () => {
    const svg = commutativeDiagramTemplate.generate({});

    expect(svg).toContain("<defs>");
    expect(svg).toContain("<marker");
    expect(svg).toContain('id="cd-arrow"');
  });

  it("contains text elements for object labels", () => {
    const svg = commutativeDiagramTemplate.generate({});

    expect(svg).toContain("<text");
  });

  it("contains line elements for morphism arrows", () => {
    const svg = commutativeDiagramTemplate.generate({});

    expect(svg).toContain("<line");
  });

  it("default 2x2 generates four object labels A B C D", () => {
    const svg = commutativeDiagramTemplate.generate({});

    expect(svg).toContain(">A<");
    expect(svg).toContain(">B<");
    expect(svg).toContain(">C<");
    expect(svg).toContain(">D<");
  });

  it("accepts custom rows and cols", () => {
    const svg = commutativeDiagramTemplate.generate({ rows: "1", cols: "3" });

    // 1x3 grid => labels A, B, C
    expect(svg).toContain(">A<");
    expect(svg).toContain(">B<");
    expect(svg).toContain(">C<");
  });

  it("3x3 grid generates nine object labels", () => {
    const svg = commutativeDiagramTemplate.generate({ rows: "3", cols: "3" });

    for (const label of ["A", "B", "C", "D", "E", "F", "G", "H", "I"]) {
      expect(svg).toContain(`>${label}<`);
    }
  });

  it("contains object labels via id attributes", () => {
    const svg = commutativeDiagramTemplate.generate({});

    expect(svg).toContain('id="obj-A"');
    expect(svg).toContain('id="obj-B"');
  });

  it("viewBox reflects rows and cols dimensions", () => {
    const svg = commutativeDiagramTemplate.generate({ rows: "2", cols: "2" });

    // cellW=120, cellH=100, padding=40
    // totalW = 2*120 + 40*2 = 320, totalH = 2*100 + 40*2 = 280
    expect(svg).toContain('viewBox="0 0 320 280"');
  });

  it("includes horizontal arrow labels for morphisms", () => {
    const svg = commutativeDiagramTemplate.generate({ rows: "1", cols: "2" });

    // Horizontal morphism label is 'f'
    expect(svg).toContain(">f<");
  });

  it("includes vertical arrow labels for morphisms in multi-row diagrams", () => {
    const svg = commutativeDiagramTemplate.generate({ rows: "2", cols: "1" });

    // Vertical morphism label is 'g'
    expect(svg).toContain(">g<");
  });
});
