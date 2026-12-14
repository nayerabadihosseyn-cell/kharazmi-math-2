import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';

function goTo(hash: string): void {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

beforeEach(() => {
  window.location.hash = '#/';
  document.documentElement.dataset.theme = 'light';
});

describe('پوستهٔ برنامه', () => {
  it('پیوند پرش به محتوا اولین عنصر تعاملی است', () => {
    render(<App />);
    const skip = screen.getByRole('link', { name: 'پرش به محتوای اصلی' });
    expect(skip).toHaveAttribute('href', '#main-content');
    const firstFocusable = document.querySelector('a, button, input, select, textarea');
    expect(firstFocusable).toBe(skip);
  });

  it('هدر، برند و فوتر با سه پیوند و خط حریم خصوصی دارد', () => {
    render(<App />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ریاضی‌یار نهم/ })).toHaveAttribute('href', '#/');

    const footer = screen.getByRole('contentinfo');
    const links = within(footer).getAllByRole('link');
    expect(links).toHaveLength(3);
    expect(within(footer).getByRole('link', { name: /گیت‌هاب/ })).toHaveAttribute(
      'href',
      'https://github.com/nayerabadihosseyn-cell/kharazmi-math-2',
    );
    expect(within(footer).getByRole('link', { name: /دربارهٔ پروژه/ })).toHaveAttribute(
      'href',
      '#/about',
    );
    expect(within(footer).getByRole('link', { name: /حریم خصوصی/ })).toHaveAttribute(
      'href',
      '#/privacy',
    );
    expect(within(footer).getByText(/فقط روی همین دستگاه/)).toBeInTheDocument();
  });

  it('ناوبری اصلی دقیقاً هفت مقصد دارد', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'ناوبری اصلی' });
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(7);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '#/',
      '#/learn',
      '#/practice',
      '#/quiz',
      '#/progress',
      '#/notebook',
      '#/calculator',
    ]);
  });

  it('تغییر پوسته بین روشن و تیره کار می‌کند', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('button', { name: 'تغییر پوسته به تیره' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'تغییر پوسته به تیره' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'تغییر پوسته به روشن' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'تغییر پوسته به روشن' }));
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('کشوی موبایل باز می‌شود، با Esc و کلیک بیرون بسته می‌شود', async () => {
    const user = userEvent.setup();
    render(<App />);
    // نمایش/پنهانی دکمهٔ منو با CSS رسانه‌ای است؛ با برچسبش می‌یابیمش
    const toggle = screen.getByLabelText('باز کردن منو');
    await user.click(toggle);
    expect(screen.getByRole('dialog', { name: 'منوی اصلی' })).toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    // کلیک بیرون (روی هدر، به‌جز دکمهٔ منو)
    fireEvent.pointerDown(screen.getByRole('banner'));
    expect(screen.queryByRole('dialog', { name: 'منوی اصلی' })).not.toBeInTheDocument();

    // باز کردن دوباره و بستن با Esc
    await user.click(screen.getByLabelText('باز کردن منو'));
    expect(screen.getByRole('dialog', { name: 'منوی اصلی' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'منوی اصلی' })).not.toBeInTheDocument();
  });

  it('کلیک روی پیوند منو، کشو را می‌بندد و به مقصد می‌رود', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByLabelText('باز کردن منو'));
    const drawer = screen.getByRole('dialog', { name: 'منوی اصلی' });
    await user.click(within(drawer).getByRole('link', { name: /آموزش/ }));
    expect(screen.queryByRole('dialog', { name: 'منوی اصلی' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'آموزش' })).toBeInTheDocument();
  });
});

describe('مسیرها', () => {
  const routes: Array<{ hash: string; label: string; phase: RegExp }> = [
    { hash: '#/', label: 'خانه', phase: /فاز ۱/ },
    { hash: '#/learn', label: 'آموزش', phase: /فاز ۱/ },
    { hash: '#/practice', label: 'تمرین', phase: /فاز ۱/ },
    { hash: '#/quiz', label: 'آزمون', phase: /فاز ۱/ },
    { hash: '#/progress', label: 'پیشرفت', phase: /فاز ۱/ },
    { hash: '#/notebook', label: 'دفترچه', phase: /فازهای بعد/ },
    { hash: '#/calculator', label: 'محاسبه‌گر', phase: /فازهای بعد/ },
  ];

  it.each(routes)('$hash به صفحهٔ واقعی «$label» می‌رسد', ({ hash, label, phase }) => {
    goTo(hash);
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: label })).toBeInTheDocument();
    expect(screen.getByText(phase)).toBeInTheDocument();
    // فقط یک h1 در صفحه
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('مسیر ناشناخته به خانه برمی‌گردد (پیوند شکسته نداریم)', () => {
    goTo('#/this-does-not-exist');
    render(<App />);
    expect(window.location.hash).toBe('#/');
    expect(screen.getByRole('heading', { level: 1, name: 'خانه' })).toBeInTheDocument();
  });

  it('صفحهٔ /design باز می‌شود و بخش‌های کامپوننت‌ها را دارد', () => {
    goTo('#/design');
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'گالری طراحی' })).toBeInTheDocument();
    for (const section of [
      'دکمه‌ها',
      'فیلدها',
      'چک‌باکس و رادیو',
      'کارت',
      'نشان وضعیت (Badge)',
      'پیشرفت',
      'زبانه‌ها (Tabs)',
      'مودال',
      'اعلان‌ها (Toast)',
      'حالت‌های لیست',
      'اسکلت بارگذاری (Skeleton)',
      'حالت خالی (Empty)',
      'مسیرنما (Breadcrumb)',
      'راهنمای شناور (Tooltip)',
      'اعداد: فارسی و لاتین',
      'اسکلت‌های داده',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name: section })).toBeInTheDocument();
    }
  });

  it('صفحه‌های درباره و حریم خصوصی از فوتر باز می‌شوند', () => {
    goTo('#/about');
    const { unmount } = render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'دربارهٔ پروژه' })).toBeInTheDocument();
    unmount();

    goTo('#/privacy');
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'حریم خصوصی' })).toBeInTheDocument();
  });
});
