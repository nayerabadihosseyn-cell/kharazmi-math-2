import { Route, Routes } from 'react-router-dom'
import { Shell } from './layout/Shell'
import { Home } from './pages/Home'
import { DesignSystem } from './pages/DesignSystem'
import { Help } from './pages/Help'
import { Settings } from './pages/Settings'
import { LearnIndex, LearnTopic } from './pages/Learn'
import { ComingSoon, featurePages, type FeatureKey } from './pages/ComingSoon'
import { NotFound } from './pages/NotFound'

const featureRoutes: { path: string; key: FeatureKey }[] = [
  { path: '/practice', key: 'practice' },
  { path: '/exam', key: 'exam' },
  { path: '/progress', key: 'progress' },
  { path: '/notes', key: 'notes' },
  { path: '/calculators', key: 'calculators' },
  { path: '/about', key: 'about' },
]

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
        {featureRoutes.map((r) => (
          <Route key={r.path} path={r.path.slice(1)} element={<ComingSoon feature={featurePages[r.key]} />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
