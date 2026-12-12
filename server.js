const express = require('express'), http = require('http'), path = require('path'), fs = require('fs'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
let db = { users: {}, msgs: [], groups: {}, bgs: {}, servers: {}, ai: {} };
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
  db.groups = db.groups || {}; db.bgs = db.bgs || {}; db.servers = db.servers || {}; db.ai = db.ai || {};
}
['SIGTERM', 'SIGINT'].forEach(sg => process.on(sg, () => flush().catch(() => {}).finally(() => process.exit(0))));

const app = express();
const WEB = [path.join(__dirname, 'public'), __dirname].find(d => fs.existsSync(path.join(d, 'index.html')));
if (!WEB) console.error('ERREUR : index.html introuvable (attendu dans public/ ou à côté de server.js)');
const OK = ['index.html', 'icon.svg', 'manifest.webmanifest', 'sw.js'];
app.get('/', (q, r) => WEB ? r.sendFile(path.join(WEB, 'index.html')) : r.status(500).send('index.html introuvable sur le serveur'));
app.get('/:f', (q, r, next) => WEB && OK.includes(q.params.f) ? r.sendFile(path.join(WEB, q.params.f), e => e && next()) : next());
const server = http.createServer(app);
const wss = new WebSocketServer({ server });
const online = new Map();

const key = n => String(n || '').replace(/\s+/g, ' ').trim().toLowerCase();
const hash = (p, s) => crypto.scryptSync(p, s, 32).toString('hex');
const pub = u => ({ name: u.name, serial: u.serial });
const send = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
const push = (k, o) => (online.get(k) || []).forEach(w => send(w, o));
const gpub = g => ({ id: g.id, name: g.name, owner: db.users[g.owner].name, members: g.members.map(x => db.users[x].name) });
const groupsOf = k => Object.values(db.groups).filter(g => g.members.includes(k)).map(gpub);
const PERMS = ['write', 'invite', 'channels', 'roles', 'kick'];
const rid = () => crypto.randomBytes(4).toString('hex');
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
const profs = k => { const o = {}; mates(k).forEach(x => { const p = db.users[x] && db.users[x].profile; if (p) o[db.users[x].name] = p; }); return o; };
const refresh = ks => ks.forEach(k => db.users[k] && push(k, state(db.users[k])));
const state = u => ({ t: 'state', me: pub(u), token: u.token, ice: ICE, groups: groupsOf(key(u.name)), servers: serversOf(key(u.name)).map(s => spub(s, key(u.name))), profs: profs(key(u.name)), occ: occState(key(u.name)), friends: u.friends.map(k => pub(db.users[k])) });
function login(ws, u) {
  ws.k = key(u.name);
  if (!online.has(ws.k)) online.set(ws.k, new Set());
  online.get(ws.k).add(ws);
  send(ws, state(u));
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

function handle(ws, m) {
  const err = msg => send(ws, { t: 'err', msg });
  if (m.t === 'register') {
    const name = String(m.name || '').replace(/\s+/g, ' ').trim(), pw = String(m.pw || '');
    if (!/^[\p{L}\p{N} _.-]{3,20}$/u.test(name)) return err('Nom : 3 à 20 caractères (lettres, chiffres, espace, _ . -)');
    if (pw.length < 4) return err('Mot de passe : 4 caractères minimum');
    if (db.users[key(name)]) return err('Ce nom est déjà pris');
    const salt = crypto.randomBytes(8).toString('hex');
    const u = db.users[key(name)] = {
      name, salt, hash: hash(pw, salt),
      serial: 'LX-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
      token: crypto.randomBytes(16).toString('hex'), friends: []
    };
    save();
    return login(ws, u);
  }
  if (m.t === 'login') {
    const u = db.users[key(m.name)];
    if (!u || hash(String(m.pw || ''), u.salt) !== u.hash) return err('Nom ou mot de passe incorrect');
    return login(ws, u);
  }
  if (m.t === 'resume') {
    const u = db.users[key(m.name)];
    if (!u || u.token !== m.token) return send(ws, { t: 'logout' });
    return login(ws, u);
  }
  const u = ws.k && db.users[ws.k];
  if (!u) return;
  const me = key(u.name);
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
    const g = mem(m.g); if (!g) return;
    const msgs = db.msgs.filter(x => x.g === g.id).slice(-200).map(x => ({ from: db.users[x.f].name, text: x.text, ts: x.ts }));
    return send(ws, { t: 'history', with: '#' + g.id, msgs, bg: db.bgs[g.id] });
  }
  if (m.t === 'gsend') {
    const g = mem(m.g); if (!g) return;
    const text = String(m.text || '').trim().slice(0, 2000); if (!text) return;
    const x = { f: me, g: g.id, text, ts: Date.now() };
    db.msgs.push(x); if (db.msgs.length > 20000) db.msgs.splice(0, db.msgs.length - 20000);
    save();
    const o = { t: 'msg', from: u.name, to: '#' + g.id, text, ts: x.ts };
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
  if (m.t === 'history' && m.with === '!ai')
    return send(ws, { t: 'history', with: '!ai', msgs: (db.ai[me] || []).slice(-100).map(x => ({ from: x.role === 'user' ? u.name : 'Flamme Rouge', text: x.content, ts: x.ts || 0 })) });
  if (m.t === 'ai') {
    const text = String(m.text || '').trim().slice(0, 1000); if (!text) return;
    const now = Date.now(); if (now - (aiLast.get(me) || 0) < 1500) return err('Doucement, une question à la fois 🔥');
    aiLast.set(me, now);
    askAI(me, text, !!m.voice).then(out => push(me, { t: 'aimsg', text: out }));
    return;
  }
  if (m.t === 'profile') {
    const a = (m.p && m.p.a) || {}, cl = (v, n) => Math.max(0, Math.min(n - 1, v | 0));
    u.profile = { a: { sk: cl(a.sk, 6), hair: cl(a.hair, 6), hc: cl(a.hc, 8), eyes: cl(a.eyes, 4), mouth: cl(a.mouth, 4), top: cl(a.top, 8), acc: cl(a.acc, 4), bg: /^[a-z]{2,12}$/.test(a.bg) ? a.bg : 'sunset' },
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
    const x = { f: me, s: sv.id, c: m.c, text, ts: Date.now() };
    db.msgs.push(x); if (db.msgs.length > 20000) db.msgs.splice(0, db.msgs.length - 20000);
    save(); const o = { t: 'msg', from: u.name, to: '@' + sv.id + '/' + m.c, text, ts: x.ts };
    return Object.keys(sv.members).forEach(k2 => push(k2, o));
  }
  if (m.t === 'shistory') {
    const sv = msv(m.s); if (!sv || !sv.channels.some(c => c.id === m.c)) return;
    const msgs = db.msgs.filter(x => x.s === sv.id && x.c === m.c).slice(-200).map(x => ({ from: db.users[x.f].name, text: x.text, ts: x.ts }));
    return send(ws, { t: 'history', with: '@' + sv.id + '/' + m.c, msgs });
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
    const k = String(m.k || ''), img = typeof m.img === 'string' && m.img.startsWith('data:image/') && m.img.length < 450000 ? m.img : null;
    if (!(k === 'img' ? img : /^[a-z]{2,12}$/.test(k))) return err('Fond invalide');
    const bg = db.bgs[ck] = { k, img: k === 'img' ? img : null, ts: Date.now() };
    save(); return tos.forEach(([x, c]) => push(x, { t: 'bg', conv: c, bg }));
  }
  if (m.t === 'users') {
    const list = Object.entries(db.users).filter(([k]) => k !== me && !u.friends.includes(k))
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
    const msgs = db.msgs.filter(x => (x.f === me && x.to === k) || (x.f === k && x.to === me)).slice(-200)
      .map(x => ({ from: db.users[x.f].name, to: db.users[x.to].name, text: x.text, ts: x.ts }));
    return send(ws, { t: 'history', with: db.users[k].name, msgs, bg: db.bgs[[me, k].sort().join('|')] });
  }
  if (m.t === 'send') {
    const text = String(m.text || '').trim().slice(0, 2000);
    if (!text) return;
    const x = { f: me, to: k, text, ts: Date.now() };
    db.msgs.push(x);
    if (db.msgs.length > 20000) db.msgs.splice(0, db.msgs.length - 20000);
    save();
    const o = { t: 'msg', from: u.name, to: db.users[k].name, text, ts: x.ts };
    push(me, o); push(k, o);
  }
}

wss.on('connection', ws => {
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    try { handle(ws, m); } catch (e) { send(ws, { t: 'err', msg: 'Erreur serveur' }); }
  });
  ws.on('close', () => { const s = online.get(ws.k); if (s) s.delete(ws); if (ws.room) vleave(ws.k, ws.room); });
});

init().then(() => server.listen(process.env.PORT || 3000, () => console.log('ChatWave prêt'))).catch(e => { console.error('Démarrage impossible :', e.message); process.exit(1); });
