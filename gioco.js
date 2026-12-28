// Regole di iCORTEX pro. Nessuna dipendenza: qui si decide chi ha premuto per primo e chi prende i punti.
const { randomInt, randomBytes } = require('crypto');

const rooms = new Map();
const ONLINE_MS = 12000, HOST_MS = 90000, IDLE_MS = 24 * 3600e3, TEMPI = [0, 5, 10, 15, 20, 30];
const err = m => { throw Object.assign(new Error(m), { user: true }); };
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

// Ogni modifica sveglia subito i telefoni in attesa.
const bump = room => { room.v++; const w = [...room.waiters]; room.waiters.clear(); w.forEach(f => f()); };
const online = (p, now = Date.now()) => p.open > 0 || now - p.seen < ONLINE_MS;
const byId = (room, id) => room.players.find(p => p.id === id);

function addPlayer(room, name) {
  name = clean(name, 20);
  if (!name) err('Scrivi il tuo nome.');
  const same = room.players.find(p => p.name.toLowerCase() === name.toLowerCase());
  if (same) {
    if (online(same)) err('C\'è già un giocatore con questo nome.');
    same.token = randomBytes(16).toString('hex'); same.seen = Date.now(); same.on = true; bump(room); // rientra e tiene i punti
    return same;
  }
  const p = { id: 'p' + (++room.n), token: randomBytes(16).toString('hex'), name, look: room.n - 1, score: 0, seen: Date.now(), open: 0, on: true };
  room.players.push(p); bump(room);
  return p;
}
function create(name) {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code; do { code = Array.from({ length: 6 }, () => abc[randomInt(abc.length)]).join(''); } while (rooms.has(code));
  const room = { code, v: 1, n: 0, players: [], waiters: new Set(), hostId: null, secs: 10, phase: 'open', round: 1, r: null, touched: Date.now() };
  const p = addPlayer(room, name);
  room.hostId = p.id; rooms.set(code, room);
  return { code, token: p.token };
}
const getRoom = code => rooms.get(String(code || '').toUpperCase().trim()) || err('Stanza non trovata. Controlla il codice.');
function join(code, name) { const room = getRoom(code), p = addPlayer(room, name); return { code: room.code, token: p.token }; }
function auth(code, token) {
  const room = getRoom(code), p = room.players.find(x => x.token === token);
  if (!p) err('Non fai più parte di questa stanza.');
  p.seen = room.touched = Date.now();
  if (!p.on) { p.on = true; bump(room); }
  return [room, p];
}

function finish(room, ok, late = false) {
  const r = room.r, p = byId(room, r.id);
  r.ok = ok; r.late = late; r.deadline = 0; room.phase = 'result';
  if (ok && p) p.score++;
  bump(room);
}
function remove(room, id) {
  const p = byId(room, id); if (!p) return;
  room.players = room.players.filter(x => x !== p);
  if (!room.players.length) { rooms.delete(room.code); bump(room); return; }
  if (room.hostId === id) room.hostId = (room.players.find(x => online(x)) || room.players[0]).id;
  if (room.phase === 'answer' && room.r.id === id) finish(room, false); else bump(room);
}

function act(code, token, a) {
  const [room, me] = auth(code, token), host = room.hostId === me.id;
  const hostOnly = () => host || err('Può farlo solo chi ha creato la stanza.');
  switch (a.type) {
    case 'buzz':
      // Vale il primo arrivato; un tocco in ritardo non prenota la carta dopo.
      if (room.phase !== 'open' || a.round !== room.round) return;
      room.r = { id: me.id, name: me.name, look: me.look, ok: null, late: false, deadline: room.secs ? Date.now() + room.secs * 1000 : 0, secs: room.secs };
      room.phase = 'answer'; bump(room); return;
    case 'judge': hostOnly(); if (room.phase === 'answer' && a.round === room.round) finish(room, !!a.ok); return;
    case 'fix': { // chi ha creato la stanza corregge l'ultimo giudizio
      hostOnly(); if (room.phase !== 'result' || a.round !== room.round || !!a.ok === room.r.ok) return;
      const p = byId(room, room.r.id); if (p) p.score += a.ok ? 1 : -1;
      room.r.ok = !!a.ok; room.r.late = false; bump(room); return;
    }
    case 'next': hostOnly(); if (room.phase !== 'result' || a.round !== room.round) return; room.round++; room.phase = 'open'; room.r = null; bump(room); return;
    case 'secs': hostOnly(); if (!TEMPI.includes(a.secs)) err('Tempo non valido.'); room.secs = a.secs; bump(room); return;
    case 'reset': hostOnly(); room.players.forEach(p => { p.score = 0; }); room.round++; room.phase = 'open'; room.r = null; bump(room); return;
    case 'kick': hostOnly(); if (a.id !== me.id) remove(room, a.id); return;
    case 'leave': remove(room, me.id); return;
    default: err('Azione sconosciuta.');
  }
}

function view(room, me) {
  const r = room.r;
  return {
    code: room.code, v: room.v, me: me.id, host: room.hostId, phase: room.phase, round: room.round, secs: room.secs, tempi: TEMPI,
    players: room.players.map(p => ({ id: p.id, name: p.name, look: p.look, score: p.score, on: p.on })),
    r: r && { id: r.id, name: r.name, look: r.look, ok: r.ok, late: r.late, secs: r.secs, left: r.deadline ? Math.max(0, r.deadline - Date.now()) : null }
  };
}
// Se non c'è niente di nuovo la risposta aspetta: così il BUZZ arriva a tutti subito, senza chiedere ogni secondo.
function state(code, token, v, ms = 20000, onAbort = () => {}) {
  const [room, me] = auth(code, token);
  if (+v !== room.v) return Promise.resolve(view(room, me));
  me.open++;
  return new Promise(done => {
    let t; const end = () => { clearTimeout(t); room.waiters.delete(end); me.open--; me.seen = Date.now(); done(); };
    t = setTimeout(end, ms); room.waiters.add(end); onAbort(end);
  }).then(() => {
    if (rooms.get(room.code) !== room) err('La stanza è stata chiusa.');
    if (byId(room, me.id) !== me || me.token !== token) err('Non fai più parte di questa stanza.');
    return +v === room.v ? { same: true } : view(room, me);
  });
}
function tick(now = Date.now()) {
  for (const room of rooms.values()) {
    if (now - room.touched > IDLE_MS) { rooms.delete(room.code); bump(room); continue; }
    for (const p of room.players) if (p.on !== online(p, now)) { p.on = !p.on; bump(room); }
    const h = byId(room, room.hostId);
    if (h && !h.open && now - h.seen > HOST_MS) { const n = room.players.find(p => p.on); if (n) { room.hostId = n.id; bump(room); } }
    if (room.phase === 'answer' && room.r.deadline && now >= room.r.deadline) finish(room, false, true);
  }
}
module.exports = { rooms, create, join, act, state, tick };
