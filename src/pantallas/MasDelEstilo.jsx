import { useState } from 'react';
import { ESTILOS } from '../datos/estilos.js';
import { obrasDeEstilo, POR_PAGINA } from '../lib/wikidata.js';
import { Cargando, Cuadricula, Fallo, Redondo, useCarga } from '../piezas.jsx';

const vistas = {}; // conserva lo cargado al volver de una obra

export default function MasDelEstilo({ id, ir, volver }) {
  const e = ESTILOS.find((x) => x.id === id), [pagina, setPagina] = useState(vistas[id]?.pagina || 0);
  const c = useCarga(async () => {
    const v = vistas[id] || (vistas[id] = { obras: [], pagina: -1, fin: false });
    for (let p = v.pagina + 1; p <= pagina; p++) {
      const l = await obrasDeEstilo(id, p), hay = new Set(v.obras.map((o) => o.id));
      v.obras = [...v.obras, ...l.filter((o) => !hay.has(o.id))]; v.pagina = p; v.fin = l.length < POR_PAGINA;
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
