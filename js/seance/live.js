// Mode séance en direct : échauffement, séries en 1 tap, chrono de repos, retour au calme, bilan.
import { store } from '../store.js';
import { check } from '../ui.js';
import { today, setInfo, day, esc } from '../days.js';
import { RESSENTIS } from '../modules/agenda.js';
import { EXO, GROUPES } from './exos.js';
import { CARDIO, MOBILITE, ETIREMENTS, HAUT } from './programmes.js';
import { react, suggest, lastOf, bestOf, e1rm, disques, approche, fmtKg, STEP, SAUT, REPOS_FIN } from './coach.js';
import { body, light, zoom } from '../anatomy.js';
import { demo, prise, ERREURS } from './demos.js';
import { suivreRepos, presqueFini } from './repos.js';
import { etat, activer, prefs } from '../push.js';

const GN = Object.fromEntries(GROUPES);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const logs = () => store.get('seances') || [];
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const buzz = (p) => { try { navigator.vibrate?.(p); } catch {} };
let S = null, el = null, tick = null, wake = null;

const save = () => store.set('live', S);
const day0 = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function resumeLive() { const s = store.get('live'); if (s && Date.now() - s.t0 < 6 * 3600e3) { S = s; open(); } else if (s) store.set('live', null); }

export function startLive(m) {
  const L = logs();
  S = { titre: m.t, mid: m.id, t0: Date.now(), phase: 'echauf', i: 0, mob: [], cardio: null, cardioEnd: 0, calme: [], rest: null, msg: null,
    exos: m.x.map((x) => {
      const e = EXO[x.id], sug = suggest(L, e, x.r), last = lastOf(L, x.id);
      const base = sug ? sug.kg : last ? Math.max(...last.sets.map((s) => s.kg)) : 0;
      const work = [...Array(x.n)].map((_, k) => ({ kg: base, reps: last?.sets[k]?.reps && !sug ? last.sets[k].reps : x.r, ok: false }));
      return { id: x.id, r: x.r, rest: x.rest, ss: !!x.ss, sug: sug?.txt || null, sets: [...approche(base, e.m).map((a) => ({ ...a, wu: true, ok: false })), ...work] };
    }) };
  save(); open();
}

function open() {
  if (!el) {
    el = document.createElement('div'); el.className = 'live';
    document.getElementById('app').appendChild(el);
    el.addEventListener('click', onClick);
    el.addEventListener('input', onType);
    el.addEventListener('focusin', (e) => { const f = e.target; if (f.dataset.in) setTimeout(() => { if (document.activeElement === f) f.setSelectionRange(0, f.value.length); }, 0); });
    el.addEventListener('focusout', (e) => { if (e.target.dataset.in && S) syncSets(); });
    el.addEventListener('keydown', (e) => { if (e.target.dataset.in && e.key === 'Enter') e.target.blur(); });
  }
  requestAnimationFrame(() => el.classList.add('open'));
  try { navigator.wakeLock?.request('screen').then((w) => { wake = w; }).catch(() => {}); } catch {}
  clearInterval(tick); tick = setInterval(onTick, 250);
  draw(); suivreRepos(S.rest, suite());
}
function close() {
  clearInterval(tick); suivreRepos(null); S = null; store.set('live', null);
  try { wake?.release(); } catch {} wake = null;
  el.classList.remove('open'); setTimeout(() => { el.remove(); el = null; }, 350);
}

// ---------- rendu ----------
function top(label) {
  const n = S.exos.length, i = S.phase === 'exo' ? S.i : S.phase === 'echauf' ? -1 : n;
  return `<div class="lv-top"><button class="lv-x" data-a="quit" aria-label="Quitter">×</button><div><small>${esc(S.titre)}</small><b>${label}</b></div><span class="lv-clock" id="lvClock">${mmss((Date.now() - S.t0) / 1000)}</span></div>
    <div class="lv-prog">${['echauf', ...S.exos.map((_, k) => k), 'calme'].map((p, k) => `<i class="${(p === 'echauf' && i >= 0) || (typeof p === 'number' && p < i) || (p === 'calme' && S.phase === 'fin') ? 'done' : (p === 'echauf' && S.phase === 'echauf') || p === i || (p === 'calme' && S.phase === 'calme') ? 'cur' : ''}"></i>`).join('')}</div>`;
}
let lastKey = '';
// Position de la liste des séries dans la page, pour la garder sous le doigt quand le contenu au-dessus change
const setsTop = () => el.querySelector('.lv-sets')?.offsetTop ?? 0;
function draw(anchor = false) {
  if (!S) return;
  const f = { echauf: drawEchauf, exo: drawExo, calme: drawCalme, fin: drawFin }[S.phase];
  const k = S.phase + S.i, y = el.querySelector('.lv-body')?.scrollTop || 0;
  const same = k === lastKey, y0 = setsTop(), img = same && el.querySelector('.lv-demo img');
  el.innerHTML = f() + (S.rest ? drawRest() : '');
  // on garde l'image déjà chargée : une nouvelle aurait une hauteur nulle un instant, et la page remonterait
  const img2 = img && el.querySelector('.lv-demo img'); if (img2 && img2.src === img.src) img2.replaceWith(img);
  const bd = el.querySelector('.lv-body'); if (bd) bd.scrollTop = same ? y + (anchor ? setsTop() - y0 : 0) : 0; lastKey = k;
  if (S.phase === 'exo') { const svg = el.querySelector('.anat'); if (svg) { const e = EXO[S.exos[S.i].id]; light(svg, e.p, e.s); zoom(svg, e.p, 18, same); } }
}
function groupsWorked() { return [...new Set(S.exos.map((x) => EXO[x.id].g))]; }
function drawEchauf() {
  const g = groupsWorked(), zones = [g.some((x) => HAUT.includes(x)) && 'haut', g.some((x) => !HAUT.includes(x)) && 'bas'].filter(Boolean);
  const mob = zones.flatMap((z) => MOBILITE[z]);
  const left = S.cardioEnd ? Math.max(0, (S.cardioEnd - Date.now()) / 1000) : 300;
  const cr = !!(store.get('creatine') || {})[day0()];
  return top('Échauffement') + `<div class="lv-body">
    ${cr ? '' : `<div class="card lv-crea"><div><b>T'as pris ta créatine ?</b><small class="muted">5 g avant la séance, avec un grand verre d'eau.</small></div><button class="chip add" data-a="crea">C'est fait</button></div>`}
    <div class="card"><h2>1. Cardio léger, 5 minutes</h2><p class="muted">Monte doucement en température, tu dois pouvoir parler.</p>
      <div class="s-filt sm">${CARDIO.map((c) => `<button data-cardio="${c}" class="${S.cardio === c ? 'on' : ''}">${c}</button>`).join('')}</div>
      <div class="lv-timer"><b id="lvCardio">${mmss(left)}</b><button class="chip" data-a="cardio">${S.cardioEnd ? (left ? 'En cours…' : 'Terminé') : 'Lancer le chrono'}</button></div></div>
    <div class="card"><h2>2. Mobilité</h2><p class="muted">Touche chaque mouvement quand il est fait.</p>
      ${mob.map((m, k) => `<button class="lv-check ${S.mob.includes(k) ? 'on' : ''}" data-mob="${k}"><i>${check}</i>${esc(m)}</button>`).join('')}</div>
    <div class="card"><h2>3. Séries d'approche</h2><p class="muted">Elles sont déjà prévues avant ta première série lourde, avec des charges légères calculées pour toi.</p></div>
  </div><div class="lv-foot"><button class="big on" data-a="go">C'est parti pour les séries</button></div>`;
}
function demoCard(x, e) {
  const open = S.demo && S.demo.i === S.i ? S.demo.open : !x.sets.some((s) => s.ok), dm = demo(e), pr = prise(e);
  return `<div class="card lv-demo ${open ? 'open' : ''}"><button class="lv-dh" data-a="demo"><span>Comment le faire</span><i>${open ? 'Masquer' : 'Voir'}</i></button>
    ${open ? `${dm.html}${pr ? `<p class="lv-pr">${pr}</p>` : ''}<div class="lv-dl"><small>Les clés</small>${e.c.map((c) => `<p>${esc(c)}</p>`).join('')}</div>
    <div class="lv-dl err"><small>À éviter</small>${(ERREURS[dm.k] || []).map((c) => `<p>${c}</p>`).join('')}</div>` : ''}</div>`;
}
const kgVal = (s, e) => (s.kg ? fmtKg(s.kg) : e.m === 'C' ? '' : '0');
const kgUnit = (s, e) => (s.kg || e.m !== 'C' ? (e.m === 'H' ? 'kg/hal.' : 'kg') : '');
function drawExo() {
  const x = S.exos[S.i], e = EXO[x.id], L = logs(), best = bestOf(L, x.id), pair = x.ss ? S.exos[S.i + 1] : S.i > 0 && S.exos[S.i - 1].ss ? S.exos[S.i - 1] : null;
  const st = STEP[e.m] || 2.5, next = x.sets.findIndex((s) => !s.ok && !s.skip);
  const msg = S.msg && S.msg.i === S.i ? S.msg : null;
  let wn = 0;
  return top(`${S.i + 1} / ${S.exos.length} · ${GN[e.g]}`) + `<div class="lv-body">
    <div class="lv-head"><div><h1>${esc(e.n)}</h1>${pair ? `<span class="lv-ss">Superset avec ${esc(EXO[pair.id].n)}</span>` : ''}
      <small class="muted">${best ? `Record : ${fmtKg(best.kg)} kg × ${best.reps}` : 'Pas encore de record'}</small></div><div class="lv-anat">${body(['dos', 'ischios', 'fessiers', 'mollets'].includes(e.g) || e.p.some((k) => ['triceps', 'dorsal', 'fessiers', 'ischios', 'mollets', 'delt_post', 'lombaires'].includes(k)) ? 'dos' : 'face')}</div></div>
    ${demoCard(x, e)}
    ${msg ? `<div class="lv-coach t-${msg.type}"><b>Coach</b>${esc(msg.txt)}</div>` : x.sug ? `<div class="lv-coach t-info"><b>Coach</b>${esc(x.sug)}</div>` : ''}
    <div class="lv-sets">${x.sets.map((s, k) => { const lab = s.wu ? 'Appr.' : ++wn; return `<div class="lv-set ${s.ok ? 'ok' : ''} ${s.skip ? 'skip' : ''} ${k === next ? 'cur' : ''} ${s.wu ? 'wu' : ''}">
      <span class="n">${lab}</span>
      <div class="v"><button data-kg="${k}" data-d="-${st}">−</button><b><input data-in="kg" data-k="${k}" type="text" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="${e.m === 'C' ? 'PDC' : '0'}" value="${kgVal(s, e)}" aria-label="Poids de la série"><small>${kgUnit(s, e)}</small></b><button data-kg="${k}" data-d="${st}">+</button></div>
      <div class="v"><button data-rp="${k}" data-d="-1">−</button><b><input data-in="reps" data-k="${k}" type="text" inputmode="numeric" autocomplete="off" maxlength="3" value="${s.reps}" aria-label="Nombre de répétitions"><small>reps</small></b><button data-rp="${k}" data-d="1">+</button></div>
      <button class="ck" data-ok="${k}" aria-label="Valider la série">${check}</button>
      <button class="same" data-same="${k}" ${canSame(x, k) ? '' : 'hidden'}>${sameTxt(s)}</button></div>`; }).join('')}</div>
    <div class="lv-tools"><button class="chip" data-a="addset">+ Une série</button>${next >= 0 ? '<button class="chip" data-a="skip">Sauter une série</button>' : ''}${e.m === 'B' ? '<button class="chip" data-a="disc">Disques</button>' : ''}</div>
    <div class="lv-disc" id="lvDisc" hidden></div>
  </div><div class="lv-foot duo"><button class="big" data-a="prev" ${S.i ? '' : 'disabled'}>Précédent</button><button class="big on" data-a="next">${S.i < S.exos.length - 1 ? 'Exo suivant' : 'Retour au calme'}</button></div>`;
}
function drawRest() {
  const left = Math.max(0, (S.rest.end - Date.now()) / 1000), tot = S.rest.tot, C = 2 * Math.PI * 88;
  return `<div class="lv-rest"><div class="lv-ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" class="tr"/><circle cx="100" cy="100" r="88" class="ar" id="lvArc" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - left / tot)}"/></svg>
    <div><small>Repos</small><b id="lvRest">${mmss(left)}</b></div></div>
    ${S.msg && S.msg.fresh ? `<p class="lv-rmsg t-${S.msg.type}">${esc(S.msg.txt)}</p>` : '<p class="lv-rmsg">Respire. Bois une gorgée de Vanvan Water.</p>'}
    <div class="lv-rb"><button class="chip" data-a="r30">+30 s</button><button class="chip on" data-a="rskip">Je suis prêt</button></div>
    ${etat() === 'off' && prefs().repos ? '<button class="lv-rn" data-a="rnotif">Me prévenir si je quitte l’app</button>' : ''}</div>`;
}
function drawCalme() {
  const g = groupsWorked().filter((x) => ETIREMENTS[x]);
  return top('Retour au calme') + `<div class="lv-body"><h1>Étirements</h1><p class="muted">30 secondes chacun, sans forcer. Touche un étirement pour lancer son chrono.</p>
    ${g.map((x) => { const t = S.calme.find((c) => c.g === x); const left = t ? Math.max(0, (t.end - Date.now()) / 1000) : 30;
      return `<button class="card lv-str ${t && !left ? 'on' : ''}" data-str="${x}"><span>${esc(ETIREMENTS[x])}</span><b data-strt="${x}">${t && !left ? check : mmss(left)}</b></button>`; }).join('')}
  </div><div class="lv-foot"><button class="big on" data-a="fin">Terminer la séance</button></div>`;
}
function stats() {
  const L = logs(); let ton = 0, n = 0; const recs = [];
  S.exos.forEach((x) => { const b = bestOf(L, x.id); let top = null;
    const mul = EXO[x.id].m === 'H' && !/un bras|unilatéral|concentré|alterné/i.test(EXO[x.id].n) ? 2 : 1;
    x.sets.filter((s) => s.ok && !s.wu).forEach((s) => { ton += s.kg * s.reps * mul; n++; if (!top || e1rm(s.kg, s.reps) > e1rm(top.kg, top.reps)) top = s; });
    if (top && top.kg > 0 && (!b || e1rm(top.kg, top.reps) > b.v + 0.01)) recs.push({ n: EXO[x.id].n, ...top }); });
  return { ton, n, recs, min: Math.max(1, Math.round((Date.now() - S.t0) / 60000)) };
}
function drawFin() {
  const st = stats(), note = S.note || 0, lv = note >= 7 ? 'bonne' : note >= 4 ? 'moyenne' : note ? 'basse' : '';
  return top('Bilan') + `<div class="lv-body"><h1>Séance terminée</h1>
    <div class="lv-stats"><div><b>${st.min}</b><small>minutes</small></div><div><b>${Math.round(st.ton).toLocaleString('fr-FR')}</b><small>kg soulevés</small></div><div><b>${st.n}</b><small>séries</small></div></div>
    ${st.recs.length ? `<div class="card lv-recs"><h2>${st.recs.length > 1 ? 'Nouveaux records' : 'Nouveau record'}</h2>${st.recs.map((r) => `<div class="s-rec"><span>${esc(r.n)}</span><b>${fmtKg(r.kg)} kg × ${r.reps}</b></div>`).join('')}</div>` : ''}
    <div class="card"><h2>Ta note sur 10</h2><div class="notes">${[...Array(10)].map((_, i) => `<button type="button" class="nt ${note === i + 1 ? 'on lv-' + lv : ''}" data-note="${i + 1}">${i + 1}</button>`).join('')}</div>
      ${lv ? `<p class="muted" style="margin-top:14px">Ton ressenti</p><div class="tags lv-${lv}">${RESSENTIS[lv].map((r) => `<button type="button" data-tag="${esc(r)}" class="${(S.tags || []).includes(r) ? 'on' : ''}">${esc(r)}</button>`).join('')}</div>` : '<p class="hint-note">Donne ta note : les mots qui correspondent à ta séance s’afficheront.</p>'}
      <p class="muted" style="margin-top:14px">Commentaire</p><textarea class="com" id="lvCom" rows="3" maxlength="600" placeholder="Ce que tu as senti, ce que tu changerais la prochaine fois…">${esc(S.com || '')}</textarea></div>
  </div><div class="lv-foot"><button class="big on" data-a="save">${check} Enregistrer ma séance</button></div>`;
}

// ---------- actions ----------
function onClick(ev) {
  const b = ev.target.closest('button'); if (!b || !S) return; const d = b.dataset, x = S.exos[S.i];
  if (d.a === 'quit') { if (S.phase === 'fin' || confirmQuit(b)) close(); return; }
  if (d.cardio) { S.cardio = d.cardio; }
  if (d.a === 'cardio' && !S.cardioEnd) S.cardioEnd = Date.now() + 300e3;
  if (d.mob) { const k = +d.mob; S.mob = S.mob.includes(k) ? S.mob.filter((v) => v !== k) : [...S.mob, k]; }
  if (d.a === 'demo') { const x0 = S.exos[S.i], o = S.demo && S.demo.i === S.i ? S.demo.open : !x0.sets.some((s) => s.ok); S.demo = { i: S.i, open: !o }; }
  if (d.a === 'crea') { store.set('creatine', { ...(store.get('creatine') || {}), [day0()]: new Date().toTimeString().slice(0, 5) }); dispatchEvent(new CustomEvent('muscu:data')); }
  if (d.a === 'go') { S.phase = 'exo'; S.i = 0; }
  if (d.kg) { const s = x.sets[+d.kg]; s.kg = Math.max(0, Math.round((s.kg + +d.d) * 100) / 100); S.same = { i: S.i, k: +d.kg }; save(); syncSets(); return; }
  if (d.same) { propagate(x, +d.same, 'kg'); S.same = null; save(); syncSets(); return; }
  if (d.rp) { const s = x.sets[+d.rp]; s.reps = Math.max(1, s.reps + +d.d); propagate(x, +d.rp, 'reps'); save(); syncSets(); return; }
  if (d.ok) validate(+d.ok);
  if (d.a === 'skip') { const k = x.sets.findIndex((s) => !s.ok && !s.skip); if (k >= 0) { x.sets[k].skip = true; S.msg = { i: S.i, type: 'down', txt: pick(SAUT) }; } }
  if (d.a === 'addset') { const l = x.sets[x.sets.length - 1]; x.sets.push({ kg: l.kg, reps: l.reps, ok: false }); }
  if (d.a === 'disc') { const box = el.querySelector('#lvDisc'); box.hidden = !box.hidden; syncSets(); save(); return; }
  if (d.a === 'prev') { S.i--; S.rest = null; }
  if (d.a === 'next') { S.rest = null; if (S.i < S.exos.length - 1) S.i++; else S.phase = 'calme'; }
  if (d.a === 'r30') S.rest.end += 30e3, S.rest.tot += 30;
  if (d.a === 'rnotif') {
    b.disabled = true;
    activer().then((ok) => { if (!S) return; draw(); if (ok) suivreRepos(S.rest, suite()); toast(ok ? 'C’est noté, je te préviens.' : 'Notifications refusées par le téléphone.'); },
      () => { if (!S) return; draw(); toast('Le serveur ne répond pas. Réessaie plus tard.'); });
    return;
  }
  if (d.a === 'rskip') { S.rest = null; if (S.msg) S.msg.fresh = false; }
  if (d.str) { if (!S.calme.find((c) => c.g === d.str)) S.calme.push({ g: d.str, end: Date.now() + 30e3 }); }
  if (d.a === 'fin') { S.phase = 'fin'; }
  if (d.note) { const n = +d.note; S.note = S.note === n ? 0 : n; S.tags = []; }
  if (d.tag) { S.tags = S.tags || []; S.tags = S.tags.includes(d.tag) ? S.tags.filter((t) => t !== d.tag) : [...S.tags, d.tag]; }
  if (d.a === 'save') return finish();
  const com = el.querySelector('#lvCom'); if (com) S.com = com.value;
  save(); draw(!!b.closest('.lv-sets,.lv-tools')); suivreRepos(S.rest, suite());
}
// Ce qui t'attend après le repos, affiché dans la notif
function suite() {
  if (!S.rest) return '';
  const x = S.exos[S.i], e = EXO[x.id], k = x.sets.findIndex((s) => !s.ok && !s.skip), s = x.sets[k];
  if (!s) return e.n;
  const n = s.wu ? 'série d’approche' : `série ${x.sets.slice(0, k + 1).filter((z) => !z.wu).length}`;
  return `${e.n}, ${n} : ${s.kg ? `${fmtKg(s.kg)} kg × ${s.reps}` : `${s.reps} reps`}`;
}
function discHtml(x) {
  const kg = x.sets.find((s) => !s.ok)?.kg || 20, r = disques(kg);
  return `<b>${fmtKg(kg)} kg</b> = barre de 20 kg + de chaque côté : ${r.out.length ? r.out.map((p) => `<i class="pl p${String(p).replace('.', '')}">${fmtKg(p)}</i>`).join('') : 'rien, la barre seule'}${r.reste ? ` <small>(il reste ${fmtKg(r.reste)} kg à répartir)</small>` : ''}`;
}
// Remet les poids et les reps à jour sur place, sans redessiner la page (sauf le champ en cours de saisie)
function syncSets(typing = null) {
  if (S.phase !== 'exo') return;
  const x = S.exos[S.i], e = EXO[x.id];
  el.querySelectorAll('[data-in]').forEach((f) => {
    const s = x.sets[+f.dataset.k]; if (!s) return;
    if (f !== typing) f.value = f.dataset.in === 'kg' ? kgVal(s, e) : s.reps;
    if (f.dataset.in === 'kg') f.nextElementSibling.textContent = kgUnit(s, e);
  });
  el.querySelectorAll('[data-same]').forEach((b) => { const k = +b.dataset.same; b.hidden = !canSame(x, k); b.textContent = sameTxt(x.sets[k]); });
  const box = el.querySelector('#lvDisc'); if (box && !box.hidden) box.innerHTML = discHtml(x);
}
// Saisie au clavier : virgule ou point, une valeur illisible est ignorée et l'ancienne revient en quittant le champ
function onType(ev) {
  const f = ev.target, k = +f.dataset.k; if (!f.dataset.in || !S) return;
  const x = S.exos[S.i], s = x.sets[k], t = f.value.trim().replace(',', '.');
  if (f.dataset.in === 'kg') {
    const bw = t === '' && EXO[x.id].m === 'C'; // champ vidé = poids du corps
    if (!bw && !/^(\d+\.?\d*|\.\d+)$/.test(t)) return;
    s.kg = bw ? 0 : Math.min(999, Math.round(+t * 100) / 100); S.same = { i: S.i, k };
  } else {
    if (!/^\d+$/.test(t) || +t < 1) return;
    s.reps = +t; propagate(x, k, 'reps');
  }
  save(); syncSets(f);
}
function confirmQuit(b) {
  if (b.dataset.sure) return true;
  b.dataset.sure = '1'; b.classList.add('sure'); b.textContent = 'Quitter ?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.classList.remove('sure'); b.textContent = '×'; } }, 2500);
  return false;
}
// Séries suivantes pas encore faites : les reps s'y reportent toutes seules, le poids quand on touche « aux séries suivantes »
const after = (x, k) => (x.sets[k].wu ? [] : x.sets.slice(k + 1).filter((s) => !s.ok && !s.skip && !s.wu));
function propagate(x, k, f) { after(x, k).forEach((s) => { s[f] = x.sets[k][f]; }); }
const canSame = (x, k) => !!S.same && S.same.i === S.i && S.same.k === k && after(x, k).some((s) => s.kg !== x.sets[k].kg);
const sameTxt = (s) => `Mettre ${s.kg ? fmtKg(s.kg) + ' kg' : 'le même poids'} aux séries suivantes`;
function validate(k) {
  const x = S.exos[S.i], s = x.sets[k];
  if (s.ok) { s.ok = false; return; }
  s.ok = true; s.skip = false; buzz(20);
  if (!s.wu) {
    const wi = x.sets.filter((z, j) => !z.wu && j < k).length, r = react(logs(), x.id, wi, s);
    if (r) S.msg = { i: S.i, ...r, fresh: true };
  }
  const left = x.sets.some((z) => !z.ok && !z.skip);
  if (x.ss && S.i < S.exos.length - 1) { S.i++; return; } // superset : on enchaîne sans repos
  const back = S.i > 0 && S.exos[S.i - 1].ss;
  if (back && S.exos[S.i - 1].sets.some((z) => !z.ok && !z.skip)) { startRest(x.rest); S.i--; return; }
  if (left || S.i < S.exos.length - 1) startRest(s.wu ? 45 : x.rest);
  if (!left && S.i < S.exos.length - 1 && !back) S.i++;
  else if (!left && back && S.i < S.exos.length - 1) S.i++;
}
function startRest(sec) { S.rest = { end: Date.now() + sec * 1000, tot: sec }; }

function onTick() {
  if (!S || !el) return;
  const c = el.querySelector('#lvClock'); if (c) c.textContent = mmss((Date.now() - S.t0) / 1000);
  if (S.rest) {
    const left = (S.rest.end - Date.now()) / 1000;
    presqueFini();
    if (left <= 0) { S.rest = null; suivreRepos(null); buzz([200, 100, 200]); S.msg = S.msg ? { ...S.msg, fresh: false } : null; save(); draw(); toast(pick(REPOS_FIN)); return; }
    const r = el.querySelector('#lvRest'), a = el.querySelector('#lvArc');
    if (r) r.textContent = mmss(left); if (a) a.style.strokeDashoffset = 2 * Math.PI * 88 * (1 - left / S.rest.tot);
  }
  const cd = el.querySelector('#lvCardio');
  if (cd && S.cardioEnd) { const left = Math.max(0, (S.cardioEnd - Date.now()) / 1000); cd.textContent = mmss(left); if (!left && !S.cardioBuzz) { S.cardioBuzz = 1; buzz([200, 100, 200]); save(); draw(); } }
  if (S.phase === 'calme') S.calme.forEach((t) => { const b = el.querySelector(`[data-strt="${t.g}"]`); if (!b) return; const left = Math.max(0, (t.end - Date.now()) / 1000);
    if (!left && !t.done) { t.done = 1; buzz(150); save(); draw(); } else if (left) b.textContent = mmss(left); });
}
function toast(m) { const d = document.createElement('div'); d.className = 'toast lv-toast'; d.textContent = m; el.appendChild(d); setTimeout(() => d.classList.add('out'), 1800); setTimeout(() => d.remove(), 2300); }

function finish() {
  const com = el.querySelector('#lvCom'); if (com) S.com = com.value.trim();
  const st = stats();
  const log = { id: Date.now().toString(36), t: S.t0, titre: S.titre, mid: S.mid, duree: st.min, tonnage: st.ton, note: S.note || 0, tags: S.tags || [], com: S.com || '',
    exos: S.exos.map((x) => ({ id: x.id, sets: x.sets.filter((s) => s.ok).map((s) => ({ kg: s.kg, reps: s.reps, ok: true, ...(s.wu ? { wu: true } : {}) })) })).filter((x) => x.sets.length) };
  store.set('seances', [...logs(), log]);
  const d = today(), v = day(d);
  setInfo(d, { seance: true, note: log.note || v.note, tags: log.tags.length ? log.tags : v.tags, com: log.com || v.com });
  close();
}
