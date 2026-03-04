import { Resvg } from "@resvg/resvg-js";
import type { SessionState } from "../types.js";
import { MAX_OUTPUT_BYTES, formatBytes } from "../types.js";
import { requireWorkingSvg } from "../state.js";

export async function handleSvgRender(
  args: { width?: number; height?: number; background?: string },
  state: SessionState,
) {
  try {
    const { svg } = requireWorkingSvg(state);

    const opts: Record<string, unknown> = {
      background: args.background ?? "white",
    };

    if (args.width || args.height) {
      opts.fitTo = args.width
        ? { mode: "width" as const, value: args.width }
        : { mode: "height" as const, value: args.height! };
    }

    const resvg = new Resvg(svg, opts);
    const rendered = resvg.render();
    const pngBuffer = rendered.asPng();

    if (pngBuffer.length > MAX_OUTPUT_BYTES) {
      return {
        content: [
          {
            type: "text" as const,
            text:
              `Output too large: ${formatBytes(pngBuffer.length)} exceeds the ` +
              `${formatBytes(MAX_OUTPUT_BYTES)} limit. Try reducing width/height.`,
          },
        ],
        isError: true,
      };
    }

    const base64 = Buffer.from(pngBuffer).toString("base64");

    return {
      content: [
        {
          type: "image" as const,
          data: base64,
          mimeType: "image/png",
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text" as const,
          text: `Render failed: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}
