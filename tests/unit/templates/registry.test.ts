import { describe, it, expect } from "vitest";
import { getTemplate, listTemplates } from "../../../src/templates/index.js";

const KNOWN_TEMPLATES = [
  "icon",
  "comparison-table",
  "flow-chart",
  "commutative-diagram",
  "iteration-chain",
  "adjunction-diagram",
];

describe("template registry", () => {
  describe("getTemplate", () => {
    it("returns the icon template by name", () => {
      const tmpl = getTemplate("icon");

      expect(tmpl).toBeDefined();
      expect(tmpl.name).toBe("icon");
    });

    it("returns the comparison-table template by name", () => {
      const tmpl = getTemplate("comparison-table");

      expect(tmpl).toBeDefined();
      expect(tmpl.name).toBe("comparison-table");
    });

    it("returns the flow-chart template by name", () => {
      const tmpl = getTemplate("flow-chart");

      expect(tmpl).toBeDefined();
      expect(tmpl.name).toBe("flow-chart");
    });

    it("returns the commutative-diagram template by name", () => {
      const tmpl = getTemplate("commutative-diagram");

      expect(tmpl).toBeDefined();
      expect(tmpl.name).toBe("commutative-diagram");
    });

    it("returns the iteration-chain template by name", () => {
      const tmpl = getTemplate("iteration-chain");

      expect(tmpl).toBeDefined();
      expect(tmpl.name).toBe("iteration-chain");
    });

    it("returns the adjunction-diagram template by name", () => {
      const tmpl = getTemplate("adjunction-diagram");

      expect(tmpl).toBeDefined();
      expect(tmpl.name).toBe("adjunction-diagram");
    });

    it("returned template has a generate function", () => {
      const tmpl = getTemplate("icon");

      expect(typeof tmpl.generate).toBe("function");
    });

    it("returned template has a description string", () => {
      const tmpl = getTemplate("icon");

      expect(typeof tmpl.description).toBe("string");
      expect(tmpl.description.length).toBeGreaterThan(0);
    });

    it("returned template has a schema", () => {
      const tmpl = getTemplate("icon");

      expect(tmpl.schema).toBeDefined();
    });

    it("throws for an unknown template name", () => {
      expect(() => getTemplate("does-not-exist")).toThrow();
    });

    it("error message for unknown template includes the requested name", () => {
      expect(() => getTemplate("no-such-template")).toThrow("no-such-template");
    });

    it("error message for unknown template lists available templates", () => {
      let message = "";
      try {
        getTemplate("ghost");
      } catch (err) {
        message = err instanceof Error ? err.message : String(err);
      }

      expect(message).toContain("Available templates");
    });

    it("throws for empty string name", () => {
      expect(() => getTemplate("")).toThrow();
    });
  });

  describe("listTemplates", () => {
    it("returns an array", () => {
      const result = listTemplates();

      expect(Array.isArray(result)).toBe(true);
    });

    it("returns all registered templates", () => {
      const result = listTemplates();

      expect(result.length).toBe(KNOWN_TEMPLATES.length);
    });

    it("contains every known template name", () => {
      const result = listTemplates();
      const names = result.map((t) => t.name);

      for (const name of KNOWN_TEMPLATES) {
        expect(names).toContain(name);
      }
    });

    it("every entry has name, description, schema, and generate", () => {
      const result = listTemplates();

      for (const tmpl of result) {
        expect(typeof tmpl.name).toBe("string");
        expect(typeof tmpl.description).toBe("string");
        expect(tmpl.schema).toBeDefined();
        expect(typeof tmpl.generate).toBe("function");
      }
    });

    it("returns a new array each call (not a shared reference)", () => {
      const first = listTemplates();
      const second = listTemplates();

      expect(first).not.toBe(second);
    });
  });
});
