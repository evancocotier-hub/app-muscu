// Petits blocs réutilisés par toutes les sections.
export const soon = (icon, title, text, step) => `
  <div class="card soon"><div class="ic">${icon}</div>
  <div><h2>${title}</h2><p class="muted">${text}</p></div></div>`;
export const check = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

// Molette de sélection façon iPhone : on fait défiler, rien à taper.
const IH = 40; // hauteur d'une ligne
export const wheel = (name, values, sel, fmt = (v) => v) => `
  <div class="wheel" data-wheel="${name}"><input type="hidden" name="${name}" value="${sel}">
    <div class="wheel-in">${values.map((v) => `<div data-v="${v}">${fmt(v)}</div>`).join('')}</div></div>`;
export function initWheels(root) {
  root.querySelectorAll('.wheel').forEach((w) => {
    const sc = w.querySelector('.wheel-in'), inp = w.querySelector('input'), items = [...sc.children];
    const i0 = Math.max(0, items.findIndex((x) => x.dataset.v === inp.value));
    const mark = () => {
      const i = Math.max(0, Math.min(items.length - 1, Math.round(sc.scrollTop / IH)));
      items.forEach((x, j) => x.classList.toggle('on', i === j));
      if (inp.value !== items[i].dataset.v) { inp.value = items[i].dataset.v; inp.dispatchEvent(new Event('change', { bubbles: true })); }
    };
    requestAnimationFrame(() => { sc.scrollTop = i0 * IH; items.forEach((x, j) => x.classList.toggle('on', j === i0)); });
    let tm; sc.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(mark, 60); }, { passive: true });
    items.forEach((x, j) => x.addEventListener('click', () => sc.scrollTo({ top: j * IH, behavior: 'smooth' })));
  });
}

// Pastilles à choix (un seul ou plusieurs), au toucher.
export const chips = (name, values, sel, multi = false) => `
  <div class="chips" data-chips="${name}" data-multi="${multi ? 1 : ''}"><input type="hidden" name="${name}" value="${sel ?? ''}">
  ${values.map(([v, l]) => `<button type="button" data-c="${v}" class="${(multi ? String(sel || '').split('|') : [String(sel)]).includes(String(v)) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
export function initChips(root) {
  root.querySelectorAll('.chips').forEach((c) => {
    const inp = c.querySelector('input'), multi = !!c.dataset.multi;
    c.addEventListener('click', (e) => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      if (multi) b.classList.toggle('on');
      else { const was = b.classList.contains('on'); c.querySelectorAll('[data-c]').forEach((x) => x.classList.remove('on')); if (!was || c.dataset.req) b.classList.add('on'); }
      inp.value = [...c.querySelectorAll('[data-c].on')].map((x) => x.dataset.c).join('|');
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
}

// Bulle du coach : un message humain, qu'on ferme d'un tap.
export function coach(title, lines, ok = 'Compris') {
  const app = document.getElementById('app');
  const d = document.createElement('div'); d.className = 'coach';
  d.innerHTML = `<div class="coach-bg"></div><div class="coach-card" role="dialog" aria-modal="true">
    <div class="coach-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 8v5M12 16.5v.5"/><path d="M10.3 3.8 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0z"/></svg></div>
    <h2></h2>${lines.map(() => '<p></p>').join('')}<button type="button" class="big on"></button></div>`;
  d.querySelector('h2').textContent = title;
  d.querySelectorAll('p').forEach((p, i) => { p.textContent = lines[i]; });
  d.querySelector('button').textContent = ok;
  app.appendChild(d); requestAnimationFrame(() => d.classList.add('open'));
  const close = () => { d.classList.remove('open'); setTimeout(() => d.remove(), 300); };
  d.querySelector('button').onclick = close; d.querySelector('.coach-bg').onclick = close;
}

// Téléphone tourné en paysage : l'app reste en portrait (on la fait pivoter, voir app.js).
// Ces deux aides ramènent les coordonnées d'un toucher et la boîte d'un élément dans le sens de l'app.
const rot = () => document.documentElement.dataset.rot || '';
export function pt(e) {
  const r = rot(), X = e.clientX, Y = e.clientY;
  if (r === 'l') return { x: innerHeight - Y, y: X };   // app pivotée de -90°
  if (r === 'r') return { x: Y, y: innerWidth - X };    // app pivotée de +90°
  return { x: X, y: Y };
}
export function box(el) {
  const b = el.getBoundingClientRect();
  if (!rot()) return b;
  const a = pt({ clientX: b.left, clientY: b.top }), c = pt({ clientX: b.right, clientY: b.bottom });
  const left = Math.min(a.x, c.x), top = Math.min(a.y, c.y), right = Math.max(a.x, c.x), bottom = Math.max(a.y, c.y);
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}
