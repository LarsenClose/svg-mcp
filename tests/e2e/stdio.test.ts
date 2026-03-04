import { describe, it, expect } from "vitest";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { createInterface } from "node:readline";

const ROOT = resolve(import.meta.dirname, "../..");

function sendJsonRpc(
  proc: ReturnType<typeof spawn>,
  message: Record<string, unknown>,
): void {
  proc.stdin!.write(JSON.stringify(message) + "\n");
}

function collectResponse(
  proc: ReturnType<typeof spawn>,
  timeout = 15000,
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Timeout waiting for response")),
      timeout,
    );

    const rl = createInterface({ input: proc.stdout! });

    rl.once("line", (line) => {
      clearTimeout(timer);
      rl.close();
      try {
        resolve(JSON.parse(line));
      } catch (e) {
        reject(e);
      }
    });

    proc.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

function spawnServer() {
  return spawn("node", [resolve(ROOT, "dist/index.js")], {
    stdio: ["pipe", "pipe", "pipe"],
  });
}

async function initializeServer(proc: ReturnType<typeof spawn>) {
  sendJsonRpc(proc, {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "e2e-test", version: "1.0" },
    },
  });
  await collectResponse(proc);

  sendJsonRpc(proc, {
    jsonrpc: "2.0",
    method: "notifications/initialized",
  });
}

const SIMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="blue"/></svg>`;

describe("E2E stdio transport", () => {
  it("completes initialize handshake", async () => {
    const proc = spawnServer();

    try {
      sendJsonRpc(proc, {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2024-11-05",
          capabilities: {},
          clientInfo: { name: "e2e-test", version: "1.0" },
        },
      });

      const response = await collectResponse(proc);
      expect(response.jsonrpc).toBe("2.0");
      expect(response.id).toBe(1);
      const result = response.result as Record<string, unknown>;
      expect(result.serverInfo).toBeDefined();
      const serverInfo = result.serverInfo as Record<string, unknown>;
      expect(serverInfo.name).toBe("svg");
    } finally {
      proc.stdin!.end();
      proc.kill();
    }
  });

  it("lists all 7 tools after initialization", async () => {
    const proc = spawnServer();

    try {
      await initializeServer(proc);

      sendJsonRpc(proc, {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/list",
      });

      const response = await collectResponse(proc);
      expect(response.id).toBe(2);
      const tools = (response.result as Record<string, unknown>).tools as Array<
        Record<string, unknown>
      >;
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
    } finally {
      proc.stdin!.end();
      proc.kill();
    }
  });

  it("svg_create works end-to-end", async () => {
    const proc = spawnServer();

    try {
      await initializeServer(proc);

      sendJsonRpc(proc, {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "svg_create",
          arguments: { svg: SIMPLE_SVG },
        },
      });

      const response = await collectResponse(proc);
      expect(response.id).toBe(3);
      const result = response.result as Record<string, unknown>;
      expect(result.isError).toBeFalsy();

      const content = result.content as Array<Record<string, unknown>>;
      expect(content).toHaveLength(1);
      expect(content[0].type).toBe("text");

      const parsed = JSON.parse(content[0].text as string) as Record<
        string,
        unknown
      >;
      expect(parsed.metrics).toBeDefined();
      expect(parsed.description).toBeDefined();
      const metrics = parsed.metrics as Record<string, unknown>;
      expect(typeof metrics.byteCount).toBe("number");
      expect(typeof metrics.elementCount).toBe("number");
    } finally {
      proc.stdin!.end();
      proc.kill();
    }
  });

  it("svg_analyze works end-to-end after svg_create", async () => {
    const proc = spawnServer();

    try {
      await initializeServer(proc);

      // First create a working SVG
      sendJsonRpc(proc, {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "svg_create",
          arguments: { svg: SIMPLE_SVG },
        },
      });
      await collectResponse(proc);

      // Then analyze it
      sendJsonRpc(proc, {
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: {
          name: "svg_analyze",
          arguments: { includeTree: true },
        },
      });

      const response = await collectResponse(proc);
      expect(response.id).toBe(4);
      const result = response.result as Record<string, unknown>;
      expect(result.isError).toBeFalsy();

      const content = result.content as Array<Record<string, unknown>>;
      expect(content[0].type).toBe("text");

      const parsed = JSON.parse(content[0].text as string) as Record<
        string,
        unknown
      >;
      expect(typeof parsed.byteCount).toBe("number");
      expect(typeof parsed.elementCount).toBe("number");
      expect(parsed.tree).toBeDefined();
    } finally {
      proc.stdin!.end();
      proc.kill();
    }
  });

  it("svg_analyze returns error when no working SVG is loaded", async () => {
    const proc = spawnServer();

    try {
      await initializeServer(proc);

      // Call analyze without creating a working SVG first
      sendJsonRpc(proc, {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "svg_analyze",
          arguments: {},
        },
      });

      const response = await collectResponse(proc);
      expect(response.id).toBe(3);
      const result = response.result as Record<string, unknown>;
      expect(result.isError).toBe(true);

      const content = result.content as Array<Record<string, unknown>>;
      expect(content[0].type).toBe("text");
      expect((content[0].text as string).length).toBeGreaterThan(0);
    } finally {
      proc.stdin!.end();
      proc.kill();
    }
  });
});
