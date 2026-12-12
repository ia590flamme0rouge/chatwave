const express = require('express'), http = require('http'), path = require('path'), fs = require('fs'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
let db = { users: {}, msgs: [], groups: {}, bgs: {}, servers: {}, ai: {}, reads: {} };
const ICE = process.env.ICE ? JSON.parse(process.env.ICE) : [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
// Mémoire : Postgres si DATABASE_URL est défini (permanent), sinon fichier local (perdu sur hébergeur gratuit)
const DBURL = process.env.DATABASE_URL;
const pool = DBURL ? new (require('pg').Pool)({ connectionString: DBURL, ssl: /localhost|127\.0\.0\.1/.test(DBURL) ? false : { rejectUnauthorized: false } }) : null;
const flush = async () => {
  const s = JSON.stringify(db);
  if (pool) await pool.query('insert into store(id,data) values(1,$1) on conflict(id) do update set data=excluded.data', [s]);
  else fs.writeFileSync(FILE, s);
};
let timer;
const save = () => { clearTimeout(timer); timer = setTimeout(() => flush().catch(e => console.error('Sauvegarde échouée :', e.message)), 300); };
async function init() {
  if (pool) {
    await pool.query('create table if not exists store(id int primary key, data text not null)');
    const r = await pool.query('select data from store where id=1');
    if (r.rows[0]) db = JSON.parse(r.rows[0].data);
    console.log('Mémoire : base de données (' + Object.keys(db.users).length + ' comptes)');
  } else {
    try { db = JSON.parse(fs.readFileSync(FILE)); } catch {}
    console.log('Mémoire : fichier local (temporaire sur hébergeur gratuit)');
  }
  db.groups = db.groups || {}; db.bgs = db.bgs || {}; db.servers = db.servers || {}; db.ai = db.ai || {}; db.reads = db.reads || {};
  db.msgs.forEach(x => { if (!x.id) x.id = rid(); });
}
['SIGTERM', 'SIGINT'].forEach(sg => process.on(sg, () => flush().catch(() => {}).finally(() => process.exit(0))));

process.on('uncaughtException', e => console.error('Erreur inattendue :', e && e.message));
process.on('unhandledRejection', e => console.error('Promesse rejetée :', e && e.message));
const app = express();
app.disable('x-powered-by');
app.use((q, r, next) => {
  r.set({
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' wss://" + q.headers.host + " ws://" + q.headers.host + "; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains', 'Cross-Origin-Opener-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()', 'X-Robots-Tag': 'noindex'
  });
  next();
});
const WEB = [path.join(__dirname, 'public'), __dirname].find(d => fs.existsSync(path.join(d, 'index.html')));
if (!WEB) console.error('ERREUR : index.html introuvable (attendu dans public/ ou à côté de server.js)');
const OK = ['index.html', 'app.js', 'avatar3d.js', 'icon.svg', 'manifest.webmanifest', 'sw.js'];
app.get('/', (q, r) => WEB ? r.sendFile(path.join(WEB, 'index.html')) : r.status(500).send('index.html introuvable sur le serveur'));
app.get('/:f', (q, r, next) => WEB && OK.includes(q.params.f) ? r.sendFile(path.join(WEB, q.params.f), e => e && next()) : next());
const server = http.createServer(app);
const ALLOWED = (process.env.ALLOWED_ORIGINS || '').split(',').filter(Boolean);
const wss = new WebSocketServer({ server, maxPayload: 600 * 1024, verifyClient: ({ origin, req }) => {
  if (!origin) return true;
  try { const o = new URL(origin); return o.host === req.headers.host || o.hostname === 'localhost' || ALLOWED.includes(origin); } catch { return false; }
} });
const online = new Map();

const key = n => String(n || '').replace(/\s+/g, ' ').trim().toLowerCase();
const hash = (p, s) => crypto.scryptSync(p, s, 32).toString('hex');
const sha = x => crypto.createHash('sha256').update(String(x)).digest('hex');
const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const hits = new Map();
const peek = (k, ms) => { const now = Date.now(); return (hits.get(k) || []).filter(t => now - t < ms).length; };
const hit = (k, ms) => { const now = Date.now(), a = (hits.get(k) || []).filter(t => now - t < ms); a.push(now); hits.set(k, a); return a.length; };
setInterval(() => { const now = Date.now(); for (const [k, a] of hits) if (!a.length || now - a[a.length - 1] > 86400e3) hits.delete(k); }, 600e3).unref();
const ipOf = q => { const x = String(q.headers['x-forwarded-for'] || '').split(',').map(v => v.trim()).filter(Boolean); return x.length ? x[x.length - 1] : q.socket.remoteAddress; };
const newTok = u => { const t = crypto.randomBytes(24).toString('hex'); u.toks = [...(u.toks || []), sha(t)].slice(-5); delete u.token; return t; };
const pwOk = (u, p) => { const h2 = hash(String(p || ''), u ? u.salt : '00'); return !!u && eq(h2, u.hash); };
const pub = u => ({ name: u.name, serial: u.serial });
// Code de secours (mot de passe oublié) : 12 caractères, affiché une seule fois, stocké haché
const RALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newRec = u => { let c = ''; for (let i = 0; i < 12; i++) c += RALPH[crypto.randomInt(RALPH.length)];
  const salt = crypto.randomBytes(8).toString('hex'); u.rec = { salt, hash: hash(c, salt) }; return c.match(/.{4}/g).join('-'); };
const recOk = (u, c) => { const x = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); const h2 = hash(x, u && u.rec ? u.rec.salt : '00');
  return !!u && !!u.rec && x.length === 12 && eq(h2, u.rec.hash); };
const send = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
const push = (k, o) => (online.get(k) || []).forEach(w => send(w, o));
const gpub = g => ({ id: g.id, name: g.name, owner: db.users[g.owner].name, members: g.members.map(x => db.users[x].name),
  wins: Object.entries(g.wins || {}).map(([x, n]) => ({ name: db.users[x].name, n })) });
const groupsOf = k => Object.values(db.groups).filter(g => g.members.includes(k)).map(gpub);
const PERMS = ['write', 'invite', 'channels', 'roles', 'kick'];
const rid = () => crypto.randomBytes(4).toString('hex');
// ---------- Nouveautés : présence, réactions, accusés de lecture, éphémères, défis ----------
const EPH_MS = +process.env.EPH_MS || 10000, EPH_MAX = 86400e3, DAILY_WINS = 5;
const QUICK = ['❤️', '😂', '👍', '😮', '😢', '🔥', '👏', '🎉'];
// Victoires de défi nécessaires pour débloquer chaque habit / accessoire (index = option du profil)
const LOCK = { hair: [0, 0, 0, 2, 6, 4], hc: [0, 0, 0, 0, 2, 3, 5, 8], top: [0, 0, 0, 1, 2, 3, 4, 6], acc: [0, 0, 3, 8],
  bg: { sunset: 0, ocean: 0, candy: 1, forest: 2, night: 3, lavender: 4, lava: 5, mint: 6 } };
const isOn = k => (online.get(k) || new Set()).size > 0;
const fpub = f => ({ name: f.name, serial: f.serial, ...(f.po === false ? {} : { on: isOn(key(f.name)), seen: f.seen || 0 }) });
const presPush = k => { const x = db.users[k]; if (!x) return;
  const o = { t: 'pres', name: x.name, ...(x.po === false ? { on: null } : { on: isOn(k), seen: x.seen || 0 }) };
  x.friends.forEach(f => push(f, o)); };
// Résout une conversation (ami, groupe ou salon) depuis un message client
function resolveConv(me, u, m) {
  if (m.g) { const g = db.groups[m.g]; if (!g || !g.members.includes(me)) return null;
    return { id: 'g' + g.id, members: g.members, name: () => '#' + g.id, match: x => x.g === g.id }; }
  if (m.s) { const sv = db.servers[m.s]; if (!sv || !(me in sv.members) || !sv.channels.some(c => c.id === m.c)) return null;
    return { id: 's' + sv.id + '/' + m.c, members: Object.keys(sv.members), name: () => '@' + sv.id + '/' + m.c, match: x => x.s === sv.id && x.c === m.c }; }
  const f = key(m.to || m.with); if (!f || !db.users[f] || !u.friends.includes(f)) return null;
  return { id: 'd' + [me, f].sort().join('|'), members: [me, f], name: k2 => db.users[k2 === me ? f : me].name,
    match: x => !x.g && !x.s && ((x.f === me && x.to === f) || (x.f === f && x.to === me)) };
}
const rxOut = x => { const o = {}; Object.entries(x.rx || {}).forEach(([k, e]) => { if (db.users[k]) (o[e] = o[e] || []).push(db.users[k].name); }); return o; };
const outMsg = x => ({ id: x.id, from: db.users[x.f].name, ...(x.to ? { to: db.users[x.to].name } : {}), text: x.text, ts: x.ts,
  ...(x.sys ? { sys: 1 } : {}), ...(x.eph ? { eph: 1, ...(x.exp ? { left: Math.max(0, x.exp - Date.now()) } : {}) } : {}),
  ...(x.rx && Object.keys(x.rx).length ? { rx: rxOut(x) } : {}) });
const hist = rc => db.msgs.filter(x => rc.match(x) && !(x.exp && x.exp <= Date.now())).slice(-200).map(outMsg);
const rcptOf = (rc, me) => { const o = {}; if (db.users[me].rr === false) return o; const r = db.reads[rc.id] || {};
  rc.members.forEach(k => { if (k !== me && r[k] && db.users[k].rr !== false) o[db.users[k].name] = r[k]; }); return o; };
const findMsg = (id, rc) => { for (let i = db.msgs.length - 1; i >= 0; i--) { const y = db.msgs[i]; if (y.id === id && rc.match(y)) return y; } };
// Messages éphémères : supprimés EPH_MS après lecture par tous (ou après 24 h)
setInterval(() => {
  const now = Date.now(), gone = new Set();
  db.msgs.forEach(x => { if (x.eph && ((x.exp && x.exp <= now) || x.ts + EPH_MAX <= now)) gone.add(x); });
  if (!gone.size) return;
  db.msgs = db.msgs.filter(x => !gone.has(x)); save();
  gone.forEach(x => {
    if (x.g) { const g = db.groups[x.g]; if (g) g.members.forEach(k2 => push(k2, { t: 'del', conv: '#' + x.g, id: x.id })); }
    else if (db.users[x.f] && db.users[x.to]) { push(x.f, { t: 'del', conv: db.users[x.to].name, id: x.id }); push(x.to, { t: 'del', conv: db.users[x.f].name, id: x.id }); }
  });
}, 2000).unref();
// Défis de groupe
const chals = new Map(), lastChal = new Map();
const WORDS = ['soleil', 'plage', 'guitare', 'dauphin', 'montagne', 'fromage', 'voiture', 'chocolat', 'papillon', 'tempête', 'ordinateur', 'carnaval', 'télévision', 'éléphant', 'parapluie', 'horizon', 'aventure', 'bateau'];
const PHRASES = ['le chat dort sur le toit', 'vive les vacances en été', 'la vague arrive sur la plage', 'chaque jour est une nouvelle chance', 'le soleil se couche sur la mer', 'les amis sont la meilleure famille'];
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const shuffle = w => { const a = [...w]; do { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } } while (a.join('') === w); return a.join('').toUpperCase(); };
function makeChal(kind) {
  const r = n => crypto.randomInt(n);
  if (kind === 'calc') { const a = 3 + r(17), b = 3 + r(17), op = ['+', '−', '×'][r(3)], v = op === '+' ? a + b : op === '−' ? a - b : a * b;
    return { q: 'Combien font ' + a + ' ' + op + ' ' + b + ' ?', ans: String(v), show: String(v), ms: 30000 }; }
  if (kind === 'type') { const p = PHRASES[r(PHRASES.length)]; return { q: 'Recopie le plus vite : « ' + p + ' »', ans: norm(p), show: p, ms: 40000 }; }
  if (kind === 'word') { const w = WORDS[r(WORDS.length)]; return { q: 'Remets les lettres dans l’ordre : ' + shuffle(w), ans: norm(w), show: w, ms: 30000 }; }
  const n = String(1 + r(100)); return { q: 'Devine le nombre mystère entre 1 et 100 !', ans: n, show: n, ms: 60000, guess: true };
}
const CHN = { calc: 'Calcul éclair', type: 'Course de frappe', word: 'Mot mélangé', guess: 'Nombre mystère' };
function endChal(gid, winner) {
  const ch = chals.get(gid); if (!ch) return;
  clearTimeout(ch.timer); chals.delete(gid); lastChal.set(gid, Date.now());
  const g = db.groups[gid]; if (!g) return;
  let counted = false, text;
  if (winner && db.users[winner]) {
    const wu = db.users[winner], day = new Date().toISOString().slice(0, 10);
    if (ch.joined.size >= 2) {
      if (!wu.dw || wu.dw.d !== day) wu.dw = { d: day, n: 0 };
      if (wu.dw.n < DAILY_WINS) {
        wu.dw.n++; wu.wins = (wu.wins | 0) + 1; g.wins = g.wins || {}; g.wins[winner] = (g.wins[winner] | 0) + 1; counted = true;
        const nu = [];
        ['hair', 'hc', 'top', 'acc'].forEach(k => LOCK[k].forEach((n, i) => { if (n === wu.wins) nu.push([k, i]); }));
        Object.entries(LOCK.bg).forEach(([k, n]) => { if (n === wu.wins) nu.push(['bg', k]); });
        if (nu.length) push(winner, { t: 'unlock', items: nu });
      }
    }
    text = '🏆 ' + wu.name + ' remporte le défi « ' + CHN[ch.kind] + ' » ! Réponse : ' + ch.show + (counted ? ' (+1 ⭐)' : ' (non comptabilisé)');
  } else text = '⏱️ Temps écoulé sur « ' + CHN[ch.kind] + ' » ! Personne n’a trouvé. Réponse : ' + ch.show;
  const x = { id: rid(), f: winner && db.users[winner] ? winner : ch.by, g: gid, text, ts: Date.now(), sys: 1 };
  db.msgs.push(x); save();
  const o = { t: 'msg', id: x.id, from: db.users[x.f].name, to: '#' + gid, text, ts: x.ts, sys: 1 };
  g.members.forEach(k2 => { push(k2, o); push(k2, { t: 'cend', g: '#' + gid, id: ch.id, winner: winner && db.users[winner] ? db.users[winner].name : null, counted }); });
  if (counted) refresh(g.members);
}

const clean = (x, n) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, n);
const perms = (sv, k) => (sv.roles[sv.members[k]] || {}).perms || [];
const can = (sv, k, p) => perms(sv, k).includes(p);
const serversOf = k => Object.values(db.servers).filter(s => k in s.members);
const spub = (sv, k) => ({ id: sv.id, name: sv.name, owner: db.users[sv.owner].name, perms: perms(sv, k),
  roles: Object.entries(sv.roles).map(([id, r]) => ({ id, ...r })),
  members: Object.entries(sv.members).map(([x, r]) => ({ name: db.users[x].name, role: r })), channels: sv.channels });
const mates = k => {
  const st = new Set([k]); (db.users[k].friends || []).forEach(x => st.add(x));
  Object.values(db.groups).filter(g => g.members.includes(k)).forEach(g => g.members.forEach(x => st.add(x)));
  serversOf(k).forEach(v => Object.keys(v.members).forEach(x => st.add(x)));
  return [...st];
};
const profs = k => { const o = {}; mates(k).forEach(x => { const p = db.users[x] && db.users[x].profile; if (p) o[db.users[x].name] = { ...p, w: db.users[x].wins | 0 }; }); return o; };
const refresh = ks => ks.forEach(k => db.users[k] && push(k, state(db.users[k])));
const state = (u, tok) => ({ t: 'state', me: { ...pub(u), hidden: !!u.hidden, hasRec: !!u.rec, wins: u.wins | 0, rr: u.rr !== false, po: u.po !== false }, ...(tok ? { token: tok } : {}), ice: ICE, groups: groupsOf(key(u.name)), servers: serversOf(key(u.name)).map(s => spub(s, key(u.name))), profs: profs(key(u.name)), occ: occState(key(u.name)), friends: u.friends.map(k => fpub(db.users[k])), lock: LOCK });
function login(ws, u, tok) {
  const prev = online.get(ws.k); if (prev) prev.delete(ws);
  if (tok) ws.tokh = sha(tok);
  ws.k = key(u.name);
  const was = isOn(ws.k);
  if (!online.has(ws.k)) online.set(ws.k, new Set());
  online.get(ws.k).add(ws);
  if (!was) presPush(ws.k);
  send(ws, state(u, tok));
}

const SYS = 'Tu es Flamme Rouge 🔥, l’assistante IA de l’appli de messagerie ChatWave. Tu parles français, avec un ton chaleureux et un peu espiègle. Réponses courtes (1 à 3 phrases) sauf si on te demande plus. Tu es une IA, tu ne prétends pas être humaine.';
const VOICE = ' Ta réponse sera lue à voix haute : phrases courtes, pas de markdown, pas d’émojis, pas de listes.';
const rooms = new Map(); // salon vocal / appel de groupe -> Set(clés)
const roomMembers = (room, k) => {
  const id = room.slice(2);
  if (room[0] === 'g') { const g = db.groups[id]; return g && g.members.includes(k) ? g.members : null; }
  if (room[0] === 'v') { const [sid, cid] = id.split('/'), sv = db.servers[sid];
    return sv && k in sv.members && sv.channels.some(c => c.id === cid && c.type === 'voice') ? Object.keys(sv.members) : null; }
  return null;
};
const occ = room => [...(rooms.get(room) || [])].map(x => db.users[x].name);
const occState = k => { const o = {};
  [...serversOf(k).flatMap(sv => sv.channels.filter(c => c.type === 'voice').map(c => 'v:' + sv.id + '/' + c.id)), ...Object.values(db.groups).filter(g => g.members.includes(k)).map(g => 'g:' + g.id)]
    .forEach(r => { if (rooms.has(r)) o[r] = occ(r); }); return o; };
function vleave(k, room) {
  const st = rooms.get(room); if (!st || !st.delete(k)) return;
  const name = db.users[k].name, mem = roomMembers(room, k) || [...st];
  st.forEach(x => push(x, { t: 'vleft', room, from: name }));
  mem.forEach(x => push(x, { t: 'vocc', room, users: occ(room) }));
  if (!st.size) rooms.delete(room);
}
const aiLast = new Map();
async function askAI(me, text, voice) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return 'Je ne suis pas encore branchée : ajoute la variable ANTHROPIC_API_KEY sur le serveur.';
  const h = db.ai[me] = db.ai[me] || [];
  h.push({ role: 'user', content: text, ts: Date.now() });
  try {
    const msgs = h.slice(-20).map(({ role, content }) => ({ role, content }));
    while (msgs.length && msgs[0].role !== 'user') msgs.shift();
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 500, system: SYS + (voice ? VOICE : ''), messages: msgs }),
      signal: AbortSignal.timeout(30000)
    });
    const j = await r.json();
    const out = (j.content || []).map(c => c.text || '').join('').trim();
    if (!out) throw new Error(JSON.stringify(j).slice(0, 200));
    h.push({ role: 'assistant', content: out, ts: Date.now() });
    if (h.length > 60) h.splice(0, h.length - 60);
    save(); return out;
  } catch (e) { h.pop(); console.error('IA :', e.message); return 'Oups, je n’arrive pas à répondre pour le moment.'; }
}

function renameUser(ok, name) {
  const nk = key(name), u = db.users[ok]; u.name = name; if (nk === ok) return;
  db.users[nk] = u; delete db.users[ok];
  Object.values(db.users).forEach(x => { x.friends = x.friends.map(f => f === ok ? nk : f); });
  Object.values(db.groups).forEach(g => { g.members = g.members.map(f => f === ok ? nk : f); if (g.owner === ok) g.owner = nk; });
  Object.values(db.servers).forEach(v => { if (ok in v.members) { v.members[nk] = v.members[ok]; delete v.members[ok]; } if (v.owner === ok) v.owner = nk; });
  db.msgs.forEach(x => { if (x.f === ok) x.f = nk; if (x.to === ok) x.to = nk; if (x.rx && ok in x.rx) { x.rx[nk] = x.rx[ok]; delete x.rx[ok]; } });
  Object.values(db.groups).forEach(g => { if (g.wins && ok in g.wins) { g.wins[nk] = g.wins[ok]; delete g.wins[ok]; } });
  Object.keys(db.reads).forEach(c => { const r = db.reads[c]; if (ok in r) { r[nk] = r[ok]; delete r[ok]; }
    if (c[0] === 'd') { const p = c.slice(1).split('|'); if (p.includes(ok)) { db.reads['d' + p.map(x => x === ok ? nk : x).sort().join('|')] = r; delete db.reads[c]; } } });
  Object.keys(db.bgs).forEach(k => { const p = k.split('|'); if (p.length === 2 && p.includes(ok)) { db.bgs[p.map(x => x === ok ? nk : x).sort().join('|')] = db.bgs[k]; delete db.bgs[k]; } });
  if (db.ai[ok]) { db.ai[nk] = db.ai[ok]; delete db.ai[ok]; }
  const on = online.get(ok); if (on) { online.set(nk, on); online.delete(ok); on.forEach(w => { w.k = nk; }); }
  rooms.forEach(st => { if (st.delete(ok)) st.add(nk); });
}

function handle(ws, m) {
  const err = msg => send(ws, { t: 'err', msg });
  if (m.t === 'register') {
    if (peek('R:' + ws.ip, 3600e3) >= 5) return err('Trop de créations de compte depuis ta connexion. Réessaie plus tard.');
    const name = String(m.name || '').replace(/\s+/g, ' ').trim(), pw = String(m.pw || '');
    if (!/^[\p{L}\p{N} _.-]{3,20}$/u.test(name)) return err('Nom : 3 à 20 caractères (lettres, chiffres, espace, _ . -)');
    if (pw.length < 8 || pw.length > 100) return err('Mot de passe : 8 caractères minimum');
    if (key(pw) === key(name)) return err('Le mot de passe ne doit pas être ton nom');
    if (db.users[key(name)]) return err('Ce nom est déjà pris');
    if (Object.keys(db.users).length >= 5000) return err('Inscriptions fermées pour le moment');
    hit('R:' + ws.ip, 3600e3);
    const salt = crypto.randomBytes(8).toString('hex');
    const u = db.users[key(name)] = { name, salt, hash: hash(pw, salt), serial: 'LX-' + crypto.randomBytes(4).toString('hex').toUpperCase(), toks: [], friends: [] };
    const t = newTok(u), code = newRec(u); save();
    login(ws, u, t);
    return send(ws, { t: 'rec', code });
  }
  if (m.t === 'login') {
    const kn = 'LN:' + key(m.name), ki = 'LI:' + ws.ip;
    if (peek(kn, 600e3) >= 8 || peek(ki, 600e3) >= 30) return err('Trop d’essais. Réessaie dans quelques minutes.');
    const u = db.users[key(m.name)];
    if (!u || !pwOk(u, m.pw)) { hit(kn, 600e3); hit(ki, 600e3); return err('Nom ou mot de passe incorrect'); }
    const t = newTok(u); save();
    return login(ws, u, t);
  }
  if (m.t === 'recover') {
    const kn = 'RC:' + key(m.name), ki = 'RC:' + ws.ip;
    if (peek(kn, 3600e3) >= 5 || peek(ki, 3600e3) >= 15) return err('Trop d’essais. Réessaie plus tard.');
    const u2 = db.users[key(m.name)], pw = String(m.pw || '');
    if (pw.length < 8 || pw.length > 100) return err('Nouveau mot de passe : 8 caractères minimum');
    if (!recOk(u2, m.code)) { hit(kn, 3600e3); hit(ki, 3600e3); return err('Nom ou code de secours incorrect'); }
    if (key(pw) === key(u2.name)) return err('Le mot de passe ne doit pas être ton nom');
    u2.salt = crypto.randomBytes(8).toString('hex'); u2.hash = hash(pw, u2.salt); u2.toks = []; delete u2.token;
    const t = newTok(u2), code = newRec(u2); save();
    (online.get(key(u2.name)) || new Set()).forEach(w => send(w, { t: 'logout' }));
    login(ws, u2, t);
    return send(ws, { t: 'rec', code, reset: true });
  }
  if (m.t === 'resume') {
    if (peek('RI:' + ws.ip, 600e3) >= 60) return send(ws, { t: 'logout' });
    const u = db.users[key(m.name)], t = String(m.token || '');
    const ok = u && t && ((u.toks || []).includes(sha(t)) || (u.token && eq(u.token, t)));
    if (!ok) { hit('RI:' + ws.ip, 600e3); return send(ws, { t: 'logout' }); }
    if (u.token) { u.toks = [...(u.toks || []), sha(t)].slice(-5); delete u.token; save(); }
    ws.tokh = sha(t);
    return login(ws, u);
  }
  const u = ws.k && db.users[ws.k];
  if (!u) return;
  const me = key(u.name);
  if (m.t === 'logout') { u.toks = (u.toks || []).filter(x => x !== ws.tokh); save(); return send(ws, { t: 'logout' }); }
  if (m.t === 'logoutall') { u.toks = []; save(); (online.get(me) || []).forEach(w => send(w, { t: 'logout' })); return; }
  if (m.t === 'recgen') {
    if (peek('CP:' + me, 600e3) >= 5) return err('Trop d’essais, réessaie plus tard');
    if (!pwOk(u, m.pw)) { hit('CP:' + me, 600e3); return err('Mot de passe incorrect'); }
    const code = newRec(u); save(); refresh([me]);
    return send(ws, { t: 'rec', code });
  }
  if (m.t === 'chpw') {
    if (peek('CP:' + me, 600e3) >= 5) return err('Trop d’essais, réessaie plus tard');
    if (!pwOk(u, m.old)) { hit('CP:' + me, 600e3); return err('Ancien mot de passe incorrect'); }
    const np = String(m.pw || ''); if (np.length < 8 || np.length > 100) return err('Nouveau mot de passe : 8 caractères minimum');
    u.salt = crypto.randomBytes(8).toString('hex'); u.hash = hash(np, u.salt); u.toks = [ws.tokh].filter(Boolean); save();
    (online.get(me) || []).forEach(w => w !== ws && send(w, { t: 'logout' }));
    return send(ws, { t: 'ok', msg: 'Mot de passe changé. Les autres appareils sont déconnectés.' });
  }
  if (m.t === 'rename') {
    if (peek('RN:' + me, 3600e3) >= 3) return err('Tu as changé de nom trop souvent. Réessaie plus tard.');
    if (!pwOk(u, m.pw)) { hit('RN:' + me, 3600e3); return err('Mot de passe incorrect'); }
    const name = String(m.name || '').replace(/\s+/g, ' ').trim();
    if (!/^[\p{L}\p{N} _.-]{3,20}$/u.test(name)) return err('Nom : 3 à 20 caractères (lettres, chiffres, espace, _ . -)');
    const nk = key(name); if (nk !== me && db.users[nk]) return err('Ce nom est déjà pris');
    hit('RN:' + me, 3600e3);
    const mt = mates(me).map(x => x === me ? nk : x);
    renameUser(me, name); save(); refresh(mt);
    return send(ws, { t: 'ok', msg: 'Nom changé : ' + name });
  }
  if (m.t === 'disc') { u.hidden = !!m.on; save(); return refresh([me]); }
  const mem = id => (db.groups[id] && db.groups[id].members.includes(me)) ? db.groups[id] : null;
  if (m.t === 'gcreate') {
    const name = String(m.name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (!name) return err('Donne un nom au groupe');
    const ms = [...new Set((Array.isArray(m.members) ? m.members : []).map(key))].filter(x => u.friends.includes(x));
    if (!ms.length) return err('Choisis au moins un ami');
    if (Object.values(db.groups).filter(g => g.owner === me).length >= 20) return err('Trop de groupes créés');
    const id = crypto.randomBytes(4).toString('hex');
    db.groups[id] = { id, name, owner: me, members: [me, ...ms].slice(0, 50) };
    save(); refresh(db.groups[id].members);
    return push(me, { t: 'gnew', id });
  }
  if (m.t === 'ghistory') {
    const g = mem(m.g); if (!g) return; const rc = resolveConv(me, u, { g: g.id });
    return send(ws, { t: 'history', with: '#' + g.id, msgs: hist(rc), rcpt: rcptOf(rc, me), bg: db.bgs[g.id] });
  }
  if (m.t === 'gsend') {
    const g = mem(m.g); if (!g) return;
    const text = String(m.text || '').trim().slice(0, 2000); if (!text) return;
    const x = { id: rid(), f: me, g: g.id, text, ts: Date.now() }; if (m.eph) x.eph = 1;
    db.msgs.push(x); if (db.msgs.length > 20000) db.msgs.splice(0, db.msgs.length - 20000);
    save();
    const o = { t: 'msg', id: x.id, from: u.name, to: '#' + g.id, text, ts: x.ts, ...(x.eph ? { eph: 1 } : {}) };
    return g.members.forEach(k2 => push(k2, o));
  }
  if (m.t === 'gadd') {
    const g = mem(m.g), f = key(m.name);
    if (!g || !u.friends.includes(f) || g.members.includes(f) || g.members.length >= 50) return;
    g.members.push(f); save(); return refresh(g.members);
  }
  if (m.t === 'gleave') {
    const g = mem(m.g); if (!g) return;
    g.members = g.members.filter(x => x !== me);
    if (!g.members.length) { delete db.groups[g.id]; db.msgs = db.msgs.filter(x => x.g !== g.id); }
    else if (g.owner === me) g.owner = g.members[0];
    save(); return refresh([me, ...g.members]);
  }
  if (m.t === 'typing') {
    const rc = resolveConv(me, u, m); if (!rc) return;
    rc.members.forEach(k2 => k2 !== me && push(k2, { t: 'typing', conv: rc.name(k2), from: u.name }));
    return;
  }
  if (m.t === 'read') {
    const rc = resolveConv(me, u, m); if (!rc) return;
    const ts = Math.min(+m.ts || 0, Date.now()), r = db.reads[rc.id] = db.reads[rc.id] || {};
    const prev = r[me] || 0; if (ts < prev) return;
    r[me] = ts;
    db.msgs.forEach(x => { if (x.eph && !x.exp && rc.match(x) && rc.members.every(k2 => k2 === x.f || (db.reads[rc.id][k2] || 0) >= x.ts)) {
      x.exp = Date.now() + EPH_MS; rc.members.forEach(k2 => push(k2, { t: 'eph', conv: rc.name(k2), id: x.id, left: EPH_MS })); } });
    save();
    if (ts > prev && u.rr !== false) rc.members.forEach(k2 => k2 !== me && db.users[k2].rr !== false && push(k2, { t: 'rcpt', conv: rc.name(k2), from: u.name, ts }));
    return;
  }
  if (m.t === 'react') {
    const rc = resolveConv(me, u, m); if (!rc || !QUICK.includes(m.e)) return;
    const x = findMsg(m.id, rc); if (!x || x.sys) return;
    x.rx = x.rx || {}; if (x.rx[me] === m.e) delete x.rx[me]; else x.rx[me] = m.e;
    save(); const rx = rxOut(x);
    return rc.members.forEach(k2 => push(k2, { t: 'rx', conv: rc.name(k2), id: x.id, rx }));
  }
  if (m.t === 'del') {
    const rc = resolveConv(me, u, m); if (!rc) return;
    const x = findMsg(m.id, rc); if (!x || x.f !== me || x.sys) return;
    db.msgs = db.msgs.filter(y => y !== x); save();
    return rc.members.forEach(k2 => push(k2, { t: 'del', conv: rc.name(k2), id: x.id }));
  }
  if (m.t === 'prefs') {
    if (typeof m.rr === 'boolean') u.rr = m.rr;
    if (typeof m.po === 'boolean') u.po = m.po;
    save(); presPush(me); return refresh([me]);
  }
  if (m.t === 'cstart') {
    const g = mem(m.g); if (!g || !CHN[m.kind]) return;
    if (chals.has(g.id)) return err('Un défi est déjà en cours dans ce groupe');
    if (Date.now() - (lastChal.get(g.id) || 0) < 10000) return err('Laisse souffler le groupe quelques secondes 😅');
    if (g.members.filter(isOn).length < 2) return err('Il faut au moins 2 membres connectés pour lancer un défi');
    const c = makeChal(m.kind), id = rid();
    const ch = { id, kind: m.kind, ans: c.ans, show: c.show, guess: !!c.guess, by: me, joined: new Set(), tries: new Map() };
    ch.timer = setTimeout(() => endChal(g.id, null), c.ms); chals.set(g.id, ch);
    return g.members.forEach(k2 => push(k2, { t: 'chal', g: '#' + g.id, id, kind: m.kind, q: c.q, by: u.name, left: c.ms }));
  }
  if (m.t === 'cjoin') { const g = mem(m.g), ch = g && chals.get(g.id); if (ch && ch.id === m.id) ch.joined.add(me); return; }
  if (m.t === 'cans') {
    const g = mem(m.g), ch = g && chals.get(g.id); if (!ch || ch.id !== m.id) return;
    const now = Date.now(); if (now - (ch.tries.get(me) || 0) < 700) return; ch.tries.set(me, now); ch.joined.add(me);
    const a = norm(m.a).replace('−', '-').slice(0, 120), fb = msg => send(ws, { t: 'cfb', g: '#' + g.id, id: ch.id, msg });
    if (ch.guess) { const n = parseInt(a, 10); if (!(n >= 1 && n <= 100)) return fb('Entre 1 et 100 !');
      if (String(n) !== ch.ans) return fb(n < +ch.ans ? '⬆️ Plus grand' : '⬇️ Plus petit'); }
    else if (a !== ch.ans) return fb('❌ Raté, réessaie !');
    return endChal(g.id, me);
  }
  if (m.t === 'history' && m.with === '!ai')
    return send(ws, { t: 'history', with: '!ai', msgs: (db.ai[me] || []).slice(-100).map(x => ({ from: x.role === 'user' ? u.name : 'Flamme Rouge', text: x.content, ts: x.ts || 0 })) });
  if (m.t === 'ai') {
    const text = String(m.text || '').trim().slice(0, 1000); if (!text) return;
    const now = Date.now(); if (now - (aiLast.get(me) || 0) < 1500) return err('Doucement, une question à la fois 🔥');
    aiLast.set(me, now);
    if (hit('A:' + me, 86400e3) > 150) return err('Limite quotidienne atteinte, reviens demain 🔥');
    askAI(me, text, !!m.voice).then(out => push(me, { t: 'aimsg', text: out }));
    return;
  }
  if (m.t === 'profile') {
    const a = (m.p && m.p.a) || {}, pa = (u.profile && u.profile.a) || {}, w = u.wins | 0, cl = (v, n) => Math.max(0, Math.min(n - 1, v | 0));
    const pick = (k, n) => LOCK[k][cl(a[k], n)] <= w ? cl(a[k], n) : (LOCK[k][cl(pa[k], n)] <= w ? cl(pa[k], n) : 0);
    const bgk = LOCK.bg[a.bg] !== undefined && LOCK.bg[a.bg] <= w ? a.bg : (LOCK.bg[pa.bg] !== undefined && LOCK.bg[pa.bg] <= w ? pa.bg : 'sunset');
    u.profile = { a: { sk: cl(a.sk, 6), hair: pick('hair', 6), hc: pick('hc', 8), eyes: cl(a.eyes, 4), mouth: cl(a.mouth, 4), top: pick('top', 8), acc: pick('acc', 4), bg: bgk },
      bio: clean(m.p && m.p.bio, 80), mood: [...String((m.p && m.p.mood) || '')].slice(0, 2).join('') };
    save(); return refresh(mates(me));
  }
  const msv = id => (db.servers[id] && me in db.servers[id].members) ? db.servers[id] : null;
  if (m.t === 'screate') {
    const name = clean(m.name, 30); if (!name) return err('Donne un nom au serveur');
    if (Object.values(db.servers).filter(s => s.owner === me).length >= 10) return err('Trop de serveurs créés');
    const members = { [me]: 'owner' };
    [...new Set((Array.isArray(m.members) ? m.members : []).map(key))].filter(x => u.friends.includes(x)).slice(0, 49).forEach(x => members[x] = 'member');
    const id = rid(), c = { id: rid(), name: 'général' };
    db.servers[id] = { id, name, owner: me, members, channels: [c],
      roles: { owner: { name: 'Propriétaire', color: '#ff4f8b', perms: PERMS }, member: { name: 'Membre', color: '#9aa4b2', perms: ['write'] } } };
    save(); refresh(Object.keys(members)); return push(me, { t: 'snew', id, c: c.id });
  }
  if (m.t === 'ssend') {
    const sv = msv(m.s); if (!sv || !sv.channels.some(c => c.id === m.c)) return;
    if (!can(sv, me, 'write')) return err('Tu n’as pas le droit d’écrire ici');
    const text = String(m.text || '').trim().slice(0, 2000); if (!text) return;
    const x = { id: rid(), f: me, s: sv.id, c: m.c, text, ts: Date.now() };
    db.msgs.push(x); if (db.msgs.length > 20000) db.msgs.splice(0, db.msgs.length - 20000);
    save(); const o = { t: 'msg', id: x.id, from: u.name, to: '@' + sv.id + '/' + m.c, text, ts: x.ts };
    return Object.keys(sv.members).forEach(k2 => push(k2, o));
  }
  if (m.t === 'shistory') {
    const sv = msv(m.s); if (!sv || !sv.channels.some(c => c.id === m.c)) return;
    const rc = resolveConv(me, u, { s: sv.id, c: m.c });
    return send(ws, { t: 'history', with: '@' + sv.id + '/' + m.c, msgs: hist(rc), rcpt: rcptOf(rc, me) });
  }
  if (m.t === 'schan') {
    const sv = msv(m.s); if (!sv || !can(sv, me, 'channels')) return;
    if (m.op === 'add') { const name = clean(m.name, 24); if (!name || sv.channels.length >= 20) return err('Salon impossible'); sv.channels.push({ id: rid(), name, type: m.kind === 'voice' ? 'voice' : 'text' }); }
    else if (m.op === 'del') { if (sv.channels.length < 2) return err('Garde au moins un salon'); sv.channels = sv.channels.filter(c => c.id !== m.c); db.msgs = db.msgs.filter(x => !(x.s === sv.id && x.c === m.c)); }
    else return;
    save(); return refresh(Object.keys(sv.members));
  }
  if (m.t === 'srole') {
    const sv = msv(m.s); if (!sv || !can(sv, me, 'roles')) return;
    if (m.op === 'add') {
      const name = clean(m.name, 20); if (!name || Object.keys(sv.roles).length >= 15) return err('Rôle impossible');
      sv.roles[rid()] = { name, color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#9aa4b2', perms: (Array.isArray(m.perms) ? m.perms : []).filter(p => PERMS.includes(p)) };
    } else if (m.op === 'del') {
      if (['owner', 'member'].includes(m.r) || !sv.roles[m.r]) return;
      delete sv.roles[m.r]; Object.keys(sv.members).forEach(x => { if (sv.members[x] === m.r) sv.members[x] = 'member'; });
    } else return;
    save(); return refresh(Object.keys(sv.members));
  }
  if (m.t === 'sassign') {
    const sv = msv(m.s), t = key(m.name);
    if (!sv || !can(sv, me, 'roles') || !(t in sv.members) || t === sv.owner || !sv.roles[m.r] || m.r === 'owner') return;
    sv.members[t] = m.r; save(); return refresh(Object.keys(sv.members));
  }
  if (m.t === 'sadd') {
    const sv = msv(m.s), f = key(m.name);
    if (!sv || !can(sv, me, 'invite') || !u.friends.includes(f) || f in sv.members || Object.keys(sv.members).length >= 50) return;
    sv.members[f] = 'member'; save(); return refresh(Object.keys(sv.members));
  }
  if (m.t === 'skick') {
    const sv = msv(m.s), t = key(m.name);
    if (!sv || !can(sv, me, 'kick') || !(t in sv.members) || t === sv.owner) return;
    delete sv.members[t]; save(); return refresh([t, ...Object.keys(sv.members)]);
  }
  if (m.t === 'sleave') {
    const sv = msv(m.s); if (!sv) return;
    delete sv.members[me]; const ks = Object.keys(sv.members);
    if (!ks.length) { delete db.servers[sv.id]; db.msgs = db.msgs.filter(x => x.s !== sv.id); }
    else if (sv.owner === me) { sv.owner = ks[0]; sv.members[ks[0]] = 'owner'; }
    save(); return refresh([me, ...ks]);
  }
  if (m.t === 'vjoin') {
    const room = String(m.room || ''), mem2 = roomMembers(room, me); if (!mem2) return;
    if (ws.room && ws.room !== room) { vleave(me, ws.room); ws.room = null; }
    const st = rooms.get(room) || rooms.set(room, new Set()).get(room);
    if (!st.has(me) && st.size >= 8) return err('Salon plein (8 personnes max)');
    const first = st.size === 0, others = [...st].filter(x => x !== me);
    st.add(me); ws.room = room;
    send(ws, { t: 'vroom', room, users: others.map(x => db.users[x].name) });
    others.forEach(x => push(x, { t: 'vjoined', room, from: u.name }));
    mem2.forEach(x => push(x, { t: 'vocc', room, users: occ(room) }));
    if (first && room[0] === 'g') mem2.filter(x => x !== me).forEach(x => push(x, { t: 'vring', room, from: u.name, label: db.groups[room.slice(2)].name }));
    return;
  }
  if (m.t === 'vleave') { if (ws.room) { vleave(me, ws.room); ws.room = null; } return; }
  if (m.t === 'vsig') {
    const to = key(m.to), st = rooms.get(ws.room);
    if (!st || ws.room !== m.room || !st.has(to) || !['offer', 'answer', 'ice'].includes(m.kind)) return;
    return push(to, { t: 'vsig', room: m.room, from: u.name, kind: m.kind, data: m.data });
  }
  if (m.t === 'bgset') {
    let ck, tos;
    if (m.g) { const g = mem(m.g); if (!g) return; ck = g.id; tos = g.members.map(x => [x, '#' + g.id]); }
    else { const f = key(m.to); if (!u.friends.includes(f)) return; ck = [me, f].sort().join('|'); tos = [[me, db.users[f].name], [f, u.name]]; }
    const k = String(m.k || ''), img = typeof m.img === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(m.img) && m.img.length < 450000 ? m.img : null;
    if (!(k === 'img' ? img : /^[a-z]{2,12}$/.test(k))) return err('Fond invalide');
    const bg = db.bgs[ck] = { k, img: k === 'img' ? img : null, ts: Date.now() };
    save(); return tos.forEach(([x, c]) => push(x, { t: 'bg', conv: c, bg }));
  }
  if (m.t === 'users') {
    const list = Object.entries(db.users).filter(([k, x]) => k !== me && !x.hidden && !u.friends.includes(k))
      .map(([k, x]) => ({ name: x.name, on: (online.get(k) || new Set()).size > 0 })).sort((a, b) => b.on - a.on).slice(0, 100);
    return send(ws, { t: 'users', list });
  }
  if (m.t === 'add') {
    const q = String(m.q || '').trim();
    const f = Object.values(db.users).find(x => x.serial === q.toUpperCase() || key(x.name) === key(q));
    if (!f) return err('Aucun compte trouvé');
    if (f === u) return err("C'est toi !");
    const fk = key(f.name);
    if (!u.friends.includes(fk)) { u.friends.push(fk); f.friends.push(me); save(); }
    push(me, state(u)); push(fk, state(f));
    return;
  }
  const k = key(m.with || m.to);
  if (!u.friends.includes(k)) return;
  if (m.t === 'sig') {
    if (!['offer', 'answer', 'ice', 'end', 'share'].includes(m.kind)) return;
    return push(k, { t: 'sig', from: u.name, kind: m.kind, video: !!m.video, data: m.data });
  }
  if (m.t === 'history') {
    const rc = resolveConv(me, u, { to: k });
    return send(ws, { t: 'history', with: db.users[k].name, msgs: hist(rc), rcpt: rcptOf(rc, me), bg: db.bgs[[me, k].sort().join('|')] });
  }
  if (m.t === 'send') {
    const text = String(m.text || '').trim().slice(0, 2000);
    if (!text) return;
    const x = { id: rid(), f: me, to: k, text, ts: Date.now() }; if (m.eph) x.eph = 1;
    db.msgs.push(x);
    if (db.msgs.length > 20000) db.msgs.splice(0, db.msgs.length - 20000);
    save();
    const o = { t: 'msg', id: x.id, from: u.name, to: db.users[k].name, text, ts: x.ts, ...(x.eph ? { eph: 1 } : {}) };
    push(me, o); push(k, o);
  }
}

wss.on('connection', (ws, req) => {
  ws.on('error', () => {});
  ws.ip = ipOf(req); ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  if ([...wss.clients].filter(c => c.ip === ws.ip).length > 15) return ws.close(1008, 'trop de connexions');
  ws.on('message', raw => {
    const now = Date.now(); if (!ws.t0 || now - ws.t0 > 5000) { ws.t0 = now; ws.cnt = 0; }
    if (++ws.cnt > 150) { if (ws.cnt > 400) ws.terminate(); return; }
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    try { handle(ws, m); } catch (e) { send(ws, { t: 'err', msg: 'Erreur serveur' }); }
  });
  ws.on('close', () => { const st = online.get(ws.k); if (st) { st.delete(ws); if (!st.size && db.users[ws.k]) { db.users[ws.k].seen = Date.now(); presPush(ws.k); } } if (ws.room) vleave(ws.k, ws.room); });
});
setInterval(() => wss.clients.forEach(c => { if (!c.alive) return c.terminate(); c.alive = false; c.ping(); }), 30000).unref();

init().then(() => server.listen(process.env.PORT || 3000, () => console.log('ChatWave prêt'))).catch(e => { console.error('Démarrage impossible :', e.message); process.exit(1); });
