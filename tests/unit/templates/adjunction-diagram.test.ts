import { describe, it, expect } from "vitest";
import { adjunctionDiagramTemplate } from "../../../src/templates/adjunction-diagram.js";

describe("adjunctionDiagramTemplate", () => {
  it("generates valid SVG with defaults", () => {
    const svg = adjunctionDiagramTemplate.generate({});

    expect(svg).toMatch(/^<svg/);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain("</svg>");
  });

  it("contains arrow marker definition", () => {
    const svg = adjunctionDiagramTemplate.generate({});

    expect(svg).toContain("<defs>");
    expect(svg).toContain("<marker");
    expect(svg).toContain('id="adj-arrow"');
  });

  it("contains line elements for functor arrows", () => {
    const svg = adjunctionDiagramTemplate.generate({});

    expect(svg).toContain("<line");
  });

  it("contains text elements for labels", () => {
    const svg = adjunctionDiagramTemplate.generate({});

    expect(svg).toContain("<text");
  });

  it("renders default category labels C and D", () => {
    const svg = adjunctionDiagramTemplate.generate({});

    expect(svg).toContain(">C<");
    expect(svg).toContain(">D<");
  });

  it("renders default functor labels F and G", () => {
    const svg = adjunctionDiagramTemplate.generate({});

    expect(svg).toContain(">F<");
    expect(svg).toContain(">G<");
  });

  it("contains both functor labels for default functors", () => {
    const svg = adjunctionDiagramTemplate.generate({});

    // Both F and G must appear as text content
    const textContents =
      svg.match(/>([^<]+)</g)?.map((m) => m.slice(1, -1)) ?? [];
    expect(textContents).toContain("F");
    expect(textContents).toContain("G");
  });

  it("accepts custom categories", () => {
    const svg = adjunctionDiagramTemplate.generate({ categories: "A,B" });

    expect(svg).toContain(">A<");
    expect(svg).toContain(">B<");
    expect(svg).not.toContain(">C<");
    expect(svg).not.toContain(">D<");
  });

  it("accepts custom functors", () => {
    const svg = adjunctionDiagramTemplate.generate({ functors: "L,R" });

    expect(svg).toContain(">L<");
    expect(svg).toContain(">R<");
    expect(svg).not.toContain(">F<");
    expect(svg).not.toContain(">G<");
  });

  it("accepts custom categories and functors together", () => {
    const svg = adjunctionDiagramTemplate.generate({
      categories: "Set,Ab",
      functors: "Free,Forget",
    });

    expect(svg).toContain(">Set<");
    expect(svg).toContain(">Ab<");
    expect(svg).toContain(">Free<");
    expect(svg).toContain(">Forget<");
  });

  it("assigns cat id attributes for category nodes", () => {
    const svg = adjunctionDiagramTemplate.generate({ categories: "X,Y" });

    expect(svg).toContain('id="cat-X"');
    expect(svg).toContain('id="cat-Y"');
  });

  it("contains adjunction symbol in output", () => {
    const svg = adjunctionDiagramTemplate.generate({});

    // The adjunction turnstile symbol ⊣ encoded as &#x22A3;
    expect(svg).toContain("&#x22A3;");
  });

  it("has fixed dimensions of 300x160", () => {
    const svg = adjunctionDiagramTemplate.generate({});

    expect(svg).toContain('width="300"');
    expect(svg).toContain('height="160"');
    expect(svg).toContain('viewBox="0 0 300 160"');
  });
});
