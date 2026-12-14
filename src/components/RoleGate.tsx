import type { ReactNode } from 'react'
import { useApp } from '../state'
import type { Role } from '../state'
import { Link } from 'react-router-dom'
import { PageHead } from './ui'

/**
 * محافظ نقش در سمت کلاینت.
 * ⚠️ این فقط لایهٔ نمایش است. کنترل واقعی دسترسی باید در سیاست‌های RLS پایگاه داده اعمال شود.
 */
export function RoleGate({
  allow,
  children,
  message,
  title,
}: {
  allow: Role[]
  children: ReactNode
  message?: string
  /** عنوان صفحه — در حالت «دسترسی ندارید» هم نمایش داده می‌شود تا کاربر بداند کجاست */
  title?: string
}) {
  const { state } = useApp()
  const role = state.profile.role
  if (role === 'مدیر اصلی') return <>{children}</>
  if (allow.includes(role)) return <>{children}</>
  return (
    <div className="stack" style={{ gap: 16 }}>
      {title && <PageHead title={title} desc="این بخش برای نقش فعلی شما قابل مشاهده نیست." />}
      <div className="banner banner-warn">
      <span aria-hidden="true">🔒</span>
      <div>
        <strong>دسترسی این نقش مجاز نیست</strong>
        <div style={{ color: 'var(--text-muted)' }}>
          {message ?? `این بخش فقط برای نقش‌های ${allow.join('، ')} قابل مشاهده است.`} نقش فعلی تو در حالت نمایشی «{role}» است.
          می‌توانی از منوی بالا نقش را عوض کنی یا به <Link to="/">صفحهٔ اصلی</Link> برگردی.
        </div>
      </div>
    </div>
    </div>
  )
}
