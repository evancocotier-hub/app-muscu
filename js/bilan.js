// Bilan du mois : séances, records et évolution du poids. Calculs + rendu, affichés depuis l'Agenda.
import { store } from './store.js';
import { day, key, parse, addDays, today, monday, countWeek, GOAL, pesees, profil, kg, MOIS, JOURS, cap, esc } from './days.js';
import { e1rm, fmtKg } from './seance/coach.js';
import { EXO } from './seance/exos.js';

const s = (n) => (n > 1 ? 's' : '');
const de = (m) => (/^[aeiouéè]/.test(MOIS[m]) ? 'd’' : 'de ') + MOIS[m];
const lvOf = (n) => (n >= 7 ? 'bonne' : n >= 4 ? 'moyenne' : 'basse');
const joursDu = (y, m) => [...Array(new Date(y, m + 1, 0).getDate())].map((_, i) => new Date(y, m, i + 1));
const faites = (y, m) => joursDu(y, m).filter((d) => day(d).seance);

// Records battus dans le mois : la meilleure série du mois, comparée à tout ce qui a été fait avant.
// Un exercice découvert ce mois-ci se compare à sa première séance (la première fois n'est pas un record).
function records(y, m) {
  const t0 = +new Date(y, m, 1), t1 = +new Date(y, m + 1, 1), ref = {}, best = {};
  [...(store.get('seances') || [])].filter((L) => L.t < t1).sort((a, b) => a.t - b.t).forEach((L) => {
    const tops = {};
    L.exos.forEach((x) => x.sets.forEach((z) => {
      if (!z.ok || z.wu || !(z.kg > 0)) return;
      const v = e1rm(z.kg, z.reps); if (!tops[x.id] || v > tops[x.id].v) tops[x.id] = { v, kg: z.kg, reps: z.reps, t: L.t };
    }));
    Object.entries(tops).forEach(([id, top]) => {
      if (!ref[id] || (L.t < t0 && top.v > ref[id].v)) ref[id] = top;
      else if (L.t >= t0 && top.v > (best[id] || ref[id]).v + 0.01) best[id] = top;
    });
  });
  return Object.entries(best).map(([id, b]) => ({ n: EXO[id]?.n || (store.get('exosPerso') || []).find((e) => e.id === id)?.n || id, ...b, avant: ref[id], gain: b.v / ref[id].v - 1 }))
    .sort((a, b) => b.gain - a.gain);
}

// Poids : on part de la dernière pesée avant le mois si elle est récente, sinon de la première du mois.
function poids(y, m) {
  const a = key(new Date(y, m, 1)), b = key(new Date(y, m + 1, 0)), ps = pesees();
  const pts = ps.filter((p) => p.d >= a && p.d <= b); if (!pts.length) return null;
  const av = ps.filter((p) => p.d < a).pop();
  if (av && av.d >= key(addDays(new Date(y, m, 1), -10))) pts.unshift(av);
  return { pts, diff: Math.round((pts[pts.length - 1].kg - pts[0].kg) * 10) / 10 };
}

export function bilanMois(y, m) {
  const done = faites(y, m), t = today(), enCours = y === t.getFullYear() && m === t.getMonth();
  const logs = (store.get('seances') || []).filter((L) => { const d = new Date(L.t); return d.getFullYear() === y && d.getMonth() === m; });
  const notees = done.filter((d) => day(d).note);
  const tags = {}; done.forEach((d) => (day(d).tags || []).forEach((x) => { tags[x] = (tags[x] || 0) + 1; }));
  // semaines terminées dont le dimanche tombe dans le mois
  const sem = joursDu(y, m).filter((d) => d.getDay() === 0 && d < t);
  return {
    y, m, enCours, done, avant: faites(y, m - 1).length,
    tonnage: logs.reduce((a, L) => a + (L.tonnage || 0), 0), minutes: logs.reduce((a, L) => a + (L.duree || 0), 0),
    note: notees.length ? notees.reduce((a, d) => a + day(d).note, 0) / notees.length : 0,
    top: [...notees].sort((a, b) => day(b).note - day(a).note)[0],
    ressenti: Object.entries(tags).sort((a, b) => b[1] - a[1])[0]?.[0],
    semaines: sem.length, tenues: sem.filter((d) => countWeek(monday(d)) >= GOAL).length,
    recs: records(y, m), poids: poids(y, m),
  };
}

const signe = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + kg(Math.abs(v));
const chevron = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

// Carte résumé dans l'agenda ; rien à montrer si le mois est vide
export function carteBilan(y, m) {
  const b = bilanMois(y, m); if (!b.done.length && !b.recs.length && !b.poids) return '';
  const p = b.poids && b.poids.pts.length > 1;
  return `<button type="button" class="card bm-carte" data-bilan="${y}-${m}"><span class="ag-row"><b>Bilan ${de(m)}</b>${chevron}</span>
    <span class="bil"><span><b>${b.done.length}</b><small>séance${s(b.done.length)}</small></span><span><b>${b.recs.length}</b><small>record${s(b.recs.length)}</small></span>
    <span><b>${p ? signe(b.poids.diff) : '–'}</b><small>${p ? 'kg' : 'poids'}</small></span></span></button>`;
}

function phrase(b) {
  const n = b.done.length;
  if (!n) return b.enCours ? 'Le mois n’a pas dit son dernier mot. Une séance, et la page se remplit.' : 'Un mois sans séance notée. Ça arrive aux meilleurs, l’important c’est la suite.';
  if (b.semaines && b.tenues === b.semaines) return b.enCours ? 'Rythme tenu chaque semaine jusqu’ici. Ne touche à rien, ça marche.' : 'Rythme tenu toutes les semaines. Un mois propre, du début à la fin.';
  if (b.recs.length > 2) return 'Les barres montent, et ce n’est pas un hasard.';
  if (!b.enCours && n > b.avant && b.avant) return 'Plus régulier que le mois d’avant. C’est comme ça que ça se construit.';
  return b.enCours ? 'Le mois est encore en jeu. Chaque séance compte.' : 'Chaque séance est prise, et personne ne te la reprendra.';
}

function versObjectif(diff) {
  const p = profil(); if (!p.objectif || !p.poidsDepart || p.objectif === p.poidsDepart) return '';
  if (Math.abs(diff) < 0.2) return 'Poids stable sur la période.';
  return Math.sign(diff) === Math.sign(p.objectif - p.poidsDepart) ? `Dans le bon sens, cap sur ${kg(p.objectif)} kg.` : `À contresens de ton objectif de ${kg(p.objectif)} kg. Ça se rattrape dans l’assiette.`;
}

const dateDe = (k) => { const d = parse(k); return `${d.getDate()} ${MOIS[d.getMonth()]}`; };
function courbe(pts) {
  const W = 320, H = 110, X0 = 8, X1 = W - 8, T = 24, B = H - 22;
  const a = parse(pts[0].d), z = parse(pts[pts.length - 1].d), v = pts.map((p) => p.kg);
  const mi = Math.min(...v), e = Math.max(1, Math.max(...v) - mi);
  const xy = pts.map((p) => [X0 + (parse(p.d) - a) / (z - a) * (X1 - X0), B - (p.kg - mi) / e * (B - T)]);
  const f = xy[0], l = xy[xy.length - 1];
  return `<svg class="bm-courbe" viewBox="0 0 ${W} ${H}" role="img" aria-label="Poids : ${kg(pts[0].kg)} kg le ${dateDe(pts[0].d)}, ${kg(pts[pts.length - 1].kg)} kg le ${dateDe(pts[pts.length - 1].d)}">
    <path pathLength="1" d="${xy.map((p, i) => (i ? 'L' : 'M') + p.map((n) => n.toFixed(1)).join(',')).join('')}"/>
    ${xy.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" data-p="${i}"/>`).join('')}
    <text x="${X0}" y="${f[1] - 11}">${kg(pts[0].kg)}</text><text x="${X1}" y="${l[1] - 11}" text-anchor="end">${kg(pts[pts.length - 1].kg)}</text>
    <text class="d" x="${X0}" y="${H - 4}">${dateDe(pts[0].d)}</text><text class="d" x="${X1}" y="${H - 4}" text-anchor="end">${dateDe(pts[pts.length - 1].d)}</text></svg>`;
}

// Page complète du bilan, posée dans une fiche (card)
export function ouvrirBilan(card, y, m) {
  const b = bilanMois(y, m), n = b.done.length, ecart = n - b.avant, mp = MOIS[(m + 11) % 12];
  const compare = !b.avant ? '' : b.enCours ? `${b.avant} en ${mp}` : ecart ? `${Math.abs(ecart)} de ${ecart > 0 ? 'plus' : 'moins'} qu’en ${mp}` : `Autant qu’en ${mp}`;
  const h = Math.floor(b.minutes / 60), temps = h ? `${h} h${b.minutes % 60 ? ' ' + String(b.minutes % 60).padStart(2, '0') : ''}` : `${b.minutes} min`;
  const P = b.poids, dern = P && P.pts[P.pts.length - 1];
  const rec = (r) => `<div class="s-rec"><span>${esc(r.n)}<small>avant : ${fmtKg(r.avant.kg)} kg × ${r.avant.reps}</small></span><b>${fmtKg(r.kg)} kg × ${r.reps}</b></div>`;
  card.innerHTML = `<div class="grab"></div><div class="kicker">${b.enCours ? 'Le mois en cours' : 'Bilan du mois'}</div><h1>${cap(MOIS[m])} ${y}</h1>
    <p class="muted bm-mot">${phrase(b)}</p>
    <div class="card bm-bloc"><div class="ag-row"><h2>Séances</h2>${compare ? `<span class="muted">${compare}</span>` : ''}</div>
      <div class="bm-gros"><b>${n}</b><span>séance${s(n)}${b.semaines ? `<small>rythme tenu ${b.tenues} semaine${s(b.tenues)} sur ${b.semaines}</small>` : ''}</span></div>
      <div class="bil"><div><b>${b.tonnage ? Math.round(b.tonnage).toLocaleString('fr-FR') : '–'}</b><small>kg soulevés</small></div><div><b>${b.minutes ? temps : '–'}</b><small>d’entraînement</small></div>
        <div><b class="${b.note ? 'lv-' + lvOf(Math.round(b.note)) : ''}">${b.note ? b.note.toFixed(1).replace('.', ',') : '–'}</b><small>note moyenne</small></div></div>
      ${b.top ? `<p class="muted">Ta meilleure : ${JOURS[(b.top.getDay() + 6) % 7]} ${b.top.getDate()}, notée ${day(b.top).note}/10.${b.ressenti ? ` Ressenti le plus fréquent : ${esc(b.ressenti.toLowerCase())}.` : ''}</p>` : ''}</div>
    <div class="card bm-bloc"><div class="ag-row"><h2>Records</h2><span class="ag-goal ${b.recs.length ? 'ok' : ''}">${b.recs.length}</span></div>
      ${b.recs.length ? b.recs.slice(0, 5).map(rec).join('') + (b.recs.length > 5 ? `<div class="bm-suite" hidden>${b.recs.slice(5).map(rec).join('')}</div><button type="button" class="chip bm-plus">Voir les ${b.recs.length} records</button>` : '')
        : `<p class="muted">${b.enCours ? 'Pas encore de record ce mois-ci. Il reste du temps pour en décrocher un.' : 'Pas de record ce mois-là. Les plateaux préparent les suivants.'}</p>`}</div>
    <div class="card bm-bloc"><div class="ag-row"><h2>Poids</h2>${P ? `<span class="muted" id="bmPt">${kg(dern.kg)} kg le ${dateDe(dern.d)}</span>` : ''}</div>
      ${!P ? '<p class="muted">Aucune pesée ce mois-ci. Une par semaine suffit pour voir la tendance.</p>'
        : P.pts.length < 2 ? '<p class="muted">Une seule pesée : il en faut deux pour voir une évolution.</p>'
        : `<div class="bm-gros"><b>${signe(P.diff)}</b><span>kg<small>${versObjectif(P.diff)}</small></span></div>${courbe(P.pts)}`}</div>
    <button type="button" class="big on" data-close>Fermer</button>`;
  card.scrollTop = 0;
  const plus = card.querySelector('.bm-plus');
  if (plus) plus.onclick = () => { card.querySelector('.bm-suite').hidden = false; plus.remove(); };
  // toucher la courbe : affiche la pesée la plus proche du doigt
  const svg = card.querySelector('.bm-courbe');
  if (svg) svg.onclick = (e) => {
    const cs = [...svg.querySelectorAll('circle')], dist = (c) => { const r = c.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY); };
    const c = cs.reduce((p, q) => (dist(q) < dist(p) ? q : p)), pt = P.pts[+c.dataset.p];
    cs.forEach((x) => x.classList.toggle('on', x === c));
    card.querySelector('#bmPt').textContent = `${kg(pt.kg)} kg le ${dateDe(pt.d)}`;
  };
}
