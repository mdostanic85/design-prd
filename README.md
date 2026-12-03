# design-prd

A Claude Code skill. It turns a source PRD and everything the PRD links to into two deliverables for a product designer:

1. A designer-facing PRD saved as `[DESIGN] <Feature name>`, written in plain B2 English.
2. A new FigJam file named `[DESIGN] <Feature name> — Flow Map`, built through the Figma MCP with editable shapes, sections and labelled connectors.

The two files link to each other. The PRD keeps confirmed requirements, suggestions and open questions apart, and nothing is invented.

## What it needs

- Claude Code with the official Figma MCP connected (`create_new_file`, `create_session`, `use_figma`, `get_figjam`, `get_screenshot`).
- A way to read the source PRD and its links (for example the Atlassian MCP for Confluence and Jira).
- The `plain-human-docs` skill. The workflow runs it as a required step. If it is missing, the PRD is marked `Plain-language pass: pending`.
- Node.js, only for the dry run (`scripts/dry-run.mjs`).

## Install

Clone into your skills folder so the folder name is `design-prd`:

```bash
git clone <this repo url> ~/.claude/skills/design-prd
```

Then run `/design-prd` in Claude Code with a link to the source PRD.

## Files

| File | What it holds |
|---|---|
| `SKILL.md` | The workflow, steps 0 to 5 |
| `references/prd-template.md` | Structure of the designer PRD |
| `references/flow-map.md` | Mapping rules, SPEC format, build and fallback steps for the FigJam map |
| `references/example-spec.json` | A working SPEC with two journeys |
| `scripts/flow-map-builder.js` | Builds the FigJam board from a SPEC in one `use_figma` call. Safe to run again |
| `scripts/dry-run.mjs` | Checks a SPEC against a mock of the FigJam API, with no Figma calls. Can write an SVG preview |

## Dry run

```bash
node scripts/dry-run.mjs references/example-spec.json preview.svg
```

It prints warnings (dead ends, decisions without a question or branch labels, nodes with no arrow in) and layout problems (overlaps, content outside its section).
