// design-prd · FigJam user-flow builder (v2)
//
// How to run: call use_figma (or figma-console figma_execute) on the FigJam file with
//   code = "const SPEC = " + <the SPEC JSON> + ";\n" + <this whole file>
// SPEC format: references/flow-map.md. Dry-run it first: node scripts/dry-run.mjs <spec.json>
// The script is safe to re-run: it first removes every top-level node whose name starts with PREFIX.
// It returns node IDs and warnings. It does not use setPluginData, createPage or loadAllPagesAsync.

const PREFIX = 'DPRD · ';
const warnings = [];
const h = (r, g, b) => ({ r: r / 255, g: g / 255, b: b / 255 });
const WHITE = h(0xff, 0xff, 0xff);
const DARK = h(0x1e, 0x1e, 0x1e);

// FigJam coordinated shape palette (fill, stroke, text).
const SHAPE_COLORS = {
  green: { fill: h(0x66, 0xd5, 0x75), stroke: h(0x3e, 0x9b, 0x4b), text: WHITE },
  blue: { fill: h(0x3d, 0xad, 0xff), stroke: h(0x00, 0x7a, 0xd2), text: WHITE },
  darkGray: { fill: h(0x75, 0x75, 0x75), stroke: h(0x5e, 0x5e, 0x5e), text: WHITE },
  lightGray: { fill: h(0xd9, 0xd9, 0xd9), stroke: h(0xb3, 0xb3, 0xb3), text: DARK },
  yellow: { fill: h(0xff, 0xc9, 0x43), stroke: h(0xe8, 0xa3, 0x02), text: DARK },
  white: { fill: h(0xff, 0xff, 0xff), stroke: h(0xb3, 0xb3, 0xb3), text: DARK },
};

// Flow node kinds. The first line of every node is its kind in words, so meaning never depends on colour.
const KINDS = {
  entry: { shape: 'ELLIPSE', color: 'green', label: () => 'START' },
  screen: {
    shape: 'SQUARE',
    color: 'white',
    label: (n) => (n.status === 'new' ? 'NEW SCREEN' : n.status === 'changed' ? 'SCREEN · CHANGES' : 'SCREEN'),
  },
  action: { shape: 'ROUNDED_RECTANGLE', color: 'blue', label: () => 'USER' },
  response: { shape: 'SQUARE', color: 'lightGray', label: () => 'SYSTEM' },
  decision: { shape: 'DIAMOND', color: 'yellow', label: () => 'DECISION' },
  end: { shape: 'ELLIPSE', color: 'darkGray', label: () => 'OUTCOME' },
  next: { shape: 'ELLIPSE', color: 'darkGray', label: () => 'NEXT' },
};

// Sticky note kinds. Three colours only: red = stops design, yellow = open but design continues, grey = context.
const NOTE_RED = h(0xff, 0xb8, 0xa8);
const NOTE_YELLOW = h(0xff, 0xe2, 0x99);
const NOTE_GREY = h(0xe6, 0xe6, 0xe6);
const NOTE_KINDS = {
  blocker: { fill: NOTE_RED, label: 'BLOCKS DESIGN' },
  conflict: { fill: NOTE_RED, label: 'CONFLICT IN SOURCES' },
  open: { fill: NOTE_YELLOW, label: 'OPEN QUESTION · design can continue' },
  rule: { fill: NOTE_GREY, label: 'RULE' },
  state: { fill: NOTE_GREY, label: 'STATE TO DESIGN' },
  reuse: { fill: NOTE_GREY, label: 'REUSE' },
  suggestion: { fill: NOTE_GREY, label: 'SUGGESTION · not a requirement' },
};

// Sections: the primary journey (first in SPEC) gets a light tint, the others stay neutral.
const PRIMARY_FILL = h(0xf5, 0xfb, 0xff);
const SECONDARY_FILL = h(0xf7, 0xf7, 0xf7);
const PRIMARY_STROKE = 4;
const SECONDARY_STROKE = 2;
const START_FILL = h(0xff, 0xfb, 0xf0); // light yellow

const PAD = 80;
const GAP_X = 200;
const GAP_Y = 140;
const NOTE_GAP = 24;
const START_W = 560;
const JOURNEY_GAP = 240;
const MAX_NODE_TEXT = 90;
const MAX_PRIMARY_PATH = 12;
const MAX_JOURNEY_NODES = 20;
const MAX_NOTES = 8;
const TITLE_SUFFIX = '— User Flow — FigJam';

// ---------- 1. Validate the SPEC before touching the canvas ----------
if (typeof SPEC !== 'object' || !SPEC) throw new Error('SPEC is missing');
if (!Array.isArray(SPEC.journeys) || SPEC.journeys.length === 0) throw new Error('SPEC.journeys is empty');

const nodeById = new Map();
const journeyOfNode = new Map();
for (const j of SPEC.journeys) {
  if (!j.id || !j.name) throw new Error('Every journey needs id and name');
  if (!Array.isArray(j.nodes) || j.nodes.length === 0) throw new Error('Journey ' + j.id + ' has no nodes');
  const cells = new Set();
  for (const n of j.nodes || []) {
    if (nodeById.has(n.id)) throw new Error('Duplicate node id: ' + n.id);
    if (!KINDS[n.kind]) throw new Error('Unknown node kind "' + n.kind + '" on ' + n.id);
    if (!Number.isInteger(n.col) || n.col < 0 || !Number.isInteger(n.row) || n.row < 0)
      throw new Error('Node ' + n.id + ' needs integer col >= 0 and row >= 0');
    const cell = n.col + ':' + n.row;
    if (cells.has(cell)) throw new Error('Two nodes in ' + j.id + ' share col ' + n.col + ', row ' + n.row);
    cells.add(cell);
    if (!n.text) throw new Error('Node ' + n.id + ' has no text');
    if (n.text.length > MAX_NODE_TEXT) warnings.push('Node ' + n.id + ' text is long (' + n.text.length + ' chars). Shorten it.');
    if (n.kind === 'decision' && !n.text.trim().endsWith('?')) warnings.push('Decision ' + n.id + ' is not written as a question.');
    nodeById.set(n.id, n);
    journeyOfNode.set(n.id, j);
  }
}

const allEdges = [];
for (const j of SPEC.journeys) for (const e of j.edges || []) allEdges.push(e);
for (const e of SPEC.edges || []) allEdges.push(e);
for (const e of allEdges) {
  if (!nodeById.has(e.from)) throw new Error('Edge from unknown node: ' + e.from);
  if (!nodeById.has(e.to)) throw new Error('Edge to unknown node: ' + e.to);
}

const outgoing = new Map();
const incoming = new Map();
for (const e of allEdges) {
  outgoing.set(e.from, (outgoing.get(e.from) || []).concat(e));
  incoming.set(e.to, (incoming.get(e.to) || []).concat(e));
}
for (const n of nodeById.values()) {
  const outs = outgoing.get(n.id) || [];
  if (n.kind === 'decision') {
    if (outs.length < 2) warnings.push('Decision ' + n.id + ' has fewer than 2 outgoing branches.');
    for (const e of outs) if (!e.label) warnings.push('Branch ' + e.from + ' -> ' + e.to + ' has no condition label.');
  }
  if (n.kind !== 'end' && n.kind !== 'next' && outs.length === 0)
    warnings.push('Node ' + n.id + ' has no way out. End the path with an "end" or "next" node, or rejoin the main flow.');
  if (n.kind !== 'entry' && !(incoming.get(n.id) || []).length) warnings.push('Node ' + n.id + ' has no incoming arrow.');
}

const notesByNode = new Map();
for (const j of SPEC.journeys) {
  for (const note of j.notes || []) {
    if (!nodeById.has(note.on)) throw new Error('Note attached to unknown node: ' + note.on);
    if (!NOTE_KINDS[note.kind]) throw new Error('Unknown note kind "' + note.kind + '"');
    notesByNode.set(note.on, (notesByNode.get(note.on) || []).concat(note));
  }
}

// Readability checks: the primary journey must read in about 60 seconds.
if (SPEC.title && !String(SPEC.title).trim().endsWith(TITLE_SUFFIX))
  warnings.push('SPEC.title should be "[DESIGN] <Feature Name> ' + TITLE_SUFFIX + '".');
const primary = SPEC.journeys[0];
const primaryPathLength = primary.nodes.filter((n) => n.row === 0).length;
if (primaryPathLength > MAX_PRIMARY_PATH)
  warnings.push('The primary path (J1, row 0) has ' + primaryPathLength + ' nodes. Aim for ' + MAX_PRIMARY_PATH + ' or fewer: merge steps or move detail to the PRD.');
for (const j of SPEC.journeys)
  if (j.nodes.length > MAX_JOURNEY_NODES)
    warnings.push('Journey ' + j.id + ' has ' + j.nodes.length + ' nodes. Split it into smaller journeys.');
const noteCount = [...notesByNode.values()].reduce((sum, list) => sum + list.length, 0);
if (noteCount > MAX_NOTES)
  warnings.push('The board has ' + noteCount + ' notes. Keep about ' + MAX_NOTES + ' or fewer; leave detail in the PRD.');
for (const [nodeId, list] of notesByNode)
  if (list.length > 1) warnings.push('Node ' + nodeId + ' has ' + list.length + ' notes. Keep one, the most important.');

// ---------- 2. Clean up an earlier run ----------
const page = figma.currentPage;
for (const old of page.children.filter((n) => n.name && n.name.startsWith(PREFIX))) old.remove();
let originX = 0;
for (const n of page.children) originX = Math.max(originX, n.x + n.width + 400);

// ---------- 3. Fonts and helpers ----------
const FONT = { family: 'Inter', style: 'Medium' };
let FONT_BOLD = { family: 'Inter', style: 'Bold' };
await figma.loadFontAsync(FONT);
try {
  await figma.loadFontAsync(FONT_BOLD);
} catch (e) {
  FONT_BOLD = FONT;
  warnings.push('Inter Bold not available; headings use Inter Medium.');
}

const measurer = figma.createText();
measurer.fontName = FONT;
measurer.textAutoResize = 'HEIGHT';
const NON_RECT = new Set(['DIAMOND', 'ELLIPSE']);
function fitShapeToText(label, shapeType) {
  const baseW = NON_RECT.has(shapeType) ? 320 : 220;
  const baseH = NON_RECT.has(shapeType) ? 190 : 120;
  const pad = 28;
  let w = baseW;
  let hgt = baseH;
  for (let scale = 1; scale < 3; scale += 0.1) {
    w = Math.round(baseW * scale);
    hgt = Math.round(baseH * scale);
    const areaW = NON_RECT.has(shapeType) ? w / 2 - pad : w - pad * 2;
    const areaH = NON_RECT.has(shapeType) ? hgt / 2 - pad : hgt - pad * 2;
    measurer.resize(Math.max(areaW, 1), measurer.height);
    measurer.characters = label;
    if (measurer.height <= areaH) break;
  }
  return { w, h: hgt };
}

function makeText(chars, size, font, width) {
  const t = figma.createText();
  t.fontName = font;
  t.characters = chars;
  t.fontSize = size;
  t.textAutoResize = 'HEIGHT';
  t.resize(width, t.height);
  return t;
}

const created = { sections: {}, nodes: {}, notes: {}, connectors: 0 };

// ---------- 4. Create flow nodes and notes (positions come later) ----------
const shapeOf = new Map();
for (const n of nodeById.values()) {
  const kind = KINDS[n.kind];
  const head = (n.step ? n.step + ' · ' : '') + kind.label(n);
  const label = head + '\n' + n.text;
  const s = figma.createShapeWithText();
  s.shapeType = kind.shape;
  await figma.loadFontAsync(s.text.fontName);
  s.text.characters = label;
  const color = SHAPE_COLORS[kind.color];
  s.fills = [{ type: 'SOLID', color: color.fill }];
  s.strokes = [{ type: 'SOLID', color: color.stroke }];
  s.text.fills = [{ type: 'SOLID', color: color.text }];
  const size = fitShapeToText(label, kind.shape);
  s.resize(size.w, size.h);
  s.name = 'Step ' + (n.step || n.id);
  shapeOf.set(n.id, s);
  created.nodes[n.id] = s.id;
}

const noteShapes = new Map(); // node id -> [sticky]
for (const [nodeId, notes] of notesByNode) {
  const host = nodeById.get(nodeId);
  const list = [];
  for (const note of notes) {
    const kind = NOTE_KINDS[note.kind];
    const where = host.step ? ' · at step ' + host.step : '';
    let chars = (note.id ? note.id + ' · ' : '') + kind.label + where + '\n' + note.text;
    if (note.source) chars += '\nSource: ' + note.source;
    const st = figma.createSticky();
    await figma.loadFontAsync(st.text.fontName);
    st.text.characters = chars;
    st.fills = [{ type: 'SOLID', color: kind.fill }];
    if (chars.length > 170) st.isWideWidth = true;
    st.name = (note.id || kind.label) + ' · ' + nodeId;
    list.push(st);
    created.notes[(note.id || note.kind) + '@' + nodeId] = st.id;
  }
  noteShapes.set(nodeId, list);
}
measurer.remove();

function stackHeight(stickies) {
  return stickies.reduce((sum, s) => sum + s.height + NOTE_GAP, 0);
}

// ---------- 5. Start here section ----------
const start = SPEC.start || {};
const startSection = figma.createSection();
startSection.name = PREFIX + 'Start here';
startSection.fills = [{ type: 'SOLID', color: START_FILL }];
startSection.x = originX;
startSection.y = 0;
const startTitle = makeText('Start here', 40, FONT_BOLD, START_W - PAD * 2);
const lines = [];
if (start.user) lines.push('Who: ' + start.user);
if (start.goal) lines.push('Goal: ' + start.goal);
if (start.entry) lines.push('Starts at: ' + start.entry);
let prdLine = '';
if (SPEC.prd && SPEC.prd.url) {
  prdLine = 'Design brief: ' + (SPEC.prd.title || SPEC.prd.url);
  lines.push(prdLine);
  lines.push(SPEC.prd.url);
} else {
  warnings.push('SPEC.prd.url is missing, so the map has no link to the design brief.');
}
if (Array.isArray(start.blockers) && start.blockers.length) {
  lines.push('');
  lines.push('Blocks design:');
  for (const b of start.blockers) lines.push('• ' + b);
}
lines.push('');
lines.push('How to read this map:');
lines.push('• Start with ' + primary.id + ', the main journey. Read it left to right along the thick arrows.');
lines.push('• Branches sit below the decision that starts them. Each branch arrow says when it applies.');
lines.push('• START = where the user begins. USER = what the user does. SYSTEM = what the product shows or does.');
lines.push('• SCREEN, SCREEN · CHANGES, NEW SCREEN = screens to design. DECISION = a question.');
lines.push('• OUTCOME = where a path ends. NEXT = what happens after this feature.');
lines.push('• Red notes block design. Yellow notes are open but design can continue. Grey notes add context.');
const startBody = makeText(lines.join('\n'), 18, FONT, START_W - PAD * 2);
if (prdLine) {
  const urlStart = startBody.characters.indexOf(SPEC.prd.url);
  try {
    const titleStart = startBody.characters.indexOf(prdLine);
    startBody.setRangeHyperlink(titleStart, titleStart + prdLine.length, { type: 'URL', value: SPEC.prd.url });
    startBody.setRangeHyperlink(urlStart, urlStart + SPEC.prd.url.length, { type: 'URL', value: SPEC.prd.url });
  } catch (e) {
    warnings.push('Could not set the hyperlink on the brief link. The URL is still visible as text.');
  }
}
startSection.appendChild(startTitle);
startSection.appendChild(startBody);
startTitle.x = PAD;
startTitle.y = 56;
startBody.x = PAD;
startBody.y = startTitle.y + startTitle.height + 24;
startSection.resizeWithoutConstraints
  ? startSection.resizeWithoutConstraints(START_W, startBody.y + startBody.height + PAD)
  : startSection.resize(START_W, startBody.y + startBody.height + PAD);
created.sections.start = startSection.id;
created.prdLinkNodeId = startBody.id;

// ---------- 6. One section per journey ----------
let cursorY = 0;
const journeyX = originX + START_W + 160;
SPEC.journeys.forEach((j, index) => {
  const nodes = j.nodes || [];
  const nCols = Math.max(...nodes.map((n) => n.col)) + 1;
  const nRows = Math.max(...nodes.map((n) => n.row)) + 1;

  const colW = new Array(nCols).fill(0);
  const rowH = new Array(nRows).fill(0);
  const notesBelow = new Array(nRows).fill(0);
  let notesAbove = 0;
  for (const n of nodes) {
    const s = shapeOf.get(n.id);
    colW[n.col] = Math.max(colW[n.col], s.width);
    rowH[n.row] = Math.max(rowH[n.row], s.height);
    const notes = noteShapes.get(n.id) || [];
    for (const st of notes) colW[n.col] = Math.max(colW[n.col], st.width);
    if (notes.length) {
      if (n.row === 0) notesAbove = Math.max(notesAbove, stackHeight(notes));
      else notesBelow[n.row] = Math.max(notesBelow[n.row], stackHeight(notes));
    }
  }

  const section = figma.createSection();
  section.name = PREFIX + j.id + ' · ' + j.name;
  section.fills = [{ type: 'SOLID', color: index === 0 ? PRIMARY_FILL : SECONDARY_FILL }];
  section.x = journeyX;
  section.y = cursorY;

  const contentW = colW.reduce((a, b) => a + b, 0) + GAP_X * (nCols - 1);
  const headerW = Math.max(contentW, 720);
  const title = makeText(j.id + ' · ' + j.name + (index === 0 && SPEC.journeys.length > 1 ? ' (main journey)' : ''), 32, FONT_BOLD, headerW);
  section.appendChild(title);
  title.x = PAD;
  title.y = 56;
  let headerBottom = title.y + title.height;
  const sub = [];
  if (j.goal) sub.push(j.goal);
  sub.push('Read left to right. Branches sit below the decision that starts them.');
  const subtitle = makeText(sub.join('\n'), 18, FONT, headerW);
  section.appendChild(subtitle);
  subtitle.x = PAD;
  subtitle.y = headerBottom + 12;
  headerBottom = subtitle.y + subtitle.height + 48;

  const colX = [];
  let x = PAD;
  for (let c = 0; c < nCols; c++) {
    colX.push(x);
    x += colW[c] + GAP_X;
  }
  const rowY = [];
  let y = headerBottom + (notesAbove ? notesAbove + NOTE_GAP : 0);
  for (let r = 0; r < nRows; r++) {
    rowY.push(y);
    y += rowH[r] + (notesBelow[r] ? NOTE_GAP + notesBelow[r] : 0) + GAP_Y;
  }

  for (const n of nodes) {
    const s = shapeOf.get(n.id);
    section.appendChild(s);
    s.x = colX[n.col] + (colW[n.col] - s.width) / 2;
    s.y = rowY[n.row] + (rowH[n.row] - s.height) / 2;
    const notes = noteShapes.get(n.id) || [];
    if (n.row === 0) {
      let ny = rowY[0] - NOTE_GAP;
      for (const st of notes) {
        section.appendChild(st);
        ny -= st.height;
        st.x = colX[n.col] + (colW[n.col] - st.width) / 2;
        st.y = ny;
        ny -= NOTE_GAP;
      }
    } else {
      let ny = rowY[n.row] + rowH[n.row] + NOTE_GAP;
      for (const st of notes) {
        section.appendChild(st);
        st.x = colX[n.col] + (colW[n.col] - st.width) / 2;
        st.y = ny;
        ny += st.height + NOTE_GAP;
      }
    }
  }

  const sectionW = PAD * 2 + headerW;
  const sectionH = y - GAP_Y + PAD;
  section.resizeWithoutConstraints ? section.resizeWithoutConstraints(sectionW, sectionH) : section.resize(sectionW, sectionH);
  created.sections[j.id] = section.id;
  cursorY += sectionH + JOURNEY_GAP;
});

// ---------- 7. Connectors ----------
function magnets(a, b) {
  // Journeys are stacked top to bottom, so a link to a later journey leaves from the bottom.
  if (journeyOfNode.get(a.id) !== journeyOfNode.get(b.id)) {
    const order = SPEC.journeys.indexOf(journeyOfNode.get(b.id)) - SPEC.journeys.indexOf(journeyOfNode.get(a.id));
    return order > 0 ? ['BOTTOM', 'TOP'] : ['TOP', 'BOTTOM'];
  }
  if (a.row === b.row && b.col > a.col) return ['RIGHT', 'LEFT'];
  if (b.row > a.row && b.col === a.col) return ['BOTTOM', 'TOP'];
  if (b.row > a.row && b.col > a.col) return ['BOTTOM', 'LEFT'];
  if (b.row < a.row && b.col === a.col) return ['TOP', 'BOTTOM'];
  if (b.row < a.row && b.col > a.col) return ['RIGHT', 'BOTTOM'];
  return ['AUTO', 'AUTO'];
}
for (const e of allEdges) {
  const a = nodeById.get(e.from);
  const b = nodeById.get(e.to);
  const [m1, m2] = magnets(a, b);
  const c = figma.createConnector();
  c.name = PREFIX + e.from + ' -> ' + e.to;
  c.connectorStart = { endpointNodeId: shapeOf.get(a.id).id, magnet: m1 };
  c.connectorEnd = { endpointNodeId: shapeOf.get(b.id).id, magnet: m2 };
  c.connectorLineType = 'ELBOWED';
  c.connectorEndStrokeCap = 'ARROW_LINES';
  const onPrimaryPath = journeyOfNode.get(a.id) === primary && journeyOfNode.get(b.id) === primary && a.row === 0 && b.row === 0;
  try {
    c.strokeWeight = onPrimaryPath ? PRIMARY_STROKE : SECONDARY_STROKE;
  } catch (err) {
    if (!warnings.includes('Could not set connector weight.')) warnings.push('Could not set connector weight.');
  }
  if (e.label) {
    c.text.fontName = FONT;
    c.text.characters = e.label;
  }
  created.connectors += 1;
}

return { ok: true, created, warnings };
