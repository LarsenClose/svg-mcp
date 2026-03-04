import { describe, it, expect, beforeEach } from "vitest";
import { handleSvgCreate } from "../../../src/handlers/svg-create.js";
import { createSessionState } from "../../../src/state.js";
import type { SessionState } from "../../../src/types.js";

const SIMPLE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
  '<rect id="r1" class="box" x="10" y="10" width="80" height="80" fill="red" />' +
  '<circle id="c1" cx="50" cy="50" r="20" fill="blue" />' +
  '<text id="t1" x="50" y="50">Hello</text>' +
  "</svg>";

describe("handleSvgCreate", () => {
  let state: SessionState;

  beforeEach(() => {
    state = createSessionState();
  });

  it("creates SVG from raw string", async () => {
    const result = await handleSvgCreate({ svg: SIMPLE_SVG }, state);
    expect(result.isError).toBeUndefined();
    expect(result.content[0].type).toBe("text");
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(parsed.description).toBeDefined();
    expect(parsed.metrics).toBeDefined();
    expect(state.workingSvg).not.toBeNull();
  });

  it("creates SVG from template", async () => {
    const result = await handleSvgCreate({ template: "icon" }, state);
    expect(result.isError).toBeUndefined();
    expect(result.content[0].type).toBe("text");
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(parsed.description).toContain("SVG");
    expect(state.workingSvg).toContain("<svg");
  });

  it("returns error when neither svg nor template provided", async () => {
    const result = await handleSvgCreate({}, state);
    expect(result.isError).toBe(true);
    const text = (result.content[0] as { type: "text"; text: string }).text;
    expect(text).toContain("Either 'svg' or 'template' must be provided");
  });

  it("sanitizes input by removing XSS vectors", async () => {
    const xss =
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">' +
      "<script>alert(1)</script>" +
      '<rect onclick="bad()" />' +
      "</svg>";
    const result = await handleSvgCreate({ svg: xss }, state);
    expect(result.isError).toBeUndefined();
    expect(state.workingSvg).not.toContain("<script");
    expect(state.workingSvg).not.toContain("onclick");
    expect(state.workingSvg).not.toContain("alert");
  });

  it("returns metrics in the response", async () => {
    const result = await handleSvgCreate({ svg: SIMPLE_SVG }, state);
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(typeof parsed.metrics.byteCount).toBe("number");
    expect(typeof parsed.metrics.elementCount).toBe("number");
    expect(typeof parsed.metrics.estimatedTokens).toBe("number");
    expect(typeof parsed.metrics.nestingDepth).toBe("number");
    expect(typeof parsed.metrics.pathDataChars).toBe("number");
  });

  it("returns a description in the response", async () => {
    const result = await handleSvgCreate({ svg: SIMPLE_SVG }, state);
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(typeof parsed.description).toBe("string");
    expect(parsed.description.length).toBeGreaterThan(0);
  });

  it("pushes previous SVG to history on replacement", async () => {
    // First create
    await handleSvgCreate({ svg: SIMPLE_SVG }, state);
    const firstSvg = state.workingSvg;

    // Second create — should push first into history
    const anotherSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect /></svg>';
    await handleSvgCreate({ svg: anotherSvg }, state);

    expect(state.history).toHaveLength(1);
    expect(state.history[0]).toBe(firstSvg);
  });

  it("returns error for invalid SVG string", async () => {
    const result = await handleSvgCreate({ svg: "<div>not svg</div>" }, state);
    expect(result.isError).toBe(true);
    const text = (result.content[0] as { type: "text"; text: string }).text;
    expect(text).toContain("Failed to create SVG");
  });
});
