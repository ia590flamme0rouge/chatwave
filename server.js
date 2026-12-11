const express = require('express'), http = require('http'), path = require('path'), fs = require('fs'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
let db = { users: {}, msgs: [] };
try { db = JSON.parse(fs.readFileSync(FILE)); } catch {}
const ICE = process.env.ICE ? JSON.parse(process.env.ICE) : [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
let timer;
const save = () => { clearTimeout(timer); timer = setTimeout(() => fs.writeFile(FILE, JSON.stringify(db), () => {}), 300); };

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
const state = u => ({ t: 'state', me: pub(u), token: u.token, ice: ICE, friends: u.friends.map(k => pub(db.users[k])) });
function login(ws, u) {
  ws.k = key(u.name);
  if (!online.has(ws.k)) online.set(ws.k, new Set());
  online.get(ws.k).add(ws);
  send(ws, state(u));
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
    if (!['offer', 'answer', 'ice', 'end'].includes(m.kind)) return;
    return push(k, { t: 'sig', from: u.name, kind: m.kind, video: !!m.video, data: m.data });
  }
  if (m.t === 'history') {
    const msgs = db.msgs.filter(x => (x.f === me && x.to === k) || (x.f === k && x.to === me)).slice(-200)
      .map(x => ({ from: db.users[x.f].name, to: db.users[x.to].name, text: x.text, ts: x.ts }));
    return send(ws, { t: 'history', with: db.users[k].name, msgs });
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
  ws.on('close', () => { const s = online.get(ws.k); if (s) s.delete(ws); });
});

server.listen(process.env.PORT || 3000, () => console.log('Cercle prêt'));
