import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { platform } from '@config';

const boot = document.getElementById('boot');

// Title and description follow the shared config rather than the HTML shell.
document.title = `${platform.name} · ${platform.tagline}`;
document
  .querySelector('meta[name="description"]')
  ?.setAttribute('content', platform.description);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Fade the first-paint shell out once React has committed.
if (boot) {
  requestAnimationFrame(() => {
    boot.style.opacity = '0';
    setTimeout(() => boot.remove(), 650);
  });
}
