/**
 * ─────────────────── تایم‌لاین درس ───────────────────
 * چند «فصل» از یک شکل: هر فصل یک صحنه و یک توضیح کوتاه. کاربر با
 * دکمه‌های قبل/بعد مرور می‌کند و می‌بیند شکل چطور ساخته می‌شود.
 *
 * چرا اینجا و نه در Lab؟
 *   فهرست فصل‌ها با دستورها ساخته می‌شود (همان زبان دستور)، پس باید
 *   قابل آزمودن باشد. یک تابع خالص که از اسکریپت، فصل‌ها را می‌سازد
 *   کافی است؛ رابط کاربری فقط دکمه‌ها را می‌گذارد.
 * ────────────────────────────────────────────────────────────────
 */

import type { Scene } from './scene'
import { emptyScene } from './scene'
import { runScript } from './commands'

/* ───────────────────── انواع ───────────────────── */

/**
 * یک فصل: صحنه‌ای که از اجرای پیاپی دستورها ساخته شده و توضیحی که
 * می‌گوید این مرحله چه چیزی را نشان می‌دهد.
 */
export type StoryChapter = {
  title: string
  note: string
  scene: Scene
}

/** یک داستان کامل با عنوان. */
export type Story = {
  id: string
  title: string
  /** توضیح کوتاه زیر عنوان */
  subject: string
  chapters: StoryChapter[]
}

/* ───────────────────── ساخت از اسکریپت ───────────────────── */

/**
 * ساخت فصل‌ها از یک رشتهٔ چندبخشی.
 *
 * قالب متن:
 *   # عنوان فصل
 *   توضیح فصل (هر سطر غیردستوری، توضیح است)
 *   A = (-2, -1)
 *   B = (2, -1)
 *   # فصل بعد
 *   ...
 *
 * هر فصل، صحنهٔ تجمعی از همهٔ دستورهای تا آن لحظه است — یعنی دانش‌آموز
 * می‌بیند هر گام *روی* گام‌های قبلی ساخته می‌شود، نه در صحنه‌ای تازه.
 */
export function parseStory(id: string, title: string, subject: string, source: string): Story {
  const chapters: StoryChapter[] = []
  let commands: string[] = []
  let currentTitle = 'شروع'
  let currentNote = ''
  let buffer: string[] = []
  let chapterCommands: string[] = []

  const flush = () => {
    const all = [...commands, ...chapterCommands]
    if (all.length === 0 && buffer.length === 0) return
    const scene = runScript(all.join('\n'), emptyScene()).scene
    chapters.push({ title: currentTitle, note: currentNote.trim(), scene })
    commands = all
    chapterCommands = []
    buffer = []
  }

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line.startsWith('#')) {
      if (chapters.length > 0 || chapterCommands.length > 0 || buffer.length > 0) flush()
      currentTitle = line.replace(/^#+\s*/, '')
      currentNote = ''
      continue
    }
    if (!line) continue
    /* سطرهایی که شکل «نام = ...» یا «نام(...)» دارند، دستورند */
    if (looksLikeCommand(line)) {
      chapterCommands.push(line)
    } else {
      currentNote = currentNote ? `${currentNote} ${line}` : line
    }
  }
  flush()

  return { id, title, subject, chapters }
}

/**
 * تشخیص سادهٔ دستور از توضیح.
 *
 * چرا این‌قدر ساده؟ چون زبان دستور خودمان است و همیشه یکی از این دو
 * شکل را دارد: «نام = مقدار» یا «نام(آرگومان…)». هر چیز دیگری توضیح
 * فارسی است.
 */
export function looksLikeCommand(line: string): boolean {
  if (/^[^\s=]+(\s*[′'])?\s*=/.test(line)) return true
  if (/^[A-Za-z][A-Za-z0-9]*\s*\(/.test(line)) return true
  if (/^(Delete|Clear)\s*\(/.test(line)) return true
  return false
}

/* ───────────────────── داستان‌های آماده ───────────────────── */

/** داستان «وسط‌ها و خط اویلر». */
export const STORY_EULER: Story = parseStory(
  'euler',
  'وسط‌ها، دایرهٔ محیطی و خط اویلر',
  'هندسهٔ مثلث — کلاس نهم',
  `
# مثلث پایه
سه رأس مثلث را می‌گیریم و ضلع‌هایش را می‌کشیم.
A = (-3, -2)
B = (3, -2)
C = (0, 3)
g = Polygon(A, B, C)

# وسط‌ها
وسط هر ضلع را پیدا می‌کنیم.
M = Midpoint(A, B)
N = Midpoint(B, C)
P = Midpoint(C, A)

# میانه‌ها
خط واصل هر رأس به وسط ضلع مقابل، میانه است.
m1 = Segment(A, N)
m2 = Segment(B, P)
m3 = Segment(C, M)

# مرکز جرم
سه میانه در یک نقطه هم‌رس‌اند؛ آن نقطه مرکز جرم است.
G = Centroid(A, B, C)

# عمودمنصف‌ها
از هر ضلع، عمودمنصفش را می‌کشیم.
p1 = Perpendicular(M, g)
`.trim(),
)

/** داستان «دایرهٔ محاطی با نیمسازها». */
export const STORY_INCIRCLE: Story = parseStory(
  'incircle',
  'نیمسازها و دایرهٔ محاطی',
  'ساخت با خط‌کش و پرگار',
  `
# مثلث
مثلثی با سه ضلع دلخواه.
A = (-3, -2)
B = (3, -2)
C = (0, 3)
g = Polygon(A, B, C)

# نیمسازها
نیمساز هر زاویه را رسم می‌کنیم.
F = Bisector(B, A, C)
f1 = Segment(A, F)

# دایرهٔ محاطی
دایره‌ای که بر هر سه ضلع مماس است.
u = Incircle(A, B, C)
`.trim(),
)

/** داستان «سهمی: کانون و خط هادی». */
export const STORY_PARABOLA: Story = parseStory(
  'parabola',
  'سهمی با کانون و خط هادی',
  'مقاطع مخروطی',
  `
# خط هادی و کانون
خط هادی یک خط افقی است و کانون نقطهای بالای آن.
d = Line((-5, -1), (5, -1))
F = (0, 1)

# سهمی
سهمی مجموعهٔ نقاطی است که فاصلهشان از کانون و خط هادی برابر است.
p = Parabola(F, d)

# نقطهٔ روی سهمی
نقطه‌ای روی سهمی حرکت می‌کند و فاصله‌هایش را می‌بینیم.
Q = (1.5, 0.25)
`.trim(),
)

/** همهٔ داستان‌ها. */
export const STORIES: Story[] = [STORY_EULER, STORY_INCIRCLE, STORY_PARABOLA]

/* ───────────────────── پرس‌وجوها ───────────────────── */

/** داستان با شناسه. */
export function storyById(id: string): Story | undefined {
  return STORIES.find((s) => s.id === id)
}

/** فصل i، با محدودیت در بازه. */
export function chapterOf(story: Story, index: number): StoryChapter | null {
  if (index < 0 || index >= story.chapters.length) return null
  return story.chapters[index]
}

/** فصل بعدی، بدون بیرون‌زدن از بازه. */
export function clampChapter(index: number, story: Story): number {
  return Math.min(story.chapters.length - 1, Math.max(0, index))
}

/** متن کامل یک داستان، برای کپی در درس‌نامه. */
export function storyToText(story: Story): string {
  return story.chapters.map((c, i) => `${i + 1}. ${c.title}\n${c.note}`).join('\n\n')
}

/** شمار کل گام‌ها. */
export function totalChapters(stories: Story[]): number {
  return stories.reduce((s, x) => s + x.chapters.length, 0)
}

/**
 * داستانی که از یک اسکریپت دلخواه ساخته می‌شود: هر دستور یک فصل.
 * برای «بازپخش» دستورهایی که کاربر نوشته به کار می‌آید.
 */
export function storyFromScript(title: string, commands: string[]): Story {
  const chapters: StoryChapter[] = []
  let acc: string[] = []
  for (const cmd of commands) {
    if (!cmd.trim()) continue
    acc = [...acc, cmd.trim()]
    chapters.push({
      title: cmd.trim(),
      note: '',
      scene: runScript(acc.join('\n'), emptyScene()).scene,
    })
  }
  return { id: 'script', title, subject: 'اسکریپت کاربر', chapters }
}
