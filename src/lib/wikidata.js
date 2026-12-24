// Datos en vivo: Wikidata (fichas), Wikimedia Commons (imágenes) y Wikipedia (textos).
// Ninguna necesita clave y las tres aceptan llamadas desde el navegador (origin=*).
import { AFINES, MOVIMIENTOS, PREFERENCIA } from '../datos/estilos.js';

const WD = 'https://www.wikidata.org/w/api.php';
const SPARQL = 'https://query.wikidata.org/sparql';
const wiki = (l) => `https://${l}.wikipedia.org/w/api.php`;
// cuadro, acuarela, fresco, retablo, tríptico
const TIPOS = ['Q3305213', 'Q18761202', 'Q134194', 'Q15711026', 'Q79218'];
// xilografía, estampa y grabado en madera: para el ukiyo-e, donde la obra ES la estampa
const ESTAMPAS = ['Q18219090', 'Q11060274', 'Q28913685'];
const IDIOMAS = 'es,en,mul,fr,nl,de,it';

const cache = new Map();
export const olvidarConsultas = () => cache.clear();

export class ErrorDeRed extends Error {}

async function pedir(url, otra = true) {
  if (cache.has(url)) return cache.get(url);
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), otra ? 12000 : 40000);
  try {
    const r = await fetch(url, { signal: corte.signal });
    if (r.status === 429) throw new ErrorDeRed('Wikidata pide ir más despacio. Espera un minuto y vuelve a intentarlo.');
    if (r.status >= 500 && otra) { await new Promise((f) => setTimeout(f, 1500)); return pedir(url, false); } // sobrecarga pasajera
    if (!r.ok) throw new ErrorDeRed(`El servicio respondió con un error (${r.status}).`);
    const datos = await r.json();
    cache.set(url, datos);
    return datos;
  } catch (e) {
    if (e instanceof ErrorDeRed) throw e;
    if (e.name === 'AbortError' && otra) return pedir(url, false); // Wikidata se cuelga a ratos; casi siempre responde a la segunda
    throw new ErrorDeRed(e.name === 'AbortError' ? 'La consulta tardó demasiado.' : 'No hay conexión con Wikidata.');
  } finally {
    clearTimeout(reloj);
  }
}

const api = (base, params) => pedir(`${base}?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`);
const sparql = async (consulta) => {
  const { results } = await pedir(`${SPARQL}?${new URLSearchParams({ format: 'json', query: consulta.replace(/\s+/g, ' ').trim() })}`);
  // «Valor desconocido» (autor anónimo, por ejemplo) llega como un IRI .well-known/genid: se descarta
  return results.bindings.map((f) => ({ ...Object.fromEntries(Object.entries(f).filter(([, v]) => !v.value.includes('/.well-known/genid/')).map(([k, v]) => [k, v.value])), _lang: f.iLabel?.['xml:lang'] }));
};
const q = (uri) => uri?.split('/').pop();
const lista = (ids) => ids.map((i) => `wd:${i}`).join(' ');
const esQ = (t) => /^Q\d+$/.test(t || '');
const mayuscula = (t) => t && t[0].toUpperCase() + t.slice(1);

// ── Imágenes ────────────────────────────────────────────────
// Commons sirve miniaturas en anchos fijos; estos tres son estándar.
export const ANCHO = { mini: 330, media: 960, grande: 1920 };
export function foto(obra, ancho = ANCHO.mini) {
  if (!obra?.img) return null;
  return obra.img.includes('Special:FilePath') ? `${obra.img.replace(/^http:/, 'https:')}?width=${ancho}` : obra.img;
}

// Título: etiqueta en español; si no hay, el de Wikipedia; si no, la etiqueta que exista
const sinParentesis = (t) => t?.replace(/ \([^)]*\)$/, '');
const titulo = (f) => mayuscula(f._lang === 'es' && !esQ(f.iLabel) ? f.iLabel : sinParentesis(f.es) || sinParentesis(f.en) || (esQ(f.iLabel) ? 'Sin título' : f.iLabel));

const aObra = (f) => ({
  id: q(f.i),
  t: titulo(f),
  p: f.arL || '',
  artista: q(f.ar),
  a: f.y || '',
  img: f.img || null,
  es: f.es || null,
  en: f.en || null,
  fama: Number(f.sl || 0),
});

const CAMPOS = `OPTIONAL { ?i wdt:P18 ?im } OPTIONAL { ?i wdt:P571 ?d }
  OPTIONAL { ?w1 schema:about ?i ; schema:isPartOf <https://es.wikipedia.org/> ; schema:name ?esT }
  OPTIONAL { ?w2 schema:about ?i ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?enT }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "${IDIOMAS}" }`;
const COLUMNAS = `?i ?iLabel (SAMPLE(?im) AS ?img) (MIN(YEAR(?d)) AS ?y) (SAMPLE(?n) AS ?sl) (SAMPLE(?esT) AS ?es) (SAMPLE(?enT) AS ?en)`;

// Obras modernas: Commons no puede alojarlas, pero Wikipedia en inglés
// tiene una copia pequeña de las que cuentan con artículo propio.
export async function completarImagenes(obras) {
  const faltan = obras.filter((o) => !o.img && o.en);
  const hallada = {};
  for (let n = 0; n < faltan.length; n += 50) {
    const tanda = faltan.slice(n, n + 50);
    const r = await api(wiki('en'), { action: 'query', prop: 'pageimages|pageprops', ppprop: 'wikibase_item', piprop: 'original', pilicense: 'any', pilimit: '50', titles: tanda.map((o) => o.en).join('|') });
    for (const p of r.query?.pages || []) if (p.original && p.pageprops) hallada[p.pageprops.wikibase_item] = p.original.source.split('?')[0];
  }
  return obras.map((o) => (hallada[o.id] ? { ...o, img: hallada[o.id], reducida: true } : o));
}

// ── Buscador ────────────────────────────────────────────────
const limpiar = (t) => t.replace(/[\\"'*?~:|()[\]{}!<>^/]/g, ' ').replace(/\s+/g, ' ').trim();

async function idsPorTexto(filtro, texto, limite) {
  const consulta = (s) => api(WD, { action: 'query', list: 'search', srsearch: `${filtro} ${s}`, srlimit: String(limite), srprop: '' });
  let r = await consulta(texto);
  // Sin resultados: quizá la última palabra está a medias
  if (!r.query.search.length && texto.split(' ').pop().length > 2) r = await consulta(`${texto}*`);
  return r.query.search.map((x) => x.title);
}

export async function buscar(entrada) {
  const texto = limpiar(entrada);
  if (texto.length < 2) return { artistas: [], obras: [] };
  const [ia, io] = await Promise.all([
    idsPorTexto('haswbstatement:P106=Q1028181', texto, 6),
    idsPorTexto(`haswbstatement:${[...TIPOS, ...ESTAMPAS].map((t) => `P31=${t}`).join('|')}`, texto, 40),
  ]);
  const [artistas, obras] = await Promise.all([fichasDeArtistas(ia), fichasDeObras(io)]);
  const l = await completarImagenes(obras);
  return { artistas, obras: [...l.filter((o) => o.img), ...l.filter((o) => !o.img)] }; // primero, las que se pueden ver
}

// Consulta plana, sin grupos anidados: la más ligera para Wikidata
async function fichasDeObras(ids) {
  if (!ids.length) return [];
  const filas = await sparql(`SELECT ${COLUMNAS} (SAMPLE(?a) AS ?ar) (SAMPLE(?aN) AS ?arL) WHERE {
    VALUES ?i { ${lista(ids)} } ?i wikibase:sitelinks ?n .
    OPTIONAL { ?i wdt:P170 ?a }
    ${CAMPOS.replace(/ SERVICE[\s\S]*$/, '')}
    SERVICE wikibase:label { bd:serviceParam wikibase:language "${IDIOMAS}" . ?i rdfs:label ?iLabel . ?a rdfs:label ?aN } } GROUP BY ?i ?iLabel`);
  const por = Object.fromEntries(filas.map((f) => [q(f.i), aObra(f)]));
  return ids.map((i) => por[i]).filter(Boolean);
}

async function fichasDeArtistas(ids) {
  if (!ids.length) return [];
  const filas = await sparql(`SELECT ?a ?aLabel ?aDescription (SAMPLE(?im) AS ?img) (MIN(YEAR(?n)) AS ?nace) (MIN(YEAR(?m)) AS ?muere) WHERE {
    VALUES ?a { ${lista(ids)} }
    OPTIONAL { ?a wdt:P18 ?im } OPTIONAL { ?a wdt:P569 ?n } OPTIONAL { ?a wdt:P570 ?m }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "${IDIOMAS}" } } GROUP BY ?a ?aLabel ?aDescription`);
  const por = Object.fromEntries(filas.map((f) => [q(f.a), { id: q(f.a), n: f.aLabel, desc: f.aDescription || '', img: f.img || null, v: vida(f.nace, f.muere) }]));
  return ids.map((i) => por[i]).filter(Boolean);
}
const vida = (n, m) => (n || m ? `${n || '?'}–${m || ''}` : '');

// ── Artista y estilo ────────────────────────────────────────
// ── Lugares: museos y ciudades ──────────────────────────────
// El museo es la colección (P195) de la obra. Una ciudad reúne los museos que están en ella, directamente
// o a través de un barrio o distrito (Wikidata pone el Rijksmuseum en Amsterdam-Zuid y el Louvre en el 1.er distrito de París).
const PINTURA = (i) => `${i} wdt:P31 ?t . FILTER(?t IN (${TIPOS.map((t) => `wd:${t}`).join(', ')})) ${i} wdt:P18 ?im .`;

// Solo clasifica lo que encuentra el buscador (museo, galería o población): sin contar obras, para que responda al momento
export async function lugares(texto) {
  const r = await api(WD, { action: 'wbsearchentities', search: texto, language: 'es', uselang: 'es', type: 'item', limit: '8' });
  const ids = (r.search || []).map((x) => x.id);
  if (!ids.length) return [];
  const filas = await sparql(`SELECT ?l ?tipo WHERE { VALUES ?l { ${lista(ids)} }
    { VALUES ?k { wd:Q33506 wd:Q1007870 wd:Q207694 } ?l wdt:P31/wdt:P279* ?k . BIND("museo" AS ?tipo) }
    UNION { ?l wdt:P31/wdt:P279* wd:Q486972 . BIND("ciudad" AS ?tipo) } }`);
  const tipo = {};
  for (const f of filas) if (!tipo[q(f.l)] || f.tipo === 'museo') tipo[q(f.l)] = f.tipo;
  return r.search.filter((x) => tipo[x.id]).slice(0, 4).map((x) => ({ id: x.id, tipo: tipo[x.id], n: museo(x.label), desc: x.description || '' }));
}

// Las consultas SPARQL que recorren una ciudad entera tardan demasiado. El índice del buscador de Wikidata
// (haswbstatement) responde al momento, así que museos y obras salen de ahí; SPARQL solo para fichas y recuentos.
const algunos = (prop, ids) => `haswbstatement:${ids.map((i) => `${prop}=${i}`).join('|')}`;
const OBRA = algunos('P31', TIPOS); // las que no tienen imagen se quitan después, con la ficha
const MUSEO = algunos('P31', ['Q33506', 'Q207694', 'Q1007870', 'Q17431399']);
const trozos = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, k) => l.slice(k * n, k * n + n));
async function indiceWD(filtro, cuantas, desde = 0) {
  const r = await api(WD, { action: 'query', list: 'search', srsearch: filtro, srnamespace: '0', srsort: 'incoming_links_desc', srlimit: String(cuantas), sroffset: String(desde), srprop: '' });
  return { ids: (r.query?.search || []).map((x) => x.title), mas: !!r.continue };
}
const alternar = (listas) => { const r = []; for (let k = 0; listas.some((l) => k < l.length); k++) for (const l of listas) if (k < l.length) r.push(l[k]); return r; };

// Museos de una ciudad: los que están en ella o en uno de sus distritos (P150), de los más enlazados a los menos
export async function sedesDe(ciudadId) {
  const distritos = (await sparql(`SELECT ?d WHERE { wd:${ciudadId} wdt:P150 ?d }`)).map((f) => q(f.d));
  const tandas = await Promise.all(trozos([ciudadId, ...distritos].slice(0, 80), 10).map((t) => indiceWD(`${MUSEO} ${algunos('P131', t)}`, 30)));
  return [...new Set(alternar(tandas.map((t) => t.ids)))].slice(0, 40);
}

// De esos museos, los que tienen al menos 3 obras con imagen, con su nombre y cuántas son (los botones de arriba)
export async function museosDe(sedes) {
  if (!sedes.length) return [];
  const filas = await sparql(`SELECT ?m ?n ?mLabel WHERE {
    { SELECT ?m (COUNT(DISTINCT ?i) AS ?n) WHERE { VALUES ?m { ${lista(sedes)} } ?i wdt:P195 ?m . ${PINTURA('?i')} } GROUP BY ?m }
    FILTER(?n >= 3) SERVICE wikibase:label { bd:serviceParam wikibase:language "${IDIOMAS}" } } ORDER BY DESC(?n) LIMIT 25`);
  return filas.map((f) => ({ id: q(f.m), n: museo(f.mLabel), tipo: 'museo', obras: Number(f.n) }));
}

// Obras de un museo, o de los de una ciudad (por grupos de 10, intercalados), de las más enlazadas a las menos
export async function obrasDeLugar(museos, pagina) {
  if (!museos.length) return { obras: [], siguiente: null };
  const grupos = trozos(museos, 10), cuantas = grupos.length === 1 ? 24 : 12;
  const r = await Promise.all(grupos.map((g) => indiceWD(`${OBRA} ${algunos('P195', g)}`, cuantas, pagina * cuantas)));
  const ids = [...new Set(alternar(r.map((x) => x.ids)))];
  return { obras: ids.length ? await obrasPorId(ids) : [], siguiente: r.some((x) => x.mas) ? pagina + 1 : null };
}

export async function artista(id) {
  const [ficha] = await fichasDeArtistas([id]);
  const extra = await sparql(`SELECT (GROUP_CONCAT(DISTINCT ?m; separator="|") AS ?movs) (SAMPLE(?t) AS ?es) (SAMPLE(?wk) AS ?wa) WHERE { VALUES ?a { wd:${id} } OPTIONAL { ?a wdt:P6002 ?wk }
    OPTIONAL { ?a wdt:P135 ?m } OPTIONAL { ?w schema:about ?a ; schema:isPartOf <https://es.wikipedia.org/> ; schema:name ?t } }`);
  const movs = (extra[0]?.movs || '').split('|').filter(Boolean).map(q);
  return { ...ficha, movs, es: extra[0]?.es || null, wa: extra[0]?.wa || null, estilo: estiloDe(movs) };
}

export async function obrasDeArtista(id, movs = []) {
  const tipos = movs.includes('Q185905') ? [...TIPOS, ...ESTAMPAS] : TIPOS;
  const filas = await sparql(`SELECT ${COLUMNAS} WHERE { VALUES ?tipo { ${lista(tipos)} }
    ?i wdt:P170 wd:${id} ; wdt:P31 ?tipo ; wikibase:sitelinks ?n . ${CAMPOS} }
    GROUP BY ?i ?iLabel ORDER BY DESC(?sl) ?y LIMIT 1500`);
  return completarImagenes(filas.map((f) => ({ ...aObra(f), artista: id })));
}

// ── Obras de un estilo ──────────────────────────────────────
// La app trae un índice ya hecho (lib/indice.js). Esto lo genera y sirve para seguir más allá de él.
// Dos pasos: elegir las obras (ligero) y pedir los datos solo de esas.
// Casi ninguna obra surrealista tiene foto libre: ahí se aceptan las que tienen artículo en Wikipedia,
// y se dejan fuera los artistas que también son cubistas (traerían a Picasso entero).
export async function idsDeEstilo(estilo, desde, cuantas) {
  const modernas = estilo === 'surrealismo', tipos = estilo === 'ukiyoe' ? [...TIPOS, ...ESTAMPAS] : TIPOS;
  const elegidas = await sparql(`SELECT ?i (SAMPLE(?s) AS ?n) WHERE { VALUES ?mov { ${lista(MOVIMIENTOS[estilo])} }
    ?a wdt:P135 ?mov . ?i wdt:P170 ?a ; wikibase:sitelinks ?s . FILTER(?s > 0)
    VALUES ?tipo { ${lista(tipos)} } ?i wdt:P31 ?tipo .
    ${modernas ? `MINUS { ?a wdt:P135 wd:Q42934 }
    FILTER(EXISTS { ?i wdt:P18 ?im } || EXISTS { ?w schema:about ?i ; schema:isPartOf <https://en.wikipedia.org/> })` : '?i wdt:P18 ?im .'} }
    GROUP BY ?i ORDER BY DESC(?n) ?i LIMIT ${cuantas} OFFSET ${desde}`);
  return elegidas.map((f) => q(f.i));
}
export const obrasPorId = async (ids) => (await completarImagenes(await fichasDeObras(ids))).filter((o) => o.img);
export async function obrasDeEstilo(estilo, desde, cuantas = 24) {
  const ids = await idsDeEstilo(estilo, desde, cuantas);
  return { obras: await obrasPorId(ids), siguiente: ids.length < cuantas ? null : desde + cuantas };
}

export const estiloDe = (movs) => PREFERENCIA.find((e) => movs.some((m) => MOVIMIENTOS[e].includes(m))) || Object.keys(AFINES).find((e) => movs.some((m) => AFINES[e].includes(m))) || null;

// ── Ficha completa de una obra ──────────────────────────────
const SOPORTES = /lienzo|tabla|panel|cobre|papel|cart[oó]n|madera|roble|[aá]lamo|lino|pared|seda|masonita/i;
export function tecnica(materiales) {
  const m = [...new Set(materiales)];
  const s = m.filter((x) => SOPORTES.test(x)), t = m.filter((x) => !SOPORTES.test(x));
  const une = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0]);
  return mayuscula(t.length && s.length ? `${une(t)} sobre ${s[0]}` : une(t.length ? t : s)) || '';
}
const cm = (m) => (Number(m) * 100).toLocaleString('es', { maximumFractionDigits: 1, useGrouping: false });
const museo = (n) => (/louvre/i.test(n || '') ? 'Museo del Louvre' : mayuscula(n));
// Wikidata suele dar el distrito en lugar de la ciudad
const ciudad = (n, u) => (u === 'Museo del Louvre' || /distrito.*par[ií]s/i.test(n) ? 'París' : /westminster|southwark/i.test(n) ? 'Londres' : /manhattan/i.test(n) ? 'Nueva York' : n || '');

export async function detalle(id) {
  const [f] = await sparql(`SELECT ?i ?iLabel (SAMPLE(?im) AS ?img) (MIN(YEAR(?d)) AS ?y) (SAMPLE(?esT) AS ?es) (SAMPLE(?enT) AS ?en)
    (SAMPLE(?a) AS ?ar) (SAMPLE(?aN) AS ?arL) (MIN(YEAR(?b1)) AS ?nace) (MIN(YEAR(?b2)) AS ?muere) (SAMPLE(?al) AS ?h) (SAMPLE(?an) AS ?w) (SAMPLE(?ur) AS ?url)
    (GROUP_CONCAT(DISTINCT ?cN; separator="|") AS ?cols) (GROUP_CONCAT(DISTINCT ?ciN; separator="|") AS ?ciudades)
    (GROUP_CONCAT(DISTINCT ?mN; separator="|") AS ?mats) (GROUP_CONCAT(DISTINCT ?mi; separator="|") AS ?movI) (GROUP_CONCAT(DISTINCT ?ma; separator="|") AS ?movA) WHERE {
    VALUES ?i { wd:${id} }
    OPTIONAL { ?i wdt:P170 ?a . OPTIONAL { ?a rdfs:label ?a1 . FILTER(LANG(?a1) = "es") } OPTIONAL { ?a rdfs:label ?a2 . FILTER(LANG(?a2) IN ("en", "mul")) } BIND(COALESCE(?a1, ?a2) AS ?aN)
      OPTIONAL { ?a wdt:P569 ?b1 } OPTIONAL { ?a wdt:P570 ?b2 } OPTIONAL { ?a wdt:P135 ?ma } }
    OPTIONAL { ?i wdt:P135 ?mi } OPTIONAL { ?i wdt:P973 ?ur }
    OPTIONAL { ?i p:P2048/psn:P2048/wikibase:quantityAmount ?al } OPTIONAL { ?i p:P2049/psn:P2049/wikibase:quantityAmount ?an }
    OPTIONAL { ?i wdt:P195 ?c . OPTIONAL { ?c rdfs:label ?c1 . FILTER(LANG(?c1) = "es") } OPTIONAL { ?c rdfs:label ?c2 . FILTER(LANG(?c2) = "en") } BIND(COALESCE(?c1, ?c2) AS ?cN)
      OPTIONAL { ?c wdt:P131 ?ci . ?ci rdfs:label ?ciN . FILTER(LANG(?ciN) = "es") } }
    OPTIONAL { ?i wdt:P186 ?m . ?m rdfs:label ?mN . FILTER(LANG(?mN) = "es") }
    ${CAMPOS} } GROUP BY ?i ?iLabel`);
  if (!f) throw new ErrorDeRed('No encontré la ficha de esta obra.');
  const partes = (k) => (f[k] || '').split('|').filter(Boolean);
  const cols = partes('cols');
  const [o] = await completarImagenes([aObra(f)]);
  const u = museo(cols.find((c) => !/privad|private/i.test(c)) || cols[0]) || '';
  return {
    ...o,
    v: vida(f.nace, f.muere),
    m: tecnica(partes('mats')),
    s: f.h && f.w ? `${cm(f.h)} × ${cm(f.w)} cm` : '',
    u,
    c: ciudad(partes('ciudades')[0], u),
    url: f.url || null,
    estilo: estiloDe(partes('movI').map(q)) || estiloDe(partes('movA').map(q)),
  };
}

// ── Textos de Wikipedia ─────────────────────────────────────
const SOBRAN = /^(referenc|v[eé]ase|enlaces|bibliograf|notas|fuentes|galer|see also|external|further|notes|sources|bibliography|citations|gallery|works cited|footnotes)/i;
const INTERPRETA = /interpret|an[aá]lisis|simb|s[ií]mbol|significad|iconogra|lectura|analysis|meaning|symbol|theme|tema/i;

export function partir(texto) {
  const trozos = texto.split(/\n*^(==+)\s*(.+?)\s*\1\s*$/m);
  const parrafos = (t) => t.split(/\n+/).map((x) => x.trim()).filter(Boolean);
  const r = { intro: parrafos(trozos[0] || ''), explica: [], interpreta: [] };
  let omitir = false, destino = null;
  for (let n = 1; n < trozos.length; n += 3) {
    const nivel = trozos[n].length, h = trozos[n + 1], p = parrafos(trozos[n + 2] || '');
    if (nivel === 2) { omitir = SOBRAN.test(h); destino = INTERPRETA.test(h) ? 'interpreta' : 'explica'; }
    if (omitir || !destino || !p.length) continue;
    r[INTERPRETA.test(h) ? 'interpreta' : destino].push({ h, p });
  }
  return r;
}

export async function textos({ es, en }) {
  for (const [l, titulo] of [['es', es], ['en', en]]) {
    if (!titulo) continue;
    const r = await api(wiki(l), { action: 'query', prop: 'extracts', explaintext: '1', redirects: '1', titles: titulo });
    const t = r.query?.pages?.[0]?.extract;
    if (t) return { ...partir(t), idioma: l, enlace: `https://${l}.wikipedia.org/wiki/${encodeURIComponent(titulo.replace(/ /g, '_'))}` };
  }
  return null;
}

export async function biografia(titulo) {
  if (!titulo) return '';
  const r = await api(wiki('es'), { action: 'query', prop: 'extracts', exintro: '1', explaintext: '1', redirects: '1', titles: titulo });
  return (r.query?.pages?.[0]?.extract || '').split('\n')[0];
}
