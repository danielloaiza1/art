// Genera public/catalogo/<estilo>.json: las obras más conocidas de cada estilo, listas para pintar.
// Uso: node herramientas/catalogo.mjs [estilo…]   (tarda unos minutos; necesita acceso a Wikidata y Commons)
import { mkdirSync, writeFileSync } from 'node:fs';
import { ESTILOS } from '../src/datos/estilos.js';
import { empacar } from '../src/lib/indice.js';
import { propia, preferirPropia } from '../src/lib/propias.js';
const MAX = 480, espera = (ms) => new Promise((f) => setTimeout(f, ms));
const original = globalThis.fetch; let antes = 0;
globalThis.fetch = async (u, o = {}) => { // identificarse e ir despacio, como pide Wikimedia
  for (let n = 0; ; n++) {
    await espera(Math.max(0, antes + 400 - Date.now())); antes = Date.now();
    const r = await original(u, { ...o, headers: { 'User-Agent': 'Orbita/1.0 (https://github.com/danielloaiza1/art)' } });
    if ((r.status === 429 || r.status >= 500) && n < 4) { console.log('  pausa', r.status); await espera(8000 * (n + 1)); continue; }
    return r;
  }
};
const { idsDeEstilo, obrasPorId } = await import('../src/lib/wikidata.js');
// Wikidata se cuelga a ratos: se insiste
const insistir = async (f) => { for (let n = 1; ; n++) { try { return await f(); } catch (e) { if (n > 6) throw e; console.log('  intento', n, e.message); await espera(5000 * n); } } };
const RUTA = 'http://commons.wikimedia.org/wiki/Special:FilePath/';
async function vistas(obras) { // dirección exacta de cada miniatura; de paso descubre las fotos que ya no existen
  const de = {}, nombre = (o) => decodeURIComponent(o.img.slice(RUTA.length)), libres = obras.filter((o) => o.img.startsWith(RUTA));
  for (let n = 0; n < libres.length; n += 40) {
    const r = await (await fetch(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: 'query', prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: '330', redirects: '1', format: 'json', formatversion: '2', titles: libres.slice(n, n + 40).map((o) => `File:${nombre(o)}`).join('|') })}`)).json();
    const viene = Object.fromEntries([...(r.query.normalized || []), ...(r.query.redirects || [])].map((x) => [x.to, x.from]));
    for (const p of r.query.pages) { const u = p.imageinfo?.[0]?.thumburl; if (!u) continue; let t = p.title; for (let k = 0; t && k < 4; k++) { de[t] = u.split('?')[0]; t = viene[t]; } }
  }
  return obras.map((o) => (o.img.startsWith(RUTA) ? { ...o, vista: de[`File:${nombre(o)}`] } : o)).filter((o) => !o.img.startsWith(RUTA) || o.vista || propia(preferirPropia(o.id))?.wikiart); // las propias traen su foto
}
mkdirSync('public/catalogo', { recursive: true });
const pedidos = process.argv.slice(2);
for (const { id } of ESTILOS) {
  if (pedidos.length && !pedidos.includes(id)) continue;
  const ids = await insistir(() => idsDeEstilo(id, 0, MAX)), obras = [];
  for (let n = 0; n < ids.length; n += 40) obras.push(...await insistir(() => obrasPorId(ids.slice(n, n + 40))));
  const buenas = await insistir(() => vistas(obras));
  if (buenas.length < 20) throw new Error(`${id}: solo ${buenas.length} obras`);
  writeFileSync(`public/catalogo/${id}.json`, JSON.stringify({ fecha: new Date().toISOString().slice(0, 10), siguiente: ids.length < MAX ? null : MAX, obras: buenas.map(empacar) }));
  console.log(new Date().toISOString().slice(11, 19), id, 'elegidas', ids.length, 'con datos', obras.length, 'con foto', buenas.length);
}
