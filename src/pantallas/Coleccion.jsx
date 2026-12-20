import { useGuardado } from '../lib/guardado.js';
import { propia } from '../lib/propias.js';
import { Cuadricula, Redondo } from '../piezas.jsx';
import { FilaArtista } from './Buscar.jsx';

export default function Coleccion({ ir, volver }) {
  const { obras, artistas } = useGuardado(), l = Object.values(obras).reverse().map((o) => propia(o.id) || o);
  return (
    <section className="pantalla desliza lista" data-scroll aria-label="Mi colección">
      <Redondo icono="atras" nombre="Volver" className="blanco" onClick={volver} />
      <h1>Mi colección</h1>
      <h2>Obras</h2>
      {l.length ? <Cuadricula obras={l} ir={ir} /> : <p className="bajada">Toca el marcador de una pintura y la encontrarás aquí.</p>}
      <h2>Artistas</h2>
      {artistas.length ? <div>{artistas.map((a) => <FilaArtista key={a.id} a={a} ir={ir} />)}</div> : <p className="bajada">Aún no sigues a ningún artista.</p>}
    </section>
  );
}
