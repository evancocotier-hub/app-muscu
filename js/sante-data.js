// Données santé partagées (accueil + page Santé)
import { store } from './store.js';
import { eventsOn, isDone, key, today, poidsActuel } from './days.js';
export const eauObj = () => { const w = poidsActuel() || 70, sport = eventsOn(today()).some((e) => e.type === 'seance') || isDone(today()); return Math.round((w * 35 + (sport ? 500 : 0)) / 100) * 100; };
export const eauDu = (d) => (store.get('eau') || {})[key(d)] || 0;
export const L = (ml) => ml >= 1000 ? `${(ml / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} L` : `${ml} mL`;
export const somm = () => store.get('sommeil') || {};
export const nuit = (d) => somm()[key(d)];
export const hmin = (m) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
export const SOBJ = 8 * 60;
