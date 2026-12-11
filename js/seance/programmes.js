// Programmes prêts à lancer, échauffements et retours au calme.
// Une ligne d'exo : [id, séries, répétitions, repos en secondes]
export const PROGRAMMES = [
  { id: 'fb', n: 'Full body', d: '3 séances par semaine, tout le corps à chaque fois. Idéal pour démarrer une prise de masse.', s: [
    { t: 'Full body A', x: [['squat', 4, 8, 150], ['developpe-couche', 4, 8, 150], ['rowing-barre', 4, 10, 120], ['developpe-halteres-assis', 3, 10, 90], ['curl-barre-ez', 3, 12, 60], ['extensions-poulie-corde', 3, 12, 60], ['gainage-planche', 3, 40, 45]] },
    { t: 'Full body B', x: [['souleve-de-terre-roumain-halteres', 4, 10, 120], ['developpe-incline-halteres', 4, 10, 120], ['tractions-pronation', 4, 8, 120], ['fentes-bulgares', 3, 10, 90], ['elevations-laterales', 3, 15, 60], ['curl-marteau', 3, 12, 60], ['releves-de-jambes-suspendu', 3, 12, 45]] },
  ] },
  { id: 'hb', n: 'Haut / Bas', d: '4 séances par semaine : 2 haut du corps, 2 bas du corps. Plus de volume par muscle.', s: [
    { t: 'Haut du corps', x: [['developpe-couche', 4, 8, 150], ['rowing-barre', 4, 8, 120], ['developpe-incline-halteres', 3, 10, 90], ['tirage-vertical', 3, 10, 90], ['elevations-laterales', 3, 15, 60], ['curl-halteres-alterne', 3, 12, 60], ['barre-au-front', 3, 12, 60]] },
    { t: 'Bas du corps', x: [['squat', 4, 8, 150], ['souleve-de-terre-jambes-tendues', 4, 10, 120], ['presse-a-cuisses', 3, 12, 90], ['leg-curl-assis', 3, 12, 60], ['hip-thrust', 3, 10, 90], ['mollets-debout', 4, 15, 45], ['crunch-poulie', 3, 15, 45]] },
  ] },
  { id: 'ppl', n: 'Push / Pull / Legs', d: 'Pousser, tirer, jambes. 3 à 6 séances par semaine, chaque muscle bien isolé.', s: [
    { t: 'Push · Pecs épaules triceps', x: [['developpe-couche', 4, 8, 150], ['developpe-incline-halteres', 3, 10, 90], ['developpe-militaire', 3, 8, 120], ['ecarte-poulie-vis-a-vis', 3, 12, 60], ['elevations-laterales', 4, 15, 60], ['extensions-poulie-corde', 3, 12, 60], ['extensions-au-dessus-de-la-tete', 3, 12, 60]] },
    { t: 'Pull · Dos biceps', x: [['tractions-pronation', 4, 8, 120], ['rowing-barre', 4, 8, 120], ['tirage-horizontal', 3, 10, 90], ['face-pull', 3, 15, 60], ['shrugs-halteres', 3, 12, 60], ['curl-barre', 3, 10, 60], ['curl-incline', 3, 12, 60]] },
    { t: 'Legs · Jambes', x: [['squat', 4, 8, 150], ['souleve-de-terre-jambes-tendues', 4, 10, 120], ['presse-a-cuisses', 3, 12, 90], ['leg-extension', 3, 15, 60], ['leg-curl-allonge', 3, 12, 60], ['mollets-debout', 4, 15, 45]] },
  ] },
];
// Échauffement : cardio puis mobilité des articulations du jour
export const CARDIO = ['Vélo', 'Rameur', 'Tapis incliné', 'Corde à sauter'];
export const MOBILITE = {
  haut: ['Cercles de bras, 10 dans chaque sens', 'Rotations d’épaules, 10 vers l’avant et vers l’arrière', 'Écartés à l’élastique, 15 reps', 'Rotations des poignets, 10 dans chaque sens', 'Pompes lentes, 8 reps'],
  bas: ['Rotations de hanches, 10 dans chaque sens', 'Balancements de jambe, 10 par jambe', 'Squats au poids du corps, 15 reps', 'Fentes dynamiques, 6 par jambe', 'Rotations des chevilles, 10 dans chaque sens'],
};
// Retour au calme : étirements, 30 secondes chacun
export const ETIREMENTS = {
  pecs: 'Pecs : bras contre un encadrement de porte, avance doucement le buste',
  dos: 'Dos : suspends-toi à la barre, ou posture de l’enfant au sol',
  epaules: 'Épaules : bras tendu ramené contre la poitrine avec l’autre main',
  biceps: 'Biceps : bras tendu contre un mur, paume collée, tourne le buste',
  triceps: 'Triceps : main derrière la tête, tire doucement le coude',
  abdos: 'Abdos : allongé sur le ventre, pousse sur les mains, regard au plafond',
  jambes: 'Quadriceps : debout, attrape ta cheville et ramène le talon vers la fesse',
  ischios: 'Ischios : jambe tendue sur un banc, penche-toi en avant dos droit',
  fessiers: 'Fessiers : posture du pigeon, ou cheville posée sur le genou opposé',
  mollets: 'Mollets : mains au mur, jambe arrière tendue, talon au sol',
  avant_bras: 'Avant-bras : bras tendu, tire doucement les doigts vers toi',
};
export const HAUT = ['pecs', 'dos', 'epaules', 'biceps', 'triceps', 'avant_bras'];
