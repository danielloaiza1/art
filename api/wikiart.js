// Función de Vercel: consulta WikiArt con las claves guardadas en el servidor.
// Las claves viven en WIKIART_ACCESS y WIKIART_SECRET, nunca en la app ni en el repositorio.
// API: https://docs.google.com/document/d/1T926unU7mx9Blmx3c8UE0UQTnO3MrDbXTGYVerVQFDU
const BASE = 'https://www.wikiart.org';
const DIA = 86400;
const RELOGIN = 6 * 60 * 1000; // el plan gratis admite 10 sesiones por hora
let sesion = null, abriendo = null, intento = -Infinity;
const ids = new Map(); // artistUrl → id de WikiArt

class Fallo extends Error { constructor(estado, texto) { super(texto); this.estado = estado; } }

async function traer(ruta, params) {
  let r;
  try { r = await fetch(`${BASE}${ruta}?${new URLSearchParams(params)}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) }); }
  catch { throw new Fallo(504, 'WikiArt no respondió.'); } // sin detalles: la dirección lleva las claves
  const texto = await r.text();
  let datos = null;
  try { datos = JSON.parse(texto); } catch { /* respuesta que no es JSON */ }
  return { estado: r.status, datos };
}

// La documentación no dice cómo se llama el campo de la sesión: se busca por nombre
export const claveDeSesion = (d) => (typeof d === 'string' ? d : Object.entries(d || {}).find(([k, v]) => /session/i.test(k) && typeof v === 'string' && v)?.[1]) || null;

async function abrirSesion() {
  if (Date.now() - intento < RELOGIN) throw new Fallo(503, 'WikiArt no aceptó la sesión. Prueba en unos minutos.');
  intento = Date.now();
  const { estado, datos } = await traer('/en/Api/2/login', { accessCode: process.env.WIKIART_ACCESS, secretCode: process.env.WIKIART_SECRET });
  sesion = estado === 200 ? claveDeSesion(datos) : null;
  if (!sesion) { console.error('WikiArt login', estado, datos ? Object.keys(datos).join(',') : 'sin JSON'); throw new Fallo(502, `WikiArt rechazó el acceso (${estado}).`); }
}

async function consultar(metodo, params) {
  for (let n = 0; n < 2; n++) {
    if (!sesion) await (abriendo ||= abrirSesion().finally(() => { abriendo = null; }));
    const usada = sesion;
    const { estado, datos } = await traer(`/es/api/2/${metodo}`, { ...params, authSessionKey: usada });
    if (estado === 404) return null;
    if (estado === 429) throw new Fallo(429, 'Se alcanzó el límite de WikiArt. Prueba más tarde.');
    if (estado === 200 && datos) return datos;
    if (estado !== 401 && estado !== 403) { console.error('WikiArt', metodo, estado); throw new Fallo(502, `WikiArt respondió con un error (${estado}).`); }
    if (sesion === usada) sesion = null; // sesión vencida: se abre otra, una sola vez
  }
  throw new Fallo(502, 'WikiArt rechazó la consulta.');
}

// «PaintingsByArtist» pide el id interno; se obtiene de una obra cualquiera del artista
async function idDeArtista(slug) {
  if (ids.has(slug)) return ids.get(slug);
  const r = await consultar('PaintingSearch', { term: slug.replace(/-/g, ' '), imageFormat: 'PinterestSmall' });
  const id = r?.data?.find((o) => o.artistUrl === slug)?.artistId || null;
  if (id) ids.set(slug, id);
  return id;
}

const breve = (o) => ({ id: o.id, t: o.title, a: o.completitionYear || '', img: o.image });
// A partir de la segunda página WikiArt ignora «imageFormat» y manda la foto grande; la miniatura existe para todas
const enMiniatura = (o) => ({ ...breve(o), img: o.image && `${o.image.replace(/![a-z]+\.jpg$/i, '')}!PinterestLarge.jpg` });
// El marcador de página llega ya codificado (%2b); al enviarlo se codifica otra vez
const decodificar = (t) => { try { return decodeURIComponent(t); } catch { return t; } };
const limpio = (t) => (t || '').replace(/\[\/?[a-z]+[^\]]*\]/gi, '').replace(/<[^>]+>/g, '').replace(/\r/g, '').trim();

export async function GET(request) {
  const p = new URL(request.url).searchParams, op = p.get('op');
  const json = (datos, cache = 0, status = 200) => Response.json(datos, { status, headers: { 'Cache-Control': cache ? `public, max-age=3600, s-maxage=${cache}` : 'no-store' } });
  const hayClaves = !!(process.env.WIKIART_ACCESS && process.env.WIKIART_SECRET);
  try {
    if (op === 'estado') return json({ listo: hayClaves });
    if (!hayClaves) throw new Fallo(503, 'Faltan las claves de WikiArt en el servidor.');
    if (op === 'artista') {
      const slug = p.get('artista') || '';
      const sigue = decodificar(p.get('sigue') || ''); // por si llega una marca antigua, aún codificada
      if (!/^[a-z0-9-]{2,90}$/.test(slug) || sigue.length > 600) throw new Fallo(400, 'Petición no válida.');
      const id = await idDeArtista(slug);
      const r = id && await consultar('PaintingsByArtist', { id, imageFormat: 'PinterestLarge', ...(sigue && { paginationToken: sigue }) });
      return json({ obras: (r?.data || []).map(enMiniatura), sigue: r?.hasMore && r.paginationToken ? decodificar(r.paginationToken) : null }, DIA);
    }
    if (op === 'obra') {
      const id = p.get('id') || '';
      if (!/^[a-z0-9-]{6,40}$/i.test(id)) throw new Fallo(400, 'Petición no válida.');
      const o = await consultar('Painting', { id, imageFormat: 'HD' });
      if (!o) throw new Fallo(404, 'WikiArt ya no tiene esta obra.');
      return json({ ...breve(o), medios: (o.media || []).filter(Boolean), museos: (o.galleries || []).filter(Boolean), texto: limpio(o.description), enlace: `${BASE}/es/${o.artistUrl}/${o.url}` }, DIA);
    }
    throw new Fallo(400, 'Petición no válida.');
  } catch (e) {
    if (!(e instanceof Fallo)) console.error('wikiart', e.name);
    return json({ error: e instanceof Fallo ? e.message : 'Algo salió mal en el servidor.' }, 0, e.estado || 500);
  }
}
