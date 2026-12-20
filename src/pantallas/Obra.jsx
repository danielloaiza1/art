import { useState } from 'react';
import { ESTILOS } from '../datos/estilos.js';
import { guardar, leer } from '../lib/catalogo.js';
import { sigueA, tieneObra } from '../lib/guardado.js';
import { propia } from '../lib/propias.js';
import { ANCHO, detalle, textos } from '../lib/wikidata.js';
import { detalleWikiart, esWikiart } from '../lib/wikiart.js';
import { Cargando, Curva, Fallo, Guardar, Icono, Pintura, Redondo, useCarga } from '../piezas.jsx';
import Visor from './Visor.jsx';

const Dato = ({ icono, color, children }) => <div><span className="chapa" style={{ background: color }}><Icono n={icono} t={26} /></span><p>{children || 'Sin dato'}</p></div>;
const Seccion = ({ h, p }) => <div className="seccion"><h3>{h}</h3>{p.map((x, i) => <p key={i}>{x}</p>)}</div>;

export default function Obra({ id, previa, ir, cambiar, volver }) {
  const mia = propia(id), [tab, setTab] = useState('exp'), [visor, setVisor] = useState(null);
  const c = useCarga(async () => {
    if (mia) return { o: mia, t: null };
    const g = await leer('obras', id);
    if (g) { if (esWikiart(id)) delete g.o.p; return g; } // las primeras fichas guardaron «Dalí Salvador»
    let d, entera = true;
    if (esWikiart(id)) d = await detalleWikiart(id);
    else { const o = await detalle(id); d = { o, t: await textos(o).catch(() => { entera = false; return null; }) }; }
    // La ficha de un artista seguido, o de una obra de la colección, se guarda la primera vez que se abre
    if (entera && (sigueA(previa?.artista || d.o.artista) || tieneObra(id))) guardar('obras', id, d);
    return d;
  }, [id]);
  const o = mia || { ...previa, ...c.datos?.o }, t = c.datos?.t;
  const estilo = ESTILOS.find((e) => e.id === o.estilo), largo = (o.t || '').length;
  const lecturas = mia ? o.i.map(([h, p]) => ({ h, p: [p] })) : t?.interpreta || [];
  const tabs = [['exp', 'Explicación'], ...(lecturas.length ? [['int', 'Interpretación']] : []), ...(mia ? [['det', 'Detalles']] : [])];
  const listo = mia || c.estado === 'listo';
  const abrir = () => o.img && setVisor(-1);

  return (
    <section className="pantalla" aria-label={o.t}>
      <div className="desliza con-pie" data-scroll>
        <div className="portada">
          <Pintura obra={o} ancho={ANCHO.media} alt={`${o.t}, de ${o.p}`} style={{ objectPosition: o.k || '50% 35%', ...(o.z && { transform: `scale(${o.z[0]})`, transformOrigin: o.z[1] }) }} />
          <div className="sombra" />
          {o.img && <button type="button" className="cubre" aria-label="Ver la obra completa" onClick={abrir} />}
          <Redondo icono="atras" nombre="Volver" className="claro arriba-izq" onClick={volver} />
          {o.id && <Guardar obra={o} className="claro arriba-der" />}
          {o.img && <Redondo icono="ampliar" nombre="Ampliar la pintura" className="claro abajo-der" onClick={abrir} />}
          <div className="titulo-obra"><h1 style={{ fontSize: largo > 42 ? 25 : largo > 20 ? 30 : 36 }}>{o.t}</h1><p>{o.p} {o.v && <span>({o.v})</span>}</p></div>
          <Curva />
        </div>
        <div className="datos-obra">
          <Dato icono="reloj" color="#F3BFE0">{o.a}</Dato><Dato icono="pincel" color="#F7CFA0">{listo ? o.m : '…'}</Dato><Dato icono="medida" color="#A9D8F3">{listo ? o.s : '…'}</Dato>
        </div>
        <div className="hoja texto">
          {!listo && c.estado === 'cargando' && <Cargando texto="Cargando la ficha…" />}
          {c.estado === 'error' && <Fallo {...c} />}
          {listo && <>
            {tabs.length > 1 && <div role="tablist" className="tabs" aria-label="Información de la obra">{tabs.map(([k, n]) => <button type="button" role="tab" key={k} aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>}
            {tab === 'exp' && <div className="entra" lang={t?.idioma}>
              {mia ? <>{o.e.map((x) => <p key={x}>{x}</p>)}<div className="pregunta"><small>Para mirar con calma</small><p>{o.q}</p></div></>
                : t ? <>{t.idioma === 'en' && <p className="nota" lang="es">Este texto solo existe en inglés.</p>}{t.intro.map((x) => <p key={x}>{x}</p>)}{t.explica.map((s) => <Seccion key={s.h} {...s} />)}</>
                  : c.datos?.parrafos?.length ? c.datos.parrafos.map((x, i) => <p key={i}>{x}</p>)
                  : <p>Todavía no hay un artículo sobre esta obra{o.u ? `. Se conserva en ${o.u}` : ''}. Mira las demás de {o.p || 'este artista'} para situarla.</p>}
            </div>}
            {tab === 'int' && <div className="entra" lang={t?.idioma}>{mia && <p className="nota">Lecturas posibles, no respuestas únicas</p>}{lecturas.map((s) => <Seccion key={s.h} {...s} />)}</div>}
            {tab === 'det' && <div className="entra detalles"><p className="nota">Toca uno para acercarte en la pintura</p>{o.d.map((d, n) => <button type="button" key={d[2]} onClick={() => setVisor(n)}><Recorte o={o} d={d} /><span><b>{d[2]}</b><small>{d[3]}</small></span></button>)}</div>}
            {t && <p className="nota fuente">Texto de <a href={t.enlace} target="_blank" rel="noreferrer">Wikipedia</a>, con licencia CC BY-SA. Datos de <a href={`https://www.wikidata.org/wiki/${id}`} target="_blank" rel="noreferrer">Wikidata</a>.</p>}
            {mia?.wikiart && <p className="nota fuente">Imagen de <a href={mia.wikiart} target="_blank" rel="noreferrer">WikiArt</a>.</p>}
            {o.enlace && <p className="nota fuente">Ficha e imagen de <a href={o.enlace} target="_blank" rel="noreferrer">WikiArt</a>.</p>}
            {o.reducida && <p className="nota">Imagen pequeña: la obra tiene derechos de autor y no hay una versión libre más grande.</p>}
            <div className="enlaces">
              {estilo && <button type="button" className="boton suave" onClick={() => ir('estilo', { id: estilo.id })}>{estilo.n}</button>}
              {o.url && <a className="boton suave" href={o.url} target="_blank" rel="noreferrer">Ficha del museo</a>}
              {!o.img && !mia && <a className="boton suave" href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${o.t} ${o.p}`)}`} target="_blank" rel="noreferrer">Buscar la imagen</a>}
              {mia && <button type="button" className="boton suave" onClick={() => { const l = estilo.o; cambiar({ id: l[(l.indexOf(id) + 1) % l.length] }); }}>Siguiente obra</button>}
            </div>
          </>}
        </div>
      </div>
      <div className="barra">
        <p><b>{o.u || (listo ? 'Ubicación sin datos' : '')}</b><small>{o.c}</small></p>
        {o.artista && <button type="button" className="boton" onClick={() => ir('artista', { id: o.artista, n: o.p })}>Más de este artista</button>}
      </div>
      {visor !== null && <Visor obra={o} inicio={visor} cerrar={() => setVisor(null)} />}
    </section>
  );
}

function Recorte({ o, d }) {
  const b = 3.4 * 68, w = o.ar >= 1 ? b * o.ar : b, h = o.ar >= 1 ? b : b / o.ar, lim = (v, min) => Math.max(min, Math.min(0, v));
  return <span className="recorte" aria-hidden="true" style={{ backgroundImage: `url(${o.img})`, backgroundSize: `${w}px ${h}px`, backgroundPosition: `${lim(34 - d[0] * w, 68 - w)}px ${lim(34 - d[1] * h, 68 - h)}px` }} />;
}
