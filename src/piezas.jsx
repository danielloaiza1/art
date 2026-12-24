// Piezas compartidas por las pantallas
import { useEffect, useRef, useState } from 'react';
import { alternarObra, useGuardado } from './lib/guardado.js';
import { ANCHO, foto } from './lib/wikidata.js';
import { preferirPropia, propia } from './lib/propias.js';

const TRAZOS = {
  atras: <path d="M21 12H4M10 6l-6 6 6 6" />, sig: <path d="M3 12h17M14 6l6 6-6 6" />, cerrar: <path d="M5 5l14 14M19 5L5 19" />,
  lugar: <><path d="M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2.5 10L12 3.5l9.5 6.5z" /></>,
  lupa: <><circle cx="10.5" cy="10.500" r="6.500" /><path d="M15.500 15.500L21 21" /></>, ampliar: <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />,
  mas: <path d="M12 5v14M5 12h14" />, listo: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  reloj: <path d="M12 6.500v6l3.500 2" />, pincel: <path d="M17 7l-6 6M10.500 13c-1.800 0-2.300 1.400-2.500 2.800-.1.700-.6 1.300-1.200 1.600 2.200.8 5.200.3 5.200-2.500 0-1-.6-1.900-1.500-1.900z" />, medida: <path d="M7.500 10.500v-3h3M16.500 13.500v3h-3M7.500 7.500l9 9" />,
};
export const Icono = ({ n, t = 24, color = 'currentColor' }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{TRAZOS[n]}</svg>
);
export const Redondo = ({ icono, nombre, className = '', children, ...r }) => (
  <button type="button" className={`redondo ${className}`} aria-label={nombre} {...r}>{children || <Icono n={icono} t={22} />}</button>
);

export const Marcador = ({ lleno = true, color = '#A64E7B' }) => (
  <svg width="16" height="19" viewBox="0 0 18 20" aria-hidden="true"><path d="M3 1h12a1.500 1.500 0 011.500 1.500V19L9 14l-7.500 5V2.500A1.500 1.500 0 013 1z" fill={lleno ? color : 'none'} stroke={color} strokeWidth="1.800" strokeLinejoin="round" /></svg>
);
export function Guardar({ obra, className }) {
  const esta = !!useGuardado().obras[obra.id];
  return <Redondo nombre={esta ? 'Quitar de mi colección' : 'Guardar en mi colección'} aria-pressed={esta} className={className} onClick={() => alternarObra(obra)}><Marcador lleno={esta} /></Redondo>;
}

// Con muchas miniaturas a la vez, Wikimedia rechaza alguna: se reintenta dos veces antes de rendirse
function useImagen(src) {
  const [intento, setIntento] = useState(0), reloj = useRef(0);
  useEffect(() => { setIntento(0); return () => clearTimeout(reloj.current); }, [src]);
  return { falla: intento > 2, clave: intento, onError: () => { reloj.current = setTimeout(() => setIntento((n) => n + 1), intento < 2 ? 1500 * (intento + 1) + Math.random() * 1500 : 0); } };
}

export function Retrato({ a, className = '' }) {
  const src = foto(a, ANCHO.mini), im = useImagen(src);
  return <span className={`retrato ${className}`}>{src && !im.falla ? <img key={im.clave} src={src} alt="" loading="lazy" onError={im.onError} /> : (a?.n || '?')[0]}</span>;
}

// Imagen con respaldo: si falla o no existe, muestra el título sobre un color
export function Pintura({ obra, ancho = ANCHO.mini, alt = '', style, className = '' }) {
  const base = foto(obra, ancho), im = useImagen(base);
  // «vista»: miniatura directa del índice, sin pasar por la redirección de Commons. Si falla, se usa la normal
  const src = obra.vista && ancho === ANCHO.mini && !im.clave ? obra.vista : base;
  if (!src || im.falla) return <span className={`sin-imagen ${className}`} style={style}><span>{obra.t}</span></span>;
  return <img key={im.clave} className={className} style={style} src={src} alt={alt} loading="lazy" decoding="async" draggable="false" onError={im.onError} />;
}

export const abrirObra = (ir, o) => { const id = preferirPropia(o.id); ir('obra', id === o.id ? { id, previa: o } : { id }); };

// Las obras propias con imagen en WikiArt usan esa: la de Wikidata no siempre existe
const fotoSegura = (o) => { const m = propia(preferirPropia(o.id)); return m?.wikiart ? { ...o, img: m.img } : o; };

export function Cuadricula({ obras, ir, conAutor = true }) {
  const [n, setN] = useState(24), fin = useRef(null);
  useEffect(() => {
    if (!fin.current) return;
    const vigia = new IntersectionObserver(([e]) => e.isIntersecting && setN((x) => x + 24), { rootMargin: '900px' });
    vigia.observe(fin.current);
    return () => vigia.disconnect();
  }, [obras.length, n]);
  return (
    <>
      <div className="cuadricula">
        {obras.slice(0, n).map((o) => (
          <button type="button" key={o.id} onClick={() => abrirObra(ir, o)}>
            <Pintura obra={fotoSegura(o)} />
            <span className="t">{o.t}</span>
            <span className="sub">{[conAutor && o.p, o.a].filter(Boolean).join(', ')}</span>
          </button>
        ))}
      </div>
      {n < obras.length && <div ref={fin} style={{ height: 1 }} />}
    </>
  );
}

export const Cargando = ({ texto }) => <p className="aviso" role="status"><span className="punto" aria-hidden="true" />{texto}</p>;
export const Fallo = ({ error, reintentar }) => (
  <div className="aviso-caja" role="alert"><p>{error.message || 'Algo salió mal.'}</p><button type="button" className="boton" onClick={reintentar}>Reintentar</button></div>
);

// Ejecuta una carga y ofrece estado, error y reintento
export function useCarga(funcion, claves) {
  const [e, setE] = useState({ estado: 'cargando' }), [intento, setIntento] = useState(0);
  useEffect(() => {
    let vivo = true;
    setE({ estado: 'cargando' });
    funcion().then((datos) => vivo && setE({ estado: 'listo', datos }), (error) => vivo && setE({ estado: 'error', error }));
    return () => { vivo = false; };
  }, [...claves, intento]);
  return { ...e, reintentar: () => setIntento((x) => x + 1) };
}

export const Curva = ({ color = 'var(--rosa)' }) => (
  <svg className="curva" aria-hidden="true" viewBox="0 0 390 110" preserveAspectRatio="none"><path d="M0 0C0 32 26 58 62 58H326C362 58 390 82 390 110H0Z" fill={color} /></svg>
);
