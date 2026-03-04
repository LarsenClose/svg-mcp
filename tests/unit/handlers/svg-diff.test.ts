import { describe, it, expect, beforeEach } from "vitest";
import { handleSvgDiff } from "../../../src/handlers/svg-diff.js";
import { createSessionState, setWorkingSvg } from "../../../src/state.js";
import type { SessionState } from "../../../src/types.js";

const SIMPLE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
  '<rect id="r1" class="box" x="10" y="10" width="80" height="80" fill="red" />' +
  '<circle id="c1" cx="50" cy="50" r="20" fill="blue" />' +
  '<text id="t1" x="50" y="50">Hello</text>' +
  "</svg>";

const MODIFIED_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">' +
  '<rect id="r1" class="box" x="10" y="10" width="80" height="80" fill="green" />' +
  '<circle id="c1" cx="50" cy="50" r="20" fill="blue" />' +
  "</svg>";

describe("handleSvgDiff", () => {
  let state: SessionState;

  beforeEach(async () => {
    state = createSessionState();
    await setWorkingSvg(state, SIMPLE_SVG);
  });

  it("compares two explicitly provided SVGs", async () => {
    const result = await handleSvgDiff(
      { svgA: SIMPLE_SVG, svgB: MODIFIED_SVG },
      state,
    );
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(Array.isArray(parsed.structural)).toBe(true);
    expect(typeof parsed.visualDiffPercent).toBe("number");
    expect(parsed.metricsA).toBeDefined();
    expect(parsed.metricsB).toBeDefined();
  });

  it("compares against working SVG when svgA is omitted", async () => {
    const result = await handleSvgDiff({ svgB: MODIFIED_SVG }, state);
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(Array.isArray(parsed.structural)).toBe(true);
  });

  it("returns structural diffs", async () => {
    const result = await handleSvgDiff(
      { svgA: SIMPLE_SVG, svgB: MODIFIED_SVG },
      state,
    );
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    // There should be at least some structural changes (width/height/viewBox changed,
    // fill of rect changed, text element removed)
    expect(parsed.structural.length).toBeGreaterThan(0);
    // Each diff entry should have type, path, detail
    for (const diff of parsed.structural) {
      expect(["added", "removed", "changed"]).toContain(diff.type);
      expect(typeof diff.path).toBe("string");
      expect(typeof diff.detail).toBe("string");
    }
  });

  it("returns visual diff percent as a number", async () => {
    const result = await handleSvgDiff(
      { svgA: SIMPLE_SVG, svgB: MODIFIED_SVG },
      state,
    );
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(parsed.visualDiffPercent).toBeGreaterThanOrEqual(0);
    expect(parsed.visualDiffPercent).toBeLessThanOrEqual(100);
  });

  it("returns zero visual diff percent for identical SVGs", async () => {
    const result = await handleSvgDiff(
      { svgA: SIMPLE_SVG, svgB: SIMPLE_SVG },
      state,
    );
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(parsed.visualDiffPercent).toBe(0);
  });

  it("returns non-zero structural diff for changed attributes", async () => {
    const result = await handleSvgDiff(
      { svgA: SIMPLE_SVG, svgB: MODIFIED_SVG },
      state,
    );
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    const changedDiffs = parsed.structural.filter(
      (d: { type: string }) => d.type === "changed",
    );
    expect(changedDiffs.length).toBeGreaterThan(0);
  });

  it("returns metricsA and metricsB with byte counts", async () => {
    const result = await handleSvgDiff(
      { svgA: SIMPLE_SVG, svgB: MODIFIED_SVG },
      state,
    );
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(typeof parsed.metricsA.byteCount).toBe("number");
    expect(typeof parsed.metricsB.byteCount).toBe("number");
    expect(parsed.metricsA.byteCount).toBeGreaterThan(0);
    expect(parsed.metricsB.byteCount).toBeGreaterThan(0);
  });

  it("returns error when no working SVG and svgA is omitted", async () => {
    const emptyState = createSessionState();
    const result = await handleSvgDiff({ svgB: MODIFIED_SVG }, emptyState);
    expect(result.isError).toBe(true);
    const text = (result.content[0] as { type: "text"; text: string }).text;
    expect(text).toContain("Diff failed");
  });
});
