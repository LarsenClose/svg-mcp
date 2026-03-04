import { describe, it, expect, beforeEach } from "vitest";
import { handleSvgOptimize } from "../../../src/handlers/svg-optimize.js";
import { createSessionState, setWorkingSvg } from "../../../src/state.js";
import type { SessionState } from "../../../src/types.js";

const SIMPLE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
  '<rect id="r1" class="box" x="10" y="10" width="80" height="80" fill="red" />' +
  '<circle id="c1" cx="50" cy="50" r="20" fill="blue" />' +
  '<text id="t1" x="50" y="50">Hello</text>' +
  "</svg>";

describe("handleSvgOptimize", () => {
  let state: SessionState;

  beforeEach(async () => {
    state = createSessionState();
    await setWorkingSvg(state, SIMPLE_SVG);
  });

  it("optimizes with default preset", async () => {
    const result = await handleSvgOptimize({ preset: "default" }, state);
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(parsed.before).toBeDefined();
    expect(parsed.after).toBeDefined();
    expect(parsed.reduction).toMatch(/%$/);
    expect(state.workingSvg).not.toBeNull();
  });

  it("optimizes with conservative preset", async () => {
    const result = await handleSvgOptimize({ preset: "conservative" }, state);
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(parsed.before.bytes).toBeGreaterThan(0);
    expect(parsed.after.bytes).toBeGreaterThan(0);
  });

  it("optimizes with aggressive preset", async () => {
    const result = await handleSvgOptimize({ preset: "aggressive" }, state);
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(parsed.reduction).toBeDefined();
  });

  it("uses default preset when preset is omitted", async () => {
    const result = await handleSvgOptimize({}, state);
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(parsed.before).toBeDefined();
    expect(parsed.after).toBeDefined();
  });

  it("returns before and after metrics", async () => {
    const result = await handleSvgOptimize({ preset: "default" }, state);
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(typeof parsed.before.bytes).toBe("number");
    expect(typeof parsed.before.elements).toBe("number");
    expect(typeof parsed.before.estimatedTokens).toBe("number");
    expect(typeof parsed.after.bytes).toBe("number");
    expect(typeof parsed.after.elements).toBe("number");
    expect(typeof parsed.after.estimatedTokens).toBe("number");
  });

  it("updates working SVG after optimization", async () => {
    await handleSvgOptimize({ preset: "default" }, state);
    // The working SVG should have changed (SVGO typically removes whitespace / redundant attrs)
    // We cannot guarantee it changes for all SVGs, but it should be non-null and a string
    expect(typeof state.workingSvg).toBe("string");
    expect(state.workingSvg).toContain("<svg");
  });

  it("pushes previous SVG to history before optimizing", async () => {
    expect(state.history).toHaveLength(0);
    await handleSvgOptimize({ preset: "default" }, state);
    expect(state.history).toHaveLength(1);
  });

  it("returns error when no working SVG is loaded", async () => {
    const emptyState = createSessionState();
    const result = await handleSvgOptimize({ preset: "default" }, emptyState);
    expect(result.isError).toBe(true);
    const text = (result.content[0] as { type: "text"; text: string }).text;
    expect(text).toContain("Optimization failed");
  });
});
