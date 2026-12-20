// WikiArt, a través de la función api/wikiart.js. Donde no existe (GitHub Pages) o no tiene claves, la app sigue sin ella.
import { useSyncExternalStore } from 'react';
import { borrar, guardar, leer } from './catalogo.js';
import { sigueA } from './guardado.js';

const pedir = async (params) => {
  let r;
  try { r = await fetch(`./api/wikiart?${new URLSearchParams(params)}`); } catch { throw new Error('No hay conexión.'); }
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw new Error(d?.error || 'WikiArt no está disponible.');
  return d;
};
let estado = null;
export const hayWikiart = () => (estado ||= pedir({ op: 'estado' }).then((d) => d.listo === true, () => { estado = null; return false; }));

const aObra = (o) => ({ id: `wa:${o.id}`, t: o.t, a: o.a, img: o.img });
export const esWikiart = (id) => String(id).startsWith('wa:');
export async function detalleWikiart(id) {
  const d = await pedir({ op: 'obra', id: id.slice(3) });
  return { o: { ...aObra(d), m: d.medios.filter(Boolean).map((x) => x[0].toUpperCase() + x.slice(1)).join(', '), u: d.museos[0] || '', enlace: d.enlace }, parrafos: d.texto.split(/\n+/).map((x) => x.trim()).filter(Boolean) };
}

// ── Catálogo por artista ────────────────────────────────────
// Vive fuera de las pantallas: la descarga sigue aunque salgas de la página del artista.
const VACIO = { obras: [], sigue: null, hecho: false, cargando: false, error: '' };
const todos = new Map(), oyentes = new Set(), clave = (id) => `${id}:wa`;
const poner = (id, cambios) => { todos.set(id, { ...(todos.get(id) || VACIO), ...cambios }); oyentes.forEach((f) => f()); };
export const useCatalogo = (id) => useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => todos.get(id) || VACIO);
export const completo = (c) => c.hecho && !c.sigue;

const escribir = (id) => { const { obras, sigue, hecho } = todos.get(id); return guardar('artistas', clave(id), { obras, sigue, hecho }); };
export async function recuperar(id) {
  if (todos.has(id)) return;
  const g = await leer('artistas', clave(id));
  // Un marcador de página de otro día puede haber vencido: una descarga a medias se repasa desde el principio
  if (g && !todos.has(id)) poner(id, { ...g, repasar: !!g.sigue });
}
export async function olvidarCatalogo(id) { await borrar('artistas', clave(id)); }
export const repasar = (id) => todos.has(id) && poner(id, { repasar: true, hecho: false, error: '' });

// Una tanda; si sigues al artista, todas, y quedan guardadas
export async function cargarCatalogo({ id, slug, n }) {
  if (todos.get(id)?.cargando) return;
  const c = todos.get(id) || VACIO;
  if (completo(c)) { if (sigueA(id)) await escribir(id); return; }
  let token = c.repasar ? null : c.sigue;
  poner(id, { cargando: true, error: '', repasar: false });
  try {
    for (let pagina = 0; pagina < 80; pagina++) {
      const r = await pedir({ op: 'artista', artista: slug, ...(token && { sigue: token }) });
      const antes = todos.get(id).obras, ya = new Set(antes.map((o) => o.id));
      const fin = !r.sigue || r.sigue === token;
      token = fin ? null : r.sigue;
      poner(id, { obras: [...antes, ...r.obras.map(aObra).filter((o) => !ya.has(o.id)).map((o) => ({ ...o, p: n, artista: id }))], sigue: token, hecho: true });
      if (sigueA(id)) await escribir(id);
      if (fin || !sigueA(id)) break;
      await new Promise((f) => setTimeout(f, 350)); // WikiArt admite 4 consultas por segundo
    }
    poner(id, { cargando: false });
  } catch (e) { poner(id, { cargando: false, error: e.message }); }
}
