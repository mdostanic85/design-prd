# DESIGN PRD template

Structure, word budgets and an example for `[DESIGN] <Feature Name> — DESIGN PRD`.

The sections are a flexible framework, not a form. Keep the order. Drop a section that gives the designer nothing for this feature. Never add a section to hold content that fails the sentence test: does it help the designer understand the problem, make a design decision, or avoid a mistake?

## Contents

1. Budget and style
2. Header line
3. The sections
4. Labels for unconfirmed information
5. Full example

---

## 1. Budget and style

| Section | Words (guide) |
|---|---|
| What is it? | 50–90 |
| Who uses it and why? | 50–90 |
| How does it work? | 120–180 |
| What needs to be designed? | 90–150 |
| Rules that shape the design | 60–120 |
| Scope and design freedom | 60–100 |
| How do I know it's done? | 40–80 |
| Open questions and resources | 30–80, plus the link list |

Total body: 500–700 words. Hard limit: about 1,000 words, five minutes of reading. The resource links do not count. If you cannot fit, the feature is too big for one brief: ask the user whether to split it.

Style:

- B2-level English. Sentences of 8 to 15 words, never more than about 20.
- Short paragraphs: one to three sentences.
- Headings that say what the section holds.
- Bullets for lists, checkboxes for things the designer must produce or check.
- Bold only for the few words a skimming reader must not miss (the entry point, a blocker).
- Expand abbreviations on first use: "Bill of Materials (BOM)". Explain a domain term in plain words the first time it appears.
- When terms look alike, explain them together: what each is, how they differ, how they relate, why the designer should care.
- No tables, unless three or more items are compared on two or more attributes.
- Each fact appears once. If two sections need it, put it where the designer needs it first and leave it out of the other.
- No history, implementation detail, generic goals, "this section explains", or marketing words (seamless, robust, intuitive, leverage, empower).

## 2. Header line

One line under the title. Nothing else before "What is it?".

```
Source: <main source title and link> · User flow: <FigJam link> · Updated: <date>
```

If the plain-language pass did not run, add `· Plain-language pass: pending`.

## 3. The sections

### What is it?

The purpose, in plain words, in 30 seconds. What the feature does, why it exists, and the one or two pieces of business context without which nothing else makes sense. Explain the key domain terms here if the rest of the page depends on them.

### Who uses it and why?

Who uses it (real roles from the sources, no invented personas, no demographics), what they are trying to get done, what is hard or broken today, and what the feature changes for them.

### How does it work?

From the user's side, not the system's. Start with five labelled lines:

```
- **Entry point:** <exact screen, menu, button, email or link>
- **Input:** <what the user provides or selects>
- **Process:** <what the system does with it, in user-visible terms>
- **Output:** <what the user gets>
- **Destination:** <where the output goes and who uses it next>
```

Then, if it helps, the main flow as a short numbered list (five to nine steps). Each step is what the user does and how the product responds. Number branch steps after their decision: 3a, 3b. The FigJam uses the same numbers.

When the feature changes something that exists, add one or two sentences: "Today… After this change…". Say how the feature connects to other parts of the product.

### What needs to be designed?

A checklist the designer can work from. Split new from changed:

```
**New**
- [ ] <screen, modal, drawer, component or interaction>: <what it must let the user do>
**Changes to existing**
- [ ] <exact existing screen>: <what changes>
**States and edge cases**
- [ ] <state> on <screen>: <when it shows>
```

Cover pages, modals and drawers, components and interactions, navigation changes, loading, empty, error and success states, and important alternative paths. Describe what each item must do, not how it looks, unless a source confirms the solution or the product already uses a pattern for this job. If a blocker affects an item, say so on the same line: `Blocked by Q1.`

### Rules that shape the design

Only rules that change what the designer draws. Consider business logic, roles and permissions, data relationships, validation, system behaviour, existing UX patterns and design-system rules, and technical limits the user can feel.

Write each rule with its design consequence, not as a bare requirement:

```
- <Rule>. For design: <what this means on screen>.
```

Example: "A quote name must be unique per account. For design: the name field needs an inline error, and the check runs on save, not while typing."

### Scope and design freedom

```
- **In scope:** <items>
- **Out of scope:** <items, as the source says them>
- **Already decided:** <confirmed solutions or patterns the designer must use>
- **Your call:** <what the designer is free to decide>
- **Reuse:** <existing components, screens or patterns, with links if known>
```

Never move an item between in and out of scope. If sources disagree on scope, it is an open question. Keep business requirements ("the user must see the total before saving") apart from suggested solutions ("a sticky footer with the total"); a suggested solution goes under "Your call" with its label, or nowhere.

### How do I know it's done?

Three to seven checks a reviewer can tick by looking at the designs. Each one is about the user completing their task.

Good: "A buyer with out-of-stock items can see which items are affected and choose to remove them or cancel."
Bad: "The design is intuitive." "Follows best practices." "Looks consistent."

### Open questions and resources

Only questions that block design or could change the solution. Most features have zero to four.

```
- **Q1 · <question>?** Affects <step or screen>. Design can continue: <Yes / Yes, design both options / No, because…>. Decides: <owner, or "not named">.
```

A conflict between sources is a question with both sides and both links. A source you could not open goes here only if it could change the design: "Could not open <source>. It may change <what>."

Then the resources, compact, one line each, under a bold `**Resources**` label:

```
**Resources**
- Source PRD: <link>
- Jira epic <KEY>: <link>
- Decision, <meeting name>, <date>: <link>
- Existing designs: <link>
```

## 4. Labels for unconfirmed information

Anything not confirmed carries its label in the same sentence, so it cannot be mistaken for a requirement:

- `Proposal (not confirmed):` someone suggested it. Say who, if the source says. Put it next to the item it affects, usually under "Your call". Skip proposals that would not change the design.
- `Assumption:` a source assumes it, or the flow needs it to make sense. Pair it with a question if it changes the design.
- `Q<n>` next to a step or item that depends on an open question.

Confirmed facts carry no label. That is how the reader tells them apart.

## 5. Full example

About 560 words of body text. Use it to calibrate length and tone, not as content.

```
# [DESIGN] Save Cart as Quote — DESIGN PRD

Source: Quote PRD v3 (link) · User flow: [DESIGN] Save Cart as Quote — User Flow — FigJam (link) · Updated: 4 Dec 2026

## What is it?
Business buyers can save their current cart as a quote. A quote is a frozen copy of the cart with prices locked for 30 days. The buyer can send it to their manager for approval before anyone pays.
Today, buyers take screenshots of the cart and email them. Prices often change before the manager approves, so orders fail.

## Who uses it and why?
Buyers in companies with an approval process. They need sign-off before they spend money, and they need the price to stay the same while they wait.
Managers only receive the quote by email in this release. Their side is out of scope.

## How does it work?
- **Entry point:** Cart page, a new "Save as quote" button.
- **Input:** A quote name. Everything else comes from the cart.
- **Process:** The system checks stock, locks prices and creates the quote.
- **Output:** A quote in "Draft" status, with a quote number.
- **Destination:** The My quotes list. From there, the buyer sends it for approval.

1. The buyer selects "Save as quote" on the Cart page.
2. The product checks that every item is in stock.
   - 2a. If not, a warning lists the out-of-stock items. The buyer removes them and continues, or cancels. (Q1)
3. A dialog asks for a quote name.
4. The buyer enters a name and selects "Save".
5. A confirmation shows the quote number. The cart stays as it was.

Today the Cart page has only "Checkout". After this change it also has "Save as quote".

## What needs to be designed?
**New**
- [ ] Quote name dialog: name field, save and cancel.
- [ ] Out-of-stock warning: list the affected items, offer remove-and-continue or cancel. Blocked by Q1.
- [ ] Save confirmation with the quote number.
**Changes to existing**
- [ ] Cart page: add "Save as quote" next to "Checkout".
- [ ] My quotes list: show the new quote with status "Draft".
**States and edge cases**
- [ ] Name already used: inline error.
- [ ] Save fails: error with a retry.
- [ ] Loading while the quote is created.

## Rules that shape the design
- Only users with the Quote permission can save quotes. For design: hide the button for everyone else; do not show it disabled.
- A quote name must be unique per account. For design: the dialog needs an inline error. The check runs on save.
- Prices lock for 30 days from saving. For design: show the expiry date on the confirmation and in My quotes.
- A cart can hold up to 200 lines. For design: the out-of-stock warning must work for a long list.

## Scope and design freedom
- **In scope:** saving a quote, the warning, the confirmation, the My quotes entry.
- **Out of scope:** the manager's approval screen, editing a saved quote.
- **Already decided:** the dialog uses the design-system Modal (decided in design review, 12 Nov).
- **Your call:** button style and position on the Cart page, how the warning lists items. Proposal (not confirmed): show the cart total in the dialog, raised in the 12 Nov review.
- **Reuse:** design-system Modal, Toast, and the existing My quotes table.

## How do I know it's done?
- [ ] A buyer with the Quote permission can save a cart as a quote from the Cart page.
- [ ] A buyer without the permission never sees the option.
- [ ] A buyer with out-of-stock items sees which items and can remove them or cancel.
- [ ] After saving, the buyer sees the quote number and the expiry date.
- [ ] The new quote appears in My quotes as "Draft".

## Open questions and resources
- **Q1 · Can a quote hold out-of-stock items?** The PRD says block the save. QUO-12 says warn only. Affects step 2a. Design can continue: No, the warning depends on it. Decides: product owner.

**Resources**
- Quote PRD v3: <link>
- Jira epic QUO-1 and QUO-12: <link>
- Design review decision, 12 Nov: <link>
- Cart page in Figma: <link>
```
