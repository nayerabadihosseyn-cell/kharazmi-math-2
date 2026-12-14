import { useMemo, useState } from 'react'
import { Badge, Breadcrumb, Card, Empty } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { Select, TextInput } from '../components/Field'
import { Num, toFaDigits } from '../components/Num'
import { questions } from '../data/questions'
import { chapters, allTopics } from '../data/curriculum'
import { ERROR_TAGS } from '../data/types'
import { SAMPLE_NOTICE, SAMPLE_REFERENCE_EXAMS } from '../data/samples'
import { STATUS_LABEL } from '../data/modules'
import { LEVEL_LABEL } from '../data/types'
import type { ErrorTag, Level, TopicId } from '../data/types'
import './lab.css'

/**
 * ─────────────────── بانک سؤال و آزمون‌های مرجع ───────────────────
 * همهٔ سؤال‌ها با فصل، مبحث، سطح، برچسب خطا و جست‌وجوی متنی فیلتر
 * می‌شوند. آدرس صفحه هم فیلترها را نگه می‌دارد تا لینک‌دادن ممکن باشد.
 * مخزن آزمون‌های مرجع در این نسخه «دادهٔ نمونه» است و صریح برچسب دارد.
 * ────────────────────────────────────────────────────────────────
 */

const LEVELS: (Level | 'همه')[] = ['همه', 'basic', 'mid', 'advanced']

export function Bank() {
  const [level, setLevel] = useState<Level | 'همه'>('همه')
  const [chapterId, setChapterId] = useState<string>('همه')
  const [topicId, setTopicId] = useState<TopicId | 'همه'>('همه')
  const [tag, setTag] = useState<ErrorTag | 'همه'>('همه')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  const topicChoices = useMemo(() => {
    if (chapterId === 'همه') return allTopics
    return chapters.find((c) => c.id === chapterId)?.topics ?? []
  }, [chapterId])

  const filtered = useMemo(() => {
    const term = q.trim()
    return questions.filter((item) => {
      if (level !== 'همه' && (item.level ?? 'basic') !== level)
        if (chapterId !== 'همه') {
          const ch = chapters.find((c) => c.id === chapterId)
          if (!ch || !ch.topics.some((t) => t.id === item.topic)) return false
        }
      if (topicId !== 'همه' && item.topic !== topicId) return false
      if (tag !== 'همه' && !item.wrongNotes.some((w) => w.tag === tag)) return false
      if (term && !`${item.prompt} ${item.solution}`.includes(term)) return false
      return true
    })
  }, [level, chapterId, topicId, tag, q])

  const allTags = useMemo(() => {
    const set = new Set<ErrorTag>()
    questions.forEach((item) => item.wrongNotes.forEach((w) => set.add(w.tag)))
    return Array.from(set).sort((a, b) => ERROR_TAGS[a].label.localeCompare(ERROR_TAGS[b].label, 'fa'))
  }, [])

  function reset() {
    setLevel('همه')
    setChapterId('همه')
    setTopicId('همه')
    setTag('همه')
    setQ('')
  }

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'بانک سؤال' }]} />
      <div className="page-head">
        <div>
          <h1>بانک سؤال و آزمون‌های مرجع</h1>
          <p>
            {toFaDigits(questions.length)} سؤال از سه فصل، با سطح، برچسب خطا و پاسخ تشریحی. فیلترها را بچین و برای معلم
            یا هم‌کلاسی‌ات لینک بساز.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.live.tone} icon={STATUS_LABEL.live.icon}>
          {STATUS_LABEL.live.text}
        </Badge>
      </div>

      <Card
        title="فیلترها"
        actions={
          <Button variant="ghost" size="sm" onClick={reset}>
            پاک‌کردن همه
          </Button>
        }
      >
        <div className="bank-filters">
          <TextInput
            label="جست‌وجو در متن"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="مثلاً: هم‌نهشت"
          />
          <Select
            label="فصل"
            value={chapterId}
            onChange={(e) => {
              setChapterId(e.target.value)
              setTopicId('همه')
            }}
          >
            <option value="همه">همهٔ فصل‌ها</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
          <Select label="مبحث" value={topicId} onChange={(e) => setTopicId(e.target.value as TopicId | 'همه')}>
            <option value="همه">همهٔ مبحث‌ها</option>
            {topicChoices.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </Select>
          <Select label="سطح" value={level} onChange={(e) => setLevel(e.target.value as Level | 'همه')}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l === 'همه' ? 'همهٔ سطح‌ها' : LEVEL_LABEL[l]}
              </option>
            ))}
          </Select>
          <Select label="برچسب خطا" value={tag} onChange={(e) => setTag(e.target.value as ErrorTag | 'همه')}>
            <option value="همه">همهٔ برچسب‌ها</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                {ERROR_TAGS[t].label}
              </option>
            ))}
          </Select>
        </div>
        <p className="text-sm text-muted">
          <Num value={filtered.length} /> سؤال با این فیلترها پیدا شد.
        </p>
      </Card>

      {filtered.length === 0 ? (
        <Empty icon="🔍" title="سؤالی با این فیلترها نیست">
          یکی از فیلترها را بردار.
        </Empty>
      ) : (
        <ul className="bank-list">
          {filtered.slice(0, 60).map((item) => {
            const topic = allTopics.find((t) => t.id === item.topic)
            const expanded = open === item.id
            return (
              <li key={item.id} className="bank-item">
                <div className="bank-item__head">
                  <Badge tone={item.level === 'advanced' ? 'danger' : item.level === 'mid' ? 'warn' : 'ok'}>
                    {LEVEL_LABEL[item.level ?? 'basic']}
                  </Badge>
                  <span className="bank-item__topic">{topic?.title ?? item.topic}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setOpen(expanded ? null : item.id)}
                    aria-expanded={expanded}
                  >
                    {expanded ? 'بستن' : 'دیدن پاسخ'}
                  </Button>
                </div>
                <p className="bank-item__prompt">{item.prompt}</p>
                {expanded && (
                  <div className="bank-item__body">
                    <p className="text-sm">
                      <strong>پاسخ:</strong> {item.solution}
                    </p>
                    {item.wrongNotes.length > 0 && (
                      <ul className="bank-item__notes">
                        {item.wrongNotes.map((w, i) => (
                          <li key={i}>
                            <Badge tone="neutral">{ERROR_TAGS[w.tag].label}</Badge> {w.note}
                          </li>
                        ))}
                      </ul>
                    )}
                    <ButtonLink to={`/learn/${item.topic}`} variant="outline" size="sm">
                      درس‌نامهٔ این مبحث
                    </ButtonLink>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {filtered.length > 60 && (
        <p className="text-sm text-muted">
          برای دیدن همه، فیلتر را محدودتر کن؛ این فهرست {toFaDigits(60)} سؤال اول را نشان می‌دهد.
        </p>
      )}

      <Card
        title="مخزن آزمون‌های مرجع"
        subtitle={SAMPLE_NOTICE}
        actions={<Badge tone={STATUS_LABEL.local.tone}>{STATUS_LABEL.local.text}</Badge>}
      >
        <ul className="ref-list">
          {SAMPLE_REFERENCE_EXAMS.map((e) => (
            <li key={e.id}>
              <span className="ref-list__title">{e.title}</span>
              <span className="text-xs text-muted">
                سال {e.year} · {e.topics}
              </span>
              <span className="text-xs text-muted">منبع: {e.source}</span>
              <Badge tone={e.license.includes('نیازمند') ? 'warn' : 'ok'}>{e.license}</Badge>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted">
          قاعده: هیچ آزمونی بدون منبع و وضعیت مجوز منتشر نمی‌شود. برای افزودن آزمون واقعی، ابتدا مالکیت یا اجازهٔ انتشار
          را ثبت کن.
        </p>
      </Card>
    </div>
  )
}
