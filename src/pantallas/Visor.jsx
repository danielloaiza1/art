// Pintura completa: pellizca o toca dos veces para acercarte. Con detalles propios, también los recorre.
import { useEffect, useRef, useState } from 'react';
import { ANCHO, foto } from '../lib/wikidata.js';
import { Redondo } from '../piezas.jsx';

const lim = (v, a, b) => Math.max(a, Math.min(b, v));

export default function Visor({ obra, inicio, cerrar }) {
  const d = obra.d || [], hoja = d.length ? 218 : 0;
  const [i, setI] = useState(inicio), [ar, setAr] = useState(obra.ar || null), [v, setV] = useState({ z: 1, x: 0, y: 0 }), [suave, setSuave] = useState(true);
  const [caja, setCaja] = useState({ W: 390, H: 844 }), ref = useRef(null), dedos = useRef(new Map()), gesto = useRef(null), toque = useRef(0);

  useEffect(() => { const m = () => setCaja({ W: ref.current.clientWidth, H: ref.current.clientHeight }); m(); const ro = new ResizeObserver(m); ro.observe(ref.current); return () => ro.disconnect(); }, []);
  const { W, H } = caja, alto = H - hoja, r = ar || 1;
  const iw = Math.min(W - (hoja ? 32 : 0), (alto - (hoja ? 108 : 0)) * r), ih = iw / r;
  const cy = hoja ? (alto + 60) / 2 : alto / 2;

  // x, y: desplazamiento respecto del centro. Se frena en los bordes de la imagen.
  const ajustar = ({ z, x, y }) => {
    const zz = lim(z, 1, 8), mx = Math.max(0, (iw * zz - W) / 2), my = Math.max(0, (ih * zz - alto) / 2 + (hoja ? 40 : 0));
    return zz === 1 ? { z: 1, x: 0, y: 0 } : { z: zz, x: lim(x, -mx, mx), y: lim(y, -my, my) };
  };
  useEffect(() => {
    setSuave(true);
    if (i < 0 || !d[i]) { setV({ z: 1, x: 0, y: 0 }); return; }
    const z = lim(.95 * Math.min(W, alto) / (.42 * Math.min(iw, ih)), 2.1, 4.2);
    setV(ajustar({ z, x: (.5 - d[i][0]) * iw * z, y: (.5 - d[i][1]) * ih * z }));
  }, [i, W, H, ar]);

  const medir = () => { const [a, b] = [...dedos.current.values()]; return { cx: b ? (a.x + b.x) / 2 : a.x, cy: b ? (a.y + b.y) / 2 : a.y, dist: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }; };
  const empezar = () => { gesto.current = dedos.current.size ? { ...medir(), v } : null; };
  const bajar = (e) => {
    const c = ref.current.getBoundingClientRect(); dedos.current.set(e.pointerId, { x: e.clientX - c.left, y: e.clientY - c.top }); e.currentTarget.setPointerCapture?.(e.pointerId); setSuave(false); empezar(); gesto.current.movio = false;
  };
  const mover = (e) => {
    if (!dedos.current.has(e.pointerId) || !gesto.current) return;
    const c = ref.current.getBoundingClientRect(); dedos.current.set(e.pointerId, { x: e.clientX - c.left, y: e.clientY - c.top });
    const g = gesto.current, m = medir(), k = g.dist ? m.dist / g.dist : 1, z = lim(g.v.z * k, 1, 8), f = z / g.v.z;
    if (Math.hypot(m.cx - g.cx, m.cy - g.cy) > 6 || k !== 1) g.movio = true;
    const px = g.cx - W / 2, py = g.cy - cy;
    setV(ajustar({ z, x: m.cx - W / 2 - (px - g.v.x) * f, y: m.cy - cy - (py - g.v.y) * f }));
  };
  const subir = (e) => {
    const g = gesto.current, p = dedos.current.get(e.pointerId); dedos.current.delete(e.pointerId);
    if (g && !g.movio && !dedos.current.size && p) {
      const ahora = performance.now();
      if (ahora - toque.current < 320) { toque.current = 0; setSuave(true); setV(v.z > 1.05 ? { z: 1, x: 0, y: 0 } : ajustar({ z: 2.8, x: -(p.x - W / 2) * 1.8, y: -(p.y - cy) * 1.8 })); } else toque.current = ahora;
    }
    empezar();
  };
  const rueda = (e) => { setSuave(false); const c = ref.current.getBoundingClientRect(), px = e.clientX - c.left - W / 2, py = e.clientY - c.top - cy; setV((o) => { const z = lim(o.z * Math.exp(-e.deltaY / 400), 1, 8), f = z / o.z; return ajustar({ z, x: px - (px - o.x) * f, y: py - (py - o.y) * f }); }); };

  const x0 = W / 2 - iw / 2 * v.z + v.x, y0 = cy - ih / 2 * v.z + v.y, tr = suave ? 'transform .6s cubic-bezier(.3,.7,.2,1)' : 'none';
  return (
    <div className="visor" role="dialog" aria-modal="true" aria-label={`${obra.t}, completa`} ref={ref}>
      <div className="lienzo" onPointerDown={bajar} onPointerMove={mover} onPointerUp={subir} onPointerCancel={subir} onWheel={rueda}>
        <img src={obra.propia ? obra.grande || obra.img : foto(obra, ANCHO.grande)} alt={`${obra.t}, de ${obra.p}`} draggable="false" onLoad={(e) => setAr(e.target.naturalWidth / e.target.naturalHeight)} style={{ width: iw, height: ih, opacity: ar ? 1 : 0, transform: `translate(${x0}px,${y0}px) scale(${v.z})`, transition: tr }} />
      </div>
      {i < 0 && v.z === 1 && d.map((p, n) => <button type="button" className="numero" key={p[2]} aria-label={p[2]} onClick={() => setI(n)} style={{ transform: `translate(${x0 + p[0] * iw - 22}px,${y0 + p[1] * ih - 22}px)` }}><span>{n + 1}</span></button>)}
      <Redondo icono="cerrar" nombre="Cerrar" className="claro arriba-der" onClick={cerrar} />
      {!!hoja && <div className="hoja-visor">
        <h2>{i < 0 ? obra.t : d[i][2]}</h2><p>{i < 0 ? 'Toca un número, o pellizca para acercarte.' : d[i][3]}</p>
        <div><button type="button" className="simple" onClick={() => { setI(-1); setSuave(true); setV({ z: 1, x: 0, y: 0 }); }}>{i < 0 ? `${d.length} detalles` : 'Ver entera'}</button><button type="button" className="boton" onClick={() => setI(i < d.length - 1 ? i + 1 : -1)}>{i < 0 ? 'Empezar' : i < d.length - 1 ? 'Siguiente detalle' : 'Terminar'}</button></div>
      </div>}
    </div>
  );
}
