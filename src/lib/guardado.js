// Lo guardado vive en este dispositivo (localStorage).
import { useSyncExternalStore } from 'react';

const CLAVE = 'orbita-v1';
const INICIAL = {
  obras: {},
  artistas: [
    { id: 'Q42207', n: 'Caravaggio' }, { id: 'Q5598', n: 'Rembrandt' }, { id: 'Q7836', n: 'René Magritte' },
    { id: 'Q5577', n: 'Salvador Dalí' }, { id: 'Q41264', n: 'Johannes Vermeer' }, { id: 'Q182664', n: 'Canaletto' },
    { id: 'Q217648', n: 'Isaac van Ostade' },
  ],
};
let estado = INICIAL;
try { const s = JSON.parse(localStorage.getItem(CLAVE)); if (s?.obras && Array.isArray(s.artistas)) estado = s; } catch { /* primera visita o almacenamiento bloqueado */ }

const oyentes = new Set();
function poner(nuevo) {
  estado = nuevo;
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch { /* sigue en memoria */ }
  oyentes.forEach((f) => f());
}
export const useGuardado = () => useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => estado);

export const sigueA = (id) => estado.artistas.some((a) => a.id === id);
export const tieneObra = (id) => !!estado.obras[id];

export function alternarObra(o) {
  const obras = { ...estado.obras };
  if (obras[o.id]) delete obras[o.id];
  else obras[o.id] = { id: o.id, t: o.t, p: o.p, a: o.a, img: o.img, artista: o.artista, es: o.es, en: o.en, reducida: o.reducida };
  poner({ ...estado, obras });
}
export function alternarArtista(a) {
  const esta = estado.artistas.some((x) => x.id === a.id);
  poner({ ...estado, artistas: esta ? estado.artistas.filter((x) => x.id !== a.id) : [...estado.artistas, { id: a.id, n: a.n }] });
}
