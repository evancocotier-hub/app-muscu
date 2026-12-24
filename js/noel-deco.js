// Décors de Noël : sapin de séance, boule à neige du repos, cadeau de fin, traîneau, bouteille Vanvan.
// Les animations et la mise en place sont pilotées par noel.js.
import { store } from './store.js';
import { NOEL, tirer } from './messages.js';

const COL = ['#E9B44C', '#E0452B', '#F3EDE4', '#7FB4C9'];

// ---------- sapin : une boule par série de travail ----------
export function series() {
  const s = store.get('live'), t = (s?.exos || []).flatMap((x) => x.sets.filter((z) => !z.wu));
  return { n: t.length, ok: t.filter((z) => z.ok).length, t0: s?.t0 };
}
// Places réparties de haut en bas dans la silhouette, en spirale pour éviter les alignements
const places = (n) => [...Array(n)].map((_, j) => {
  const t = Math.sqrt((j + 0.7) / n), y = 30 + t * 78, l = 6 + t * 33;
  return [60 + l * (((j * 0.618034) % 1) * 2 - 1) * 0.92, y];
});
export function sapin(n, ok, fin, avant = ok) {
  const r = n > 24 ? 2.8 : n > 14 ? 3.4 : 4.2;
  const etage = (y, h, l, c) => `<path d="M60 ${y}C${60 + l * 0.35} ${y + h * 0.55} ${60 + l * 0.7} ${y + h * 0.85} ${60 + l} ${y + h}Q${60 + l * 0.5} ${y + h + 7} 60 ${y + h + 4}Q${60 - l * 0.5} ${y + h + 7} ${60 - l} ${y + h}C${60 - l * 0.7} ${y + h * 0.85} ${60 - l * 0.35} ${y + h * 0.55} 60 ${y}Z" fill="${c}"/><path d="M${60 - l} ${y + h}Q${60 - l * 0.5} ${y + h + 7} 60 ${y + h + 4}Q${60 + l * 0.5} ${y + h + 7} ${60 + l} ${y + h}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round"/>`;
  return `<svg class="sapin ${fin ? 'fin' : ''}" viewBox="0 0 120 136" aria-hidden="true"><rect x="54" y="112" width="12" height="18" rx="2" fill="#5b3b2a"/>
    ${etage(56, 56, 46, '#254a35')}${etage(34, 46, 36, '#2d5a40')}${etage(14, 36, 25, '#376b4c')}
    ${places(n).map(([x, y], j) => { const on = j < ok, c = COL[j % 4]; return `<g class="${on ? 'on' : ''} ${on && j >= avant ? 'new' : ''}" style="--c:${c};--d:${(j % 5) * 0.5}s"><circle class="hal" cx="${x}" cy="${y}" r="${r * 2.1}"/><circle class="bou" cx="${x}" cy="${y}" r="${r}"/></g>`; }).join('')}
    <path class="etoile" d="M60 2l3.3 7.2 7.9.9-5.9 5.3 1.6 7.8-6.9-3.9-6.9 3.9 1.6-7.8-5.9-5.3 7.9-.9z"/></svg>`;
}

// ---------- repos : la boule à neige ----------
export class Globe {
  constructor() {
    this.el = document.createElement('span'); this.el.className = 'globe'; this.el.setAttribute('aria-hidden', 'true');
    this.el.innerHTML = '<span class="g-sap"></span><canvas width="460" height="460"></canvas>';
    this.vus = -1; this.agite = 1;
    this.f = [...Array(70)].map(() => ({ x: Math.random() * 460, y: Math.random() * 460, z: 0.5 + Math.random(), vx: 0, vy: 0 }));
    this.el.addEventListener('click', () => { this.agite = 1; });
  }
  pose(ring) {
    const s = series(); ring.appendChild(this.el);
    if (s.ok === this.vus) return;
    this.el.querySelector('.g-sap').innerHTML = sapin(s.n, s.ok, false, Math.max(0, s.ok - 1)); this.vus = s.ok;
  }
  dessine(dt, k) {
    const c = this.el.querySelector('canvas').getContext('2d'), sol = 460 - (56 + 90 * k);
    this.agite *= Math.exp(-dt / 2.2); c.clearRect(0, 0, 460, 460);
    c.fillStyle = '#f4f8fc'; c.beginPath(); c.moveTo(0, 460);
    for (let x = 0; x <= 460; x += 10) c.lineTo(x, sol + 10 * Math.sin(x * 0.016 + 1) + 5 * Math.sin(x * 0.04));
    c.lineTo(460, 460); c.fill();
    c.fillStyle = '#fff';
    for (const f of this.f) {
      const a = this.agite * 900; f.vx += ((Math.random() - 0.5) * a - f.vx) * 0.1; f.vy += ((Math.random() - 0.6) * a + 42 * f.z - f.vy) * 0.1;
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.y > sol + 6) { f.y = -5; f.x = Math.random() * 460; } if (f.y < -20) f.y = 0; f.x = (f.x + 460) % 460;
      c.globalAlpha = 0.5 + 0.35 * f.z; c.beginPath(); c.arc(f.x, f.y, 2.6 * f.z, 0, 6.3); c.fill();
    }
    c.globalAlpha = 1;
  }
}

// ---------- fin de séance : le sapin allumé et le cadeau ----------
const PAQUET = `<svg viewBox="0 0 80 78" aria-hidden="true"><g><rect x="10" y="32" width="60" height="42" rx="5" fill="#C9351C"/><rect x="34" y="32" width="12" height="42" fill="#E9B44C"/></g>
  <g class="couv"><rect x="5" y="21" width="70" height="14" rx="4" fill="#E0452B"/><rect x="34" y="21" width="12" height="14" fill="#F2C767"/><path d="M40 21C30 4 14 8 20 17c3 4 13 4 20 4zM40 21C50 4 66 8 60 17c-3 4-13 4-20 4z" fill="none" stroke="#E9B44C" stroke-width="4" stroke-linejoin="round"/></g></svg>`;
export function fete(record, ouvre) {
  const s = series(), d = document.createElement('div'); d.className = 'card nf';
  d.innerHTML = `<div class="nf-s">${sapin(s.n, s.ok, true)}</div><div class="nf-d"><b>Ton sapin de séance</b><small>${s.ok} ${s.ok > 1 ? 'boules allumées' : 'boule allumée'} sur ${s.n}</small>
    <button type="button" class="nf-c" aria-label="Ouvrir ton cadeau">${PAQUET}<span>Ouvre ton cadeau</span></button><p class="nf-m" hidden></p></div>`;
  const b = d.querySelector('.nf-c'), m = d.querySelector('.nf-m');
  b.addEventListener('click', (e) => {
    e.stopPropagation(); if (d.classList.contains('ouvert')) return; d.classList.add('ouvert'); ouvre(b);
    setTimeout(() => {
      if (record) { m.innerHTML = '<small>Dans le paquet : un record</small><b></b><span></span>'; m.querySelector('b').textContent = record[1]; m.querySelector('span').textContent = record[0]; }
      else m.textContent = tirer('noel.cadeau', NOEL.cadeau);
      b.hidden = true; m.hidden = false;
    }, 750);
  });
  return d;
}

// ---------- traîneau ----------
// Silhouette dessinée en direct : les rennes galopent. (x, y) = avant de l'attelage, 1 unité = 1 px
export function traineau(c, x, y, t, col) {
  c.save(); c.translate(x, y); c.fillStyle = c.strokeStyle = col; c.lineCap = c.lineJoin = 'round';
  const trait = (w, ...p) => { c.lineWidth = w; c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); };
  const renne = (dx, ph) => {
    const g = t * 9 + ph, s = Math.sin(g), k = Math.cos(g); c.save(); c.translate(dx, 1.4 * s); c.rotate(-0.05 + 0.04 * k);
    c.beginPath(); c.ellipse(0, 0, 8, 3.5, 0, 0, 6.3); c.fill();
    trait(3, [6, -1], [10.5, -7]); c.beginPath(); c.ellipse(12.8, -8, 3.2, 1.7, 0.35, 0, 6.3); c.fill(); // cou et tête
    trait(0.9, [10.5, -9], [9.4, -13], [11, -16]); trait(0.9, [9.4, -13], [7, -15]); trait(0.9, [11.2, -9], [12.4, -12.5], [14.4, -14.6]); // bois
    for (const [hx, m] of [[5.5, s], [4, -k], [-5.5, -s], [-7, k]]) trait(1.3, [hx, 2], [hx + 3.4 * m, 6], [hx + 5.5 * m - 1.4, 10]); // pattes
    trait(1.4, [-8, -1.5], [-10, -3]); c.restore();
  };
  renne(-14, 0); renne(-40, 1.6);
  c.globalAlpha *= 0.8; trait(0.8, [-6, -4], [-32, -4], [-66, -5]); c.globalAlpha /= 0.8; // rênes
  c.beginPath(); c.moveTo(-62, -5); c.quadraticCurveTo(-60, 5, -70, 6); c.lineTo(-88, 6); c.quadraticCurveTo(-97, 4, -98, -10); c.quadraticCurveTo(-93, -9, -91, -3); c.lineTo(-68, -2); c.quadraticCurveTo(-65, -2, -62, -5); c.fill(); // traîneau
  trait(1.3, [-94, 10], [-68, 10], [-60, 7.5], [-58, 3]); trait(1.1, [-74, 6], [-74, 10]); trait(1.1, [-87, 6], [-87, 10]); // patins
  c.beginPath(); c.ellipse(-88, -7, 6, 6.5, 0.2, 0, 6.3); c.fill(); // hotte
  c.beginPath(); c.ellipse(-76, -6, 4.6, 6, 0, 0, 6.3); c.fill(); c.beginPath(); c.arc(-75, -13.5, 2.9, 0, 6.3); c.fill(); // conducteur
  c.beginPath(); c.moveTo(-78, -14.5); c.quadraticCurveTo(-77, -20, -82.5, -18.5); c.quadraticCurveTo(-79, -23, -72.2, -15.5); c.fill(); trait(2, [-73, -7], [-66, -5]);
  c.restore();
}

// ---------- bouteille Vanvan : bonnet et givre ----------
export function habille(root) {
  root.querySelectorAll('svg.bottle:not([data-noel])').forEach((s) => {
    s.dataset.noel = 1;
    s.insertAdjacentHTML('beforeend', `<g class="givre" fill="none" stroke="#fff" stroke-linecap="round"><path d="M7 25c1-5 6-7 7.5-11M33 25c-1-5-6-7-7.5-11" stroke-width="2.4" opacity=".85"/>
      <path d="M7.5 27v4M10 24v3.5M32.5 27v5M30 24v3" stroke-width="1.5" opacity=".8"/><path d="M9 77v-8M9 73l-2-2M9 73l2-2M15 78v-5M15 75.5l-1.6-1.5M15 75.5l1.6-1.5M31 77v-9M31 73l-2-2M31 73l2-2M25 78v-4" stroke-width="1" opacity=".75"/></g>
      <g class="bonnet"><path d="M12.5 3C13-6 19-11 26-10c5 .8 8 5 8.5 9-2.5-3-5-4-7-3.5.3 2.5.2 5 0 7.5z" fill="#D8331A"/><rect x="11" y="1" width="18" height="5.4" rx="2.7" fill="#fff"/><circle cx="34.6" cy="1" r="2.9" fill="#fff"/></g>`);
  });
}
export const deshabille = (root) => root.querySelectorAll('svg.bottle[data-noel]').forEach((s) => { delete s.dataset.noel; s.querySelectorAll('.givre,.bonnet').forEach((g) => g.remove()); });
