import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/vazirmatn';
import './tokens/tokens.css';
import './styles/global.css';
import App from './App';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('ریشهٔ برنامه پیدا نشد');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
