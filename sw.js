// Garde une copie de l'app sur le téléphone pour qu'elle marche sans réseau à la salle.
const CACHE = 'muscu-v127';
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/citations.js', 'js/anatomy.js', 'js/sante-data.js', 'js/nourriture/aliments.js', 'lib/zxing.min.js', 'js/modules/sante.js', 'js/seance/exos.js', 'js/seance/programmes.js', 'js/seance/recup.js', 'js/seance/coach.js', 'js/seance/live.js', 'js/seance/repos.js', 'js/seance/demos.js', 'assets/anatomie.jpg', 'assets/demos/developpe.jpg', 'assets/demos/incline.jpg', 'assets/demos/ecarte.jpg', 'assets/demos/pompes.jpg', 'assets/demos/dips.jpg', 'assets/demos/militaire.jpg', 'assets/demos/lateral.jpg', 'assets/demos/curl.jpg', 'assets/demos/nuque.jpg', 'assets/demos/tirage.jpg', 'assets/demos/tractions.jpg', 'assets/demos/rowing.jpg', 'assets/demos/tirage_h.jpg', 'assets/demos/shrug.jpg', 'assets/demos/squat.jpg', 'assets/demos/fente.jpg', 'assets/demos/sdt.jpg', 'assets/demos/hipthrust.jpg', 'assets/demos/legext.jpg', 'assets/demos/legcurl.jpg', 'assets/demos/mollets.jpg', 'assets/demos/crunch.jpg', 'assets/demos/gainage.jpg', 'assets/demos/releve.jpg', 'assets/demos/marche.jpg', 'assets/demos/oiseau.jpg', 'assets/demos/triceps.jpg', 'assets/demos/v1.jpg', 'assets/demos/v34.jpg', 'assets/demos/v46.jpg', 'assets/demos/v45.jpg', 'assets/demos/v44.jpg', 'assets/demos/v43.jpg', 'assets/demos/v42.jpg', 'assets/demos/v41.jpg', 'assets/demos/v40.jpg', 'assets/demos/v39.jpg', 'assets/demos/v38.jpg', 'assets/demos/v37.jpg', 'assets/demos/v36.jpg', 'assets/demos/v35.jpg', 'assets/demos/v33.jpg', 'assets/demos/v32.jpg', 'assets/demos/v31.jpg', 'assets/demos/v30.jpg', 'assets/demos/v29.jpg', 'assets/demos/v28.jpg', 'assets/demos/v27.jpg', 'assets/demos/v12.jpg', 'assets/demos/v9.jpg', 'assets/demos/v8.jpg', 'assets/demos/v7.jpg', 'assets/demos/v26.jpg', 'assets/demos/v25.jpg', 'assets/demos/v24.jpg', 'assets/demos/v23.jpg', 'assets/demos/v22.jpg', 'assets/demos/v21.jpg', 'assets/demos/v20.jpg', 'assets/demos/v19.jpg', 'assets/demos/v18.jpg', 'assets/demos/v17.jpg', 'assets/demos/v16.jpg', 'assets/demos/v15.jpg', 'assets/demos/v14.jpg', 'assets/demos/v13.jpg', 'assets/demos/v11.jpg', 'assets/demos/v10.jpg', 'assets/demos/v6.jpg', 'assets/demos/v5.jpg', 'assets/demos/v2.jpg', 'assets/demos/v3.jpg', 'assets/demos/v4.jpg', 'js/store.js', 'js/icons.js', 'js/ui.js', 'js/days.js', 'js/messages.js', 'js/push.js', 'js/noel.js', 'js/noel-deco.js', 'js/rappels.js', 'js/onboarding.js', 'js/photos.js', 'js/photoui.js',
  'js/modules/index.js', 'js/modules/agenda.js', 'js/modules/nourriture.js', 'js/modules/profil.js', 'js/modules/seance.js',
  'js/bilan.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => {
    const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res;
  }).catch(() => r)));
});

// Rappels envoyés par le serveur Binôme
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Binôme', {
    body: d.body || '', tag: d.tag || 'audax', icon: 'icons/icon-512.png', badge: 'icons/icon-180.png', data: { page: d.page || 'profil' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const page = (e.notification.data && e.notification.data.page) || 'profil';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs[0];
    if (c) { c.postMessage({ go: page }); return c.focus(); }
    return self.clients.openWindow('./?go=' + page);
  }));
});
