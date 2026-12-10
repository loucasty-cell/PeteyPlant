/**
 * contrast.mjs — WCAG 2.1 contrast gate for Petey Plant text pairs.
 *
 * Computes contrast ratios from the actual token/fill values in
 * src/index.css and tailwind.config.js and fails (exit 1) when any
 * normal-text pair is below 4.5:1. Run: npm run verify:contrast
 *
 * Pairs cover: body text on paper/surface (light + dark themes),
 * signal button labels, and diagnostic status tags. Non-text fills
 * (progress bars, dots, vine lines) are exempt and not listed here.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
const gardenCss = fs.readFileSync(path.join(ROOT, 'src/components/garden/garden.css'), 'utf8');
const controls = fs.readFileSync(path.join(ROOT, 'src/styles/controls.css'), 'utf8');
const tokens = fs.readFileSync(path.join(ROOT, 'src/styles/tokens.css'), 'utf8');

function lum(hex) {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function ratio(a, b) {
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// Extract the button fills the CSS actually uses (single source of truth).
function btnFill(cls) {
  const m = css.match(new RegExp(`\\.${cls} \\{[^}]*background-color:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`button fill not found for .${cls}`);
  return m[1].toLowerCase();
}

function gardenToken(name) {
  const color = gardenCss.match(new RegExp('--garden-' + name + ':\\s*(#[0-9a-fA-F]{6})'))?.[1];
  if (!color) throw new Error('Garden color missing: ' + name);
  return color;
}

function peteyToken(name) {
  const color = tokens.match(new RegExp('--petey-' + name + ':\\s*(#[0-9a-fA-F]{6})'))?.[1];
  if (!color) throw new Error('Petey color missing: ' + name);
  return color;
}

function controlToken(name) {
  const color = controls.match(new RegExp('--control-' + name + ':\\s*(#[0-9a-fA-F]{6})'))?.[1];
  if (!color) throw new Error('Control color missing: ' + name);
  return color;
}

const PAIRS = [
  ['tactile secondary text', controlToken('ink'), controlToken('paper')],
  ['tactile primary text', controlToken('ink'), controlToken('primary')],
  ['tactile focus on paper', controlToken('focus'), controlToken('paper')],
  ['tactile secondary outline on paper', controlToken('outline'), controlToken('paper')],
  ['care heading on leaf cloud', peteyToken('forest'), '#b8d5f0'],
  ['care heading on water cloud', '#16495a', '#b8d5f0'],
  ['care heading on amber paper', peteyToken('warning-text'), peteyToken('warning-bg')],
  ['care heading on terracotta paper', peteyToken('critical-text'), peteyToken('critical-bg')],
  ['already watered button at brightest blue stop', '#fffdf5', '#285480'],
  ['already watered button at hover highlight', '#fffdf5', '#325f8d'],
  ['secondary text on cloud paper rim', '#515d55', '#e7edf4'],
  ['companion ink on deepest cloud rim', '#20365a', '#b8d5f0'],
  ['symptom check button on lavender', '#493550', '#f0e8f5'],
  ['bottom navigation on ivory', peteyToken('ink-secondary'), controlToken('paper')],
  ['selected navigation symbol on pistachio', peteyToken('forest'), controlToken('primary')],
  ['care badge on honey', '#492f14', '#efcb85'],
  // [name, foreground, background]
  ['ink on paper (light)', '#181b1f', '#f8f5ea'],
  ['inksoft on paper (light)', '#4a4d53', '#f8f5ea'],
  ['ink on surface (light)', '#181b1f', '#fffef9'],
  ['ink on paper (dark)', '#f2efe3', '#1b211d'],
  ['inksoft on paper (dark)', '#b9bdb2', '#1b211d'],
  ['ink on leaftint', '#181b1f', '#c0eacd'],
  ['leafdeep on leaftint (tag)', '#007338', '#c0eacd'],
  ['ink on ambertint', '#181b1f', '#fde0b9'],
  ['ink on dangersoft', '#181b1f', '#ffdedb'],
  ['white on danger (tag/btn)', '#ffffff', '#be222a'],
  ['ink on amber (btn)', '#181b1f', '#da950b'],
  ['paper on ink (btn)', '#f8f5ea', '#181b1f'],
  ['white on leaf button', '#ffffff', btnFill('ledger-btn-leaf')],
  ['white on water button', '#ffffff', btnFill('ledger-btn-water')],
  ['garden ink on cream', gardenToken('ink'), gardenToken('cream')],
  ['garden muted on cream', gardenToken('muted'), gardenToken('cream')],
  ['garden muted on paper', gardenToken('muted'), gardenToken('paper')],
  ['garden primary button', gardenToken('paper'), gardenToken('green')],
  ['garden status on sage', gardenToken('ink'), gardenToken('sage')],
  ['garden hero text', gardenToken('paper'), '#264535'],
  ['garden hero button', '#213425', gardenToken('gold')],
  ['plant tool links and secondary buttons', gardenToken('green'), gardenToken('paper')],
  ['plant tool secondary button hover', gardenToken('green'), gardenToken('sage')],
  ['plant tool error notice', '#8e2c24', '#f9e7db'],
  ['lens camera placeholder', gardenToken('paper'), '#153327'],
  ['greenhouse primary, light gradient stop', peteyToken('white'), peteyToken('forest-lit')],
  ['greenhouse primary, dark gradient stop', peteyToken('white'), peteyToken('surface-dark')],
  ['garden decision text on sage', peteyToken('ink-secondary'), peteyToken('botanical-soft')],
];

let failed = 0;
for (const [name, fg, bg] of PAIRS) {
  const r = ratio(fg, bg);
  const pass = r >= 4.5;
  if (!pass) failed += 1;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}: ${r.toFixed(2)}:1 (fg ${fg} on bg ${bg})`);
}
if (failed > 0) {
  console.log(`CONTRAST FAIL: ${failed} pair(s) below 4.5:1`);
  process.exit(1);
}
console.log('CONTRAST PASS');
