import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import styles from './Tabs.module.css';

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  /** نام دسترس‌پذیر نوار زبانه‌ها */
  ariaLabel: string;
  defaultId?: string;
  className?: string;
}

/**
 * زبانه‌ها با کلیدهای جهت‌دار (با جهت RTL هماهنگ)، Home/End و roving tabindex.
 */
export function Tabs({ items, ariaLabel, defaultId, className }: TabsProps) {
  const baseId = useId();
  const firstEnabled = items.find((item) => !item.disabled)?.id ?? items[0]?.id ?? '';
  const [selectedId, setSelectedId] = useState(defaultId ?? firstEnabled);
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());

  const enabled = items.filter((item) => !item.disabled);

  const focusTab = (id: string): void => {
    setSelectedId(id);
    tabRefs.current.get(id)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentId: string): void => {
    if (enabled.length === 0) return;
    const index = enabled.findIndex((item) => item.id === currentId);
    const isRtl = document.documentElement.dir === 'rtl';
    let nextIndex: number | null = null;

    switch (event.key) {
      case 'ArrowLeft':
        nextIndex = isRtl ? index + 1 : index - 1;
        break;
      case 'ArrowRight':
        nextIndex = isRtl ? index - 1 : index + 1;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = enabled.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const wrapped = (nextIndex + enabled.length) % enabled.length;
    focusTab(enabled[wrapped].id);
  };

  const listClass = [styles.tablist, className ?? ''].filter(Boolean).join(' ');

  return (
    <div className={styles.root}>
      <div className={listClass} role="tablist" aria-label={ariaLabel}>
        {items.map((item) => {
          const selected = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              className={styles.tab}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              aria-disabled={item.disabled || undefined}
              tabIndex={selected ? 0 : -1}
              ref={(node) => {
                if (node) tabRefs.current.set(item.id, node);
                else tabRefs.current.delete(item.id);
              }}
              onClick={() => {
                if (!item.disabled) setSelectedId(item.id);
              }}
              onKeyDown={(event) => {
                if (!item.disabled) onKeyDown(event, item.id);
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) =>
        item.id === selectedId ? (
          <div
            key={item.id}
            role="tabpanel"
            id={`${baseId}-panel-${item.id}`}
            aria-labelledby={`${baseId}-tab-${item.id}`}
            className={styles.panel}
            tabIndex={0}
          >
            {item.content}
          </div>
        ) : null,
      )}
    </div>
  );
}
