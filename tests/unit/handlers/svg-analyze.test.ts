import { describe, it, expect, beforeEach } from "vitest";
import { handleSvgAnalyze } from "../../../src/handlers/svg-analyze.js";
import { createSessionState, setWorkingSvg } from "../../../src/state.js";
import type { SessionState } from "../../../src/types.js";

const SIMPLE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
  '<rect id="r1" class="box" x="10" y="10" width="80" height="80" fill="red" />' +
  '<circle id="c1" cx="50" cy="50" r="20" fill="blue" />' +
  '<text id="t1" x="50" y="50">Hello</text>' +
  "</svg>";

describe("handleSvgAnalyze", () => {
  let state: SessionState;

  beforeEach(async () => {
    state = createSessionState();
    await setWorkingSvg(state, SIMPLE_SVG);
  });

  it("returns metrics for the working SVG", async () => {
    const result = await handleSvgAnalyze({ includeTree: false }, state);
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(typeof parsed.byteCount).toBe("number");
    expect(typeof parsed.elementCount).toBe("number");
    expect(typeof parsed.estimatedTokens).toBe("number");
    expect(typeof parsed.nestingDepth).toBe("number");
    expect(typeof parsed.pathDataChars).toBe("number");
  });

  it("includes a description in the response", async () => {
    const result = await handleSvgAnalyze({}, state);
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(typeof parsed.description).toBe("string");
    expect(parsed.description.length).toBeGreaterThan(0);
  });

  it("does not include tree outline when includeTree is false", async () => {
    const result = await handleSvgAnalyze({ includeTree: false }, state);
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(parsed.tree).toBeUndefined();
  });

  it("includes tree outline when includeTree is true", async () => {
    const result = await handleSvgAnalyze({ includeTree: true }, state);
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    expect(typeof parsed.tree).toBe("string");
    expect(parsed.tree).toContain("svg");
    expect(parsed.tree).toContain("rect");
  });

  it("tree outline is correctly indented", async () => {
    const result = await handleSvgAnalyze({ includeTree: true }, state);
    const parsed = JSON.parse(
      (result.content[0] as { type: "text"; text: string }).text,
    );
    // Children should be indented (have leading spaces)
    const lines = parsed.tree.split("\n");
    const childLines = lines.slice(1); // everything after the root svg line
    for (const line of childLines) {
      if (line.trim().length > 0) {
        expect(line).toMatch(/^ /);
      }
    }
  });

  it("returns error when no working SVG is loaded", async () => {
    const emptyState = createSessionState();
    const result = await handleSvgAnalyze({ includeTree: false }, emptyState);
    expect(result.isError).toBe(true);
    const text = (result.content[0] as { type: "text"; text: string }).text;
    expect(text).toContain("Analysis failed");
  });
});
