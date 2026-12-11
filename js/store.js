// Stockage local sur le téléphone. Une seule clé, versionnée, pour pouvoir faire évoluer les données sans rien perdre.
const KEY = 'muscu.v1';
const empty = () => ({ version: 1, profil: {}, poids: [], seances: [], repas: [], agenda: [], jours: {} });
let data;
try { data = { ...empty(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { data = empty(); }

export const store = {
  get: (k) => data[k],
  set(k, v) { data[k] = v; this.save(); },
  save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} },
  exportJSON: () => JSON.stringify(data, null, 2),
};
