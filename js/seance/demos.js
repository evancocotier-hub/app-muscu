// Démos d'exercices : pictogrammes au trait, 2 positions (départ, arrivée), vue de profil.
// Une pose = articulations [x, y] dans une boîte 200 × 200. Membres « 2 » = côté éloigné (plus pâle).
const P = (o) => o;
const FLOOR = 188;
// équipements
const plate = (h) => `<circle class="eq" cx="${h[0]}" cy="${h[1]}" r="10"/><path class="eq" d="M${h[0] - 3} ${h[1]}h6"/>`;
const dumb = (h) => `<rect class="eq f" x="${h[0] - 9}" y="${h[1] - 4}" width="18" height="8" rx="3"/>`;
const bench = (x1, y1, x2, y2) => `<path class="eq" d="M${x1} ${y1}L${x2} ${y2}"/><path class="eq thin" d="M${(x1 + x2) / 2} ${(y1 + y2) / 2 + 2}V${FLOOR}"/>`;
const cable = (from, h) => `<path class="eq thin" d="M${from[0]} ${from[1]}L${h[0]} ${h[1]}"/><circle class="eq f" cx="${from[0]}" cy="${from[1]}" r="4"/>`;
const floor = `<path class="fl" d="M10 ${FLOOR}H190"/>`;
const bar = (y, x1 = 60, x2 = 140) => `<path class="eq" d="M${x1} ${y}H${x2}"/>`;

// figure debout de base (face à droite)
const ST = { head: [100, 30], sh: [100, 50], hip: [100, 106], kn: [101, 146], ft: [100, 186], el: [100, 82], ha: [101, 110] };
const S = (o) => ({ ...ST, ...o });

export const PATTERNS = {
  developpe: { t: 'Développé', poses: [
    P({ head: [42, 124], sh: [62, 126], hip: [118, 128], kn: [146, 150], ft: [150, 186], el: [74, 146], ha: [70, 112], eq: (j) => bench(36, 136, 140, 136) + plate(j.ha) }),
    P({ head: [42, 124], sh: [62, 126], hip: [118, 128], kn: [146, 150], ft: [150, 186], el: [64, 96], ha: [64, 66], eq: (j) => bench(36, 136, 140, 136) + plate(j.ha) }),
  ] },
  incline: { t: 'Développé incliné', poses: [
    P({ head: [66, 82], sh: [78, 98], hip: [118, 140], kn: [150, 150], ft: [152, 186], el: [94, 118], ha: [92, 88], eq: (j) => bench(64, 92, 122, 150) + plate(j.ha) }),
    P({ head: [66, 82], sh: [78, 98], hip: [118, 140], kn: [150, 150], ft: [152, 186], el: [84, 70], ha: [82, 40], eq: (j) => bench(64, 92, 122, 150) + plate(j.ha) }),
  ] },
  ecarte: { t: 'Écarté', poses: [
    P({ head: [42, 124], sh: [62, 126], hip: [118, 128], kn: [146, 150], ft: [150, 186], el: [52, 148], ha: [40, 156], eq: (j) => bench(36, 136, 140, 136) + dumb(j.ha) }),
    P({ head: [42, 124], sh: [62, 126], hip: [118, 128], kn: [146, 150], ft: [150, 186], el: [60, 98], ha: [64, 70], eq: (j) => bench(36, 136, 140, 136) + dumb(j.ha) }),
  ] },
  pompes: { t: 'Pompes', poses: [
    P({ head: [44, 96], sh: [60, 104], hip: [112, 124], kn: [140, 136], ft: [170, 150], el: [60, 132], ha: [62, 160], eq: () => '' , fl: 160 }),
    P({ head: [44, 132], sh: [60, 138], hip: [112, 148], kn: [140, 152], ft: [170, 158], el: [80, 146], ha: [62, 160], eq: () => '', fl: 160 }),
  ] },
  dips: { t: 'Dips', poses: [
    P(S({ head: [100, 30], sh: [100, 50], el: [100, 72], ha: [100, 94], hip: [102, 104], kn: [112, 132], ft: [98, 152], eq: () => bar(94, 70, 130) })),
    P(S({ head: [104, 60], sh: [102, 80], el: [78, 86], ha: [100, 94], hip: [104, 132], kn: [114, 160], ft: [100, 178], eq: () => bar(94, 70, 130) })),
  ] },
  militaire: { t: 'Développé épaules', poses: [
    P(S({ el: [116, 70], ha: [112, 46], eq: (j) => plate(j.ha) })),
    P(S({ el: [104, 20], ha: [102, -6], eq: (j) => plate(j.ha) })),
  ] },
  lateral: { t: 'Élévations (vue de face)', front: true, poses: [
    P({ head: [100, 30], sh: [86, 52], sh2: [114, 52], el: [80, 82], ha: [80, 110], el2: [120, 82], ha2: [120, 110], hip: [92, 106], hip2: [108, 106], kn: [92, 146], kn2: [108, 146], ft: [90, 186], ft2: [110, 186], eq: (j) => dumb(j.ha) + dumb(j.ha2) }),
    P({ head: [100, 30], sh: [86, 52], sh2: [114, 52], el: [58, 56], ha: [32, 58], el2: [142, 56], ha2: [168, 58], hip: [92, 106], hip2: [108, 106], kn: [92, 146], kn2: [108, 146], ft: [90, 186], ft2: [110, 186], eq: (j) => dumb(j.ha) + dumb(j.ha2) }),
  ] },
  oiseau: { t: 'Oiseau', poses: [
    P({ head: [134, 72], sh: [118, 76], hip: [76, 100], kn: [80, 142], ft: [76, 186], el: [120, 106], ha: [122, 134], eq: (j) => dumb(j.ha) }),
    P({ head: [134, 72], sh: [118, 76], hip: [76, 100], kn: [80, 142], ft: [76, 186], el: [112, 52], ha: [104, 30], eq: (j) => dumb(j.ha) }),
  ] },
  curl: { t: 'Curl', poses: [
    P(S({ el: [100, 82], ha: [104, 112], eq: (j) => dumb(j.ha) })),
    P(S({ el: [100, 82], ha: [124, 62], eq: (j) => dumb(j.ha) })),
  ] },
  triceps: { t: 'Extension triceps', poses: [
    P(S({ el: [104, 80], ha: [124, 62], eq: (j) => cable([128, 0], j.ha) })),
    P(S({ el: [104, 80], ha: [110, 110], eq: (j) => cable([128, 0], j.ha) })),
  ] },
  nuque: { t: 'Extension au-dessus de la tête', poses: [
    P(S({ el: [108, 18], ha: [86, 36], eq: (j) => dumb(j.ha) })),
    P(S({ el: [106, 20], ha: [108, -8], eq: (j) => dumb(j.ha) })),
  ] },
  tirage: { t: 'Tirage vertical', poses: [
    P({ head: [96, 76], sh: [96, 96], hip: [96, 150], kn: [134, 150], ft: [134, 186], el: [104, 64], ha: [110, 34], eq: (j) => cable([110, 0], j.ha) + bar(34, 70, 150) + bench(70, 152, 130, 152) }),
    P({ head: [94, 74], sh: [96, 96], hip: [96, 150], kn: [134, 150], ft: [134, 186], el: [84, 116], ha: [106, 92], eq: (j) => cable([110, 0], j.ha) + bar(92, 66, 146) + bench(70, 152, 130, 152) }),
  ] },
  tractions: { t: 'Tractions', poses: [
    P(S({ head: [100, 46], sh: [100, 66], el: [102, 38], ha: [104, 12], hip: [100, 122], kn: [104, 158], ft: [98, 192], eq: () => bar(12, 50, 150) })),
    P(S({ head: [100, 4], sh: [100, 24], el: [82, 34], ha: [104, 12], hip: [100, 80], kn: [108, 114], ft: [96, 140], eq: () => bar(12, 50, 150) })),
  ] },
  rowing: { t: 'Rowing', poses: [
    P({ head: [138, 70], sh: [122, 76], hip: [76, 104], kn: [92, 144], ft: [80, 186], el: [124, 108], ha: [126, 138], eq: (j) => plate(j.ha) }),
    P({ head: [138, 70], sh: [122, 76], hip: [76, 104], kn: [92, 144], ft: [80, 186], el: [96, 76], ha: [110, 104], eq: (j) => plate(j.ha) }),
  ] },
  tirage_h: { t: 'Tirage horizontal', poses: [
    P({ head: [104, 82], sh: [100, 102], hip: [86, 154], kn: [124, 146], ft: [150, 160], el: [128, 112], ha: [156, 116], eq: (j) => cable([196, 120], j.ha) + bench(60, 156, 110, 156) }),
    P({ head: [92, 80], sh: [92, 102], hip: [86, 154], kn: [124, 146], ft: [150, 160], el: [68, 118], ha: [100, 120], eq: (j) => cable([196, 120], j.ha) + bench(60, 156, 110, 156) }),
  ] },
  shrug: { t: 'Shrugs', poses: [
    P(S({ eq: (j) => dumb(j.ha) })),
    P(S({ head: [100, 26], sh: [100, 42], el: [100, 74], ha: [101, 102], eq: (j) => dumb(j.ha) })),
  ] },
  squat: { t: 'Squat', poses: [
    P(S({ el: [86, 60], ha: [96, 46], eq: (j) => plate([98, 48]) })),
    P({ head: [114, 78], sh: [104, 96], hip: [70, 136], kn: [120, 148], ft: [104, 186], el: [90, 106], ha: [102, 92], eq: () => plate([100, 94]) }),
  ] },
  fente: { t: 'Fente', poses: [
    P(S({ eq: (j) => dumb(j.ha) })),
    P({ head: [100, 62], sh: [100, 82], hip: [100, 138], kn: [134, 150], ft: [132, 186], kn2: [84, 176], ft2: [60, 184], el: [100, 112], ha: [101, 140], eq: (j) => dumb(j.ha) }),
  ] },
  sdt: { t: 'Soulevé de terre', poses: [
    P(S({ ha: [104, 108], eq: (j) => plate(j.ha) })),
    P({ head: [142, 80], sh: [128, 86], hip: [80, 104], kn: [96, 144], ft: [90, 186], el: [130, 116], ha: [130, 146], eq: (j) => plate(j.ha) }),
  ] },
  hipthrust: { t: 'Hip thrust', poses: [
    P({ head: [36, 92], sh: [52, 104], hip: [92, 150], kn: [130, 128], ft: [138, 186], el: [74, 124], ha: [92, 140], eq: (j) => bench(24, 112, 60, 112) + plate([94, 142]) }),
    P({ head: [36, 92], sh: [52, 104], hip: [96, 106], kn: [134, 118], ft: [138, 186], el: [72, 100], ha: [94, 98], eq: (j) => bench(24, 112, 60, 112) + plate([96, 98]) }),
  ] },
  legext: { t: 'Leg extension', poses: [
    P({ head: [80, 70], sh: [80, 90], hip: [84, 144], kn: [122, 144], ft: [124, 184], el: [82, 120], ha: [96, 144], eq: () => bench(70, 146, 124, 146) }),
    P({ head: [80, 70], sh: [80, 90], hip: [84, 144], kn: [122, 144], ft: [160, 136], el: [82, 120], ha: [96, 144], eq: () => bench(70, 146, 124, 146) }),
  ] },
  legcurl: { t: 'Leg curl', poses: [
    P({ head: [30, 126], sh: [48, 134], hip: [100, 134], kn: [138, 134], ft: [176, 134], el: [46, 156], ha: [60, 140], eq: () => bench(26, 144, 150, 144) }),
    P({ head: [30, 126], sh: [48, 134], hip: [100, 134], kn: [138, 134], ft: [124, 96], el: [46, 156], ha: [60, 140], eq: () => bench(26, 144, 150, 144) }),
  ] },
  mollets: { t: 'Mollets', poses: [
    P(S({ eq: () => '' })),
    P(S({ head: [100, 18], sh: [100, 38], hip: [100, 94], kn: [101, 134], ft: [104, 176], eq: () => '' })),
  ] },
  crunch: { t: 'Crunch', poses: [
    P({ head: [30, 166], sh: [50, 170], hip: [104, 174], kn: [132, 142], ft: [160, 180], el: [36, 150], ha: [26, 160], eq: () => '' }),
    P({ head: [52, 132], sh: [64, 148], hip: [104, 174], kn: [132, 142], ft: [160, 180], el: [54, 126], ha: [46, 136], eq: () => '' }),
  ] },
  gainage: { t: 'Gainage', poses: [
    P({ head: [40, 122], sh: [56, 132], hip: [112, 142], kn: [144, 150], ft: [176, 160], el: [56, 160], ha: [80, 160], eq: () => '', fl: 160 }),
  ] },
  releve: { t: 'Relevé de jambes', poses: [
    P(S({ head: [100, 46], sh: [100, 66], el: [102, 38], ha: [104, 12], hip: [100, 122], kn: [102, 158], ft: [100, 192], eq: () => bar(12, 50, 150) })),
    P(S({ head: [100, 46], sh: [100, 66], el: [102, 38], ha: [104, 12], hip: [100, 122], kn: [138, 112], ft: [170, 104], eq: () => bar(12, 50, 150) })),
  ] },
  swing: { t: 'Swing', poses: [
    P({ head: [136, 78], sh: [124, 84], hip: [80, 104], kn: [96, 144], ft: [90, 186], el: [112, 112], ha: [96, 134], eq: (j) => `<circle class="eq f" cx="${j.ha[0]}" cy="${j.ha[1] + 6}" r="8"/>` }),
    P(S({ el: [124, 62], ha: [150, 54], eq: (j) => `<circle class="eq f" cx="${j.ha[0] + 6}" cy="${j.ha[1]}" r="8"/>` })),
  ] },
  marche: { t: 'Marche du fermier', poses: [
    P(S({ kn: [110, 146], ft: [116, 186], kn2: [94, 146], ft2: [86, 186], eq: (j) => dumb(j.ha) })),
    P(S({ kn: [94, 146], ft: [86, 186], kn2: [110, 146], ft2: [116, 186], eq: (j) => dumb(j.ha) })),
  ] },
};

// Quel pictogramme pour quel exercice
const RULES = [
  [/développé convergent/i, 'developpe'], [/shoulder press|épaules haltères debout/i, 'militaire'], [/latérales unilatérales/i, 'lateral'], [/rowing haltères banc/i, 'rowing'],
  [/kickback machine/i, 'sdt'], [/haltères couché/i, 'nuque'], [/woodchopper|rotation buste/i, 'gainage'], [/glute ham/i, 'legcurl'], [/donkey/i, 'mollets'],
  [/rowing inversé/i, 'tractions'], [/crunch inversé/i, 'releve'], [/curl incliné/i, 'curl'], [/y-raise/i, 'oiseau'], [/tirage vertical/i, 'tirage'], [/unilatérales poulie/i, 'triceps'],
  [/svend|pull-over haltère/i, 'ecarte'], [/incliné/i, 'incline'], [/écarté|pec deck/i, 'ecarte'], [/pompes piquées/i, 'militaire'], [/pompes/i, 'pompes'], [/dips/i, 'dips'],
  [/développé couché|développé décliné|développé machine|jm press|prise serrée/i, 'developpe'], [/militaire|haltères assis|arnold|épaules machine|landmine/i, 'militaire'],
  [/latérales|frontales|y-raise|rowing menton/i, 'lateral'], [/oiseau|face pull|rotations externes/i, 'oiseau'], [/kickback poulie|hyperextension|extensions lombaires|good morning/i, 'sdt'],
  [/au-dessus de la tête|nuque|barre au front/i, 'nuque'], [/leg extension|sissy/i, 'legext'], [/extension|kickback/i, 'triceps'], [/curl poignets|inversé|pince|suspension/i, 'curl'],
  [/leg curl|nordic/i, 'legcurl'], [/curl/i, 'curl'], [/tractions|rowing inversé/i, 'tractions'], [/tirage vertical|tirage bras tendus|pull-over poulie/i, 'tirage'],
  [/tirage horizontal|rowing machine|rowing poulie/i, 'tirage_h'], [/rowing|t-bar/i, 'rowing'], [/shrugs/i, 'shrug'],
  [/soulevé|rack pull|swing/i, 'sdt'], [/hip thrust|pont fessier/i, 'hipthrust'], [/fentes|step-up|bulgare/i, 'fente'], [/leg extension|sissy/i, 'legext'],
  [/mollets|corde à sauter/i, 'mollets'], [/relevés|crunch inversé/i, 'releve'], [/crunch|russian|bicycle|dead bug|hollow|roue/i, 'crunch'], [/gainage|mountain|pallof/i, 'gainage'],
  [/fermier/i, 'marche'], [/squat|presse|hack|chaise|adducteurs|abducteurs|marche latérale|pendulum|belt/i, 'squat'],
];
export const patternOf = (n) => (RULES.find(([r]) => r.test(n)) || [0, 'curl'])[1];
// Prise des mains
export function prise(e) {
  const n = e.n.toLowerCase();
  if (/marteau|neutre|corde/.test(n)) return 'Prise neutre : paumes face à face, comme pour tenir un marteau.';
  if (/supination|curl(?! poignets inversé)(?!.*inversé)|chin/.test(n) && !/inversé/.test(n)) return 'Prise en supination : paumes vers le haut, ou vers toi.';
  if (/pronation|inversé|tractions|rowing barre|tirage|développé|shrugs|soulevé|militaire|barre au front/.test(n)) return 'Prise en pronation : paumes vers le bas, ou vers l’avant.';
  return '';
}
// Erreurs fréquentes par mouvement
export const ERREURS = {
  developpe: ['Décoller les fesses du banc pour pousser plus lourd.', 'Faire rebondir la barre sur la poitrine.'],
  incline: ['Banc trop relevé : ce sont alors les épaules qui travaillent.', 'Descendre trop haut, vers le cou.'],
  ecarte: ['Plier les coudes en cours de route : ça devient un développé.', 'Descendre trop bas et forcer sur l’épaule.'],
  pompes: ['Laisser tomber les hanches.', 'Écarter les coudes à 90° du corps.'],
  dips: ['Descendre trop bas, épaules en avant.', 'Hausser les épaules vers les oreilles.'],
  militaire: ['Cambrer fort le bas du dos.', 'Pousser la barre devant le visage au lieu de la monter droite.'],
  lateral: ['Donner de l’élan avec le dos.', 'Monter les mains plus haut que les coudes.'],
  oiseau: ['Remonter le buste pendant la série.', 'Tirer avec les trapèzes plutôt qu’avec l’arrière d’épaule.'],
  curl: ['Balancer le buste pour monter.', 'Avancer les coudes en haut du mouvement.'],
  triceps: ['Laisser les coudes partir vers l’avant.', 'Se pencher sur la charge pour pousser avec le poids du corps.'],
  nuque: ['Écarter les coudes.', 'Cambrer le dos.'],
  tirage: ['Tirer derrière la nuque.', 'Se pencher très en arrière et tirer avec le dos.'],
  tractions: ['Faire des demi-répétitions.', 'Se balancer pour s’aider.'],
  rowing: ['Arrondir le dos.', 'Se redresser en cours de série.'],
  tirage_h: ['Se balancer d’avant en arrière.', 'Hausser les épaules en tirant.'],
  shrug: ['Faire des rotations d’épaules.', 'Plier les bras.'],
  squat: ['Genoux qui rentrent vers l’intérieur.', 'Talons qui décollent du sol.'],
  fente: ['Genou avant qui dépasse largement la pointe du pied.', 'Buste qui s’effondre vers l’avant.'],
  sdt: ['Arrondir le bas du dos.', 'Éloigner la barre des jambes.'],
  hipthrust: ['Cambrer le dos au lieu de serrer les fesses.', 'Pousser avec les pointes de pieds.'],
  legext: ['Donner un coup de pied sec.', 'Décoller les fesses du siège.'],
  legcurl: ['Décoller les hanches du banc.', 'Lâcher la charge en descente.'],
  mollets: ['Rebondir en bas du mouvement.', 'Amplitude trop courte.'],
  crunch: ['Tirer sur la nuque avec les mains.', 'Remonter tout le dos jusqu’en position assise.'],
  gainage: ['Fesses trop hautes ou trop basses.', 'Bloquer sa respiration.'],
  releve: ['Se balancer.', 'Lever seulement les jambes sans enrouler le bassin.'],
  swing: ['Lever avec les bras.', 'Faire un squat au lieu d’une bascule des hanches.'],
  marche: ['Laisser les épaules s’affaisser.', 'Marcher trop vite et perdre le gainage.'],
};

function figure(j, ghost) {
  const L = (a, b, c = '') => (a && b ? `<path class="lb ${c}" d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}"/>` : '');
  const far = j.front ? '' : `${L(j.hip, j.kn2 || j.kn, 'far')}${L(j.kn2 || j.kn, j.ft2 || j.ft, 'far')}${L(j.sh, j.el2 || j.el, 'far')}${L(j.el2 || j.el, j.ha2 || j.ha, 'far')}`;
  const front = j.front
    ? `${L(j.hip, j.kn)}${L(j.kn, j.ft)}${L(j.hip2, j.kn2)}${L(j.kn2, j.ft2)}${L(j.sh, j.el)}${L(j.el, j.ha)}${L(j.sh2, j.el2)}${L(j.el2, j.ha2)}<path class="tr" d="M${j.sh[0]} ${j.sh[1]}L${j.sh2[0]} ${j.sh2[1]}L${j.hip2[0]} ${j.hip2[1]}L${j.hip[0]} ${j.hip[1]}Z"/>`
    : `<path class="tr" d="M${j.sh[0]} ${j.sh[1]}L${j.hip[0]} ${j.hip[1]}"/>${L(j.hip, j.kn)}${L(j.kn, j.ft)}${L(j.sh, j.el)}${L(j.el, j.ha)}`;
  return `<g class="${ghost ? 'ghost' : ''}">${far}${front}<circle class="hd" cx="${j.head[0]}" cy="${j.head[1]}" r="11"/>${j.eq ? j.eq(j) : ''}</g>`;
}
// Illustrations réalistes disponibles (assets/demos/<mouvement>.jpg) : elles remplacent les schémas
export const IMGS = new Set(['developpe', 'incline', 'ecarte', 'pompes', 'dips', 'militaire', 'lateral', 'curl', 'nuque', 'tirage', 'tractions', 'rowing', 'tirage_h', 'shrug', 'squat', 'fente', 'sdt', 'hipthrust', 'legext', 'legcurl', 'mollets', 'crunch', 'gainage', 'releve', 'marche', 'oiseau', 'triceps'])
// Exercices trop différents de l'image de leur mouvement : ils gardent le schéma
const NOIMG = /pull-over|svend|dips banc|pompes piquées|landmine|frontales|rowing menton|poignets|suspension|pince|barre au front|bras tendus|rowing inversé|haltère un bras|presse|chaise|adducteurs|abducteurs|marche latérale|pistol|step-up|lombaires|good morning|swing|kickback poulie|hyperextension|terre une jambe|pont fessier|sissy|nordic|corde à sauter|mollets assis|crunch poulie|crunch machine|russian|roue|dead bug|hollow|gainage latéral|mountain|pallof|crunch inversé|face pull|rotations externes|^kickback|extension machine/i;
// 2e lot : une image par exercice (assets/demos/v<numéro>.jpg), numéros de la 2e liste envoyée à Evan
const VNUM = { 'Pull-over haltère': 1, 'Développé Svend': 2, 'Rowing haltère un bras': 3, 'Tirage bras tendus': 4, 'Pull-over poulie': 4, 'Face pull': 5, 'Rowing inversé': 6, 'Rotations externes': 7, 'Élévations frontales': 8, 'Rowing menton': 9, 'Landmine press': 10, 'Pompes piquées': 11, 'Barre au front': 12, 'Kickback': 13, 'Dips banc': 14, 'Extension machine': 15, 'Curl poignets': 16, 'Curl poignets inversé': 16, 'Suspension à la barre': 17, 'Pince disques': 18, 'Crunch poulie': 19, 'Crunch machine': 20, 'Gainage latéral': 21, 'Russian twist': 22, 'Roue abdominale': 23, 'Mountain climbers': 24, 'Dead bug': 25, 'Pallof press': 26, 'Hollow hold': 27, 'Crunch inversé': 28, 'Presse à cuisses': 29, 'Step-up': 30, 'Sissy squat': 31, 'Chaise contre le mur': 32, 'Adducteurs machine': 33, 'Abducteurs machine': 34, 'Squat pistol': 35, 'Nordic curl': 36, 'Soulevé de terre une jambe': 37, 'Kettlebell swing': 38, 'Pont fessier': 39, 'Kickback poulie': 40, 'Marche latérale élastique': 41, 'Hyperextension fessiers': 42, 'Extensions lombaires': 42, 'Good morning': 43, 'Mollets assis': 44, 'Mollets presse': 45, 'Corde à sauter': 46 };
const VONE = new Set([17, 18, 21, 27, 32]); // une seule pose
export const VAVAIL = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46]);
export function demo(e) {
  if (e.perso) return { k: 'perso', html: '<div class="card s-tips"><small>Ton exercice</small><p>Pas d’illustration pour un exercice créé par toi. Le corps au-dessus montre ce qu’il travaille.</p></div>' };
  const vn = VNUM[e.n];
  if (vn && VAVAIL.has(vn)) return { k: patternOf(e.n), html: `<div class="dm-img"><img src="assets/demos/v${vn}.jpg" alt="" loading="lazy">${VONE.has(vn) ? '<div class="one"><small>Position à tenir</small></div>' : '<div><small>Départ</small><small>Arrivée</small></div>'}</div>` };
  const k = patternOf(e.n), p = PATTERNS[k], fr = !!p.front;
  if (IMGS.has(k) && !NOIMG.test(e.n)) return { k, html: `<div class="dm-img"><img src="assets/demos/${k}.jpg" alt="" loading="lazy">${p.poses.length > 1 ? '<div><small>Départ</small><small>Arrivée</small></div>' : '<div class="one"><small>Position à tenir</small></div>'}</div>` };
  const pose = (j, lab) => `<div class="dm-p"><svg viewBox="-10 -14 220 214">${j.fl ? `<path class="fl" d="M10 ${j.fl}H190"/>` : floor}${figure({ ...j, front: fr })}</svg><small>${lab}</small></div>`;
  return { k, html: `<div class="dm ${p.poses.length > 1 ? '' : 'one'}">${p.poses.map((j, i) => pose(j, p.poses.length > 1 ? (i ? 'Arrivée' : 'Départ') : 'Position')).join('')}</div>` };
}
export const DEMO_CSS = `
.dm-img{margin:12px 0;border-radius:18px;overflow:hidden;background:#000}.dm-img img{display:block;width:100%;height:auto}.dm-img div{display:grid;grid-template-columns:1fr 1fr;text-align:center;padding:2px 0 10px}.dm-img small{font-size:12px;font-weight:700;color:var(--mute)}
.dm{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.dm.one{grid-template-columns:1fr}.dm.one .dm-p{max-width:58%;margin:0 auto}
.dm-p{background:rgba(0,0,0,.25);border-radius:18px;padding:8px 8px 10px;text-align:center}
.dm-p svg{width:100%;height:auto;display:block}
.dm-p small{font-size:12px;font-weight:700;color:var(--mute)}
.dm .lb,.dm .tr{fill:none;stroke:#F2F4F8;stroke-width:9;stroke-linecap:round;stroke-linejoin:round}
.dm .tr{stroke-width:13}.dm path.tr[d$="Z"]{fill:#F2F4F8;stroke-width:6}
.dm .lb.far{stroke:rgba(242,244,248,.38)}
.dm .hd{fill:#F2F4F8}
.dm .eq{fill:none;stroke:#FF3B12;stroke-width:5;stroke-linecap:round}.dm .eq.f{fill:#FF3B12;stroke-width:2}.dm .eq.thin{stroke-width:2.5;opacity:.8}
.dm .fl{stroke:rgba(255,255,255,.15);stroke-width:2}
`;
