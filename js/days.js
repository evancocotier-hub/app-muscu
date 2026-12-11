// Jours et événements de l'agenda : partagé entre l'Agenda et le Profil.
import { store } from './store.js';

export const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = (k) => { const [Y, M, D] = k.split('-').map(Number); return new Date(Y, M - 1, D); };
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const jours = () => store.get('jours') || {};
const changed = () => dispatchEvent(new CustomEvent('muscu:data'));

export const day = (d) => jours()[key(d)] || {};
export const isDone = (d) => !!day(d).seance;
function patch(d, f) {
  const j = { ...jours() }, k = key(d);
  j[k] = f({ ...(j[k] || {}) });
  if (!j[k].seance) { delete j[k].seance; delete j[k].note; }
  if (!Object.keys(j[k]).length) delete j[k];
  store.set('jours', j); changed();
}
export const toggle = (d) => patch(d, (v) => ({ ...v, seance: !v.seance }));
export const setInfo = (d, info) => patch(d, (v) => { const r = { ...v, ...info }; Object.keys(info).forEach((k) => { if (!r[k]) delete r[k]; }); return r; });
export const setNote = (d, n) => patch(d, (v) => ({ ...v, seance: true, note: v.note === n ? undefined : n }));

// Niveau d'une séance selon sa note sur 10
export function level(d) {
  const v = day(d); if (!v.seance) return '';
  if (!v.note) return 'faite';
  return v.note >= 7 ? 'bonne' : v.note >= 4 ? 'moyenne' : 'basse';
}

export const monday = (d) => addDays(d, -((d.getDay() + 6) % 7));
export const weekOf = (d) => { const m = monday(d); return [...Array(7)].map((_, i) => addDays(m, i)); };
export const countWeek = (d) => weekOf(d).filter(isDone).length;
// Séances par semaine visées (choisi à l'inscription). Liaison « vivante » : se met à jour partout.
export let GOAL = 3;
const refreshGoal = () => { GOAL = (store.get('profil') || {}).rythme || 3; };
refreshGoal(); addEventListener('muscu:data', refreshGoal);
export function streak() {
  let n = 0, d = today();
  if (countWeek(d) >= GOAL) n++;
  d = addDays(d, -7);
  while (countWeek(d) >= GOAL) { n++; d = addDays(d, -7); }
  return n;
}
export const countYear = (y) => Object.entries(jours()).filter(([k, v]) => v.seance && k.startsWith(y + '-')).length;
export function firstDone(y) {
  const k = Object.keys(jours()).filter((k) => k.startsWith(y + '-') && jours()[k].seance).sort()[0];
  return k ? parse(k) : null;
}

// Événements à heure fixe (séance prévue, repas, autre)
const evs = () => store.get('agenda') || [];
export const eventsOn = (d) => {
  const k = key(d), wd = d.getDay();
  return evs().filter((e) => e.d === k || (e.rep === 'hebdo' && e.d <= k && parse(e.d).getDay() === wd))
    .sort((a, b) => a.h.localeCompare(b.h));
};
export function saveEvent(e) {
  const list = evs().filter((x) => x.id !== e.id);
  list.push({ ...e, id: e.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
  store.set('agenda', list); changed();
}
export const deleteEvent = (id) => { store.set('agenda', evs().filter((x) => x.id !== id)); changed(); };

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Groupes musculaires devinés à partir du nom de la séance
const ALL = ['pecs', 'dos', 'jambes', 'épaules', 'biceps', 'triceps'];
export function groups(t) {
  const n = (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/full|corps complet/.test(n)) return ALL;
  const g = new Set();
  if (/haut du corps/.test(n)) ['pecs', 'dos', 'épaules', 'biceps', 'triceps'].forEach((x) => g.add(x));
  if (/pec|poitrine|developpe/.test(n)) g.add('pecs');
  if (/dos|traction|rowing|tirage/.test(n)) g.add('dos');
  if (/jambe|squat|quadri|ischio|mollet|fessier|cuisse/.test(n)) g.add('jambes');
  if (/epaule|delto/.test(n)) g.add('épaules');
  if (/biceps|curl/.test(n)) g.add('biceps');
  if (/triceps|dips/.test(n)) g.add('triceps');
  if (/\bbras\b/.test(n)) { g.add('biceps'); g.add('triceps'); }
  return [...g];
}
// Séance qui sollicite les mêmes muscles la veille ou le lendemain
export function recupConflict(e) {
  if (e.type !== 'seance') return null;
  const g = groups(e.t); if (!g.length) return null;
  const d = parse(e.d);
  for (const off of [-1, 1]) {
    const other = eventsOn(addDays(d, off)).find((x) => x.type === 'seance' && x.id !== e.id && groups(x.t).some((y) => g.includes(y)));
    if (other) return { off, common: groups(other.t).filter((y) => g.includes(y)) };
  }
  return null;
}

// Profil et pesées
export const profil = () => store.get('profil') || {};
export const setProfil = (p) => { store.set('profil', { ...profil(), ...p }); refreshGoal(); changed(); };
export const pesees = () => [...(store.get('poids') || [])].sort((a, b) => a.d.localeCompare(b.d));
export function addPesee(d, kg) {
  const list = (store.get('poids') || []).filter((x) => x.d !== key(d));
  list.push({ d: key(d), kg }); store.set('poids', list); changed();
}
export const delPesee = (k) => { store.set('poids', (store.get('poids') || []).filter((x) => x.d !== k)); changed(); };
export const poidsActuel = () => { const p = pesees(); return p.length ? p[p.length - 1].kg : profil().poidsDepart; };
// Progression vers l'objectif, de 0 à 1
export function progression() {
  const p = profil(), cur = poidsActuel();
  if (!p.poidsDepart || !p.objectif || cur == null || p.objectif === p.poidsDepart) return 0;
  return Math.max(0, Math.min(1, (cur - p.poidsDepart) / (p.objectif - p.poidsDepart)));
}
export const kg = (v) => (v == null ? '–' : (Math.round(v * 10) / 10).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

// Plan personnel : gain voulu mois par mois (kg), à partir du début
export function plan() {
  const p = profil(); if (!p.poidsDepart || !p.objectif) return null;
  const n = p.plan?.gains?.length || p.delai || 8;
  const even = Math.round(((p.objectif - p.poidsDepart) / n) * 10) / 10;
  const gains = p.plan?.gains || Array(n).fill(even);
  return { gains, n: gains.length };
}
export function planPoints() {
  const p = profil(), pl = plan(); if (!pl) return [];
  const d0 = parse(p.debut || key(today()));
  const pts = [[d0, p.poidsDepart]]; let w = p.poidsDepart;
  pl.gains.forEach((g, i) => { w += g; const d = new Date(d0); d.setMonth(d.getMonth() + i + 1); pts.push([d, Math.round(w * 10) / 10]); });
  return pts;
}
export const setPlan = (gains) => setProfil({ plan: gains ? { gains } : undefined });
