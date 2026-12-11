// Vue des muscles sur l'illustration anatomique (face et dos).
// Les zones sont calquées sur l'image (coordonnées en pixels de l'image 1536 × 1024),
// dessinées sur la moitié gauche puis reflétées.
const F = {
  trap_haut: 'M470 150C455 160 430 168 405 172L440 176C455 172 470 168 482 166Z',
  delt_ant: 'M405 172C395 170 385 175 380 185C378 205 382 225 392 245L400 240C398 220 398 200 402 182Z',
  delt_lat: 'M380 174C362 174 350 186 348 205C348 225 352 240 360 252C370 248 382 246 392 245C382 225 378 205 380 185Z',
  pec_haut: 'M402 180L487 176L487 202L398 206C398 196 399 188 402 180Z',
  pec_milieu: 'M398 206L487 202L487 232L404 236C400 228 398 216 398 206Z',
  pec_bas: 'M404 236L487 232L487 256C478 263 455 263 438 258C422 252 410 245 404 236Z',
  biceps: 'M372 248C385 246 395 252 396 262C396 285 392 305 385 322C376 325 366 322 360 316C358 295 360 270 372 248Z',
  triceps_f: 'M352 252C360 248 368 248 372 248C360 270 358 295 360 316C354 318 348 315 345 308C343 285 345 265 352 252Z',
  avant_bras: 'M345 312C360 320 380 322 388 322C390 345 380 370 362 395C350 412 340 425 330 440L310 440C315 415 320 390 328 360C334 340 340 325 345 312Z',
  abdos: 'M448 262L489 258L489 410C478 405 462 395 455 380C450 360 448 330 448 262Z',
  obliques: 'M447 262C430 260 415 266 410 276C412 312 418 350 430 385C440 392 450 395 455 380C450 350 448 300 447 262Z',
  vaste_ext: 'M372 460C366 500 366 560 380 615C390 625 400 628 408 620C400 570 396 510 398 460Z',
  droit_fem: 'M398 450C396 510 400 570 408 620C418 628 432 625 438 612C440 560 438 500 430 448Z',
  vaste_int: 'M438 560C450 575 458 595 455 615C450 630 440 634 432 628C438 610 440 585 438 560Z',
  adducteurs: 'M430 448C445 452 462 455 472 462C468 500 458 540 445 560C440 530 436 490 430 448Z',
  tibial: 'M400 660C392 700 392 760 400 820L410 820C410 760 412 710 415 665Z',
  mollet_f: 'M380 660C372 700 372 740 382 780L395 790C392 750 394 700 400 662Z',
};
const B = {
  trap_haut: 'M1045 138C1030 150 1000 165 970 175C990 180 1010 182 1030 180L1050 180L1050 140Z',
  trap_bas: 'M1050 180L1028 180C1020 200 1010 215 1005 235C1020 250 1040 275 1050 300Z',
  delt_post: 'M975 172C950 170 925 178 915 195C910 210 915 225 925 230C945 225 970 215 990 205C985 190 980 180 975 172Z',
  dorsal: 'M965 250C985 245 1010 248 1030 260C1040 290 1045 320 1048 345C1035 360 1015 365 1000 360C985 330 972 290 965 250Z',
  lombaires: 'M1048 300C1040 320 1032 345 1030 375C1038 382 1045 384 1050 384L1050 300Z',
  triceps: 'M925 232C945 228 960 235 965 248C966 270 960 290 950 305C935 308 920 302 912 292C910 270 914 248 925 232Z',
  avant_bras: 'M912 295C925 305 945 310 952 305C950 340 935 380 915 420L895 440L880 435C885 400 892 350 905 310Z',
  moyen_fessier: 'M985 380C975 385 965 400 962 420C970 410 978 400 990 392Z',
  fessiers: 'M1048 395C1035 383 1000 382 985 395C972 415 972 455 985 475C1005 485 1035 482 1048 470Z',
  ischios: 'M970 495C965 540 968 600 980 650L1000 650C998 600 1000 545 1005 495ZM1008 495C1012 545 1015 600 1020 650L1035 650C1042 600 1045 545 1045 495Z',
  mollets: 'M975 670C962 700 958 750 970 790C980 795 990 790 995 780C998 740 995 700 990 670ZM1000 670C1008 700 1015 740 1012 785C1022 792 1030 785 1035 775C1040 740 1035 700 1022 670Z',
  soleaire: 'M972 795C975 830 980 860 985 880L1000 880C1005 860 1010 830 1012 795C1000 805 985 805 972 795Z',
};
const VIEW = { face: { z: F, c: 490, box: [250, 0, 480, 1024] }, dos: { z: B, c: 1050, box: [810, 0, 480, 1024] } };
export let IMG = 'assets/anatomie.jpg';
export const setImg = (u) => { IMG = u; };
export const NOMS = {
  trap_haut: 'Haut des trapèzes', trap_bas: 'Milieu et bas des trapèzes', delt_ant: 'Épaule avant', delt_lat: 'Épaule côté', delt_post: 'Arrière d’épaule',
  pec_haut: 'Haut des pecs', pec_milieu: 'Milieu des pecs', pec_bas: 'Bas des pecs', biceps: 'Biceps', triceps_f: 'Triceps', triceps: 'Triceps', avant_bras: 'Avant-bras',
  abdos: 'Abdos', obliques: 'Obliques', vaste_ext: 'Quadriceps (extérieur)', droit_fem: 'Quadriceps (centre)', vaste_int: 'Quadriceps (goutte)', adducteurs: 'Adducteurs',
  tibial: 'Tibial', mollet_f: 'Mollets', mollets: 'Mollets', soleaire: 'Soléaire', dorsal: 'Grand dorsal', lombaires: 'Lombaires', fessiers: 'Grand fessier', moyen_fessier: 'Moyen fessier', ischios: 'Ischio-jambiers',
};
let uid = 0;
export function body(view = 'face') {
  const V = VIEW[view], id = 'an' + (++uid), mir = ` transform="matrix(-1 0 0 1 ${V.c * 2} 0)"`;
  const zones = (t) => Object.entries(V.z).map(([k, d]) => `<path class="m" data-m="${k}" d="${d}"${t}/>`).join('');
  return `<svg class="anat" viewBox="${V.box.join(' ')}" data-view="${view}" data-c="${V.c}" preserveAspectRatio="xMidYMid meet"><defs>
      <filter id="${id}g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter><filter id="${id}s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>
    <image href="${IMG}" x="0" y="0" width="1536" height="1024"/>
    <g class="glow" style="filter:url(#${id}g)">${zones('')}${zones(mir)}</g>
    <g class="tint" style="filter:url(#${id}s)">${zones('')}${zones(mir)}</g></svg>`;
}
export function light(svg, p = [], s = []) {
  svg.querySelectorAll('.m').forEach((el) => { const k = el.dataset.m; el.classList.toggle('p', p.includes(k)); el.classList.toggle('s', !p.includes(k) && s.includes(k)); });
}
export function zoom(svg, keys, pad = 40, instant = false) {
  const c = +svg.dataset.c, full = VIEW[svg.dataset.view].box;
  const els = [...svg.querySelectorAll('.tint .m')].filter((e) => keys.includes(e.dataset.m));
  let to = full;
  if (els.length) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    els.forEach((e) => { const b = e.getBBox(), bx = e.getAttribute('transform') ? 2 * c - b.x - b.width : b.x; x0 = Math.min(x0, bx); y0 = Math.min(y0, b.y); x1 = Math.max(x1, bx + b.width); y1 = Math.max(y1, b.y + b.height); });
    const r = full[2] / full[3];
    let w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2;
    if (w / h > r) h = w / r; else w = h * r;
    w = Math.max(w, 220); h = w / r;
    let x = (x0 + x1) / 2 - w / 2, y = (y0 + y1) / 2 - h / 2;
    if (w > full[2]) { w = full[2]; h = full[3]; }
    x = Math.max(full[0], Math.min(full[0] + full[2] - w, x)); y = Math.max(0, Math.min(1024 - h, y));
    to = [x, y, w, h];
  }
  if (instant) { svg.setAttribute('viewBox', to.map((v) => v.toFixed(2)).join(' ')); return; }
  const from = svg.getAttribute('viewBox').split(' ').map(Number), t0 = performance.now();
  cancelAnimationFrame(svg._z);
  const f = (t) => { const k = Math.min(1, (t - t0) / 800), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    svg.setAttribute('viewBox', from.map((v, i) => (v + (to[i] - v) * e).toFixed(2)).join(' ')); if (k < 1) svg._z = requestAnimationFrame(f); };
  svg._z = requestAnimationFrame(f);
}
const CSS = `
.anat{width:100%;height:100%;display:block;overflow:hidden;mix-blend-mode:screen}
.anat .m{fill:transparent;stroke:none;cursor:pointer;transition:fill .5s,opacity .5s}
.anat .glow .m{pointer-events:none;opacity:0}
.anat .glow .m.p{fill:#FF6A45;opacity:.55;animation:an-glow 1.8s ease-in-out infinite}
.anat .tint{mix-blend-mode:color}
.anat .tint .m.p{fill:#FF6A45;animation:an-pulse 1.8s ease-in-out infinite}
.anat .tint .m.s{fill:#FF9C7E;fill-opacity:.5}
@keyframes an-pulse{50%{fill-opacity:.6}}
@keyframes an-glow{50%{opacity:.25}}
@media(prefers-reduced-motion:reduce){.anat .m{animation:none!important}}
`;
