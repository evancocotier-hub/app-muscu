// BINÔME · serveur de rappels (Cloudflare Worker, offre gratuite)
// Un seul fichier, aucune dépendance. À coller tel quel dans l'éditeur Cloudflare.
// Besoins : une base KV liée sous le nom KV, un déclencheur Cron « */15 * * * * »,
// et une file d'attente (Queue) liée sous le nom REPOS, que ce même Worker consomme (fin du repos).
// Les clés de notification (VAPID) sont créées toutes seules au premier appel et gardées dans la KV.

const MSG_URL = 'https://evancocotier-hub.github.io/app-muscu/notifs.json'; // les phrases, modifiables sans toucher au serveur
const CAP = 3;              // jamais plus de 3 rappels par jour
const CALME = [8 * 60, 22 * 60]; // rien avant 8 h ni après 22 h
const GROUPE = 30;          // deux rappels à moins de 30 min d'écart partent ensemble
const RETARD = 90;          // un rappel manqué de plus de 90 min est abandonné

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...CORS } });

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    try {
      if (url.pathname === '/key') return json({ key: (await vapid(env)).pub });
      if (req.method === 'POST' && url.pathname === '/sync') {
        const b = await req.json();
        if (!okId(b.id)) return json({ error: 'id' }, 400);
        const old = (await env.KV.get('u:' + b.id, 'json')) || {};
        const u = { ...old, ...b.state, sub: b.sub ?? old.sub, maj: Date.now() };
        if (b.sub === null) delete u.sub;
        await env.KV.put('u:' + b.id, JSON.stringify(u));
        const ids = (await env.KV.get('users', 'json')) || [];
        if (!ids.includes(b.id)) { ids.push(b.id); await env.KV.put('users', JSON.stringify(ids)); }
        return json({ ok: true });
      }
      if (req.method === 'POST' && url.pathname === '/repos') {
        if (!env.REPOS) return json({ error: 'file REPOS absente' }, 503);
        const b = await req.json(), recu = Date.now();
        if (!okId(b.id) || !okId(b.r)) return json({ error: 'id' }, 400);
        if (b.stop) { await env.KV.put(`stop:${b.id}:${b.r}`, '1', { expirationTtl: 3600 }); return json({ ok: true }); }
        if (!(b.dans > 0 && b.dans <= REPOS_MAX)) return json({ error: 'durée' }, 400);
        if (!(await env.KV.get('u:' + b.id, 'json'))?.sub) return json({ error: 'pas abonné' }, 404);
        await env.REPOS.send({ id: b.id, r: b.r, fin: recu + b.dans, txt: String(b.txt || '').slice(0, 120) },
          { contentType: 'json', delaySeconds: Math.max(0, Math.floor((b.dans - AVANCE) / 1000)) });
        return json({ ok: true });
      }
      if (req.method === 'POST' && url.pathname === '/test') {
        const b = await req.json();
        const u = okId(b.id) && (await env.KV.get('u:' + b.id, 'json'));
        if (!u?.sub) return json({ error: 'pas abonné' }, 404);
        const M = await phrases();
        const r = await push(env, u.sub, { title: pick(M.test.titres), body: fill(pick(M.test.textes), { prenom: u.prenom || '' }), page: 'profil', tag: 'test' });
        return json({ ok: r.ok, status: r.status });
      }
      if (url.pathname === '/') return new Response(`BINÔME rappels : en ligne. Fin du repos : ${env.REPOS ? 'branchée' : 'pas encore branchée'}.`, { headers: CORS });
      return json({ error: 'introuvable' }, 404);
    } catch (e) { return json({ error: String(e?.message || e) }, 500); }
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(tour(env, new Date(ev.scheduledTime || Date.now()))); },
  async queue(batch, env) { await Promise.all(batch.messages.map((m) => finRepos(env, m))); },
};

// ---------- Fin du chrono de repos ----------
// La file réveille le Worker un peu en avance, il attend la seconde exacte, puis vérifie que le repos n'a pas été annulé.
const AVANCE = 8000, REPOS_MAX = 20 * 60e3, PERIME = 60e3;
async function finRepos(env, m) {
  const { id, r, fin, txt } = m.body;
  try {
    const reste = fin - Date.now();
    if (reste > 0) await new Promise((ok) => setTimeout(ok, reste));
    if (Date.now() - fin > PERIME || (await env.KV.get(`stop:${id}:${r}`))) return m.ack();
    const u = await env.KV.get('u:' + id, 'json');
    if (!u?.sub) return m.ack();
    const M = await phrases();
    const res = await push(env, u.sub, { title: pick(M.repos.titres), body: txt || pick(M.repos.textes), page: 'seance', tag: 'repos' }, { TTL: '60', Urgency: 'high' });
    if (res.status === 429 || res.status >= 500) m.retry(); else m.ack();
  } catch { m.retry(); }
}

const okId = (id) => typeof id === 'string' && /^[a-z0-9]{8,40}$/.test(id);

// ---------- Le tour de garde, toutes les 15 minutes ----------
export async function tour(env, now = new Date()) {
  const ids = (await env.KV.get('users', 'json')) || [];
  let M = null;
  for (const id of ids) {
    const u = await env.KV.get('u:' + id, 'json');
    if (!u?.sub) continue;
    const L = local(u.tz || 'Europe/Paris', now);
    const logK = `log:${id}:${L.jour}`, log = (await env.KV.get(logK, 'json')) || [];
    M ||= await phrases();
    const n = aEnvoyer(u, L, log);
    if (!n) continue;
    const msg = composer(n, u, M);
    const r = await push(env, u.sub, msg);
    if (r.status === 404 || r.status === 410) { delete u.sub; await env.KV.put('u:' + id, JSON.stringify(u)); continue; }
    if (r.ok) await env.KV.put(logK, JSON.stringify([...log, ...n.map((c) => c.k)]), { expirationTtl: 3 * 86400 });
  }
}

// Heure et date locales de l'utilisateur
export function local(tz, d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' })
    .formatToParts(d).map((x) => [x.type, x.value]));
  return { jour: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute, wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) };
}
const hm = (s) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
const fmtH = (m) => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`.replace('h00', 'h');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wdOf = (k) => { const [Y, M, D] = k.split('-').map(Number); return new Date(Date.UTC(Y, M - 1, D)).getUTCDay(); };
// Événements de l'agenda pour un jour (y compris ceux répétés chaque semaine)
const eventsOn = (u, jour, wd) => (u.agenda || []).filter((e) => e.d === jour || (e.rep === 'hebdo' && e.d <= jour && wdOf(e.d) === wd)).sort((a, b) => hm(a.h) - hm(b.h));

// Les rappels possibles aujourd'hui, avec leur heure idéale
export function candidats(u, L) {
  const pr = { seance: true, eau: true, crea: true, ...(u.prefs || {}) };
  const evs = eventsOn(u, L.jour, L.wd), seance = evs.find((e) => e.type === 'seance');
  const faite = (u.faits || []).includes(L.jour);
  const c = [];
  if (pr.seance && seance && !faite) {
    const h = hm(seance.h), at = Math.max(h - 180, 7 * 60 + 30);
    if (at <= h - 45) c.push({ k: 'seance', at, v: { h: fmtH(h), t: seance.t || 'Ta séance' } });
  }
  if (pr.eau) {
    const obj = Math.round(((u.poids || 70) * 35 + (seance || faite ? 500 : 0)) / 100) * 100, bu = (u.eau || {})[L.jour] || 0;
    if (bu < obj / 2) c.push({ k: 'eau', at: 16 * 60, v: { bu: litres(bu), obj: litres(obj), reste: litres(obj - bu) } });
  }
  if (pr.crea && !(u.crea || {})[L.jour]) {
    let at, k = 'crea';
    if (seance && !faite) { at = clamp(hm(seance.h) - 120, 9 * 60, 21 * 60); k = 'creaSeance'; }
    else {
      // l'app apprend l'heure à laquelle tu la prends d'habitude
      const t = Object.values(u.crea || {}).filter((x) => typeof x === 'string').map(hm).sort((a, b) => a - b);
      const repas = evs.find((e) => e.type === 'repas' && hm(e.h) >= 11 * 60 && hm(e.h) <= 14 * 60);
      at = t.length >= 3 ? t[t.length >> 1] + 20 : repas ? hm(repas.h) + 15 : 12 * 60 + 30;
      at = clamp(at, 9 * 60, 21 * 60);
    }
    c.push({ k, at, v: { h: seance ? fmtH(hm(seance.h)) : '' } });
  }
  return c.sort((a, b) => a.at - b.at);
}

// Ce qui part maintenant (une seule notification, éventuellement groupée)
export function aEnvoyer(u, L, log) {
  if (L.min < CALME[0] || L.min > CALME[1] || log.length >= CAP) return null;
  const sent = (k) => log.includes(k) || (k.startsWith('crea') && log.some((x) => x.startsWith('crea')));
  const c = candidats(u, L).filter((x) => !sent(x.k) && L.min - x.at < RETARD);
  const dus = c.filter((x) => x.at <= L.min);
  if (!dus.length) return null;
  return c.filter((x) => x.at <= L.min + GROUPE);
}

const PRIO = { seance: 0, eau: 1, creaSeance: 2, crea: 2 };
export function composer(n, u, M) {
  n = [...n].sort((a, b) => PRIO[a.k] - PRIO[b.k]);
  const v = { prenom: u.prenom || '', ...Object.assign({}, ...n.map((x) => x.v)) };
  const first = M[n[0].k] || M.crea;
  return {
    title: fill(pick(first.titres), v),
    body: n.map((x) => fill(pick((M[x.k] || M.crea).textes), v)).join('\n'),
    page: { seance: 'seance', eau: 'sante', crea: 'nourriture', creaSeance: 'nourriture' }[n[0].k] || 'profil',
    tag: n.map((x) => x.k).join('+'),
  };
}
const litres = (ml) => ml >= 1000 ? `${(ml / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} L` : `${Math.max(0, ml)} mL`;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '').replace(/^,\s*/, '').replace(/\s+,/g, ',').replace(/\s{2,}/g, ' ').trim();

let cache = null;
async function phrases() {
  if (cache && Date.now() - cache.t < 3600e3) return cache.m;
  let m = SECOURS;
  try { const r = await fetch(MSG_URL, { cf: { cacheTtl: 600 } }); if (r.ok) m = { ...SECOURS, ...(await r.json()) }; } catch {}
  cache = { t: Date.now(), m }; return m;
}
const SECOURS = {
  repos: { titres: ['Repos terminé'], textes: ['La barre t’attend.'] },
  test: { titres: ['Test réussi'], textes: ['Si tu lis ça, les rappels marchent. Va boire un verre d’eau pour fêter ça.'] },
  seance: { titres: ['Séance vers {h}'], textes: ['{t} prévue vers {h}. Mange un vrai repas maintenant.'] },
  eau: { titres: ['Ta gourde s’ennuie'], textes: ['{bu} bus depuis ce matin. On rattrape ça.'] },
  crea: { titres: ['Créatine'], textes: ['Ta dose de créatine t’attend.'] },
  creaSeance: { titres: ['Créatine'], textes: ['Séance vers {h} : c’est le moment de ta créatine.'] },
};

// ---------- Web Push (RFC 8291 + VAPID RFC 8292), avec la cryptographie du navigateur ----------
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

async function vapid(env) {
  let v = await env.KV.get('vapid', 'json');
  if (!v) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    v = { jwk: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)) };
    await env.KV.put('vapid', JSON.stringify(v));
  }
  return v;
}

async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}

export async function chiffrer(sub, texte) {
  const ua = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(auth, secret, cat(enc.encode('WebPush: info\0'), ua, as), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(enc.encode(texte), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([65]), as, ct);
}

export async function jeton(v, endpoint) {
  const aud = new URL(endpoint).origin;
  const h = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const p = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://evancocotier-hub.github.io/app-muscu/' })));
  const k = await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(`${h}.${p}`));
  return `${h}.${p}.${b64u(sig)}`;
}

async function push(env, sub, msg, entetes = {}) {
  const v = await vapid(env);
  return fetch(sub.endpoint, {
    method: 'POST',
    headers: { Authorization: `vapid t=${await jeton(v, sub.endpoint)}, k=${v.pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '3600', Urgency: 'normal', ...entetes },
    body: await chiffrer(sub, JSON.stringify(msg)),
  });
}
