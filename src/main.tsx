import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

function showRedBootError(title: string, detail: string) {
  const win = window as Window & {
    __paintBootError?: (t: string, d: string) => void;
  };
  if (typeof win.__paintBootError === 'function') {
    win.__paintBootError(title, detail);
    return;
  }
  const host = document.getElementById('root') || document.body;
  if (!host) return;
  const box = document.createElement('div');
  box.setAttribute('role', 'alert');
  box.style.cssText =
    'position:fixed;inset:12px;z-index:999999;max-width:720px;margin:auto;overflow:auto;' +
    'background:#fef2f2;border:2px solid #dc2626;border-radius:14px;padding:18px;' +
    'font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#7f1d1d;';
  const heading = document.createElement('h2');
  heading.style.cssText = 'margin:0 0 8px 0;font-size:15px;font-weight:800;color:#991b1b;font-family:system-ui,sans-serif;';
  heading.textContent = title;
  const pre = document.createElement('pre');
  pre.style.cssText = 'margin:0;white-space:pre-wrap;word-break:break-word;font-size:12px;';
  pre.textContent = detail;
  box.appendChild(heading);
  box.appendChild(pre);
  host.appendChild(box);
}

try {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('No se encontró el elemento #root en index.html');
  }

  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
} catch (err) {
  const detail = err instanceof Error ? `${err.name}: ${err.message}\n${err.stack || ''}` : String(err);
  console.error('[THOR por ANTHI] Fallo al montar #root:', err);
  showRedBootError('Error al montar ANTHI Thor en #root', detail);
}
