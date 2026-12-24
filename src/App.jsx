import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Sistema from './pantallas/Sistema.jsx';
import Cronologia from './pantallas/Cronologia.jsx';
import { portadaInicial, recordarPortada } from './pantallas/Portada.jsx';
import Estilo from './pantallas/Estilo.jsx';
import Obra from './pantallas/Obra.jsx';
import Artista from './pantallas/Artista.jsx';
import Buscar from './pantallas/Buscar.jsx';
import Coleccion from './pantallas/Coleccion.jsx';
import MasDelEstilo from './pantallas/MasDelEstilo.jsx';
import Lugar from './pantallas/Lugar.jsx';
import { TODAS } from './lib/propias.js';

const PANTALLAS = { sistema: Sistema, estilo: Estilo, obra: Obra, artista: Artista, buscar: Buscar, coleccion: Coleccion, mas: MasDelEstilo, lugar: Lugar };
let serie = 0;

// Pila de pantallas unida al historial: el gesto «atrás» del teléfono funciona
export default function App() {
  const [pila, setPila] = useState([{ v: 'sistema', k: 0 }]);
  const [portada, setPortada] = useState(portadaInicial);
  const elegirPortada = (p) => { recordarPortada(p); setPortada(p); };
  const scroll = useRef(new Map()), caja = useRef(null);
  const actual = pila.at(-1);

  useEffect(() => {
    history.replaceState({ n: 1 }, '');
    const atras = (e) => setPila((p) => p.slice(0, Math.max(1, Math.min(p.length, e.state?.n || 1))));
    addEventListener('popstate', atras);
    return () => removeEventListener('popstate', atras);
  }, []);

  const recordar = () => { const el = caja.current?.querySelector('[data-scroll]'); if (el) scroll.current.set(pila.at(-1).k, el.scrollTop); };
  const ir = useCallback((v, datos = {}) => {
    recordar();
    const k = ++serie;
    history.pushState({ n: pila.length + 1 }, '');
    setPila((p) => [...p, { v, k, ...datos }]);
  }, [pila]);
  const cambiar = (datos) => setPila((p) => [...p.slice(0, -1), { ...p.at(-1), k: ++serie, ...datos }]);
  const volver = () => (pila.length > 1 ? history.back() : null);
  const azar = () => ir('obra', { id: TODAS[Math.floor(Math.random() * TODAS.length)] });

  useLayoutEffect(() => { const el = caja.current?.querySelector('[data-scroll]'); if (el) el.scrollTop = scroll.current.get(actual.k) || 0; }, [actual.k]);

  const P = PANTALLAS[actual.v];
  // El sistema sigue montado debajo de «estilo» para poder animar la vuelta
  const enSistema = actual.v === 'sistema';
  return (
    <main className="app" ref={caja}>
      <Sistema activo={enSistema && portada === 'orbita'} portada={portada} elegirPortada={elegirPortada} estiloAbierto={actual.v === 'estilo' ? actual.id : null} ir={ir} azar={azar} />
      {enSistema && portada === 'tiempo' && <Cronologia portada={portada} elegirPortada={elegirPortada} ir={ir} azar={azar} />}
      {!enSistema && <P key={actual.k} {...actual} ir={ir} cambiar={cambiar} volver={volver} memoria={scroll} />}
    </main>
  );
}
