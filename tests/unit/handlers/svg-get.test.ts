import { describe, it, expect, beforeEach } from "vitest";
import { handleSvgGet } from "../../../src/handlers/svg-get.js";
import { createSessionState, setWorkingSvg } from "../../../src/state.js";
import type { SessionState } from "../../../src/types.js";

const SIMPLE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
  '<rect id="r1" class="box" x="10" y="10" width="80" height="80" fill="red" />' +
  '<circle id="c1" cx="50" cy="50" r="20" fill="blue" />' +
  '<text id="t1" x="50" y="50">Hello</text>' +
  "</svg>";

describe("handleSvgGet", () => {
  let state: SessionState;

  beforeEach(async () => {
    state = createSessionState();
    await setWorkingSvg(state, SIMPLE_SVG);
  });

  it("returns working SVG and metrics", async () => {
    const result = await handleSvgGet({ optimized: false }, state);
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(typeof parsed.svg).toBe("string");
    expect(parsed.svg).toContain("<svg");
    expect(parsed.metrics).toBeDefined();
    expect(typeof parsed.metrics.byteCount).toBe("number");
    expect(typeof parsed.metrics.elementCount).toBe("number");
  });

  it("returns the working SVG string unchanged when optimized is false", async () => {
    const result = await handleSvgGet({ optimized: false }, state);
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    // The returned SVG should be the same as the working SVG
    expect(parsed.svg).toBe(state.workingSvg);
  });

  it("returns optimized SVG when optimized is true", async () => {
    const result = await handleSvgGet({ optimized: true }, state);
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(typeof parsed.svg).toBe("string");
    expect(parsed.svg).toContain("<svg");
  });

  it("does not mutate working SVG when optimized is true", async () => {
    const originalSvg = state.workingSvg;
    await handleSvgGet({ optimized: true }, state);
    // handleSvgGet should not update state.workingSvg
    expect(state.workingSvg).toBe(originalSvg);
  });

  it("optimized output is smaller or equal in bytes", async () => {
    const originalBytes = Buffer.byteLength(state.workingSvg!, "utf-8");
    const result = await handleSvgGet({ optimized: true }, state);
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    const optimizedBytes = Buffer.byteLength(parsed.svg, "utf-8");
    // SVGO should not inflate the SVG
    expect(optimizedBytes).toBeLessThanOrEqual(originalBytes);
  });

  it("returns metrics that match the returned svg", async () => {
    const result = await handleSvgGet({ optimized: false }, state);
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(parsed.metrics.byteCount).toBe(
      Buffer.byteLength(parsed.svg, "utf-8"),
    );
  });

  it("uses default value of false for optimized when omitted", async () => {
    const result = await handleSvgGet({}, state);
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(parsed.svg).toBe(state.workingSvg);
  });

  it("returns error when no working SVG is loaded", async () => {
    const emptyState = createSessionState();
    const result = await handleSvgGet({ optimized: false }, emptyState);
    expect(result.isError).toBe(true);
    const text = (result.content[0] as { type: "text"; text: string }).text;
    expect(text).toContain("Export failed");
  });
});
