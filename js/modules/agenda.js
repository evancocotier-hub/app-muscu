import { AGENDA } from '../citations.js';
import { icons } from '../icons.js';
import { store } from '../store.js';
import { msg, RECUP, BOIRE } from '../messages.js';
import { carteBilan, ouvrirBilan } from '../bilan.js';
import { check, wheel, initWheels, chips, initChips, coach, pt, box } from '../ui.js';
import { key, parse, today, addDays, monday, isDone, toggle, setNote, level, day, weekOf, countWeek, GOAL, streak,
  countYear, firstDone, eventsOn, saveEvent, deleteEvent, setInfo, recupConflict, MOIS, JOURS, cap, esc } from '../days.js';

const J = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MC = ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
const VUES = [['annee', 'Année'], ['mois', 'Mois'], ['semaine', 'Semaine'], ['jour', 'Jour']];
// Ressentis proposés selon la note donnée
export const RESSENTIS = {
  bonne: ['Efficace', 'Intense', 'Muscles bien sentis', 'Grosse congestion', 'Plein d’énergie', 'Nouveau record'],
  moyenne: ['Correcte sans plus', 'Fatigué', 'Dernières séries dures', 'Ressenti moyen', 'Technique à revoir', 'Manque de temps'],
  basse: ['Manque de ressenti', 'Épuisé', 'Pas motivé', 'Douleur ou gêne', 'Mal dormi', 'Séance écourtée'],
};
const toast = (msg) => {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.getElementById('app').appendChild(d);
  setTimeout(() => d.classList.add('out'), 1800); setTimeout(() => d.remove(), 2300);
};
const lvOf = (n) => (n >= 7 ? 'bonne' : n >= 4 ? 'moyenne' : 'basse');
const SUGG = {
  seance: ['Pecs · triceps', 'Dos · biceps', 'Jambes', 'Épaules', 'Bras', 'Haut du corps', 'Full body', 'Cardio'],
  repas: ['Petit-déjeuner', 'Déjeuner', 'Collation', 'Shaker de whey', 'Dîner'],
  autre: ['Pesée', 'Étirements', 'Marche', 'Sieste', 'Jour de repos'],
};
const TYPES = { seance: 'Séance', repas: 'Repas', autre: 'Autre' };
const H0 = 6, H1 = 24, PX = 46; // grille horaire : de 6 h à minuit, 46 px par heure
const same = (a, b) => key(a) === key(b);
const chev = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const L = chev('M15 5l-7 7 7 7'), R = chev('M9 5l7 7-7 7');
const plus = chev('M12 5v14M5 12h14');
const mins = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const dur = (e) => e.type === 'seance' ? (+e.dur || 60) : e.type === 'repas' ? 30 : (+e.dur || 45);

function cells(y, m) {
  const first = new Date(y, m, 1), pad = (first.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
  return [...Array(pad).fill(null), ...[...Array(n)].map((_, i) => new Date(y, m, i + 1))];
}
const dayCls = (d, t) => `lv-${level(d) || 'none'} ${same(d, t) ? 'today' : ''}`;
const dots = (d) => { const e = eventsOn(d); return e.length ? `<em>${e.slice(0, 3).map((x) => `<s class="t-${x.type}"></s>`).join('')}</em>` : ''; };

export default {
  id: 'agenda', label: 'Agenda', icon: icons.agenda,
  world: ['#3A2635', '#2a1b27', '#D9A8C9'],
  quoteZone: [62, 74],
  quotes: AGENDA,
  render(el) {
    const t = today();
    let view = 'mois', cur = new Date(t);

    el.innerHTML = `<div class="kicker">Agenda</div><h1 id="agTitle"></h1>
      <div class="seg" id="agSeg">${VUES.map(([v, l]) => `<button type="button" data-view="${v}">${l}</button>`).join('')}<i id="agSegPill"></i></div>
      <div class="ag-nav"><button type="button" class="ic-btn" data-step="-1" aria-label="Précédent">${L}</button>
        <button type="button" class="ag-today" data-today>Aujourd'hui</button><span id="agSum"></span>
        <button type="button" class="ic-btn" data-step="1" aria-label="Suivant">${R}</button></div>
      <div class="ag-zoom" id="agZoom"></div>
      <div class="sheet" id="agSheet" hidden><div class="sheet-bg" data-close></div><div class="sheet-card" id="agSheetCard"></div></div>`;
    const $ = (id) => el.querySelector('#' + id);

    // ---------- vues ----------
    const weekCard = () => {
      const n = countWeek(t), s = streak();
      return `<div class="card"><div class="ag-row"><h2>Cette semaine</h2><span class="ag-goal ${n >= GOAL ? 'ok' : ''}">${n} / ${GOAL}</span></div>
        <div class="ag-week">${weekOf(t).map((d, i) => `<button type="button" class="wd ${dayCls(d, t)} ${d > t ? 'future' : ''}" data-toggle="${key(d)}" aria-label="${JOURS[i]} ${d.getDate()}">
          <span>${J[i]}</span><i>${isDone(d) ? (day(d).note || check) : d.getDate()}</i></button>`).join('')}</div>
        <p class="muted">${n >= GOAL ? `Objectif atteint. ${s > 1 ? s + ' semaines d’affilée !' : 'Bravo !'}` : `Touche un jour pour noter ta séance. Encore ${GOAL - n} pour tenir ton rythme.`}</p></div>`;
    };
    const legend = `<div class="legend"><span><i class="lv-bonne"></i>Bonne (7-10)</span><span><i class="lv-moyenne"></i>Moyenne (4-6)</span><span><i class="lv-basse"></i>Basse (1-3)</span><span><i class="lv-faite"></i>Sans note</span></div>`;

    function vAnnee() {
      const y = cur.getFullYear(), n = countYear(y), f = firstDone(y);
      const end = y === t.getFullYear() ? t : new Date(y, 11, 31);
      const reg = f ? Math.min(100, Math.round(n / (Math.max(1, Math.ceil((end - monday(f) + 1) / 6048e5)) * GOAL) * 100)) : 0;
      $('agSum').textContent = `${n} séance${n > 1 ? 's' : ''} · ${reg} %`;
      return `<div class="ag-year">${MC.map((nm, mi) => `<button type="button" class="ym ${mi === t.getMonth() && y === t.getFullYear() ? 'now' : ''}" data-month="${mi}">
        <b>${nm}</b><div>${cells(y, mi).map((d) => d ? `<i class="lv-${level(d) || 'none'}"></i>` : '<i class="e"></i>').join('')}</div></button>`).join('')}</div>${legend}`;
    }
    function vMois() {
      const y = cur.getFullYear(), m = cur.getMonth(), c = cells(y, m), n = c.filter((d) => d && isDone(d)).length;
      $('agSum').textContent = `${n} séance${n > 1 ? 's' : ''}`;
      const h = new Date().getHours(), dw = t.getDay();
      const showBil = (dw === 0 && h >= 17) || dw === 1;
      // les trois premiers jours du mois, le bilan du mois qui vient de finir passe en haut
      const nouveau = t.getDate() <= 3 && y === t.getFullYear() && m === t.getMonth(), mp = new Date(y, m - 1, 1);
      return `${nouveau ? carteBilan(mp.getFullYear(), mp.getMonth()) : ''}${showBil ? bilan(weekOf(dw === 1 ? addDays(t, -1) : t)) : ''}${weekCard()}<div class="ag-month">${J.map((j) => `<b>${j}</b>`).join('')}${c.map((d) => d
        ? `<button type="button" class="md ${dayCls(d, t)}" data-day="${key(d)}">${d.getDate()}${dots(d)}</button>` : '<span></span>').join('')}</div>${legend}${carteBilan(y, m)}`;
    }
    function vSemaine() {
      const w = weekOf(cur), hours = [...Array(H1 - H0)].map((_, i) => H0 + i);
      $('agSum').textContent = `${w[0].getDate()} – ${w[6].getDate()} ${MC[w[6].getMonth()].toLowerCase()}${MC[w[6].getMonth()].length === MOIS[w[6].getMonth()].length ? '' : '.'}`;
      const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
      return `${bilan(w)}<div class="wk-head"><span></span>${w.map((d, i) => `<button type="button" class="${dayCls(d, t)}" data-day="${key(d)}"><small>${J[i]}</small><b>${d.getDate()}</b></button>`).join('')}</div>
        <div class="wk-grid" style="height:${(H1 - H0) * PX}px">
          <div class="wk-hours">${hours.map((h) => `<span style="top:${(h - H0) * PX}px">${h}h</span>`).join('')}</div>
          ${w.map((d) => `<div class="wk-col ${same(d, t) ? 'today' : ''}" data-add="${key(d)}">
            ${eventsOn(d).map((e) => { const top = (mins(e.h) - H0 * 60) / 60 * PX; return top < 0 ? '' :
              `<button type="button" class="ev t-${e.type}" data-ev="${e.id}" data-col="${key(d)}" style="top:${top}px;height:${Math.max(22, dur(e) / 60 * PX - 2)}px"><b>${esc(e.h)}</b><span>${esc(e.t || TYPES[e.type])}</span>${e.type !== 'repas' ? '<i class="rz" data-rz></i>' : ''}</button>`; }).join('')}
            ${same(d, t) && nowMin > H0 * 60 ? `<i class="now" style="top:${(nowMin - H0 * 60) / 60 * PX}px"></i>` : ''}</div>`).join('')}
        </div><p class="muted center">Touche une colonne pour ajouter un moment à cette heure.</p>`;
    }
    // Dernière séance du même type (même titre), pour relire son commentaire
    function lastSame(d) {
      const ev = eventsOn(d).find((e) => e.type === 'seance' && e.t); if (!ev) return null;
      for (let i = 1; i <= 180; i++) {
        const p = addDays(d, -i), v = day(p);
        if ((v.com || v.note) && eventsOn(p).some((e) => e.type === 'seance' && e.t === ev.t)) return { d: p, v, t: ev.t };
      }
      return null;
    }
    function vJour() {
      const d = cur, v = day(d), list = eventsOn(d), lv = v.note ? lvOf(v.note) : '';
      const mots = store.get('mots') || [];
      const shown = lv ? [...new Set([...RESSENTIS[lv], ...mots, ...(v.tags || [])])] : (v.tags || []);
      const last = lastSame(d);
      $('agSum').textContent = cap(JOURS[(d.getDay() + 6) % 7]);
      return `${last ? `<div class="card last"><div class="kicker">La dernière fois · ${esc(last.t)} · ${cap(JOURS[(last.d.getDay() + 6) % 7])} ${last.d.getDate()} ${MOIS[last.d.getMonth()]}</div>
          <div class="ag-row" style="margin-top:6px">${last.v.note ? `<span class="pill-note lv-${lvOf(last.v.note)}">${last.v.note}/10</span>` : ''}<span class="muted" style="flex:1;margin:0 0 0 10px">${esc((last.v.tags || []).join(' · '))}</span></div>
          ${last.v.com ? `<p class="quote-last">« ${esc(last.v.com)} »</p>` : ''}</div>` : ''}
        <div class="card"><div class="ag-row"><h2>Séance du jour</h2>
          <button type="button" class="chip ${v.seance ? 'on' : ''}" data-toggle="${key(d)}">${v.seance ? check + ' Faite' : 'Marquer faite'}</button></div>
        <p class="muted">Ta note sur 10</p>
        <div class="notes">${[...Array(10)].map((_, i) => `<button type="button" class="nt ${v.note === i + 1 ? 'on lv-' + lvOf(i + 1) : ''}" data-note="${i + 1}">${i + 1}</button>`).join('')}</div>
        <p class="muted" style="margin-top:14px">Ton ressenti</p>
        ${lv || shown.length ? `<div class="tags lv-${lv || 'none'}" id="agTags">${shown.map((r) => `<button type="button" data-tag="${esc(r)}" class="${(v.tags || []).includes(r) ? 'on' : ''}">${esc(r)}</button>`).join('')}
          <button type="button" class="add-mot" data-mot>${plus} Mon mot</button></div>`
          : `<p class="hint-note">Donne d'abord ta note : les mots qui correspondent à ta séance s'afficheront.</p>`}
        <form class="mot-form" id="agMot" hidden><input type="text" maxlength="30" placeholder="Ton mot" aria-label="Ton mot"><button type="submit">OK</button></form>
        <p class="muted" style="margin-top:14px">Commentaire</p>
        <textarea class="com" id="agCom" rows="3" maxlength="600" placeholder="Ce que tu as senti, ce que tu changerais la prochaine fois…">${esc(v.com)}</textarea></div>
        <div class="ag-row" style="margin:6px 0 10px"><h2>Programme</h2><button type="button" class="chip add" data-new="${key(d)}">${plus} Ajouter</button></div>
        ${list.length ? `<div class="tl">${list.map((e) => `<button type="button" class="tl-item t-${e.type}" data-ev="${e.id}">
            <time>${esc(e.h)}</time><i></i><div><b>${esc(e.t || TYPES[e.type])}</b><small>${TYPES[e.type]}${e.type !== 'repas' ? ' · ' + dur(e) + ' min' : ''}${e.rep ? ' · chaque semaine' : ''}</small></div></button>`).join('')}</div>`
          : `<div class="card empty"><p>Rien de prévu ce jour-là.</p><p class="muted">Ajoute l'heure de ta séance, tes repas ou un autre moment. Ce sera la base de tes rappels.</p></div>`}
        <button type="button" class="big on save" data-save>${check} Enregistrer</button>`;
    }
    // Bilan d'une semaine
    function bilan(w) {
      const done = w.filter(isDone), notes = done.map((d) => day(d).note).filter(Boolean);
      const avg = notes.length ? (notes.reduce((a, b) => a + b, 0) / notes.length) : 0;
      const cnt = {}; done.forEach((d) => (day(d).tags || []).forEach((x) => { cnt[x] = (cnt[x] || 0) + 1; }));
      const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
      const best = done.filter((d) => day(d).note).sort((a, b) => day(b).note - day(a).note)[0];
      const ok = done.length >= GOAL;
      return `<div class="card bilan ${ok ? 'ok' : ''}"><div class="ag-row"><h2>Bilan de la semaine</h2><span class="ag-goal ${ok ? 'ok' : ''}">${done.length} / ${GOAL}</span></div>
        <div class="bil">
          <div><b class="${avg ? 'lv-' + lvOf(Math.round(avg)) : ''}">${avg ? avg.toFixed(1).replace('.', ',') : '–'}</b><small>note moyenne</small></div>
          <div><b>${top ? esc(top[0]) : '–'}</b><small>ressenti principal</small></div>
          <div><b>${best ? cap(JOURS[(best.getDay() + 6) % 7]) : '–'}</b><small>meilleure séance</small></div>
        </div>
        <p class="muted">${ok ? 'Rythme tenu, continue comme ça.' : done.length ? `Il t'a manqué ${GOAL - done.length} séance${GOAL - done.length > 1 ? 's' : ''} pour tenir ton rythme.` : 'Pas encore de séance notée cette semaine.'}</p></div>`;
    }
    function draw(anim) {
      const z = $('agZoom'), y = cur.getFullYear();
      $('agTitle').textContent = view === 'annee' ? String(y) : view === 'mois' ? `${cap(MOIS[cur.getMonth()])} ${y}`
        : view === 'semaine' ? `Semaine du ${monday(cur).getDate()} ${MOIS[monday(cur).getMonth()]}` : `${cur.getDate()} ${MOIS[cur.getMonth()]}`;
      const i = VUES.findIndex(([v]) => v === view);
      [...$('agSeg').querySelectorAll('button')].forEach((b, j) => b.classList.toggle('on', i === j));
      $('agSegPill').style.transform = `translateX(${i * 100}%)`;
      z.innerHTML = { annee: vAnnee, mois: vMois, semaine: vSemaine, jour: vJour }[view]();
      if (anim) { z.classList.remove('in-out', 'in-in', 'in-l', 'in-r'); void z.offsetWidth; z.classList.add(anim); }
    }
    const zoom = (v, d) => { const a = VUES.findIndex(([x]) => x === view), b = VUES.findIndex(([x]) => x === v); view = v; if (d) cur = d; draw(b > a ? 'in-in' : b < a ? 'in-out' : null); };
    function step(s) {
      if (view === 'annee') cur = new Date(cur.getFullYear() + s, cur.getMonth(), 1);
      if (view === 'mois') cur = new Date(cur.getFullYear(), cur.getMonth() + s, 1);
      if (view === 'semaine') cur = addDays(cur, 7 * s);
      if (view === 'jour') cur = addDays(cur, s);
      draw(s > 0 ? 'in-r' : 'in-l');
    }

    // ---------- fiche d'ajout / modification ----------
    function sheet(e) {
      const isNew = !e.id, D = parse(e.d);
      const [hh, mm] = (e.h || '19:30').split(':');
      const H = [...Array(19)].map((_, i) => String(i + 5).padStart(2, '0'));
      const M = [...Array(12)].map((_, i) => String(i * 5).padStart(2, '0'));
      const mm5 = String(Math.round(+mm / 5) * 5 % 60).padStart(2, '0');
      $('agSheetCard').innerHTML = `<div class="grab"></div>
        <div class="kicker">${cap(JOURS[(D.getDay() + 6) % 7])} ${D.getDate()} ${MOIS[D.getMonth()]}</div>
        <h1>${isNew ? 'Ajouter un moment' : 'Modifier'}</h1>
        <form id="agForm" class="form">
          <div class="types">${Object.entries(TYPES).map(([k, l]) => `<label class="t-${k}"><input type="radio" name="type" value="${k}" ${e.type === k ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
          <div class="fld"><span>Heure</span><div class="wheels">${wheel('hh', H, hh)}<b>:</b>${wheel('mm', M, mm5)}<i class="wheel-band"></i></div></div>
          <div class="fld"><span>Quoi ?</span><div id="agSugg"></div>
            <input type="text" name="t" value="${esc(e.t)}" placeholder="Ou écris ce que tu veux" maxlength="60"></div>
          <div class="fld" id="agDur"><span>Durée</span>${chips('dur', [[30, '30 min'], [45, '45 min'], [60, '1 h'], [90, '1 h 30'], [120, '2 h']], dur(e))}</div>
          <label class="switch"><input type="checkbox" name="rep" ${e.rep === 'hebdo' ? 'checked' : ''}><i></i><span>Répéter chaque ${JOURS[(D.getDay() + 6) % 7]}</span></label>
          <button class="big on" type="submit">${isNew ? 'Ajouter' : 'Enregistrer'}</button>
          ${isNew ? '' : `<button class="del" type="button" id="agDel">${e.rep === 'hebdo' ? 'Supprimer toutes les répétitions' : 'Supprimer'}</button>`}
        </form>`;
      const f = $('agForm');
      f.querySelector('#agDur .chips').dataset.req = '1';
      const sugg = () => {
        const ty = f.type.value;
        $('agSugg').innerHTML = `<div class="tags">${SUGG[ty].map((x) => `<button type="button" data-s="${x}" class="${f.t.value === x ? 'on' : ''}">${x}</button>`).join('')}</div>`;
        $('agDur').hidden = ty === 'repas';
      };
      $('agSugg').addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-s]'); if (!b) return;
        f.t.value = f.t.value === b.dataset.s ? '' : b.dataset.s; sugg();
      });
      f.addEventListener('change', (ev) => { if (ev.target.name === 'type') sugg(); });
      sugg(); initWheels(f); initChips(f);
      f.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const ne = { ...e, type: f.type.value, h: `${f.hh.value}:${f.mm.value}`, t: f.t.value.trim(), dur: +f.dur.value || 60, rep: f.rep.checked ? 'hebdo' : undefined };
        saveEvent(ne); close(); checkRecup(ne);
      });
      if (!isNew) $('agDel').onclick = () => { deleteEvent(e.id); close(); };
      $('agSheet').hidden = false;
      requestAnimationFrame(() => $('agSheet').classList.add('open'));
    }
    const close = () => { const s = $('agSheet'); s.classList.remove('open'); setTimeout(() => { s.hidden = true; }, 300); };
    const findEv = (id) => { for (let i = -400; i < 400; i++) { const e = eventsOn(addDays(cur, i)).find((x) => x.id === id); if (e) return e; } };

    function checkRecup(e) {
      const c = recupConflict(e); if (!c) return;
      const ART = { pecs: 'les pecs', dos: 'le dos', jambes: 'les jambes', 'épaules': 'les épaules', biceps: 'les biceps', triceps: 'les triceps' };
      const m = c.common.length > 2 ? 'ces muscles' : c.common.map((x) => ART[x] || x).join(' et ');
      setTimeout(() => coach('Pense à la récupération', [msg(RECUP, { m, quand: c.off < 0 ? 'la veille' : 'le lendemain' }), msg(BOIRE)], 'Compris, coach'), 350);
    }
    // ---------- glisser-déposer des créneaux (vue Semaine) ----------
    let drag = null, justDragged = false;
    const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    function startDrag(b, e0, mode) {
      const ev = findEv(b.dataset.ev); if (!ev) return;
      const grid = el.querySelector('.wk-grid'), cols = [...grid.querySelectorAll('.wk-col')];
      drag = { b, ev, mode, cols, y0: pt(e0).y, x0: pt(e0).x, top0: parseFloat(b.style.top), h0: parseFloat(b.style.height),
        col0: cols.findIndex((c) => c.dataset.add === b.dataset.col), col: 0, start: mins(ev.h), dur: dur(ev) };
      drag.col = drag.col0;
      b.classList.add('dragging'); el.closest('.page').classList.add('lock'); document.body.classList.add('lock');
      try { b.setPointerCapture(e0.pointerId); } catch {}
    }
    function moveDrag(e) {
      const d = drag, p = pt(e), dy = p.y - d.y0, snap = (m) => Math.round(m / 15) * 15;
      if (d.mode === 'move') {
        let m = snap(d.start + dy / PX * 60); m = Math.max(H0 * 60, Math.min(H1 * 60 - 15, m));
        const c = d.cols.findIndex((c) => { const r = box(c); return p.x >= r.left - 2 && p.x <= r.right + 2; });
        if (c >= 0) d.col = c;
        const dx = box(d.cols[d.col]).left - box(d.cols[d.col0]).left;
        d.m = m;
        d.b.style.transform = `translate(${dx}px, ${(m - d.start) / 60 * PX}px)`;
        d.b.querySelector('b').textContent = hm(m);
      } else {
        const nd = Math.max(15, snap(d.dur + dy / PX * 60));
        d.nd = nd; d.b.style.height = `${nd / 60 * PX - 2}px`;
        d.b.querySelector('b').textContent = `${hm(d.start)} · ${nd} min`;
      }
    }
    function endDrag() {
      const d = drag; drag = null;
      el.closest('.page').classList.remove('lock'); document.body.classList.remove('lock');
      d.b.classList.remove('dragging');
      justDragged = true; setTimeout(() => { justDragged = false; }, 80);
      if (d.mode === 'move' && d.m !== undefined) {
        const shift = d.col - d.col0;
        const ne = { ...d.ev, h: hm(d.m), d: key(addDays(parse(d.ev.d), shift)) };
        saveEvent(ne); if (shift) setTimeout(() => checkRecup(ne), 400);
        toast(shift ? `Déplacé au ${JOURS[(parse(d.cols[d.col].dataset.add).getDay() + 6) % 7]} ${hm(d.m)}` : `Déplacé à ${hm(d.m)}`);
      } else if (d.mode === 'size' && d.nd) { saveEvent({ ...d.ev, dur: d.nd }); }
      else draw();
    }
    // appui long sur mobile (pour ne pas gêner le défilement), glisser direct à la souris
    let press = null;
    el.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.ev'); if (!b) return;
      const mode = e.target.closest('[data-rz]') ? 'size' : 'move';
      if (e.pointerType === 'mouse') { press = { b, e, mode, mouse: true }; return; }
      press = { b, e, mode, t: setTimeout(() => { b.classList.add('lifted'); startDrag(b, press.e, mode); press = null; }, 320) };
    });
    el.addEventListener('pointermove', (e) => {
      if (drag) { e.preventDefault(); return moveDrag(e); }
      if (!press) return;
      const far = Math.hypot(e.clientX - press.e.clientX, e.clientY - press.e.clientY) > 6; // distance : même valeur dans tous les sens
      if (far && press.mouse) { startDrag(press.b, press.e, press.mode); press = null; moveDrag(e); }
      else if (far) { clearTimeout(press.t); press = null; }
    });
    const up = () => { if (press) { clearTimeout(press.t); press = null; } if (drag) endDrag(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    document.addEventListener('touchmove', (e) => { if (drag) e.preventDefault(); }, { passive: false });
    el.addEventListener('contextmenu', (e) => { if (e.target.closest('.ev')) e.preventDefault(); });

    el.addEventListener('click', (ev) => {
      if (justDragged) { ev.stopPropagation(); return; }
      const b = ev.target.closest('button,[data-close],[data-add]'); if (!b || b.closest('form')) return;
      const ds = b.dataset;
      if (ds.close !== undefined) return close();
      if (ds.bilan) {
        const [by, bm] = ds.bilan.split('-').map(Number); ouvrirBilan($('agSheetCard'), by, bm);
        $('agSheet').hidden = false; requestAnimationFrame(() => $('agSheet').classList.add('open')); return;
      }
      if (ds.view) return zoom(ds.view);
      if (ds.step) return step(+ds.step);
      if (ds.today !== undefined) { cur = new Date(t); return draw('in-in'); }
      if (ds.toggle) return toggle(parse(ds.toggle));
      if (ds.note) return setNote(cur, +ds.note);
      if (ds.save !== undefined) {
        const c = $('agCom'); if (c) setInfo(cur, { com: c.value.trim() });
        toast('Séance enregistrée'); el.closest('.page')?.scrollTo({ top: 0, behavior: 'smooth' }); return zoom('semaine');
      }
      if (ds.mot !== undefined) { const f = $('agMot'); f.hidden = false; f.querySelector('input').focus(); return; }
      if (ds.tag) { const tg = day(cur).tags || []; return setInfo(cur, { tags: tg.includes(ds.tag) ? tg.filter((x) => x !== ds.tag) : [...tg, ds.tag] }); }
      if (ds.month) return zoom('mois', new Date(cur.getFullYear(), +ds.month, 1));
      if (ds.day) return zoom('jour', parse(ds.day));
      if (ds.new) return sheet({ d: ds.new, type: 'seance', h: '19:30', dur: 90 });
      if (ds.ev) { const e = findEv(ds.ev); if (e) sheet(e); return; }
      if (ds.add) {
        const r = box(b), m = Math.max(0, Math.round(((pt(ev).y - r.top) / PX * 60) / 30) * 30) + H0 * 60;
        const h = `${String(Math.min(23, Math.floor(m / 60))).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
        return sheet({ d: ds.add, type: 'seance', h, dur: 90 });
      }
    });
    el.addEventListener('submit', (ev) => {
      if (ev.target.id !== 'agMot') return;
      ev.preventDefault();
      const w = ev.target.querySelector('input').value.trim(); if (!w) return;
      const mots = store.get('mots') || []; if (!mots.includes(w)) store.set('mots', [...mots, w]);
      const tg = day(cur).tags || []; setInfo(cur, { tags: tg.includes(w) ? tg : [...tg, w] });
    });
    el.addEventListener('change', (ev) => { if (ev.target.id === 'agCom') setInfo(cur, { com: ev.target.value.trim() }); });
    addEventListener('muscu:data', () => draw());
    draw();
  },
};
