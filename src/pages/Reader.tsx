import { useEffect, useRef, useState } from 'react'
import { Badge, Breadcrumb, Card, Empty } from '../components/Surfaces'
import { Button } from '../components/Button'
import { TextArea, TextInput } from '../components/Field'
import { toFaDigits } from '../components/Num'
import { useStored, STORAGE } from '../lib/storage'
import { STATUS_LABEL } from '../data/modules'
import './lab.css'

/**
 * ─────────────────── پی‌دی‌اف‌خوان آموزشی ───────────────────
 * فایل را خودِ کاربر از دستگاهش انتخاب می‌کند؛ هیچ فایلی بارگذاری
 * نمی‌شود و هیچ درخواستی به سرور نمی‌رود. نمایش صفحه‌ها با PDF.js از
 * CDN انجام می‌شود که در حالت آفلاین یا مسدود، بی‌صدا به حالت جایگزین
 * (یادداشت صفحه‌ای بدون تصویر) می‌رود.
 *
 * نکتهٔ صادقانه: حاشیه‌نویسی در این نسخه «یادداشت صفحه‌ای» است، نه
 * هایلایت روی متن PDF. هایلایت واقعی نیازمند استخراج لایهٔ متن است.
 * ───────────────────────────────────────────────────────────
 */

type PageNote = { page: number; text: string }

const PDFJS_VERSION = '4.7.76'
const PDFJS_BASE = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build`

export function Reader() {
  const [fileName, setFileName] = useState('')
  const [pages, setPages] = useState(0)
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'fallback' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [notes, setNotes] = useStored<PageNote[]>(STORAGE.reader, [])
  const [page, setPage] = useState(1)
  const [draft, setDraft] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileRef = useRef<File | null>(null)

  async function openPdf(file: File) {
    fileRef.current = file
    setFileName(file.name)
    setStatus('loading')
    setMessage('')
    try {
      const pdfjs = await import(/* @vite-ignore */ `${PDFJS_BASE}/pdf.min.mjs`).then(
        (m: unknown) =>
          m as {
            getDocument: (o: { data: ArrayBuffer }) => { promise: Promise<PdfDoc> }
            GlobalWorkerOptions: { workerSrc: string }
          },
      )
      pdfjs.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE}/pdf.worker.min.mjs`
      const data = await file.arrayBuffer()
      const doc = await pdfjs.getDocument({ data }).promise
      setPages(doc.numPages)
      setStatus('ready')
      await renderPage(doc, 1)
    } catch {
      setStatus('fallback')
      setMessage(
        'نمایش تصویری صفحه‌ها ممکن نشد (اتصال به کتابخانهٔ نمایش قطع است یا مرورگر اجازه نداد). فایل تو انتخاب شد و می‌توانی از حالت یادداشت صفحه‌ای استفاده کنی؛ هیچ فایلی جایی فرستاده نشد.',
      )
    }
  }

  async function renderPage(doc: PdfDoc, n: number) {
    const p = await doc.getPage(n)
    const viewport = p.getViewport({ scale: 1.35 })
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    await p.render({ canvasContext: ctx, viewport }).promise
  }

  useEffect(() => {
    if (status !== 'ready' || !fileRef.current) return
    let alive = true
    void (async () => {
      try {
        const pdfjs = await import(/* @vite-ignore */ `${PDFJS_BASE}/pdf.min.mjs`).then(
          (m: unknown) => m as { getDocument: (o: { data: ArrayBuffer }) => { promise: Promise<PdfDoc> } },
        )
        const data = await fileRef.current!.arrayBuffer()
        const doc = await pdfjs.getDocument({ data }).promise
        if (alive) await renderPage(doc, page)
      } catch {
        /* در حالت جایگزین، ناوبری صفحه فقط یادداشت را عوض می‌کند. */
      }
    })()
    return () => {
      alive = false
    }
  }, [page, status])

  function addNote() {
    const text = draft.trim()
    if (!text) return
    setNotes((prev) => [...prev, { page, text }])
    setDraft('')
  }

  return (
    <div className="stack-lg">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'پی‌دی‌اف‌خوان' }]} />
      <div className="page-head">
        <div>
          <h1>پی‌دی‌اف‌خوان آموزشی</h1>
          <p>
            یک فایل PDF از دستگاه خودت باز کن و برای هر صفحه یادداشت بنویس. فایل هیچ‌جا بارگذاری نمی‌شود؛ همه‌چیز در
            مرورگر خودت می‌ماند.
          </p>
        </div>
        <Badge tone={STATUS_LABEL.local.tone} icon={STATUS_LABEL.local.icon}>
          {STATUS_LABEL.local.text}
        </Badge>
      </div>

      <p className="notice notice--info">
        محدودیت صریح: یادداشت‌ها «صفحه‌ای» هستند، نه هایلایت روی متن PDF. هایلایت روی متن و رسم روی صفحه، در گام بعدی و
        با استخراج لایهٔ متن اضافه می‌شود. در حالت آفلاین، فقط یادداشت صفحه‌ای کار می‌کند.
      </p>

      <div className="lab-grid">
        <Card title="فایل" subtitle="فقط از دستگاه خودت">
          <input
            type="file"
            accept="application/pdf"
            className="input"
            aria-label="انتخاب فایل پی‌دی‌اف"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void openPdf(f)
            }}
          />
          {fileName && (
            <p className="text-sm">
              فایل انتخاب‌شده: <strong>{fileName}</strong>
              {pages > 0 && <span className="text-muted"> · {toFaDigits(pages)} صفحه</span>}
            </p>
          )}
          {status === 'loading' && <p className="text-sm">در حال آماده‌سازی…</p>}
          {status === 'fallback' && <p className="notice">{message}</p>}
        </Card>

        <Card title="یادداشت صفحه" subtitle={`صفحهٔ ${toFaDigits(page)}`}>
          <TextInput
            label="شمارهٔ صفحه"
            type="number"
            value={String(page)}
            onChange={(e) => setPage(Math.max(1, Number(e.target.value) || 1))}
            ltr
          />
          <TextArea
            label="یادداشت"
            rows={4}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="مثلاً: قضیهٔ هم‌نهشتی این صفحه را با تمرین ۴ مقایسه کن."
          />
          <Button variant="primary" size="sm" onClick={addNote} disabled={!draft.trim()}>
            ثبت یادداشت
          </Button>
        </Card>
      </div>

      <Card
        title="نمایش صفحه"
        subtitle={status === 'ready' ? 'صفحهٔ انتخاب‌شده' : 'در حالت جایگزین، تصویری نمایش داده نمی‌شود'}
      >
        {status === 'ready' ? (
          <canvas ref={canvasRef} className="reader-canvas" aria-label={`صفحهٔ ${page} فایل`} />
        ) : (
          <Empty icon="📄" title="فایلی باز نشده">
            یک PDF انتخاب کن. اگر نمایش تصویری ممکن نبود، یادداشت‌ها همچنان کار می‌کنند.
          </Empty>
        )}
      </Card>

      <Card title="یادداشت‌ها" actions={<Badge tone="info">{toFaDigits(notes.length)}</Badge>}>
        {notes.length === 0 ? (
          <Empty icon="🗒" title="یادداشتی ثبت نشده" />
        ) : (
          <ul className="notes-list">
            {notes.map((n, i) => (
              <li key={i}>
                <Badge tone="neutral">صفحهٔ {toFaDigits(n.page)}</Badge> <span>{n.text}</span>
                <Button variant="ghost" size="sm" onClick={() => setNotes((prev) => prev.filter((_, j) => j !== i))}>
                  حذف
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

/** نوع‌های کمینهٔ PDF.js، تا وابستگی نوع‌ها لازم نباشد. */
type PdfDoc = { numPages: number; getPage: (n: number) => Promise<PdfPage> }
type PdfPage = {
  getViewport: (o: { scale: number }) => { width: number; height: number }
  render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> }
}
