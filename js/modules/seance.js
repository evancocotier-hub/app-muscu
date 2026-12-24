import { SEANCE } from '../citations.js';
import { icons } from '../icons.js';
import { check, pt, box } from '../ui.js';
import { store } from '../store.js';
import { photoCard, openPhotos } from '../photoui.js';
import { eventsOn, addDays, isDone, today, esc } from '../days.js';
import { demo, prise, ERREURS } from '../seance/demos.js';
import { EXOS, EXO, GROUPES, MATOS } from '../seance/exos.js';
import { PROGRAMMES } from '../seance/programmes.js';
import { bestOf, lastOf, fmtKg } from '../seance/coach.js';
import { body, light, zoom, NOMS } from '../anatomy.js';
import { conseil, etat, raison, moment } from '../seance/recup.js';
import { startLive, resumeLive } from '../seance/live.js';

const GN = Object.fromEntries(GROUPES);
const modeles = () => store.get('modeles') || [];
const setModeles = (m) => { store.set('modeles', m); dispatchEvent(new CustomEvent('muscu:data')); };
const logs = () => store.get('seances') || [];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const groupsOf = (m) => [...new Set(m.x.map((x) => EXO[x.id]?.g).filter(Boolean))];
const dureeOf = (m) => Math.round(m.x.reduce((a, x) => a + x.n * (45 + x.rest), 0) / 60 + 12);
const plus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
const play = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.4-6.5a1 1 0 0 0 0-1.8L9.5 4.6A1 1 0 0 0 8 5.5z"/></svg>';
const dateCourte = (t) => new Date(t).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

// ---------- feuille glissante réutilisable ----------
let sheetEl;
function sheet(html, cls = '', keep = false) {
  if (!sheetEl) {
    sheetEl = document.createElement('div'); sheetEl.className = 'sheet s-sheet'; sheetEl.hidden = true;
    sheetEl.innerHTML = '<div class="sheet-bg"></div><div class="sheet-card"></div>';
    document.getElementById('app').appendChild(sheetEl);
    sheetEl.querySelector('.sheet-bg').addEventListener('click', closeSheet);
  }
  const card = sheetEl.querySelector('.sheet-card'), y = card.scrollTop;
  card.className = 'sheet-card ' + cls; card.innerHTML = '<div class="grab"></div>' + html; card.scrollTop = keep ? y : 0;
  card.onclick = null; card.onpointerdown = null;
  if (sheetEl.hidden) { sheetEl.hidden = false; requestAnimationFrame(() => sheetEl.classList.add('open')); }
  return card;
}
function closeSheet() { if (!sheetEl) return; sheetEl.classList.remove('open'); setTimeout(() => { sheetEl.hidden = true; }, 380); }

// ---------- catalogue ----------
let catMode = 'corps', catView = 'face', catMus = '';
function catalogue(onPick, restoreY = 0) {
  let g = '', m = '', q = '';
  const card = sheet(`<div class="kicker">${onPick ? 'Ajouter un exercice' : 'Catalogue'}</div><h1>${EXOS.length} exercices</h1>
    <div class="seg s-mode"><button data-mode="corps" class="${catMode === 'corps' ? 'on' : ''}">Par muscle</button><button data-mode="liste" class="${catMode === 'liste' ? 'on' : ''}">Liste</button></div>
    <div id="sCorps" ${catMode === 'corps' ? '' : 'hidden'}><div class="s-anat big-anat" id="sBody"></div>
      <div class="s-vw"><button data-vw="face" class="${catView === 'face' ? 'on' : ''}">Face</button><button data-vw="dos" class="${catView === 'dos' ? 'on' : ''}">Dos</button></div>
      <p class="muted" id="sMusT">Touche un muscle : les exercices qui le ciblent s’affichent en dessous.</p><div id="sMusL"></div></div>
    <div id="sListe" ${catMode === 'liste' ? '' : 'hidden'}>
    <input class="s-search" type="search" placeholder="Chercher un exercice" aria-label="Chercher">
    <div class="s-filt" data-f="g"><button data-v="" class="on">Tous</button>${GROUPES.map(([k, l]) => `<button data-v="${k}">${l}</button>`).join('')}</div>
    <div class="s-filt sm" data-f="m"><button data-v="" class="on">Tout matériel</button>${Object.entries(MATOS).map(([k, l]) => `<button data-v="${k}">${l}</button>`).join('')}</div>
    <div class="s-list" id="sList"></div></div>`, 'tall');
  const list = card.querySelector('#sList');
  const row = (e) => `<button class="s-exo" data-exo="${e.id}"><span><b>${esc(e.n)}</b><small>${GN[e.g]} · ${MATOS[e.m]}</small></span>${onPick ? `<i class="s-add">${plus}</i>` : arrow}</button>`;
  const drawBody = () => {
    const box = card.querySelector('#sBody'); box.innerHTML = body(catView); const svg = box.querySelector('svg');
    const same = (k) => (k === 'triceps_f' ? ['triceps', 'triceps_f'] : k === 'triceps' ? ['triceps', 'triceps_f'] : k === 'mollet_f' ? ['mollets', 'mollet_f'] : k === 'mollets' ? ['mollets', 'mollet_f'] : [k]);
    if (catMus) light(svg, same(catMus), []);
    const L = catMus ? EXOS.filter((e) => e.p.some((k) => same(catMus).includes(k))) : [];
    const L2 = catMus ? EXOS.filter((e) => !L.includes(e) && e.s.some((k) => same(catMus).includes(k))).slice(0, 8) : [];
    card.querySelector('#sMusT').innerHTML = catMus ? `<b class="s-mt">${NOMS[catMus]}</b> · ${L.length} exercice${L.length > 1 ? 's' : ''} ciblé${L.length > 1 ? 's' : ''}` : 'Touche un muscle : les exercices qui le ciblent s’affichent en dessous.';
    card.querySelector('#sMusL').innerHTML = L.map(row).join('') + (L2.length ? `<p class="muted" style="margin-top:14px">Le travaillent aussi</p>${L2.map(row).join('')}` : '');
    svg.addEventListener('click', (ev) => { const z = ev.target.closest('.m'); if (!z) return; ev.stopPropagation(); catMus = z.dataset.m; drawBody();
      setTimeout(() => card.querySelector('#sMusT').scrollIntoView({ behavior: 'smooth', block: 'start' }), 120); });
  };
  drawBody();
  if (restoreY) requestAnimationFrame(() => { card.scrollTop = restoreY; });
  const draw = () => {
    const r = EXOS.filter((e) => (!g || e.g === g) && (!m || e.m === m) && (!q || norm(e.n).includes(norm(q))));
    list.innerHTML = r.length ? r.map(row).join('')
      : '<p class="muted">Aucun exercice ne correspond.</p>';
  };
  card.querySelector('.s-search').addEventListener('input', (e) => { q = e.target.value; draw(); });
  card.onclick = (e) => {
    const md = e.target.closest('[data-mode]');
    if (md) { catMode = md.dataset.mode; card.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b === md)); card.querySelector('#sCorps').hidden = catMode !== 'corps'; card.querySelector('#sListe').hidden = catMode !== 'liste'; return; }
    const vw = e.target.closest('[data-vw]');
    if (vw) { catView = vw.dataset.vw; catMus = ''; card.querySelectorAll('[data-vw]').forEach((b) => b.classList.toggle('on', b === vw)); drawBody(); return; }
    const f = e.target.closest('.s-filt button');
    if (f) { const box = f.parentElement; box.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === f)); if (box.dataset.f === 'g') g = f.dataset.v; else m = f.dataset.v; draw(); return; }
    const x = e.target.closest('[data-exo]'); if (!x) return;
    if (onPick && e.target.closest('.s-add')) { onPick(x.dataset.exo); return; }
    const y = card.scrollTop; fiche(x.dataset.exo, () => catalogue(onPick, y), onPick);
  };
  draw();
}

// ---------- fiche exercice : corps qui s'allume ----------
function fiche(id, back, onPick) {
  const e = EXO[id], L = logs(), best = bestOf(L, id), last = lastOf(L, id);
  const backView = ['dos', 'ischios', 'fessiers', 'mollets'].includes(e.g) || e.p.some((k) => ['triceps', 'dorsal', 'fessiers', 'ischios', 'mollets', 'delt_post', 'lombaires', 'trap_bas'].includes(k));
  const view = backView ? 'dos' : 'face', dm = demo(e);
  const hist = L.map((s) => ({ t: s.t, x: s.exos.find((x) => x.id === id) })).filter((s) => s.x && s.x.sets.some((z) => z.ok && !z.wu))
    .map((s) => ({ t: s.t, kg: Math.max(...s.x.sets.filter((z) => z.ok && !z.wu).map((z) => z.kg)) })).slice(-10);
  const card = sheet(`<button class="s-back" data-back>${arrow} Retour</button><div class="kicker">${GN[e.g]} · ${MATOS[e.m]}</div><h1>${esc(e.n)}</h1>
    <div class="s-anat">${body(view)}</div>
    <div class="s-mus">${[...new Set(e.p.map((k) => NOMS[k]))].map((t) => `<span class="mchip p">${t}</span>`).join('')}${[...new Set(e.s.map((k) => NOMS[k]))].map((t) => `<span class="mchip s">${t}</span>`).join('')}</div>
    <h2 class="s-h2">Le mouvement</h2>${dm.html}
    ${prise(e) ? `<div class="card s-grip"><small>Les mains</small><p>${prise(e)}</p></div>` : ''}
    <div class="card s-tips"><small>Les clés</small>${e.c.map((c) => `<p>${esc(c)}</p>`).join('')}${e.m === 'H' ? '<p>La charge affichée est celle d’un seul haltère.</p>' : ''}</div>
    <div class="card s-err"><small>À éviter</small>${(ERREURS[dm.k] || []).map((c) => `<p>${c}</p>`).join('')}</div>
    <div class="s-duo"><div class="card"><small>Record</small><b>${best ? `${fmtKg(best.kg)} kg × ${best.reps}` : '–'}</b></div><div class="card"><small>Dernière fois</small><b>${last ? `${fmtKg(Math.max(...last.sets.map((s) => s.kg)))} kg` : '–'}</b></div></div>
    ${hist.length > 1 ? `<div class="card"><small class="muted">Charge max par séance</small>${spark(hist.map((h) => h.kg))}</div>` : ''}
    ${onPick ? `<button class="big on" data-pick>${plus} Ajouter à la séance</button>` : ''}`, 'tall');
  const svg = card.querySelector('.anat');
  light(svg, e.p, e.s); setTimeout(() => zoom(svg, e.p), 350);
  card.onclick = (ev) => { if (ev.target.closest('[data-back]')) back(); if (ev.target.closest('[data-pick]')) onPick(id); };
}
function spark(v) {
  const W = 300, H = 70, mn = Math.min(...v), mx = Math.max(...v), r = mx - mn || 1;
  const pts = v.map((y, i) => [10 + i * (W - 20) / (v.length - 1), H - 10 - (y - mn) / r * (H - 20)]);
  return `<svg class="s-spark" viewBox="0 0 ${W} ${H}"><path d="${pts.map((p, i) => (i ? 'L' : 'M') + p.map((n) => n.toFixed(1)).join(',')).join('')}"/>${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</svg>`;
}

// ---------- programmes prêts ----------
function programmes() {
  const card = sheet(`<div class="kicker">Programmes prêts</div><h1>Choisis ton rythme</h1>
    <p class="muted">Chaque séance inclut l'échauffement, les séries et le retour au calme. Tu pourras tout modifier ensuite.</p>
    ${PROGRAMMES.map((p) => `<div class="card s-prog"><h2>${p.n}</h2><p class="muted">${p.d}</p>
      <div class="s-progs">${p.s.map((s) => `<span>${esc(s.t)}<small>${s.x.length} exos · ${dureeOf({ x: s.x.map(([id, n, r, rest]) => ({ id, n, r, rest })) })} min</small></span>`).join('')}</div>
      <button class="big on" data-prog="${p.id}">${plus} Ajouter à mes séances</button></div>`).join('')}`, 'tall');
  card.onclick = (e) => {
    const b = e.target.closest('[data-prog]'); if (!b) return;
    const p = PROGRAMMES.find((x) => x.id === b.dataset.prog), have = modeles();
    const add = p.s.filter((s) => !have.some((h) => h.t === s.t)).map((s) => ({ id: uid(), t: s.t, prog: p.id, x: s.x.map(([id, n, r, rest]) => ({ id, n, r, rest })) }));
    setModeles([...have, ...add]); closeSheet();
  };
}

// ---------- créer / modifier une séance ----------
const REPS = [5, 6, 8, 10, 12, 15, 20], SERIES = [2, 3, 4, 5], REPOS = [45, 60, 90, 120, 150, 180];
function editeur(m0) {
  const m = m0 ? JSON.parse(JSON.stringify(m0)) : { id: uid(), t: '', x: [] };
  const NOMSUG = ['Pecs triceps', 'Dos biceps', 'Jambes', 'Épaules', 'Bras', 'Haut du corps', 'Bas du corps', 'Full body'];
  let first = true, toEnd = false;
  const draw = () => {
    const card = sheet(`<div class="kicker">${m0 ? 'Modifier' : 'Nouvelle séance'}</div>
      <input class="s-title" maxlength="40" placeholder="Nom de la séance" value="${esc(m.t)}" aria-label="Nom de la séance">
      <div class="s-filt sm">${NOMSUG.map((n) => `<button data-nom="${n}">${n}</button>`).join('')}</div>
      ${m.x.length > 1 ? '<p class="s-hint muted">Maintiens la poignée pour glisser un exercice, ou utilise les flèches pour changer l\'ordre.</p>' : ''}
      <div class="s-ed">${m.x.map((x, i) => { const e = EXO[x.id]; return `<div class="card s-row${x.ss ? ' ss' : ''}"><div class="s-head">${m.x.length > 1 ? `<span class="s-grip" data-grip aria-label="Glisser pour déplacer">${grip}</span>` : ''}<b>${esc(e.n)}</b>
        ${m.x.length > 1 ? `<span class="s-mv"><button data-mv="${i}" data-to="${i - 1}" ${i ? '' : 'disabled'} aria-label="Monter">${up}</button><button data-mv="${i}" data-to="${i + 1}" ${i < m.x.length - 1 ? '' : 'disabled'} aria-label="Descendre">${down}</button></span>` : ''}<button class="s-x" data-del="${i}" aria-label="Retirer">×</button></div>
        <div class="s-steps">${stepper('Séries', x.n, i, 'n')}${stepper('Reps', x.r, i, 'r')}${stepper('Repos', x.rest + ' s', i, 'rest')}</div>
        ${i < m.x.length - 1 ? `<button class="s-ss ${x.ss ? 'on' : ''}" data-ss="${i}">${x.ss ? 'Superset avec le suivant' : 'Enchaîner avec le suivant (superset)'}</button>` : ''}</div>`; }).join('')}</div>
      <button class="big" data-addx>${plus} Ajouter un exercice</button>
      <button class="big on" data-save ${m.x.length ? '' : 'disabled'}>${check} Enregistrer la séance</button>
      ${m0 ? '<button class="s-del" data-delm>Supprimer cette séance</button>' : ''}`, 'tall', !first && !toEnd);
    if (toEnd) { const r = card.querySelectorAll('.s-row'); r[r.length - 1]?.scrollIntoView({ block: 'center' }); }
    first = false; toEnd = false;
    card.querySelector('.s-title').addEventListener('input', (e) => { m.t = e.target.value; });
    card.onclick = (e) => {
      const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
      if (d.nom) { m.t = d.nom; card.querySelector('.s-title').value = m.t; }
      if (d.del) { m.x.splice(+d.del, 1); draw(); }
      if (d.mv) { const tops = snap(); if (bouge(+d.mv, +d.to)) { draw(); flip(tops); } }
      if (d.ss) { m.x[+d.ss].ss = !m.x[+d.ss].ss; draw(); }
      if (d.st) { const x = m.x[+d.i], k = d.st, L = k === 'n' ? SERIES : k === 'r' ? REPS : REPOS; const j = L.indexOf(x[k]); x[k] = L[Math.max(0, Math.min(L.length - 1, (j < 0 ? 0 : j) + (+d.dir)))]; draw(); }
      if (d.addx !== undefined) catalogue((id) => { m.x.push({ id, n: 3, r: 10, rest: 90 }); toEnd = true; draw(); });
      if (d.save !== undefined) { if (!m.t.trim()) m.t = groupsOf(m).map((g) => GN[g]).join(' ') || 'Ma séance'; const all = modeles().filter((x) => x.id !== m.id); setModeles([...all, m]); closeSheet(); }
      if (d.delm !== undefined) { setModeles(modeles().filter((x) => x.id !== m.id)); closeSheet(); }
    };
    card.onpointerdown = (e) => { const g = e.target.closest('[data-grip]'); if (g) glisser(card, g, e); };
  };
  // ----- changer l'ordre des exercices -----
  // déplace l'exercice de la place « de » à la place « a » ; un superset coupé par le déplacement est défait
  const bouge = (de, a) => {
    if (a < 0 || a >= m.x.length || a === de) return false;
    const [it] = m.x.splice(de, 1); it.ss = false; if (m.x[de - 1]) m.x[de - 1].ss = false;
    m.x.splice(a, 0, it); if (m.x[a - 1]) m.x[a - 1].ss = false;
    m.x[m.x.length - 1].ss = false;
    navigator.vibrate?.(8);
    return true;
  };
  // positions à l'écran avant le changement, pour faire glisser les cartes vers leur nouvelle place
  const snap = () => { const c = sheetEl.querySelector('.sheet-card'); return new Map([...c.querySelectorAll('.s-row')].map((r, i) => [m.x[i], box(r).top])); };
  const flip = (tops) => {
    const rows = [...sheetEl.querySelectorAll('.s-row')];
    rows.forEach((r, j) => {
      const o = tops.get(m.x[j]); if (o === undefined) return;
      const dy = o - box(r).top; if (Math.abs(dy) < 1) return;
      r.style.transition = 'none'; r.style.transform = `translateY(${dy}px)`;
      requestAnimationFrame(() => requestAnimationFrame(() => { r.style.transition = ''; r.style.transform = ''; }));
    });
  };
  function glisser(card, g, e0) {
    e0.preventDefault();
    const rows = [...card.querySelectorAll('.s-row')], row = g.closest('.s-row'), i = rows.indexOf(row);
    const b0 = rows.map((r) => box(r)), mid = b0.map((b) => (b.top + b.bottom) / 2), H = b0[i].height + 8;
    const y0 = pt(e0).y, st0 = card.scrollTop;
    let j = i, last = e0, raf = 0;
    try { g.setPointerCapture(e0.pointerId); } catch {}
    card.classList.add('reorder'); row.classList.add('drag'); navigator.vibrate?.(10);
    const maj = () => {
      const dy = pt(last).y - y0 + (card.scrollTop - st0), c = mid[i] + dy;
      row.style.transform = `translateY(${dy}px) scale(1.02)`;
      let k = 0; mid.forEach((m2, n) => { if (n !== i && m2 < c) k++; });
      if (k !== j) { j = k; navigator.vibrate?.(6); }
      rows.forEach((r, n) => { if (n === i) return; r.style.transform = n > i && n <= j ? `translateY(${-H}px)` : n < i && n >= j ? `translateY(${H}px)` : ''; });
    };
    // près du haut ou du bas de la feuille : elle défile toute seule
    const auto = () => {
      const r = box(card), y = pt(last).y, v = y < r.top + 70 ? -9 : y > r.bottom - 70 ? 9 : 0;
      if (v) { card.scrollTop += v; maj(); }
      raf = requestAnimationFrame(auto);
    };
    raf = requestAnimationFrame(auto);
    const mv = (e) => { last = e; maj(); };
    const fin = () => {
      cancelAnimationFrame(raf);
      g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', fin); g.removeEventListener('pointercancel', fin);
      const tops = new Map(rows.map((r, n) => [m.x[n], box(r).top]));
      card.classList.remove('reorder'); row.classList.remove('drag');
      rows.forEach((r) => { r.style.transform = ''; });
      if (bouge(i, j)) { draw(); flip(tops); } else flip(new Map([[m.x[i], tops.get(m.x[i])]]));
    };
    g.addEventListener('pointermove', mv); g.addEventListener('pointerup', fin); g.addEventListener('pointercancel', fin);
  }
  draw();
}
const grip = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
const up = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>';
const down = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
const stepper = (lab, v, i, k) => `<div class="s-step"><small>${lab}</small><div><button data-st="${k}" data-i="${i}" data-dir="-1">−</button><b>${v}</b><button data-st="${k}" data-i="${i}" data-dir="1">+</button></div></div>`;

// ---------- aperçu d'une séance type ----------
function apercu(m, pret = false) {
  const card = sheet(`<div class="kicker">Séance type</div><h1>${esc(m.t)}</h1>
    <p class="muted">${m.x.length} exercices · environ ${dureeOf(m)} min, échauffement et étirements compris</p>
    <div class="s-ed">${m.x.map((x) => `<button class="card s-li" data-exo="${x.id}"><span><b>${esc(EXO[x.id].n)}</b><small>${x.n} × ${x.r} · repos ${x.rest} s${x.ss ? ' · superset' : ''}</small></span>${arrow}</button>`).join('')}</div>
    <button class="big on" data-go>${play} C'est parti</button>${pret ? '' : '<button class="big" data-edit>Modifier</button>'}`, 'tall');
  card.onclick = (e) => {
    if (e.target.closest('[data-go]')) { closeSheet(); startLive(m); }
    if (e.target.closest('[data-edit]')) editeur(m);
    const x = e.target.closest('[data-exo]'); if (x) fiche(x.dataset.exo, () => apercu(m, pret));
  };
}
function choisir() {
  const ms = modeles();
  if (!ms.length) return programmes();
  const card = sheet(`<div class="kicker">Quelle séance ?</div><h1>On fait quoi aujourd'hui ?</h1>
    ${ms.map((m) => `<button class="card s-li" data-m="${m.id}"><span><b>${esc(m.t)}</b><small>${m.x.length} exos · ${dureeOf(m)} min</small></span>${play}</button>`).join('')}`);
  card.onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) { closeSheet(); startLive(ms.find((m) => m.id === b.dataset.m)); } };
}
function historique(L) {
  sheet(`<div class="kicker">Historique</div><h1>Tes séances</h1>${L.slice().reverse().map((s) => `<div class="card s-hist"><div class="ag-row"><b>${esc(s.titre)}</b>${s.note ? `<span class="pill-note lv-${s.note >= 7 ? 'bonne' : s.note >= 4 ? 'moyenne' : 'basse'}">${s.note}/10</span>` : ''}</div>
    <small class="muted">${dateCourte(s.t)} · ${s.duree} min · ${Math.round(s.tonnage).toLocaleString('fr-FR')} kg soulevés</small>
    ${s.exos.map((x) => `<p>${esc(EXO[x.id]?.n || x.id)} <span class="muted">${x.sets.filter((z) => z.ok && !z.wu).map((z) => `${fmtKg(z.kg)}×${z.reps}`).join('  ')}</span></p>`).join('')}
    ${s.com ? `<p class="quote-last">« ${esc(s.com)} »</p>` : ''}</div>`).join('')}`, 'tall');
}

// ---------- la carte du haut : séance prévue ou séance conseillée du jour ----------
// Une séance se juge à l'heure où elle aura lieu : celle de l'agenda, sinon 19 h
const heure = (d, h = '19:00') => { const [a, b] = h.split(':').map(Number); return new Date(d).setHours(a, b, 0, 0); };
const pastilles = (c, now) => { const R = etat(c.m, logs(), now);
  return `<div class="s-rq">${R.gs.slice(0, 5).map((r) => `<i class="${r.pct >= 0.9 ? 'ok' : ''}" style="--p:${Math.round(r.pct * 100)}%">${GN[r.g]}</i>`).join('')}</div>`; };
function hero(ms, L, ev, match, done) {
  const now = Date.now();
  if (done) {
    const c = conseil(ms, L, heure(addDays(today(), 1)), heure(addDays(today(), 1)));
    return { html: `<div class="kicker">Aujourd'hui</div><h2>Repos bien mérité</h2>
      ${c ? `<p class="s-why">${c.pret ? `Demain, tes muscles seront prêts pour : <b>${esc(c.m.t)}</b>.` : `Demain, repos aussi. Prochaine séance prête : <b>${esc(c.m.t)}</b>, ${moment(c.des, now)}.`}</p>` : ''}
      <button class="big" data-libre>${play} Lancer une autre séance</button>` };
  }
  const soir = Math.max(now, heure(today(), ev?.h)), c = conseil(ms, L, now, soir);
  if (ev) {
    const e = match && etat(match, L, soir), mieux = c && c.pret && c.m !== match ? c : null;
    const why = !e ? '' : e.pret ? 'Tes muscles sont prêts pour cette séance.'
      : `Tes muscles n'auront pas fini de récupérer pour cette séance.${mieux ? ` ${esc(mieux.m.t)} serait plus adapté.` : ' Un jour de repos te ferait du bien.'}`;
    return { alt: e && !e.pret && mieux ? mieux.m : null, html: `<div class="kicker">Aujourd'hui · ${esc(ev.h)}</div><h2>${esc(ev.t || 'Séance')}</h2>
      ${why ? `<p class="s-why">${why}</p>` : ''}${e ? pastilles({ m: match }, soir) : ''}
      ${e && !e.pret && mieux ? `<button class="big on" data-alt>${play} Lancer ${esc(mieux.m.t)}</button><button class="s-alt" data-go>Garder ${esc(match.t)}</button>`
        : match ? `<button class="big on" data-go>${play} Lancer ${esc(match.t)}</button>` : `<button class="big on" data-libre>${play} Lancer une séance</button>`}` };
  }
  if (!c) return { html: `<div class="kicker">Aujourd'hui</div><h2>Rien de prévu, mais rien ne t’arrête</h2><button class="big on" data-libre>${play} Lancer une séance</button>` };
  if (!c.pret) return { repos: true, html: `<div class="kicker">Conseil du jour</div><h2>Repos aujourd'hui</h2><p class="s-why">${esc(raison(c, L, now))}</p>${pastilles(c, now)}
    <button class="big" data-libre>${play} Lancer une séance quand même</button>` };
  return { go: c.m, html: `<div class="kicker">Séance conseillée du jour</div><h2>${esc(c.m.t)}</h2><p class="s-why">${esc(raison(c, L, now))}</p>${pastilles(c, now)}
    <button class="big on" data-voir>${play} Voir et lancer</button><button class="s-alt" data-libre>Choisir une autre séance</button>` };
}

export default {
  id: 'seance', label: 'Séance', icon: icons.seance, world: ['#6B1C22', '#4a1217', '#FFB3A1'],
  quoteZone: [52, 68],
  quotes: SEANCE,
  render(el) {
    let drawn = 0;
    const draw = () => {
      const ms = modeles(), L = logs(), ev = eventsOn(today()).find((e) => e.type === 'seance');
      const match = ev && ms.find((m) => norm(m.t) === norm(ev.t)) || null;
      const doneToday = isDone(today()) || L.some((s) => new Date(s.t).toDateString() === new Date().toDateString());
      const top = hero(ms, L, ev, match, doneToday); drawn = Date.now();
      const recs = Object.values(L.reduce((a, s) => { s.exos.forEach((x) => { const b = bestOf(L, x.id); if (b) a[x.id] = { id: x.id, ...b }; }); return a; }, {})).sort((a, b) => b.date - a.date).slice(0, 4);
      el.innerHTML = `<div class="kicker">Séance</div><h1>${doneToday ? 'Séance faite. Respect.' : top.repos ? 'Prêt à récupérer ?' : 'Prêt à t’entraîner ?'}</h1>
        <div class="card s-hero" id="sTop">${top.html}</div>
        <div class="ag-row" style="margin:6px 0 10px"><h2>Mes séances</h2><button class="chip add" id="sNew">${plus} Créer</button></div>
        ${ms.length ? `<div class="s-cards">${ms.map((m) => `<button class="card s-mcard" data-m="${m.id}"><b>${esc(m.t)}</b><small>${m.x.length} exos · ${dureeOf(m)} min</small>
          <div class="s-gs">${groupsOf(m).slice(0, 4).map((g) => `<i>${GN[g]}</i>`).join('')}</div></button>`).join('')}</div>`
          : `<button class="card s-empty" id="sProg2"><b>Pas encore de séance type</b><p class="muted">Pars d'un programme prêt (Full body, Haut / Bas, Push Pull Legs) ou crée la tienne.</p></button>`}
        <div class="s-duo"><button class="card s-tool" id="sCat">${icons.muscle}<b>Catalogue</b><small>${EXOS.length} exercices</small></button>
          <button class="card s-tool" id="sProg">${icons.annee}<b>Programmes</b><small>Prêts à lancer</small></button></div>
        ${recs.length ? `<div class="card"><h2>Derniers records</h2>${recs.map((r) => `<div class="s-rec"><span>${esc(EXO[r.id]?.n || r.id)}</span><b>${fmtKg(r.kg)} kg × ${r.reps}</b></div>`).join('')}</div>` : ''}
        ${L.length ? `<button class="card s-li" id="sHist"><span><b>Historique</b><small>${L.length} séance${L.length > 1 ? 's' : ''} · dernière ${dateCourte(L[L.length - 1].t)}</small></span>${arrow}</button>` : ''}
        <button type="button" class="card ph-cta" id="sPhotos"></button>`;
      const c = el.querySelector('#sPhotos'), refresh = () => photoCard(c);
      c.addEventListener('click', () => openPhotos(refresh)); refresh();
      el.querySelector('#sTop').onclick = (e) => {
        if (e.target.closest('[data-voir]')) apercu(top.go, !ms.includes(top.go));
        if (e.target.closest('[data-go]')) startLive(match);
        if (e.target.closest('[data-alt]')) startLive(top.alt);
        if (e.target.closest('[data-libre]')) choisir();
      };
      el.querySelector('#sNew').onclick = () => editeur();
      el.querySelector('#sCat').onclick = () => catalogue();
      el.querySelector('#sProg').onclick = programmes;
      const p2 = el.querySelector('#sProg2'); if (p2) p2.onclick = programmes;
      const h = el.querySelector('#sHist'); if (h) h.onclick = () => historique(L);
      el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => apercu(ms.find((m) => m.id === b.dataset.m)); });
    };
    draw(); addEventListener('muscu:data', draw);
    // le conseil dépend de l'heure : on le recalcule quand l'app revient au premier plan
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - drawn > 10 * 6e4) draw(); });
    resumeLive();
  },
};
