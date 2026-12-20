import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './estilo.css';

createRoot(document.getElementById('app')).render(<App />);

// Instalada en el iPhone, la web cree que mide una barra de estado menos y abajo asoma una franja.
// Si la diferencia con la pantalla es solo esa, se usa el alto real.
if (navigator.standalone) {
  const medir = () => {
    const tumbado = matchMedia('(orientation: landscape)').matches;
    const alto = Math[tumbado ? 'min' : 'max'](screen.width, screen.height), falta = alto - innerHeight;
    if (falta >= 0 && falta <= 80) document.documentElement.style.setProperty('--alto', `${alto}px`);
    else document.documentElement.style.removeProperty('--alto');
  };
  medir();
  matchMedia('(orientation: landscape)').addEventListener('change', () => setTimeout(medir, 350));
}
