import { Route, Routes } from 'react-router-dom'
import { Shell } from './layout/Shell'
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

export function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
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
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
