import { etat, activer } from './push.js';
// Inscription au premier lancement : une question par écran, on glisse de l'une à l'autre.
import { wheel, initWheels, chips, initChips, check } from './ui.js';
import { profil, setProfil, addPesee, today, MOIS, esc } from './days.js';

const range = (a, b, s = 1) => { const r = []; for (let v = a; v <= b; v += s) r.push(String(v)); return r; };
const OBJ = [['masse', 'Prendre du muscle'], ['seche', 'Perdre du gras'], ['forme', 'Garder la forme']];
const DELAIS = [[3, '3 mois'], [6, '6 mois'], [8, '8 mois'], [12, '1 an']];

export function onboarding({ edit = false } = {}) {
  const p = profil(), app = document.getElementById('app');
  const pd = p.poidsDepart || 65, po = p.objectif || 72;
  const el = document.createElement('div'); el.className = 'ob'; el.setAttribute('role', 'dialog');
  const steps = [
    edit ? null : `<div class="ob-hero"><div class="ob-logo" style="background:none;box-shadow:0 14px 30px -12px #0a1320;overflow:hidden;padding:0"><img src="icons/icon.svg" alt="" style="width:100%;height:100%;display:block"></div>
      <h1>Bienvenue sur Binôme</h1><p>Quelques questions pour que l'app soit vraiment la tienne. Ça prend une minute.</p></div>`,
    `<div class="ob-q"><span class="kicker">Faisons connaissance</span><h1>Comment tu t'appelles ?</h1>
      <input class="ob-in" name="prenom" placeholder="Prénom" autocomplete="given-name" maxlength="30" value="${esc(p.prenom)}">
      <input class="ob-in" name="nom" placeholder="Nom (facultatif)" autocomplete="family-name" maxlength="40" value="${esc(p.nom)}"></div>`,
    `<div class="ob-q"><span class="kicker" data-hi></span><h1>Quel âge as-tu ?</h1>
      <div class="wheels one">${wheel('age', range(14, 80), String(p.age || 22), (v) => v + ' ans')}<i class="wheel-band"></i></div></div>`,
    `<div class="ob-q"><span class="kicker">Ta taille</span><h1>Tu mesures combien ?</h1>
      <div class="wheels one">${wheel('taille', range(140, 210), String(p.taille || 175), (v) => v + ' cm')}<i class="wheel-band"></i></div></div>`,
    `<div class="ob-q"><span class="kicker">Ton point de départ</span><h1>Combien pèses-tu aujourd'hui ?</h1>
      <div class="wheels">${wheel('pdk', range(40, 150), String(Math.floor(pd)))}<b>,</b>${wheel('pdd', range(0, 9), String(Math.round(pd * 10) % 10))}<span class="unit">kg</span><i class="wheel-band"></i></div>
      <p class="ob-tip">Le plus fiable : le matin au réveil, après être passé aux toilettes, avant de manger ou boire.</p></div>`,
    `<div class="ob-q"><span class="kicker">Ton ambition</span><h1>Quel est ton objectif ?</h1>
      ${chips('type', OBJ, p.type || 'masse')}
      <p class="ob-lab">Poids visé</p>
      <div class="wheels">${wheel('pok', range(40, 150), String(Math.floor(po)))}<b>,</b>${wheel('pod', range(0, 9), String(Math.round(po * 10) % 10))}<span class="unit">kg</span><i class="wheel-band"></i></div>
      <p class="ob-lab">En combien de temps ?</p>${chips('delai', DELAIS, p.delai || 8)}</div>`,
    `<div class="ob-q"><span class="kicker">Ton rythme</span><h1>Combien de séances par semaine ?</h1>
      ${chips('rythme', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], p.rythme || 3)}
      <p class="ob-tip">Mieux vaut un rythme que tu tiens toute l'année qu'un rythme parfait qui dure trois semaines.</p></div>`,
    edit ? null : `<div class="ob-q"><span class="kicker">Rappels</span><h1>On te prévient avant tes séances ?</h1>
      <p class="ob-tip big-tip">Un message 3 h avant ta séance, un rappel d'eau si tu traînes, et ta créatine au bon moment. Jamais plus de 3 par jour. Tu pourras changer d'avis quand tu veux.</p>
      <div class="ob-notif"><button type="button" class="big on" data-notif="1">Oui, active les rappels</button><button type="button" class="ob-skip" data-notif="0">Plus tard</button></div></div>`,
    `<div class="ob-q ob-end"><span class="kicker">C'est prêt</span><h1 data-recap></h1><div class="ob-sum" data-sum></div></div>`,
  ].filter(Boolean);
  el.innerHTML = `<div class="ob-dots">${steps.map(() => '<i></i>').join('')}</div>
    <form class="ob-track" novalidate>${steps.map((s) => `<section class="ob-step">${s}</section>`).join('')}</form>
    <div class="ob-foot"><button type="button" class="ob-back" aria-label="Retour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="big on ob-next">Continuer</button></div>`;
  app.appendChild(el);
  const f = el.querySelector('form'), track = f, secs = [...f.children], dots = [...el.querySelectorAll('.ob-dots i')];
  const next = el.querySelector('.ob-next'), back = el.querySelector('.ob-back');
  initWheels(f); initChips(f);
  f.querySelectorAll('.chips').forEach((c) => { c.dataset.req = '1'; });
  let i = 0, notif = p.notif;
  const val = () => ({
    prenom: f.prenom.value.trim(), nom: f.nom.value.trim(), age: +f.age.value, taille: +f.taille.value,
    poidsDepart: +f.pdk.value + f.pdd.value / 10, objectif: +f.pok.value + f.pod.value / 10,
    type: f.type.value, delai: +f.delai.value, rythme: +f.rythme.value,
  });
  function go(n) {
    i = Math.max(0, Math.min(secs.length - 1, n));
    track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
    dots.forEach((d, j) => d.classList.toggle('on', j <= i));
    back.hidden = !i;
    const s = secs[i], v = val();
    const hi = s.querySelector('[data-hi]'); if (hi) hi.textContent = v.prenom ? `Enchanté, ${v.prenom}` : 'Enchanté';
    if (s.querySelector('[data-recap]')) {
      s.querySelector('[data-recap]').textContent = `On y va${v.prenom ? ', ' + v.prenom : ''} !`;
      const diff = Math.round((v.objectif - v.poidsDepart) * 10) / 10, end = new Date(); end.setMonth(end.getMonth() + v.delai);
      s.querySelector('[data-sum]').innerHTML = [
        ['Départ', `${v.poidsDepart.toLocaleString('fr-FR')} kg`], ['Objectif', `${v.objectif.toLocaleString('fr-FR')} kg`],
        ['À faire', `${diff > 0 ? '+' : ''}${diff.toLocaleString('fr-FR')} kg`], ['Pour', `${MOIS[end.getMonth()]} ${end.getFullYear()}`],
        ['Rythme', `${v.rythme} séances / sem.`]].map(([a, b]) => `<div><small>${a}</small><b>${esc(b)}</b></div>`).join('');
    }
    const last = i === secs.length - 1, isNotif = !!s.querySelector('[data-notif]');
    next.textContent = last ? (edit ? 'Enregistrer' : 'C’est parti') : i === 0 && !edit ? 'Commencer' : 'Continuer';
    next.hidden = isNotif;
    if (s.querySelector('[name=prenom]')) setTimeout(() => f.prenom.focus({ preventScroll: true }), 450);
    else document.activeElement?.blur?.();
    validate();
  }
  function validate() {
    const s = secs[i]; let ok = true;
    if (s.querySelector('[name=prenom]')) ok = f.prenom.value.trim().length > 0;
    next.disabled = !ok;
  }
  f.addEventListener('input', validate);
  f.addEventListener('submit', (e) => { e.preventDefault(); if (!next.disabled) next.click(); });
  next.addEventListener('click', () => { if (i < secs.length - 1) go(i + 1); else finish(); });
  back.addEventListener('click', () => go(i - 1));
  el.querySelectorAll('[data-notif]').forEach((b) => b.addEventListener('click', async () => {
    notif = b.dataset.notif === '1';
    if (notif && etat() === 'off') { try { notif = await activer(); } catch {} }
    go(i + 1);
  }));
  // on reste aligné si l'écran change de taille
  const ro = new ResizeObserver(() => { track.scrollLeft = i * track.clientWidth; }); ro.observe(track);
  function finish() {
    const v = val(), start = p.debut || key0();
    setProfil({ ...v, notif, debut: start, done: true });
    if (!edit) addPesee(today(), v.poidsDepart);
    el.classList.add('out'); setTimeout(() => { ro.disconnect(); el.remove(); }, 600);
  }
  const key0 = () => { const d = today(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  requestAnimationFrame(() => { el.classList.add('in'); go(0); });
}
