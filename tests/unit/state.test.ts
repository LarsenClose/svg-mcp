import { describe, it, expect, beforeEach } from "vitest";
import {
  createSessionState,
  pushHistory,
  setWorkingSvg,
  syncTreeToSvg,
  requireWorkingSvg,
} from "../../src/state.js";
import type { SessionState } from "../../src/types.js";
import { MAX_HISTORY } from "../../src/types.js";

const SIMPLE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
  '<rect id="r1" class="box" x="10" y="10" width="80" height="80" fill="red" />' +
  '<circle id="c1" cx="50" cy="50" r="20" fill="blue" />' +
  '<text id="t1" x="50" y="50">Hello</text>' +
  "</svg>";

describe("createSessionState", () => {
  it("returns correct initial state", () => {
    const state = createSessionState();
    expect(state.workingSvg).toBeNull();
    expect(state.workingTree).toBeNull();
    expect(state.history).toEqual([]);
    expect(state.maxHistory).toBe(MAX_HISTORY);
  });
});

describe("pushHistory", () => {
  let state: SessionState;

  beforeEach(() => {
    state = createSessionState();
  });

  it("pushes to history array when workingSvg is set", async () => {
    await setWorkingSvg(state, SIMPLE_SVG);
    pushHistory(state);
    expect(state.history).toHaveLength(1);
    expect(state.history[0]).toBe(state.workingSvg);
  });

  it("does nothing when workingSvg is null", () => {
    pushHistory(state);
    expect(state.history).toHaveLength(0);
  });

  it("respects maxHistory limit", async () => {
    // Load SVGs and push until we exceed the limit
    for (let i = 0; i <= MAX_HISTORY + 2; i++) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${i}" height="${i}"><rect /></svg>`;
      await setWorkingSvg(state, svg);
      pushHistory(state);
    }
    expect(state.history.length).toBeLessThanOrEqual(MAX_HISTORY);
  });

  it("evicts oldest entry when limit is exceeded", async () => {
    // Set maxHistory to a small value for easy testing
    state.maxHistory = 2;

    const svgA =
      '<svg xmlns="http://www.w3.org/2000/svg"><rect id="a" /></svg>';
    const svgB =
      '<svg xmlns="http://www.w3.org/2000/svg"><rect id="b" /></svg>';
    const svgC =
      '<svg xmlns="http://www.w3.org/2000/svg"><rect id="c" /></svg>';

    await setWorkingSvg(state, svgA);
    pushHistory(state);

    await setWorkingSvg(state, svgB);
    pushHistory(state);

    // History is now [svgA_sanitized, svgB_sanitized]
    const historyAfterTwo = [...state.history];
    expect(historyAfterTwo).toHaveLength(2);

    await setWorkingSvg(state, svgC);
    pushHistory(state);

    // Now svgA should have been evicted; history should still be length 2
    expect(state.history).toHaveLength(2);
    // The oldest (first) entry should no longer be the very first push
    expect(state.history[0]).toBe(historyAfterTwo[1]);
  });
});

describe("setWorkingSvg", () => {
  it("sets both workingSvg and workingTree", async () => {
    const state = createSessionState();
    await setWorkingSvg(state, SIMPLE_SVG);
    expect(state.workingSvg).toBe(SIMPLE_SVG);
    expect(state.workingTree).not.toBeNull();
    expect(state.workingTree!.name).toBe("svg");
  });
});

describe("syncTreeToSvg", () => {
  it("syncs tree back to svg string", async () => {
    const state = createSessionState();
    await setWorkingSvg(state, SIMPLE_SVG);

    // Mutate the tree directly
    state.workingTree!.attributes["data-mutated"] = "yes";

    await syncTreeToSvg(state);

    expect(state.workingSvg).toContain("data-mutated");
  });

  it("does nothing when workingTree is null", async () => {
    const state = createSessionState();
    // workingTree is null, workingSvg is null — should not throw
    await expect(syncTreeToSvg(state)).resolves.toBeUndefined();
    expect(state.workingSvg).toBeNull();
  });
});

describe("requireWorkingSvg", () => {
  it("throws when no working SVG is loaded", () => {
    const state = createSessionState();
    expect(() => requireWorkingSvg(state)).toThrow(
      "No working SVG. Use svg_create to load or create an SVG first.",
    );
  });

  it("returns svg and tree when present", async () => {
    const state = createSessionState();
    await setWorkingSvg(state, SIMPLE_SVG);
    const result = requireWorkingSvg(state);
    expect(result.svg).toBe(SIMPLE_SVG);
    expect(result.tree).not.toBeNull();
    expect(result.tree.name).toBe("svg");
  });
});
