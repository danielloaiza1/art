import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { desempacar, empacar } from '../src/lib/indice.js';
import { altura, carriles, FILA } from '../src/lib/tiempo.js';
import { estiloDe, foto, partir, tecnica } from '../src/lib/wikidata.js';
import { ARTISTA_Q, OBRA_Q, OBRAS, PROPORCION } from '../src/datos/obras.js';
import { ESTELA, ESTILOS, MOVIMIENTOS, PALETAS, PREFERENCIA, TRAMOS } from '../src/datos/estilos.js';

test('técnica: separa material y soporte', () => {
  assert.equal(tecnica(['óleo', 'lienzo']), 'Óleo sobre lienzo');
  assert.equal(tecnica(['lienzo', 'óleo', 'pan de oro']), 'Óleo y pan de oro sobre lienzo');
  assert.equal(tecnica(['lienzo']), 'Lienzo');
  assert.equal(tecnica([]), '');
});
test('textos: omite referencias y separa la interpretación', () => {
  const r = partir('Uno.\nDos.\n\n\n== Descripción ==\nA.\n\n\n=== Simbolismo ===\nB.\n\n\n== Análisis ==\nC.\n\n\n== Referencias ==\nX.\n\n\n=== Notas ===\nY.');
  assert.deepEqual(r, { intro: ['Uno.', 'Dos.'], explica: [{ h: 'Descripción', p: ['A.'] }], interpreta: [{ h: 'Simbolismo', p: ['B.'] }, { h: 'Análisis', p: ['C.'] }] });
});
test('estilo: elige el planeta de artistas con varios movimientos', () => {
  assert.equal(estiloDe(['Q80113', 'Q166713']), 'posimpresionismo'); // Van Gogh
  assert.equal(estiloDe(['Q164800', 'Q166713', 'Q207445']), 'abstraccion'); // Mondrian
  assert.equal(estiloDe(['Q2352880']), 'barroco'); // Rembrandt
  assert.equal(estiloDe(['Q122960']), 'barroco'); // Canaletto
  assert.equal(estiloDe(['Q122960', 'Q37068']), 'romanticismo'); // Goya
  assert.ok(!MOVIMIENTOS.barroco.includes('Q122960'));
  assert.equal(estiloDe(['Q3505455']), 'surrealismo'); // Magritte
  assert.equal(estiloDe(['Q166713', 'Q42934', 'Q39427']), 'posimpresionismo'); // Picasso no arrastra el surrealismo
  assert.equal(estiloDe(['Q42934']), null); // cubismo: sin planeta
});
test('imágenes: Commons pide ancho; Wikipedia se usa tal cual', () => {
  assert.equal(foto({ img: 'http://commons.wikimedia.org/wiki/Special:FilePath/A%20b.jpg' }, 960), 'https://commons.wikimedia.org/wiki/Special:FilePath/A%20b.jpg?width=960');
  assert.equal(foto({ img: 'https://upload.wikimedia.org/wikipedia/en/a.jpg' }), 'https://upload.wikimedia.org/wikipedia/en/a.jpg');
  assert.equal(foto({}), null);
});
test('catálogo propio completo', () => {
  assert.deepEqual([...PREFERENCIA].sort(), Object.keys(MOVIMIENTOS).sort());
  for (const k of ESTILOS.flatMap((e) => e.o)) { assert.ok(OBRAS[k] && PROPORCION[k], k); assert.ok(ARTISTA_Q[OBRAS[k].p], OBRAS[k].p); }
  for (const k of Object.keys(OBRA_Q)) assert.ok(OBRAS[k], k);
});
test('cronología: fechas, carriles y alturas', () => {
  const tramos = ESTILOS.map((e) => TRAMOS[e.id]), inicios = tramos.map(([a]) => a), c = carriles(tramos);
  ESTILOS.forEach((e) => { const [a, b] = TRAMOS[e.id]; assert.equal(e.a, b ? `${a}–${b}` : `Desde ${a}`); assert.ok(ESTELA[e.id] && PALETAS[e.id].length === 5); assert.ok(existsSync(`public/esferas/tex-${e.id}.jpg`) && existsSync(`public/esferas/orb-${e.id}.webp`)); });
  assert.deepEqual(inicios, [...inicios].sort((a, b) => a - b));
  for (let i = 0; i < c.length; i++) for (let j = 0; j < i; j++) if (c[i] === c[j]) assert.ok(tramos[j][1] <= tramos[i][0], 'dos estelas chocan');
  assert.equal(Math.max(...c), 3);
  assert.equal(altura(1400, inicios), 0); assert.equal(altura(1500, inicios), FILA / 2); assert.equal(altura(1600, inicios), FILA);
  for (const k of ESTILOS.flatMap((e) => e.o)) assert.ok(OBRAS[k].g || (existsSync(`public/obras/${k}.jpg`) && existsSync(`public/obras/mini/${k}.jpg`)), k);
});
test('índice de cada estilo: completo, sin repetidas y con vuelta atrás exacta', () => {
  for (const { id } of ESTILOS) {
    const { obras, siguiente } = JSON.parse(readFileSync(`public/catalogo/${id}.json`, 'utf8')), l = obras.map(desempacar);
    assert.ok(l.length > 100, id); assert.equal(new Set(l.map((o) => o.id)).size, l.length); assert.ok(siguiente === null || siguiente >= l.length);
    for (const o of l) { assert.ok(/^Q\d+$/.test(o.id) && o.t && o.p && /^https?:/.test(o.img) && (!o.vista || o.vista.startsWith('https:')), o.id); }
    assert.deepEqual(l.slice(0, 5).map(empacar), obras.slice(0, 5));
  }
});
