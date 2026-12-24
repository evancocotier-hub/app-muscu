import { noelActif } from '../noel.js';
import { NOEL } from '../messages.js';
import { SANTE } from '../citations.js';
import { icons } from '../icons.js';
import { check, wheel, initWheels, chips, initChips } from '../ui.js';
import { store } from '../store.js';
import { addDays, key, today, esc } from '../days.js';
import { eauObj, eauDu, L, somm, nuit, hmin, SOBJ } from '../sante-data.js';
import { EXO, GROUPES } from '../seance/exos.js';
import { EAU, tirer } from '../messages.js';
const GN = Object.fromEntries(GROUPES);
// Récupération : un groupe travaillé il y a moins de 48 h (72 h pour les jambes) n'est pas encore prêt
function recup() {
  const now = Date.now(), last = {};
  (store.get('seances') || []).forEach((s) => s.exos.forEach((x) => { const g = EXO[x.id]?.g; if (g && (!last[g] || s.t > last[g])) last[g] = s.t; }));
  return GROUPES.map(([g, n]) => { const need = ['jambes', 'ischios', 'fessiers'].includes(g) ? 72 : 48, h = last[g] ? (now - last[g]) / 36e5 : null;
    return { g, n, h, pct: h == null ? 1 : Math.min(1, h / need), left: h == null ? 0 : Math.max(0, Math.ceil(need - h)) }; });
}
export default {
  id: 'sante', label: 'Santé', icon: icons.sante, world: ['#24414B', '#182e36', '#9FD3E0'],
  quoteZone: [44, 60],
  quotes: SANTE,
  render(el) {
    el.innerHTML = `<div class="kicker">Santé</div><h1>Ton corps aujourd'hui</h1>
      <div class="card mini water wide" id="hWater" role="button" tabindex="0" aria-label="Eau bue aujourd'hui"></div>
      <button type="button" class="card mini sleep wide" id="hSleep" aria-label="Ton sommeil"></button>
      <div class="card h-rec" id="hRec"></div>
      <div class="sheet" id="hSheet" hidden><div class="sheet-bg" data-close></div><div class="sheet-card" id="hSheetCard"></div></div>`;
    const $ = (id) => el.querySelector('#' + id);
    const notify = () => dispatchEvent(new CustomEvent('muscu:data'));
    const closeSheet = () => { const s = $('hSheet'); s.classList.remove('open'); setTimeout(() => { s.hidden = true; }, 300); };
    $('hSheet').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
    // ---------- eau : Vanvan Water ----------
    // taille de la bouteille selon la quantité bue : petite < 1 L, moyenne dès 1 L, grande dès 1,5 L
    const size = (ml) => (ml >= 1500 ? 1 : ml >= 1000 ? 0.82 : 0.66);
    let bid = 0;
    const bottle = (pct, sc, cls = '') => { const id = 'b' + (++bid), y = 84 - 72 * pct;
      return `<svg class="bottle ${cls}" viewBox="0 0 40 84" style="height:${Math.round(84 * sc)}px" aria-hidden="true"><defs><clipPath id="${id}"><path d="M14 4h12v8c0 3 8 6 8 14v50a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V26c0-8 8-11 8-14z"/></clipPath>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd8ff"/><stop offset="1" stop-color="#3a8dff"/></linearGradient></defs>
      <g clip-path="url(#${id})"><rect width="40" height="84" fill="rgba(255,255,255,.08)"/><rect x="0" y="${y}" width="40" height="84" fill="url(#${id}g)"/>
      <path class="wave" d="M-40 ${y} q10 -4 20 0 t20 0 t20 0 t20 0 t20 0 v8 h-100z" fill="#a8e6ff" opacity=".6"/></g>
      <path d="M14 4h12v8c0 3 8 6 8 14v50a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V26c0-8 8-11 8-14z" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.6"/>
      <rect x="13" y="0" width="14" height="5" rx="1.5" fill="#FF3B12"/>
      <rect x="6" y="40" width="28" height="22" fill="#10131a" opacity=".8"/><text x="20" y="49.5" text-anchor="middle" class="bl1">Vanvan</text><text x="20" y="57.5" text-anchor="middle" class="bl2">Water</text>
      <g class="drops"><circle cx="16" cy="6" r="2"/><circle cx="24" cy="6" r="1.6"/><circle cx="20" cy="5" r="1.8"/></g></svg>`; };
    function water(spill) {
      const ml = eauDu(today()), obj = eauObj(), over = Math.max(0, ml - obj);
      const b1 = bottle(Math.min(1, ml / obj), size(Math.min(ml, obj)), spill ? 'spill' : '');
      const b2 = over ? bottle(Math.min(1, over / obj), size(over), spill ? 'late' : '') : '';
      $('hWater').innerHTML = `<div class="mini-row"><div><span class="kicker">Eau · Vanvan Water</span><b>${L(ml)}</b><small>/ ${L(obj)} · touche pour l'historique</small></div><div class="bottles">${b1}${b2}</div></div>
        <div class="mbar"><span style="width:${Math.min(100, ml / obj * 100)}%;background:linear-gradient(90deg,#3a8dff,#7fd8ff)"></span></div>
        <div class="w-btns"><span data-eau="250">+ 25 cl</span><span data-eau="500">+ 50 cl</span><span data-eau="1000">+ 1 L</span><span data-eau="-250" class="minus" aria-label="Retirer 25 cl">−</span></div>`;
    }
    // phrase selon la situation : retrait, objectif franchi, déjà dépassé (vanne de plus en plus lourde), gros ajout, premier verre
    function phrase(ml, before, now, obj, retry) {
      if (ml < 0) return tirer('eau.moins', EAU.moins);
      if (before < obj && now >= obj) return tirer('eau.atteint', EAU.atteint);
      if (before >= obj) {
        // palier selon le nombre d'ajouts au-delà de l'objectif aujourd'hui : 1-2 tranquille, 3-4 moyen, ensuite moyen + lourd mélangés
        const k = 'muscu.eauOver', d = key(today()); let o; try { o = JSON.parse(localStorage.getItem(k)) || {}; } catch { o = {}; }
        const n = retry ? o.n : o.d === d ? o.n + 1 : 1; if (!retry) localStorage.setItem(k, JSON.stringify({ d, n }));
        if (n <= 2) return tirer('eau.dep1', EAU.depasse[0]);
        if (n <= 4) return tirer('eau.dep2', EAU.depasse[1]);
        return tirer('eau.dep3', [...EAU.depasse[1], ...EAU.depasse[2]]);
      }
      if (ml >= 1000) return tirer('eau.gros', noelActif() ? [...EAU.gros, ...NOEL.eau] : EAU.gros);
      if (!before) return tirer('eau.premier', noelActif() ? [...EAU.premier, ...NOEL.eau] : EAU.premier);
      return '';
    }
    function addEau(ml) {
      const e = { ...(store.get('eau') || {}) }, k = key(today()), before = e[k] || 0, obj = eauObj();
      e[k] = Math.max(0, before + ml); if (!e[k]) delete e[k]; store.set('eau', e);
      const now = e[k] || 0;
      notify(); water(before <= obj && now > obj);
      if (now !== before) {
        // jamais une phrase vue parmi les 10 dernières, toutes catégories confondues
        const rk = 'muscu.eauRecent'; let r; try { r = JSON.parse(localStorage.getItem(rk)) || []; } catch { r = []; }
        let m = phrase(ml, before, now, obj); for (let i = 0; m && r.includes(m) && i < 12; i++) m = phrase(ml, before, now, obj, true);
        if (m) { toast(m); localStorage.setItem(rk, JSON.stringify([m, ...r.filter((x) => x !== m)].slice(0, 10))); }
      }
      if ($('hSheet').classList.contains('open') && $('hSheetCard').dataset.v === 'eau') eauSheet();
    }
    // en retard : après 16 h, sous la moitié de l'objectif, une fois par jour quand on ouvre Santé
    function retard() {
      const h = new Date().getHours(), k = 'muscu.eauRetard', d = key(today());
      if (h < 16 || eauDu(today()) >= eauObj() / 2 || localStorage.getItem(k) === d) return;
      localStorage.setItem(k, d); toast(tirer('eau.retard', EAU.retard));
    }
    new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) setTimeout(retard, 600); }, { threshold: 0.6 }).observe($('hWater'));
    const toast = (m) => { document.querySelectorAll('.toast').forEach((x) => x.remove()); const d = document.createElement('div'); d.className = 'toast t-water'; d.textContent = m; document.getElementById('app').appendChild(d); setTimeout(() => d.classList.add('out'), 3600); setTimeout(() => d.remove(), 4100); };
    $('hWater').addEventListener('click', (e) => {
      const b = e.target.closest('[data-eau]'); if (b) { e.stopPropagation(); addEau(+b.dataset.eau); return; }
      eauSheet();
    });
    function hist(get, obj, fmt) {
      const days = [...Array(14)].map((_, i) => addDays(today(), -13 + i)), max = Math.max(obj, ...days.map(get)) || 1;
      return `<div class="wh">${days.map((d) => `<div><span style="height:${get(d) / max * 100}%" class="${get(d) >= obj ? 'ok' : ''}"></span><small>${'LMMJVSD'[(d.getDay() + 6) % 7]}</small></div>`).join('')}</div>`;
    }
    function eauSheet() {
      const days = [...Array(14)].map((_, i) => addDays(today(), -13 + i)), obj = eauObj();
      const done = days.filter((d) => eauDu(d) >= obj).length, avg = Math.round(days.reduce((s, d) => s + eauDu(d), 0) / 14 / 10) * 10;
      $('hSheetCard').dataset.v = 'eau';
      $('hSheetCard').innerHTML = `<div class="grab"></div><div class="kicker">Vanvan Water</div><h1>Ton hydratation</h1>
        <div class="card"><div class="ag-row"><b class="w-big">${L(eauDu(today()))}</b><span class="muted" style="margin:0">objectif ${L(obj)}</span></div>
          <div class="w-btns" style="margin-top:12px"><span data-eau="250">+ 25 cl</span><span data-eau="500">+ 50 cl</span><span data-eau="1000">+ 1 L</span><span data-eau="-250" class="minus" aria-label="Retirer 25 cl">−</span></div></div>
        <div class="card">${hist(eauDu, obj)}<p class="muted">14 derniers jours · moyenne ${L(avg)} par jour · objectif atteint ${done} jour${done > 1 ? 's' : ''}</p></div>
        <p class="ob-tip">Ton objectif : environ 35 mL par kilo de poids, plus 50 cl les jours de séance. C'est un repère, pas une règle stricte : bois davantage quand il fait chaud.</p>`;
      openSheet();
    }
    $('hSheetCard').addEventListener('click', (e) => { const b = e.target.closest('[data-eau]'); if (b) addEau(+b.dataset.eau); });
    const openSheet = () => { $('hSheet').hidden = false; requestAnimationFrame(() => $('hSheet').classList.add('open')); };

    // ---------- sommeil ----------
    function sleep() {
      const n = nuit(today()), y = nuit(addDays(today(), -1)), v = n || null;
      $('hSleep').innerHTML = `<div class="mini-top"><span class="kicker">Sommeil</span><span class="moon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></span></div>
        <div class="mini-row"><div><b>${v ? hmin(v.min) : '–'}</b><small>${v ? `cette nuit${v.n ? ` · ${v.n} réveil${v.n > 1 ? 's' : ''}` : ''}` : y ? `hier : ${hmin(y.min)}` : 'touche pour noter ta nuit'}</small></div></div>
        <div class="mbar"><span style="width:${v ? Math.min(100, v.min / SOBJ * 100) : 0}%;background:linear-gradient(90deg,#8a6bff,#c4b5ff)"></span></div>`;
    }
    function sleehSheet() {
      const v = nuit(today()) || nuit(addDays(today(), -1)) || { c: '23:00', r: '07:30', n: 0 };
      const H1 = ['20', '21', '22', '23', '00', '01', '02', '03'], H2 = ['04', '05', '06', '07', '08', '09', '10', '11', '12', '13'];
      const M = [...Array(12)].map((_, i) => String(i * 5).padStart(2, '0'));
      const days = [...Array(14)].map((_, i) => addDays(today(), -13 + i)), mins = (d) => nuit(d)?.min || 0;
      const done = days.filter((d) => nuit(d)), avg = done.length ? Math.round(done.reduce((s, d) => s + mins(d), 0) / done.length) : 0;
      $('hSheetCard').dataset.v = 'som';
      $('hSheetCard').innerHTML = `<div class="grab"></div><div class="kicker">Ta nuit</div><h1>Comment tu as dormi ?</h1>
        <div class="duo2"><div class="fld"><span>Couché à</span><div class="wheels sm">${wheel('ch', H1, v.c.split(':')[0])}<b>:</b>${wheel('cm', M, v.c.split(':')[1])}<i class="wheel-band"></i></div></div>
          <div class="fld"><span>Réveillé à</span><div class="wheels sm">${wheel('rh', H2, v.r.split(':')[0])}<b>:</b>${wheel('rm', M, v.r.split(':')[1])}<i class="wheel-band"></i></div></div></div>
        <div class="fld" style="margin-top:12px"><span>Réveils pendant la nuit</span>${chips('n', [[0, 'Aucun'], [1, '1'], [2, '2'], [3, '3'], [4, '4 ou +']], v.n || 0)}</div>
        <div class="card" style="margin-top:12px"><div class="ag-row"><span class="muted" style="margin:0">Temps de sommeil</span><b class="w-big" id="hTot"></b></div>
          <p class="muted" id="hMsg"></p></div>
        <button type="button" class="big on" id="hSave">${check} Enregistrer ma nuit</button>
        ${done.length ? `<div class="card">${hist(mins, 7 * 60).replace(/ok/g, 'ok s')}<p class="muted">14 derniers jours · moyenne ${hmin(avg)} par nuit</p></div>` : ''}
        <p class="ob-tip">On compte environ 20 minutes perdues par réveil. Un adulte a besoin de 7 à 9 h de sommeil, et c'est pendant la nuit que le muscle se répare.</p>`;
      const f = $('hSheetCard');
      initWheels(f); f.querySelector('.chips').dataset.req = '1'; initChips(f);
      const calc = () => {
        const g = (n) => f.querySelector(`[name=${n}]`).value;
        let c = +g('ch') * 60 + +g('cm'), r = +g('rh') * 60 + +g('rm'); if (c < 12 * 60) c += 24 * 60; r += 24 * 60;
        const tot = Math.max(0, r - c - (+g('n') || 0) * 20);
        $('hTot').textContent = hmin(tot);
        $('hMsg').textContent = tot < 6 * 60 ? 'Nuit courte. Ta séance risque d’être dure : vas-y mollo et couche-toi tôt ce soir.' : tot < 7 * 60 ? 'Un peu juste. Essaie de gagner 30 minutes ce soir.' : tot <= 9 * 60 ? 'Belle nuit. Tes muscles te disent merci.' : 'Grosse nuit. Ton corps en avait sûrement besoin.';
        return { c: `${g('ch')}:${g('cm')}`, r: `${g('rh')}:${g('rm')}`, n: +g('n') || 0, min: tot };
      };
      f.addEventListener('change', calc); setTimeout(calc, 80);
      $('hSave').onclick = () => { const v2 = calc(); store.set('sommeil', { ...somm(), [key(today())]: v2 }); notify(); sleep(); closeSheet(); };
      openSheet();
    }
    $('hSleep').addEventListener('click', sleehSheet);
    function rec() {
      const R = recup(), ready = R.filter((r) => r.pct >= 1), wait = R.filter((r) => r.pct < 1).sort((a, b) => a.pct - b.pct);
      $('hRec').innerHTML = `<div class="ag-row"><h2>Récupération</h2><span class="muted" style="margin:0">${ready.length} / ${R.length} prêts</span></div>
        ${wait.length ? `<div class="h-bars">${wait.map((r) => `<div class="h-bar"><span>${r.n}</span><i><b style="width:${Math.round(r.pct * 100)}%"></b></i><small>encore ${r.left} h</small></div>`).join('')}</div>` : '<p class="muted">Tout ton corps est reposé. C’est le moment de taper fort.</p>'}
        ${ready.length && wait.length ? `<p class="h-ok"><small>Prêts</small>${ready.map((r) => r.n).join(' · ')}</p>` : ''}
        <p class="ob-tip">Un muscle a besoin d’environ 48 h pour se réparer, 72 h pour les grosses jambes. Ce sont des repères : écoute aussi tes courbatures.</p>`;
    }
    addEventListener('muscu:data', () => { water(); sleep(); rec(); });
    water(); sleep(); rec();
  },
};
