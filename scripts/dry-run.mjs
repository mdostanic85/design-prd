#!/usr/bin/env node
// Dry run for flow-map-builder.js. No Figma calls.
// Usage: node dry-run.mjs <spec.json> [preview.svg]
// Runs the builder against a small mock of the FigJam Plugin API, prints the result and warnings,
// reports overlapping nodes and possible connector crossings, and (optionally) writes a rough SVG preview of the layout.
// Text sizes in the mock are estimates, so the real board can differ by a few pixels.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [specPath, svgPath] = process.argv.slice(2);
if (!specPath) {
  console.error('Usage: node dry-run.mjs <spec.json> [preview.svg]');
  process.exit(2);
}
const SPEC = JSON.parse(readFileSync(specPath, 'utf8'));
const here = dirname(fileURLToPath(import.meta.url));
const builder = readFileSync(join(here, 'flow-map-builder.js'), 'utf8');

// ---------- mock ----------
let nextId = 1;
const loaded = new Set();
const fontKey = (f) => (f && f.family ? f.family + '/' + f.style : 'INVALID');
const page = { type: 'PAGE', children: [], appendChild(n) { attach(page, n); } };
const all = [];

function attach(parent, node) {
  if (node.parent) node.parent.children = node.parent.children.filter((c) => c !== node);
  node.parent = parent;
  parent.children.push(node);
}
function textBlockHeight(chars, width, size) {
  const charW = size * 0.55;
  const perLine = Math.max(1, Math.floor(width / charW));
  const lines = String(chars)
    .split('\n')
    .reduce((sum, l) => sum + Math.max(1, Math.ceil(l.length / perLine)), 0);
  return Math.ceil(lines * size * 1.4);
}
function sublayer(defaultFont) {
  return {
    _font: defaultFont,
    _chars: '',
    fills: [],
    get fontName() {
      if (!this._font) throw new Error('fontName is invalid until set');
      return this._font;
    },
    set fontName(f) {
      if (!loaded.has(fontKey(f))) throw new Error('Font not loaded: ' + fontKey(f));
      this._font = f;
    },
    get characters() { return this._chars; },
    set characters(v) {
      if (!this._font || !loaded.has(fontKey(this._font))) throw new Error('Cannot write to node with unloaded font');
      this._chars = v;
    },
  };
}
function base(type) {
  const n = {
    id: '1:' + nextId++, type, name: '', x: 0, y: 0, width: 100, height: 100, parent: null, children: [],
    fills: [], strokes: [],
    resize(w, h) { this.width = w; this.height = h; },
    resizeWithoutConstraints(w, h) { this.width = w; this.height = h; },
    appendChild(c) { attach(this, c); },
    remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.removed = true; },
  };
  all.push(n);
  attach(page, n);
  return n;
}
const figma = {
  currentPage: page,
  async loadFontAsync(f) {
    if (!f || !f.family) throw new Error('loadFontAsync: invalid font');
    loaded.add(fontKey(f));
  },
  createSection() { return base('SECTION'); },
  createText() {
    const n = base('TEXT');
    n._font = { family: 'Inter', style: 'Regular' };
    n._chars = '';
    n.fontSize = 16;
    n.textAutoResize = 'NONE';
    n.links = [];
    Object.defineProperty(n, 'fontName', {
      get() { return this._font; },
      set(f) { if (!loaded.has(fontKey(f))) throw new Error('Font not loaded: ' + fontKey(f)); this._font = f; },
    });
    Object.defineProperty(n, 'characters', {
      get() { return this._chars; },
      set(v) { if (!loaded.has(fontKey(this._font))) throw new Error('Cannot write to node with unloaded font'); this._chars = v; },
    });
    Object.defineProperty(n, 'height', {
      get() { return this.textAutoResize === 'HEIGHT' ? textBlockHeight(this._chars, this.width, this.fontSize) : this._h ?? 20; },
      set(v) { this._h = v; },
    });
    n.setRangeHyperlink = function (s, e, link) {
      if (s < 0 || e > this._chars.length || s >= e) throw new Error('Bad hyperlink range');
      this.links.push({ s, e, link });
    };
    return n;
  },
  createShapeWithText() {
    const n = base('SHAPE_WITH_TEXT');
    n.shapeType = 'ELLIPSE';
    n.text = sublayer({ family: 'Inter', style: 'Medium' });
    n.width = 208;
    n.height = 208;
    return n;
  },
  createSticky() {
    const n = base('STICKY');
    n.text = sublayer({ family: 'Inter', style: 'Medium' });
    n.isWideWidth = false;
    Object.defineProperty(n, 'width', { get() { return this.isWideWidth ? 416 : 240; }, set() {} });
    Object.defineProperty(n, 'height', {
      get() { return Math.max(240, textBlockHeight(this.text._chars, this.width - 32, 16) + 48); },
      set() {},
    });
    n.resize = () => { throw new Error('Stickies do not support resize()'); };
    return n;
  },
  createConnector() {
    const n = base('CONNECTOR');
    n.text = sublayer(null);
    return n;
  },
};

// ---------- run ----------
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
let result;
try {
  result = await new AsyncFunction('figma', 'SPEC', builder)(figma, SPEC);
} catch (e) {
  console.error('BUILDER ERROR: ' + e.message);
  process.exit(1);
}

// ---------- checks ----------
const live = all.filter((n) => !n.removed);
const abs = (n) => {
  let x = n.x, y = n.y, p = n.parent;
  while (p && p !== page) { x += p.x; y += p.y; p = p.parent; }
  return { x, y, w: n.width, h: n.height };
};
const boxes = live.filter((n) => ['SHAPE_WITH_TEXT', 'STICKY', 'TEXT'].includes(n.type) && n.parent && n.parent.type === 'SECTION');
const overlaps = [];
for (let i = 0; i < boxes.length; i++)
  for (let k = i + 1; k < boxes.length; k++) {
    const a = abs(boxes[i]), b = abs(boxes[k]);
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h)
      overlaps.push(boxes[i].name || boxes[i].type + ' x ' + (boxes[k].name || boxes[k].type));
  }
const sections = live.filter((n) => n.type === 'SECTION');
for (const s of sections)
  for (const c of s.children)
    if (c.x < 0 || c.y < 0 || c.x + c.width > s.width + 1 || c.y + c.height > s.height + 1)
      overlaps.push((c.name || c.type) + ' sticks out of section ' + s.name);

const connectors = live.filter((n) => n.type === 'CONNECTOR');
const labelled = connectors.filter((c) => c.text._chars).length;
const byId = new Map(live.map((n) => [n.id, n]));
const centre = (n, side) => {
  const b = abs(n);
  if (side === 'LEFT') return [b.x, b.y + b.h / 2];
  if (side === 'RIGHT') return [b.x + b.w, b.y + b.h / 2];
  if (side === 'TOP') return [b.x + b.w / 2, b.y];
  if (side === 'BOTTOM') return [b.x + b.w / 2, b.y + b.h];
  return [b.x + b.w / 2, b.y + b.h / 2];
};
const segment = (c) => {
  const a = byId.get(c.connectorStart.endpointNodeId), z = byId.get(c.connectorEnd.endpointNodeId);
  return { a, z, p: centre(a, c.connectorStart.magnet), q: centre(z, c.connectorEnd.magnet) };
};
// Approximate crossing check on straight lines between magnets. FigJam draws elbows, so check each hit visually.
const cross = (p1, p2, p3, p4) => {
  const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
  return d1 * d2 < 0 && d3 * d4 < 0;
};
const hits = (p, q, b) => {
  // Does the segment p-q pass through box b (shrunk a little so touching edges do not count)?
  const x1 = b.x + 8, y1 = b.y + 8, x2 = b.x + b.w - 8, y2 = b.y + b.h - 8;
  for (let t = 0.05; t < 0.96; t += 0.05) {
    const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
    if (x > x1 && x < x2 && y > y1 && y < y2) return true;
  }
  return false;
};
const segs = connectors.map(segment);
const possibleCrossings = [];
for (let i = 0; i < segs.length; i++) {
  for (let k = i + 1; k < segs.length; k++) {
    const s1 = segs[i], s2 = segs[k];
    if ([s1.a, s1.z].some((n) => n === s2.a || n === s2.z)) continue;
    if (cross(s1.p, s1.q, s2.p, s2.q)) possibleCrossings.push(connectors[i].name + ' crosses ' + connectors[k].name);
  }
  const s1 = segs[i];
  for (const n of live.filter((x) => x.type === 'SHAPE_WITH_TEXT' || x.type === 'STICKY')) {
    if (n === s1.a || n === s1.z) continue;
    if (hits(s1.p, s1.q, abs(n))) possibleCrossings.push(connectors[i].name + ' runs through ' + (n.name || n.type));
  }
}
console.log(JSON.stringify({ ok: result.ok, sections: sections.map((s) => s.name), nodes: Object.keys(result.created.nodes).length, notes: Object.keys(result.created.notes).length, connectors: connectors.length, labelledConnectors: labelled, warnings: result.warnings, layoutProblems: overlaps, possibleCrossings }, null, 2));

// ---------- svg preview ----------
if (svgPath) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rgb = (paints) => {
    const c = paints && paints[0] && paints[0].color;
    return c ? `rgb(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)})` : 'none';
  };
  let maxX = 0, maxY = 0;
  for (const n of live) { const b = abs(n); maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h); }
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -40 ${maxX + 80} ${maxY + 80}" width="${Math.round((maxX + 80) / 2)}" height="${Math.round((maxY + 80) / 2)}" font-family="Helvetica, Arial" >`, '<rect x="-40" y="-40" width="100%" height="100%" fill="#e9e9e9"/>'];
  const textLines = (chars, x, y, size, width, color) => {
    const perLine = Math.max(1, Math.floor(width / (size * 0.55)));
    const lines = [];
    for (const raw of String(chars).split('\n')) {
      let rest = raw;
      if (!rest) lines.push('');
      while (rest.length) { lines.push(rest.slice(0, perLine)); rest = rest.slice(perLine); }
    }
    return lines.map((l, i) => `<text x="${x}" y="${y + size * 1.4 * (i + 1)}" font-size="${size}" fill="${color}">${esc(l)}</text>`).join('');
  };
  for (const s of sections) { const b = abs(s); out.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${rgb(s.fills)}" stroke="#999"/><text x="${b.x + 8}" y="${b.y - 10}" font-size="20" fill="#333">${esc(s.name)}</text>`); }
  for (const n of live) {
    const b = abs(n);
    if (n.type === 'SHAPE_WITH_TEXT') {
      const fill = rgb(n.fills), stroke = rgb(n.strokes), tc = rgb(n.text.fills);
      if (n.shapeType === 'ELLIPSE') out.push(`<ellipse cx="${b.x + b.w / 2}" cy="${b.y + b.h / 2}" rx="${b.w / 2}" ry="${b.h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`);
      else if (n.shapeType === 'DIAMOND') out.push(`<polygon points="${b.x + b.w / 2},${b.y} ${b.x + b.w},${b.y + b.h / 2} ${b.x + b.w / 2},${b.y + b.h} ${b.x},${b.y + b.h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`);
      else out.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${n.shapeType === 'ROUNDED_RECTANGLE' ? 24 : 2}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`);
      const inset = n.shapeType === 'DIAMOND' || n.shapeType === 'ELLIPSE' ? b.w / 4 : 24;
      out.push(textLines(n.text._chars, b.x + inset, b.y + (n.shapeType === 'DIAMOND' || n.shapeType === 'ELLIPSE' ? b.h / 4 : 16), 16, b.w - inset * 2, tc));
    } else if (n.type === 'STICKY') {
      out.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${rgb(n.fills)}" stroke="#bbb"/>` + textLines(n.text._chars, b.x + 16, b.y + 8, 15, b.w - 32, '#1e1e1e'));
    } else if (n.type === 'TEXT') {
      out.push(textLines(n._chars, b.x, b.y, n.fontSize, b.w, '#1e1e1e'));
    }
  }
  for (const c of connectors) {
    const a = byId.get(c.connectorStart.endpointNodeId), z = byId.get(c.connectorEnd.endpointNodeId);
    const [x1, y1] = centre(a, c.connectorStart.magnet), [x2, y2] = centre(z, c.connectorEnd.magnet);
    out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#333" stroke-width="${c.strokeWeight || 2}"/><circle cx="${x2}" cy="${y2}" r="6" fill="#333"/>`);
    if (c.text._chars) out.push(`<rect x="${(x1 + x2) / 2 - 4}" y="${(y1 + y2) / 2 - 18}" width="${c.text._chars.length * 8.5 + 8}" height="24" fill="#fff"/><text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2}" font-size="15" fill="#333">${esc(c.text._chars)}</text>`);
  }
  out.push('</svg>');
  writeFileSync(svgPath, out.join('\n'));
  console.log('Preview written: ' + svgPath + ' (straight lines; FigJam draws elbowed connectors)');
}
