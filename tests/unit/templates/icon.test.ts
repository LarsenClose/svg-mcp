import { describe, it, expect } from "vitest";
import { iconTemplate } from "../../../src/templates/icon.js";

describe("iconTemplate", () => {
  it("generates valid SVG with defaults", () => {
    const svg = iconTemplate.generate({});

    expect(svg).toMatch(/^<svg/);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('width="24"');
    expect(svg).toContain('height="24"');
    expect(svg).toContain('stroke-width="2"');
    expect(svg).toContain("</svg>");
  });

  it("accepts custom size", () => {
    const svg = iconTemplate.generate({ size: "48" });

    expect(svg).toContain('width="48"');
    expect(svg).toContain('height="48"');
  });

  it("accepts custom strokeWidth", () => {
    const svg = iconTemplate.generate({ strokeWidth: "3" });

    expect(svg).toContain('stroke-width="3"');
  });

  it("accepts both custom size and strokeWidth", () => {
    const svg = iconTemplate.generate({ size: "32", strokeWidth: "1.5" });

    expect(svg).toContain('width="32"');
    expect(svg).toContain('height="32"');
    expect(svg).toContain('stroke-width="1.5"');
  });

  it("output contains correct viewBox matching size", () => {
    const svg = iconTemplate.generate({ size: "24" });

    expect(svg).toContain('viewBox="0 0 24 24"');
  });

  it("viewBox reflects custom size", () => {
    const svg = iconTemplate.generate({ size: "64" });

    expect(svg).toContain('viewBox="0 0 64 64"');
  });

  it("sets fill to none and stroke to currentColor", () => {
    const svg = iconTemplate.generate({});

    expect(svg).toContain('fill="none"');
    expect(svg).toContain('stroke="currentColor"');
  });
});
