import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../../src/server.js";

const SIMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
  <circle cx="12" cy="12" r="10" fill="blue" />
</svg>`;

const RECT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
  <rect x="10" y="10" width="80" height="80" fill="red" />
</svg>`;

describe("MCP Server Integration", () => {
  let client: Client;

  beforeAll(async () => {
    const server = createServer();
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();

    await server.connect(serverTransport);

    client = new Client({ name: "test-client", version: "1.0.0" });
    await client.connect(clientTransport);
  });

  afterAll(async () => {
    await client.close();
  });

  // ─── Tool discovery ───────────────────────────────────────────────────────

  it("lists all 7 tools", async () => {
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual([
      "svg_analyze",
      "svg_create",
      "svg_diff",
      "svg_edit",
      "svg_get",
      "svg_optimize",
      "svg_render",
    ]);
  });

  // ─── svg_create ───────────────────────────────────────────────────────────

  it("svg_create with raw SVG returns metrics", async () => {
    const result = await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    expect(result.isError).toBeFalsy();
    expect(result.content).toHaveLength(1);
    const block = (result.content as Array<Record<string, unknown>>)[0];
    expect(block.type).toBe("text");

    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.metrics).toBeDefined();
    const metrics = parsed.metrics as Record<string, unknown>;
    expect(typeof metrics.byteCount).toBe("number");
    expect(typeof metrics.elementCount).toBe("number");
    expect(metrics.elementCount).toBeGreaterThanOrEqual(1);
    expect(typeof metrics.estimatedTokens).toBe("number");
    expect(parsed.description).toBeDefined();
  });

  it("svg_create with template returns metrics", async () => {
    const result = await client.callTool({
      name: "svg_create",
      arguments: { template: "icon" },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    expect(block.type).toBe("text");

    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.metrics).toBeDefined();
    expect(parsed.description).toBeDefined();
  });

  it("svg_create with neither svg nor template returns error", async () => {
    const result = await client.callTool({
      name: "svg_create",
      arguments: {},
    });

    expect(result.isError).toBe(true);
  });

  it("svg_create with unknown template returns error", async () => {
    const result = await client.callTool({
      name: "svg_create",
      arguments: { template: "nonexistent-template-xyz" },
    });

    expect(result.isError).toBe(true);
  });

  // ─── svg_edit ─────────────────────────────────────────────────────────────

  it("svg_edit setAttribute modifies working SVG and returns metrics", async () => {
    // First create a working SVG
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_edit",
      arguments: {
        operations: [
          {
            op: "setAttribute",
            selector: "circle",
            attribute: "fill",
            value: "green",
          },
        ],
      },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    expect(block.type).toBe("text");

    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.metrics).toBeDefined();
    expect(parsed.operationsApplied).toBe(1);
  });

  it("svg_edit addElement appends child to parent", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_edit",
      arguments: {
        operations: [
          {
            op: "addElement",
            parentSelector: "svg",
            element: "rect",
            attributes: {
              x: "0",
              y: "0",
              width: "10",
              height: "10",
              fill: "red",
            },
          },
        ],
      },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    const metrics = parsed.metrics as Record<string, unknown>;
    // Original had 1 child (circle), now should have 2
    expect(metrics.elementCount as number).toBeGreaterThanOrEqual(2);
  });

  it("svg_edit removeElement removes a child element", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: RECT_SVG },
    });

    const result = await client.callTool({
      name: "svg_edit",
      arguments: {
        operations: [
          {
            op: "removeElement",
            selector: "rect",
          },
        ],
      },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.operationsApplied).toBe(1);
  });

  it("svg_edit with no working SVG returns error", async () => {
    // Create a fresh server instance with no state
    const freshServer = createServer();
    const [freshClientTransport, freshServerTransport] =
      InMemoryTransport.createLinkedPair();
    await freshServer.connect(freshServerTransport);
    const freshClient = new Client({ name: "fresh-test", version: "1.0.0" });
    await freshClient.connect(freshClientTransport);

    try {
      const result = await freshClient.callTool({
        name: "svg_edit",
        arguments: {
          operations: [
            {
              op: "setAttribute",
              selector: "circle",
              attribute: "fill",
              value: "red",
            },
          ],
        },
      });

      expect(result.isError).toBe(true);
      const block = (result.content as Array<Record<string, unknown>>)[0];
      expect((block.text as string).toLowerCase()).toContain("no working svg");
    } finally {
      await freshClient.close();
    }
  });

  it("svg_edit with selector that matches nothing returns error", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_edit",
      arguments: {
        operations: [
          {
            op: "setAttribute",
            selector: "polygon",
            attribute: "fill",
            value: "red",
          },
        ],
      },
    });

    expect(result.isError).toBe(true);
  });

  it("svg_edit setTextContent sets text on a text element", async () => {
    const svgWithText = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50">
      <text x="10" y="30">Hello</text>
    </svg>`;

    await client.callTool({
      name: "svg_create",
      arguments: { svg: svgWithText },
    });

    const result = await client.callTool({
      name: "svg_edit",
      arguments: {
        operations: [
          {
            op: "setTextContent",
            selector: "text",
            text: "World",
          },
        ],
      },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.operationsApplied).toBe(1);
  });

  it("svg_edit removeAttribute removes the specified attribute", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_edit",
      arguments: {
        operations: [
          {
            op: "removeAttribute",
            selector: "circle",
            attribute: "fill",
          },
        ],
      },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.operationsApplied).toBe(1);
  });

  it("svg_edit replaceElement swaps the target element", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_edit",
      arguments: {
        operations: [
          {
            op: "replaceElement",
            selector: "circle",
            newElement: `<rect x="0" y="0" width="20" height="20" fill="purple" />`,
          },
        ],
      },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.operationsApplied).toBe(1);
  });

  // ─── svg_optimize ─────────────────────────────────────────────────────────

  it("svg_optimize reduces byte size and returns before/after metrics", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_optimize",
      arguments: { preset: "default" },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    expect(block.type).toBe("text");

    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.before).toBeDefined();
    expect(parsed.after).toBeDefined();
    expect(parsed.reduction).toBeDefined();
    expect(typeof parsed.reduction).toBe("string");
    expect((parsed.reduction as string).endsWith("%")).toBe(true);
  });

  it("svg_optimize with conservative preset returns metrics", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_optimize",
      arguments: { preset: "conservative" },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.before).toBeDefined();
    expect(parsed.after).toBeDefined();
  });

  it("svg_optimize with aggressive preset returns metrics", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_optimize",
      arguments: { preset: "aggressive" },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.before).toBeDefined();
    expect(parsed.after).toBeDefined();
  });

  it("svg_optimize with no working SVG returns error", async () => {
    const freshServer = createServer();
    const [freshClientTransport, freshServerTransport] =
      InMemoryTransport.createLinkedPair();
    await freshServer.connect(freshServerTransport);
    const freshClient = new Client({ name: "fresh-test", version: "1.0.0" });
    await freshClient.connect(freshClientTransport);

    try {
      const result = await freshClient.callTool({
        name: "svg_optimize",
        arguments: { preset: "default" },
      });

      expect(result.isError).toBe(true);
    } finally {
      await freshClient.close();
    }
  });

  // ─── svg_analyze ──────────────────────────────────────────────────────────

  it("svg_analyze returns metrics without tree by default", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_analyze",
      arguments: {},
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    expect(block.type).toBe("text");

    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(typeof parsed.byteCount).toBe("number");
    expect(typeof parsed.elementCount).toBe("number");
    expect(typeof parsed.nestingDepth).toBe("number");
    expect(typeof parsed.estimatedTokens).toBe("number");
    expect(parsed.description).toBeDefined();
    expect(parsed.tree).toBeUndefined();
  });

  it("svg_analyze with includeTree returns element tree", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_analyze",
      arguments: { includeTree: true },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.tree).toBeDefined();
  });

  it("svg_analyze with no working SVG returns error", async () => {
    const freshServer = createServer();
    const [freshClientTransport, freshServerTransport] =
      InMemoryTransport.createLinkedPair();
    await freshServer.connect(freshServerTransport);
    const freshClient = new Client({ name: "fresh-test", version: "1.0.0" });
    await freshClient.connect(freshClientTransport);

    try {
      const result = await freshClient.callTool({
        name: "svg_analyze",
        arguments: {},
      });

      expect(result.isError).toBe(true);
    } finally {
      await freshClient.close();
    }
  });

  // ─── svg_render ───────────────────────────────────────────────────────────

  it("svg_render returns base64 PNG image content", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_render",
      arguments: {},
    });

    expect(result.isError).toBeFalsy();
    expect(result.content).toHaveLength(1);
    const block = (result.content as Array<Record<string, unknown>>)[0];
    expect(block.type).toBe("image");
    expect(block.mimeType).toBe("image/png");
    expect(typeof block.data).toBe("string");
    expect((block.data as string).length).toBeGreaterThan(0);
  });

  it("svg_render with explicit width returns image content", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_render",
      arguments: { width: 64 },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    expect(block.type).toBe("image");
    expect(block.mimeType).toBe("image/png");
  });

  it("svg_render with explicit height returns image content", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_render",
      arguments: { height: 64 },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    expect(block.type).toBe("image");
  });

  it("svg_render with no working SVG returns error", async () => {
    const freshServer = createServer();
    const [freshClientTransport, freshServerTransport] =
      InMemoryTransport.createLinkedPair();
    await freshServer.connect(freshServerTransport);
    const freshClient = new Client({ name: "fresh-test", version: "1.0.0" });
    await freshClient.connect(freshClientTransport);

    try {
      const result = await freshClient.callTool({
        name: "svg_render",
        arguments: {},
      });

      expect(result.isError).toBe(true);
    } finally {
      await freshClient.close();
    }
  });

  // ─── svg_diff ─────────────────────────────────────────────────────────────

  it("svg_diff with explicit svgA and svgB returns diff results", async () => {
    const result = await client.callTool({
      name: "svg_diff",
      arguments: {
        svgA: SIMPLE_SVG,
        svgB: RECT_SVG,
      },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    expect(block.type).toBe("text");

    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.structural).toBeDefined();
    expect(Array.isArray(parsed.structural)).toBe(true);
    expect(typeof parsed.visualDiffPercent).toBe("number");
    expect(parsed.metricsA).toBeDefined();
    expect(parsed.metricsB).toBeDefined();
  });

  it("svg_diff comparing working SVG to identical SVG reports zero visual diff", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_diff",
      arguments: { svgB: SIMPLE_SVG },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.visualDiffPercent).toBe(0);
  });

  it("svg_diff comparing working SVG to different SVG reports nonzero visual diff", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_diff",
      arguments: { svgB: RECT_SVG },
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(parsed.visualDiffPercent as number).toBeGreaterThan(0);
  });

  it("svg_diff with no working SVG and no svgA returns error", async () => {
    const freshServer = createServer();
    const [freshClientTransport, freshServerTransport] =
      InMemoryTransport.createLinkedPair();
    await freshServer.connect(freshServerTransport);
    const freshClient = new Client({ name: "fresh-test", version: "1.0.0" });
    await freshClient.connect(freshClientTransport);

    try {
      const result = await freshClient.callTool({
        name: "svg_diff",
        arguments: { svgB: RECT_SVG },
      });

      expect(result.isError).toBe(true);
    } finally {
      await freshClient.close();
    }
  });

  // ─── svg_get ──────────────────────────────────────────────────────────────

  it("svg_get returns SVG string and metrics", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const result = await client.callTool({
      name: "svg_get",
      arguments: {},
    });

    expect(result.isError).toBeFalsy();
    const block = (result.content as Array<Record<string, unknown>>)[0];
    expect(block.type).toBe("text");

    const parsed = JSON.parse(block.text as string) as Record<string, unknown>;
    expect(typeof parsed.svg).toBe("string");
    expect((parsed.svg as string).length).toBeGreaterThan(0);
    expect(parsed.metrics).toBeDefined();
  });

  it("svg_get with optimized=true returns optimized SVG", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    const rawResult = await client.callTool({
      name: "svg_get",
      arguments: { optimized: false },
    });
    const optimizedResult = await client.callTool({
      name: "svg_get",
      arguments: { optimized: true },
    });

    expect(rawResult.isError).toBeFalsy();
    expect(optimizedResult.isError).toBeFalsy();

    const rawBlock = (rawResult.content as Array<Record<string, unknown>>)[0];
    const optimizedBlock = (
      optimizedResult.content as Array<Record<string, unknown>>
    )[0];
    const rawParsed = JSON.parse(rawBlock.text as string) as Record<
      string,
      unknown
    >;
    const optimizedParsed = JSON.parse(optimizedBlock.text as string) as Record<
      string,
      unknown
    >;

    // Optimized bytes should be <= raw bytes
    const rawMetrics = rawParsed.metrics as Record<string, unknown>;
    const optimizedMetrics = optimizedParsed.metrics as Record<string, unknown>;
    expect(optimizedMetrics.byteCount as number).toBeLessThanOrEqual(
      rawMetrics.byteCount as number,
    );
  });

  it("svg_get with no working SVG returns error", async () => {
    const freshServer = createServer();
    const [freshClientTransport, freshServerTransport] =
      InMemoryTransport.createLinkedPair();
    await freshServer.connect(freshServerTransport);
    const freshClient = new Client({ name: "fresh-test", version: "1.0.0" });
    await freshClient.connect(freshClientTransport);

    try {
      const result = await freshClient.callTool({
        name: "svg_get",
        arguments: {},
      });

      expect(result.isError).toBe(true);
    } finally {
      await freshClient.close();
    }
  });

  // ─── Full workflow ────────────────────────────────────────────────────────

  it("full workflow: create -> edit -> optimize -> render -> get", async () => {
    // 1. Create
    const createResult = await client.callTool({
      name: "svg_create",
      arguments: { svg: RECT_SVG },
    });
    expect(createResult.isError).toBeFalsy();

    // 2. Edit — change the rect fill
    const editResult = await client.callTool({
      name: "svg_edit",
      arguments: {
        operations: [
          {
            op: "setAttribute",
            selector: "rect",
            attribute: "fill",
            value: "navy",
          },
        ],
      },
    });
    expect(editResult.isError).toBeFalsy();
    const editParsed = JSON.parse(
      (editResult.content as Array<Record<string, unknown>>)[0].text as string,
    ) as Record<string, unknown>;
    expect(editParsed.operationsApplied).toBe(1);

    // 3. Optimize
    const optimizeResult = await client.callTool({
      name: "svg_optimize",
      arguments: { preset: "default" },
    });
    expect(optimizeResult.isError).toBeFalsy();

    // 4. Render
    const renderResult = await client.callTool({
      name: "svg_render",
      arguments: { width: 200 },
    });
    expect(renderResult.isError).toBeFalsy();
    const renderBlock = (
      renderResult.content as Array<Record<string, unknown>>
    )[0];
    expect(renderBlock.type).toBe("image");
    expect(renderBlock.mimeType).toBe("image/png");

    // 5. Get
    const getResult = await client.callTool({
      name: "svg_get",
      arguments: {},
    });
    expect(getResult.isError).toBeFalsy();
    const getBlock = (getResult.content as Array<Record<string, unknown>>)[0];
    const getParsed = JSON.parse(getBlock.text as string) as Record<
      string,
      unknown
    >;
    expect(typeof getParsed.svg).toBe("string");
    // The SVG should still contain "navy" after the edit and optimize
    expect(getParsed.svg as string).toContain("navy");
  });

  it("multiple operations applied atomically — failed op rolls back all changes", async () => {
    await client.callTool({
      name: "svg_create",
      arguments: { svg: SIMPLE_SVG },
    });

    // First, capture the SVG before the attempted edit
    const beforeGet = await client.callTool({
      name: "svg_get",
      arguments: {},
    });
    const beforeBlock = (
      beforeGet.content as Array<Record<string, unknown>>
    )[0];
    const beforeParsed = JSON.parse(beforeBlock.text as string) as Record<
      string,
      unknown
    >;
    const beforeSvg = beforeParsed.svg as string;

    // Attempt a batch where the second op targets a nonexistent element
    const result = await client.callTool({
      name: "svg_edit",
      arguments: {
        operations: [
          {
            op: "setAttribute",
            selector: "circle",
            attribute: "fill",
            value: "orange",
          },
          {
            op: "setAttribute",
            selector: "polygon", // does not exist — should fail
            attribute: "fill",
            value: "red",
          },
        ],
      },
    });

    // The whole batch must fail
    expect(result.isError).toBe(true);

    // State must be unchanged
    const afterGet = await client.callTool({
      name: "svg_get",
      arguments: {},
    });
    const afterBlock = (afterGet.content as Array<Record<string, unknown>>)[0];
    const afterParsed = JSON.parse(afterBlock.text as string) as Record<
      string,
      unknown
    >;
    expect(afterParsed.svg).toBe(beforeSvg);
  });

  // ─── Smoke test: full workflow ────────────────────────────────────────────

  describe("smoke: full create -> edit -> optimize -> render -> diff -> get workflow", () => {
    it("exercises the complete tool pipeline end-to-end", async () => {
      const smokeServer = createServer();
      const [sClientTransport, sServerTransport] =
        InMemoryTransport.createLinkedPair();
      await smokeServer.connect(sServerTransport);
      const sc = new Client({ name: "smoke", version: "1.0.0" });
      await sc.connect(sClientTransport);

      try {
        // 1. Create
        const createResult = await sc.callTool({
          name: "svg_create",
          arguments: {
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect id="bg" x="0" y="0" width="200" height="200" fill="#f0f0f0" /><circle id="c1" cx="100" cy="100" r="50" fill="blue" /><text id="label" x="100" y="105" text-anchor="middle" font-size="16" fill="white">Hello</text></svg>',
          },
        });
        expect(createResult.isError).toBeFalsy();
        const createParsed = JSON.parse(
          (createResult.content as Array<{ type: string; text: string }>)[0]
            .text,
        );
        expect(createParsed.metrics.byteCount).toBeGreaterThan(0);
        expect(createParsed.description).toContain("SVG");

        // 2. Edit: change fill, text, add element
        const editResult = await sc.callTool({
          name: "svg_edit",
          arguments: {
            operations: [
              {
                op: "setAttribute",
                selector: "#c1",
                attribute: "fill",
                value: "crimson",
              },
              { op: "setTextContent", selector: "#label", text: "World" },
              {
                op: "addElement",
                parentSelector: "svg",
                element: "rect",
                attributes: {
                  x: "10",
                  y: "10",
                  width: "30",
                  height: "30",
                  fill: "gold",
                  id: "badge",
                },
              },
            ],
          },
        });
        expect(editResult.isError).toBeFalsy();
        const editParsed = JSON.parse(
          (editResult.content as Array<{ type: string; text: string }>)[0].text,
        );
        expect(editParsed.operationsApplied).toBe(3);

        // 3. Verify edits via svg_get
        const getResult1 = await sc.callTool({
          name: "svg_get",
          arguments: {},
        });
        const svg1 = JSON.parse(
          (getResult1.content as Array<{ type: string; text: string }>)[0].text,
        ).svg as string;
        expect(svg1).toContain("crimson");
        expect(svg1).toContain("World");
        expect(svg1).toContain('id="badge"');
        expect(svg1).not.toContain("Hello");

        // 4. Optimize
        const optResult = await sc.callTool({
          name: "svg_optimize",
          arguments: { preset: "default" },
        });
        expect(optResult.isError).toBeFalsy();
        const optParsed = JSON.parse(
          (optResult.content as Array<{ type: string; text: string }>)[0].text,
        );
        expect(optParsed.after.bytes).toBeLessThanOrEqual(
          optParsed.before.bytes,
        );

        // 5. Render
        const renderResult = await sc.callTool({
          name: "svg_render",
          arguments: { width: 400 },
        });
        expect(renderResult.isError).toBeFalsy();
        const renderBlock = (
          renderResult.content as Array<{
            type: string;
            data?: string;
            mimeType?: string;
          }>
        )[0];
        expect(renderBlock.type).toBe("image");
        expect(renderBlock.mimeType).toBe("image/png");
        expect(renderBlock.data!.length).toBeGreaterThan(0);

        // 6. Diff against modified version
        const getResult2 = await sc.callTool({
          name: "svg_get",
          arguments: {},
        });
        const currentSvg = JSON.parse(
          (getResult2.content as Array<{ type: string; text: string }>)[0].text,
        ).svg as string;
        // SVGO converts crimson -> #dc143c
        const modified = currentSvg.replace("#dc143c", "green");
        expect(modified).not.toBe(currentSvg); // sanity check

        const diffResult = await sc.callTool({
          name: "svg_diff",
          arguments: { svgB: modified },
        });
        expect(diffResult.isError).toBeFalsy();
        const diffParsed = JSON.parse(
          (diffResult.content as Array<{ type: string; text: string }>)[0].text,
        );
        expect(diffParsed.structural.length).toBeGreaterThan(0);
        expect(diffParsed.visualDiffPercent).toBeGreaterThan(0);

        // 7. Sanitization
        const xssResult = await sc.callTool({
          name: "svg_create",
          arguments: {
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><script>alert(1)</script><rect onclick="bad()" width="50" height="50"/></svg>',
          },
        });
        expect(xssResult.isError).toBeFalsy();
        const xssGet = await sc.callTool({
          name: "svg_get",
          arguments: {},
        });
        const sanitized = JSON.parse(
          (xssGet.content as Array<{ type: string; text: string }>)[0].text,
        ).svg as string;
        expect(sanitized).not.toContain("script");
        expect(sanitized).not.toContain("onclick");

        // 8. Template
        const tmplResult = await sc.callTool({
          name: "svg_create",
          arguments: {
            template: "flow-chart",
            params: { direction: "LR", nodeCount: "3" },
          },
        });
        expect(tmplResult.isError).toBeFalsy();

        // 9. Analyze with tree
        const analyzeResult = await sc.callTool({
          name: "svg_analyze",
          arguments: { includeTree: true },
        });
        expect(analyzeResult.isError).toBeFalsy();
        const analyzeParsed = JSON.parse(
          (analyzeResult.content as Array<{ type: string; text: string }>)[0]
            .text,
        );
        expect(analyzeParsed.tree).toBeDefined();
        expect(analyzeParsed.description).toContain("SVG");
      } finally {
        await sc.close();
      }
    });
  });
});
