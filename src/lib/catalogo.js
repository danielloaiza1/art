// Lo que se queda en el dispositivo: catálogo completo de los artistas seguidos y fichas ya abiertas (IndexedDB).
// Si el almacenamiento falla, todo sigue funcionando con consultas en vivo.
let bd = null;
const abrir = () => (bd ||= new Promise((ok, mal) => {
  const r = indexedDB.open('orbita-catalogo', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('artistas'); r.result.createObjectStore('obras'); };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => mal(r.error);
}).catch((e) => { bd = null; throw e; }));

async function hacer(almacen, modo, f) {
  try {
    const d = await abrir();
    return await new Promise((ok, mal) => {
      const t = d.transaction(almacen, modo), r = f(t.objectStore(almacen));
      t.oncomplete = () => ok(r.result);
      t.onerror = t.onabort = () => mal(t.error);
    });
  } catch { return undefined; }
}
export const leer = (almacen, id) => hacer(almacen, 'readonly', (s) => s.get(id));
export const borrar = (almacen, id) => hacer(almacen, 'readwrite', (s) => s.delete(id));
// true si quedó escrito
export const guardar = async (almacen, id, datos) => {
  navigator.storage?.persist?.().catch(() => {});
  return (await hacer(almacen, 'readwrite', (s) => s.put(datos, id))) !== undefined;
};
