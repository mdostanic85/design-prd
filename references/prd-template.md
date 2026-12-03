# Designer PRD template

Use this structure for `[DESIGN] <Feature name>`. Keep the order. Drop any section from "Users and access" down that the feature does not need, except the checklist and the sources, which always stay. Do not add sections that no source fills.

The reader is a product designer with ADHD. They read in short sessions and come back later. So every section must make sense on its own, headings must say what the section holds, and each bullet holds one idea.

## Contents

1. Header line
2. The first screen: three answers
3. Users and access (optional)
4. Main flow
5. Other journeys (optional)
6. Screens and states
7. Rules that affect the UI
8. Scope
9. Open decisions
10. Suggestions from the sources (optional)
11. Could not verify (optional)
12. Terms (optional)
13. Design completion checklist
14. Sources

---

## 1. Header line

One short block under the title. No other text before the three answers.

```
Source PRD: <title and link> · Flow map: <FigJam link> · Updated: <date>
```

If the plain-language pass did not run, add: `Plain-language pass: pending`.

## 2. The first screen: three answers

These three answers must fit on one screen. A designer who reads only this part should know what to open in Figma.

```
## What am I designing?
<Feature> for <user/role>. They need to <outcome in the user's words>.
<One sentence on why, only if the source gives it.>

## Where does it fit?
- Starts: <entry point, exact screen or menu name>.
- Ends: <final outcome the user sees>.
- Next: <where the user goes after this, if the source says>.

## What do I need to produce?
- [ ] Change <existing screen>: <what changes>. See S1.
- [ ] New screen: <name>. See S2.
- [ ] New interaction: <what>. See step 4.
- [ ] States: <empty / loading / error / no permission> for <screen>. See "States to design".
```

Rules for this part:

- Use the product's exact names for screens, buttons and roles.
- Each "produce" item points to the section or step that explains it.
- If an open decision blocks an item, say so on the same line: `Blocked by Q1.`
- No background story, no history, no goals list. Those belong in the source PRD.

## 3. Users and access (optional)

Use when roles or permissions change what someone sees.

| Role | Can do | Sees differently | Source |
|---|---|---|---|
| <role from source> | <actions> | <what is hidden, read-only or different> | <link> |

## 4. Main flow

One realistic scenario from trigger to outcome. Use the role, data and numbers the sources give. Do not invent a persona name.

```
**Scenario:** <role> wants to <goal>. <Starting situation, e.g. "The cart has 12 items.">

1. **User:** <action with a concrete verb>.
   **Product:** <visible response or destination>.
2. **User:** ...
   **Product:** ...
   - **If <condition>:** <what happens instead>. Goes to 2a. (R3, <source link>)
3. **Decision:** <question>?
   - Yes, <condition>: go to step 4.
   - No, <condition>: go to 3a.
   ...
```

Rules for the main flow:

- Number steps 1, 2, 3. Number branch steps after the step that starts them: 3a, 3b. The FigJam map uses the same numbers, so keep them stable.
- Put each exception directly under the step it changes. Do not collect exceptions at the end.
- Say where every branch ends or rejoins: "Rejoins at step 4." or "Ends: nothing is saved."
- A step that is unclear in the source gets an open question ID next to it: `(Q2)`.
- Several distinct journeys: give the main one here and the others under "Other journeys". Number their steps with the journey ID: J2-1, J2-2.

## 5. Other journeys (optional)

Same format as the main flow, one subsection per journey: `### J2 · <name>`. Start each with one line on how it connects: "Starts after step 7 of the main flow."

## 6. Screens and states

### Screens

| ID | Screen | New or changed | What changes | Reuse | Source |
|---|---|---|---|---|---|
| S1 | <exact name> | Changed | <the change> | <existing component or pattern, with Figma link if known> | <link> |
| S2 | <name> | New | <purpose> | <component> | <link> |

### States to design

Only states that affect this feature and that the sources mention or clearly need (for example, a list that can be empty). A state you add because it is clearly needed but no source mentions goes in as an open question, not as a requirement.

| Screen | State | When it shows | What the user sees | Source |
|---|---|---|---|---|
| S1 | Empty | <condition> | <exact copy if the source gives it> | <link> |
| S2 | Error | <condition> | <copy> | <link> |
| S1 | No permission | <condition> | <what is hidden or disabled> | <link> |

## 7. Rules that affect the UI

One rule per row. Write each rule as a condition and its visible result. Keep exact terms, values and labels in quotes.

| ID | If | Then the UI | Applies to | Source |
|---|---|---|---|---|
| R1 | The user has no Quote permission | Hides the "Save as quote" button | Step 2, S1 | <link> |
| R2 | A name is already used | Shows "A quote with this name exists." under the field | S2 | <link> |

Keep the source's requirement strength. "Must" stays must. A rule the source only suggests goes under "Suggestions from the sources", not here.

## 8. Scope

```
### In scope
- <item> (<source>)

### Out of scope
- <item, exactly as the source says> (<source>)
```

Never move an item between the two lists. If the sources disagree on scope, put it in Open decisions as a conflict.

## 9. Open decisions

Every unresolved question and every conflict between sources. The designer needs to know where it hurts and whether to wait.

| ID | Question | Affects | Can design continue? | Who decides | Source |
|---|---|---|---|---|---|
| Q1 | Can a quote hold out-of-stock items? | Step 3, S2 warning | No. The warning layout depends on it. | <owner if the source names one, else "Not named"> | <link> |
| Q2 | Should the toast link to the quote? | Step 6 | Yes. Design both versions. | Not named | <link> |
| C1 | Conflict: <PRD says X> (<link>). <Ticket says Y> (<link>). | Step 3a | No | <owner> | both links |

"Can design continue?" has three possible answers: "Yes", "Yes, design both options", or "No" with the reason. Repeat the ID next to the step it affects in the main flow, so the reader sees it in context.

## 10. Suggestions from the sources (optional)

Ideas that a source proposes but does not confirm: a comment, a meeting remark, a mock-up marked as draft. Label each one. They are not requirements.

```
- Suggestion: <idea>. From <who/where> (<link>). Not confirmed.
```

Do not put your own ideas here. Give them to the user in the hand-off message instead.

## 11. Could not verify (optional)

```
- <Source title> (<link>) could not be opened: <reason>. Not verified: <the detail it would have confirmed>.
```

## 12. Terms (optional)

Define a term on first use in the text. Add this list only when there are more than three unfamiliar terms.

| Term | Meaning in this feature |
|---|---|

## 13. Design completion checklist

Observable checks that a designer or reviewer can tick off in Figma. Each one comes from a step, rule, state or scope item above.

```
- [ ] Steps 1 to 7 each have a frame, in order, in one Figma flow.
- [ ] S1 shows the "Save as quote" button only for users with the Quote permission (R1).
- [ ] S2 shows the error "A quote with this name exists." under the name field (R2).
- [ ] The out-of-stock warning (3a) lists the items and offers "Remove and continue" and "Cancel".
- [ ] Empty, loading and error states exist for S1.
- [ ] Nothing from "Out of scope" appears in the frames.
- [ ] Every frame for a step with an open decision carries a note with its Q ID.
```

Bad checklist items: "Design is intuitive", "Follows best practices", "Looks good". They cannot be checked.

## 14. Sources

Every source you used, with what it gave. This lets the designer check a fact without rereading everything.

| Source | Link | What it gave |
|---|---|---|
| Source PRD | <link> | Main flow, R1 to R4, scope |
| <JIRA-123> | <link> | Error copy for S2 |
| <Figma file> | <link> | Existing Cart page, DS Modal |
