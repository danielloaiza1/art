# Órbita

App personal para explorar pintura, con dos portadas: diez estilos que giran como un sistema solar o una cronología donde cada uno deja una estela. Detrás hay un buscador en vivo sobre Wikidata: obras, artistas, museos («Louvre») y ciudades («Florencia», que reúne las obras de sus museos).

## Usarla

```bash
npm install
npm run dev      # desarrollo
npm test         # pruebas de los datos
npm run build    # genera dist/, una web estática
```

En el iPhone: abre la dirección en Safari, Compartir, «Añadir a pantalla de inicio».

## De dónde salen los datos

| Qué | Fuente | Dónde |
|---|---|---|
| 32 obras con explicación, lecturas y detalles | Textos propios | `src/datos/obras.js` |
| «Más obras de este estilo» | Índice ya hecho, unas 4000 obras | `public/catalogo/`, generado por `herramientas/catalogo.mjs` |
| Buscador, artistas, fichas y lo que pasa del índice | Wikidata (SPARQL y API) | `src/lib/wikidata.js` |
| Imágenes en vivo | Wikimedia Commons | igual |
| Imágenes de obras con derechos | Wikipedia en inglés, tamaño pequeño | `completarImagenes` |
| Más imágenes por artista, si hay servidor | WikiArt | `api/wikiart.js`, `src/lib/wikiart.js` |
| Textos en vivo | Wikipedia en español; si no hay, en inglés (CC BY-SA) | `textos` |

WikiArt es la única fuente con clave: `api/wikiart.js` la consulta desde el servidor de Vercel y lee `WIKIART_ACCESS` y `WIKIART_SECRET` de las variables de entorno. Sin ellas, o en una web estática, la sección «En WikiArt» no aparece. La colección y los artistas seguidos se guardan en el dispositivo (`localStorage`). Al seguir a un artista se guarda también su catálogo completo (`src/lib/catalogo.js`, IndexedDB) y no se vuelve a consultar hasta tocar «Actualizar». Las fotos se siguen cargando de su origen.

## Cambiar cosas

- **Artistas que sigues al empezar:** `INICIAL` en `src/lib/guardado.js`.
- **Qué movimientos caen en cada planeta:** `MOVIMIENTOS` en `src/datos/estilos.js`.
- **Añadir un planeta:** una entrada en `ESTILOS`, `PALETAS`, `MOVIMIENTOS` y `PREFERENCIA`, un tramo en `TRAMOS` y un color en `ESTELA`, un ángulo en `ANG` (`Sistema.jsx`) y sus imágenes `tex-` y `orb-` en `public/esferas/`.

## Límites conocidos

- Wikidata la edita cualquiera: a veces hay fechas, medidas o títulos equivocados.
- De artistas recientes (Dalí, Magritte) hay pocas imágenes, por derechos de autor.
