#!/usr/bin/env node
// Readability check for a DESIGN PRD written in Markdown. No network, no dependencies.
// Usage: node prd-check.mjs <prd.md>
// Reports body word count and reading time (links list excluded), words per section, tables,
// long sentences, abbreviations to check for a first-use expansion, marketing words and repeated sentences.
// It is a guide, not a judge: read every flag and decide.

import { readFileSync } from 'node:fs';

const path = process.argv[2];
if (!path) {
  console.error('Usage: node prd-check.mjs <prd.md>');
  process.exit(2);
}
const raw = readFileSync(path, 'utf8');

const TARGET_MIN = 500;
const TARGET_MAX = 700;
const HARD_MAX = 1000; // about five minutes at 200 words per minute
const WPM = 200;
const LONG_SENTENCE = 20;
const MARKETING = [
  'seamless', 'seamlessly', 'robust', 'leverage', 'leverages', 'leveraging', 'utilize', 'utilise', 'facilitate',
  'streamline', 'holistic', 'empower', 'empowers', 'synergy', 'best-in-class', 'cutting-edge', 'world-class',
  'intuitive', 'user-friendly', 'delve', 'game-changer', 'unlock', 'unlocks', 'elevate', 'elevates', 'enhance',
  'enhanced', 'optimal', 'paradigm', 'actionable insights', 'state-of-the-art', 'in order to', 'it is important to note',
];
// Common short forms a B2 reader knows, or that the template itself uses.
const KNOWN = new Set(['OK', 'UI', 'UX', 'URL', 'PDF', 'ID', 'IDS', 'FAQ', 'PRD', 'DESIGN', 'API', 'TBD', 'Q', 'AM', 'PM', 'US', 'UK', 'EU']);

// ---------- strip what is not reading text ----------
const lines = raw.split('\n');
const sections = [];
let current = { title: '(before first heading)', lines: [] };
let inResources = false;
let inCode = false;
const kept = [];
for (const line of lines) {
  if (/^```/.test(line.trim())) {
    inCode = !inCode;
    continue;
  }
  if (inCode) continue;
  const h = line.match(/^(#{1,3})\s+(.*)$/);
  if (h) {
    if (h[1].length === 1) continue; // document title
    sections.push(current);
    current = { title: h[2].trim(), lines: [] };
    inResources = false;
    continue;
  }
  if (/^\s*(\*\*Resources\*\*|#{4,}\s*Resources)\s*:?\s*$/i.test(line)) {
    inResources = true;
    continue;
  }
  if (inResources) continue;
  if (/^\s*Source:.*(User flow|·)/i.test(line)) continue; // header line
  current.lines.push(line);
  kept.push(line);
}
sections.push(current);

const clean = (t) =>
  t
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // markdown links -> text
    .replace(/https?:\/\/\S+/g, '') // bare URLs
    .replace(/^\s*[-*+]\s+\[[ xX]\]\s*/gm, '') // checkboxes
    .replace(/^\s*([-*+]|\d+[a-z]?\.)\s+/gm, '') // bullets and numbers
    .replace(/[*_`>|]/g, ' ')
    .replace(/<[^>]+>/g, ' ');
const words = (t) => (clean(t).match(/[A-Za-z0-9][A-Za-z0-9'’\-/.]*/g) || []).filter((w) => /[A-Za-z0-9]/.test(w));

const bodyText = kept.join('\n');
const bodyWords = words(bodyText).length;
const minutes = Math.round((bodyWords / WPM) * 10) / 10;

const perSection = sections
  .filter((s) => s.lines.join('').trim())
  .map((s) => ({ section: s.title, words: words(s.lines.join('\n')).length }));

const tables = (raw.match(/^\s*\|?\s*:?-{3,}:?\s*\|/gm) || []).length;

// ---------- sentences ----------
const sentenceText = clean(bodyText).replace(/\n+/g, '\n');
const sentences = sentenceText
  .split(/(?<=[.!?])\s+|\n/)
  .map((s) => s.trim())
  .filter((s) => s.split(/\s+/).length >= 3);
const longSentences = sentences
  .map((s) => ({ words: s.split(/\s+/).length, text: s.length > 140 ? s.slice(0, 137) + '...' : s }))
  .filter((s) => s.words > LONG_SENTENCE);

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const seen = new Map();
const repeated = [];
for (const s of sentences) {
  const k = norm(s);
  if (k.split(' ').length < 5) continue;
  if (seen.has(k)) repeated.push(s);
  else seen.set(k, true);
}

// ---------- abbreviations ----------
const abbreviationsToCheck = [];
const firstSeen = new Set();
const abbrRe = /\b([A-Z][A-Z0-9]{1,}[a-z]?s?)\b/g;
for (const line of kept) {
  let m;
  while ((m = abbrRe.exec(line))) {
    const token = m[1].replace(/s$/, '');
    if (KNOWN.has(token) || /^\d+$/.test(token) || /^[A-Z]+-\d+$/.test(line.slice(m.index, m.index + token.length + 6)) || /^Q\d+$/.test(token) || /^J\d+$/.test(token)) continue;
    if (/-\d/.test(line.slice(m.index + token.length, m.index + token.length + 2))) continue; // Jira keys like QUO-12
    if (firstSeen.has(token)) continue;
    firstSeen.add(token);
    const before = line.slice(Math.max(0, m.index - 2), m.index);
    const after = line.slice(m.index + m[1].length, m.index + m[1].length + 2);
    const expanded = /\($/.test(before.trim()) || /^\s?\(/.test(after);
    if (!expanded) abbreviationsToCheck.push(token);
  }
}

// ---------- marketing words ----------
const lower = clean(bodyText).toLowerCase();
const marketing = MARKETING.filter((w) => new RegExp('(^|[^a-z-])' + w.replace(/[-]/g, '\\-') + '([^a-z-]|$)').test(lower));

const verdict =
  bodyWords > HARD_MAX ? 'TOO LONG: over the five-minute limit. Cut.' :
  bodyWords > TARGET_MAX ? 'Over target. Look for anything that fails the sentence test.' :
  bodyWords < TARGET_MIN ? 'Under target. Fine if nothing is missing; check the QC questions.' :
  'In target.';

console.log(
  JSON.stringify(
    {
      bodyWords,
      readingMinutes: minutes,
      target: TARGET_MIN + '–' + TARGET_MAX + ' words, hard limit about ' + HARD_MAX,
      verdict,
      perSection,
      tables,
      longSentences,
      abbreviationsToCheck,
      marketingWords: marketing,
      repeatedSentences: repeated,
    },
    null,
    2,
  ),
);
