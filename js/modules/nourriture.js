import { noelActif } from '../noel.js';
import { NOEL } from '../messages.js';
import { NOURRITURE } from '../citations.js';
import { icons } from '../icons.js';
import { check } from '../ui.js';
import { store } from '../store.js';
import { key, today, addDays, esc, profil, poidsActuel, weekOf, eventsOn, saveEvent, isDone } from '../days.js';
import { ALIMENTS, AL, CATS } from '../nourriture/aliments.js';

// ---------- données ----------
const SLOTS = [['pdj', 'Petit-déjeuner', 0.25, '07:30'], ['dej', 'Déjeuner', 0.3, '12:30'], ['gout', 'Goûter', 0.15, '16:30'], ['din', 'Dîner', 0.3, '20:00'], ['extra', 'En plus', 0, '']];
const SN = Object.fromEntries(SLOTS.map((s) => [s[0], s[1]]));
const LIEUX = [['maison', 'Maison'], ['dehors', 'Dehors'], ['ff', 'Fast-food']];
const food = () => store.get('food') || {};
const dayOf = (d) => food()[key(d)] || {};
const setDay = (d, v) => { store.set('food', { ...food(), [key(d)]: v }); changed(); };
const perso = () => store.get('alimentsPerso') || {};
const plats = () => store.get('plats') || [];
const crea = () => store.get('creatine') || {};
const changed = () => dispatchEvent(new CustomEvent('muscu:data'));
const getF = (id) => AL[id] || perso()[id];
const nut = (it) => { const f = getF(it.f); const k = it.g / 100; return f ? { kcal: f.kcal * k, p: f.p * k, g: f.g * k, l: f.l * k } : { kcal: 0, p: 0, g: 0, l: 0 }; };
const sum = (items) => items.reduce((a, it) => { const n = nut(it); return { kcal: a.kcal + n.kcal, p: a.p + n.p, g: a.g + n.g, l: a.l + n.l }; }, { kcal: 0, p: 0, g: 0, l: 0 });
const dayItems = (d) => SLOTS.flatMap(([s]) => (dayOf(d)[s]?.items || []));
const r0 = (v) => Math.round(v).toLocaleString('fr-FR');
const fmtG = (g) => g >= 1000 ? `${(g / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} kg` : `${Math.round(g)} g`;
const fmtL = (v) => v >= 1000 ? `${(v / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} L` : `${Math.round(v)} ml`;
const fmtQ = (f, v) => f?.liq ? fmtL(v) : fmtG(v); // quantité en ml pour les liquides
const u100 = (f) => f?.liq ? '100 ml' : '100 g';

// Besoins : Mifflin-St Jeor, activité selon le nombre de séances, + 300 kcal pour prendre du muscle
export function besoins() {
  const p = profil(), w = poidsActuel() || 70, h = p.taille || 178, a = p.age || 25, r = p.rythme || 3;
  const bmr = 10 * w + 6.25 * h - 5 * a + 5, act = r <= 1 ? 1.35 : r === 2 ? 1.45 : r === 3 ? 1.55 : r === 4 ? 1.65 : 1.75;
  const but = p.objectif > w + 0.5 ? 'prise' : p.objectif < w - 0.5 ? 'perte' : 'maintien';
  const kcal = Math.round((bmr * act + (but === 'prise' ? 300 : but === 'perte' ? -400 : 0)) / 50) * 50;
  const prot = Math.round(w * (but === 'perte' ? 2 : 1.8)), lip = Math.round(w * 1), glu = Math.round((kcal - prot * 4 - lip * 9) / 4);
  return { kcal, prot, lip, glu, but, w, bmr: Math.round(bmr), act };
}

// ---------- feuille (bas d'écran) ----------
let sheetEl;
function sheet(html, keep = false) {
  if (!sheetEl) {
    sheetEl = document.createElement('div'); sheetEl.className = 'sheet n-sheet'; sheetEl.hidden = true;
    sheetEl.innerHTML = '<div class="sheet-bg"></div><div class="sheet-card"></div>';
    document.getElementById('app').appendChild(sheetEl);
    sheetEl.querySelector('.sheet-bg').addEventListener('click', closeSheet);
  }
  const card = sheetEl.querySelector('.sheet-card'), y = card.scrollTop;
  card.className = 'sheet-card tall'; card.innerHTML = '<div class="grab"></div>' + html; card.scrollTop = keep ? y : 0;
  card.onclick = null;
  if (sheetEl.hidden) { sheetEl.hidden = false; requestAnimationFrame(() => sheetEl.classList.add('open')); }
  return card;
}
function closeSheet() { stopScan(); if (!sheetEl) return; sheetEl.classList.remove('open'); setTimeout(() => { sheetEl.hidden = true; }, 380); }
const back = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const CI = Object.fromEntries(CATS.map(([c, , d]) => [c, d]));
const toast = (m) => { document.querySelectorAll('.toast').forEach((x) => x.remove()); const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.getElementById('app').appendChild(d); setTimeout(() => d.classList.add('out'), 2600); setTimeout(() => d.remove(), 3100); };

// ---------- ajouter un aliment ----------
const recents = () => store.get('foodRecents') || [];
function addItem(slot, f, g, d = today()) {
  const v = { ...dayOf(d) }, m = { ...(v[slot] || {}) };
  m.items = [...(m.items || []), { f, g }]; v[slot] = m; setDay(d, v);
  store.set('foodRecents', [f, ...recents().filter((x) => x !== f)].slice(0, 10));
}
function pickSlot() { const h = new Date().getHours(); return h < 11 ? 'pdj' : h < 15 ? 'dej' : h < 18 ? 'gout' : 'din'; }

function adder(slot, view = { s: 'home' }) {
  const B = besoins(), share = SLOTS.find((s) => s[0] === slot)[2];
  if (view.s === 'home') {
    const pl = plats(), rc = recents().map(getF).filter(Boolean);
    const card = sheet(`<div class="kicker">Ajouter au ${SN[slot].toLowerCase()}</div><h1>Qu'est-ce que tu manges ?</h1>
      <button class="n-scanbtn" data-scan>${ic('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 8v8M11 8v8M14 8v8M17 8v8"/>')}<span><b>Scanner un produit</b><small>Code-barres : qualité, protéines, quantité conseillée</small></span></button>
      ${pl.length ? `<h2 class="n-h2">Mes plats</h2><div class="n-plats">${pl.map((p) => { const t = sum(p.items); return `<button data-plat="${p.id}"><b>${esc(p.n)}</b><small>${r0(t.kcal)} kcal · ${r0(t.p)} g prot.</small></button>`; }).join('')}</div>` : ''}
      ${rc.length ? `<h2 class="n-h2">Récents</h2><div class="n-chips">${rc.map((f) => `<button class="chip" data-food="${f.id}">${esc(f.n)}</button>`).join('')}</div>` : ''}
      <h2 class="n-h2">Par catégorie</h2><div class="n-cats">${CATS.map(([c, n, d]) => `<button data-cat="${c}">${ic(d)}<span>${n}</span></button>`).join('')}</div>`);
    card.onclick = (e) => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.scan !== undefined) return scanner(slot);
      if (t.dataset.cat) return adder(slot, { s: 'cat', c: t.dataset.cat });
      if (t.dataset.food) return adder(slot, { s: 'por', f: t.dataset.food, from: view });
      if (t.dataset.plat) { const p = plats().find((x) => x.id === t.dataset.plat); p.items.forEach((it) => addItem(slot, it.f, it.g)); closeSheet(); toast(`${p.n} ajouté.`); }
    };
    return;
  }
  if (view.s === 'cat') {
    const L = ALIMENTS.filter((a) => a.c === view.c), cn = CATS.find((c) => c[0] === view.c)[1];
    const card = sheet(`<button class="s-back" data-back>${back} Retour</button><div class="kicker">${SN[slot]}</div><h1>${cn}</h1>
      <div class="n-list">${L.map((a) => `<button data-food="${a.id}"><span>${esc(a.n)}</span><small>${r0(a.p)} g prot. · ${r0(a.kcal)} kcal <i>/ ${u100(a)}</i></small></button>`).join('')}</div>`);
    card.onclick = (e) => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.back !== undefined) return adder(slot); if (t.dataset.food) adder(slot, { s: 'por', f: t.dataset.food, from: view }); };
    return;
  }
  if (view.s === 'por') {
    const f = getF(view.f); let g = view.g || f.por[0][1];
    const need = share ? B.prot * share : 0;
    const draw = () => {
      const n = nut({ f: f.id, g }), q = qualite(f);
      const card = sheet(`<button class="s-back" data-back>${back} Retour</button><div class="kicker">${SN[slot]}${f.brand ? ' · ' + esc(f.brand) : ''}</div><h1>${esc(f.n)}</h1>
        <div class="n-q ${q.c}"><b>${q.t}</b><span>${q.d}</span></div>
        <h2 class="n-h2">Quelle quantité ?</h2><div class="n-chips">${f.por.map(([l, v]) => `<button class="chip ${v === g ? 'on' : ''}" data-g="${v}">${l}</button>`).join('')}</div>
        <div class="n-step"><button data-d="-${g > 100 ? (f.liq ? 50 : 25) : 10}">−</button><b>${fmtQ(f, g)}</b><button data-d="${g >= 100 ? (f.liq ? 50 : 25) : 10}">+</button></div>
        <div class="n-macros"><div><b>${r0(n.kcal)}</b><small>kcal</small></div><div class="p"><b>${r0(n.p)} g</b><small>protéines</small></div><div><b>${r0(n.g)} g</b><small>glucides</small></div><div><b>${r0(n.l)} g</b><small>lipides</small></div></div>
        ${need && f.p > 3 ? `<p class="ob-tip">Pour ce repas, vise environ <b>${r0(need)} g de protéines</b>. Avec cet aliment seul, il en faudrait <b>${fmtQ(f, need / f.p * 100)}</b>.</p>` : ''}
        <button class="big on" data-add>${check} Ajouter</button>`, true);
      card.onclick = (e) => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.back !== undefined) return view.from ? adder(slot, view.from) : adder(slot);
        if (t.dataset.g) { g = +t.dataset.g; return draw(); }
        if (t.dataset.d) { g = Math.max(5, g + +t.dataset.d); return draw(); }
        if (t.dataset.add !== undefined) { addItem(slot, f.id, g); closeSheet(); toast(`${f.n} ajouté : ${r0(n.p)} g de protéines.`); }
      };
    };
    draw();
  }
}
// Qualité d'un aliment pour la prise de muscle
function qualite(f) {
  const ratio = f.kcal ? (f.p * 4) / f.kcal : 0, ns = f.ns ? ` · Nutri-Score ${f.ns.toUpperCase()}` : '', ultra = f.nova === 4 ? ' Produit ultra-transformé : à garder occasionnel.' : '';
  if (f.p >= 15 && ratio >= 0.35) return { c: 'top', t: `Excellente source de protéines${ns}`, d: `${r0(f.p)} g pour ${u100(f)}, et peu de calories autour.${ultra}` };
  if (f.p >= 8) return { c: 'ok', t: `Bonne source de protéines${ns}`, d: `${r0(f.p)} g pour ${u100(f)}.${ultra}` };
  if (f.c === 'fastfood' || (f.ns && 'de'.includes(f.ns))) return { c: 'bad', t: `Plaisir, pas carburant${ns}`, d: `Beaucoup de calories pour peu de protéines. Ça passe, mais pas tous les jours.${ultra}` };
  return { c: 'mid', t: `Apport surtout en énergie${ns}`, d: `${r0(f.p)} g de protéines pour ${u100(f)} : à combiner avec une vraie source de protéines.${ultra}` };
}

// ---------- scanner un code-barres (Open Food Facts) ----------
let stream = null, reader = null;
function stopScan() { try { reader?.reset(); } catch {} reader = null; stream?.getTracks().forEach((t) => t.stop()); stream = null; }
const loadZX = () => window.ZXing ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'lib/zxing.min.js'; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
function scanner(slot) {
  const card = sheet(`<button class="s-back" data-back>${back} Retour</button><div class="kicker">Scanner</div><h1>Vise le code-barres</h1>
    <div class="n-cam"><video id="nVid" playsinline muted></video><i class="n-frame"></i><p id="nCamMsg">Ouverture de la caméra…</p></div>
    <details class="n-manual"><summary>La caméra ne marche pas ? Tape le code</summary><div class="n-code"><input id="nCode" inputmode="numeric" pattern="[0-9]*" placeholder="3017620422003"><button class="chip add" data-code>Chercher</button></div></details>`);
  card.onclick = (e) => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.back !== undefined) { stopScan(); return adder(slot); } if (t.dataset.code !== undefined) { const v = card.querySelector('#nCode').value.replace(/\D/g, ''); if (v.length >= 8) { stopScan(); lookup(slot, v); } } };
  const msg = (m) => { const p = card.querySelector('#nCamMsg'); if (p) p.textContent = m; };
  const vid = card.querySelector('#nVid');
  (async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('cam');
      if ('BarcodeDetector' in window) {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        vid.srcObject = stream; await vid.play(); msg('');
        const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
        const loop = async () => { if (!stream) return; try { const r = await det.detect(vid); if (r[0]) { const c = r[0].rawValue; stopScan(); return lookup(slot, c); } } catch {} requestAnimationFrame(loop); };
        loop();
      } else {
        await loadZX(); reader = new window.ZXing.BrowserMultiFormatReader();
        await reader.decodeFromVideoDevice(undefined, vid, (res) => { if (res && reader) { const c = res.getText(); stopScan(); lookup(slot, c); } });
        stream = vid.srcObject; msg('');
      }
    } catch { msg('Caméra indisponible ici. Elle marchera une fois l’app installée sur ton téléphone. En attendant, tu peux taper le code.'); card.querySelector('.n-manual').open = true; }
  })();
}
async function lookup(slot, code) {
  const card = sheet(`<div class="kicker">Code ${esc(code)}</div><h1>Je cherche le produit…</h1><div class="n-load"></div>`);
  const known = perso()['x' + code];
  if (known) return adder(slot, { s: 'por', f: known.id });
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_fr,brands,nutriments,nutriscore_grade,nova_group,product_quantity,product_quantity_unit,quantity`);
    const j = await r.json(), p = j.product, nu = p?.nutriments;
    if (!p || !nu || nu['energy-kcal_100g'] == null) throw new Error('none');
    const f = { id: 'x' + code, n: p.product_name_fr || p.product_name || 'Produit scanné', brand: (p.brands || '').split(',')[0], c: 'scan', kcal: +nu['energy-kcal_100g'] || 0, p: +nu.proteins_100g || 0, g: +nu.carbohydrates_100g || 0, l: +nu.fat_100g || 0, ns: /^[a-e]$/.test(p.nutriscore_grade || '') ? p.nutriscore_grade : '', nova: +p.nova_group || 0, pack: +p.product_quantity || 0, liq: /\d\s*(ml|cl|l)\b/i.test(p.quantity || '') || p.product_quantity_unit === 'ml' };
    f.por = [['Une portion', 100]];
    const share = SLOTS.find((s) => s[0] === slot)[2], need = besoins().prot * (share || 0.3);
    if (f.p > 3) f.por = [[`Ma dose (${r0(need)} g prot.)`, Math.round(need / f.p * 100 / 5) * 5], [u100(f), 100]];
    if (f.pack) f.por.push([`${f.liq ? 'La bouteille' : 'Le paquet'} (${fmtQ(f, f.pack)})`, f.pack]);
    store.set('alimentsPerso', { ...perso(), [f.id]: f });
    adder(slot, { s: 'por', f: f.id });
    if (f.pack && f.p > 3) setTimeout(() => toast(`${f.liq ? 'Ta bouteille' : 'Ton paquet'} de ${fmtQ(f, f.pack)} = ${Math.max(1, Math.floor(f.pack / (need / f.p * 100)))} repas à ${r0(need)} g de protéines.`), 600);
  } catch {
    const c = sheet(`<div class="kicker">Code ${esc(code)}</div><h1>Produit introuvable</h1><p class="muted">Il n'est pas dans la base Open Food Facts, ou tu n'as pas de réseau. Choisis l'aliment le plus proche dans le catalogue.</p><button class="big on" data-x>Ouvrir le catalogue</button>`);
    c.onclick = (e) => { if (e.target.closest('[data-x]')) adder(slot); };
  }
}

// ---------- coach bouffe ----------
function coachFood(B, t) {
  const h = new Date().getHours(), wk = weekOf(today()).filter((d) => d <= today());
  const all = wk.flatMap((d) => SLOTS.map(([s]) => dayOf(d)[s]).filter(Boolean));
  const kebabs = all.flatMap((m) => m.items || []).filter((i) => i.f === 'kebab').length;
  const ff = all.filter((m) => m.lieu === 'ff' || (m.items || []).some((i) => AL[i.f]?.c === 'fastfood')).length;
  const items = dayItems(today());
  if (kebabs >= 3) return `${kebabs} kebabs cette semaine. Wesh, on en parle ?`;
  if (ff >= 3) return `${ff} repas fast-food cette semaine. Ton tacos il te remercie, tes abdos un peu moins.`;
  if (items.some((i) => i.f === 'coca')) return 'Un coca aujourd’hui ? Pas de coca, une bière à la rigueur.';
  if (!items.length && h >= 10) return 'Rien de noté aujourd’hui. Pour prendre du poids, faut remplir l’assiette, champion.';
  if (t.kcal >= B.kcal && t.p >= B.prot) return 'Calories et protéines au vert. La balance va kiffer.';
  if (h >= 16 && t.p < B.prot / 2) return `Il est ${h} h et t'as même pas la moitié de tes protéines. Un skyr, deux œufs, on rattrape ça.`;
  if (t.kcal >= B.kcal) return 'Calories atteintes. Si t’as encore faim, vise des protéines.';
  if (h >= 20 && t.kcal < B.kcal * 0.75) return `Il te manque ${r0(B.kcal - t.kcal)} kcal. Un bol de lait avec des flocons d’avoine et du beurre de cacahuète, et c'est réglé.`;
  return CONSEILS[new Date().getDate() % CONSEILS.length];
}
const CONSEILS = [
  'Pour prendre du poids, mange toutes les 3 à 4 heures, même sans grosse faim.',
  'Des protéines à chaque repas : viande, poisson, œufs, laitages ou légumineuses.',
  'Les calories liquides aident : un grand verre de lait entier, c’est 160 kcal sans effort.',
  'Une poignée d’amandes, c’est 180 kcal. Le snack parfait du prendre-du-poids.',
  'Le goûter compte comme un vrai repas : skyr, banane, flocons d’avoine.',
  'Les féculents à chaque repas, c’est ton carburant pour la séance.',
];

// ---------- plan : journée type ----------
function planJour(B) {
  // Repas types de prise de masse, ajustés à tes besoins
  const k = B.kcal / 2850;
  const sc = (g) => Math.max(5, Math.round(g * k / 5) * 5);
  return [
    ['pdj', [['avoine', sc(80)], ['laitdemi', sc(300)], ['banane', 120], ['oeuf', 120]]],
    ['dej', [['poulet', sc(150)], ['riz', sc(300)], ['legmix', 150], ['yaourt', 125]]],
    ['gout', [['skyr', 150], ['pain', sc(60)], ['cacahuete', 15], ['amandes', 30]]],
    ['din', [['saumon', 125], ['pates', sc(280)], ['brocoli', 150], ['emmental', 20]]],
  ];
}
function planSheet() {
  const B = besoins(), P = planJour(B), tot = sum(P.flatMap(([, L]) => L.map(([f, g]) => ({ f, g }))));
  const card = sheet(`<div class="kicker">Ta journée type</div><h1>Un plan qui te fait grossir</h1>
    <p class="muted">Calculé pour tes ${r0(B.kcal)} kcal et ${B.prot} g de protéines. Total de ce plan : ${r0(tot.kcal)} kcal, ${r0(tot.p)} g de protéines.</p>
    ${P.map(([s, L]) => { const t = sum(L.map(([f, g]) => ({ f, g }))); return `<div class="card n-pm"><div class="ag-row"><h2>${SN[s]}</h2><small class="muted">${SLOTS.find((x) => x[0] === s)[3]} · ${r0(t.kcal)} kcal</small></div>
      ${L.map(([f, g]) => `<p><span>${esc(AL[f].n)}</span><b>${fmtQ(AL[f], g)}</b></p>`).join('')}<button class="chip" data-use="${s}">Utiliser aujourd'hui</button></div>`; }).join('')}
    <button class="big on" data-agenda>${icons.agenda} Mettre les repas dans l'agenda</button>
    <p class="ob-tip">Les repas apparaîtront chaque jour à heure fixe dans ton agenda. Ce sera la base des rappels quand l'app sera installée.</p>`);
  card.onclick = (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.use) { P.find(([s]) => s === t.dataset.use)[1].forEach(([f, g]) => addItem(t.dataset.use, f, g)); toast(`${SN[t.dataset.use]} ajouté à ta journée.`); }
    if (t.dataset.agenda !== undefined) {
      const ex = (store.get('agenda') || []).filter((x) => x.type === 'repas' && x.auto);
      if (!ex.length) { const d0 = today(); for (let i = 0; i < 7; i++) { const d = addDays(d0, i); P.forEach(([s]) => saveEvent({ type: 'repas', t: SN[s], d: key(d), h: SLOTS.find((x) => x[0] === s)[3], rep: 'hebdo', auto: true })); } }
      closeSheet(); toast(ex.length ? 'Tes repas sont déjà dans l’agenda.' : 'C’est dans l’agenda : 4 repas par jour, toutes les semaines.');
    }
  };
}
function besoinsSheet() {
  const B = besoins(), p = profil();
  sheet(`<div class="kicker">Tes besoins</div><h1>${r0(B.kcal)} kcal par jour</h1>
    <div class="n-macros"><div class="p"><b>${B.prot} g</b><small>protéines</small></div><div><b>${B.glu} g</b><small>glucides</small></div><div><b>${B.lip} g</b><small>lipides</small></div></div>
    <div class="card"><h2 class="n-h2" style="margin-top:0">Comment je calcule</h2>
      <p class="muted">Ton corps brûle environ ${r0(B.bmr)} kcal au repos (${kgs(B.w)} kg, ${p.taille || '–'} cm, ${p.age || '–'} ans). Avec ${p.rythme || 3} séances par semaine, on monte à ${r0(B.bmr * B.act)} kcal. ${B.but === 'prise' ? 'Pour prendre du muscle, on ajoute 300 kcal : assez pour grossir, pas assez pour prendre du gras.' : B.but === 'perte' ? 'Pour perdre du poids, on retire 400 kcal.' : 'Tu es à ton objectif : on reste à l’équilibre.'}</p>
      <p class="muted">Protéines : ${B.but === 'perte' ? 2 : 1.8} g par kilo. Lipides : 1 g par kilo. Le reste en glucides.</p></div>
    <div class="card"><h2 class="n-h2" style="margin-top:0">Ta journée en 4 repas</h2>${SLOTS.filter((s) => s[2]).map(([, n, sh, hr]) => `<p class="n-row"><span>${n} <small class="muted">vers ${hr}</small></span><b>${r0(B.kcal * sh)} kcal · ${r0(B.prot * sh)} g prot.</b></p>`).join('')}</div>
    <div class="card"><h2 class="n-h2" style="margin-top:0">Les règles de la prise de muscle</h2>${CONSEILS.map((c) => `<p class="n-tip">${c}</p>`).join('')}</div>
    <p class="ob-tip">Si ton poids ne bouge pas en 2 semaines, ajoute 200 kcal. S'il monte de plus de 1 kg par mois, retire-en 100. Les besoins se recalculent à chaque pesée.</p>`);
}
const kgs = (v) => (Math.round(v * 10) / 10).toLocaleString('fr-FR');

// ---------- page ----------
export default {
  id: 'nourriture', label: 'Nourriture', icon: icons.nourriture, world: ['#34482F', '#253621', '#B5D99A'],
  quoteZone: [74, 88],
  quotes: NOURRITURE,
  render(el) {
    el.innerHTML = `<div class="kicker">Nourriture</div><h1>Ton assiette du jour</h1>
      <button class="card n-goal" id="nGoal"></button>
      <div class="n-coach" id="nCoach"></div>
      <div id="nMeals"></div>
      <div class="card n-crea" id="nCrea"></div>
      <div class="n-tools"><button class="card s-tool" id="nPlan">${icons.agenda}<span><b>Ta journée type</b><small>Le plan qui te fait grossir</small></span></button>
        <button class="card s-tool" id="nScan">${ic('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 8v8M11 8v8M14 8v8M17 8v8"/>')}<span><b>Scanner</b><small>Un produit au code-barres</small></span></button></div>`;
    const $ = (id) => el.querySelector('#' + id);
    autoPlats();
    function draw() {
      const B = besoins(), items = dayItems(today()), t = sum(items), d = dayOf(today());
      const bar = (v, o, c) => `<div class="mbar"><span style="width:${Math.min(100, v / o * 100)}%;background:${c}"></span></div>`;
      $('nGoal').innerHTML = `<div class="ag-row"><span class="kicker">Calories</span><small class="muted">touche pour tes besoins</small></div>
        <div class="n-big"><b>${r0(t.kcal)}</b><span>/ ${r0(B.kcal)} kcal</span></div>${bar(t.kcal, B.kcal, 'linear-gradient(90deg,#2fbf86,#5EE0A8)')}
        <div class="n-three"><div><small>Protéines</small><b>${r0(t.p)} <i>/ ${B.prot} g</i></b>${bar(t.p, B.prot, '#FF3B12')}</div>
          <div><small>Glucides</small><b>${r0(t.g)} <i>/ ${B.glu} g</i></b>${bar(t.g, B.glu, '#f5c451')}</div>
          <div><small>Lipides</small><b>${r0(t.l)} <i>/ ${B.lip} g</i></b>${bar(t.l, B.lip, '#9b8cff')}</div></div>`;
      $('nCoach').innerHTML = `<b>Coach</b>${esc(coachFood(B, t))}${noelActif() ? `<p class="n-noel">${esc(NOEL.table[today().getDate() % NOEL.table.length])}</p>` : ''}`;
      $('nMeals').innerHTML = SLOTS.map(([s, n, sh, hr]) => {
        const m = d[s] || {}, L = m.items || [], st = sum(L);
        if (s === 'extra' && !L.length) return `<button class="n-extra" data-add="extra">+ Un extra (snack, boisson…)</button>`;
        return `<div class="card n-meal" data-slot="${s}"><div class="ag-row"><h2>${n}</h2><small class="muted">${L.length ? `${r0(st.kcal)} kcal · ${r0(st.p)} g prot.` : sh ? `objectif ${r0(B.kcal * sh)} kcal` : ''}</small></div>
          ${L.length ? `<div class="n-items">${L.map((it, i) => { const f = getF(it.f), nn = nut(it); return f ? `<div><span>${esc(f.n)}<small>${fmtQ(f, it.g)}</small></span><b>${r0(nn.kcal)}<small>kcal</small></b><button data-del="${s}:${i}" aria-label="Retirer">×</button></div>` : ''; }).join('')}</div>` : ''}
          <div class="n-act">${s !== 'extra' ? `<div class="n-lieu">${LIEUX.map(([k, l]) => `<button class="${m.lieu === k ? 'on' : ''}" data-lieu="${s}:${k}">${l}</button>`).join('')}</div>` : ''}
          <div class="n-btns">${L.length ? `<button class="chip" data-save="${s}">${plats().some((p) => p.src === key(today()) + s) ? 'Plat enregistré' : 'En faire un plat'}</button>` : ''}<button class="chip add" data-add="${s}">+ Ajouter</button></div></div></div>`;
      }).join('');
      // créatine
      const c = crea(), on = !!c[key(today())], seanceToday = eventsOn(today()).some((e) => e.type === 'seance') || isDone(today());
      let st = 0; for (let x = on ? today() : addDays(today(), -1); c[key(x)]; x = addDays(x, -1)) st++;
      $('nCrea').innerHTML = `<div class="n-crea-row"><div><span class="kicker">Créatine · 5 g par jour</span><b>${on ? 'Prise aujourd’hui' : seanceToday ? 'Avant ta séance, pense à ta créatine' : 'Pas encore prise aujourd’hui'}</b><small class="muted">${st > 1 ? `${st} jours d'affilée. La régularité, c'est tout ce qui compte avec la créatine.` : 'Elle marche si tu la prends tous les jours, même sans séance.'}</small></div>
        <button class="n-tick ${on ? 'on' : ''}" data-crea aria-label="Créatine prise">${check}</button></div>`;
    }
    function autoPlats() {
      const d = today(), v = { ...dayOf(d) }, off = (store.get('platsOff') || {})[key(d)] || {}; let ch = false;
      plats().filter((p) => p.auto).forEach((p) => { if (!(v[p.slot]?.items || []).length && !off[p.slot]) { v[p.slot] = { ...(v[p.slot] || {}), items: p.items.map((x) => ({ ...x })), auto: p.id }; ch = true; } });
      if (ch) store.set('food', { ...food(), [key(d)]: v });
    }
    function platSheet(slot) {
      const items = dayOf(today())[slot].items, t = sum(items), names = items.map((i) => getF(i.f)?.n).filter(Boolean);
      const sug = slot === 'pdj' ? 'Mon petit-déj habituel' : `Mon ${SN[slot].toLowerCase()} type`;
      let auto = slot === 'pdj';
      const draw2 = () => {
        const card = sheet(`<div class="kicker">${SN[slot]}</div><h1>En faire un plat</h1><p class="muted">${esc(names.join(', '))} · ${r0(t.kcal)} kcal · ${r0(t.p)} g de protéines</p>
          <div class="fld"><span>Son nom</span><div class="n-chips">${[sug, 'Mon classique', 'Repas de la salle', 'Repas du dimanche'].map((x, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-nm="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
          <button class="n-auto ${auto ? 'on' : ''}" data-auto><span><b>Le remettre tous les jours</b><small>Il s'ajoute tout seul chaque matin au ${SN[slot].toLowerCase()}. Tu peux le retirer un jour où tu manges autre chose.</small></span><i></i></button>
          <button class="big on" data-ok>${check} Enregistrer le plat</button>`, true);
        card.onclick = (e) => {
          const b = e.target.closest('button'); if (!b) return;
          if (b.dataset.nm) { card.querySelectorAll('[data-nm]').forEach((x) => x.classList.toggle('on', x === b)); return; }
          if (b.dataset.auto !== undefined) { auto = !auto; b.classList.toggle('on', auto); return; }
          if (b.dataset.ok !== undefined) { const n = card.querySelector('[data-nm].on').dataset.nm; store.set('plats', [...plats(), { id: Date.now().toString(36), n, slot, auto, src: key(today()) + slot, items: items.map((x) => ({ f: x.f, g: x.g })) }]); closeSheet(); toast(auto ? `${n} : il reviendra tout seul chaque jour.` : `${n} enregistré dans tes plats.`); changed(); }
        };
      };
      draw2();
    }
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'nGoal') return besoinsSheet();
      if (b.id === 'nPlan') return planSheet();
      if (b.id === 'nScan') return scanner(pickSlot());
      if (b.dataset.add) return adder(b.dataset.add);
      if (b.dataset.save) { if (!plats().some((p) => p.src === key(today()) + b.dataset.save)) platSheet(b.dataset.save); return; }
      if (b.dataset.lieu) { const [s, k] = b.dataset.lieu.split(':'), v = { ...dayOf(today()) }; v[s] = { ...(v[s] || {}), lieu: v[s]?.lieu === k ? undefined : k }; setDay(today(), v); if (k === 'ff' && v[s].lieu) toast('Fast-food noté. Je garde un œil.'); return; }
      if (b.dataset.del) { const [s, i] = b.dataset.del.split(':'), v = { ...dayOf(today()) }, m = { ...v[s], items: [...v[s].items] }; m.items.splice(+i, 1);
        if (!m.items.length && m.auto) { const off = store.get('platsOff') || {}; store.set('platsOff', { ...off, [key(today())]: { ...(off[key(today())] || {}), [s]: true } }); }
        v[s] = m; setDay(today(), v); return; }
      if (b.dataset.crea !== undefined) { const c = { ...crea() }, k = key(today()); if (c[k]) delete c[k]; else c[k] = new Date().toTimeString().slice(0, 5); store.set('creatine', c); changed(); if (c[k]) toast('Créatine prise. Tes muscles stockent, tu performes.'); }
    });
    addEventListener('muscu:data', draw);
    draw();
  },
};
