import test from 'node:test';
import assert from 'node:assert/strict';
import { estiloDe, foto, partir, tecnica } from '../src/lib/wikidata.js';
import { ARTISTA_Q, OBRA_Q, OBRAS, PROPORCION } from '../src/datos/obras.js';
import { ESTILOS, MOVIMIENTOS, PREFERENCIA } from '../src/datos/estilos.js';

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
  assert.equal(estiloDe(['Q39427']), null); // surrealismo: aún sin planeta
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
