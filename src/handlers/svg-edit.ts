import { parse as parseSvg, stringify as stringifySvg } from "svgson";
import type { INode } from "svgson";
import type { SessionState, Operation } from "../types.js";
import { pushHistory, requireWorkingSvg, setWorkingSvg } from "../state.js";
import { computeMetrics, describeSvg } from "../svg-utils.js";
import { selectOne, selectAll } from "../selector.js";

export async function handleSvgEdit(
  args: { operations: Operation[] },
  state: SessionState,
) {
  try {
    const { svg } = requireWorkingSvg(state);

    // Work on a clone for atomicity
    const treeCopy = await parseSvg(svg);

    for (const op of args.operations) {
      applyOperation(treeCopy, op);
    }

    // All operations succeeded — commit changes
    pushHistory(state);
    const newSvg = stringifySvg(treeCopy);
    await setWorkingSvg(state, newSvg);

    const metrics = computeMetrics(state.workingSvg!, state.workingTree!);
    const description = describeSvg(state.workingTree!);

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              description,
              metrics,
              operationsApplied: args.operations.length,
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
          text: `Edit failed (no changes applied): ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}

function applyOperation(tree: INode, op: Operation): void {
  switch (op.op) {
    case "setAttribute": {
      const matches = selectAll(tree, op.selector);
      if (matches.length === 0)
        throw new Error(
          `setAttribute: selector "${op.selector}" matched no elements`,
        );
      for (const m of matches) {
        m.node.attributes = m.node.attributes ?? {};
        m.node.attributes[op.attribute] = op.value;
      }
      break;
    }

    case "removeAttribute": {
      const matches = selectAll(tree, op.selector);
      if (matches.length === 0)
        throw new Error(
          `removeAttribute: selector "${op.selector}" matched no elements`,
        );
      for (const m of matches) {
        if (m.node.attributes) {
          delete m.node.attributes[op.attribute];
        }
      }
      break;
    }

    case "addElement": {
      const { node: parent } = selectOne(tree, op.parentSelector);
      parent.children = parent.children ?? [];

      const newNode: INode = {
        name: op.element,
        type: "element",
        value: "",
        attributes: op.attributes ?? {},
        children: [],
      };

      const pos = op.position ?? "append";
      if (pos === "prepend") {
        parent.children.unshift(newNode);
      } else if (pos === "append") {
        parent.children.push(newNode);
      } else {
        const idx = Math.min(pos, parent.children.length);
        parent.children.splice(idx, 0, newNode);
      }
      break;
    }

    case "removeElement": {
      const { parent, indexInParent } = selectOne(tree, op.selector);
      if (!parent) throw new Error("Cannot remove the root element");
      parent.children.splice(indexInParent, 1);
      break;
    }

    case "replaceElement": {
      const { parent, indexInParent } = selectOne(tree, op.selector);
      if (!parent) throw new Error("Cannot replace the root element");
      const tempNode = parseElementString(op.newElement);
      parent.children.splice(indexInParent, 1, tempNode);
      break;
    }

    case "setTextContent": {
      const matches = selectAll(tree, op.selector);
      if (matches.length === 0)
        throw new Error(
          `setTextContent: selector "${op.selector}" matched no elements`,
        );
      for (const m of matches) {
        // Replace all text children with a single text node
        m.node.children = [
          {
            name: "",
            type: "text",
            value: op.text,
            attributes: {},
            children: [],
          },
        ];
      }
      break;
    }

    case "moveElement": {
      const { node, parent, indexInParent } = selectOne(tree, op.selector);
      if (!parent) throw new Error("Cannot move the root element");
      // Remove from current parent
      parent.children.splice(indexInParent, 1);
      // Add to new parent
      const { node: newParent } = selectOne(tree, op.parentSelector);
      newParent.children = newParent.children ?? [];

      const pos = op.position ?? "append";
      if (pos === "prepend") {
        newParent.children.unshift(node);
      } else if (pos === "append") {
        newParent.children.push(node);
      } else {
        const idx = Math.min(pos, newParent.children.length);
        newParent.children.splice(idx, 0, node);
      }
      break;
    }
  }
}

/**
 * Parse a simple SVG element string into an INode.
 * Handles self-closing and open/close tags with attributes.
 */
function parseElementString(elementStr: string): INode {
  const trimmed = elementStr.trim();

  // Extract tag name
  const tagMatch = trimmed.match(/^<([a-zA-Z][a-zA-Z0-9-]*)/);
  if (!tagMatch) throw new Error(`Invalid element string: ${elementStr}`);

  const tagName = tagMatch[1];

  // Extract attributes
  const attributes: Record<string, string> = {};
  const attrRegex = /([a-zA-Z][a-zA-Z0-9_:-]*)="([^"]*)"/g;
  let match;
  while ((match = attrRegex.exec(trimmed)) !== null) {
    attributes[match[1]] = match[2];
  }

  // Extract text content (between > and </)
  const textMatch = trimmed.match(/>([^<]*)<\//);
  const children: INode[] = [];
  if (textMatch && textMatch[1].trim()) {
    children.push({
      name: "",
      type: "text",
      value: textMatch[1],
      attributes: {},
      children: [],
    });
  }

  return {
    name: tagName,
    type: "element",
    value: "",
    attributes,
    children,
  };
}
