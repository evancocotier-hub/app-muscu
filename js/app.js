import { modules, HOME } from './modules/index.js';

const pages = document.getElementById('pages');
const nav = document.getElementById('nav');
const pill = document.getElementById('pill');
const n = modules.length;
const app = document.getElementById('app');
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const worlds = document.getElementById('worlds');
const W = modules.map((m) => m.world || ['#1d2638', '#2d3f6b', '#5B8CFF']);
const tints = W.map((w) => hex(w[2]));
// Thème par page : encre claire sur les fonds sombres, encre prune sur le sable
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const DARKT = { fg: [255, 255, 255], tx: hex('#F3EDE4'), mute: hex('#B9AFA6'), nb: [24, 14, 20], a2: hex('#FF9A80') };
const LIGHTT = { fg: [49, 32, 35], tx: hex('#2A1A1E'), mute: hex('#7A6A62'), nb: [52, 36, 31], a2: hex('#C42A0E') };
const TH = W.map((w) => lum(hex(w[0])) > 0.35 ? LIGHTT : DARKT);
const mixc = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
const ss = (t) => { t = Math.max(0, Math.min(1, (t - 0.3) / 0.4)); return t * t * (3 - 2 * t); };
function theme(a, b, f) {
  const A = TH[a], B = TH[b], t = ss(f), st = app.style;
  for (const k of ['fg', 'nb']) st.setProperty('--' + k, mixc(A[k], B[k], t).join(','));
  for (const k of ['tx', 'mute', 'a2']) st.setProperty('--' + k, `rgb(${mixc(A[k], B[k], t).join(',')})`);
  const m = mixc(tints[a], tints[b], f); st.setProperty('--m', `rgb(${m.join(',')})`); st.setProperty('--mr', m.join(','));
  const bgc = `rgb(${mixc(hex(W[a][0]), hex(W[b][0]), f).join(',')})`;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', bgc);
  document.documentElement.style.background = bgc; document.body.style.background = bgc;
}
// un « monde » par page : son propre dégradé, qui apparaît en fondu pendant le balayage
const layers = W.map((w) => {
  const l = document.createElement('div');
  l.style.background = `radial-gradient(120% 60% at 20% 0%, ${w[2]}55, transparent 60%), radial-gradient(90% 50% at 100% 100%, ${w[2]}33, transparent 70%), linear-gradient(165deg, ${w[0]}, ${w[1]} 55%, ${w[0]})`;
  worlds.appendChild(l); return l;
});

// Citations qui flottent derrière chaque page (et, de temps en temps, un clin d'œil)
modules.forEach((m, i) => {
  const qs = m.quotes || []; if (!qs.length) return;
  const q = document.createElement('div'); q.className = 'quote q-' + m.id; layers[i].appendChild(q);
  // Sac mélangé gardé en mémoire : on ne revoit pas une citation avant d'avoir vu toutes les autres
  const bagKey = 'muscu.qbag.' + m.id;
  let bag; try { bag = JSON.parse(localStorage.getItem(bagKey)) || []; } catch { bag = []; }
  const pick = () => {
    bag = bag.filter((x) => x < qs.length);
    if (!bag.length) { bag = [...qs.keys()]; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
    const x = bag.shift(); try { localStorage.setItem(bagKey, JSON.stringify(bag)); } catch {} return qs[x];
  };
  const eg = [];
  const [z0, z1] = m.quoteZone || [20, 60];
  const next = () => {
    const egg = eg.length && Math.random() < (m.eggRate || 0.35) ? eg[eggN++ % eg.length] : null;
    const [txt, who] = egg ? [egg.txt, egg.who] : pick();
    q.innerHTML = egg ? `<div class="egg egg-${egg.id}">${egg.svg}</div>` : '';
    q.classList.toggle('is-egg', !!egg);
    const p = document.createElement('p');
    if (txt) (egg ? txt : `« ${txt} »`).split(' ').forEach((w, j) => {
      const s = document.createElement('span'); s.className = 'w'; s.textContent = w + ' ';
      s.style.animationDelay = `${0.25 + j * 0.12}s`; p.appendChild(s);
    });
    q.appendChild(p);
    if (who) { const s = document.createElement('small'); s.textContent = who; q.appendChild(s); }
    q.style.top = `${z0 + Math.random() * (z1 - z0)}%`;
    q.style.setProperty('--dx', `${(Math.random() < 0.5 ? -1 : 1) * (16 + Math.random() * 20)}px`);
    q.classList.remove('go'); void q.offsetWidth; q.classList.add('go');
  };
  q.addEventListener('animationend', (e) => { if (e.target === q) next(); }); next();
});
document.documentElement.style.setProperty('--n', n);

// Construire une page et un onglet par section
modules.forEach((m) => {
  const sec = document.createElement('section');
  sec.className = 'page'; sec.id = 'p-' + m.id; sec.setAttribute('aria-label', m.label);
  const inner = document.createElement('div'); inner.className = 'inner';
  sec.appendChild(inner); pages.appendChild(sec);
  m.render(inner);
  const tab = document.createElement('div');
  tab.className = 'tab'; tab.innerHTML = m.icon + m.label;
  nav.appendChild(tab);
});
const secs = [...pages.querySelectorAll('.inner')], tabs = [...nav.querySelectorAll('.tab')];

// Reprise : si l'iPhone a fermé l'app en arrière-plan, on la rouvre là où on l'avait laissée (page + défilement)
const RESUME = 'muscu.resume', RESUME_MAX = 45 * 60e3;
let saved = null;
try { saved = JSON.parse(sessionStorage.getItem(RESUME) || localStorage.getItem(RESUME) || 'null'); } catch {}
if (saved && Date.now() - saved.t > RESUME_MAX) saved = null;
let cur = Math.max(0, modules.findIndex((m) => m.id === HOME));
if (saved) { const i = modules.findIndex((m) => m.id === saved.page); if (i >= 0) cur = i; }
const w = () => pages.clientWidth || 1;

// La pastille suit le doigt en continu
function sync() {
  const x = pages.scrollLeft / w();
  pill.style.transform = `translateX(${x * 100}%)`;
  const near = Math.round(x);
  tabs.forEach((t, i) => t.classList.toggle('on', i === near));
  // profondeur : la page qui part recule, celle qui arrive avance
  secs.forEach((s, i) => {
    const d = Math.min(1, Math.abs(i - x));
    s.style.transform = d ? `scale(${1 - d * 0.08}) translateY(${d * 14}px)` : '';
    s.style.opacity = 1 - d * 0.55;
  });
  // teinte du fond : mélange des couleurs des deux pages voisines
  const a = Math.max(0, Math.min(n - 1, Math.floor(x))), b = Math.min(n - 1, a + 1), f = x - a;
  const c = tints[a].map((v, k) => Math.round(v + (tints[b][k] - v) * f));
  app.style.setProperty('--tint', `rgb(${c.join(',')})`);
  theme(a, b, f);
  layers.forEach((l, i) => { l.style.opacity = Math.max(0, 1 - Math.abs(i - x)); });
}
let raf = 0, settle;
pages.addEventListener('scroll', () => {
  cancelAnimationFrame(raf); raf = requestAnimationFrame(sync);
  clearTimeout(settle);
  settle = setTimeout(() => {
    const i = Math.round(pages.scrollLeft / w());
    if (i !== cur) { cur = i; const h = document.getElementById('hint'); if (h) h.style.opacity = 0; } keepSoon();
  }, 120);
}, { passive: true });

const go = (i) => pages.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * w(), behavior: 'smooth' });

addEventListener('muscu:go', (e) => go(modules.findIndex((m) => m.id === e.detail)));
// Ouverture : toujours sur le Profil, sans animation
const place = () => { pages.scrollLeft = cur * w(); sync(); };
const ro = new ResizeObserver(place); ro.observe(pages);
place();
if (saved && saved.scroll) {
  // le contenu (images, listes) arrive en plusieurs fois : on replace le défilement jusqu'à ce que l'utilisateur touche l'écran
  let touched = false; addEventListener('touchstart', () => { touched = true; }, { once: true, passive: true });
  const restore = () => { if (!touched) [...pages.children].forEach((p, i) => { const y = saved.scroll[modules[i].id]; if (y) p.scrollTop = y; }); };
  [0, 150, 500, 1200].forEach((ms) => setTimeout(restore, ms));
}
const keep = () => {
  if (!pages.clientWidth) return; // fenêtre déjà masquée : on garde la dernière sauvegarde
  const scroll = {}; [...pages.children].forEach((p, i) => { if (p.scrollTop) scroll[modules[i].id] = Math.round(p.scrollTop); });
  const v = JSON.stringify({ page: modules[cur]?.id, scroll, t: Date.now() });
  try { sessionStorage.setItem(RESUME, v); localStorage.setItem(RESUME, v); } catch {}
};
addEventListener('pagehide', keep);
let keepT; function keepSoon() { clearTimeout(keepT); keepT = setTimeout(() => keep(), 400); }
for (const p of pages.children) p.addEventListener('scroll', keepSoon, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
// Retour dans l'app après un passage en arrière-plan sans fermeture : on rafraîchit le compteur de temps
document.addEventListener('visibilitychange', () => { if (!document.hidden) keep(); });

// Pas de zoom : ni pincer, ni double-tap (Safari ignore parfois la balise viewport)
for (const g of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(g, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
{
  // double-tap : on bloque le zoom mais on garde le 2e toucher (ex. +250 ml deux fois de suite) ; une icône SVG n'a pas de click(), on vise son bouton
  let lastT = 0, sx = 0, sy = 0, moved = false;
  document.addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; moved = e.touches.length > 1; }, { passive: true });
  document.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (Math.abs(t.clientX - sx) > 10 || Math.abs(t.clientY - sy) > 10) moved = true; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    const now = e.timeStamp;
    if (!moved && now - lastT < 300 && e.cancelable && !e.target.closest('input,textarea,select,label')) { e.preventDefault(); (e.target.closest('button,a') || e.target).click?.(); }
    lastT = moved ? 0 : now;
  }, { passive: false });
}

// Trackpad : glisser à deux doigts fait coulisser les pages en suivant le geste, puis elles se calent
{
  let acc = 0, start = 0, idle;
  pages.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.ctrlKey) return;
    e.preventDefault();
    if (!acc) { start = Math.round(pages.scrollLeft / w()); pages.style.scrollSnapType = 'none'; }
    acc += e.deltaX; pages.scrollLeft += e.deltaX;
    clearTimeout(idle);
    idle = setTimeout(() => {
      const t = start + (acc > 40 ? 1 : acc < -40 ? -1 : 0); acc = 0;
      pages.scrollTo({ left: Math.max(0, Math.min(n - 1, t)) * w(), behavior: 'smooth' });
      setTimeout(() => { pages.style.scrollSnapType = ''; }, 450);
    }, 120);
  }, { passive: false });
}
// Sur ordinateur (lien de test) : la barre du bas devient cliquable, en plus du glisser et des flèches
// Glisser à la souris : pas de « glisser-déposer » d'image ou de texte qui couperait le geste
pages.addEventListener('dragstart', (e) => e.preventDefault());
// Barre du bas cliquable partout (téléphone et ordinateur), en plus du glisser
nav.classList.add('click');
tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
// Sur ordinateur : flèches du clavier et cliquer-glisser
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea')) return; // les flèches servent alors à déplacer le curseur
  if (e.key === 'ArrowRight') go(cur + 1);
  if (e.key === 'ArrowLeft') go(cur - 1);
});
let x0 = null, s0 = 0, t0 = 0;
pages.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('.ev,.wheel,textarea,input')) return;
  x0 = e.clientX; s0 = pages.scrollLeft; t0 = performance.now();
  pages.style.scrollSnapType = 'none'; pages.style.cursor = 'grabbing';
});
addEventListener('pointermove', (e) => { if (x0 !== null) pages.scrollLeft = s0 - (e.clientX - x0); });
addEventListener('pointerup', (e) => {
  if (x0 === null) return;
  const d = e.clientX - x0, fast = Math.abs(d) / (performance.now() - t0) > 0.4;
  const i0 = Math.round(s0 / w());
  x0 = null; pages.style.cursor = '';
  const target = i0 + ((d < -60 || (fast && d < -15)) ? 1 : (d > 60 || (fast && d > 15)) ? -1 : 0);
  pages.scrollTo({ left: Math.max(0, Math.min(n - 1, target)) * w(), behavior: 'smooth' });
  setTimeout(() => { pages.style.scrollSnapType = ''; }, 450);
});

// Hors connexion (actif une fois l'app mise en ligne et installée)
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // nouvelle version installée pendant l'ouverture : on recharge une fois pour l'afficher tout de suite (pendant l'écran de lancement)
  if (navigator.serviceWorker.controller) { let r = 0; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!r) { r = 1; location.reload(); } }); }
}
import('./push.js').catch(() => {});
import('./noel.js').then((m) => m.initNoel()).catch(() => {});

// Petite vibration au toucher : vibrate() sur Android ; sur iPhone (iOS 18+), l'astuce de l'interrupteur natif
{
  const lab = document.createElement('label'), sw = document.createElement('input');
  sw.type = 'checkbox'; sw.setAttribute('switch', ''); lab.appendChild(sw);
  lab.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-9px;top:-9px';
  lab.setAttribute('aria-hidden', 'true'); document.body.appendChild(lab);
  let lastH = 0;
  document.addEventListener('click', (e) => {
    if (e.target === lab || e.target === sw || !e.target.closest('button,.wd,.chip,[role=button],[role=menuitem]')) return;
    const now = performance.now(); if (now - lastH < 60) return; lastH = now;
    if (navigator.vibrate) navigator.vibrate(8); else lab.click();
  }, true);
}

const HOMEI = modules.findIndex((m) => m.id === 'profil');
const fgNow = () => app.style.getPropertyValue('--fg') || '255,255,255';
// Fond vivant : particules lumineuses qui montent doucement, en parallaxe avec le balayage
{
  const cv = document.createElement('canvas'); cv.className = 'fx'; cv.setAttribute('aria-hidden', 'true');
  worlds.after(cv);
  const cx = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1;
  const P = [...Array(46)].map(() => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.9, r: 0.6 + Math.random() * 1.8, ph: Math.random() * 6.3 }));
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  const fxro = new ResizeObserver(size); fxro.observe(cv);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(50, now - last) / 1000; last = now;
    if (!document.hidden && W) {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      const tint = getComputedStyle(app).getPropertyValue('--tint') || 'rgb(217,168,201)';
      const sx = pages.scrollLeft / w(), fade = HOMEI < 0 ? 1 : Math.min(1, Math.abs(sx - HOMEI) * 1.4);
      for (const p of P) {
        if (fade < 0.02) break;
        if (!still) { p.y -= dt * 0.018 * p.z; p.ph += dt * 0.8; }
        if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
        const x = ((p.x - sx * 0.12 * p.z) % 1 + 1) % 1 * W + Math.sin(p.ph) * 8 * p.z, y = p.y * H;
        const a = (0.25 + 0.35 * (0.5 + 0.5 * Math.sin(p.ph * 1.3))) * fade;
        const g = cx.createRadialGradient(x, y, 0, x, y, p.r * 6 * p.z);
        g.addColorStop(0, `rgba(${fgNow()},${a})`); g.addColorStop(0.35, tint.replace('rgb(', 'rgba(').replace(')', `,${a * 0.6})`)); g.addColorStop(1, 'rgba(0,0,0,0)');
        cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, p.r * 6 * p.z, 0, 6.3); cx.fill();
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
