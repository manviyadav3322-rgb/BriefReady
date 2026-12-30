import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './index.css';
import App from './App';
import SplashGate from './components/SplashGate';
createRoot(document.getElementById('root')!).render(<SplashGate><App /></SplashGate>);
