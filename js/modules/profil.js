import { ACCUEIL } from '../citations.js';
import { icons } from '../icons.js';
// Une citation par jour, fixe : la même toute la journée, une autre demain
const dailyQuote = () => {
  const d = new Date(), n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) + d.getFullYear() * 7;
  const [t, who] = ACCUEIL[n % ACCUEIL.length];
  return `<figure class="q-day"><p>« ${t.split(' ').map((w, j) => `<span style="animation-delay:${0.15 + j * 0.07}s">${w}</span>`).join(' ')} »</p>${who ? `<figcaption>${who}</figcaption>` : ''}</figure>`;
};
import { soon, check, wheel, initWheels, chips, initChips, coach } from '../ui.js';
import { store } from '../store.js';
import { onboarding } from '../onboarding.js';
import { rappels } from '../rappels.js';
import { saison, noelActif, reglagesNoel, salutNoel } from '../noel.js';
import { eventsOn, addDays, JOURS, MOIS, esc, profil, pesees, addPesee, delPesee, poidsActuel, progression, kg, parse, streak, plan, planPoints, setPlan, setProfil } from '../days.js';
import { msg, AVANT, PENDANT, APRES } from '../messages.js';
import { eauObj, eauDu, L, nuit, hmin, SOBJ } from '../sante-data.js';
import { weekOf, isDone, toggle, key, today, countWeek, GOAL, level, day } from '../days.js';
const salut = () => { const h = new Date().getHours(); return h < 5 ? 'Bonne nuit' : h < 18 ? 'Bonjour' : 'Bonsoir'; };
export default {
  id: 'profil', label: 'Profil', icon: icons.profil, world: ['#E2DCCE', '#d3c9b4', '#C99A7A'],
  render(el) {
    const J = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
    el.closest('.page').classList.add('home');
    el.innerHTML = `<div class="p-top"><div class="kicker" id="pHi"></div>
        <button type="button" class="ic-btn p-dots" id="pMenu" aria-label="Menu" aria-haspopup="true"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button></div>
      <h1 id="pTitle"></h1>
      <button type="button" class="card xp" id="pXp" aria-label="Ton poids et ta progression"></button>
      <div class="q-stage" aria-hidden="true">${dailyQuote()}</div>
      <div class="card rings" id="pRings"></div>
      <div class="card cd nx" id="pCd" hidden></div>
      <div class="card wkc"><div class="ag-row"><h2>Cette semaine</h2><span class="ag-goal" id="pGoal"></span></div><div class="ag-week" id="pWeek"></div></div>
      <div class="sheet" id="pSheet" hidden><div class="sheet-bg" data-close></div><div class="sheet-card" id="pSheetCard"></div></div>`;
    const $ = (id) => el.querySelector('#' + id);


    // ---------- anneaux du jour ----------
    const RG = [
      { k: 'seance', r: 66, c: ['#FF3B12', '#FF8A6B'], lab: 'Séances', ic: '<path d="M6 9v6M18 9v6M3 11v2M21 11v2M6 12h12"/>' },
      { k: 'eau', r: 50, c: ['#3FA3B8', '#8AD6E6'], lab: 'Eau', ic: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>' },
      { k: 'som', r: 34, c: ['#B0609A', '#E3A6CF'], lab: 'Sommeil', ic: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>' },
    ];
    let ringsDrawn = false;
    function rings() {
      const n = countWeek(today()), ml = eauDu(today()), ob = eauObj(), nt = nuit(today());
      const v = { seance: Math.min(1, n / GOAL), eau: Math.min(1, ml / ob), som: nt ? Math.min(1, nt.min / SOBJ) : 0 };
      const txt = { seance: `${n} / ${GOAL}<small>cette semaine</small>`, eau: `${L(ml)}<small>sur ${L(ob)}</small>`, som: nt ? `${hmin(nt.min)}<small>cette nuit</small>` : `–<small>touche pour noter</small>` };
      const tot = Math.round((v.seance + v.eau + v.som) / 3 * 100), st = streak();
      const box = $('pRings');
      if (!ringsDrawn) {
        ringsDrawn = true;
        box.innerHTML = `<div class="rg-head"><span class="kicker">Ta journée</span>${st ? `<span class="flame"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1.5 2 2 2 2s-.5-4 1-7z"/></svg><b id="pStreak"></b></span>` : ''}</div>
          <div class="rg-body"><div class="rg-svg"><svg viewBox="0 0 160 160" aria-hidden="true"><defs>${RG.map((g) => `<linearGradient id="rg-${g.k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${g.c[0]}"/><stop offset="1" stop-color="${g.c[1]}"/></linearGradient>`).join('')}</defs>
            ${RG.map((g) => { const C = 2 * Math.PI * g.r; return `<circle cx="80" cy="80" r="${g.r}" class="rg-tr" style="stroke:${g.c[0]}"/><circle cx="80" cy="80" r="${g.r}" class="rg-arc" data-k="${g.k}" stroke="url(#rg-${g.k})" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="--c:${g.c[0]}"/>`; }).join('')}</svg>
            <div class="rg-mid"><b id="pTot">0</b><i>%</i></div></div>
          <div class="rg-leg">${RG.map((g) => `<button type="button" class="rg-row" data-r="${g.k}"><span class="rg-ic" style="color:${g.c[1]};background:color-mix(in srgb,${g.c[0]} 18%,transparent)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${g.ic}</svg></span><span class="rg-t"><span class="rg-l">${g.lab}</span><b data-v="${g.k}"></b></span></button>`).join('')}</div></div>`;
      }
      if (st && box.querySelector('#pStreak')) box.querySelector('#pStreak').textContent = `${st} sem.`;
      RG.forEach((g) => { box.querySelector(`[data-v="${g.k}"]`).innerHTML = txt[g.k]; });
      requestAnimationFrame(() => setTimeout(() => {
        RG.forEach((g, i) => { const a = box.querySelector(`.rg-arc[data-k="${g.k}"]`), C = 2 * Math.PI * g.r;
          a.style.transitionDelay = `${i * 0.12}s`; a.style.strokeDashoffset = C * (1 - Math.max(v[g.k], 0.001)); a.classList.toggle('full', v[g.k] >= 1); });
        countUp($('pTot'), tot);
      }, 80));
    }
    // Les chiffres montent jusqu'à leur valeur (une fois par ouverture de l'app)
    let rolled = false;
    function rollUp(root) {
      if (rolled) return; rolled = true;
      root.querySelectorAll('.cu').forEach((el) => {
        const to = +el.dataset.to, dec = +el.dataset.dec, t0 = performance.now(), from = dec ? to * 0.82 : 0;
        if (!to) return;
        const f = (t) => { const k = Math.min(1, (t - t0) / 1200), e = 1 - Math.pow(1 - k, 3);
          el.textContent = (from + (to - from) * e).toFixed(dec).replace('.', ','); if (k < 1) requestAnimationFrame(f); };
        requestAnimationFrame(f);
      });
    }
    let totNow = 0;
    function countUp(el, to) {
      const from = totNow, t0 = performance.now(); totNow = to;
      const f = (t) => { const k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    }

    function head() {
      const p = profil(), pct = progression(), cur = poidsActuel();
      const lvl = pct >= 1 ? 10 : 1 + Math.floor(pct * 9);
      $('pHi').textContent = `${salutNoel() || salut()}${p.prenom ? ' ' + p.prenom : ''}`;
      $('pTitle').textContent = !p.objectif ? 'Ton objectif t’attend' : pct >= 1 ? 'Objectif atteint. Respect.' : `Niveau ${lvl} · En route vers ${kg(p.objectif).replace(',0', '')} kg`;
      const ps = pesees(), wk = ps.filter((x) => parse(x.d) >= addDays(today(), -7));
      const trend = wk.length > 1 ? wk[wk.length - 1].kg - wk[0].kg : null;
      $('pXp').innerHTML = `<div class="row"><span>Poids actuel <b class="cu" data-to="${cur || 0}" data-dec="1">${kg(cur)}</b> kg</span><span>Objectif <b class="cu" data-to="${p.objectif || 0}" data-dec="1">${kg(p.objectif)}</b> kg</span></div>
        <div class="bar"><span style="width:0"></span>${[...Array(9)].map((_, i) => `<i style="left:${(i + 1) * 10}%"></i>`).join('')}</div>
        <div class="xp-foot"><span>${p.objectif ? `<b class="cu" data-to="${Math.round(pct * 100)}" data-dec="0">${Math.round(pct * 100)}</b> % du chemin` : 'Renseigne ton objectif'}</span>
        <span>${trend != null && Math.abs(trend) >= 0.1 ? `${trend > 0 ? '+' : '−'}${kg(Math.abs(trend))} kg cette semaine` : 'Touche pour te peser'}</span></div>`;
      rollUp($('pXp'));
      requestAnimationFrame(() => setTimeout(() => { $('pXp').querySelector('.bar span').style.width = `${Math.max(2, pct * 100)}%`; }, 60));
    }
    const wk = () => {
      const t = today(), n = countWeek(t);
      $('pGoal').textContent = `${n} / ${GOAL}`;
      $('pGoal').classList.toggle('ok', n >= GOAL);
      $('pWeek').innerHTML = weekOf(t).map((d, i) => `<button type="button" class="wd lv-${level(d) || 'none'} ${key(d) === key(t) ? 'today' : ''} ${d > t ? 'future' : ''}" data-d="${key(d)}"><span>${J[i]}</span><i>${isDone(d) ? (day(d).note || check) : d.getDate()}</i></button>`).join('');
    };
    $('pWeek').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) toggle(parse(b.dataset.d)); });

    // ---------- fiche poids : courbe, projection, pesée ----------
    // eau et sommeil : page Santé (sante.js)

    let range = 'objectif', when = 0;
    function chart(svg) {
      const p = profil(), ps = pesees(), W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
      const t = today();
      let x0, x1;
      if (range === 'annee') { x0 = new Date(t.getFullYear(), 0, 1); x1 = new Date(t.getFullYear(), 11, 31); }
      else { x0 = p.debut ? parse(p.debut) : (ps[0] ? parse(ps[0].d) : t); x1 = new Date(x0); x1.setMonth(x1.getMonth() + (p.delai || 8)); if (ps.length && parse(ps[ps.length - 1].d) > x1) x1 = parse(ps[ps.length - 1].d); }
      const pp = planPoints();
      if (range !== 'annee' && pp.length && pp[pp.length - 1][0] > x1) x1 = pp[pp.length - 1][0];
      const vals = [...ps.map((x) => x.kg), ...pp.map((x) => x[1]), p.objectif, p.poidsDepart].filter((v) => v != null);
      if (!vals.length) { svg.innerHTML = ''; return; }
      let y0 = Math.min(...vals) - 1, y1 = Math.max(...vals) + 1;
      const L = 34, R = 10, T = 14, B = 24;
      const X = (d) => L + (d - x0) / (x1 - x0 || 1) * (W - L - R), Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
      let g = '';
      const step = Math.max(1, Math.round((y1 - y0) / 4));
      for (let v = Math.ceil(y0); v <= y1; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
      const months = []; for (let d = new Date(x0.getFullYear(), x0.getMonth() + 1, 1); d <= x1; d.setMonth(d.getMonth() + 1)) months.push(new Date(d));
      const every = Math.ceil(months.length / (W < 360 ? 4 : 6));
      months.forEach((d, i) => { if (i % every === 0) g += `<text x="${X(d)}" y="${H - 6}" text-anchor="middle">${MOIS[d.getMonth()].slice(0, 3)}</text>`; });
      if (p.objectif) g += `<line x1="${L}" x2="${W - R}" y1="${Y(p.objectif)}" y2="${Y(p.objectif)}" class="goal"/><text x="${W - R}" y="${Y(p.objectif) - 6}" text-anchor="end" class="goal-t">Objectif ${kg(p.objectif)}</text>`;
      if (p.objectif && p.poidsDepart && p.debut) { const a = parse(p.debut), b = new Date(a); b.setMonth(b.getMonth() + (p.delai || 8)); g += `<line x1="${X(a)}" y1="${Y(p.poidsDepart)}" x2="${X(b)}" y2="${Y(p.objectif)}" class="ideal"/>`; }
      if (pp.length && p.plan) g += `<path class="plan" d="${pp.map(([d, v], i) => `${i ? 'L' : 'M'}${X(d).toFixed(1)},${Y(v).toFixed(1)}`).join('')}"/>${pp.slice(1).map(([d, v]) => `<circle class="pl" cx="${X(d)}" cy="${Y(v)}" r="2.5"/>`).join('')}`;
      const pts = ps.filter((x) => parse(x.d) >= x0 && parse(x.d) <= x1);
      // moyenne glissante sur 7 jours
      const avg = pts.map((x) => { const d = parse(x.d), w = ps.filter((y) => { const e = parse(y.d); return e <= d && e > addDays(d, -7); }); return [d, w.reduce((s, y) => s + y.kg, 0) / w.length]; });
      g += pts.map((x) => `<circle cx="${X(parse(x.d))}" cy="${Y(x.kg)}" r="2.6"/>`).join('');
      if (avg.length > 1) g += `<path class="avg" d="${avg.map(([d, v], i) => `${i ? 'L' : 'M'}${X(d).toFixed(1)},${Y(v).toFixed(1)}`).join('')}"/>`;
      if (t >= x0 && t <= x1) g += `<line x1="${X(t)}" x2="${X(t)}" y1="${T}" y2="${H - B}" class="nowl"/>`;
      svg.innerHTML = g;
    }
    function projection() {
      const p = profil(), ps = pesees(); if (!p.objectif || ps.length < 2) return 'Pèse-toi régulièrement : dès quelques pesées, je te dis si tu es dans les temps.';
      const last = parse(ps[ps.length - 1].d), recent = ps.filter((x) => parse(x.d) >= addDays(last, -28));
      if (recent.length < 2 || (parse(recent[recent.length - 1].d) - parse(recent[0].d)) < 6 * 864e5) return 'Encore quelques jours de pesées et ta projection s’affichera ici.';
      const xs = recent.map((x) => (parse(x.d) - last) / 864e5), ys = recent.map((x) => x.kg), n = xs.length;
      const mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
      const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / (xs.reduce((s, x) => s + (x - mx) ** 2, 0) || 1);
      const perWeek = slope * 7, left = p.objectif - poidsActuel();
      const fin = parse(p.debut || ps[0].d); fin.setMonth(fin.getMonth() + (p.delai || 8));
      const need = left / Math.max(1, (fin - today()) / 6048e5);
      if (Math.abs(left) < 0.2) return 'Tu y es. Objectif atteint, il est temps d’en fixer un nouveau.';
      if (Math.sign(perWeek) !== Math.sign(left) || Math.abs(perWeek) < 0.02) return `Ces dernières semaines, ton poids ne va pas encore dans le bon sens. Il te faudrait environ ${left > 0 ? '+' : '−'}${kg(Math.abs(need))} kg par semaine pour tenir ta date.`;
      const eta = addDays(today(), Math.round(left / perWeek * 7)), ok = eta <= fin;
      return `À ton rythme actuel (${perWeek > 0 ? '+' : '−'}${kg(Math.abs(perWeek))} kg par semaine), tu atteins ${kg(p.objectif)} kg vers ${MOIS[eta.getMonth()]} ${eta.getFullYear()}. ${ok ? 'Tu es dans les temps.' : `C'est un peu après ta date (${MOIS[fin.getMonth()]} ${fin.getFullYear()}) : vise ${left > 0 ? '+' : '−'}${kg(Math.abs(need))} kg par semaine.`}`;
    }
    function planSummary() {
      const p = profil(), pp = planPoints(); if (!pp.length) return '';
      const end = pp[pp.length - 1], now = poidsActuel(), d = today();
      const due = pp.filter(([x]) => x <= d).pop() || pp[0], ahead = now != null ? now - due[1] : 0;
      return `<div class="ag-row"><h2>${p.plan ? 'Mon plan' : 'Crée ton plan'}</h2><span class="chip add">${p.plan ? 'Modifier' : 'Créer'}</span></div>
        <p class="muted">${p.plan ? `${pp.length - 1} mois pour arriver à ${kg(end[1])} kg en ${MOIS[end[0].getMonth()]} ${end[0].getFullYear()}. ${Math.abs(ahead) >= 0.2 ? (ahead * Math.sign(p.objectif - p.poidsDepart) > 0 ? `Tu as ${kg(Math.abs(ahead))} kg d’avance sur ton plan.` : `Tu as ${kg(Math.abs(ahead))} kg de retard sur ton plan.`) : 'Tu es pile sur ton plan.'}`
          : 'Décide toi-même combien prendre chaque mois, et la durée. Ton plan s’affichera sur la courbe.'}</p>`;
    }
    let draft = null;
    function planEditor() {
      const p = profil(); if (!draft) draft = [...plan().gains];
      const d0 = parse(p.debut); let w = p.poidsDepart;
      const total = Math.round(draft.reduce((a, b) => a + b, 0) * 10) / 10, fin = Math.round((p.poidsDepart + total) * 10) / 10;
      const gap = Math.round((p.objectif - fin) * 10) / 10;
      $('pSheetCard').innerHTML = `<div class="grab"></div><button type="button" class="ag-back" data-backw><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Ton poids</button>
        <h1>Mon plan</h1>
        <div class="card"><div class="ag-row"><h2>Durée</h2><div class="stepper"><button type="button" data-dur="-1" aria-label="Un mois de moins">−</button><b>${draft.length} mois</b><button type="button" data-dur="1" aria-label="Un mois de plus">+</button></div></div>
          <div class="ag-row" style="margin-top:12px"><span class="muted" style="margin:0">Arrivée : <b class="${Math.abs(gap) < 0.05 ? 'okc' : ''}">${kg(fin)} kg</b> · objectif ${kg(p.objectif)} kg</span>
          <button type="button" class="chip" data-even>Répartir</button></div>
          <p class="muted">${Math.abs(gap) < 0.05 ? 'Ton plan arrive pile sur ton objectif.' : gap > 0 ? `Il manque ${kg(gap)} kg pour atteindre ton objectif.` : `Tu dépasses ton objectif de ${kg(-gap)} kg.`}</p></div>
        <div class="months">${draft.map((g, i) => { const d = new Date(d0); d.setMonth(d.getMonth() + i); w += g; return `<div class="mrow">
          <span><b>${cap(MOIS[d.getMonth()])}</b><small>${d.getFullYear()} · ${kg(w)} kg</small></span>
          <div class="stepper"><button type="button" data-g="${i}" data-s="-0.5" aria-label="Moins">−</button><b class="${g > 0 ? 'up' : g < 0 ? 'down' : ''}">${g > 0 ? '+' : g < 0 ? '−' : ''}${kg(Math.abs(g))}</b><button type="button" data-g="${i}" data-s="0.5" aria-label="Plus">+</button></div></div>`; }).join('')}</div>
        <p class="ob-tip">Par pas de 0,5 kg. Prévois des mois plus calmes : vacances, été, reprise après une pause.</p>
        <button type="button" class="big on" data-psave>${check} Enregistrer mon plan</button>
        ${p.plan ? '<button type="button" class="del" data-pdel>Supprimer mon plan</button>' : ''}`;
    }
    const cap = (s) => s[0].toUpperCase() + s.slice(1);
    function sheet() {
      const cur = poidsActuel() || 65, ps = pesees().slice(-8).reverse();
      const rng = (a, b) => { const r = []; for (let v = a; v <= b; v++) r.push(String(v)); return r; };
      $('pSheetCard').innerHTML = `<div class="grab"></div><div class="kicker">Ta progression</div><h1>Ton poids</h1>
        <div class="seg two">${[['objectif', 'Mon objectif'], ['annee', 'Cette année']].map(([v, l]) => `<button type="button" data-range="${v}" class="${range === v ? 'on' : ''}">${l}</button>`).join('')}<i style="transform:translateX(${range === 'annee' ? 100 : 0}%)"></i></div>
        <div class="card chart"><svg id="pChart"></svg>
          <div class="legend"><span><i style="background:#fff"></i>Pesées</span><span><i style="background:var(--a)"></i>Moyenne 7 jours</span>${profil().plan ? '<span><i style="background:#B9A6FF"></i>Mon plan</span>' : '<span><i class="dash"></i>Trajectoire régulière</span>'}</div></div>
        <p class="proj">${esc(projection())}</p>
        <button type="button" class="card plan-cta" data-plan>${planSummary()}</button>
        <h2 style="margin:18px 0 8px">Nouvelle pesée</h2>
        <div class="tags" id="pWhen">${['Aujourd’hui', 'Hier', 'Avant-hier'].map((l, i) => `<button type="button" data-when="${i}" class="${when === i ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="wheels" style="margin-top:10px">${wheel('wk', rng(40, 150), String(Math.floor(cur)))}<b>,</b>${wheel('wd', rng(0, 9), String(Math.round(cur * 10) % 10))}<span class="unit">kg</span><i class="wheel-band"></i></div>
        <p class="ob-tip">Le plus fiable : le matin au réveil, après être passé aux toilettes, avant de manger ou boire.</p>
        <button type="button" class="big on" id="pSave">${check} Enregistrer ma pesée</button>
        ${ps.length ? `<h2 style="margin:18px 0 8px">Dernières pesées</h2><div class="hist">${ps.map((x) => `<div><span>${parse(x.d).getDate()} ${MOIS[parse(x.d).getMonth()]}</span><b>${kg(x.kg)} kg</b><button type="button" data-del="${x.d}" aria-label="Supprimer">×</button></div>`).join('')}</div>` : ''}`;
      initWheels($('pSheetCard'));
      const svg = $('pChart'); const cro = new ResizeObserver(() => chart(svg)); cro.observe(svg);
      $('pSheet').hidden = false; requestAnimationFrame(() => $('pSheet').classList.add('open'));
    }
    const closeSheet = () => { const s = $('pSheet'); s.classList.remove('open'); setTimeout(() => { s.hidden = true; }, 300); };
    $('pXp').addEventListener('click', () => { when = 0; sheet(); });
    $('pSheet').addEventListener('click', (e) => {
      const b = e.target.closest('button,[data-close]'); if (!b) return;
      if (b.dataset.close !== undefined) return closeSheet();
      if (b.dataset.range) { range = b.dataset.range; return sheet(); }
      if (b.dataset.plan !== undefined) { draft = null; return planEditor(); }
      if (b.dataset.backw !== undefined) { draft = null; return sheet(); }
      if (b.dataset.dur) { const n = draft.length + +b.dataset.dur; if (n >= 1 && n <= 24) { if (n > draft.length) draft.push(0); else draft.pop(); } return planEditor(); }
      if (b.dataset.even !== undefined) { const p = profil(), e = Math.round((p.objectif - p.poidsDepart) / draft.length * 2) / 2; draft = draft.map(() => e); const rest = Math.round((p.objectif - p.poidsDepart - e * draft.length) * 10) / 10; draft[draft.length - 1] = Math.round((e + rest) * 10) / 10; return planEditor(); }
      if (b.dataset.g) { const i = +b.dataset.g; draft[i] = Math.round((draft[i] + +b.dataset.s) * 10) / 10; return planEditor(); }
      if (b.dataset.psave !== undefined) { setPlan(draft); draft = null; return sheet(); }
      if (b.dataset.pdel !== undefined) { setPlan(null); draft = null; return sheet(); }
      if (b.dataset.when) { when = +b.dataset.when; $('pWhen').querySelectorAll('button').forEach((x, i) => x.classList.toggle('on', i === when)); return; }
      if (b.dataset.del) { delPesee(b.dataset.del); return sheet(); }
      if (b.id === 'pSave') {
        const f = $('pSheetCard'), v = +f.querySelector('[name=wk]').value + f.querySelector('[name=wd]').value / 10;
        const before = progression();
        addPesee(addDays(today(), -when), v); closeSheet();
        const after = progression(), lv = (x) => (x >= 1 ? 10 : 1 + Math.floor(x * 9));
        if (lv(after) > lv(before)) setTimeout(() => coach(lv(after) === 10 ? 'Objectif atteint' : `Niveau ${lv(after)} débloqué`, [lv(after) === 10 ? 'Tu l’as fait. Tout ce travail paie enfin. Prends une seconde pour en être fier.' : 'Ta barre avance. Continue comme ça, la régularité fait tout.'], 'Merci coach'), 400);
      }
    });
    // ---------- menu trois points ----------
    async function exporter() {
      const json = store.exportJSON();
      let ok = false;
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = `muscu-sauvegarde-${key(today())}.json`; document.body.appendChild(a); a.click(); a.remove(); ok = true; } catch {}
      try { await navigator.clipboard.writeText(json); ok = true; } catch {}
      coach('Sauvegarde', ok ? ['Une copie de toutes tes données vient d’être créée (téléchargée, et copiée dans ton presse-papiers). Range-la dans tes notes ou envoie-la-toi par mail : avec elle, tu récupères tout en cas de souci.']
        : ['Ce navigateur bloque la sauvegarde ici. Une fois l’app installée sur ton iPhone, elle fonctionnera normalement.'], 'Compris');
    }
    function restaurer() {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
      inp.onchange = async () => {
        try { const d = JSON.parse(await inp.files[0].text()); if (!d || typeof d !== 'object' || !('jours' in d || 'profil' in d)) throw 0;
          Object.entries(d).forEach(([k, v]) => store.set(k, v)); dispatchEvent(new CustomEvent('muscu:data'));
          coach('Sauvegarde restaurée', ['Toutes tes données sont de retour.'], 'Super');
        } catch { coach('Fichier non reconnu', ['Ce fichier n’est pas une sauvegarde de l’app.'], 'D’accord'); }
      };
      inp.click();
    }
    function menu() {
      const m = document.createElement('div'); m.className = 'pmenu';
      const items = [['profil', 'Mon profil', 'Prénom, taille, objectif, rythme'], ['plan', 'Mon plan de poids', 'Ton gain mois par mois'],
        ['rappels', 'Mes rappels', 'Séance, eau, créatine'],
        ...(saison() ? [['noel', 'Ambiance de Noël', noelActif() ? 'Activée : neige, guirlande, secousse' : 'Coupée']] : []),
        ['save', 'Sauvegarder mes données', 'Une copie à garder en lieu sûr'], ['restore', 'Restaurer une sauvegarde', 'Récupérer tes données'],
        ['reset', 'Tout effacer', 'Repartir de zéro']];
      m.innerHTML = `<div class="pmenu-bg"></div><div class="pmenu-card" role="menu">${items.map(([k, l, d]) => `<button type="button" role="menuitem" data-m="${k}" class="${k === 'reset' ? 'danger' : ''}"><b>${l}</b><small>${d}</small></button>`).join('')}</div>`;
      document.getElementById('app').appendChild(m); requestAnimationFrame(() => m.classList.add('open'));
      const close = () => { m.classList.remove('open'); setTimeout(() => m.remove(), 250); };
      m.addEventListener('click', (e) => {
        const b = e.target.closest('[data-m]'); close(); if (!b) return;
        const k = b.dataset.m;
        if (k === 'profil') onboarding({ edit: true });
        if (k === 'plan') { sheet(); draft = null; planEditor(); }
        if (k === 'rappels') rappels();
        if (k === 'noel') reglagesNoel();
        if (k === 'save') exporter();
        if (k === 'restore') restaurer();
        if (k === 'reset') resetAsk();
      });
    }
    function resetAsk() {
      const m = document.createElement('div'); m.className = 'coach';
      m.innerHTML = `<div class="coach-bg"></div><div class="coach-card"><h2>Tout effacer ?</h2><p>Ton profil, tes pesées, ton agenda et tes séances seront supprimés de ce téléphone. Fais une sauvegarde avant si tu veux pouvoir revenir en arrière.</p>
        <button type="button" class="big danger-b" data-yes>Oui, tout effacer</button><button type="button" class="ob-skip" style="width:100%" data-no>Annuler</button></div>`;
      document.getElementById('app').appendChild(m); requestAnimationFrame(() => m.classList.add('open'));
      m.addEventListener('click', (e) => {
        if (e.target.closest('[data-yes]')) { try { localStorage.removeItem('muscu.v1'); } catch {} location.reload(); return; }
        if (e.target.closest('[data-no],.coach-bg')) { m.classList.remove('open'); setTimeout(() => m.remove(), 300); }
      });
    }
    $('pMenu').addEventListener('click', menu);
    addEventListener('muscu:data', () => { wk(); head(); rings(); });
    wk(); head(); rings();
    $('pRings').addEventListener('click', (e) => { const r = e.target.closest('[data-r]'); if (!r) return; if (r.dataset.r === 'eau' || r.dataset.r === 'som') dispatchEvent(new CustomEvent('muscu:go', { detail: 'sante' })); else document.getElementById('pWeek')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    if (!profil().done) setTimeout(() => onboarding(), 300);
    // Compte à rebours de la séance du jour
    const cd = el.querySelector('#pCd'); let state = '', line = '';
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const now = new Date(), t0 = new Date(now); t0.setHours(0, 0, 0, 0);
      const s = eventsOn(t0).filter((e) => e.type === 'seance').map((e) => {
        const [h, m] = e.h.split(':').map(Number), at = new Date(t0); at.setHours(h, m, 0, 0);
        return { e, at, end: new Date(+at + (+e.dur || 60) * 6e4) };
      }).find((x) => x.end > now || now - x.end < 2 * 36e5);
      let st = '', html = '';
      if (s && now < s.at) {
        const r = Math.floor((s.at - now) / 1000);
        st = 'avant';
        html = `<div class="kicker">Aujourd'hui · ${esc(s.e.h)}</div><div class="cd-row"><b>${esc(s.e.t || 'Séance')}</b><span>dans</span></div>
          <div class="cd-time">${pad(Math.floor(r / 3600))}<i>h</i> ${pad(Math.floor(r / 60) % 60)}<i>min</i> <em>${pad(r % 60)}</em><i>s</i></div>`;
      } else if (s && now < s.end) { st = 'pendant'; html = `<div class="kicker">En ce moment</div><div class="cd-row"><b>${esc(s.e.t || 'Séance')}</b></div>`; }
      else if (s) { st = 'apres'; html = `<div class="kicker">Séance du jour</div><div class="cd-row"><b>${esc(s.e.t || 'Séance')}</b><span>terminée</span></div>`; }
      if (st !== state) { state = st; line = st && st !== 'next' ? msg({ avant: AVANT, pendant: PENDANT, apres: APRES }[st]) : ''; }
      if (!st) {
        for (let i = 1; i <= 7 && !st; i++) {
          const d = addDays(t0, i), e = eventsOn(d).filter((x) => x.type === 'seance').sort((a, b) => a.h.localeCompare(b.h))[0];
          if (e) { st = 'next'; html = `<div class="kicker">Prochaine séance</div><div class="cd-row"><b>${esc(e.t || 'Séance')}</b><span>${i === 1 ? 'demain' : JOURS[(d.getDay() + 6) % 7].toLowerCase()} à ${esc(e.h)}</span></div>`; }
        }
      }
      cd.hidden = !st;
      if (st) cd.innerHTML = html + (line ? `<p class="cd-msg">${esc(line)}</p>` : '');
    };
    tick(); setInterval(tick, 1000); addEventListener('muscu:data', tick);
  },
};
