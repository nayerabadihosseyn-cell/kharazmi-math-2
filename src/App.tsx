import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Shell } from './layout/Shell'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Home } from './pages/Home'
import { DesignSystem } from './pages/DesignSystem'
import { Help } from './pages/Help'
import { Settings } from './pages/Settings'
import { LearnIndex, LearnTopic } from './pages/Learn'
import { Practice } from './pages/Practice'
import { Progress } from './pages/Progress'
import { Exam } from './pages/Exam'
import { Notes } from './pages/Notes'
import { Calculators } from './pages/Calculators'
import { About } from './pages/About'
import { NotFound } from './pages/NotFound'
import { Lab } from './pages/Lab'
import { Tutor } from './pages/Tutor'
import { Assistant } from './pages/Assistant'
import { Study } from './pages/Study'
import { Games } from './pages/Games'
import { Bank } from './pages/Bank'
import { Magazine } from './pages/Magazine'
import { Library } from './pages/Library'
import { Submit } from './pages/Submit'
import { Community } from './pages/Community'
import { School } from './pages/School'
import { Account } from './pages/Account'
import { Admin } from './pages/Admin'
import { ModulesMap } from './pages/ModulesMap'
import { Career } from './pages/Career'
import { Reader } from './pages/Reader'

/**
 * صفحهٔ مرجع API متن کامل لایهٔ هندسه را در خود دارد (~۳۳۰ کیلوبایت متن)؛
 * بارگذاری تنبل می‌شود تا وزن صفحهٔ اصلی کارگاه بی‌جهت بالا نرود.
 */
const LabApi = lazy(() => import('./pages/LabApi').then((m) => ({ default: m.LabApi })))

export function App() {
  return (
    <Routes>
      <Route
        element={
          <ErrorBoundary>
            <Shell />
          </ErrorBoundary>
        }
      >
        <Route index element={<Home />} />
        <Route path="/design" element={<DesignSystem />} />
        <Route path="/help" element={<Help />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/learn" element={<LearnIndex />} />
        <Route path="/learn/:topicId" element={<LearnTopic />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/exam" element={<Exam />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/calculators" element={<Calculators />} />
        <Route path="/lab" element={<Lab />} />
        {/* نمای تمام‌صفحهٔ استودیوی هندسه، نشانی مستقل و قابل‌اشتراک */}
        <Route path="/lab/studio" element={<Lab />} />
        {/* مرجع کد لایهٔ هندسه — پیش از مسیر عمومی پنل‌ها می‌آید
            تا `/lab/api` با پارامتر `:panel` اشتباه نشود. */}
        <Route
          path="/lab/api"
          element={
            <Suspense fallback={<p className="text-sm text-muted">در حال بارگذاری مرجع…</p>}>
              <LabApi />
            </Suspense>
          }
        />
        {/* هر پنل آزمایشگاه، نشانی خودش را دارد تا از هر جای سایت
            بتوان مستقیم به همان ابزار لینک داد. */}
        <Route path="/lab/:panel" element={<Lab />} />
        <Route path="/tutor" element={<Tutor />} />
        <Route path="/assistant" element={<Assistant />} />
        <Route path="/study" element={<Study />} />
        <Route path="/planner" element={<Study />} />
        <Route path="/games" element={<Games />} />
        <Route path="/bank" element={<Bank />} />
        <Route path="/videos" element={<Library />} />
        <Route path="/magazine" element={<Magazine />} />
        <Route path="/library" element={<Library />} />
        <Route path="/submit" element={<Submit />} />
        <Route path="/community" element={<Community />} />
        <Route path="/school" element={<School />} />
        <Route path="/account" element={<Account />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/modules" element={<ModulesMap />} />
        <Route path="/career" element={<Career />} />
        <Route path="/reader" element={<Reader />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
