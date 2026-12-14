import { useMemo, useState } from 'react'
import type { Scene } from '../../lib/geo/scene'
import { STORIES, clampChapter, storyById } from '../../lib/geo/timeline'
import { toFaDigits } from '../Num'

/**
 * ─────────────────── پنل تایم‌لاین درس ───────────────────
 * یک شکل را در چند «فصل» نشان می‌دهد که پشت سر هم ساخته می‌شود.
 * کاربر با قبل/بعد مرور می‌کند و هر گام را روی گام قبلی می‌بیند.
 *
 * برخلاف «ساخت گام‌به‌گام» (که یک ساخت خاص را با پرگار نشان می‌دهد)،
 * اینجا خودِ شکل روی بوم جلو می‌رود.
 */
export function StoryPanel({ onLoad }: { onLoad: (s: Scene) => void }) {
  const [storyId, setStoryId] = useState(STORIES[0].id)
  const [index, setIndex] = useState(0)

  const story = useMemo(() => storyById(storyId) ?? STORIES[0], [storyId])
  const chapter = story.chapters[Math.min(index, story.chapters.length - 1)]

  function go(next: number) {
    const i = clampChapter(next, story)
    setIndex(i)
    const ch = story.chapters[i]
    if (ch) onLoad(ch.scene)
  }

  return (
    <div className="ggb-panel">
      <div className="ggb-panel__head">
        <h2>تایم‌لاین شکل</h2>
        <span className="text-xs text-muted">
          {toFaDigits(index + 1)} از {toFaDigits(story.chapters.length)}
        </span>
      </div>

      <div className="ggb-chiprow" role="group" aria-label="انتخاب داستان">
        {STORIES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`ggb-mini${s.id === storyId ? ' ggb-mini--on' : ''}`}
            aria-pressed={s.id === storyId}
            onClick={() => {
              setStoryId(s.id)
              setIndex(0)
              const first = s.chapters[0]
              if (first) onLoad(first.scene)
            }}
          >
            {s.title}
          </button>
        ))}
      </div>

      <p className="ggb-story__subject">{story.subject}</p>

      <ol className="ggb-story__chapters">
        {story.chapters.map((c, i) => (
          <li key={c.title + i}>
            <button
              type="button"
              className={`ggb-story__step${i === index ? ' ggb-story__step--on' : ''}${i < index ? ' ggb-story__step--done' : ''}`}
              onClick={() => go(i)}
              aria-current={i === index}
            >
              <span className="ggb-story__num">{toFaDigits(i + 1)}</span>
              <span>{c.title}</span>
            </button>
          </li>
        ))}
      </ol>

      {chapter?.note && <p className="ggb-story__note">{chapter.note}</p>}

      <div className="ggb-chiprow">
        <button type="button" className="ggb-mini" onClick={() => go(index - 1)} disabled={index === 0}>
          → قبل
        </button>
        <button
          type="button"
          className="ggb-mini"
          onClick={() => go(index + 1)}
          disabled={index >= story.chapters.length - 1}
        >
          بعد ←
        </button>
        <button
          type="button"
          className="ggb-mini"
          onClick={() => {
            setIndex(0)
            const first = story.chapters[0]
            if (first) onLoad(first.scene)
          }}
        >
          از آغاز
        </button>
      </div>
    </div>
  )
}
