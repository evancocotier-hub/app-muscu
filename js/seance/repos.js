// Fin du repos : une vraie notification, même si tu es parti sur une autre appli.
// L'iPhone endort l'app dès qu'on la quitte : c'est donc le serveur qui tient le chrono.
import { SERVEUR, uid, etat, prefs } from '../push.js';

const CLE = 'muscu.repos', MARGE = 3000; // app encore ouverte 3 s avant la fin : pas besoin de notif
let cur = null; // { id, end, ok, off, txt } : le repos confié au serveur
try { cur = JSON.parse(localStorage.getItem(CLE)); } catch {}
const garder = () => { if (cur) localStorage.setItem(CLE, JSON.stringify(cur)); else localStorage.removeItem(CLE); };

// Texte brut + keepalive : la requête part d'un bloc, même si l'app passe en arrière-plan juste après
const poster = (o) => fetch(SERVEUR + '/repos', { method: 'POST', keepalive: true, body: JSON.stringify({ id: uid(), ...o }) }).then((r) => r.ok, () => false);

function lancer(end, txt) {
  const moi = { id: Math.random().toString(36).slice(2, 12).padEnd(10, '0'), end, txt, ok: false, off: false };
  cur = moi; garder();
  poster({ r: moi.id, dans: end - Date.now(), txt }).then((ok) => { moi.ok = ok; if (cur === moi) garder(); });
}
function annuler() { if (cur && !cur.off && cur.end > Date.now()) { cur.off = true; poster({ r: cur.id, stop: true }); } }

// À appeler à chaque changement : ne fait rien tant que le repos est le même
export function suivreRepos(rest, txt) {
  if (!rest) { if (cur) { annuler(); cur = null; garder(); } return; }
  if (cur?.end === rest.end) return;
  annuler(); cur = null; garder();
  if (etat() === 'on' && prefs().repos && rest.end - Date.now() > MARGE) { ranger(); lancer(rest.end, txt); }
}
// À appeler pendant le décompte
export function presqueFini() { if (cur && !cur.off && !document.hidden && cur.end - Date.now() < MARGE) annuler(); }

// La notif déjà lue n'a plus rien à faire dans le centre de notifications
async function ranger() {
  try { const reg = await navigator.serviceWorker.ready; (await reg.getNotifications({ tag: 'repos' })).forEach((n) => n.close()); } catch {}
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return void ranger();
  // On quitte l'app : si le réseau avait lâché ou si la notif venait d'être annulée, on la redemande
  if (cur && (!cur.ok || cur.off) && cur.end - Date.now() > 500) { const { end, txt } = cur; annuler(); lancer(end, txt); }
});
