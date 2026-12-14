import { useEffect, useRef, useState } from 'react'
import { useApp } from '../state'
import { Card, PageHead, Status, Stat, Banner } from '../components/ui'
import { numberFa, toFa } from '../lib/format'

export default function Study() {
  const { state, setState, pushNotification } = useApp()
  const [mode, setMode] = useState<'focus' | 'break'>('focus')
  const [secs, setSecs] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [focusMin, setFocusMin] = useState(25)
  const [breakMin, setBreakMin] = useState(5)
  const [rounds, setRounds] = useState(0)
  const [sound, setSound] = useState(false)
  const audioRef = useRef<AudioContext | null>(null)
  const startedAt = useRef<number | null>(null)

  useEffect(() => {
    if (!running) return
    if (startedAt.current === null) startedAt.current = Date.now()
    const t = window.setInterval(() => {
      setSecs((s) => {
        if (s <= 1) {
          window.clearInterval(t)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => window.clearInterval(t)
  }, [running])

  useEffect(() => {
    if (secs !== 0 || !running) return
    setRunning(false)
    if (mode === 'focus') {
      const minutes = focusMin
      setState((s) => ({
        ...s,
        studySessions: [...s.studySessions, { id: `s-${Date.now()}`, startedAt: startedAt.current ?? Date.now(), minutes, topicId: undefined }],
        profile: { ...s.profile, xp: s.profile.xp + 25 },
      }))
      setRounds((r) => r + 1)
      pushNotification({ kind: 'یادآور', title: 'دورهٔ تمرکز تمام شد', body: `${toFa(minutes)} دقیقه مطالعه ثبت شد. چند دقیقه استراحت کن.` })
      setMode('break')
      setSecs(breakMin * 60)
    } else {
      setMode('focus')
      setSecs(focusMin * 60)
    }
    if (sound) beep()
    startedAt.current = null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secs])

  const beep = () => {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      audioRef.current = audioRef.current ?? new Ctx()
      const ctx = audioRef.current
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = 660
      gain.gain.value = 0.06
      osc.connect(gain).connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.28)
    } catch {
      /* صدا اختیاری است */
    }
  }

  const total = mode === 'focus' ? focusMin * 60 : breakMin * 60
  const pct = total ? ((total - secs) / total) * 100 : 0
  const today = new Date().toISOString().slice(0, 10)
  const todaySessions = state.studySessions.filter((s) => new Date(s.startedAt).toISOString().slice(0, 10) === today)
  const todayMin = todaySessions.reduce((a, b) => a + b.minutes, 0)
  const weekMin = state.studySessions.filter((s) => Date.now() - s.startedAt < 7 * 864e5).reduce((a, b) => a + b.minutes, 0)

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="ابزار مطالعه" desc="تایمر تمرکز، استراحت کوتاه و ثبت زمان مطالعه. همه محلی و بدون نیاز به حساب." badge={<Status value="فعال" />} />

      <div className="grid grid-3">
        <Stat icon="⏱️" value={`${toFa(todayMin)} دقیقه`} label="مطالعهٔ امروز" />
        <Stat icon="📅" value={`${toFa(weekMin)} دقیقه`} label="۷ روز اخیر" tone="ok" />
        <Stat icon="🔁" value={toFa(rounds)} label="دورهٔ تمرکز این نشست" tone="warn" />
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(280px,340px)', alignItems: 'start' }}>
        <Card>
          <div className="timer-wrap">
            <div className="timer-ring" style={{ ['--p' as string]: `${pct}%` }}>
              <div className="timer-inner">
                <span className="timer-mode">{mode === 'focus' ? 'تمرکز' : 'استراحت'}</span>
                <span className="timer-time">
                  {toFa(String(Math.floor(secs / 60)).padStart(2, '0'))}:{toFa(String(secs % 60).padStart(2, '0'))}
                </span>
              </div>
            </div>
            <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
              <button className="btn btn-primary btn-lg" onClick={() => setRunning((r) => !r)}>
                {running ? 'توقف' : secs === total ? 'شروع' : 'ادامه'}
              </button>
              <button
                className="btn btn-outline"
                onClick={() => {
                  setRunning(false)
                  setSecs(mode === 'focus' ? focusMin * 60 : breakMin * 60)
                  startedAt.current = null
                }}
              >
                بازنشانی
              </button>
              <button className="btn btn-ghost" onClick={() => setSound((s) => !s)} aria-pressed={sound}>
                {sound ? '🔔 صدا روشن' : '🔕 صدا خاموش'}
              </button>
            </div>
          </div>
        </Card>

        <div className="stack">
          <Card title="تنظیم دوره‌ها">
            <div className="field">
              <label htmlFor="fm">دقیقهٔ تمرکز: {toFa(focusMin)}</label>
              <input id="fm" type="range" min={10} max={50} step={5} value={focusMin} onChange={(e) => { setFocusMin(Number(e.target.value)); if (!running && mode === 'focus') setSecs(Number(e.target.value) * 60) }} />
            </div>
            <div className="field">
              <label htmlFor="bm">دقیقهٔ استراحت: {toFa(breakMin)}</label>
              <input id="bm" type="range" min={3} max={20} step={1} value={breakMin} onChange={(e) => { setBreakMin(Number(e.target.value)); if (!running && mode === 'break') setSecs(Number(e.target.value) * 60) }} />
            </div>
            <p className="muted small" style={{ margin: 0 }}>
              روش پیشنهادی: ۲۵ دقیقه تمرکز، ۵ دقیقه استراحت. بعد از چهار دوره، استراحت بلندتر بگیر.
            </p>
          </Card>
          <Card title="صدای تمرکز">
            <p className="muted small" style={{ marginTop: 0 }}>
              صدای محیطی «نویز سفید» به‌صورت زنده تولید می‌شود و فایلی دانلود نمی‌شود.
            </p>
            <button className="btn btn-outline btn-block" onClick={toggleNoise}>
              {noiseOn ? 'قطع صدا' : 'پخش نویز آرام'}
            </button>
          </Card>
        </div>
      </div>

      <Card title="تاریخچهٔ مطالعه">
        {state.studySessions.length === 0 ? (
          <p className="muted">هنوز جلسه‌ای ثبت نشده است.</p>
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>تاریخ</th>
                  <th>مدت (دقیقه)</th>
                </tr>
              </thead>
              <tbody>
                {[...state.studySessions]
                  .reverse()
                  .slice(0, 12)
                  .map((s) => (
                    <tr key={s.id}>
                      <td>{new Date(s.startedAt).toLocaleDateString('fa-IR')}</td>
                      <td>{toFa(s.minutes)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
        <Banner kind="info" title="دربارهٔ هدف روزانه">
          هدف فعلی: {numberFa(state.settings.dailyGoalMinutes)} دقیقه در روز. می‌توانی در تنظیمات آن را تغییر بدهی.
        </Banner>
      </Card>
    </div>
  )
}

/* نویز سفید تولیدشده در مرورگر — بدون فایل صوتی و بدون منبع بیرونی */
let noiseCtx: AudioContext | null = null
let noiseNode: AudioBufferSourceNode | null = null
let noiseOn = false

function toggleNoise() {
  noiseOn = !noiseOn
  if (!noiseOn) {
    noiseNode?.stop()
    noiseNode = null
    return
  }
  type Win = Window & { webkitAudioContext?: typeof AudioContext }
  const Ctx = window.AudioContext || (window as unknown as Win).webkitAudioContext!
  noiseCtx = noiseCtx ?? new Ctx()
  const bufferSize = 2 * noiseCtx.sampleRate
  const buffer = noiseCtx.createBuffer(1, bufferSize, noiseCtx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.15
  const src = noiseCtx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  const gain = noiseCtx.createGain()
  gain.gain.value = 0.25
  src.connect(gain).connect(noiseCtx.destination)
  src.start()
  noiseNode = src
}
