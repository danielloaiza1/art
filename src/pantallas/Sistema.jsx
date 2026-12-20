import { Component } from 'react';
import { ESTILOS } from '../datos/estilos.js';
import { orbe } from '../lib/propias.js';
import { pintar, quieto, textura } from '../lib/esfera.js';
import { Icono, Marcador, Redondo } from '../piezas.jsx';

const ANG = [1.11, 6.04, 2.31, 3.48, 4.39, 5.18, 0.46, 1.62, 2.89]; // reparto que evita choques
const INC = -0.14, N = ESTILOS.length;
export const HERO = { d: 214, x: .63, y: 146 };
export const giros = ESTILOS.map(() => 0); // compartidos con la pantalla de estilo
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

export default class Sistema extends Component {
  state = { W: 390, H: 844 };
  th = 0; vel = 0; z = 0; zd = 0; n = 0; sel = 0; tex = []; pl = [];

  componentDidMount() {
    this.vivo = true; this.medir();
    this.ro = new ResizeObserver(this.medir); this.ro.observe(this.root);
    addEventListener('pointermove', this.mover); addEventListener('pointerup', this.soltar); addEventListener('pointercancel', this.soltar);
    ESTILOS.forEach((e, i) => textura(e.id).then((t) => { this.tex[i] = t; this.arrancar(); }, () => {}));
    this.mq = matchMedia('(prefers-reduced-motion: reduce)'); this.mq.addEventListener('change', this.arrancar);
    this.arrancar();
  }
  componentWillUnmount() {
    this.vivo = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.mq.removeEventListener('change', this.arrancar);
    removeEventListener('pointermove', this.mover); removeEventListener('pointerup', this.soltar); removeEventListener('pointercancel', this.soltar);
  }
  componentDidUpdate(p) {
    if (p.estiloAbierto) this.sel = ESTILOS.findIndex((e) => e.id === p.estiloAbierto);
    if (!p.activo && this.props.activo) { this.z = p.estiloAbierto ? 1 : 0; this.zd = p.estiloAbierto ? -1 : 0; this.colocar(); }
    this.arrancar();
  }
  medir = () => { const W = this.root?.clientWidth, H = this.root?.clientHeight; if (W && H && (W !== this.state.W || H !== this.state.H)) this.setState({ W, H }); };

  geo() {
    const { W, H } = this.state, top = 104, bot = 112, k = lim(Math.min(W / 390, (H - top - bot) / 628), .78, 1.15);
    return { k, cx: W / 2, cy: top + (H - top - bot) / 2 - 8, RX: W / 2 - 46 * k, RY: (H - top - bot) / 2 - 50 * k };
  }
  pos(i, g) {
    const f = .42 + .58 * i / (N - 1), a = ANG[i] + this.th, x = g.RX * f * Math.cos(a), y = g.RY * f * Math.sin(a);
    const X = x * Math.cos(INC) - y * Math.sin(INC) * .35, Y = x * Math.sin(INC) + y * Math.cos(INC);
    const e = .88 + .24 * (Y / g.RY + 1) / 2, D = ESTILOS[i].d * 1.1 * g.k * e, m = D / 2 + 8;
    return { x: lim(g.cx + X, m, g.cx * 2 - m), y: g.cy + Y, D, zi: 10 + Math.round((Y / g.RY + 1) * 20) };
  }

  arrancar = () => { if (this.vivo && !this.raf && this.props.activo) { this.t0 = 0; this.raf = requestAnimationFrame(this.paso); } };
  paso = (t) => {
    this.raf = 0; if (!this.vivo || !this.props.activo) return;
    const dt = this.t0 ? Math.min(50, t - this.t0) : 16, q = quieto(); this.t0 = t; this.n++;
    if (!q) giros.forEach((_, i) => { giros[i] += dt * (.02 + (i % 3) * .004); });
    if (!this.arr && !this.zd && this.z === 0) { if (!q) this.th += dt * .00005 + this.vel * dt; this.vel *= .95 ** (dt / 16); if (Math.abs(this.vel) < 1e-6) this.vel = 0; }
    if (this.zd) this.z = q ? +(this.zd > 0) : lim(this.z + this.zd * dt / 780, 0, 1);
    this.colocar();
    if (this.zd > 0 && this.z >= 1) { this.zd = 0; this.z = 0; this.props.ir('estilo', { id: ESTILOS[this.sel].id }); return; }
    if (this.zd < 0 && this.z <= 0) this.zd = 0;
    if (!q || this.zd || this.arr) this.raf = requestAnimationFrame(this.paso);
  };
  colocar() {
    const g = this.geo(), k = this.sel, e = this.z < .5 ? 4 * this.z ** 3 : 1 - (-2 * this.z + 2) ** 3 / 2;
    const puestas = []; const P = this.pos(k, g), S = 1 + (HERO.d / P.D - 1) * e, op = lim(1 - e * 1.7, 0, 1);
    const ox = P.x * (1 - e) + this.state.W * HERO.x * e, oy = P.y * (1 - e) + HERO.y * e;
    for (let i = 0; i < N; i++) {
      const el = this.pl[i]; if (!el) continue;
      const p = this.pos(i, g), D = p.D * S, x = ox + (p.x - P.x) * S, y = oy + (p.y - P.y) * S, yo = i === k && e > 0;
      el.style.width = el.style.height = `${D.toFixed(2)}px`;
      el.style.transform = `translate(${(x - D / 2).toFixed(2)}px,${(y - D / 2).toFixed(2)}px)`;
      el.style.zIndex = yo ? 70 : p.zi; el.style.opacity = yo ? 1 : op;
      const lab = el.lastElementChild, med = lab._w || (lab._w = lab.offsetWidth / 2);
      const cx = lim(p.x, med + 6, this.state.W - med - 6); lab.style.marginLeft = `${(cx - p.x).toFixed(1)}px`; lab.style.opacity = lim(1 - e * 3, 0, 1); puestas.push({ lab, med, cx, y: p.y + p.D / 2 });
      const T = this.tex[i], cv = el.firstElementChild.lastElementChild;
      if (T && (op > .05 || yo) && ((this.n + i) % 2 === 0 || cv.style.opacity !== '1' || yo)) {
        let lx = g.cx - p.x, ly = g.cy - p.y; const L = Math.hypot(lx, ly) || 1, w = yo ? e : 0;
        lx = lx / L * .72 * (1 - w) - .42 * w; ly = ly / L * .72 * (1 - w) - .5 * w;
        pintar(cv, T, yo && e > .12 ? 420 : 144, Math.floor(giros[i]), lx, ly, Math.sqrt(Math.max(.1, 1 - lx * lx - ly * ly)));
      }
    }
    // Si dos nombres se pisan, el de abajo cede sitio poco a poco
    puestas.sort((a, b) => a.y - b.y).forEach((a, n) => {
      let baja = 0;
      for (const b of puestas.slice(0, n)) { const cruce = a.med + b.med + 4 - Math.abs(a.cx - b.cx), dy = a.y + baja - b.y; if (cruce > 0 && dy < 18) baja += (18 - dy) * Math.min(1, cruce / 14); }
      a.y += baja; a.lab.style.marginTop = `${(5 + baja).toFixed(1)}px`;
    });
    const tr = `translate(${(ox - P.x * S).toFixed(2)}px,${(oy - P.y * S).toFixed(2)}px) scale(${S.toFixed(4)})`;
    for (const el of [this.orb, this.sol]) if (el) { el.style.transform = tr; el.style.opacity = op; }
    if (this.head) this.head.style.opacity = op;
    if (this.foot) this.foot.style.transform = `translateY(${(e * 130).toFixed(1)}%)`;
  }

  angulo(ev) { const r = this.root.getBoundingClientRect(), g = this.geo(); return Math.atan2((ev.clientY - r.top - g.cy) / g.RY, (ev.clientX - r.left - g.cx) / g.RX); }
  bajar = (ev) => { if (this.zd) return; this.arr = true; this.mov = false; this.x0 = ev.clientX; this.y0 = ev.clientY; this.a0 = this.angulo(ev); this.ta = performance.now(); this.vel = 0; this.arrancar(); };
  mover = (ev) => {
    if (!this.arr) return;
    if (!this.mov && Math.hypot(ev.clientX - this.x0, ev.clientY - this.y0) < 8) return;
    this.mov = true; const a = this.angulo(ev), t = performance.now(); let d = a - this.a0;
    if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    this.th += d; this.vel = lim(d / Math.max(8, t - this.ta), -.006, .006); this.a0 = a; this.ta = t;
  };
  soltar = () => { if (!this.arr) return; this.arr = false; if (!this.mov || performance.now() - this.ta > 90) this.vel = 0; setTimeout(() => { this.mov = false; }, 60); };
  elegir = (i) => { if (this.mov || this.zd) return; this.vel = 0; this.sel = i; this.zd = 1; this.arrancar(); };

  render() {
    const g = this.geo(), r = 25 * g.k, { ir, azar, activo } = this.props;
    const m = `matrix(${Math.cos(INC)} ${Math.sin(INC)} ${-Math.sin(INC) * .35} ${Math.cos(INC)} ${g.cx - g.cx * Math.cos(INC) + g.cy * Math.sin(INC) * .35} ${g.cy - g.cx * Math.sin(INC) - g.cy * Math.cos(INC)})`;
    return (
      <section className="pantalla cielo" aria-label="Sistema solar de estilos" ref={(el) => { this.root = el; }} onPointerDown={this.bajar} style={{ visibility: activo ? 'visible' : 'hidden' }}>
        <svg className="lleno" aria-hidden="true" fill="#fff">{[[8, 17, 1.6], [24, 3, 1.8], [47, 15, 1.3], [69, 4, 1.4], [93, 20, 2], [5, 41, 1.2], [95, 47, 1.4], [13, 66, 1.8], [88, 70, 1.3], [58, 30, 1.2], [32, 55, 1.2], [72, 60, 1.6]].map(([x, y, s]) => <circle key={x} cx={`${x}%`} cy={`${y}%`} r={s} />)}</svg>
        <svg className="montes" aria-hidden="true" viewBox="0 0 390 250" preserveAspectRatio="none"><path d="M0 92L46 60l26 22 40-46 34 30 22-14 52 50 46-34 40 26 34-40 50 44v160H0z" fill="#B99BE6" /><path d="M112 36l34 30 22-14 52 50-40-8-22 12-20-26-14 6z" fill="#8E7CE0" /><path d="M340 54l50 44v24l-30-14-12 8z" fill="#8E7CE0" /><path d="M0 128l60-26 60 30 70-34 80 36 60-24 60 26v114H0z" fill="#E7A9CE" /></svg>
        <svg className="lleno orbitas" aria-hidden="true" ref={(el) => { this.orb = el; }}>{ESTILOS.map((e, i) => { const f = .42 + .58 * i / (N - 1); return <ellipse key={e.id} cx={g.cx} cy={g.cy} rx={g.RX * f} ry={g.RY * f} transform={m} />; })}</svg>
        <div className="lleno sol" aria-hidden="true" ref={(el) => { this.sol = el; }} style={{ background: `radial-gradient(circle ${r * 2.6}px at ${g.cx}px ${g.cy}px, #FFF9EE 0, #FFE9C9 ${r * .9}px, #FFD9B8 ${r}px, rgba(255,226,200,.55) ${r * 1.08}px, rgba(255,226,214,0) ${r * 2.6}px)` }} />
        {ESTILOS.map((e, i) => (
          <button type="button" key={e.id} className="planeta" ref={(el) => { this.pl[i] = el; }} onClick={() => this.elegir(i)} aria-label={`${e.n}, ${e.a}`}>
            <span className="bola"><img src={orbe(e.id)} alt="" draggable="false" /><canvas /></span><span className="nombre">{e.n}</span>
          </button>
        ))}
        <header className="cabeza" ref={(el) => { this.head = el; }}>
          <div><h1>Órbita</h1><p>Seis siglos de pintura, del centro hacia afuera</p></div>
          <Redondo nombre="Mi colección" className="velo" onClick={() => ir('coleccion')}><Marcador color="#35183B" /></Redondo>
        </header>
        <footer className="pie" ref={(el) => { this.foot = el; }}>
          <button type="button" className="campo" aria-label="Buscar obra o artista" onClick={() => ir('buscar')}><Icono n="lupa" t={20} />Obra o artista</button>
          <button type="button" className="boton" onClick={azar}>Al azar</button>
        </footer>
      </section>
    );
  }
}
