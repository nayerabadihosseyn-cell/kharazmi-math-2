import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import Home from './pages/Home'
import Learn from './pages/Learn'
import TopicDetail from './pages/TopicDetail'
import Practice from './pages/Practice'
import Diagnostic from './pages/Diagnostic'
import Exam from './pages/Exam'
import Analysis from './pages/Analysis'
import Bank from './pages/Bank'
import Progress from './pages/Progress'
import Lab from './pages/Lab'
import Geometry from './pages/Geometry'
import Chat from './pages/Chat'
import Calculators from './pages/Calculators'
import Notes from './pages/Notes'
import Study from './pages/Study'
import NotFound from './pages/NotFound'
import { Videos, DidYouKnow, History, Library, Textbooks, ExamsArchive, Articles, Monthly } from './pages/Content'
import { Compete, Teams, Messenger, GlobalChallenge, Contribute, Certificates } from './pages/Community'
import { TeacherPanel, SchoolPanel, ParentPanel, ModeratorPanel, AdminPanel, Help, About } from './pages/Panels'
import { PdfReader, Planner, Calendar, NationalExam, Elite, Games, Wellbeing, Careers, Profile, Settings } from './pages/Tools'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/learn/:topicId" element={<TopicDetail />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/diagnostic" element={<Diagnostic />} />
        <Route path="/exam" element={<Exam />} />
        <Route path="/analysis" element={<Analysis />} />
        <Route path="/bank" element={<Bank />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/lab" element={<Lab />} />
        <Route path="/geometry" element={<Geometry />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/calculators" element={<Calculators />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/study" element={<Study />} />
        <Route path="/pdf" element={<PdfReader />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/national-exam" element={<NationalExam />} />
        <Route path="/elite" element={<Elite />} />
        <Route path="/games" element={<Games />} />
        <Route path="/wellbeing" element={<Wellbeing />} />
        <Route path="/careers" element={<Careers />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/videos" element={<Videos />} />
        <Route path="/didyouknow" element={<DidYouKnow />} />
        <Route path="/history" element={<History />} />
        <Route path="/library" element={<Library />} />
        <Route path="/textbooks" element={<Textbooks />} />
        <Route path="/exams-archive" element={<ExamsArchive />} />
        <Route path="/articles" element={<Articles />} />
        <Route path="/monthly" element={<Monthly />} />
        <Route path="/compete" element={<Compete />} />
        <Route path="/teams" element={<Teams />} />
        <Route path="/messenger" element={<Messenger />} />
        <Route path="/global" element={<GlobalChallenge />} />
        <Route path="/contribute" element={<Contribute />} />
        <Route path="/certificates" element={<Certificates />} />
        <Route path="/teacher" element={<TeacherPanel />} />
        <Route path="/school" element={<SchoolPanel />} />
        <Route path="/parent" element={<ParentPanel />} />
        <Route path="/moderator" element={<ModeratorPanel />} />
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="/help" element={<Help />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
