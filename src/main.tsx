import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener(
    'error',
    (event) => {
      const src = event.filename || '';
      const stack = event.error instanceof Error ? event.error.stack || '' : '';
      if (src.startsWith('chrome-extension://') || stack.includes('chrome-extension://')) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true
  );

  window.addEventListener(
    'unhandledrejection',
    (event) => {
      const stack = event.reason instanceof Error ? event.reason.stack || '' : '';
      if (stack.includes('chrome-extension://')) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true
  );

  // Tier 1: Google Maps Platform Demo Key quota & auth-failure protection
  const gmpWin = window as unknown as { gm_authFailure?: () => void };
  gmpWin.gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };

  const origError = console.error;
  console.error = (...args: unknown[]) => {
    const joined = args.map((a) => String(a)).join(' ');
    if (
      joined.includes('OverQuotaMapError') ||
      joined.includes('QuotaExceededError') ||
      (joined.includes('maps.googleapis.com') && joined.includes('quota'))
    ) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    origError.apply(console, args);
  };
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </ErrorBoundary>
);
