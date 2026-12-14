import type { ReactNode } from 'react';
import { AppShell } from './layout/AppShell';
import { useHashRoute } from './lib/router';
import { ToastProvider } from './components/Toast';
import AboutPage from './pages/AboutPage';
import CalculatorPage from './pages/CalculatorPage';
import DesignPage from './pages/DesignPage';
import HomePage from './pages/HomePage';
import LearnPage from './pages/LearnPage';
import NotebookPage from './pages/NotebookPage';
import PracticePage from './pages/PracticePage';
import PrivacyPage from './pages/PrivacyPage';
import ProgressPage from './pages/ProgressPage';
import QuizPage from './pages/QuizPage';

function renderPage(path: string): ReactNode {
  switch (path) {
    case '/learn':
      return <LearnPage />;
    case '/practice':
      return <PracticePage />;
    case '/quiz':
      return <QuizPage />;
    case '/progress':
      return <ProgressPage />;
    case '/notebook':
      return <NotebookPage />;
    case '/calculator':
      return <CalculatorPage />;
    case '/design':
      return <DesignPage />;
    case '/about':
      return <AboutPage />;
    case '/privacy':
      return <PrivacyPage />;
    case '/':
    default:
      return <HomePage />;
  }
}

export default function App() {
  const path = useHashRoute();

  return (
    <ToastProvider>
      <AppShell path={path}>{renderPage(path)}</AppShell>
    </ToastProvider>
  );
}
