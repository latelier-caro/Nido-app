import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

document.documentElement.setAttribute('translate', 'no');
document.documentElement.classList.add('notranslate');

const hadController =
  'serviceWorker' in navigator && !!navigator.serviceWorker.controller;

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    registration?.update().catch(() => {});
  },
});

if ('serviceWorker' in navigator && hadController) {
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!reloading) {
      reloading = true;
      window.location.reload();
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
