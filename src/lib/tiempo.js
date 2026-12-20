// Geometría de la cronología. Cada estilo empieza una fila; entre filas, los años se reparten por igual.
// Así la escala se estira donde nacen muchos estilos y las estelas siguen siendo fieles a sus fechas.
export const FILA = 206;
export const HOY = new Date().getFullYear();

export function altura(año, inicios) {
  const i = inicios.findLastIndex((x) => x <= año), a = inicios[i], b = inicios[i + 1] ?? HOY;
  return (i + Math.min(1, (año - a) / (b - a))) * FILA;
}
// Carriles: cada estela ocupa el primero que esté libre, de modo que las que se solapan van en paralelo
export function carriles(tramos) {
  const libre = [];
  return tramos.map(([ini, fin]) => {
    let c = libre.findIndex((f) => f <= ini); if (c < 0) c = libre.length;
    libre[c] = fin ?? Infinity;
    return c;
  });
}
