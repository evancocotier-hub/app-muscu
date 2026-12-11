// Ordre des sections de gauche à droite. Pour ajouter une 5e section :
// créer son fichier dans ce dossier, puis l'ajouter à cette liste.
import agenda from './agenda.js';
import nourriture from './nourriture.js';
import profil from './profil.js';
import seance from './seance.js';
import sante from './sante.js';

export const modules = [agenda, nourriture, profil, seance, sante];
export const HOME = 'profil'; // la page sur laquelle l'app s'ouvre toujours
