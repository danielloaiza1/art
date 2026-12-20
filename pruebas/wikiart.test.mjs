import test from 'node:test';
import assert from 'node:assert/strict';
process.env.WIKIART_ACCESS = 'AAA'; process.env.WIKIART_SECRET = 'BBB';
const { GET, claveDeSesion } = await import('../api/wikiart.js');

const llamadas = []; let vencida = false;
const R = (o, status = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status });
globalThis.fetch = async (u) => {
  u = new URL(u); llamadas.push(u.pathname.split('/').pop());
  if (/login/.test(u.pathname)) return R({ SessionKey: 'S1' });
  if (vencida) return R('', 403);
  assert.equal(u.searchParams.get('authSessionKey'), 'S1');
  assert.ok(!u.href.includes('BBB'));
  if (/PaintingSearch/.test(u.pathname)) return R({ data: [{ artistUrl: 'otro', artistId: 'x' }, { artistUrl: 'salvador-dali', artistId: 'D1' }] });
  if (/PaintingsByArtist/.test(u.pathname)) { assert.equal(u.searchParams.get('id'), 'D1'); if (u.searchParams.has('paginationToken')) assert.equal(u.searchParams.get('paginationToken'), 'T+/z'); return R({ data: [{ id: 'p1', title: 'Sueño', completitionYear: 1931, image: u.searchParams.get('paginationToken') ? 'https://x/a.jpg' : 'https://x/a.jpg!Large.jpg' }], hasMore: true, paginationToken: 'T%2b%2fz' }); }
  return R({ id: 'pppppp', title: 'Sueño', artistName: 'Dalí', artistUrl: 'salvador-dali', url: 's-1931', image: 'i', media: ['oil', null], galleries: [], description: 'Un [i]reloj[/i].' });
};
const pide = async (q) => { const r = await GET(new Request(`https://a.b/api/wikiart?${q}`)); return [r.status, await r.json(), r.headers.get('cache-control')]; };

test('WikiArt: estado, artista, página siguiente y obra', async () => {
  assert.deepEqual((await pide('op=estado'))[1], { listo: true });
  const [s, d, c] = await pide('op=artista&artista=salvador-dali');
  assert.equal(s, 200); assert.equal(d.sigue, 'T+/z'); assert.deepEqual(d.obras[0], { id: 'p1', t: 'Sueño', a: 1931, img: 'https://x/a.jpg!PinterestLarge.jpg' }); assert.match(c, /s-maxage=86400/);
  assert.equal((await pide(`op=artista&artista=salvador-dali&${new URLSearchParams({ sigue: d.sigue })}`))[1].obras[0].img, 'https://x/a.jpg!PinterestLarge.jpg');
  assert.equal((await pide('op=artista&artista=salvador-dali&sigue=T%252b%252fz'))[0], 200); // marca codificada dos veces
  assert.deepEqual(llamadas, ['login', 'PaintingSearch', 'PaintingsByArtist', 'PaintingsByArtist', 'PaintingsByArtist']); // una sesión y un id para todo
  const obra = (await pide('op=obra&id=pppppp'))[1]; assert.equal(obra.texto, 'Un reloj.'); assert.deepEqual(obra.medios, ['oil']);
});
test('WikiArt: rechaza peticiones raras y no repite el acceso sin parar', async () => {
  assert.equal((await pide('op=artista&artista=../x'))[0], 400);
  assert.equal((await pide('op=nada'))[0], 400);
  vencida = true; llamadas.length = 0;
  for (let n = 0; n < 3; n++) { const [s, d, c] = await pide('op=obra&id=pppppp'); assert.ok(s >= 500); assert.ok(!/AAA|BBB|S1/.test(JSON.stringify(d))); assert.equal(c, 'no-store'); }
  assert.equal(llamadas.filter((x) => x === 'login').length, 0);
  delete process.env.WIKIART_SECRET;
  assert.deepEqual((await pide('op=estado'))[1], { listo: false });
});
test('WikiArt: encuentra la sesión con distintos nombres', () => {
  assert.equal(claveDeSesion({ SessionKey: 'a', MaxRequestsPerHour: 400 }), 'a');
  assert.equal(claveDeSesion({ error: 'x' }), null);
});
