import { describe, expect, it } from 'vitest';
import { toLatinDigits, toPersianDigits } from './digits';

describe('toPersianDigits', () => {
  it('ارقام لاتین را فارسی می‌کند', () => {
    expect(toPersianDigits(123)).toBe('۱۲۳');
    expect(toPersianDigits('2026')).toBe('۲۰۲۶');
  });

  it('نقطه، منفی و متن غیرعددی دست نمی‌خورد', () => {
    expect(toPersianDigits('3.14')).toBe('۳.۱۴');
    expect(toPersianDigits('-7')).toBe('-۷');
    expect(toPersianDigits('کتاب 2 جلدی')).toBe('کتاب ۲ جلدی');
    expect(toPersianDigits('')).toBe('');
  });
});

describe('toLatinDigits', () => {
  it('ارقام فارسی و عربی را لاتین می‌کند', () => {
    expect(toLatinDigits('۱۲۳')).toBe('123');
    expect(toLatinDigits('٤٥٦')).toBe('456');
    expect(toLatinDigits('میانگین ۸۷.۵')).toBe('میانگین 87.5');
  });

  it('متن لاتین را تغییر نمی‌دهد', () => {
    expect(toLatinDigits('x = 10')).toBe('x = 10');
  });
});
