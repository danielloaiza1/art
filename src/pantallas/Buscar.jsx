import { useEffect, useRef, useState } from 'react';
import { buscar, lugares } from '../lib/wikidata.js';
import { Cargando, Cuadricula, Fallo, Icono, Redondo, Retrato } from '../piezas.jsx';
import { useGuardado } from '../lib/guardado.js';

let ultima = { texto: '', r: null }; // al volver de una obra, la búsqueda sigue ahí

export const FilaArtista = ({ a, ir }) => (
  <button type="button" className="fila-artista" onClick={() => ir('artista', { id: a.id, n: a.n })}>
    <Retrato a={a} />
    <span className="datos"><b>{a.n}</b><small>{[a.desc, a.v].filter(Boolean).join(' · ') || 'Ver todas sus obras'}</small></span><Icono n="sig" t={20} />
  </button>
);

const cifra = (n) => n.toLocaleString('es');
export const FilaLugar = ({ l, ir }) => (
  <button type="button" className="fila-artista" onClick={() => ir('lugar', { id: l.id, n: l.n, tipo: l.tipo })}>
    <span className="retrato lugar"><Icono n="lugar" t={26} /></span>
    <span className="datos"><b>{l.n}</b><small>{l.tipo === 'ciudad' ? `Ciudad · ${cifra(l.obras)} obras en sus museos` : `Museo · ${cifra(l.obras)} obras`}</small></span><Icono n="sig" t={20} />
  </button>
);

export default function Buscar({ ir, volver }) {
  const [texto, setTexto] = useState(ultima.texto), [e, setE] = useState(ultima.r ? { estado: 'listo', ...ultima.r } : { estado: 'quieto' });
  const campo = useRef(null), turno = useRef(0), { artistas: seguidos } = useGuardado();

  const lanzar = async (t) => {
    const yo = ++turno.current;
    if (t.trim().length < 3) { ultima = { texto: t, r: null }; setE({ estado: 'quieto' }); return; }
    setE((x) => ({ ...x, estado: 'cargando', lugares: null }));
    // Museos y ciudades van por su lado: si tardan o fallan, el resto de la búsqueda no espera
    const sitios = lugares(t).catch(() => []);
    try {
      const r = await buscar(t);
      if (yo !== turno.current) return;
      ultima = { texto: t, r: { ...r, lugares: null } }; setE({ estado: 'listo', ...r, lugares: null });
      const l = await sitios;
      if (yo === turno.current) { ultima = { texto: t, r: { ...r, lugares: l } }; setE((x) => ({ ...x, lugares: l })); }
    } catch (error) {
      const l = await sitios; // sin artistas ni obras, quizá sí haya un museo o una ciudad
      if (yo !== turno.current) return;
      if (l.length) { ultima = { texto: t, r: { artistas: [], obras: [], lugares: l } }; setE({ estado: 'listo', artistas: [], obras: [], lugares: l }); }
      else setE({ estado: 'error', error });
    }
  };
  useEffect(() => { if (!ultima.r) campo.current?.focus(); }, []);
  useEffect(() => { if (texto === ultima.texto) return; const r = setTimeout(() => lanzar(texto), 600); return () => clearTimeout(r); }, [texto]);

  const nada = e.estado === 'listo' && e.lugares && !e.lugares.length && !e.artistas.length && !e.obras.length;
  return (
    <section className="pantalla desliza lista" data-scroll aria-label="Buscar">
      <form className="buscador" role="search" onSubmit={(ev) => { ev.preventDefault(); campo.current.blur(); lanzar(texto); }}>
        <Redondo icono="atras" nombre="Volver" className="blanco" onClick={volver} />
        <label className="campo vivo"><Icono n="lupa" t={20} /><input ref={campo} type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" aria-label="Busca una obra o artista" placeholder="Pandemonium, Canaletto, Louvre…" value={texto} onChange={(ev) => setTexto(ev.target.value)} /></label>
      </form>
      {e.estado === 'quieto' && <>
        <h2>Artistas que sigues</h2>
        <div>{seguidos.map((a) => <FilaArtista key={a.id} a={a} ir={ir} />)}</div>
      </>}
      {e.estado === 'cargando' && <Cargando texto="Buscando…" />}
      {e.estado === 'error' && <Fallo error={e.error} reintentar={() => lanzar(texto)} />}
      {nada && <p className="bajada">No encontré nada con «{texto}». Prueba con el título en otro idioma, solo con el apellido del artista o con el nombre de un museo o una ciudad.</p>}
      {e.estado === 'listo' && <div className="entra">
        {!!e.lugares?.length && <><h2>Lugares</h2><div>{e.lugares.map((l) => <FilaLugar key={l.id} l={l} ir={ir} />)}</div></>}
        {!!e.artistas.length && <><h2>Artistas</h2><div>{e.artistas.map((a) => <FilaArtista key={a.id} a={a} ir={ir} />)}</div></>}
        {!!e.obras.length && <><h2>Obras</h2><Cuadricula obras={e.obras} ir={ir} /></>}
        {!e.lugares && <p className="nota-lugares">Buscando museos y ciudades…</p>}
      </div>}
    </section>
  );
}
