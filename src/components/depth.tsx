import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

/**
 * ورودی سه‌بعدی صحنه: با دیده‌شدن از عمق به سطح می‌آید.
 * اگر «ترجیح کاهش حرکت» فعال باشد یا IntersectionObserver در کار نباشد،
 * محتوا همیشه دیده می‌شود (کلاس `has-depth` اصلاً نمی‌نشیند).
 */
export function Reveal3D({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            io.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -6% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={ref} className={`reveal${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  )
}
