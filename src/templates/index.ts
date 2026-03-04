import type { TemplateDefinition } from "../types.js";
import { iconTemplate } from "./icon.js";
import { comparisonTableTemplate } from "./comparison-table.js";
import { flowChartTemplate } from "./flow-chart.js";
import { commutativeDiagramTemplate } from "./commutative-diagram.js";
import { iterationChainTemplate } from "./iteration-chain.js";
import { adjunctionDiagramTemplate } from "./adjunction-diagram.js";

const templates: Map<string, TemplateDefinition> = new Map();

function register(tmpl: TemplateDefinition): void {
  templates.set(tmpl.name, tmpl);
}

register(iconTemplate);
register(comparisonTableTemplate);
register(flowChartTemplate);
register(commutativeDiagramTemplate);
register(iterationChainTemplate);
register(adjunctionDiagramTemplate);

export function getTemplate(name: string): TemplateDefinition {
  const tmpl = templates.get(name);
  if (!tmpl) {
    const available = Array.from(templates.keys()).join(", ");
    throw new Error(
      `Unknown template "${name}". Available templates: ${available}`,
    );
  }
  return tmpl;
}

export function listTemplates(): TemplateDefinition[] {
  return Array.from(templates.values());
}
