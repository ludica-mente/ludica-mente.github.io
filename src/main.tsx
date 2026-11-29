import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './utils/pwaInstall';
import {setupUpdates} from './utils/pwaUpdates';
import './index.css';
createRoot(document.getElementById('root')!).render(<App />);
if(import.meta.env.PROD&&'serviceWorker' in navigator)setupUpdates();
