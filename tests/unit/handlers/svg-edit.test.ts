import { describe, it, expect, beforeEach } from "vitest";
import { handleSvgEdit } from "../../../src/handlers/svg-edit.js";
import { createSessionState, setWorkingSvg } from "../../../src/state.js";
import type { SessionState } from "../../../src/types.js";

const SIMPLE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
  '<rect id="r1" class="box" x="10" y="10" width="80" height="80" fill="red" />' +
  '<circle id="c1" cx="50" cy="50" r="20" fill="blue" />' +
  '<text id="t1" x="50" y="50">Hello</text>' +
  "</svg>";

describe("handleSvgEdit", () => {
  let state: SessionState;

  beforeEach(async () => {
    state = createSessionState();
    await setWorkingSvg(state, SIMPLE_SVG);
  });

  describe("setAttribute", () => {
    it("sets an attribute on matching elements", async () => {
      const result = await handleSvgEdit(
        {
          operations: [
            {
              op: "setAttribute",
              selector: "#r1",
              attribute: "fill",
              value: "green",
            },
          ],
        },
        state,
      );
      expect(result.isError).toBeUndefined();
      expect(state.workingSvg).toContain('fill="green"');
    });

    it("sets attributes on multiple matching elements", async () => {
      const result = await handleSvgEdit(
        {
          operations: [
            {
              op: "setAttribute",
              selector: ".box",
              attribute: "opacity",
              value: "0.5",
            },
          ],
        },
        state,
      );
      expect(result.isError).toBeUndefined();
      const parsed = JSON.parse(
        (result.content[0] as { type: "text"; text: string }).text,
      );
      expect(parsed.operationsApplied).toBe(1);
    });

    it("returns error when selector matches nothing", async () => {
      const result = await handleSvgEdit(
        {
          operations: [
            {
              op: "setAttribute",
              selector: "#nonexistent",
              attribute: "fill",
              value: "green",
            },
          ],
        },
        state,
      );
      expect(result.isError).toBe(true);
    });
  });

  describe("removeAttribute", () => {
    it("removes an attribute from matching elements", async () => {
      const result = await handleSvgEdit(
        {
          operations: [
            { op: "removeAttribute", selector: "#r1", attribute: "fill" },
          ],
        },
        state,
      );
      expect(result.isError).toBeUndefined();
      // After removal, the rect should not have fill="red"
      expect(state.workingSvg).not.toMatch(/id="r1"[^>]*fill="red"/);
    });

    it("returns error when selector matches nothing", async () => {
      const result = await handleSvgEdit(
        {
          operations: [
            { op: "removeAttribute", selector: "#ghost", attribute: "fill" },
          ],
        },
        state,
      );
      expect(result.isError).toBe(true);
    });
  });

  describe("addElement", () => {
    it("appends element to parent by default", async () => {
      const result = await handleSvgEdit(
        {
          operations: [
            {
              op: "addElement",
              parentSelector: "svg",
              element: "line",
              attributes: {
                x1: "0",
                y1: "0",
                x2: "100",
                y2: "100",
                stroke: "black",
              },
            },
          ],
        },
        state,
      );
      expect(result.isError).toBeUndefined();
      expect(state.workingSvg).toContain("<line");
    });

    it("prepends element to parent", async () => {
      await handleSvgEdit(
        {
          operations: [
            {
              op: "addElement",
              parentSelector: "svg",
              element: "line",
              attributes: { x1: "0", y1: "0", x2: "10", y2: "10" },
              position: "prepend",
            },
          ],
        },
        state,
      );
      // line should now appear before rect in the output
      const lineIdx = state.workingSvg!.indexOf("<line");
      const rectIdx = state.workingSvg!.indexOf("<rect");
      expect(lineIdx).toBeLessThan(rectIdx);
    });

    it("inserts element at a numeric index", async () => {
      await handleSvgEdit(
        {
          operations: [
            {
              op: "addElement",
              parentSelector: "svg",
              element: "ellipse",
              attributes: { cx: "50", cy: "50", rx: "10", ry: "5" },
              position: 1,
            },
          ],
        },
        state,
      );
      expect(state.workingSvg).toContain("<ellipse");
    });
  });

  describe("removeElement", () => {
    it("removes the targeted element", async () => {
      const result = await handleSvgEdit(
        {
          operations: [{ op: "removeElement", selector: "#c1" }],
        },
        state,
      );
      expect(result.isError).toBeUndefined();
      expect(state.workingSvg).not.toContain('id="c1"');
    });

    it("returns error when selector matches nothing", async () => {
      const result = await handleSvgEdit(
        {
          operations: [{ op: "removeElement", selector: "#ghost" }],
        },
        state,
      );
      expect(result.isError).toBe(true);
    });
  });

  describe("replaceElement", () => {
    it("replaces element with a new one", async () => {
      const result = await handleSvgEdit(
        {
          operations: [
            {
              op: "replaceElement",
              selector: "#r1",
              newElement:
                '<ellipse id="e1" cx="50" cy="50" rx="40" ry="40" fill="purple" />',
            },
          ],
        },
        state,
      );
      expect(result.isError).toBeUndefined();
      expect(state.workingSvg).toContain("<ellipse");
      expect(state.workingSvg).not.toContain('<rect id="r1"');
    });
  });

  describe("setTextContent", () => {
    it("sets text content of matching element", async () => {
      const result = await handleSvgEdit(
        {
          operations: [
            { op: "setTextContent", selector: "#t1", text: "World" },
          ],
        },
        state,
      );
      expect(result.isError).toBeUndefined();
      expect(state.workingSvg).toContain("World");
    });

    it("returns error when selector matches nothing", async () => {
      const result = await handleSvgEdit(
        {
          operations: [
            { op: "setTextContent", selector: "#ghost", text: "boom" },
          ],
        },
        state,
      );
      expect(result.isError).toBe(true);
    });
  });

  describe("moveElement", () => {
    it("moves element to a new parent", async () => {
      // First add a group to move into
      await handleSvgEdit(
        {
          operations: [
            {
              op: "addElement",
              parentSelector: "svg",
              element: "g",
              attributes: { id: "grp" },
            },
          ],
        },
        state,
      );

      // Now move #c1 into #grp
      const result = await handleSvgEdit(
        {
          operations: [
            {
              op: "moveElement",
              selector: "#c1",
              parentSelector: "#grp",
              position: "append",
            },
          ],
        },
        state,
      );
      expect(result.isError).toBeUndefined();
      // circle should now be inside the group
      const grpIdx = state.workingSvg!.indexOf('id="grp"');
      const circleIdx = state.workingSvg!.indexOf('id="c1"');
      expect(circleIdx).toBeGreaterThan(grpIdx);
    });
  });

  describe("atomic failure", () => {
    it("applies no changes when one operation fails", async () => {
      const originalSvg = state.workingSvg;

      const result = await handleSvgEdit(
        {
          operations: [
            // Valid op
            {
              op: "setAttribute",
              selector: "#r1",
              attribute: "fill",
              value: "purple",
            },
            // Invalid op — will fail
            {
              op: "setAttribute",
              selector: "#nonexistent",
              attribute: "fill",
              value: "green",
            },
          ],
        },
        state,
      );

      expect(result.isError).toBe(true);
      // Working SVG should be unchanged (the valid op was not committed)
      expect(state.workingSvg).toBe(originalSvg);
    });
  });

  describe("no working SVG", () => {
    it("returns error when no working SVG is loaded", async () => {
      const emptyState = createSessionState();
      const result = await handleSvgEdit(
        {
          operations: [
            {
              op: "setAttribute",
              selector: "rect",
              attribute: "fill",
              value: "red",
            },
          ],
        },
        emptyState,
      );
      expect(result.isError).toBe(true);
      const text = (result.content[0] as { type: "text"; text: string }).text;
      expect(text).toContain("Edit failed");
    });
  });
});
