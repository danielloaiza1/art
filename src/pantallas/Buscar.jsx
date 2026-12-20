import { useEffect, useRef, useState } from 'react';
import { ANCHO, buscar, foto } from '../lib/wikidata.js';
import { Cargando, Cuadricula, Fallo, Icono, Redondo } from '../piezas.jsx';
import { useGuardado } from '../lib/guardado.js';

let ultima = { texto: '', r: null }; // al volver de una obra, la búsqueda sigue ahí

export const FilaArtista = ({ a, ir }) => (
  <button type="button" className="fila-artista" onClick={() => ir('artista', { id: a.id, n: a.n })}>
    <span className="retrato">{a.img ? <img src={foto(a, ANCHO.mini)} alt="" loading="lazy" /> : a.n[0]}</span>
    <span className="datos"><b>{a.n}</b><small>{[a.desc, a.v].filter(Boolean).join(' · ') || 'Ver todas sus obras'}</small></span><Icono n="sig" t={20} />
  </button>
);

export default function Buscar({ ir, volver }) {
  const [texto, setTexto] = useState(ultima.texto), [e, setE] = useState(ultima.r ? { estado: 'listo', ...ultima.r } : { estado: 'quieto' });
  const campo = useRef(null), turno = useRef(0), { artistas: seguidos } = useGuardado();

  const lanzar = async (t) => {
    const yo = ++turno.current;
    if (t.trim().length < 3) { ultima = { texto: t, r: null }; setE({ estado: 'quieto' }); return; }
    setE((x) => ({ ...x, estado: 'cargando' }));
    try { const r = await buscar(t); if (yo === turno.current) { ultima = { texto: t, r }; setE({ estado: 'listo', ...r }); } }
    catch (error) { if (yo === turno.current) setE({ estado: 'error', error }); }
  };
  useEffect(() => { if (!ultima.r) campo.current?.focus(); }, []);
  useEffect(() => { if (texto === ultima.texto) return; const r = setTimeout(() => lanzar(texto), 600); return () => clearTimeout(r); }, [texto]);

  const nada = e.estado === 'listo' && !e.artistas.length && !e.obras.length;
  return (
    <section className="pantalla desliza lista" data-scroll aria-label="Buscar">
      <form className="buscador" role="search" onSubmit={(ev) => { ev.preventDefault(); campo.current.blur(); lanzar(texto); }}>
        <Redondo icono="atras" nombre="Volver" className="blanco" onClick={volver} />
        <label className="campo vivo"><Icono n="lupa" t={20} /><input ref={campo} type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" aria-label="Busca una obra o artista" placeholder="Pandemonium, Canaletto…" value={texto} onChange={(ev) => setTexto(ev.target.value)} /></label>
      </form>
      {e.estado === 'quieto' && <>
        <h2>Artistas que sigues</h2>
        <div>{seguidos.map((a) => <FilaArtista key={a.id} a={a} ir={ir} />)}</div>
      </>}
      {e.estado === 'cargando' && <Cargando texto="Buscando…" />}
      {e.estado === 'error' && <Fallo error={e.error} reintentar={() => lanzar(texto)} />}
      {nada && <p className="bajada">No encontré nada con «{texto}». Prueba con el título en otro idioma o solo con el apellido del artista.</p>}
      {e.estado === 'listo' && <div className="entra">
        {!!e.artistas.length && <><h2>Artistas</h2><div>{e.artistas.map((a) => <FilaArtista key={a.id} a={a} ir={ir} />)}</div></>}
        {!!e.obras.length && <><h2>Obras</h2><Cuadricula obras={e.obras} ir={ir} /></>}
      </div>}
    </section>
  );
}
