import { Link, useParams } from 'react-router-dom'
import { chapters, getTopic, getChapterOf, neighbours } from '../data/curriculum'
import { topicStats, useProgress } from '../lib/progress'
import { Badge, Breadcrumb, Card, MasteryBar } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { toFaDigits } from '../components/Num'
import { Blocks, Goals, LevelBadge, LevelGuide, MistakeList, TopicMeta, WorkedExampleCard } from '../components/Lesson'
import { SelfCheck } from '../components/SelfCheck'
import { VennDiagram } from '../components/VennDiagram'
import { NotFound } from './NotFound'
import type { Chapter } from '../data/types'
import './learn.css'

/* ═══════════════════════ فهرست آموزش ═══════════════════════ */

export function LearnIndex() {
  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'آموزش' }]} />

      <div className="page-head">
        <div>
          <h1>درس‌نامه</h1>
          <p>
            سه فصل اول نوشته شده‌اند: مجموعه‌ها، عددهای حقیقی و استدلال و اثبات در هندسه. هر مبحث شامل درس‌نامه،
            نمونه‌های حل‌شده، خطاهای رایج و سه پرسش خودآزمایی است.
          </p>
        </div>
      </div>

      <div className="grid grid-2">
        {chapters.map((c) => (
          <ChapterCard key={c.id} chapter={c} />
        ))}
      </div>

      <MasteryCard />
    </div>
  )
}

function MasteryCard() {
  const { attempts } = useProgress()
  const stats = topicStats(attempts)
  const has = attempts.length > 0
  return (
    <Card title="تسلط به تفکیک مبحث" subtitle={has ? 'بر اساس پاسخ‌های ثبت‌شدهٔ تو' : 'هنوز پاسخی ثبت نشده است'}>
      <div className="stack">
        {stats.map((s) =>
          s.mastery === null ? (
            <div key={s.topic} className="mastery">
              <div className="mastery__head">
                <span className="mastery__topic">{s.label}</span>
                <span className="mastery__value">— پاسخ نداده</span>
              </div>
              <div className="progress">
                <span className="progress__fill" style={{ width: '0%' }} />
              </div>
            </div>
          ) : (
            <MasteryBar key={s.topic} topic={s.label} value={s.mastery} />
          ),
        )}
      </div>
      <p className="text-xs text-muted" style={{ marginBlock: 'var(--sp-3) 0' }}>
        {has ? (
          <Link to="/progress">دیدن تحلیل کامل خطاها</Link>
        ) : (
          <>
            عدد ساختگی نشان نمی‌دهیم. تا اولین پاسخ، همه‌چیز «—» است. <Link to="/practice">شروع تمرین</Link>
          </>
        )}
      </p>
    </Card>
  )
}

function ChapterCard({ chapter }: { chapter: Chapter }) {
  const ready = chapter.topics.length > 0
  const label = chapter.status === 'ready' ? 'آماده' : chapter.status === 'in-progress' ? 'در حال ساخت' : 'در فاز بعد'
  const tone = chapter.status === 'ready' ? 'ok' : chapter.status === 'in-progress' ? 'warn' : 'danger'
  const icon = chapter.status === 'ready' ? '✓' : chapter.status === 'in-progress' ? '◐' : '⚑'
  return (
    <Card
      title={`فصل ${toFaDigits(chapter.number)} — ${chapter.title}`}
      subtitle={chapter.subtitle}
      actions={
        <Badge tone={tone} icon={icon}>
          {label}
        </Badge>
      }
    >
      <p className="text-sm text-muted chapter-note">{chapter.statusNote}</p>
      {ready ? (
        <ul className="topic-list">
          {chapter.topics.map((t) => (
            <li key={t.id}>
              <Link to={`/learn/${t.id}`} className="topic-link">
                <span className="topic-link__n">{toFaDigits(t.number)}</span>
                <span className="topic-link__text">
                  <strong>{t.title}</strong>
                  <span className="text-xs text-muted">{t.subtitle}</span>
                </span>
                <span className="topic-link__meta text-xs text-muted">{toFaDigits(t.minutes)} دقیقه</span>
                <span className="topic-link__arrow" aria-hidden="true">
                  ←
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="chapter-empty">
          <p className="text-sm text-muted">
            درس‌نامهٔ این فصل هنوز نوشته نشده است. برای اینکه چیزی نیمه‌کاره نشان داده نشود، صفحهٔ آن باز نمی‌شود.
          </p>
          <ButtonLink to="/help" variant="outline" size="sm">
            چرا خالی است؟
          </ButtonLink>
        </div>
      )}
    </Card>
  )
}

/* ═══════════════════════ یک مبحث ═══════════════════════ */

export function LearnTopic() {
  const { topicId } = useParams()
  const topic = topicId ? getTopic(topicId) : undefined
  if (!topic) return <NotFound />

  const chapter = getChapterOf(topic.id)
  const { prev, next } = neighbours(topic.id)

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'آموزش', to: '/learn' }, { label: topic.title }]} />

      <article className="topic">
        <header className="topic__head">
          <div className="topic__kicker">
            {chapter ? `فصل ${toFaDigits(chapter.number)} — ${chapter.title}` : 'درس‌نامه'}
          </div>
          <h1 className="topic__title">
            مبحث {toFaDigits(topic.number)}: {topic.title}
          </h1>
          <p className="topic__sub">{topic.subtitle}</p>
          <TopicMeta topic={topic} />
          <div className="topic__actions no-print">
            <Button variant="outline" size="sm" leading="🖨" onClick={() => window.print()}>
              چاپ این مبحث
            </Button>
            <span className="text-xs text-muted">
              نسخهٔ چاپی بدون ناوبری و دکمه‌ها درمی‌آید؛ برای کاغذ A4 تنظیم شده است.
            </span>
          </div>
        </header>

        <Goals goals={topic.goals} />

        <LevelGuide topic={topic} />

        {topic.sections.map((sec, i) => (
          <section
            key={i}
            className={`lesson-section lesson-section--${sec.level ?? 'basic'}`}
            aria-labelledby={`sec-${i}`}
          >
            <h2 id={`sec-${i}`} className="lesson-section__title">
              {sec.heading}
              <LevelBadge level={sec.level ?? 'basic'} />
            </h2>
            <Blocks blocks={sec.blocks} />
            {topic.id === 'sets-ops' && i === 3 && (
              <VennDiagram onlyA="۱، ۳" both="۳، ۵" onlyB="۷" caption="نمودار ون برای A = {1, 3, 5} و B = {3, 5, 7}" />
            )}
            {topic.id === 'inclusion-exclusion' && i === 0 && (
              <VennDiagram onlyA="۴" both="۱۱" onlyB="۶" caption="شمردن ناحیه‌های نمودار ون: ۴ + ۱۱ + ۶ = ۲۱" />
            )}
          </section>
        ))}

        <section className="lesson-section" aria-labelledby="examples-title">
          <h2 id="examples-title" className="lesson-section__title">
            نمونه‌های حل‌شده
          </h2>
          <div className="stack">
            {topic.examples.map((ex, i) => (
              <WorkedExampleCard key={i} example={ex} index={i} />
            ))}
          </div>
        </section>

        <section className="lesson-section" aria-labelledby="mistakes-title">
          <h2 id="mistakes-title" className="lesson-section__title">
            خطاهای رایج
          </h2>
          <p className="text-sm text-muted lesson-section__lead">
            این‌ها خطاهایی هستند که در کلاس بیشتر از همه تکرار می‌شوند. اگر خودت را در یکی از آن‌ها دیدی، همان‌جا بایست.
          </p>
          <MistakeList mistakes={topic.mistakes} />
        </section>

        <SelfCheck items={topic.checks} topicTitle={topic.title} />
      </article>

      <nav className="topic-nav" aria-label="جابه‌جایی بین مبحث‌ها">
        {prev ? (
          <Link to={`/learn/${prev.id}`} className="topic-nav__item">
            <span className="text-xs text-muted">مبحث قبلی</span>
            <strong>
              {toFaDigits(prev.number)}. {prev.title}
            </strong>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={`/learn/${next.id}`} className="topic-nav__item topic-nav__item--next">
            <span className="text-xs text-muted">مبحث بعدی</span>
            <strong>
              {toFaDigits(next.number)}. {next.title}
            </strong>
          </Link>
        ) : (
          <Link to="/learn" className="topic-nav__item topic-nav__item--next">
            <span className="text-xs text-muted">پایان درس‌نامه</span>
            <strong>بازگشت به فهرست آموزش</strong>
          </Link>
        )}
      </nav>
    </div>
  )
}
