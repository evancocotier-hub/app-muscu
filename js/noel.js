// Ambiance de Noël : neige qui tombe, qui se dépose sur les cartes et la barre du bas, guirlande sur l'accueil.
// S'allume toute seule du 1er décembre au 6 janvier. Se coupe dans le menu trois points de l'accueil.
import { box } from './ui.js';
import { Globe, fete, series, traineau, habille, deshabille } from './noel-deco.js';
import { NOEL, tirer } from './messages.js';

const KEY = 'muscu.noel';
export const saison = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
export const noelActif = () => { if (!saison()) return false; try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
// Bonjour du jour : seulement les 24 et 25 décembre
export const salutNoel = () => {
  const d = new Date(); if (!noelActif() || d.getMonth() !== 11) return '';
  return d.getDate() === 24 ? 'Bon réveillon' : d.getDate() === 25 ? 'Joyeux Noël' : '';
};
export function setNoel(on) {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {}
  if (noelActif()) start(); else stop();
  dispatchEvent(new CustomEvent('muscu:data'));
}

const app = document.getElementById('app'), pages = document.getElementById('pages'), nav = document.getElementById('nav');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const DPR = Math.min(2, devicePixelRatio || 1);
let run = null;
const now0 = () => performance.now();

// ---------- secouer le téléphone ----------
// L'iPhone demande une autorisation, et seulement après un toucher : on ne la réclame que si l'option est activée.
const KEYS = 'muscu.noel.secoue', DM = window.DeviceMotionEvent;
const secouable = !!DM && matchMedia('(pointer: coarse)').matches && !still;
const veutSecouer = () => { try { return localStorage.getItem(KEYS) === '1'; } catch { return false; } };
const setSecouer = (v) => { try { localStorage.setItem(KEYS, v ? '1' : '0'); } catch {} };
async function autoriser() { try { return DM.requestPermission ? (await DM.requestPermission()) === 'granted' : true; } catch { return false; } }

// ---------- fenêtre « Ambiance de Noël » (menu trois points) ----------
export function reglagesNoel() {
  const d = document.createElement('div'); d.className = 'coach rp'; app.appendChild(d);
  const ligne = (k, on, l, s) => `<label class="switch rp-row"><input type="checkbox" data-k="${k}" ${on ? 'checked' : ''}><i></i><span><b>${l}</b><small>${s}</small></span></label>`;
  d.innerHTML = `<div class="coach-bg"></div><div class="coach-card" role="dialog" aria-modal="true" aria-label="Ambiance de Noël">
    <span class="kicker">Jusqu’au 6 janvier</span><h2>Ambiance de Noël</h2>
    <div class="rp-list">${ligne('noel', noelActif(), 'Neige et guirlande', 'La neige se pose sur les cartes et sur tes séries. Touche une carte pour la faire tomber.')}
      ${secouable ? ligne('secoue', veutSecouer(), 'Secouer pour déneiger', 'Un bon coup de poignet et toute la neige tombe. L’iPhone va te demander l’accès aux mouvements.') : ''}</div>
    <p class="rp-info" hidden></p><button type="button" class="ob-skip rp-close">Fermer</button></div>`;
  const info = (t) => { const p = d.querySelector('.rp-info'); p.textContent = t; p.hidden = !t; };
  const close = () => { d.classList.remove('open'); setTimeout(() => d.remove(), 300); };
  d.addEventListener('click', (e) => { if (e.target.closest('.coach-bg,.rp-close')) close(); });
  d.addEventListener('change', async (e) => {
    const t = e.target; info('');
    if (t.dataset.k === 'noel') return setNoel(t.checked);
    if (t.checked && !(await autoriser())) { t.checked = false; info('L’iPhone a refusé l’accès aux mouvements. Ferme complètement l’app, rouvre-la et réessaie.'); }
    setSecouer(t.checked);
  });
  requestAnimationFrame(() => d.classList.add('open'));
}


// ---------- flocons (images préparées une fois) ----------
const sprite = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n / 2); return c; };
const rond = (bord) => sprite(32, (x, m) => {
  const g = x.createRadialGradient(m, m, 0, m, m, m);
  g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(255,255,255,.92)'); g.addColorStop(0.68, bord); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
});
const cristal = (trait) => sprite(56, (x, m) => {
  x.translate(m, m); x.lineCap = 'round'; x.strokeStyle = trait; x.lineWidth = 2.6;
  for (let i = 0; i < 6; i++) {
    x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -24);
    x.moveTo(-6, -20); x.lineTo(0, -14); x.lineTo(6, -20); x.moveTo(-4, -11); x.lineTo(0, -7); x.lineTo(4, -11); x.stroke();
  }
});
let SP;
const sprites = () => SP || (SP = { nuit: [rond('rgba(255,255,255,.35)'), cristal('#fff')], jour: [rond('rgba(120,140,170,.4)'), cristal('#8b9bb2')] });

// ---------- couche de neige posée sur le haut d'un bloc ----------
const UP = 18, DOWN = 16; // place au-dessus et au-dessous du bord
class Cap {
  constructor(parent, r, ep = 1) { // ep : épaisseur (plus fine sur les séries, pour garder les chiffres lisibles)
    this.ep = ep;
    this.cv = document.createElement('canvas'); this.cv.className = 'neige-cap'; parent.appendChild(this.cv);
    this.r = r; this.a = still ? 0.8 : rnd(0.2, 0.35); this.v = rnd(0.8, 1.2); this.w = 0; this.drawn = -1;
    this.p = [rnd(0, 6), rnd(0, 6), rnd(0, 6), rnd(0, 6)];
  }
  place(x, y, w) {
    this.x = x; this.y = y; this.cv.hidden = false;
    this.cv.style.transform = `translate(${x}px,${y - UP}px)`;
    if (w !== this.w) {
      this.w = w; this.cv.width = w * DPR; this.cv.height = (UP + DOWN) * DPR;
      this.cv.style.width = w + 'px'; this.cv.style.height = UP + DOWN + 'px'; this.drawn = -1;
    }
    this.draw();
  }
  draw() {
    if (!this.w || Math.abs(this.a - this.drawn) < 0.012) return; this.drawn = this.a;
    const { w, r, a, p } = this, c = this.cv.getContext('2d'), top = [], bot = [];
    for (let x = 0; x <= w; x += 3) {
      const d = Math.min(x, w - x), arc = d < r ? r - Math.sqrt(r * r - (r - d) ** 2) : 0; // suit l'arrondi du coin
      const k = Math.max(0, Math.min(1, (d - 5) / (r * 1.3))), e = k * k * (3 - 2 * k);
      const h = this.ep * (9.5 + 2.2 * Math.sin(x * 0.021 + p[0]) + 1.3 * Math.sin(x * 0.057 + p[1]));
      const g = this.ep * (2.2 + 1.8 * Math.sin(x * 0.075 + p[2]) + 1.2 * Math.sin(x * 0.17 + p[3]));
      top.push([x, UP + arc - h * a * e]); bot.push([x, UP + arc + Math.max(0.4, g) * a * e]);
    }
    c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, w, UP + DOWN);
    c.beginPath(); top.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); bot.reverse().forEach(([x, y]) => c.lineTo(x, y)); c.closePath();
    const g = c.createLinearGradient(0, UP - 10, 0, UP + 6);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#f3f7fb'); g.addColorStop(1, '#c9d6e4');
    c.shadowColor = 'rgba(30,40,60,.35)'; c.shadowBlur = 3 * DPR; c.shadowOffsetY = DPR; c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
  }
}

// ---------- guirlande en haut de chaque page ----------
function guirlande() {
  const g = document.createElement('div'); g.className = 'guirlande'; g.setAttribute('aria-hidden', 'true');
  const W = 390, col = ['#E9B44C', '#E0452B', '#5E8C61'], pts = [0, 130, 260, 390]; let fil = '', amp = '', n = 0;
  for (let i = 0; i < 3; i++) {
    const a = pts[i], b = pts[i + 1], s = 34; fil += `M${a} 2Q${(a + b) / 2} ${s} ${b} 2`;
    for (const t of [0.14, 0.38, 0.62, 0.86]) {
      const x = a + (b - a) * t, y = 2 * ((1 - t) ** 2 + t * t) + 2 * t * (1 - t) * s, c = col[n % 3];
      amp += `<g class="gl-l" style="--d:${(n % 6) * 0.4}s"><circle class="gl-h" cx="${x}" cy="${y + 7}" r="11" fill="url(#gl${n % 3})"/><rect x="${x - 1.7}" y="${y - 0.5}" width="3.4" height="3.6" rx="1" fill="#3b2a25"/><path d="M${x} ${y + 12.5}c-3.6-2.6-3.8-6-2-9.4h4c1.8 3.4 1.6 6.8-2 9.4z" fill="${c}"/></g>`; n++;
    }
  }
  g.innerHTML = `<svg viewBox="0 0 ${W} 40"><defs>${col.map((c, i) => `<radialGradient id="gl${i}"><stop offset=".2" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs><path d="${fil}" fill="none" stroke="currentColor" stroke-width="1.3"/>${amp}</svg>`;
  return g;
}

// Position d'un bloc dans sa page (insensible aux animations et à la rotation de l'écran)
const posOf = (c, racine) => { let x = 0, y = 0, n = c; while (n && n !== racine) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return [x, y, c.offsetWidth]; };
// Pose une couche sur chaque bloc ; les couches en trop sont cachées
function poser(caps, els, racine, creer) {
  const max = racine.clientWidth + 2;
  els.map((c) => posOf(c, racine)).forEach(([x, y, w], i) => {
    const k = caps[i] || (caps[i] = creer());
    if (x < -2 || x + w > max) k.cv.hidden = true; else k.place(x, y, w);
  });
  for (let i = els.length; i < caps.length; i++) caps[i].cv.hidden = true;
}
// Tapis de neige au bas de l'écran
function sol(c, W, H, h, t = 0) {
  if (h < 1) return;
  for (const [k, a, f] of [[1, '#c3d0df', 0.013], [0.72, '#f4f8fc', 0.019]]) {
    c.globalAlpha = k === 1 ? 0.75 : 0.96; c.fillStyle = a; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W + 6; x += 6) c.lineTo(x, H - h * k * (0.8 + 0.2 * Math.sin(x * f + k * 9 + t)));
    c.lineTo(W, H); c.closePath(); c.fill();
  }
  c.globalAlpha = 1;
}

function start() {
  if (run) return;
  app.classList.add('noel');
  const ac = new AbortController(), on = (t, e, f, o = {}) => t.addEventListener(e, f, { signal: ac.signal, ...o });
  const R = run = { ac, obs: [], els: [], raf: 0 };

  // Une couche par page, posée dans la page : elle défile avec les cartes
  const lays = [...pages.children].map((page) => {
    const inner = page.querySelector('.inner'), el = document.createElement('div');
    el.className = 'neige-lay'; el.setAttribute('aria-hidden', 'true'); R.els.push(el);
    const L = { page, inner, el, caps: [], cards: [], t: 0 };
    const place = () => {
      L.t = 0; if (!run) return;
      if (el.parentNode !== inner) inner.appendChild(el);
      L.cards = [...inner.querySelectorAll('.card')].filter((c) => !c.parentElement.closest('.card,.sheet') && c.offsetWidth > 100 && c.offsetHeight > 36);
      poser(L.caps, L.cards, inner, () => new Cap(el, 22));
    };
    const soon = () => { if (!L.t) L.t = setTimeout(place, 60); };
    habille(inner);
    const mo = new MutationObserver((rs) => { habille(inner); if (rs.some((r) => !el.contains(r.target) && ![...r.addedNodes].includes(el))) soon(); });
    mo.observe(inner, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    const ro = new ResizeObserver(soon); ro.observe(inner); R.obs.push(mo, ro);
    const g = guirlande(); page.prepend(g); R.els.push(g);
    place(); return L;
  });
  const barre = document.createElement('div'); barre.className = 'neige-lay neige-nav'; app.appendChild(barre); R.els.push(barre);
  const bcap = new Cap(barre, 24), placeNav = () => bcap.place(nav.offsetLeft, nav.offsetTop, nav.offsetWidth);
  const nro = new ResizeObserver(placeNav); nro.observe(nav); nro.observe(app); R.obs.push(nro);

  // Séance en direct : la neige tombe derrière les séries et se pose dessus. L'écran est redessiné à chaque
  // validation, donc on remet la couche tout de suite, avant l'affichage.
  const V = { el: null, body: null, caps: [], blocs: [], lay: document.createElement('div'), cv: document.createElement('canvas'), mo: null, fin: false, globe: null, mot: '', fete: null, t0: 0 };
  V.lay.className = 'neige-lay'; V.cv.className = 'neige neige-live'; R.els.push(V.lay, V.cv);
  const poseLive = () => {
    if (!run || !V.el) return;
    const body = V.el.querySelector('.lv-body'); if (!body) return;
    if (V.cv.parentNode !== V.el) V.el.prepend(V.cv);
    if (V.lay.parentNode !== body) body.appendChild(V.lay);
    // Repos : le chrono devient une boule à neige, avec le sapin de la séance dedans
    const ring = V.el.querySelector('.lv-ring');
    if (ring) {
      V.globe = V.globe || new Globe(); if (V.globe.el.parentNode !== ring) V.globe.pose(ring);
      const m = V.el.querySelector('.lv-rmsg'); if (m && !/t-/.test(m.className)) { V.mot = V.mot || tirer('noel.repos', NOEL.repos); if (m.textContent !== V.mot) m.textContent = V.mot; }
    } else { V.mot = ''; if (V.globe) V.globe.agite = 1; }
    // Bilan : le sapin allumé et le cadeau (l'élément est gardé d'un affichage à l'autre)
    const st = body.querySelector('.lv-stats');
    if (st && series().ok) {
      const t0 = series().t0;
      if (!V.fete || V.t0 !== t0) { const r = body.querySelector('.lv-recs .s-rec'); V.t0 = t0;
        V.fete = fete(r && [r.querySelector('span').textContent, r.querySelector('b').textContent], (b) => { if (still) return; const q = box(b), o = box(app); eclat(q.left - o.left + q.width / 2, q.top - o.top + 30, 0, 60, true); }); }
      if (V.fete.previousElementSibling !== st) st.after(V.fete);
    }
    V.body = body; V.blocs = [...body.querySelectorAll('.lv-set,.card')].filter((c) => !c.parentElement.closest('.card'));
    const serie = V.blocs.map((c) => c.classList.contains('lv-set')).join();
    if (serie !== V.serie) { V.serie = serie; V.caps.forEach((c) => c.cv.remove()); V.caps = []; }
    let i = V.caps.length; poser(V.caps, V.blocs, body, () => new Cap(V.lay, V.blocs[i].classList.contains('lv-set') ? 16 : 22, V.blocs[i++].classList.contains('lv-set') ? 0.62 : 0.85));
    const fin = !!body.querySelector('.lv-stats');
    if (fin && !V.fin && !still) for (let j = 0; j < 5; j++) setTimeout(() => run === R && eclat(W * rnd(0.1, 0.9), H * rnd(0.3, 0.6), 0, 26, true), j * 260); // séance finie : bouquet
    V.fin = fin;
  };
  const guette = () => {
    const el = app.querySelector(':scope>.live'); if (el === V.el) return;
    V.mo?.disconnect(); V.el = el; V.fin = false; V.globe = null; if (!el) return;
    V.mo = new MutationObserver((rs) => { const rg = el.querySelector('.lv-ring'); if ((rg && V.globe?.el.parentNode !== rg) || V.lay.parentNode !== el.querySelector('.lv-body') || rs.some((r) => r.type === 'attributes' && !V.lay.contains(r.target))) poseLive(); });
    V.mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); R.obs.push(V.mo);
    on(el, 'load', poseLive, { capture: true }); // image de démo chargée : les séries descendent
    size(); poseLive();
  };
  const amo = new MutationObserver(guette); amo.observe(app, { childList: true }); R.obs.push(amo);

  // Deux profondeurs : beaucoup de flocons derrière les cartes, quelques-uns devant (le texte reste lisible)
  const toile = (cls, avant) => { const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); avant ? avant.after(c) : app.appendChild(c); R.els.push(c); return c; };
  const fond = toile('neige neige-fond', document.getElementById('worlds')), front = toile('neige neige-front');
  let W = 0, H = 0;
  const size = () => { W = app.clientWidth; H = app.clientHeight; for (const c of [fond, front, V.cv]) { c.width = W * DPR; c.height = H * DPR; } };
  const sro = new ResizeObserver(() => { size(); poseLive(); }); sro.observe(app); R.obs.push(sro); size();
  // Écran de lancement : il neige déjà
  const splash = document.getElementById('splash'), scv = splash && !still ? document.createElement('canvas') : null;
  if (scv) { scv.className = 'neige'; scv.width = innerWidth * DPR; scv.height = innerHeight * DPR; splash.prepend(scv); R.els.push(scv); }
  const flocon = (z0, z1, cr) => ({ x: Math.random(), y: Math.random(), z: rnd(z0, z1), ph: rnd(0, 6.3), rot: rnd(0, 6.3), cr });
  const F = [...Array(95)].map((_, i) => flocon(0.45, i % 9 ? 1.15 : 1.9, i % 11 === 0)), D = [...Array(10)].map((_, i) => flocon(0.7, 1.2, i % 5 === 0));
  let bits = []; // neige secouée et éclats
  const eclat = (x, y, w, n, up) => { for (let i = 0; i < n && bits.length < 220; i++) bits.push({ x: x + rnd(0, w), y: y + rnd(-6, 2), vx: rnd(-34, 34) * (up ? 3 : 1), vy: up ? rnd(-230, -60) : rnd(-50, 30), r: rnd(1.4, 4), t: 0, cr: up && i % 3 === 0 }); };

  // Toucher une carte (ou la barre) fait tomber sa neige ; elle revient ensuite
  const secoue = (k, el) => { if (k.a < 0.15) return; const b = box(el), o = box(app); eclat(b.left - o.left + 10, b.top - o.top, b.width - 20, Math.round(12 + 26 * k.a), false); k.a = 0.06; k.draw(); };
  if (!still) {
    on(pages, 'click', (e) => { for (const L of lays) L.cards.forEach((c, i) => { if (c.contains(e.target) && L.caps[i] && !L.caps[i].cv.hidden) secoue(L.caps[i], c); }); }, { capture: true });
    on(nav, 'click', () => secoue(bcap, nav), { capture: true });
    on(document, 'click', (e) => { const c = e.target.closest?.('.live .lv-body>.card'), k = c && V.caps[V.blocs.indexOf(c)]; if (k) secoue(k, c); }, { capture: true });
    // Secouer le téléphone : toute la neige visible tombe d'un coup
    if (secouable) {
      let g = null, coups = 0, t0 = 0, repos = 0;
      on(window, 'devicemotion', (e) => {
        const a = e.accelerationIncludingGravity, now = performance.now(); if (!a || a.x == null || !veutSecouer()) return;
        if (V.globe && g && Math.hypot(a.x - g[0], a.y - g[1], a.z - g[2]) > 10) V.globe.agite = 1; // boule à neige secouée
        const p = g; g = [a.x, a.y, a.z]; if (!p || now < repos || app.querySelector(':scope>.live,:scope>.ob')) return;
        if (Math.hypot(g[0] - p[0], g[1] - p[1], g[2] - p[2]) < 14) return;
        if (now - t0 > 700) coups = 0; t0 = now;
        if (++coups < 3) return; coups = 0; repos = now + 1500;
        const L = lays[Math.round(pages.scrollLeft / (W || 1))]; if (!L) return;
        L.cards.forEach((c, i) => { const k = L.caps[i]; if (!k || k.cv.hidden) return; const b = box(c); if (b.top > -20 && b.top < H) secoue(k, c); else { k.a = 0.06; k.draw(); } });
        secoue(bcap, nav); navigator.vibrate?.(30);
      });
      // l'autorisation se perd quand l'app est fermée : on la reprend au premier toucher, sans rien demander si l'option est coupée
      if (DM.requestPermission) on(document, 'click', () => { if (veutSecouer()) autoriser(); }, { once: true });
    }
    // Série validée en séance : petit éclat de flocons depuis le bouton
    on(document, 'click', (e) => {
      const b = e.target.closest?.('.live [data-ok]'); if (!b || b.closest('.lv-set')?.classList.contains('ok')) return;
      const ligne = b.closest('.lv-set'), k = V.caps[V.blocs.indexOf(ligne)]; if (k) secoue(k, ligne);
      const r = box(b), o = box(app); eclat(r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, 0, 34, true);
    }, { capture: true });
  }

  let vol = now0() + 9000; // prochain passage du traîneau
  let last = performance.now(), sx = pages.scrollLeft, vent = 0, pousse = 0, niveau = 0.25, rafale = now0() + 5000, motte = now0() + 6000;
  const dessine = (c, list, dt, sp, alpha, W, H) => {
    for (const f of list) {
      f.y += dt * (0.035 + 0.05 * f.z); f.ph += dt * 0.9; f.rot += dt * 0.5; f.x += dt * (0.008 + vent * f.z);
      if (f.y > 1.03) { f.y = -0.03; f.x = Math.random(); }
      f.x = ((f.x % 1) + 1) % 1;
      const r = f.cr ? 5.5 * f.z : 2.6 * f.z, x = f.x * W + Math.sin(f.ph) * 9 * f.z, y = f.y * H;
      c.globalAlpha = alpha * Math.min(1, 0.45 + 0.5 * f.z);
      if (f.cr) { c.save(); c.translate(x, y); c.rotate(f.rot); c.drawImage(sp[1], -r, -r, 2 * r, 2 * r); c.restore(); } else c.drawImage(sp[0], x - r, y - r, 2 * r, 2 * r);
    }
  };
  const frame = (now) => {
    if (run !== R) return; R.raf = requestAnimationFrame(frame);
    if (now - last < 30) return; // 30 images/s suffisent, la batterie dit merci
    const dt = Math.min(60, now - last) / 1000; last = now;
    if (document.hidden || !W) return;
    // une rafale de temps en temps, plus le vent créé par le balayage des pages
    if (now > rafale + 2600) rafale = now + rnd(7000, 14000);
    const souffle = now > rafale ? Math.sin((now - rafale) / 2600 * Math.PI) * 0.22 : 0;
    const s = pages.scrollLeft; vent += ((sx - s) / W * 6 + souffle - vent) * 0.12; sx = s;
    if (scv?.isConnected) { const x = scv.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0); x.clearRect(0, 0, innerWidth, innerHeight); dessine(x, F, dt, sprites().nuit, 0.9, innerWidth, innerHeight); return; }
    const live = app.querySelector(':scope>.live,:scope>.ob'), cx = (V.el ? V.cv : fond).getContext('2d'), fx = front.getContext('2d');
    front.classList.toggle('dessus', !!live);
    for (const c of [cx, fx]) { c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H); }
    const i = Math.round(s / W), sp = sprites()[pages.children[i]?.classList.contains('home') ? 'jour' : 'nuit'];
    const repos = V.el?.querySelector('.lv-rest'), marge = H - nav.offsetTop - nav.offsetHeight;
    if (V.el) { dessine(cx, F, dt, sprites().nuit, 0.7, W, H); sol(cx, W, H, 34 * niveau); }
    else if (!live) { dessine(cx, F, dt, sp, 0.95, W, H); sol(cx, W, H, (marge + 14) * niveau); dessine(fx, D, dt, sprites().nuit, 0.65, W, H); }
    // Traîneau : il passe dans l'espace libre au-dessus de la citation de l'accueil, derrière les cartes
    const accueil = pages.children[i];
    if (!live && now > vol && accueil?.classList.contains('home')) {
      const t = (now - vol) / 1000, x = -20 + t * 62, q = accueil.querySelector('.q-stage'), y = q ? box(q).top - box(app).top + 33 : 330;
      if (x > W + 120) vol = now + rnd(30000, 50000);
      else { cx.globalAlpha = 0.9; traineau(cx, x, y - 6 * Math.sin(Math.min(1, x / W) * Math.PI), t, '#4a2f28');
        for (let j = 0; j < 14; j++) { const u = (t * 0.7 + j / 14) % 1; cx.globalAlpha = (1 - u) * 0.8; cx.fillStyle = '#D99A2B'; cx.beginPath(); cx.arc(x - 98 - u * 60, y + 6 + Math.sin(j * 7.3) * 7 * (0.3 + u), 1.5 * (1 - u * 0.6), 0, 6.3); cx.fill(); } cx.globalAlpha = 1; }
    }
    if (repos) { // pendant le repos, la neige monte en bas de l'écran au rythme du chrono
      const arc = repos.querySelector('#lvArc'), k = arc ? Math.max(0, Math.min(1, parseFloat(getComputedStyle(arc).strokeDashoffset) / (2 * Math.PI * 88))) : 0;
      dessine(fx, D, dt, sprites().nuit, 0.8, W, H); sol(fx, W, H, 14 + 40 * k); V.globe?.dessine(dt, k);
    }
    // de temps en temps, un paquet de neige se décroche tout seul
    if (now > motte) { motte = now + rnd(4000, 8000);
      const L = lays[i], c = L && !live ? L.cards.map((c, j) => [c, L.caps[j]]).filter(([c, k]) => { if (!k || k.cv.hidden || k.a < 0.55) return false; const y = box(c).top - box(app).top; return y > 0 && y < H * 0.8; }) : [];
      if (c.length) { const [b, k] = c[Math.floor(Math.random() * c.length)], r = box(b), o = box(app); eclat(r.left - o.left + rnd(20, r.width - 70), r.top - o.top, 50, 12, false); k.a -= 0.14; k.draw(); } }
    bits = bits.filter((b) => b.t < 1.6 && b.y < H + 10);
    for (const b of bits) {
      b.t += dt; b.vy += 420 * dt; b.vx *= 0.985; b.x += b.vx * dt; b.y += b.vy * dt; const r = b.cr ? b.r * 2.4 : b.r;
      fx.globalAlpha = Math.max(0, Math.min(1, (1.6 - b.t) * 1.6)); fx.drawImage(sprites().nuit[b.cr ? 1 : 0], b.x - r, b.y - r, 2 * r, 2 * r);
    }
    // La couche s'épaissit : vite au début, puis de plus en plus doucement
    pousse += dt;
    if (pousse > 0.4) { const k = 1 - Math.exp(-pousse / 28); pousse = 0;
      niveau += (1 - niveau) * k;
      const L = lays[i]; for (const c of V.el ? V.caps : live ? [] : [...(L ? L.caps : []), bcap]) { c.a += (1 - c.a) * k * c.v; if (!c.cv.hidden) c.draw(); } }
  };
  guette();
  if (!still) R.raf = requestAnimationFrame(frame);
}

function stop() {
  if (!run) return; const R = run; run = null;
  cancelAnimationFrame(R.raf); R.ac.abort(); R.obs.forEach((o) => o.disconnect()); R.els.forEach((e) => e.remove());
  deshabille(app); app.querySelectorAll('.globe,.nf').forEach((e) => e.remove());
  app.classList.remove('noel');
}

export function initNoel() { if (noelActif()) start(); }
