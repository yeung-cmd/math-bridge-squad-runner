import {createRoot} from 'react-dom/client';
import GameHub from './components/GameHub';
import './index.css';

const rootEl = document.getElementById('root')!;
rootEl.setAttribute('data-mounted', '1');
try {
  sessionStorage.removeItem('math_park_boot_reload');
} catch {
  // ignore sessionStorage access errors in restricted environments
}
createRoot(rootEl).render(<GameHub />);
