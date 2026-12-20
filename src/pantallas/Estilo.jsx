import { useEffect, useRef } from 'react';
import { indice } from '../lib/indice.js';
import { ESTILOS, PALETAS } from '../datos/estilos.js';
import { orbe, propia } from '../lib/propias.js';
import { pintar, quieto, textura } from '../lib/esfera.js';
import { Curva, Guardar, Icono, Pintura, Redondo } from '../piezas.jsx';
import { giros, HERO } from './Sistema.jsx';

export function Planeta({ id }) {
  const cv = useRef(null);
  useEffect(() => {
    let raf = 0, vivo = true, n = 0, antes = 0; const i = ESTILOS.findIndex((e) => e.id === id);
    textura(id).then((T) => {
      const paso = (t) => {
        if (!vivo || !cv.current) return;
        if (antes) giros[i] += Math.min(50, t - antes) * .02; antes = t;
        if (n++ % 2 === 0) pintar(cv.current, T, 420, Math.floor(giros[i]), -.42, -.5, .757);
        if (!quieto()) raf = requestAnimationFrame(paso);
      };
      raf = requestAnimationFrame(paso);
    }, () => {});
    return () => { vivo = false; cancelAnimationFrame(raf); };
  }, [id]);
  return <div className="bola heroe" style={{ width: HERO.d, height: HERO.d, left: `calc(${HERO.x * 100}% - ${HERO.d / 2}px)`, top: HERO.y - HERO.d / 2 }}><img src={orbe(id)} alt="" /><canvas ref={cv} /></div>;
}

export default function Estilo({ id, ir, cambiar, volver }) {
  const i = ESTILOS.findIndex((e) => e.id === id), e = ESTILOS[i], s = ESTILOS[(i + 1) % ESTILOS.length];
  useEffect(() => { indice(id).catch(() => {}); }, [id]); // así «Ver más obras» abre al instante
  return (
    <section className="pantalla desliza" data-scroll aria-label={e.n}>
      <div className="portada-estilo" style={{ background: `linear-gradient(200deg, ${e.c1}, ${e.c2})` }}>
        <svg className="lleno" aria-hidden="true" fill="#fff">{[[12, 30, 1.8], [30, 12, 1.6], [22, 50, 1.3], [94, 18, 1.6], [90, 66, 1.8], [40, 64, 1.3]].map(([x, y, r]) => <circle key={x} cx={`${x}%`} cy={`${y}%`} r={r} />)}</svg>
        <Planeta id={id} />
        <Redondo icono="atras" nombre="Volver" className="velo arriba-izq" onClick={volver} />
        <div className="rotulo entra"><h1 style={{ fontSize: e.n.length > 14 ? 37 : 42 }}>{e.n}</h1><p>{e.a} · {e.l}</p></div>
        <Curva />
      </div>
      <p className="entrada">{e.t}</p>
      <div className="fila-titulo"><h2>Para empezar</h2></div>
      <div className="carrusel">
        {e.o.map((k) => { const o = propia(k); return (
          <article className="tarjeta" key={k}>
            <Pintura obra={o} style={{ objectPosition: o.k, ...(o.z && { transform: `scale(${o.z[0]})`, transformOrigin: o.z[1] }) }} />
            <div className="pie-tarjeta"><h3>{o.t}</h3><p>{o.p}, {o.a}</p></div>
            <button type="button" className="cubre" aria-label={`Abrir ${o.t}, de ${o.p}`} onClick={() => ir('obra', { id: k })} />
            <Guardar obra={o} className="claro arriba-der" />
          </article>
        ); })}
      </div>
      <div className="centro"><button type="button" className="boton ancho" onClick={() => ir('mas', { id })}>Ver más obras de este estilo</button></div>
      <div className="hoja">
        <h2>Cómo reconocerlo</h2>
        <div className="rasgos">{e.r.map(([h, p]) => <div key={h}><h3>{h}</h3><p>{p}</p></div>)}</div>
        <h2>Su paleta</h2>
        <div className="paleta">{PALETAS[id].map((c) => <span key={c} style={{ background: c }} />)}</div>
        <p className="nota">{e.f ? `Colores tomados de «${e.f}»` : 'Cielo, arena y sombra: los colores de sus desiertos soñados'}</p>
        <button type="button" className="siguiente" style={{ background: `linear-gradient(100deg, ${s.c1}, ${s.c2})` }} onClick={() => cambiar({ id: s.id })}>
          <img src={orbe(s.id)} alt="" /><span><small>{i === ESTILOS.length - 1 ? 'Volver al primero' : 'Siguiente estilo'}</small><b>{s.n}</b></span><Icono n="sig" />
        </button>
      </div>
    </section>
  );
}
