// WikiArt, a través de la función api/wikiart.js. Donde no existe (GitHub Pages) o no tiene claves, la app sigue sin ella.
const pedir = async (params) => {
  let r;
  try { r = await fetch(`./api/wikiart?${new URLSearchParams(params)}`); } catch { throw new Error('No hay conexión.'); }
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw new Error(d?.error || 'WikiArt no está disponible.');
  return d;
};
let estado = null;
export const hayWikiart = () => (estado ||= pedir({ op: 'estado' }).then((d) => d.listo === true, () => false));

const aObra = (o) => ({ id: `wa:${o.id}`, t: o.t, a: o.a, img: o.img });
export async function obrasWikiart(slug, sigue) {
  const d = await pedir({ op: 'artista', artista: slug, ...(sigue && { sigue }) });
  return { obras: d.obras.map(aObra), sigue: d.sigue };
}
export const esWikiart = (id) => String(id).startsWith('wa:');
export async function detalleWikiart(id) {
  const d = await pedir({ op: 'obra', id: id.slice(3) });
  return { o: { ...aObra(d), p: d.p, m: d.medios.map((x) => x[0].toUpperCase() + x.slice(1)).join(', '), u: d.museos[0] || '', enlace: d.enlace }, parrafos: d.texto.split(/\n+/).map((x) => x.trim()).filter(Boolean) };
}
