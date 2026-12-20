// Esfera por software: proyecta una textura de 1024×512 y calcula la luz por píxel.
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const tablas = {};
function tabla(n) {
  if (tablas[n]) return tablas[n];
  const R = n / 2, px = [], u = [], v = [], nx = [], ny = [], nz = [], al = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + .5 - R) / R, y = (j + .5 - R) / R, r = x * x + y * y;
    if (r > 1) continue;
    const z = Math.sqrt(1 - r);
    px.push((j * n + i) * 4);
    u.push(Math.round((Math.atan2(x, z) + Math.PI / 2) / (2 * Math.PI) * 1024));
    v.push(lim(Math.floor((Math.asin(y) / Math.PI + .5) * 512), 0, 511));
    nx.push(x); ny.push(y); nz.push(z); al.push(Math.min(1, (1 - Math.sqrt(r)) * R) * 255);
  }
  return (tablas[n] = { px: Uint32Array.from(px), u: Uint16Array.from(u), v: Uint16Array.from(v), nx: Float32Array.from(nx), ny: Float32Array.from(ny), nz: Float32Array.from(nz), al: Uint8Array.from(al) });
}

export function pintar(cv, T, n, giro, lx, ly, lz) {
  if (cv.width !== n) { cv.width = cv.height = n; cv._d = null; }
  const g = cv.getContext('2d'); if (!g) return;
  const d = cv._d || (cv._d = g.createImageData(n, n)), o = d.data, t = tabla(n), salto = n < 200 ? 3 : 1;
  for (let k = 0, N = t.px.length; k < N; k++) {
    const p = t.px[k], a = t.v[k] * 1024, x = (t.u[k] + giro) & 1023;
    const q = (a + x) * 4, q2 = (Math.min(511, t.v[k] + salto) * 1024 + ((x + salto) & 1023)) * 4;
    let s = t.nx[k] * lx + t.ny[k] * ly + t.nz[k] * lz; s = .68 + .5 * (s > 0 ? s : 0);
    const b = s < 1 ? (1 - s) * 44 : 0, z = 1 - t.nz[k], e = z * z * z * 55;
    o[p] = (T[q] + T[q2]) * .5 * s + b + e;
    o[p + 1] = (T[q + 1] + T[q2 + 1]) * .5 * s + b * .72 + e;
    o[p + 2] = (T[q + 2] + T[q2 + 2]) * .5 * s + b * 1.36 + e;
    o[p + 3] = t.al[k];
  }
  g.putImageData(d, 0, 0);
  if (cv.style.opacity !== '1') cv.style.opacity = '1';
}

const texturas = {};
export function textura(id) {
  return (texturas[id] ||= new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 1024, 512);
      ok(g.getImageData(0, 0, 1024, 512).data);
    };
    im.onerror = no; im.src = `./esferas/tex-${id}.jpg`;
  }));
}
export const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
