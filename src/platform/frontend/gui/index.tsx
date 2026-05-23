import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';

if (typeof window !== 'undefined') {
	window.__BACKEND_URL__ = window.__BACKEND_URL__ || 'http://localhost:3001';
	window.__BACKEND_WS_URL__ = window.__BACKEND_WS_URL__ || 'ws://localhost:3001';
}

const el = document.getElementById('root');
if (!el) throw new Error('Missing #root');
createRoot(el).render(<App />);
