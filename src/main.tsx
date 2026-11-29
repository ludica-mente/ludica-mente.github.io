import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './utils/pwaInstall';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// Register only the production build, preserving hash routes and subdirectory hosting.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  let previousController=navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(previousController&&navigator.serviceWorker.controller!==previousController)location.reload();previousController=navigator.serviceWorker.controller;});
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(new URL('./sw.js', document.baseURI)).catch(error => {
      console.warn('PWA indisponível:', error);
    });
  }, { once: true });
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&navigator.onLine)void navigator.serviceWorker.getRegistration().then(r=>r?.update()).catch(()=>{});});
}
