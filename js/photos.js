// Photos de progression : rangées dans le téléphone (IndexedDB), jamais envoyées ailleurs.
const DB = 'muscu-photos', ST = 'photos';
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' });
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const tx = async (mode, f) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(ST, mode); const out = f(t.objectStore(ST)); t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); }); };
export const listPhotos = async () => { try { return (await tx('readonly', (s) => s.getAll())).sort((a, b) => a.d.localeCompare(b.d) || a.id.localeCompare(b.id)); } catch { return []; } };
export const savePhoto = (p) => tx('readwrite', (s) => s.put(p));
export const deletePhoto = (id) => tx('readwrite', (s) => s.delete(id));

// Réduit la photo (720 px, JPEG) pour qu'elle prenne peu de place
export function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = rej; img.src = url;
  });
}
export const POSES = ['Face relâché', 'Double biceps face', 'Profil', 'Dos relâché', 'Double biceps dos', 'Abdos et jambes'];
