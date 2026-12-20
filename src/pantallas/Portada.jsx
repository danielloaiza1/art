// Lo que comparten las dos portadas: los títulos que las alternan y el pie
import { Icono, Marcador, Redondo } from '../piezas.jsx';

const CLAVE = 'orbita-portada', PORTADAS = [['orbita', 'Órbita'], ['tiempo', 'Cronología']];
export const portadaInicial = () => { try { return localStorage.getItem(CLAVE) === 'tiempo' ? 'tiempo' : 'orbita'; } catch { return 'orbita'; } };
export const recordarPortada = (p) => { try { localStorage.setItem(CLAVE, p); } catch { /* solo esta vez */ } };

export const Cabeza = ({ refe, portada, elegir, ir, texto }) => (
  <header className="cabeza" ref={refe}>
    <div>
      <h1 className="portadas">{PORTADAS.map(([id, n]) => <button type="button" key={id} aria-pressed={portada === id} onClick={() => elegir(id)}>{n}</button>)}</h1>
      <p>{texto}</p>
    </div>
    <Redondo nombre="Mi colección" className="velo" onClick={() => ir('coleccion')}><Marcador color="#35183B" /></Redondo>
  </header>
);
export const Pie = ({ refe, ir, azar }) => (
  <footer className="pie" ref={refe}>
    <button type="button" className="campo" aria-label="Buscar obra o artista" onClick={() => ir('buscar')}><Icono n="lupa" t={20} />Obra o artista</button>
    <button type="button" className="boton" onClick={azar}>Al azar</button>
  </footer>
);
