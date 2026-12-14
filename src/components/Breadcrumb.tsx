import { IconChevronStart } from './icons';
import styles from './Breadcrumb.module.css';

export interface Crumb {
  label: string;
  /** بدون href یعنی صفحهٔ جاری */
  href?: string;
}

export interface BreadcrumbProps {
  items: Crumb[];
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  const classes = [styles.root, className ?? ''].filter(Boolean).join(' ');

  return (
    <nav aria-label="مسیرنما" className={classes}>
      <ol className={styles.list}>
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className={styles.item}>
            {index > 0 && (
              <IconChevronStart size="sm" className={styles.separator} />
            )}
            {item.href ? (
              <a className={styles.link} href={`#${item.href}`}>
                {item.label}
              </a>
            ) : (
              <span className={styles.current} aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
