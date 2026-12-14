/**
 * بازیابی اطلاعات با الگوریتم BM25 — موتور جست‌وجوی دستیار.
 *
 * BM25 استاندارد با k1=1.2 و b=0.75 و idf لگاریتمی:
 *   score(q, d) = Σ idf(t) · (f(t,d)·(k1+1)) / (f(t,d) + k1·(1−b+b·|d|/avgdl))
 *
 * همه چیز در حافظهٔ همین صفحه ساخته می‌شود؛ اندازهٔ پرسش‌وجواب
 * (چند صد سند) این محاسبه را در حد میلی‌ثانیه نگه می‌دارد.
 */

import { tokenize } from './nlp'

export type DocKind = 'lesson' | 'question' | 'error' | 'module' | 'calc'

export type Doc = {
  id: string
  kind: DocKind
  title: string
  /** متن کامل برای بازیابی */
  text: string
  /** پیوند صفحهٔ مقصد، اگر سند به صفحه‌ای وصل است */
  to?: string
  /** برچسب نمایشی کوتاه (مثلاً نام مبحث) */
  meta?: string
  /** تکه‌های جداگانهٔ درس‌نامه، برای انتخاب بهترین قطعهٔ پاسخ */
  parts?: string[]
  /** شناسهٔ مبحث برای پیوند درس‌نامه */
  topic?: string
}

export type Hit = { doc: Doc; score: number }

export type SearchIndex = {
  /** تعداد کل اسناد */
  size: number
  /** جست‌وجوی BM25 با حداکثر k نتیجه؛ filter اختیاری روی نوع سند */
  search(query: string, k?: number, filter?: (d: Doc) => boolean): Hit[]
}

const K1 = 1.2
const B = 0.75

export function buildIndex(docs: Doc[]): SearchIndex {
  const N = docs.length
  const tokenized = docs.map((d) => tokenize(`${d.title} ${d.title} ${d.text}`))
  const lengths = tokenized.map((t) => t.length)
  const avgdl = lengths.reduce((a, b) => a + b, 0) / (N || 1)
  const tfs = tokenized.map((ts) => {
    const m = new Map<string, number>()
    for (const t of ts) m.set(t, (m.get(t) ?? 0) + 1)
    return m
  })
  const dfs = new Map<string, number>()
  for (const tf of tfs) for (const t of tf.keys()) dfs.set(t, (dfs.get(t) ?? 0) + 1)

  function idf(term: string): number {
    const df = dfs.get(term) ?? 0
    return Math.log(1 + (N - df + 0.5) / (df + 0.5))
  }

  return {
    size: N,
    search(query, k = 5, filter) {
      const qTokens = tokenize(query)
      if (!qTokens.length) return []
      const hits: Hit[] = []
      for (let i = 0; i < N; i++) {
        const doc = docs[i]
        if (filter && !filter(doc)) continue
        const tf = tfs[i]
        let score = 0
        for (const t of qTokens) {
          const f = tf.get(t)
          if (!f) continue
          const denom = f + K1 * (1 - B + (B * lengths[i]) / (avgdl || 1))
          score += idf(t) * ((f * (K1 + 1)) / denom)
        }
        if (score > 0) hits.push({ doc, score })
      }
      hits.sort((a, b) => b.score - a.score)
      return hits.slice(0, k)
    },
  }
}
