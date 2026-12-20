// Portada en forma de línea de tiempo: cada planeta deja una estela que dura lo que duró el estilo
import { useEffect, useRef } from 'react';
import { ESTELA, ESTILOS, TRAMOS } from '../datos/estilos.js';
import { orbe, propia } from '../lib/propias.js';
import { pintar, quieto, textura } from '../lib/esfera.js';
import { altura, carriles, FILA } from '../lib/tiempo.js';
import { Cabeza, Pie } from './Portada.jsx';
import { giros } from './Sistema.jsx';

const LADO = 58, tramos = ESTILOS.map((e) => TRAMOS[e.id]), inicios = tramos.map(([a]) => a), carril = carriles(tramos);
const centro = (i) => 24 + LADO / 2 + carril[i] * 15; // eje de la estela, en px desde la izquierda
const FONDO = `linear-gradient(${ESTILOS.map((e, i) => `${e.c1} ${i * FILA + FILA * .4}px`).join(', ')})`;

export default function Cronologia({ portada, elegirPortada, ir, azar }) {
  const caja = useRef(null), esferas = useRef([]);
  useEffect(() => {
    let raf = 0, vivo = true, n = 0, antes = 0; const tex = [];
    ESTILOS.forEach((e, i) => textura(e.id).then((t) => { tex[i] = t; }, () => {}));
    const paso = (t) => {
      if (!vivo) return;
      const dt = antes ? Math.min(50, t - antes) : 16; antes = t; n++;
      const H = caja.current.clientHeight;
      ESTILOS.forEach((e, i) => {
        const cv = esferas.current[i]; if (!cv || !tex[i]) return;
        if (!quieto()) giros[i] += dt * .022;
        if ((n + i) % 3 && cv.style.opacity === '1') return;
        const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) return;
        pintar(cv, tex[i], 144, Math.floor(giros[i]), -.42, -.5, .757);
      });
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => { vivo = false; cancelAnimationFrame(raf); };
  }, []);

  return (
    <section className="pantalla" aria-label="Cronología de estilos" ref={caja}>
      <div className="desliza crono" data-scroll style={{ backgroundColor: ESTILOS[0].c1 }}>
        <Cabeza portada={portada} elegir={elegirPortada} ir={ir} texto="Cada estela dura lo que duró el estilo" />
        <ol className="epocas" style={{ height: ESTILOS.length * FILA, background: FONDO }}>
          {ESTILOS.map((e, i) => {
            const y = i * FILA, fin = tramos[i][1], largo = (fin ? altura(fin, inicios) : ESTILOS.length * FILA + 40) - y;
            return (
              <li key={e.id}>
                <span className={`estela ${fin ? '' : 'sigue'}`} aria-hidden="true" style={{ top: y + LADO / 2, left: centro(i) - 5, height: largo - LADO / 2, '--c': ESTELA[e.id] }} />
                <div className="epoca" style={{ top: y, height: FILA }}>
                  <button type="button" className="cubre" aria-label={`${e.n}, ${e.a}`} onClick={() => ir('estilo', { id: e.id })} />
                  <span className="bola" style={{ left: centro(i) - LADO / 2, width: LADO, height: LADO }}><img src={orbe(e.id)} alt="" /><canvas ref={(el) => { esferas.current[i] = el; }} /></span>
                  <h2>{e.n}</h2>
                  <p><b>{e.a}</b>{e.l}</p>
                  <div className="muestras">{e.o.slice(0, 3).map((k) => { const o = propia(k); return <button type="button" key={k} aria-label={`${o.t}, de ${o.p}`} onClick={() => ir('obra', { id: k })}><img src={o.mini} alt="" loading="lazy" onError={(ev) => { ev.target.style.visibility = 'hidden'; }} /></button>; })}</div>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="cierre" style={{ background: ESTILOS.at(-1).c1 }}>Los cuatro primeros estilos se reparten casi cuatro siglos. Los seis siguientes nacen en solo 54 años, por eso ahí las estelas corren juntas.</p>
      </div>
      <Pie ir={ir} azar={azar} />
    </section>
  );
}
