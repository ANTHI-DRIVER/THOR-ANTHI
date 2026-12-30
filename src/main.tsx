import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

function showFatalOverlay(title: string, detail: string) {
  const root = document.getElementById('root');
  if (!root || root.querySelector('[data-fatal-overlay="true"]')) return;
  const box = document.createElement('div');
  box.setAttribute('data-fatal-overlay', 'true');
  box.setAttribute('role', 'alert');
  box.className = 'min-h-screen bg-[#F4F7F4] text-slate-900 flex items-center justify-center p-4';

  const card = document.createElement('div');
  card.className = 'w-full max-w-xl rounded-2xl bg-white border border-red-200 p-6 shadow-sm space-y-3';

  const h1 = document.createElement('h1');
  h1.className = 'text-xl font-extrabold text-[#14532D]';
  h1.textContent = title;

  const pre = document.createElement('pre');
  pre.className = 'rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-mono text-red-900 whitespace-pre-wrap break-words';
  pre.textContent = detail;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'min-h-[46px] px-4 rounded-xl bg-[#14532D] text-white text-sm font-bold';
  btn.textContent = 'Limpiar datos locales y recargar';
  btn.addEventListener('click', () => {
    try {
      localStorage.removeItem('anthi_thor_mini_abastos_v1');
      localStorage.removeItem('anthi_thor_neighbor_pref_v1');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  });

  card.appendChild(h1);
  card.appendChild(pre);
  card.appendChild(btn);
  box.appendChild(card);
  root.replaceChildren(box);
}

window.addEventListener('error', (event) => {
  if (event.target && event.target !== window) {
    // Ignore benign non-fatal resource errors (e.g. blocked fonts/images)
    return;
  }
  const errDetail = event.error instanceof Error
    ? `${event.error.name}: ${event.error.message}\n${event.error.stack || ''}`
    : event.message || 'Error de ejecución desconocido';
  showFatalOverlay('Error inesperado al iniciar ANTHI Thor', errDetail);
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  const errDetail = reason instanceof Error
    ? `${reason.name}: ${reason.message}\n${reason.stack || ''}`
    : String(reason || 'Promesa rechazada sin detalle');
  console.error('[ANTHI Thor unhandledrejection]', reason);
  const root = document.getElementById('root');
  if (root && root.childElementCount === 0) {
    showFatalOverlay('Error al inicializar ANTHI Thor', errDetail);
  }
});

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
