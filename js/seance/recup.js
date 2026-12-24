// Récupération musculaire et séance conseillée du jour (page Séance + page Santé).
import { EXO, GROUPES } from './exos.js';
import { PROGRAMMES } from './programmes.js';

const GN = Object.fromEntries(GROUPES);
const H = 36e5;
// Repères : 48 h de repos par muscle, 72 h pour les jambes
const besoin = (g) => (['jambes', 'ischios', 'fessiers'].includes(g) ? 72 : 48);

// État de chaque groupe à l'instant « at » : pct de récupération et heures restantes
export function recup(logs, at = Date.now()) {
  const last = {};
  logs.forEach((s) => s.exos.forEach((x) => { const g = EXO[x.id]?.g; if (g && (!last[g] || s.t > last[g])) last[g] = s.t; }));
  return GROUPES.map(([g, n]) => { const need = besoin(g), h = last[g] ? (at - last[g]) / H : null;
    return { g, n, h, pct: h == null ? 1 : Math.min(1, h / need), left: h == null ? 0 : Math.max(0, Math.ceil(need - h)) }; });
}

const PRET = 0.9;       // un muscle récupéré à 90 % compte comme prêt
const PART = 0.75;      // une séance est prête quand 3/4 de ses séries visent des muscles prêts
const FRAIS = 10 * 24;  // au-delà de 10 jours sans travail, attendre plus ne change plus rien

// Analyse d'une séance type à l'instant « at »
export function etat(m, logs, at) {
  const R = Object.fromEntries(recup(logs, at).map((r) => [r.g, r])), poids = {};
  m.x.forEach((x) => { const g = EXO[x.id]?.g; if (g) poids[g] = (poids[g] || 0) + x.n; });
  const tot = Object.values(poids).reduce((a, b) => a + b, 0);
  if (!tot) return null;
  const gs = Object.keys(poids).sort((a, b) => poids[b] - poids[a]).map((g) => ({ ...R[g], part: poids[g] / tot }));
  const pret = gs.filter((r) => r.pct >= PRET).reduce((a, r) => a + r.part, 0) >= PART;
  const attente = gs.reduce((a, r) => a + r.part * Math.min(FRAIS, r.h ?? FRAIS), 0);
  return { m, gs, pret, attente };
}
// Premier moment où la séance devient prête, à partir de « de »
function quandPrete(m, logs, de) {
  for (let t = de; t < de + 96 * H; t += H / 2) if (etat(m, logs, t).pret) return t;
  return de + 96 * H;
}

// Séances proposées : celles de l'utilisateur, sinon les programmes prêts
const candidats = (modeles) => (modeles.length ? modeles
  : PROGRAMMES.flatMap((p) => p.s.map((s) => ({ id: 'prog-' + s.t, t: s.t, x: s.x.map(([id, n, r, rest]) => ({ id, n, r, rest })) }))));

// Séance à conseiller entre « now » et « soir » : celle dont les muscles attendent depuis le plus longtemps.
// pret: false = rien n'est récupéré à temps, mieux vaut se reposer ; des = heure à partir de laquelle elle est prête.
export function conseil(modeles, logs, now, soir) {
  const E = candidats(modeles).map((m) => etat(m, logs, soir)).filter(Boolean);
  if (!E.length) return null;
  const faite = (m) => logs.reduce((a, s) => (s.mid === m.id || s.titre === m.t ? Math.max(a, s.t) : a), 0);
  const ok = E.filter((e) => e.pret).sort((a, b) => Math.round(b.attente - a.attente) || faite(a.m) - faite(b.m));
  if (ok.length) return { ...ok[0], des: quandPrete(ok[0].m, logs, now) };
  const next = E.map((e) => ({ ...e, des: quandPrete(e.m, logs, soir) })).sort((a, b) => a.des - b.des);
  return next[0];
}

// ---------- les mots ----------
const liste = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1]);
const phrase = (gs) => { const t = liste(gs.map((r) => GN[r.g].toLowerCase())); return t[0].toUpperCase() + t.slice(1); };
export function moment(t, now) {
  const d = new Date(t), j0 = new Date(now); j0.setHours(0, 0, 0, 0);
  const j = Math.round((new Date(d).setHours(0, 0, 0, 0) - j0) / 864e5);
  const h = `vers ${d.getHours() + (d.getMinutes() ? 1 : 0)} h`;
  return j <= 0 ? h : j === 1 ? `demain ${h}` : `${d.toLocaleDateString('fr-FR', { weekday: 'long' })} ${h}`;
}
// Pourquoi cette séance (ou pourquoi attendre)
export function raison(c, logs, now) {
  const mous = c.gs.filter((r) => r.pct < PRET), prets = c.gs.filter((r) => r.pct >= PRET).slice(0, 3);
  if (!c.pret) return `${phrase(mous.slice(0, 3))} : encore en récupération. Prochaine séance prête : ${c.m.t}, ${moment(c.des, now)}.`;
  const doux = mous.length ? ` Vas-y doucement sur ${liste(mous.map((r) => GN[r.g].toLowerCase()))}.` : '';
  if (c.des > now) {
    const R = Object.fromEntries(recup(logs, now).map((r) => [r.g, r.pct]));
    return `${phrase(prets.filter((r) => R[r.g] < PRET))} : récupération bientôt finie, à lancer ${moment(c.des, now)}.${doux}`;
  }
  const vus = prets.filter((r) => r.h != null);
  if (!vus.length) return `${phrase(prets)} : pas encore travaillés, donc tout frais.${doux}`;
  const j = Math.floor(Math.min(...vus.map((r) => r.h)) / 24);
  return `${phrase(vus)} : au repos depuis ${j < 2 ? 'près de deux' : j} jours. C'est le bon moment.${doux}`;
}
