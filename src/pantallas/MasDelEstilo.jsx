import { useEffect, useState } from 'react';
import { ESTILOS } from '../datos/estilos.js';
import { guardar, leer } from '../lib/catalogo.js';
import { indice } from '../lib/indice.js';
import { obrasDeEstilo } from '../lib/wikidata.js';
import { Cargando, Cuadricula, Fallo, Redondo } from '../piezas.jsx';

// Primero el índice que trae la app; después, tandas de 24 en vivo que se quedan un mes en el dispositivo
async function tanda(id, desde) {
  if (desde === 0) { try { return await indice(id); } catch { /* sin índice: en vivo */ } }
  const clave = `estilo:${id}:${desde}:24`, g = await leer('artistas', clave);
  if (g && Date.now() - g.fecha < 30 * 864e5) return g;
  try { const d = await obrasDeEstilo(id, desde); guardar('artistas', clave, { ...d, fecha: Date.now() }); return d; }
  catch (e) { if (g) return g; throw e; }
}
const vistas = {}; // conserva lo cargado al volver de una obra

export default function MasDelEstilo({ id, ir, volver }) {
  const e = ESTILOS.find((x) => x.id === id), [v, setV] = useState(vistas[id] || { obras: [], siguiente: 0 });
  const [cargando, setCargando] = useState(false), [error, setError] = useState(null);
  const cargar = async () => {
    setCargando(true); setError(null);
    try {
      const d = await tanda(id, v.siguiente), hay = new Set(v.obras.map((o) => o.id));
      vistas[id] = { obras: [...v.obras, ...d.obras.filter((o) => !hay.has(o.id))], siguiente: d.siguiente };
      setV(vistas[id]);
    } catch (x) { setError(x); }
    setCargando(false);
  };
  useEffect(() => { if (v.siguiente === 0) cargar(); }, []);
  return (
    <section className="pantalla desliza lista" data-scroll aria-label={`Más obras: ${e.n}`}>
      <Redondo icono="atras" nombre="Volver" className="blanco" onClick={volver} />
      <h1>{e.n}</h1>
      <p className="bajada">De las más conocidas a las menos vistas.</p>
      <Cuadricula obras={v.obras} ir={ir} />
      {cargando && <Cargando texto="Buscando más obras…" />}
      {error && <Fallo error={error} reintentar={cargar} />}
      {!cargando && !error && !!v.siguiente && <div className="centro"><button type="button" className="boton ancho" onClick={cargar}>Cargar más</button></div>}
    </section>
  );
}
