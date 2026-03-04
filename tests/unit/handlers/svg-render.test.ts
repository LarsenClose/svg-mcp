import { describe, it, expect, beforeEach } from "vitest";
import { handleSvgRender } from "../../../src/handlers/svg-render.js";
import { createSessionState, setWorkingSvg } from "../../../src/state.js";
import type { SessionState } from "../../../src/types.js";
import { MAX_OUTPUT_BYTES } from "../../../src/types.js";

const SIMPLE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
  '<rect id="r1" class="box" x="10" y="10" width="80" height="80" fill="red" />' +
  '<circle id="c1" cx="50" cy="50" r="20" fill="blue" />' +
  '<text id="t1" x="50" y="50">Hello</text>' +
  "</svg>";

describe("handleSvgRender", () => {
  let state: SessionState;

  beforeEach(async () => {
    state = createSessionState();
    await setWorkingSvg(state, SIMPLE_SVG);
  });

  it("renders SVG to PNG base64", async () => {
    const result = await handleSvgRender({}, state);
    expect(result.isError).toBeUndefined();
    expect(result.content).toHaveLength(1);
    const item = result.content[0] as {
      type: string;
      data: string;
      mimeType: string;
    };
    expect(item.type).toBe("image");
    expect(item.mimeType).toBe("image/png");
    // base64 string should be non-empty
    expect(typeof item.data).toBe("string");
    expect(item.data.length).toBeGreaterThan(0);
    // Validate it is valid base64
    expect(() => Buffer.from(item.data, "base64")).not.toThrow();
  });

  it("renders with a specified width", async () => {
    const result = await handleSvgRender({ width: 200 }, state);
    expect(result.isError).toBeUndefined();
    const item = result.content[0] as {
      type: string;
      data: string;
      mimeType: string;
    };
    expect(item.type).toBe("image");
    expect(item.data.length).toBeGreaterThan(0);
  });

  it("renders with a specified height", async () => {
    const result = await handleSvgRender({ height: 150 }, state);
    expect(result.isError).toBeUndefined();
    const item = result.content[0] as {
      type: string;
      data: string;
      mimeType: string;
    };
    expect(item.type).toBe("image");
    expect(item.data.length).toBeGreaterThan(0);
  });

  it("renders with a custom background color", async () => {
    const result = await handleSvgRender({ background: "black" }, state);
    expect(result.isError).toBeUndefined();
    const item = result.content[0] as {
      type: string;
      data: string;
      mimeType: string;
    };
    expect(item.type).toBe("image");
  });

  it("returns error when no working SVG is loaded", async () => {
    const emptyState = createSessionState();
    const result = await handleSvgRender({}, emptyState);
    expect(result.isError).toBe(true);
    const text = (result.content[0] as { type: "text"; text: string }).text;
    expect(text).toContain("Render failed");
  });

  it("MAX_OUTPUT_BYTES constant is set to 3.5 MB", () => {
    // Verify the size guard constant is at the expected threshold
    // (3.5 * 1024 * 1024 = 3,670,016 bytes)
    expect(MAX_OUTPUT_BYTES).toBe(3.5 * 1024 * 1024);
  });
});
