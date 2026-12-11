// Fiche « photos de progression » (ouverte depuis la page Séance).
import { listPhotos, savePhoto, deletePhoto, shrink, POSES } from './photos.js';
import { key, today, parse, MOIS, esc } from './days.js';
import { coach } from './ui.js';

let pose = POSES[0], cmpA = null, cmpB = null, pickA = true;
const lab = (p) => `${parse(p.d).getDate()} ${MOIS[parse(p.d).getMonth()]} ${parse(p.d).getFullYear()}`;
const cam = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';

export async function photoCard(el) {
  const ph = await listPhotos(), last = ph[ph.length - 1];
  el.innerHTML = `<div class="ag-row"><div><h2>Mes photos de progression</h2><p class="muted">${ph.length ? `${ph.length} photo${ph.length > 1 ? 's' : ''} · dernière le ${lab(last)}` : 'Une photo par mois, ou après une séance, pour voir ton corps changer.'}</p></div>
    ${last ? `<img class="ph-thumb" alt="" src="${last.src}">` : '<span class="chip add">Commencer</span>'}</div>`;
}

export async function openPhotos(onChange) {
  const app = document.getElementById('app');
  let sh = document.getElementById('phSheet');
  if (!sh) {
    sh = document.createElement('div'); sh.className = 'sheet'; sh.id = 'phSheet'; sh.hidden = true;
    sh.innerHTML = '<div class="sheet-bg" data-close></div><div class="sheet-card" id="phCard"></div>';
    app.appendChild(sh);
    sh.addEventListener('click', (e) => {
      const pd = e.target.closest('[data-phdel]'); if (pd) { deletePhoto(pd.dataset.phdel).then(() => { draw(); onChange?.(); }); return; }
      const b = e.target.closest('button,[data-close]'); if (!b) return;
      if (b.dataset.close !== undefined) { sh.classList.remove('open'); setTimeout(() => { sh.hidden = true; }, 300); return; }
      if (b.dataset.pose) { pose = b.dataset.pose; sh.querySelectorAll('[data-pose]').forEach((x) => x.classList.toggle('on', x === b)); return; }
      if (b.dataset.ph) { if (pickA) cmpA = b.dataset.ph; else cmpB = b.dataset.ph; pickA = !pickA; draw(); }
    });
  }
  const card = sh.querySelector('#phCard');
  async function draw() {
    const photos = await listPhotos();
    if (photos.length >= 2) {
      cmpA = cmpA && photos.find((p) => p.id === cmpA) ? cmpA : photos[0].id;
      cmpB = cmpB && photos.find((p) => p.id === cmpB) ? cmpB : photos[photos.length - 1].id;
    }
    const A = photos.find((p) => p.id === cmpA), B = photos.find((p) => p.id === cmpB);
    card.innerHTML = `<div class="grab"></div><div class="kicker">Rien ne quitte ton téléphone</div><h1>Ta progression</h1>
      ${A && B ? `<div class="cmp" id="phCmp"><img src="${B.src}" alt="Après"><div class="cmp-a"><img src="${A.src}" alt="Avant"></div><i class="cmp-h"></i>
        <span class="cmp-l">${lab(A)}</span><span class="cmp-r">${lab(B)}</span></div>
        <p class="muted center">Fais glisser pour comparer. Touche deux photos ci-dessous pour choisir « avant » puis « après ».</p>` : ''}
      <h2 style="margin:16px 0 8px">Nouvelle photo</h2>
      <div class="tags">${POSES.map((x) => `<button type="button" data-pose="${x}" class="${pose === x ? 'on' : ''}">${x}</button>`).join('')}</div>
      <p class="ob-tip">Pour comparer facilement : même endroit, même lumière, même heure (le matin), même pose.</p>
      <label class="big on ph-take">${cam} Prendre une photo<input type="file" accept="image/*" capture="user" hidden></label>
      ${photos.length ? `<h2 style="margin:18px 0 8px">Toutes tes photos</h2><div class="ph-grid">${photos.slice().reverse().map((p) => `<button type="button" class="ph ${p.id === cmpA ? 'a' : p.id === cmpB ? 'b' : ''}" data-ph="${p.id}"><img src="${p.src}" alt=""><small>${lab(p)}<br>${esc(p.pose || '')}</small><span class="ph-del" data-phdel="${p.id}" aria-label="Supprimer">×</span></button>`).join('')}</div>` : ''}`;
    card.querySelector('input[type=file]').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const src = await shrink(f); await savePhoto({ id: Date.now().toString(36), d: key(today()), pose, src }); cmpB = null; await draw(); onChange?.(); }
      catch { coach('Photo', ['Impossible d’enregistrer cette photo ici. Ça fonctionnera une fois l’app installée sur ton iPhone.'], 'D’accord'); }
    });
    const cmp = card.querySelector('#phCmp');
    if (cmp) {
      const a = cmp.querySelector('.cmp-a'), h = cmp.querySelector('.cmp-h');
      const set = (x) => { const r = cmp.getBoundingClientRect(), p = Math.max(0, Math.min(1, (x - r.left) / r.width)); a.style.width = `${p * 100}%`; h.style.left = `${p * 100}%`; };
      const fit = () => { a.querySelector('img').style.width = `${cmp.clientWidth}px`; }; new ResizeObserver(fit).observe(cmp);
      let on = false;
      cmp.addEventListener('pointerdown', (e) => { on = true; cmp.setPointerCapture(e.pointerId); set(e.clientX); });
      cmp.addEventListener('pointermove', (e) => { if (on) set(e.clientX); });
      cmp.addEventListener('pointerup', () => { on = false; });
    }
  }
  await draw();
  sh.hidden = false; requestAnimationFrame(() => sh.classList.add('open'));
}
