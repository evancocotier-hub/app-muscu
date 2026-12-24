// Fenêtre « Tes rappels » : choix des rappels, activation, test.
import { etat, prefs, setPrefs, activer, couper, tester } from './push.js';

const ROWS = [
  ['seance', 'Avant ta séance', 'Environ 3 h avant l’heure prévue dans ton agenda. Pas si elle est déjà notée.'],
  ['eau', 'Eau', 'Vers 16 h, seulement si tu es sous la moitié de ton objectif.'],
  ['crea', 'Créatine', 'Une fois par jour si elle n’est pas cochée : 2 h avant ta séance, sinon à l’heure où tu la prends d’habitude.'],
  ['repos', 'Fin du repos', 'En séance, quand le chrono se termine et que tu es sur une autre appli.'],
];
const TXT = {
  serveur: ['Bientôt branchés', 'Le serveur des rappels n’est pas encore en ligne. Tes choix sont gardés, ils serviront dès qu’il le sera.'],
  installer: ['Installe d’abord l’app', 'Sur iPhone, les rappels ne marchent que depuis l’app posée sur l’écran d’accueil. Dans Safari : Partager, puis « Sur l’écran d’accueil ». Ouvre-la depuis l’icône et reviens ici.'],
  impossible: ['Pas disponible ici', 'Ce navigateur ne reçoit pas de rappels. Sur iPhone, il faut iOS 16.4 ou plus et l’app installée sur l’écran d’accueil.'],
  refuse: ['Notifications refusées', 'L’iPhone les bloque pour l’app. Pour changer d’avis : Réglages, Notifications, puis le nom de l’app.'],
  off: ['Rappels coupés', 'Active-les : l’iPhone va te demander l’autorisation, dis oui.'],
  on: ['Rappels actifs', 'Tout est branché. Tu peux t’envoyer un test pour vérifier.'],
};

export function rappels() {
  const d = document.createElement('div'); d.className = 'coach rp';
  document.getElementById('app').appendChild(d);
  let busy = false, info = '';
  const draw = () => {
    const st = etat(), p = prefs(), [h, t] = TXT[st];
    d.innerHTML = `<div class="coach-bg"></div><div class="coach-card" role="dialog" aria-modal="true">
      <div class="rp-head"><div class="coach-ic rp-ic ${st === 'on' ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg></div>
        <div><span class="kicker">Tes rappels</span><h2>${h}</h2></div></div>
      <p class="rp-st">${t}</p>
      <div class="rp-list">${ROWS.map(([k, l, s]) => `<label class="switch rp-row"><input type="checkbox" data-k="${k}" ${p[k] ? 'checked' : ''}><i></i><span><b>${l}</b><small>${s}</small></span></label>`).join('')}</div>
      <p class="rp-foot">Jamais plus de 3 par jour, rien avant 8 h ni après 22 h. Si deux tombent à la même heure, ils arrivent ensemble. La fin du repos ne compte pas dedans.</p>
      ${info ? `<p class="rp-info">${info}</p>` : ''}
      ${st === 'off' ? '<button type="button" class="big on" data-a="on">Activer les rappels</button>' : ''}
      ${st === 'on' ? '<button type="button" class="big on" data-a="test">M’envoyer un test</button><button type="button" class="ob-skip rp-cut" data-a="off">Couper les rappels</button>' : ''}
      <button type="button" class="ob-skip rp-close" data-a="close">Fermer</button></div>`;
  };
  const close = () => { d.classList.remove('open'); setTimeout(() => d.remove(), 300); };
  d.addEventListener('change', (e) => { const k = e.target.dataset?.k; if (k) setPrefs({ [k]: e.target.checked }); });
  d.addEventListener('click', async (e) => {
    if (e.target.closest('.coach-bg')) return close();
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a || busy) return;
    if (a === 'close') return close();
    busy = true; e.target.closest('button').disabled = true;
    try {
      if (a === 'on') info = (await activer()) ? '' : 'Pas d’autorisation, pas de rappels. Tu pourras réessayer.';
      if (a === 'off') { await couper(); info = ''; }
      if (a === 'test') info = (await tester()) ? 'Envoyé. Il arrive dans quelques secondes.' : 'Le test n’est pas parti. Vérifie ta connexion et réessaie.';
    } catch { info = 'Le serveur ne répond pas. Vérifie ta connexion et réessaie.'; }
    busy = false; draw();
  });
  draw(); requestAnimationFrame(() => d.classList.add('open'));
}
