import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './shell/shell.css';
import './sdk/clashUi.css';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Register offline service worker in production builds (required for TWA / Play Store offline check)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ignore registration failure in restricted WebView environments
    });
  });
}
