import { useState } from 'react';
import { ESTILOS } from '../datos/estilos.js';
import { guardar, leer } from '../lib/catalogo.js';
import { obrasDeEstilo } from '../lib/wikidata.js';
import { Cargando, Cuadricula, Fallo, Redondo, useCarga } from '../piezas.jsx';

// Cada tanda se queda un mes en el dispositivo. Si Wikidata falla, sirve también una más antigua.
async function tanda(id, p) {
  const clave = `estilo:${id}:${p}`, g = await leer('artistas', clave);
  if (g && Date.now() - g.fecha < 30 * 864e5) return g;
  try { const d = await obrasDeEstilo(id, p); if (d.obras.length) guardar('artistas', clave, { ...d, fecha: Date.now() }); return d; }
  catch (e) { if (g) return g; throw e; }
}
const vistas = {}; // conserva lo cargado al volver de una obra

export default function MasDelEstilo({ id, ir, volver }) {
  const e = ESTILOS.find((x) => x.id === id), [pagina, setPagina] = useState(vistas[id]?.pagina || 0);
  const c = useCarga(async () => {
    const v = vistas[id] || (vistas[id] = { obras: [], pagina: -1, fin: false });
    for (let p = v.pagina + 1; p <= pagina; p++) {
      const { obras: l, fin } = await tanda(id, p), hay = new Set(v.obras.map((o) => o.id));
      v.obras = [...v.obras, ...l.filter((o) => !hay.has(o.id))]; v.pagina = p; v.fin = fin;
    }
    return v;
  }, [id, pagina]);
  const v = vistas[id] || { obras: [] };
  return (
    <section className="pantalla desliza lista" data-scroll aria-label={`Más obras: ${e.n}`}>
      <Redondo icono="atras" nombre="Volver" className="blanco" onClick={volver} />
      <h1>{e.n}</h1>
      <p className="bajada">De las más conocidas a las menos vistas.</p>
      <Cuadricula obras={v.obras} ir={ir} />
      {c.estado === 'cargando' && <Cargando texto="Buscando en Wikidata…" />}
      {c.estado === 'error' && <Fallo {...c} />}
      {c.estado === 'listo' && !v.fin && <div className="centro"><button type="button" className="boton ancho" onClick={() => setPagina(pagina + 1)}>Cargar más</button></div>}
    </section>
  );
}
