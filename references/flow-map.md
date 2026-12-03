# FigJam user flow: design rules, SPEC format and build steps

The FigJam `[DESIGN] <Feature Name> — User Flow — FigJam` shows how the user experience works from entry point to outcome. It is built by `scripts/flow-map-builder.js` from a SPEC object. You decide the content; the builder does layout, shapes, colours and connectors, so every flow looks and reads the same.

The FigJam must reduce complexity, not reproduce it. It is not the PRD turned into boxes. The primary journey must be readable in 60 seconds.

## Contents

1. Design the flow before writing the SPEC
2. Visual language
3. Mapping rules
4. SPEC format
5. Build steps
6. Inspect and fix
7. Fallbacks

---

## 1. Design the flow before writing the SPEC

Sketch the flow in your head (or in a scratch list) first. Decide:

1. **The entry point.** One clear start: the exact screen, menu, link or email.
2. **The primary journey.** The path most users take to the outcome. It goes in the first journey (`J1`), on row 0, read left to right. Aim for 12 nodes or fewer on that row. If you have more, merge steps the designer does not need to see separately, or move detail to the PRD.
3. **Decision points that change what the user sees.** A system check that never changes the screen is not a decision on this map.
4. **Alternative paths worth drawing.** Draw a branch when it needs its own screen, state or message. Each branch starts under its decision and ends or rejoins.
5. **Critical error and recovery paths.** Only errors the designer must design (for example "Save fails" → retry). Group several errors into one branch when they lead to the same recovery.
6. **The outcome and what happens next.** End the primary path with the result the user sees, then a `next` node if the user continues somewhere else.

Then split:

- **Secondary flows go into their own journey** (`J2`, `J3`) when they would make the primary flow hard to follow: a second role, a follow-up task, a long recovery path. End the earlier journey with a `next` node that names the later one ("Continues in J2"), and start the later journey with an `entry` node that says where it comes from. A top-level edge between journeys is allowed only when the dry run shows it crosses nothing; long arrows between sections are hard to follow.
- **No enormous diagram.** If a journey has more than about 20 nodes, split it. If the flow still feels crowded, leave a scenario out of the FigJam and keep it in the PRD.

## 2. Visual language

Shapes tell the kind of node; colour supports it but is never the only signal. Every node's first line names its step number and kind in words (`3 · DECISION`).

| kind | Shape | First line | Use for |
|---|---|---|---|
| `entry` | green oval | START | Where the user begins |
| `screen` | white box | SCREEN / SCREEN · CHANGES / NEW SCREEN (`status`: existing, changed, new) | A screen, modal or drawer to design or change |
| `action` | blue rounded box | USER | Something the user does. Concrete verb: "Select a part." |
| `response` | grey box | SYSTEM | What the product shows or does: "Part details open." |
| `decision` | yellow diamond | DECISION | A question with two or more labelled answers |
| `end` | dark grey oval | OUTCOME | Where a path ends, with the visible result |
| `next` | dark grey oval | NEXT | What happens after this feature |

Notes are stickies attached to one step. Use them sparingly: at most one per node and about eight on the whole board.

| note kind | Colour | Label | Use for |
|---|---|---|---|
| `blocker` | red | BLOCKS DESIGN | An open question that stops design. Give the Q ID. |
| `conflict` | red | CONFLICT IN SOURCES | Two sources disagree. Give the Q ID. |
| `open` | yellow | OPEN QUESTION · design can continue | An open question that does not stop design. Give the Q ID. |
| `rule` | grey | RULE | A business rule that changes this step's screen |
| `state` | grey | STATE TO DESIGN | A state at this step that is not drawn as a branch |
| `reuse` | grey | REUSE | A confirmed component or pattern for this step |
| `suggestion` | grey | SUGGESTION · not a requirement | A proposal that changes this step. Rarely needed. |

The builder keeps the rest consistent: equal node sizes per kind, a fixed grid, elbowed connectors, thicker connectors on the primary path, one tinted section for the primary journey and neutral sections for the others.

## 3. Mapping rules

1. **Same numbers as the PRD.** Use the PRD's step numbers (1, 2, 2a, J2-1) in `step` and its Q IDs in notes, so the reader can jump between the two.
2. **Action and response.** A step usually becomes the user's action and the product's response, with the same step number. Merge them into one node when the response is obvious ("Dialog opens" after "Select Save as quote" can be the `screen` node itself).
3. **Short labels.** Under about 60 characters per node, 120 per note. Actions start with a verb. Responses name the visible result or destination.
4. **Decisions are questions** ending in "?". Every outgoing edge has a `label` with the condition: "Yes, all in stock", "No". Two or more outgoing edges.
5. **Branches start under their decision.** A branch from a decision at `col: 2` starts at `col: 2, row: 1` (or `col: 3, row: 1`). A second branch from the same decision goes to row 2.
6. **Every path ends or rejoins.** Finish a branch with an `end` node or an edge back to the primary path. Rejoin forward (to the right), never backwards across other connectors.
7. **Notes sit on the exact step they affect.** A rule about a button goes on the action that uses the button.
8. **Real names, real patterns.** Use the product's screen names and labels. Name a pattern (modal, drawer) only if the PRD confirms it.
9. **Only what the PRD says.** No new steps, rules or ideas. No AI credit on the board.

## 4. SPEC format

Write it as JSON (the dry run reads a `.json` file). Full working example: `references/example-spec.json`.

```json
{
  "title": "[DESIGN] <Feature Name> — User Flow — FigJam",
  "prd": { "title": "[DESIGN] <Feature Name> — DESIGN PRD", "url": "<link to the PRD>" },
  "start": {
    "user": "<role>",
    "goal": "<what they want, one sentence>",
    "entry": "<exact screen, menu or link where the flow starts>",
    "blockers": ["Q1 · <short question> (step 2a)"]
  },
  "journeys": [
    {
      "id": "J1",
      "name": "<primary journey name>",
      "goal": "<optional one line>",
      "nodes": [
        { "id": "j1-entry", "kind": "entry", "step": "1", "text": "<text>", "col": 0, "row": 0 },
        { "id": "j1-check", "kind": "decision", "step": "2", "text": "<question>?", "col": 1, "row": 0 }
      ],
      "edges": [
        { "from": "j1-entry", "to": "j1-check" }
      ],
      "notes": [
        { "on": "j1-check", "kind": "blocker", "id": "Q1", "text": "<question and what it blocks>", "source": "<short source>" }
      ]
    }
  ],
  "edges": []
}
```

- The first journey is the primary journey. Its row 0 is the primary path.
- `id` values are unique across the whole SPEC.
- `col` and `row` are integers from 0. Two nodes in one journey cannot share a cell.
- `source` in a note is short ("PRD", "QUO-12", "Review 12 Nov"). Full links live in the PRD.
- `start.blockers` lists only questions where design cannot continue.
- `step` is optional. Leave it out on `entry`, `end` and `next` nodes unless the PRD numbers them.

## 5. Build steps

1. Load the Figma skills before any Figma call: `figma:figma-create-new-file` before `create_new_file`, and `figma:figma-use` plus `figma:figma-use-figjam` before `use_figma`. Load the Figma tool schemas in one ToolSearch call.
2. Write the SPEC to a scratch file and dry-run it:
   `node <skill-dir>/scripts/dry-run.mjs <spec.json> <preview.svg>`
   Fix every builder error. Fix the warnings unless one is wrong for this feature, and say why if you keep it. `layoutProblems` must be empty. Treat `possibleCrossings` as a list to check: the preview uses straight lines and FigJam draws elbows, so some are false alarms. Look at the SVG preview if anything is unclear.
3. Build: call `use_figma` with the FigJam `fileKey`, the `sessionId`, `skillNames: "figma-use,figma-use-figjam"`, and
   `code = "const SPEC = " + <SPEC JSON> + ";\n" + <the full text of scripts/flow-map-builder.js>`.
   The code must stay under 50,000 characters (the builder is about 18,000). If the SPEC pushes it over, the flow is too dense: shorten text and move detail into the PRD.
4. Keep the returned IDs (`created.sections`, `created.nodes`, `created.prdLinkNodeId`) for the checks.

## 6. Inspect and fix

1. `get_screenshot` on each section ID. Check:
   - The primary path reads left to right in one line and stands out.
   - Spacing and alignment are even; nothing overlaps; no text is clipped.
   - Connectors do not cross or run through other nodes; every branch label is readable.
   - Each note sits next to the step it belongs to.
2. `get_figjam` on the page (`0:1`): compare every node, label and note with the SPEC and with the PRD.
3. Time yourself on the primary journey: can someone new follow it in 60 seconds? If not, cut nodes or split the journey.

The builder is safe to re-run: it removes every top-level node named `DPRD · …` and builds again. So fix the SPEC, not the board:

- Connectors cross: move a branch to its own row, or move the rejoin target one column right.
- Too many notes in one column: keep only the blocker or the most important rule; the rest is in the PRD.
- Text clips: shorten the text. Do not resize shapes by hand.
- The primary path is too long: merge action and response nodes, or move a sub-task to its own journey.

Stop after three rounds and report anything still wrong.

## 7. Fallbacks

- **Official Figma MCP not connected or `create_new_file` fails:** say so. If the figma-console Desktop Bridge is connected, ask the user to create an empty FigJam file named `[DESIGN] <Feature Name> — User Flow — FigJam` and open it in the Figma desktop app with the bridge plugin running. Then run the same code with `figma_execute`. If neither works, save the SPEC JSON next to the PRD and report the flow as pending.
- **No plan key:** `whoami` lists plans. One plan: use it. Several: ask the user which team or organization.
- **Do not fall back to `generate_diagram` (Mermaid).** It cannot place the Start here section, attach notes to steps or keep the primary path dominant.
