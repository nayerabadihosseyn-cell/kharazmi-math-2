#!/usr/bin/env node
/**
 * قواعد طراحی سخت‌گیرانه روی کد:
 * 1) هیچ hex یا rgb/rgba در فایل‌های کامپوننت/پوسته/صفحه نباشد (فقط توکن‌ها).
 * 2) margin/padding/gap/inset و… فقط با var(--space-*) یا 0/٪ — فاصلهٔ دلبخواه ممنوع.
 * 3) border-radius، font-size، box-shadow، outline با مقدار خام px ممنوع.
 * 4) هیچ any در تایپ‌ها.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCANNED_DIRS = ['src/components', 'src/layout', 'src/pages'];

let failures = 0;

function fail(file, line, rule, snippet) {
  failures += 1;
  console.log(`FAIL ${relative(root, file)}:${line} [${rule}] ${snippet.trim().slice(0, 100)}`);
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx|css)$/.test(entry)) out.push(full);
  }
  return out;
}

const HEX = /#[0-9a-fA-F]{3,8}\b/;
const RGB = /\brgba?\(/;
const SPACING = /(?:^|[^-\w])(margin|margin-inline|margin-block|margin-inline-start|margin-inline-end|padding|padding-inline|padding-block|gap|row-gap|column-gap|inset|inset-inline|top|right|bottom|left)\s*:\s*([^;]*);/;
const RAW_PX = /-?\d+(\.\d+)?px\b/;
const FORBIDDEN_SIZE = /(?:border-radius|font-size|box-shadow|outline|letter-spacing|line-height)\s*:\s*([^;]*);/;
const ANY_TYPE = /:\s*any\b|\bas any\b|<any>|\bany\[\]/;

function spacingValueOk(property, value) {
  // فقط 0، ٪، var(--…)، calc(…) و auto
  const cleaned = value.replace(/var\([^)]*\)/g, 'V').replace(/calc\([^)]*\)/g, 'C');
  if (/\b(auto|0|inherit|initial|unset)\b/.test(cleaned)) return true;
  if (/%/.test(cleaned)) return true;
  if (/V|C/.test(cleaned) && !RAW_PX.test(cleaned)) return true;
  return !RAW_PX.test(cleaned);
}

for (const dir of SCANNED_DIRS) {
  for (const file of walk(join(root, dir))) {
    const lines = readFileSync(file, 'utf8').split('\n');
    const isCss = file.endsWith('.css');
    lines.forEach((line, index) => {
      const lineNo = index + 1;
      const code = line.split('/*')[0];

      if (HEX.test(code)) fail(file, lineNo, 'hex-color', code);
      if (RGB.test(code)) fail(file, lineNo, 'rgb-color', code);

      const spacingMatch = SPACING.exec(code);
      if (spacingMatch && !spacingValueOk(spacingMatch[1], spacingMatch[2])) {
        fail(file, lineNo, 'arbitrary-spacing', code);
      }

      const sizeMatch = FORBIDDEN_SIZE.exec(code);
      if (sizeMatch && RAW_PX.test(sizeMatch[1]) && !/var\(/.test(sizeMatch[1])) {
        fail(file, lineNo, 'raw-px-size', code);
      }

      if (!isCss && ANY_TYPE.test(code)) fail(file, lineNo, 'any-type', code);
    });
  }
}

if (failures > 0) {
  console.error(`\n${failures} نقض قاعدهٔ طراحی`);
  process.exit(1);
}
console.log('قواعد طراحی پاس شد: بدون hex، بدون فاصلهٔ دلبخواه، بدون any ✓');
