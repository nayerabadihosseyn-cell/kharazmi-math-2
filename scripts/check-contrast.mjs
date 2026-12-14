#!/usr/bin/env node
/**
 * بررسی کنتراست WCAG با ابزار (نه با چشم):
 * همهٔ جفت‌های متنی باید ≥ ۴٫۵:۱ و جفت‌های گرافیکی مهم ≥ ۳:۱ باشند،
 * در هر دو پوستهٔ روشن و تیره. خواندن مقادیر از tokens.css است.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'src/tokens/tokens.css'), 'utf8');

function extractBlock(selector) {
  const index = css.indexOf(selector);
  if (index === -1) throw new Error(`بلوک ${selector} پیدا نشد`);
  const start = css.indexOf('{', index);
  let depth = 0;
  for (let i = start; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(start + 1, i);
    }
  }
  throw new Error(`بلوک ${selector} بسته نشد`);
}

function parseVars(block) {
  const map = new Map();
  const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let match;
  while ((match = re.exec(block)) !== null) {
    map.set(match[1], match[2].trim());
  }
  return map;
}

const rootVars = parseVars(extractBlock(':root'));
const darkVars = parseVars(extractBlock("[data-theme='dark']"));
const themes = {
  light: rootVars,
  dark: new Map([...rootVars, ...darkVars]),
};

const LOCKED_RGB = new Set([
  '238,242,255', // brand-50
  '224,231,255', // brand-100
  '199,210,254', // brand-200
  '79,70,229', // brand-600
  '67,56,202', // brand-700
  '20,184,166', // accent-500
  '13,148,136', // accent-600
  '22,163,74', // ok
  '217,119,6', // warn
  '225,29,72', // danger
  '2,132,199', // info
  '255,255,255', // neutral-0
  '248,250,252', // neutral-50
  '241,245,249', // neutral-100
  '226,232,240', // neutral-200
  '148,163,184', // neutral-400
  '71,85,105', // neutral-600
  '15,23,42', // neutral-900
]);

function resolve(value, vars, seen = 0) {
  if (seen > 20) throw new Error('حلقهٔ var() در توکن‌ها');
  const trimmed = value.trim();
  if (trimmed === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const varMatch = /^var\((--[\w-]+)\)$/.exec(trimmed);
  if (varMatch) {
    const next = vars.get(varMatch[1]);
    if (next === undefined) throw new Error(`توکن ${varMatch[1]} تعریف نشده`);
    return resolve(next, vars, seen + 1);
  }
  const hex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(trimmed);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }
  const rgba = /^rgba?\(([^)]+)\)$/.exec(trimmed);
  if (rgba) {
    const parts = rgba[1].split(',').map((p) => Number(p.trim()));
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
  }
  throw new Error(`مقدار رنگ ناشناخته: ${value}`);
}

function over(fg, bg) {
  const a = fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

function luminance({ r, g, b }) {
  const channel = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(fg, bg) {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/** جفت‌های متنی: حداقل ۴٫۵ */
const TEXT_PAIRS = [
  ['--text', '--bg'],
  ['--text', '--surface'],
  ['--text-muted', '--bg'],
  ['--text-muted', '--surface'],
  ['--on-brand', '--brand-fill'],
  ['--on-brand', '--danger'],
  ['--brand-ink', '--bg'],
  ['--brand-ink', '--surface'],
  ['--brand-ink', '--brand-soft'],
  ['--required-ink', '--surface'],
  ['--tooltip-ink', '--tooltip-bg'],
  ['--text', '--elevated'],
  ['--text-muted', '--elevated'],
];

/** جفت‌های گرافیکی مهم (آیکون وضعیت، حلقهٔ فوکوس، مرز دکمه): حداقل ۳ */
const GRAPHIC_PAIRS = [
  ['--ok', '--surface'],
  ['--warn', '--surface'],
  ['--danger', '--surface'],
  ['--info', '--surface'],
  ['--brand-ink', '--bg'],
  ['--danger', '--bg'],
  // مرز دکمهٔ اصلی: لبهٔ برند اگر شفاف نباشد، همان مرز واقعی است
  ['--brand-edge', '--bg'],
];

let failures = 0;

for (const [themeName, vars] of Object.entries(themes)) {
  const bg = resolve(vars.get('--bg'), vars);
  const surface = over(resolve(vars.get('--surface'), vars), bg);
  const elevatedBg = over(resolve(vars.get('--elevated'), vars), bg);
  const softBg = over(resolve(vars.get('--brand-soft'), vars), surface);
  const resolved = (name) => {
    const base = resolve(vars.get(name), vars);
    if (name === '--surface') return surface;
    if (name === '--brand-soft') return softBg;
    if (name === '--elevated') return elevatedBg;
    if (name === '--bg') return bg;
    return over(base, surface);
  };

  const check = (pairs, min, kind) => {
    for (const [fgName0, bgName] of pairs) {
      let fgName = fgName0;
      // اگر لبهٔ برند شفاف بود، مرز واقعی دکمه همان پرکننده است
      if (fgName === '--brand-edge') {
        const edge = resolve(vars.get('--brand-edge'), vars);
        if (edge.a === 0) fgName = '--brand-fill';
      }
      const fg = resolved(fgName);
      const bgTarget = resolved(bgName);
      const ratio = contrast(fg, bgTarget);
      const ok = ratio >= min;
      if (!ok) failures += 1;
      const status = ok ? 'PASS' : 'FAIL';
      console.log(
        `${status} [${themeName}] ${kind} ${fgName} روی ${bgName} = ${ratio.toFixed(2)}:1 (حداقل ${min})`,
      );
    }
  };

  check(TEXT_PAIRS, 4.5, 'متن');
  check(GRAPHIC_PAIRS, 3, 'گرافیک');
}

// قاعدهٔ رنگ: هر مقدار رنگی در توکن‌ها باید از پالت قفل‌شده یا alpha همان‌ها باشد
for (const [name, raw] of rootVars) {
  const match = /^rgba?\(([^)]+)\)$/.exec(raw.trim());
  if (!match) continue;
  const parts = match[1].split(',').map((p) => Number(p.trim()));
  const rgb = `${parts[0]},${parts[1]},${parts[2]}`;
  if (!LOCKED_RGB.has(rgb)) {
    failures += 1;
    console.log(`FAIL [tokens] رنگ غیرقفل‌شده در ${name}: ${raw}`);
  }
}
for (const [name, raw] of darkVars) {
  const match = /^rgba?\(([^)]+)\)$/.exec(raw.trim());
  if (!match) continue;
  const parts = match[1].split(',').map((p) => Number(p.trim()));
  const rgb = `${parts[0]},${parts[1]},${parts[2]}`;
  if (!LOCKED_RGB.has(rgb)) {
    failures += 1;
    console.log(`FAIL [tokens] رنگ غیرقفل‌شده در ${name}: ${raw}`);
  }
}

if (failures > 0) {
  console.error(`\n${failures} مورد ناموفق`);
  process.exit(1);
}
console.log('\nهمهٔ جفت‌های کنتراست و قاعدهٔ رنگ پاس شدند ✓');
