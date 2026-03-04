import type { INode } from "svgson";
import { parse as parseSvg, stringify as stringifySvg } from "svgson";
import type { SessionState } from "./types.js";
import { MAX_HISTORY } from "./types.js";

export function createSessionState(): SessionState {
  return {
    workingSvg: null,
    workingTree: null,
    history: [],
    maxHistory: MAX_HISTORY,
  };
}

export function pushHistory(state: SessionState): void {
  if (state.workingSvg !== null) {
    state.history.push(state.workingSvg);
    if (state.history.length > state.maxHistory) {
      state.history.shift();
    }
  }
}

export async function setWorkingSvg(
  state: SessionState,
  svg: string,
): Promise<void> {
  state.workingSvg = svg;
  state.workingTree = await parseSvg(svg);
}

export async function syncTreeToSvg(state: SessionState): Promise<void> {
  if (state.workingTree !== null) {
    state.workingSvg = stringifySvg(state.workingTree);
  }
}

export function requireWorkingSvg(state: SessionState): {
  svg: string;
  tree: INode;
} {
  if (state.workingSvg === null || state.workingTree === null) {
    throw new Error(
      "No working SVG. Use svg_create to load or create an SVG first.",
    );
  }
  return { svg: state.workingSvg, tree: state.workingTree };
}
