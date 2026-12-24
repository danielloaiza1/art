import { useEffect, useState } from 'react';
import { guardar, leer } from '../lib/catalogo.js';
import { museosDe, obrasDeLugar, sedesDe } from '../lib/wikidata.js';
import { Cargando, Cuadricula, Fallo, Redondo } from '../piezas.jsx';

// Tandas de 24 en vivo que se quedan un mes en el dispositivo, como en «Más obras de este estilo»
const MES = 30 * 864e5;
async function conCopia(clave, pedir) {
  const g = await leer('artistas', clave).catch(() => null);
  if (g && Date.now() - g.fecha < MES) return g.d;
  try { const d = await pedir(); guardar('artistas', clave, { d, fecha: Date.now() }); return d; }
  catch (e) { if (g) return g.d; throw e; }
}
const vistas = {}; // conserva lo cargado al volver de una obra

export default function Lugar({ id, n, tipo, ir, volver }) {
  const clave = `${tipo}:${id}`;
  const [v, setV] = useState(vistas[clave] || { obras: [], siguiente: 0, museos: null });
  const [cargando, setCargando] = useState(false), [error, setError] = useState(null);
  const cargar = async () => {
    setCargando(true); setError(null);
    try {
      const sedes = tipo === 'ciudad' ? (v.sedes || await cargarSedes()) : [id];
      const d = await conCopia(`lugar2:${clave}:${v.siguiente}`, () => obrasDeLugar(sedes, v.siguiente));
      const hay = new Set(v.obras.map((o) => o.id));
      setV((x) => (vistas[clave] = { ...x, obras: [...x.obras, ...d.obras.filter((o) => !hay.has(o.id))], siguiente: d.siguiente }));
    } catch (x) { setError(x); }
    setCargando(false);
  };
  // Ciudad: primero los ids de sus sitios (rápido); los botones con nombre y cifra llegan aparte, sin frenar las obras
  const cargarSedes = async () => {
    const s = await conCopia(`sedes2:${id}`, () => sedesDe(id));
    setV((x) => (vistas[clave] = { ...x, sedes: s }));
    conCopia(`museos2:${id}`, () => museosDe(s)).then((m) => setV((x) => (vistas[clave] = { ...x, museos: m }))).catch(() => {});
    return s;
  };
  useEffect(() => { if (v.siguiente === 0) cargar(); }, []);
  return (
    <section className="pantalla desliza lista" data-scroll aria-label={n}>
      <Redondo icono="atras" nombre="Volver" className="blanco" onClick={volver} />
      <h1>{n}</h1>
      <p className="bajada">{tipo === 'ciudad' ? 'Obras de los museos de la ciudad, de las más conocidas a las menos vistas.' : 'Obras de su colección, de las más conocidas a las menos vistas.'}</p>
      {v.museos?.length > 1 && <nav className="museos" aria-label="Museos de la ciudad">
        {v.museos.map((m) => <button type="button" key={m.id} onClick={() => ir('lugar', { id: m.id, n: m.n, tipo: 'museo' })}>{m.n}<small>{m.obras.toLocaleString('es')}</small></button>)}
      </nav>}
      <Cuadricula obras={v.obras} ir={ir} />
      {cargando && <Cargando texto="Buscando obras…" />}
      {error && <Fallo error={error} reintentar={cargar} />}
      {!cargando && !error && v.siguiente === null && !v.obras.length && <p className="bajada">{tipo === 'ciudad' ? 'No encontré museos con obras en esta ciudad.' : 'No encontré obras con imagen en este museo.'}</p>}
      {!cargando && !error && !!v.siguiente && <div className="centro"><button type="button" className="boton ancho" onClick={cargar}>Cargar más</button></div>}
    </section>
  );
}
