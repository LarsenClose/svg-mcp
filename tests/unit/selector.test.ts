import { describe, it, expect, beforeEach } from "vitest";
import { parse as parseSvg } from "svgson";
import type { INode } from "svgson";
import { selectAll, selectOne } from "../../src/selector.js";

// SVG with a variety of element types, ids, classes, and nesting
const TEST_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
  '<g id="group1" class="container">' +
  '<rect id="r1" class="box" x="10" y="10" width="80" height="80" fill="red" />' +
  '<circle id="c1" class="box" cx="50" cy="50" r="20" fill="blue" />' +
  "</g>" +
  '<text id="t1" x="50" y="50">Hello</text>' +
  "</svg>";

let tree: INode;

beforeEach(async () => {
  tree = await parseSvg(TEST_SVG);
});

describe("selectAll by tag name", () => {
  it("selects all rect elements", () => {
    const results = selectAll(tree, "rect");
    expect(results).toHaveLength(1);
    expect(results[0].node.name).toBe("rect");
  });

  it("selects all elements with a shared tag", () => {
    const results = selectAll(tree, "g");
    expect(results).toHaveLength(1);
    expect(results[0].node.name).toBe("g");
  });

  it("selects multiple elements of the same tag", () => {
    const results = selectAll(tree, "circle");
    expect(results).toHaveLength(1);
    expect(results[0].node.attributes["id"]).toBe("c1");
  });
});

describe("selectAll by #id", () => {
  it("selects element by id", () => {
    const results = selectAll(tree, "#r1");
    expect(results).toHaveLength(1);
    expect(results[0].node.attributes["id"]).toBe("r1");
  });

  it("selects text element by id", () => {
    const results = selectAll(tree, "#t1");
    expect(results).toHaveLength(1);
    expect(results[0].node.name).toBe("text");
  });
});

describe("selectAll by .class", () => {
  it("selects elements by class", () => {
    const results = selectAll(tree, ".box");
    // rect and circle both have class="box"
    expect(results).toHaveLength(2);
    for (const r of results) {
      expect(r.node.attributes["class"]).toBe("box");
    }
  });

  it("selects g element by class", () => {
    const results = selectAll(tree, ".container");
    expect(results).toHaveLength(1);
    expect(results[0].node.name).toBe("g");
  });
});

describe("selectAll with compound selectors", () => {
  it("matches tag + id", () => {
    const results = selectAll(tree, "rect#r1");
    expect(results).toHaveLength(1);
    expect(results[0].node.name).toBe("rect");
    expect(results[0].node.attributes["id"]).toBe("r1");
  });

  it("returns empty for tag + id mismatch", () => {
    const results = selectAll(tree, "circle#r1");
    expect(results).toHaveLength(0);
  });

  it("matches tag + class", () => {
    const results = selectAll(tree, "rect.box");
    expect(results).toHaveLength(1);
    expect(results[0].node.name).toBe("rect");
  });

  it("returns empty for tag + class mismatch", () => {
    const results = selectAll(tree, "text.box");
    expect(results).toHaveLength(0);
  });
});

describe("selectAll with child combinator (parent > child)", () => {
  it("selects direct children only", () => {
    // g > rect: rect is a direct child of g
    const results = selectAll(tree, "g > rect");
    expect(results).toHaveLength(1);
    expect(results[0].node.name).toBe("rect");
    expect(results[0].parent!.name).toBe("g");
  });

  it("does not match non-direct descendants", () => {
    // svg > rect: rect is not a direct child of svg (it is under g)
    const results = selectAll(tree, "svg > rect");
    expect(results).toHaveLength(0);
  });

  it("matches multiple levels of child combinator", () => {
    const results = selectAll(tree, "svg > g > circle");
    expect(results).toHaveLength(1);
    expect(results[0].node.name).toBe("circle");
  });
});

describe("selectAll with :nth-child", () => {
  it("selects the first child of g (1-indexed)", () => {
    // rect is the 1st child of g
    const results = selectAll(tree, "g > rect:nth-child(1)");
    expect(results).toHaveLength(1);
    expect(results[0].node.name).toBe("rect");
  });

  it("selects the second child of g", () => {
    // circle is the 2nd child of g
    const results = selectAll(tree, "g > circle:nth-child(2)");
    expect(results).toHaveLength(1);
    expect(results[0].node.name).toBe("circle");
  });

  it("returns empty for out-of-range nth-child", () => {
    const results = selectAll(tree, "g > rect:nth-child(5)");
    expect(results).toHaveLength(0);
  });
});

describe("selectOne", () => {
  it("returns the first matching element", () => {
    const result = selectOne(tree, ".box");
    // First .box encountered in traversal should be rect
    expect(result.node.name).toBe("rect");
  });

  it("throws when selector matches nothing", () => {
    expect(() => selectOne(tree, "#nonexistent")).toThrow(
      'Selector "#nonexistent" matched no elements',
    );
  });
});

describe("empty results for non-matching selectors", () => {
  it("returns empty array for unknown tag", () => {
    const results = selectAll(tree, "polygon");
    expect(results).toHaveLength(0);
  });

  it("returns empty array for unknown id", () => {
    const results = selectAll(tree, "#doesNotExist");
    expect(results).toHaveLength(0);
  });

  it("returns empty array for unknown class", () => {
    const results = selectAll(tree, ".doesNotExist");
    expect(results).toHaveLength(0);
  });
});
