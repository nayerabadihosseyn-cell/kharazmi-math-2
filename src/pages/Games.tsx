import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Breadcrumb, Card, Empty, StatCard } from '../components/Surfaces'
import { Button, ButtonLink } from '../components/Button'
import { Num, toFaDigits } from '../components/Num'
import { questions } from '../data/questions'
import { allTopics } from '../data/curriculum'
import { useStored, STORAGE } from '../lib/storage'
import { STATUS_LABEL, ROLE_LABEL, MODULES } from '../data/modules'
import type { Question } from '../data/types'
import './lab.css'

/**
 * ─────────────────── بازی، لیگ و باشگاه ───────────────────
 * سه چیز، همه با سؤال‌های واقعی همین بانک:
 *   ۱) «کدام بزرگ‌تر است؟» — مقایسهٔ دو عبارت در ۲۰ ثانیه
 *   ۲) «نقطهٔ گم‌شده» — از شکل و صورت سؤال، مبحث درست را پیدا کن
 *   ۳) لیگ و باشگاه — امتیاز بر پایهٔ همان تمرین‌ها، با قاعدهٔ اعلام‌شده
 *
 * هیچ سؤال تازه‌ای ساخته نمی‌شود؛ بازی روی محتوای بازبینی‌شده سوار است.
 * ─────────────────────────────────────────────────────────
 */

type GameId = 'compare' | 'spot' | 'league'

function pickRandom<T>(list: T[], n: number): T[] {
  const copy = [...list]
  const out: T[] = []
  while (copy.length && out.length < n) {
    out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0])
  }
  return out
}

/** عبارت کوتاه برای بازی مقایسه: از صورت‌سؤال سؤال‌های کوتاه. */
function shortPrompts(pool: Question[]): Question[] {
  return pool.filter((q) => q.prompt.length <= 60 && q.choices.length >= 2).slice(0, 40)
}

export function Games() {
  const [game, setGame] = useState<GameId>('compare')
  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'بازی و لیگ' }]} />
      <div className="page-head">
        <div>
          <h1>بازی، لیگ و باشگاه</h1>
          <p>
            بازی‌ها روی سؤال‌های واقعی همین بانک ساخته شده‌اند، پس هر دور تمرین واقعی است. امتیاز لیگ با قاعدهٔ روشن
            محاسبه می‌شود و رتبهٔ بین دانش‌آموزان فقط با اتصال پشتیبان ممکن است.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.live.tone} icon={STATUS_LABEL.live.icon}>
          بخش بازی فعال
        </Badge>
      </div>

      <div className="lab-modes" role="group" aria-label="انتخاب بازی">
        <button
          type="button"
          className={`chip${game === 'compare' ? ' chip--active' : ''}`}
          aria-pressed={game === 'compare'}
          onClick={() => setGame('compare')}
        >
          مقایسهٔ سریع
        </button>
        <button
          type="button"
          className={`chip${game === 'spot' ? ' chip--active' : ''}`}
          aria-pressed={game === 'spot'}
          onClick={() => setGame('spot')}
        >
          مبحث گم‌شده
        </button>
        <button
          type="button"
          className={`chip${game === 'league' ? ' chip--active' : ''}`}
          aria-pressed={game === 'league'}
          onClick={() => setGame('league')}
        >
          لیگ و باشگاه
        </button>
      </div>

      {game === 'compare' && <CompareGame />}
      {game === 'spot' && <SpotGame />}
      {game === 'league' && <LeaguePanel />}
    </div>
  )
}

/* ═══════════════ ۱) مقایسهٔ سریع ═══════════════ */

type Round = { question: Question; options: string[]; correct: string }

function buildRound(): Round | null {
  const pool = shortPrompts(questions)
  if (!pool.length) return null
  const q = pool[Math.floor(Math.random() * pool.length)]
  return {
    question: q,
    options: q.choices,
    correct: q.choices[q.correct] ?? q.choices[0],
  }
}

function CompareGame() {
  const [score, setScore] = useStored(STORAGE.games, 0)
  const [round, setRound] = useState<Round | null>(() => buildRound())
  const [picked, setPicked] = useState<string | null>(null)
  const [seconds, setSeconds] = useState(20)
  const [best, setBest] = useState(false)

  useEffect(() => {
    if (picked) return
    if (seconds <= 0) {
      setPicked('__timeout__')
      return
    }
    const t = window.setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => window.clearTimeout(t)
  }, [seconds, picked])

  const next = useCallback(() => {
    setRound(buildRound())
    setPicked(null)
    setSeconds(20)
  }, [])

  function choose(text: string) {
    if (picked || !round) return
    setPicked(text)
    if (text === round.correct) {
      setScore((s: number) => s + (seconds > 10 ? 3 : 2))
      setBest(seconds > 10)
    }
  }

  if (!round) {
    return (
      <Card title="مقایسهٔ سریع">
        <Empty icon="🎲" title="سؤال کوتاهی برای این بازی پیدا نشد">
          بانک سؤال خالی است یا سؤال‌ها همه بلندند. از تمرین استفاده کن.
        </Empty>
      </Card>
    )
  }

  const isRight = picked === round.correct

  return (
    <div className="lab-grid">
      <Card title="مقایسهٔ سریع" subtitle="گزینهٔ درست را در ۲۰ ثانیه پیدا کن">
        <p className="text-sm text-muted">{allTopics.find((t) => t.id === round.question.topic)?.title}</p>
        <p className="lab-result">{round.question.prompt}</p>
        <ul className="quiz-options">
          {round.options.map((o) => (
            <li key={o}>
              <button
                type="button"
                className={`chip quiz-option${picked === o ? (o === round.correct ? ' quiz-option--ok' : ' quiz-option--bad') : ''}`}
                disabled={!!picked}
                onClick={() => choose(o)}
              >
                {o}
              </button>
            </li>
          ))}
        </ul>
        {picked && (
          <p className={isRight ? 'text-sm' : 'text-sm text-warn'} role="status">
            {picked === '__timeout__'
              ? 'زمان تمام شد. '
              : isRight
                ? `درست بود${best ? ' — امتیاز کامل!' : '.'}`
                : 'اشتباه بود. '}
            پاسخ درست: <strong>{round.correct}</strong>
          </p>
        )}
        {picked && (
          <Button variant="primary" size="sm" onClick={next}>
            دور بعد
          </Button>
        )}
      </Card>

      <Card title="امتیاز">
        <div className="grid grid-2">
          <StatCard icon="⭐" value={<Num value={score} />} label="امتیاز کل (محلی)" tone="ok" />
          <StatCard
            icon="⏱"
            value={<Num value={seconds} />}
            label="ثانیهٔ باقی‌مانده"
            tone={seconds <= 5 ? 'warn' : 'brand'}
          />
        </div>
        <p className="text-xs text-muted">
          امتیاز فقط روی همین دستگاه ذخیره می‌شود و به رتبه‌بندی دیگران وصل نیست. برای اتصال به لیگ واقعی، به پشتیبان
          نیاز است.
        </p>
      </Card>
    </div>
  )
}

/* ═══════════════ ۲) مبحث گم‌شده ═══════════════ */

function SpotGame() {
  const TOPIC_COUNT = 4
  const [q, setQ] = useState<Question | null>(() => pickRandom(questions, 1)[0] ?? null)
  const choices = useMemo(() => {
    if (!q) return []
    const correct = allTopics.find((t) => t.id === q.topic)?.title
    if (!correct) return []
    const others = allTopics.filter((t) => t.id !== q.topic).map((t) => t.title)
    return pickRandom([correct, ...pickRandom(others, TOPIC_COUNT - 1)], TOPIC_COUNT)
  }, [q])

  const [picked, setPicked] = useState<string | null>(null)
  const correctTitle = allTopics.find((t) => t.id === q?.topic)?.title ?? ''

  function next() {
    setQ(
      pickRandom(
        questions.filter((x) => x.id !== q?.id),
        1,
      )[0] ?? q,
    )
    setPicked(null)
  }

  if (!q) return <Empty icon="🎯" title="سؤالی نیست" />

  return (
    <div className="lab-grid">
      <Card title="مبحث گم‌شده" subtitle="این سؤال به کدام مبحث تعلق دارد؟">
        <p className="lab-result">{q.prompt}</p>
        <ul className="quiz-options">
          {choices.map((c) => (
            <li key={c}>
              <button
                type="button"
                className={`chip quiz-option${picked === c ? (c === correctTitle ? ' quiz-option--ok' : ' quiz-option--bad') : ''}`}
                disabled={!!picked}
                onClick={() => setPicked(c)}
              >
                {c}
              </button>
            </li>
          ))}
        </ul>
        {picked && (
          <p className="text-sm" role="status">
            {picked === correctTitle ? 'درست است. ' : `نه؛ پاسخ درست ${correctTitle} بود. `}
            <Button variant="ghost" size="sm" onClick={next}>
              سؤال بعد
            </Button>
          </p>
        )}
      </Card>

      <Card title="چرا این بازی؟" subtitle="تشخیص مبحث، اولین قدم برای انتخاب درس درست است">
        <p className="text-sm">
          اگر بتوانی سؤال را به مبحثش وصل کنی، وقتی گیر کردی می‌دانی کدام درس‌نامه را باز کنی. این مهارت، همان مهارتی
          است که در پنل پیشرفت به «انتخاب قدم بعدی» تبدیل می‌شود.
        </p>
        <ButtonLink to="/bank" variant="outline" size="sm">
          رفتن به بانک سؤال
        </ButtonLink>
      </Card>
    </div>
  )
}

/* ═══════════════ ۳) لیگ و باشگاه ═══════════════ */

function LeaguePanel() {
  const [leagueScore] = useStored(STORAGE.games, 0)
  const [best, setBest] = useStored(`${STORAGE.games}:best`, 0)

  useEffect(() => {
    if (leagueScore > best) setBest(leagueScore)
  }, [leagueScore, best, setBest])

  const elite = MODULES.find((m) => m.idea === 36)
  const league = MODULES.find((m) => m.idea === 17)

  const tiers = [
    { name: 'نوآموز', min: 0 },
    { name: 'کوشا', min: 20 },
    { name: 'دقیق', min: 60 },
    { name: 'استاد', min: 120 },
  ]
  const currentTier = [...tiers].reverse().find((t) => best >= t.min) ?? tiers[0]
  const nextTier = tiers.find((t) => t.min > best)

  return (
    <div className="lab-grid">
      <Card title="جایگاه تو در لیگ" subtitle="امتیاز از تمرین واقعی می‌آید، نه از سرعت">
        <div className="grid grid-2">
          <StatCard icon="🏅" value={currentTier.name} label="ردهٔ فعلی" tone="ok" />
          <StatCard icon="⭐" value={<Num value={leagueScore} />} label="امتیاز این دور" tone="brand" />
        </div>
        <ul className="tier-list">
          {tiers.map((t) => (
            <li key={t.name} className={best >= t.min ? 'tier tier--reached' : 'tier'}>
              <span>{t.name}</span>
              <span className="text-xs text-muted math">از {toFaDigits(t.min)} امتیاز</span>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          {nextTier
            ? `${toFaDigits(nextTier.min - best)} امتیاز تا ردهٔ «${nextTier.name}».`
            : 'بالاترین ردهٔ محلی را داری؛ رتبهٔ کشوری نیازمند اتصال سرور است.'}
        </p>
      </Card>

      <Card title="باشگاه نخبگان و لیگ" subtitle="وضعیت واقعی، بدون ادعای اضافه">
        <div className="stack">
          <div className="row row--between">
            <span>{league?.title}</span>
            <Badge tone={STATUS_LABEL.local.tone}>{STATUS_LABEL.local.text}</Badge>
          </div>
          <p className="text-xs text-muted">{league?.note}</p>
          <div className="row row--between">
            <span>{elite?.title}</span>
            <Badge tone={STATUS_LABEL.local.tone}>{STATUS_LABEL.local.text}</Badge>
          </div>
          <p className="text-xs text-muted">{elite?.note}</p>
        </div>
        <p className="text-xs text-muted">
          لیگ محلی فقط برای انگیزه است. رتبهٔ مدرسه، منطقه و کشور (ماژول ۱۲) با برچسب «{ROLE_LABEL.student}» و «
          {ROLE_LABEL.school}» در صفحهٔ جامعه نمایش داده می‌شود و صریحاً «دادهٔ نمونه» است.
        </p>
        <ButtonLink to="/community" variant="outline" size="sm">
          صفحهٔ جامعه و رتبه‌بندی
        </ButtonLink>
      </Card>
    </div>
  )
}
