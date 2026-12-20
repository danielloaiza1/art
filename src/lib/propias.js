// Las 32 obras con texto propio, en el mismo formato que las de Wikidata.
import { ESTILOS } from '../datos/estilos.js';
import { ARTISTA_Q, OBRAS, OBRA_POR_Q, PROPORCION } from '../datos/obras.js';

export const propia = (clave) => {
  const o = OBRAS[clave];
  return o && { ...o, id: clave, propia: true, artista: ARTISTA_Q[o.p], img: o.g ? `${o.g}!Large.jpg` : `./obras/${clave}.jpg`, mini: o.g ? `${o.g}!PinterestLarge.jpg` : `./obras/mini/${clave}.jpg`, grande: o.g, wikiart: o.w && `https://www.wikiart.org/es/${o.w}`, ar: PROPORCION[clave], estilo: ESTILOS.find((e) => e.o.includes(clave)).id };
};
// Si Wikidata devuelve una obra que ya tiene texto propio, se abre esa ficha
export const preferirPropia = (id) => OBRA_POR_Q[id] || id;
export const TODAS = ESTILOS.flatMap((e) => e.o);
export const orbe = (id) => `./esferas/orb-${id}.webp`;
