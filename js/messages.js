// Le ton de l'app : humain, motivant, un peu d'humour. Aucun emoji.
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

export const AVANT = [
  'Prépare ton sac, pas d’excuse ce soir.',
  'Il ne fait pas beau ? Ça tombe bien, la salle est à l’intérieur.',
  'Tes muscles ne vont pas se construire tout seuls.',
  'Mange un vrai repas avant. Trois chips, ça ne compte pas.',
  'Le toi de dans six mois te dit déjà merci.',
  'Hydrate-toi dès maintenant, tu me remercieras à la dernière série.',
];
export const PENDANT = [
  'Bonne séance, défonce-toi bien. Ça va le faire.',
  'C’est l’heure. Va chercher ce record.',
  'Le canapé t’attendra, lui.',
  'Une série après l’autre. Courage.',
  'La meilleure séance, c’est celle que tu fais.',
];
export const APRES = [
  'Séance terminée ? Note-la dans l’agenda tant que c’est frais.',
  'Bien joué. Protéines, eau, sommeil : le reste du travail se fait maintenant.',
];
export const RECUP = [
  'Tu as déjà travaillé {m} {quand}. Laisse-leur 48 h : c’est pendant la récupération que le muscle se construit.',
  'Encore {m} ? Tu les as déjà sollicités {quand}. Ils méritent un peu de repos, eux aussi.',
];
export const BOIRE = [
  'Et pense à boire. De l’eau surtout. Pas de coca. Une bière pour fêter ça, à la rigueur.',
  'Et bois de l’eau. Beaucoup. Le soda ne compte pas comme une boisson de sportif.',
];
export const msg = (list, v = {}) => fill(pick(list), v);
