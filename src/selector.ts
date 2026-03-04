import type { INode } from "svgson";

/**
 * CSS-subset selector engine for svgson trees.
 *
 * Supported selectors:
 *   - `tagName`          — match by SVG element tag
 *   - `#id`              — match by ID attribute
 *   - `.class`           — match by class attribute
 *   - `tagName#id`       — compound tag + ID
 *   - `tagName.class`    — compound tag + class
 *   - `parent > child`   — direct child combinator
 *   - `:nth-child(n)`    — positional within parent (1-indexed)
 */

interface SelectorPart {
  tag?: string;
  id?: string;
  className?: string;
  nthChild?: number;
}

function parseSelectorPart(part: string): SelectorPart {
  const result: SelectorPart = {};
  let remaining = part.trim();

  // Extract :nth-child(n)
  const nthMatch = remaining.match(/:nth-child\((\d+)\)$/);
  if (nthMatch) {
    result.nthChild = parseInt(nthMatch[1], 10);
    remaining = remaining.slice(0, nthMatch.index!);
  }

  // Extract #id
  const idMatch = remaining.match(/#([a-zA-Z0-9_-]+)/);
  if (idMatch) {
    result.id = idMatch[1];
    remaining = remaining.replace(/#[a-zA-Z0-9_-]+/, "");
  }

  // Extract .class
  const classMatch = remaining.match(/\.([a-zA-Z0-9_-]+)/);
  if (classMatch) {
    result.className = classMatch[1];
    remaining = remaining.replace(/\.[a-zA-Z0-9_-]+/, "");
  }

  // Remaining is the tag name
  remaining = remaining.trim();
  if (remaining.length > 0) {
    result.tag = remaining;
  }

  return result;
}

function matchesPart(
  node: INode,
  part: SelectorPart,
  indexInParent?: number,
): boolean {
  if (part.tag && node.name !== part.tag) return false;
  if (part.id && node.attributes?.id !== part.id) return false;
  if (part.className) {
    const classes = (node.attributes?.class ?? "").split(/\s+/);
    if (!classes.includes(part.className)) return false;
  }
  if (part.nthChild !== undefined && indexInParent !== undefined) {
    if (indexInParent + 1 !== part.nthChild) return false;
  }
  return true;
}

/**
 * Select all matching nodes from a svgson tree.
 * Returns an array of { node, parent, indexInParent } for each match.
 */
export function selectAll(
  root: INode,
  selector: string,
): { node: INode; parent: INode | null; indexInParent: number }[] {
  const segments = selector.split(">").map((s) => s.trim());

  if (segments.length === 1) {
    // Simple selector (no child combinator)
    const part = parseSelectorPart(segments[0]);
    return findAll(root, part, null, 0);
  }

  // Child combinator: A > B > C
  // Find all matches of A, then for each find direct children matching B, etc.
  let currentMatches = findAll(root, parseSelectorPart(segments[0]), null, 0);

  for (let i = 1; i < segments.length; i++) {
    const part = parseSelectorPart(segments[i]);
    const nextMatches: {
      node: INode;
      parent: INode | null;
      indexInParent: number;
    }[] = [];

    for (const match of currentMatches) {
      const children = match.node.children ?? [];
      for (let j = 0; j < children.length; j++) {
        if (matchesPart(children[j], part, j)) {
          nextMatches.push({
            node: children[j],
            parent: match.node,
            indexInParent: j,
          });
        }
      }
    }

    currentMatches = nextMatches;
  }

  return currentMatches;
}

function findAll(
  node: INode,
  part: SelectorPart,
  parent: INode | null,
  indexInParent: number,
): { node: INode; parent: INode | null; indexInParent: number }[] {
  const results: {
    node: INode;
    parent: INode | null;
    indexInParent: number;
  }[] = [];

  if (matchesPart(node, part, indexInParent)) {
    results.push({ node, parent, indexInParent });
  }

  const children = node.children ?? [];
  for (let i = 0; i < children.length; i++) {
    results.push(...findAll(children[i], part, node, i));
  }

  return results;
}

/**
 * Select the first matching node. Throws if no match found.
 */
export function selectOne(
  root: INode,
  selector: string,
): { node: INode; parent: INode | null; indexInParent: number } {
  const results = selectAll(root, selector);
  if (results.length === 0) {
    throw new Error(`Selector "${selector}" matched no elements`);
  }
  return results[0];
}
