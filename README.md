# design-prd

A Claude Code skill. It researches everything Claude can reach about a feature (Confluence, Jira, meeting transcripts, Google Drive, Figma and FigJam, team channels, the design system) and turns it into two deliverables for a product designer:

1. `[DESIGN] <Feature Name> — DESIGN PRD`: a designer-focused brief of 500–700 words, readable in under five minutes, written in plain B2 English for a reader with ADHD.
2. `[DESIGN] <Feature Name> — User Flow — FigJam`: a new FigJam file with the user journey from entry point to outcome, built through the Figma MCP with editable shapes, sections and labelled connectors.

The two files link to each other. The PRD keeps confirmed requirements, proposals, assumptions and open questions apart, follows the latest confirmed decision, and never invents or silently settles a conflict.

## What it needs

- Claude Code with the official Figma MCP connected (`create_new_file`, `create_session`, `use_figma`, `get_figjam`, `get_screenshot`).
- Connectors for the team's sources, for example the Atlassian MCP for Confluence and Jira, Google Drive, a meetings connector. The skill uses whatever is connected and logs what is not.
- The `plain-human-docs` skill. The workflow runs it as a required step. If it is missing, the PRD is marked `Plain-language pass: pending`.
- Node.js, for the PRD check and the FigJam dry run.

## Install

Clone into your skills folder so the folder name is `design-prd`:

```bash
git clone <this repo url> ~/.claude/skills/design-prd
```

Then run `/design-prd` in Claude Code with a link to a PRD, a Jira epic or a feature name.

## Files

| File | What it holds |
|---|---|
| `SKILL.md` | The workflow, steps 0 to 7 |
| `references/research.md` | How to find, read and log every connected source |
| `references/prd-template.md` | Section framework, word budgets and a full example of the DESIGN PRD |
| `references/flow-map.md` | Flow design rules, visual language, SPEC format, build, inspection and fallback steps for the FigJam |
| `references/example-spec.json` | A working SPEC with two journeys |
| `scripts/prd-check.mjs` | Word count, reading time, long sentences, abbreviations, marketing words and repeats in a PRD draft |
| `scripts/flow-map-builder.js` | Builds the FigJam board from a SPEC in one `use_figma` call. Safe to run again |
| `scripts/dry-run.mjs` | Checks a SPEC against a mock of the FigJam API, with no Figma calls. Can write an SVG preview |

## Checks

```bash
node scripts/prd-check.mjs path/to/draft.md
```

```bash
node scripts/dry-run.mjs references/example-spec.json preview.svg
```

The dry run prints warnings (dead ends, unlabelled branches, a primary path that is too long, too many notes), layout problems (overlaps, content outside its section) and possible connector crossings.
