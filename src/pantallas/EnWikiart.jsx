// Catálogo de WikiArt al final de la página del artista, en páginas de 60
import { useEffect, useState } from 'react';
import { hayWikiart, obrasWikiart } from '../lib/wikiart.js';
import { Cargando, Cuadricula } from '../piezas.jsx';

const visto = new Map(); // conserva lo cargado al volver atrás

export default function EnWikiart({ slug, artista, n, solo, ir }) {
  const [hay, setHay] = useState(false), [e, setE] = useState(() => visto.get(slug) || { obras: [], sigue: null, hecho: false });
  const [cargando, setCargando] = useState(false), [error, setError] = useState('');
  const cargar = async () => {
    setCargando(true); setError('');
    try {
      const r = await obrasWikiart(slug, e.sigue), ya = new Set(e.obras.map((o) => o.id));
      const s = { obras: [...e.obras, ...r.obras.filter((o) => !ya.has(o.id)).map((o) => ({ ...o, p: n, artista }))], sigue: r.sigue, hecho: true };
      visto.set(slug, s); setE(s);
    } catch (x) { setError(x.message); }
    setCargando(false);
  };
  useEffect(() => { let vivo = true; hayWikiart().then((h) => vivo && setHay(h)); return () => { vivo = false; }; }, []);
  // Si casi todo lo demás está sin imagen, se abre sin pedirlo
  useEffect(() => { if (hay && solo && !e.hecho) cargar(); }, [hay]);
  if (!hay) return null;
  return (
    <div className="en-wikiart">
      <h2>En WikiArt</h2>
      <p className="bajada">{e.hecho && !e.obras.length ? 'No encontré obras suyas en WikiArt.' : 'Otro catálogo, con más imágenes. Algunas obras se repiten.'}</p>
      {!!e.obras.length && <Cuadricula obras={e.obras} ir={ir} conAutor={false} />}
      {error && <div className="aviso-caja" role="alert"><p>{error}</p></div>}
      {cargando ? <Cargando texto="Consultando WikiArt…" /> : (!e.hecho || e.sigue || error) && <button type="button" className="boton suave ancho" onClick={cargar}>{error ? 'Reintentar' : e.hecho ? 'Cargar más de WikiArt' : 'Ver sus obras en WikiArt'}</button>}
    </div>
  );
}
