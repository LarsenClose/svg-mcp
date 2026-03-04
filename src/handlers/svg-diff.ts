import { Resvg } from "@resvg/resvg-js";
import { parse as parseSvg } from "svgson";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import type { SessionState, StructuralDiff } from "../types.js";
import { requireWorkingSvg } from "../state.js";
import { computeMetrics } from "../svg-utils.js";
import type { INode } from "svgson";

export async function handleSvgDiff(
  args: { svgA?: string; svgB: string },
  state: SessionState,
) {
  try {
    let svgA: string;
    if (args.svgA) {
      svgA = args.svgA;
    } else {
      const working = requireWorkingSvg(state);
      svgA = working.svg;
    }

    const treeA = await parseSvg(svgA);
    const treeB = await parseSvg(args.svgB);

    const metricsA = computeMetrics(svgA, treeA);
    const metricsB = computeMetrics(args.svgB, treeB);

    // Structural diff
    const structural = computeStructuralDiff(treeA, treeB);

    // Visual diff
    let visualDiffPercent = 0;
    try {
      visualDiffPercent = computeVisualDiff(svgA, args.svgB);
    } catch {
      // If rendering fails, report 100% diff
      visualDiffPercent = 100;
    }

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              structural,
              visualDiffPercent: Number(visualDiffPercent.toFixed(2)),
              metricsA,
              metricsB,
            },
            null,
            2,
          ),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text" as const,
          text: `Diff failed: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}

function computeStructuralDiff(
  treeA: INode,
  treeB: INode,
  path: string = "",
): StructuralDiff[] {
  const diffs: StructuralDiff[] = [];
  const currentPath = path ? `${path} > ${treeA.name}` : treeA.name;

  // Compare attributes
  const allAttrs = new Set([
    ...Object.keys(treeA.attributes ?? {}),
    ...Object.keys(treeB.attributes ?? {}),
  ]);
  for (const attr of allAttrs) {
    const valA = treeA.attributes?.[attr];
    const valB = treeB.attributes?.[attr];
    if (valA !== valB) {
      if (valA && !valB) {
        diffs.push({
          type: "removed",
          path: currentPath,
          detail: `attribute "${attr}" removed (was "${valA}")`,
        });
      } else if (!valA && valB) {
        diffs.push({
          type: "added",
          path: currentPath,
          detail: `attribute "${attr}" added (value "${valB}")`,
        });
      } else {
        diffs.push({
          type: "changed",
          path: currentPath,
          detail: `attribute "${attr}" changed: "${valA}" -> "${valB}"`,
        });
      }
    }
  }

  // Compare children
  const childrenA = treeA.children ?? [];
  const childrenB = treeB.children ?? [];
  const maxLen = Math.max(childrenA.length, childrenB.length);

  for (let i = 0; i < maxLen; i++) {
    if (i >= childrenA.length) {
      diffs.push({
        type: "added",
        path: currentPath,
        detail: `child element <${childrenB[i].name}> added at index ${i}`,
      });
    } else if (i >= childrenB.length) {
      diffs.push({
        type: "removed",
        path: currentPath,
        detail: `child element <${childrenA[i].name}> removed at index ${i}`,
      });
    } else if (childrenA[i].name !== childrenB[i].name) {
      diffs.push({
        type: "changed",
        path: currentPath,
        detail: `child at index ${i} changed from <${childrenA[i].name}> to <${childrenB[i].name}>`,
      });
    } else {
      diffs.push(
        ...computeStructuralDiff(childrenA[i], childrenB[i], currentPath),
      );
    }
  }

  return diffs;
}

function computeVisualDiff(svgA: string, svgB: string): number {
  const width = 400;
  const fitTo = { mode: "width" as const, value: width };

  const renderA = new Resvg(svgA, {
    fitTo,
    background: "white",
  });
  const renderB = new Resvg(svgB, {
    fitTo,
    background: "white",
  });

  const pngA = PNG.sync.read(Buffer.from(renderA.render().asPng()));
  const pngB = PNG.sync.read(Buffer.from(renderB.render().asPng()));

  // Ensure same dimensions for comparison
  const w = Math.min(pngA.width, pngB.width);
  const h = Math.min(pngA.height, pngB.height);

  if (w === 0 || h === 0) return 100;

  // Crop to same dimensions if needed
  const dataA = cropPngData(pngA, w, h);
  const dataB = cropPngData(pngB, w, h);

  const diffCount = pixelmatch(dataA, dataB, undefined, w, h, {
    threshold: 0.1,
  });

  return (diffCount / (w * h)) * 100;
}

function cropPngData(png: PNG, width: number, height: number): Uint8Array {
  if (png.width === width && png.height === height) {
    return new Uint8Array(
      png.data.buffer,
      png.data.byteOffset,
      png.data.byteLength,
    );
  }

  const result = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const srcOffset = y * png.width * 4;
    const dstOffset = y * width * 4;
    result.set(png.data.subarray(srcOffset, srcOffset + width * 4), dstOffset);
  }
  return result;
}
