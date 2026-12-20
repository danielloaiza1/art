// Catálogo de WikiArt al final de la página del artista
import { useEffect, useState } from 'react';
import { cargarCatalogo, completo, hayWikiart, recuperar, useCatalogo } from '../lib/wikiart.js';
import { Cargando, Cuadricula } from '../piezas.jsx';

export default function EnWikiart({ slug, artista, n, solo, sigue, ir }) {
  const [hay, setHay] = useState(false), [listo, setListo] = useState(false), c = useCatalogo(artista);
  const cargar = () => cargarCatalogo({ id: artista, slug, n });
  useEffect(() => {
    let vivo = true;
    recuperar(artista).then(() => vivo && setListo(true));
    return () => { vivo = false; };
  }, [artista]);
  const falta = listo && (sigue ? !completo(c) : !c.hecho);
  // Solo se consulta al servidor si falta algo por traer
  useEffect(() => { let vivo = true; if (listo && !completo(c)) hayWikiart().then((h) => vivo && setHay(h)); return () => { vivo = false; }; }, [listo, sigue, completo(c)]);
  useEffect(() => { if (hay && falta && !c.cargando && !c.error && (sigue || solo)) cargar(); }, [hay, falta, sigue, c.cargando]);
  useEffect(() => { if (sigue && listo && completo(c)) cargar(); }, [sigue]); // ya estaba entero: solo se guarda
  if (!c.obras.length && !hay) return null;
  return (
    <div className="en-wikiart">
      <h2>En WikiArt</h2>
      <p className="bajada">{completo(c) ? (c.obras.length ? `${c.obras.length} obras. Algunas se repiten arriba.` : 'No encontré obras suyas en WikiArt.') : 'Otro catálogo, con más imágenes. Algunas obras se repiten.'}</p>
      {!!c.obras.length && <Cuadricula obras={c.obras} ir={ir} conAutor={false} />}
      {c.error && <div className="aviso-caja" role="alert"><p>{c.error}</p></div>}
      {c.cargando ? <Cargando texto={sigue && c.obras.length ? `Guardando el catálogo… ${c.obras.length} obras` : 'Consultando WikiArt…'} /> : hay && !completo(c) && <button type="button" className="boton suave ancho" onClick={cargar}>{c.error ? 'Reintentar' : c.hecho ? 'Cargar más de WikiArt' : 'Ver sus obras en WikiArt'}</button>}
    </div>
  );
}
