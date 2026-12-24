// Índice de obras por estilo, ya ordenado por fama: public/catalogo/<estilo>.json
// Cada obra trae lo justo para la lista; la ficha se pide al abrirla. Lo genera herramientas/catalogo.mjs.
const COMMONS = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/', RUTA = 'http://commons.wikimedia.org/wiki/Special:FilePath/';
export const empacar = (o) => [o.id, o.t, o.p, o.artista || '', o.a, o.img.replace(RUTA, '~'), o.vista ? o.vista.replace(COMMONS, '~') : 0];
export const desempacar = ([id, t, p, artista, a, img, vista]) => ({ id, t, p, artista, a, img: img.replace('~', RUTA), ...(vista && { vista: vista.replace('~', COMMONS) }), ...(!img.startsWith('~') && { reducida: true }) });

const hechos = {};
export const indice = (id) => (hechos[id] ||= fetch(`./catalogo/${id}.json`).then((r) => { if (!r.ok) throw new Error('sin índice'); return r.json(); })
  .then((d) => ({ obras: d.obras.map(desempacar).filter((o) => !/genid/.test(o.img + o.p)), siguiente: d.siguiente })).catch((e) => { delete hechos[id]; throw e; }));
