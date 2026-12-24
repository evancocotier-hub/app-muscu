// Rappels (notifications push). L'iPhone ne sait pas programmer une notif tout seul :
// l'app envoie son agenda, l'eau et la créatine au petit serveur Binôme, qui décide quand prévenir.
import { store } from './store.js';
import { eventsOn, key, today, addDays, poidsActuel, profil, setProfil } from './days.js';

// Adresse du serveur Cloudflare (à remplir une fois le Worker créé)
export const SERVEUR = 'https://muscu-rappels.evancocotier.workers.dev';

const ID = 'muscu.pushid', SIG = 'muscu.pushsig';
export const uid = () => {
  let id = localStorage.getItem(ID);
  if (!id) { id = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 20); localStorage.setItem(ID, id); }
  return id;
};
export const prefs = () => ({ seance: true, eau: true, crea: true, repos: true, ...(profil().rappels || {}) });
export const setPrefs = (p) => setProfil({ rappels: { ...prefs(), ...p } });

const ios = /iP(hone|ad|od)/.test(navigator.userAgent);
export const installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export function etat() {
  if (!SERVEUR) return 'serveur';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return ios && !installee() ? 'installer' : 'impossible';
  if (Notification.permission === 'denied') return 'refuse';
  if (Notification.permission !== 'granted' || !localStorage.getItem(SIG)) return 'off';
  return 'on';
}

// Ce que le serveur doit savoir : uniquement l'utile pour les rappels
function etatApp() {
  const p = profil(), t0 = today(), from = key(addDays(t0, -1));
  const agenda = (store.get('agenda') || []).filter((e) => (e.type === 'seance' || e.type === 'repas') && (e.rep === 'hebdo' || e.d >= from))
    .map(({ d, h, t, type, rep }) => ({ d, h, t: (t || '').slice(0, 40), type, rep }));
  const recent = (o, n) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => k >= key(addDays(t0, -n))));
  const faits = Object.entries(store.get('jours') || {}).filter(([k, v]) => v.seance && k >= from).map(([k]) => k);
  return {
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris', prenom: p.prenom || '', poids: poidsActuel() || 70,
    prefs: prefs(), agenda, faits, eau: recent(store.get('eau'), 2), crea: recent(store.get('creatine'), 30),
  };
}

async function envoyer(sub) {
  const body = { id: uid(), state: etatApp() };
  if (sub !== undefined) body.sub = sub;
  const r = await fetch(SERVEUR + '/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('sync ' + r.status);
}

// À appeler sur un geste (bouton), sinon l'iPhone refuse
export async function activer() {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return false;
  const reg = await navigator.serviceWorker.ready;
  const { key: k } = await (await fetch(SERVEUR + '/key')).json();
  const raw = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((k.length + 3) % 4)), (c) => c.charCodeAt(0));
  let sub = await reg.pushManager.getSubscription();
  if (sub && b64(sub.options?.applicationServerKey) !== b64(raw)) { await sub.unsubscribe(); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
  await envoyer(sub.toJSON());
  localStorage.setItem(SIG, JSON.stringify(etatApp()));
  setProfil({ notif: true });
  return true;
}
const b64 = (buf) => buf ? btoa(String.fromCharCode(...new Uint8Array(buf))) : '';

export async function couper() {
  try { const reg = await navigator.serviceWorker.ready; const s = await reg.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch {}
  try { await envoyer(null); } catch {}
  localStorage.removeItem(SIG); setProfil({ notif: false });
}

export async function tester() {
  const r = await fetch(SERVEUR + '/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: uid() }) });
  return r.ok;
}

// Synchro discrète : quand les données changent (regroupé) et quand on quitte l'app
let tm;
async function synchro() {
  if (etat() !== 'on') return;
  const s = JSON.stringify(etatApp());
  if (s === localStorage.getItem(SIG)) return;
  try {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    await envoyer(sub ? sub.toJSON() : undefined); localStorage.setItem(SIG, s);
  } catch {}
}
addEventListener('muscu:data', () => { clearTimeout(tm); tm = setTimeout(synchro, 8000); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(tm); synchro(); } });
setTimeout(synchro, 3000);

// Un tap sur une notification ouvre la bonne page
navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.go) dispatchEvent(new CustomEvent('muscu:go', { detail: e.data.go })); });
const q = new URLSearchParams(location.search).get('go');
if (q) setTimeout(() => dispatchEvent(new CustomEvent('muscu:go', { detail: q })), 400);
