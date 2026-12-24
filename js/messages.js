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

// ---------- Vanvan Water : phrases de la jauge d'eau (validées par Evan le 12/12) ----------
// retard sert aussi de texte à la notification de 16 h (eau sous la moitié de l'objectif)
export const EAU = {
  gros: [
    'Un litre cul sec ? C’est pas une soirée d’intégration.',
    'Tout d’un coup, comme les révisions la veille du partiel.',
    'Doucement, t’es pas un réservoir de Clio.',
    'Un litre d’une traite. Le chameau a pris des notes.',
    'Tu bois comme tu réponds à tes messages : tout d’un coup.',
    'T’as fait le plein, tu passes au péage maintenant ?',
    'Respire entre deux gorgées, c’est pas une épreuve de Fort Boyard.',
    'Siroter, c’est mieux. Là, t’as vidé ça comme un pichet au camping.',
    'Même ton plombier est impressionné.',
    'Astuce de pro : étale sur la journée. Mais on respecte l’engagement.',
    'Un litre d’un coup ? Ton estomac aurait aimé un préavis.',
  ],
  atteint: [
    'Bien hydraté, bien récupéré. Vanvan Water approuve.',
    'Objectif atteint. Tes muscles t’envoient un vocal de remerciement.',
    'Plein fait. Range la gourde, sors la confiance.',
    'Hydratation validée. Ta peau va briller plus que ton ex sur Insta.',
    'Objectif plié. Même ta plante verte est jalouse.',
    'C’est carré. Tes reins te mettent cinq étoiles.',
    'Mission accomplie. Tu peux marcher la tête haute jusqu’aux toilettes.',
    'Objectif atteint, sans faire de bruit. La classe.',
  ],
  // objectif dépassé : de plus en plus lourd plus on dépasse (1er et 2e ajout en trop : niveau 1, 3e et 4e : niveau 2, ensuite niveaux 2 et 3 mélangés)
  depasse: [
    [
      'Ça va, Aquaman, l’objectif est loin derrière.',
      'T’es plus frais qu’un rosé en juillet.',
      'Bois avec modération. Même l’eau.',
      'Encore ? Tu bosses à la source ou quoi ?',
    ],
    [
      'Garde-en un peu pour le Ricard de ce soir.',
      'T’es fada, qu’est-ce qui t’arrive ?',
      'Tu comptes remplir la piscine ?',
      'Calme-toi, on va te confondre avec une fontaine de place publique.',
      'Tu vas finir par faire des vagues en marchant.',
    ],
    [
      'Les toilettes vont te connaître par cœur.',
      'À ce stade, tu es un chameau.',
      'À ce rythme, on va te déclarer nappe phréatique.',
      'Troisième fois aux toilettes en une heure. Tu connais le chemin.',
      'Ta vessie vient de poser sa démission.',
      'Encore un verre et on t’envoie un maître-nageur.',
    ],
  ],
  retard: [
    'Ta gourde t’a écrit. T’as laissé en vu.',
    'Il est 16 h et t’es à moitié sec. Même un cactus boit plus que toi.',
    'T’es plus sec que le dernier message de ton ex. Un verre, vite.',
    'Tes muscles réclament de l’eau, pas des excuses.',
    'Petit rappel : l’eau, c’est gratuit. Contrairement à ta créatine.',
    'Là, tu ressembles à un pruneau. Un grand verre et on n’en parle plus.',
  ],
  premier: [
    'Premier verre. La journée peut officiellement commencer.',
    'Le moteur démarre. Continue comme ça.',
    'Bonne entrée en matière. Le chameau surveille.',
  ],
  moins: [
    'Retour en arrière ? On fait comme si on avait rien vu.',
    'Erreur de saisie ou t’as recraché ? On juge pas.',
    'On retire. Le chameau est déçu, mais il comprend.',
  ],
};
// Vannes de Noël (affichées seulement quand l'ambiance de Noël est active)
export const NOEL = {
  repos: [
    'Respire. La bûche de ce soir ne va pas se brûler toute seule.',
    'Même les rennes font des pauses. Courtes, les pauses.',
    'Profite du repos. Tonton va bientôt te demander combien tu soulèves.',
    'Une gorgée de Vanvan Water. Le champagne, c’est après.',
    'Chaque série, c’est une tranche de foie gras d’amortie.',
    'Le Père Noël fait le tour du monde en une nuit. Toi, il te reste juste quelques séries.',
    'Souffle. Les cadeaux, ça se porte mieux avec du dos.',
  ],
  cadeau: [
    'Bon pour une deuxième part de bûche. Signé : ton coach.',
    'Pas de chaussettes cette année. Juste des muscles qui tremblent.',
    'Des courbatures. Livrées demain matin, sans ticket de retour.',
    'Le Père Noël a vérifié sa liste : toi, t’as été sérieux.',
    'T’as soulevé plus lourd que sa hotte. Il cherche un stagiaire.',
    'Un tee-shirt une taille en dessous. Pour le réveillon, on montre les bras.',
    'Bon valable pour une sieste devant un téléfilm de Noël.',
  ],
  table: [
    'La dinde, c’est ta meilleure alliée : presque 30 g de protéines aux 100 g. Reprends-en.',
    'Foie gras : beaucoup de calories, peu de protéines, zéro regret.',
    'La bûche, c’est des glucides. Donc de l’énergie. Donc c’est stratégique.',
    'Huîtres, saumon, dinde : le réveillon est presque un repas de sportif. Presque.',
    'Mamie te ressert ? On ne dit pas non à mamie. C’est de la prise de masse.',
    'Les papillotes : une, ça va. La boîte entière, note-la quand même.',
  ],
  eau: [
    'Un grand verre entre deux coupes. Ton 25 au matin te dira merci.',
    'Hydraté comme un sapin le 1er décembre. Pas comme celui du 6 janvier.',
    'Même les rennes boivent avant de décoller. Bien joué.',
    'Vanvan Water, cuvée de Noël. Légère, minérale, zéro mal de crâne.',
  ],
};
// Tirage sans répétition : on épuise toute la liste avant de revoir une phrase (mémorisé entre les ouvertures)
export function tirer(nom, list) {
  const k = 'muscu.bag.' + nom; let bag;
  try { bag = JSON.parse(localStorage.getItem(k)) || []; } catch { bag = []; }
  bag = bag.filter((i) => i < list.length);
  if (!bag.length) { const last = +localStorage.getItem(k + '.last'); bag = list.map((_, i) => i).filter((i) => list.length < 2 || i !== last); }
  const i = bag.splice(Math.floor(Math.random() * bag.length), 1)[0];
  try { localStorage.setItem(k, JSON.stringify(bag)); localStorage.setItem(k + '.last', i); } catch {}
  return list[i];
}
