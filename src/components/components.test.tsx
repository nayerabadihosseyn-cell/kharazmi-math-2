import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Badge } from './Badge';
import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { Input } from './Input';
import { Modal } from './Modal';
import { Progress } from './Progress';
import { Tabs } from './Tabs';
import { ToastProvider, useToast } from './Toast';

describe('Button', () => {
  it('حالت‌های بارگذاری و غیرفعال', () => {
    render(<Button loading>در حال بارگذاری</Button>);
    const button = screen.getByRole('button', { name: 'در حال بارگذاری' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('کلیک کار می‌کند', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>دکمه</Button>);
    await user.click(screen.getByRole('button', { name: 'دکمه' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('پیش‌فرض type=button است (فرم را ارسال نمی‌کند)', () => {
    render(<Button>دکمه</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });
});

describe('Input', () => {
  it('برچسب، راهنما و aria-describedby درست وصل می‌شوند', () => {
    render(<Input label="نام" hint="راهنمای من" placeholder="…" />);
    const input = screen.getByLabelText('نام');
    const hint = screen.getByText('راهنمای من');
    expect(input).toHaveAttribute('aria-describedby', hint.id);
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('حالت خطا: aria-invalid و پیام خطا با آیکون', () => {
    render(<Input label="نام" error="خطا دارد" />);
    const input = screen.getByLabelText('نام');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const errorElement = screen.getByText('خطا دارد').closest('p');
    expect(errorElement).not.toBeNull();
    expect(input).toHaveAttribute('aria-describedby', errorElement?.id);
    expect(errorElement?.querySelector('svg')).not.toBeNull();
  });
});

describe('Checkbox', () => {
  it('با تغییر، مقدار بولی می‌دهد و وضعیت را نگه می‌دارد', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [on, setOn] = useState(false);
      return <Checkbox label="گزینه" checked={on} onChange={setOn} />;
    }
    render(<Harness />);
    const box = screen.getByRole('checkbox', { name: 'گزینه' });
    expect(box).not.toBeChecked();
    await user.click(box);
    expect(box).toBeChecked();
    await user.click(box);
    expect(box).not.toBeChecked();
  });
});

describe('Badge', () => {
  it('پنج وضعیت با آیکون و متن (نه فقط رنگ)', () => {
    const { container } = render(
      <>
        <Badge tone="ok">موفق</Badge>
        <Badge tone="warn">هشدار</Badge>
        <Badge tone="danger">خطر</Badge>
        <Badge tone="info">اطلاع</Badge>
        <Badge tone="neutral">خنثی</Badge>
      </>,
    );
    // هر Badge دقیقاً یک آیکون svg دارد
    expect(container.querySelectorAll('svg')).toHaveLength(5);
    for (const text of ['موفق', 'هشدار', 'خطر', 'اطلاع', 'خنثی']) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    // برچسب صوتی وضعیت (sr-only) هم روی همه هست
    expect(container.querySelectorAll('.sr-only')).toHaveLength(5);
  });
});

describe('Progress', () => {
  it('مقادیر را با role=progressbar اعلام می‌کند', () => {
    render(<Progress value={45} label="پیشرفت" showValue />);
    const bar = screen.getByRole('progressbar', { name: 'پیشرفت' });
    expect(bar).toHaveAttribute('aria-valuenow', '45');
    // رقم و علامت درصد گره‌های جدا هستند
    expect(screen.getByText('۴۵')).toBeInTheDocument();
    expect(screen.getByText('٪')).toBeInTheDocument();
  });

  it('مقدار خارج از دامنه clamp می‌شود', () => {
    render(<Progress value={150} ariaLabel="زیاد" />);
    expect(screen.getByRole('progressbar', { name: 'زیاد' })).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
  });
});

describe('Tabs', () => {
  const items = [
    { id: 'a', label: 'یک', content: <p>پنل یک</p> },
    { id: 'b', label: 'دو', content: <p>پنل دو</p> },
    { id: 'c', label: 'سه', disabled: true, content: <p>پنل سه</p> },
  ];

  it('انتخاب و کلیدهای جهت‌دار با جهت RTL', async () => {
    const user = userEvent.setup();
    render(<Tabs ariaLabel="زبانه‌ها" items={items} />);
    const first = screen.getByRole('tab', { name: 'یک' });
    expect(first).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('پنل یک');

    first.focus();
    // در RTL پیکان چپ = زبانهٔ بعدی
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'دو' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('پنل دو');

    // زبانهٔ غیرفعال با Arrow قابل انتخاب نیست
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'سه' })).toHaveAttribute('aria-selected', 'false');
  });
});

describe('Modal', () => {
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          باز کردن
        </button>
        <Modal open={open} onClose={() => setOpen(false)} title="عنوان مودال">
          <p>محتوا</p>
        </Modal>
      </>
    );
  }

  it('فوکوس تله می‌شود، Tab می‌چرخد و Esc می‌بندد', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'باز کردن' });
    await user.click(opener);

    const dialog = screen.getByRole('dialog', { name: 'عنوان مودال' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    // تلهٔ فوکوس: چند Tab پشت سر هم داخل مودال می‌ماند
    for (let index = 0; index < 5; index += 1) {
      await user.tab();
      expect(document.body.contains(document.activeElement)).toBe(true);
      expect(dialog.contains(document.activeElement)).toBe(true);
    }

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // فوکوس به دکمهٔ بازکننده برمی‌گردد
    expect(document.activeElement).toBe(opener);
  });
});

describe('Toast', () => {
  function Harness() {
    const toast = useToast();
    return (
      <button type="button" onClick={() => toast.push({ tone: 'ok', title: 'ثبت شد' })}>
        ثبت
      </button>
    );
  }

  it('اعلان با aria-live ظاهر و با دکمه بسته می‌شود', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'ثبت' }));
    const status = screen.getByRole('status');
    expect(within(status).getByText('ثبت شد')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'بستن اعلان' }));
    expect(within(status).queryByText('ثبت شد')).not.toBeInTheDocument();
  });

  it('بیرون از provider خطا می‌دهد', () => {
    function Bad() {
      useToast();
      return null;
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Bad />)).toThrow('useToast');
    spy.mockRestore();
  });
});
