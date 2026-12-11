// Le coach : compare chaque série à tes séances passées, te pousse, te félicite… ou te chambre.
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
export const fmtKg = (v) => (Math.round(v * 100) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const quand = (d) => { const n = Math.round((Date.now() - new Date(d)) / 864e5); return n <= 0 ? 'tout à l’heure' : n === 1 ? 'hier' : n < 7 ? JOURS[new Date(d).getDay()] : `il y a ${n} jours`; };
export const e1rm = (kg, reps) => kg * (1 + reps / 30);

const PLUS = [
  '{d} kg de plus que {quand}. La machine est lancée.',
  'Tu montes de {d} kg. Ton futur toi applaudit.',
  'Plus lourd que {quand}. On ne t’arrête plus.',
  '{kg} kg, contre {last} {quand}. Propre.',
];
const REPS = [
  'Une rep de plus que {quand}, au même poids. C’est comme ça qu’on grandit.',
  '{reps} reps cette fois. Le muscle a compris le message.',
  'Même charge, plus de reps. La progression, la vraie.',
];
const PAREIL = [
  'Pareil que {quand}. La prochaine, on monte.',
  'Stable. Maintenant, il faut oser ajouter un peu.',
  'Même perf que {quand}. Le plateau, c’est juste un tremplin.',
];
const MOINS = [
  '{quand_maj} tu tirais {last} kg, et là {kg} ? Qu’est-ce qui t’arrive ?',
  '{last} kg {quand}, {kg} kg aujourd’hui. T’as mangé ce midi, au moins ?',
  'On recule de {d} kg. Mal dormi, ou c’est la flemme qui parle ?',
  '{kg} kg ? {quand_maj} c’était {last}. Je dis rien… mais je note.',
  'Tu me fais une séance de récup, là ? {last} kg {quand}, rappel.',
];
const MOINS_REPS = [
  '{reps} reps au lieu de {lastReps} {quand}. Allez, on se réveille.',
  'Il manque {dr} reps par rapport à {quand}. Le canapé t’a eu ?',
];
const RECORD = [
  'Nouveau record. Note la date, c’est historique.',
  'Record battu. Tes muscles viennent de signer un nouveau contrat.',
  'Record perso. Personne ne te l’enlèvera.',
  'Plus fort que jamais sur cet exo. Respect.',
];
const PREMIERE = [
  'Première fois sur cet exo : on note la base, on la battra.',
  'C’est noté. Cette perf devient ta référence.',
];
export const SAUT = [
  'Tu sautes une série ? Je note. Et je juge un peu, aussi.',
  'Série sautée. Elle reviendra te hanter la semaine prochaine.',
  'OK, on passe. Mais ne prends pas l’habitude.',
];
export const REPOS_FIN = ['Repos terminé. Au boulot.', 'C’est reparti.', 'Plus d’excuse, la barre t’attend.', 'Debout, champion.'];

// Historique d'un exo : dernières séries faites
export function lastOf(logs, exId, before = Infinity) {
  for (let i = logs.length - 1; i >= 0; i--) {
    const L = logs[i]; if (L.t >= before) continue;
    const x = L.exos.find((e) => e.id === exId && e.sets.some((s) => s.ok && !s.wu));
    if (x) return { date: L.t, sets: x.sets.filter((s) => s.ok && !s.wu) };
  }
  return null;
}
export function bestOf(logs, exId) {
  let best = null;
  logs.forEach((L) => L.exos.filter((e) => e.id === exId).forEach((e) => e.sets.filter((s) => s.ok && !s.wu).forEach((s) => {
    const v = e1rm(s.kg, s.reps); if (!best || v > best.v) best = { v, kg: s.kg, reps: s.reps, date: L.t };
  })));
  return best;
}
// Réaction à une série validée
export function react(logs, exId, i, set) {
  const last = lastOf(logs, exId), best = bestOf(logs, exId);
  if (best && e1rm(set.kg, set.reps) > best.v + 0.01) return { type: 'record', txt: pick(RECORD) };
  if (!last) return i === 0 ? { type: 'info', txt: pick(PREMIERE) } : null;
  const ref = last.sets[Math.min(i, last.sets.length - 1)], q = quand(last.date);
  const v = { kg: fmtKg(set.kg), last: fmtKg(ref.kg), d: fmtKg(Math.abs(set.kg - ref.kg)), reps: set.reps, lastReps: ref.reps, dr: ref.reps - set.reps, quand: q, quand_maj: q[0].toUpperCase() + q.slice(1) };
  if (set.kg > ref.kg) return { type: 'up', txt: fill(pick(PLUS), v) };
  if (set.kg < ref.kg * 0.95 && set.reps <= ref.reps + 1) return { type: 'down', txt: fill(pick(MOINS), v) };
  if (set.kg >= ref.kg && set.reps > ref.reps) return { type: 'up', txt: fill(pick(REPS), v) };
  if (set.kg >= ref.kg && set.reps < ref.reps - 1) return { type: 'down', txt: fill(pick(MOINS_REPS), v) };
  return i === 0 ? { type: 'info', txt: fill(pick(PAREIL), v) } : null;
}
// Pas de charge selon le matériel
export const STEP = { B: 2.5, M: 2.5, H: 1, P: 1.25, C: 2.5, K: 4, E: 1 };
// Conseil de départ : surcharge progressive
export function suggest(logs, ex, cible) {
  const last = lastOf(logs, ex.id); if (!last) return null;
  const top = last.sets.reduce((a, s) => (s.kg > a.kg ? s : a), last.sets[0]);
  const allHit = last.sets.every((s) => s.reps >= cible);
  const step = ex.m === 'H' ? 2 : STEP[ex.m] || 2.5;
  const kg = allHit && top.kg > 0 ? top.kg + step : top.kg;
  const q = quand(last.date);
  return { kg, reps: cible, txt: allHit && top.kg > 0
    ? `${q[0].toUpperCase() + q.slice(1)} : ${top.reps} × ${fmtKg(top.kg)} kg, toutes les séries réussies. Tente ${cible} × ${fmtKg(kg)} kg aujourd’hui.`
    : `${q[0].toUpperCase() + q.slice(1)} : ${top.reps} × ${fmtKg(top.kg)} kg. Même charge, mais vise une rep de plus.` };
}
// Disques à mettre de chaque côté de la barre
export function disques(total, barre = 20) {
  let reste = Math.max(0, (total - barre) / 2); const out = [];
  [25, 20, 15, 10, 5, 2.5, 1.25].forEach((p) => { while (reste >= p - 1e-6) { out.push(p); reste -= p; } });
  return { out, reste: Math.round(reste * 100) / 100 };
}
// Séries d'approche avant la première série lourde
export function approche(kg, m) {
  if (!['B', 'M'].includes(m) || kg < 30) return [];
  const r = (v) => Math.max(20, Math.round(v / 2.5) * 2.5);
  return [{ kg: r(kg * 0.5), reps: 8 }, { kg: r(kg * 0.7), reps: 4 }];
}
