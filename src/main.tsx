// Polyfill localStorage if sandboxed or blocked by browser iframe third-party policies
try {
  const x = '__storage_test__';
  window.localStorage.setItem(x, x);
  window.localStorage.removeItem(x);
} catch (e) {
  console.warn("localStorage is blocked or not accessible in this context. Polyfilling with in-memory storage.");
  const mockStorage: Record<string, string> = {};
  const mockStorageInstance = {
    getItem: (key: string) => (key in mockStorage ? mockStorage[key] : null),
    setItem: (key: string, value: string) => { mockStorage[key] = String(value); },
    removeItem: (key: string) => { delete mockStorage[key]; },
    clear: () => { for (const key in mockStorage) { delete mockStorage[key]; } },
    key: (index: number) => Object.keys(mockStorage)[index] || null,
    get length() { return Object.keys(mockStorage).length; }
  };
  try {
    Object.defineProperty(window, 'localStorage', {
      value: mockStorageInstance,
      writable: true,
      configurable: true
    });
  } catch (err) {
    // If defineProperty on window.localStorage fails, fallback to custom property
    try {
      (window as any).safeLocalStorage = mockStorageInstance;
    } catch (innerErr) {}
  }
}

import {Component, ErrorInfo, ReactNode, StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends (Component as any) {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if ((this as any).state.hasError) {
      return (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: '#09090b',
          color: '#f43f5e',
          padding: '40px',
          fontFamily: 'monospace',
          zIndex: 99999999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'auto'
        }}>
          <div style={{
            maxWidth: '800px',
            width: '100%',
            background: '#18181b',
            border: '1px solid #27272a',
            padding: '32px',
            borderRadius: '12px',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)',
            textAlign: 'left'
          }}>
            <h2 style={{ color: '#f43f5e', fontSize: '22px', fontWeight: 'bold', marginTop: 0, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              ⚠️ App Rendering Crashed
            </h2>
            <p style={{ color: '#f4f4f5', background: '#27272a', padding: '14px', borderRadius: '6px', fontSize: '14px', marginBottom: '24px', borderLeft: '4px solid #e11d48', lineHeight: 1.5 }}>
              <strong>Error:</strong> {(this as any).state.error?.message || String((this as any).state.error)}
            </p>
            {(this as any).state.error?.stack && (
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ color: '#a1a1aa', fontSize: '14px', marginBottom: '8px', fontWeight: 600 }}>Stack Trace:</h3>
                <pre style={{ background: '#09090b', padding: '20px', borderRadius: '8px', fontSize: '12px', overflowX: 'auto', color: '#e4e4e7', lineHeight: 1.6, border: '1px solid #27272a', maxHeight: '250px', overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                  {(this as any).state.error.stack}
                </pre>
              </div>
            )}
            {(this as any).state.errorInfo?.componentStack && (
              <div>
                <h3 style={{ color: '#a1a1aa', fontSize: '14px', marginBottom: '8px', fontWeight: 600 }}>Component Stack:</h3>
                <pre style={{ background: '#09090b', padding: '20px', borderRadius: '8px', fontSize: '12px', overflowX: 'auto', color: '#e4e4e7', lineHeight: 1.6, border: '1px solid #27272a', maxHeight: '250px', overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                  {(this as any).state.errorInfo.componentStack}
                </pre>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister().then((success) => {
        if (success) {
          console.log('Successfully unregistered stale service worker.');
        }
      });
    }
  });
}
