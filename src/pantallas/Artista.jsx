import { useMemo, useState } from 'react';
import { ESTILOS } from '../datos/estilos.js';
import { alternarArtista, useGuardado } from '../lib/guardado.js';
import { artista, biografia, obrasDeArtista } from '../lib/wikidata.js';
import { abrirObra, Cargando, Cuadricula, Fallo, Icono, Redondo, Retrato, useCarga } from '../piezas.jsx';
import EnWikiart from './EnWikiart.jsx';

const vista = new Map(); // orden y filtro elegidos, por artista

export default function Artista({ id, n, ir, volver }) {
  const previa = vista.get(id) || { orden: 'fama', sin: false };
  const [orden, setOrden] = useState(previa.orden), [sin, setSin] = useState(previa.sin);
  vista.set(id, { orden, sin });
  const c = useCarga(async () => {
    const ficha = await artista(id);
    const [obras, bio] = await Promise.all([obrasDeArtista(id, ficha.movs), biografia(ficha.es).catch(() => '')]);
    return { ficha, obras, bio };
  }, [id]);
  const { artistas } = useGuardado(), sigue = artistas.some((a) => a.id === id);
  const f = c.datos?.ficha, estilo = ESTILOS.find((e) => e.id === f?.estilo);
  const [con, faltan] = useMemo(() => {
    const l = c.datos?.obras || [];
    const por = orden === 'fecha' ? [...l].sort((a, b) => (a.a || 9999) - (b.a || 9999)) : l;
    return [por.filter((o) => o.img), por.filter((o) => !o.img)];
  }, [c.datos, orden]);

  return (
    <section className="pantalla desliza lista" data-scroll aria-label={n || f?.n}>
      <Redondo icono="atras" nombre="Volver" className="blanco" onClick={volver} />
      <div className="ficha-artista">
        <Retrato a={f || { n }} className="grande" />
        <div><h1>{f?.n || n}</h1><p>{f?.v}</p></div>
      </div>
      {c.datos?.bio && <p className="bio">{c.datos.bio}</p>}
      <div className="acciones">
        <button type="button" className={`boton ${sigue ? 'suave' : ''}`} aria-pressed={sigue} onClick={() => alternarArtista({ id, n: f?.n || n })}><Icono n={sigue ? 'listo' : 'mas'} t={18} />{sigue ? 'Siguiendo' : 'Seguir'}</button>
        {estilo && <button type="button" className="boton suave" onClick={() => ir('estilo', { id: estilo.id })}>{estilo.n}</button>}
      </div>
      {c.estado === 'cargando' && <Cargando texto="Reuniendo sus obras…" />}
      {c.estado === 'error' && <Fallo {...c} />}
      {c.estado === 'listo' && <div className="entra">
        <div className="fila-orden">
          <h2>{con.length} {con.length === 1 ? 'obra' : 'obras'} con imagen</h2>
          <button type="button" onClick={() => setOrden(orden === 'fama' ? 'fecha' : 'fama')}>{orden === 'fama' ? 'Por fecha' : 'Por fama'}</button>
        </div>
        {faltan.length > con.length && <p className="bajada">La mayoría de sus obras no tiene una foto libre, casi siempre por derechos de autor.{con.some((o) => o.reducida) && ' Wikipedia aporta algunas en tamaño pequeño.'}</p>}
        <Cuadricula key={orden} obras={con} ir={ir} conAutor={false} />
        {f.wa && <EnWikiart slug={f.wa} artista={id} n={f.n} solo={faltan.length > con.length} ir={ir} />}
        {!!faltan.length && <>
          <button type="button" className="boton suave ancho" aria-expanded={sin} onClick={() => setSin(!sin)}>{sin ? 'Ocultar' : 'Ver'} {faltan.length} sin imagen</button>
          {sin && <ul className="sin-foto">{faltan.map((o) => <li key={o.id}><button type="button" onClick={() => abrirObra(ir, { ...o, p: f.n })}><b>{o.t}</b><small>{o.a || 'Sin fecha'}</small></button></li>)}</ul>}
        </>}
      </div>}
    </section>
  );
}
