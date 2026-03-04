import { describe, it, expect } from "vitest";
import { comparisonTableTemplate } from "../../../src/templates/comparison-table.js";

describe("comparisonTableTemplate", () => {
  it("generates valid SVG with defaults", () => {
    const svg = comparisonTableTemplate.generate({});

    expect(svg).toMatch(/^<svg/);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain("</svg>");
  });

  it("contains rect elements for cells", () => {
    const svg = comparisonTableTemplate.generate({});

    expect(svg).toContain("<rect");
  });

  it("contains text elements for cell labels", () => {
    const svg = comparisonTableTemplate.generate({});

    expect(svg).toContain("<text");
  });

  it("accepts custom rows and cols", () => {
    const svg = comparisonTableTemplate.generate({ rows: "5", cols: "3" });

    // 3 cols header row + 5 data rows * 3 cols = 18 rects total
    const rectMatches = svg.match(/<rect/g) ?? [];
    expect(rectMatches.length).toBe(18);
  });

  it("accepts custom cellWidth", () => {
    const svg = comparisonTableTemplate.generate({
      cols: "2",
      cellWidth: "300",
    });

    // total width = 2 * 300 = 600
    expect(svg).toContain('width="600"');
  });

  it("accepts custom cellHeight", () => {
    const svg = comparisonTableTemplate.generate({
      rows: "3",
      cols: "1",
      cellHeight: "60",
    });

    // total height = (3 + 1) * 60 = 240
    expect(svg).toContain('height="240"');
  });

  it("uses default column labels when headers not provided", () => {
    const svg = comparisonTableTemplate.generate({ cols: "2" });

    expect(svg).toContain("Col 1");
    expect(svg).toContain("Col 2");
  });

  it("includes header text when headers provided", () => {
    const svg = comparisonTableTemplate.generate({ headers: "Name,Value" });

    expect(svg).toContain("Name");
    expect(svg).toContain("Value");
  });

  it("partial headers fall back to default label for missing columns", () => {
    const svg = comparisonTableTemplate.generate({
      cols: "3",
      headers: "Alpha",
    });

    expect(svg).toContain("Alpha");
    expect(svg).toContain("Col 2");
    expect(svg).toContain("Col 3");
  });

  it("viewBox matches computed dimensions", () => {
    const svg = comparisonTableTemplate.generate({
      rows: "2",
      cols: "2",
      cellWidth: "100",
      cellHeight: "50",
    });

    // totalW = 2*100 = 200, totalH = (2+1)*50 = 150
    expect(svg).toContain('viewBox="0 0 200 150"');
  });
});
