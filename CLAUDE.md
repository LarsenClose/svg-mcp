# SVG MCP Server

## Overview

Stateful MCP server for optimizing SVG creation workflows. Minimizes token waste through targeted edits, SVGO optimization, complexity analysis, and a template system.

## Architecture

- `src/server.ts` — `createServer()` factory with tool registration
- `src/handlers/` — one handler per tool (svg-create, svg-edit, svg-optimize, svg-analyze, svg-render, svg-diff, svg-get)
- `src/templates/` — template registry + template functions
- `src/state.ts` — session-scoped state manager
- `src/selector.ts` — CSS-subset selector engine for svgson trees
- `src/svg-utils.ts` — validation, sanitization, metrics, description
- `src/types.ts` — Zod schemas and shared types

## Quality Gates

```bash
pnpm build          # compile
pnpm typecheck      # tsc --noEmit
pnpm lint           # eslint
pnpm format:check   # prettier
pnpm test:coverage  # vitest with 80% thresholds
```

## Key Patterns

- Follow render-mcp patterns for server structure and testing
- All tool inputs validated via Zod schemas
- SVG sanitized via DOMPurify on ingest
- State is process-scoped (stdio connection lifetime)
- Atomic operations in svg_edit (all-or-nothing)
- 3.5 MB output cap on rendered images
