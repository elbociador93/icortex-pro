// Regole di iCORTEX pro: stanze, chi preme per primo, carte vinte, pezzi di cervello. Nessuna dipendenza.
const { randomInt, randomBytes } = require('crypto');
const { carta, giusta, nome, lista } = require('./prove');

const rooms = new Map();
const ONLINE_MS = 12000, HOST_MS = 90000, IDLE_MS = 24 * 3600e3, PRONTI_MS = 3000, AVANTI_MS = 7000, PEZZI = 4, MANO = 4, TEMPI = [10, 15, 20, 30, 45, 0];
const err = m => { throw Object.assign(new Error(m), { user: true }); };
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

// Ogni modifica sveglia subito telefoni e TV in attesa.
const bump = room => { room.v++; const w = [...room.waiters]; room.waiters.clear(); w.forEach(f => f()); };
const online = (p, now = Date.now()) => p.open > 0 || now - p.seen < ONLINE_MS;
const byId = (room, id) => room.players.find(p => p.id === id);
const token = () => randomBytes(16).toString('hex');

function addPlayer(room, name) {
  name = clean(name, 20);
  if (!name) err('Scrivi il tuo nome.');
  const same = room.players.find(p => p.name.toLowerCase() === name.toLowerCase());
  if (same) {
    if (online(same)) err('C\'è già un giocatore con questo nome.');
    same.token = token(); same.seen = Date.now(); same.on = true; bump(room); // rientra e tiene carte e pezzi
    return same;
  }
  const p = { id: 'p' + (++room.n), token: token(), name, look: room.n - 1, cards: [], pieces: 0, skip: 0, seen: Date.now(), open: 0, on: true };
  room.players.push(p); bump(room);
  return p;
}
function create(name) {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code; do { code = Array.from({ length: 6 }, () => abc[randomInt(abc.length)]).join(''); } while (rooms.has(code));
  const room = { code, v: 1, n: 0, players: [], screens: [], waiters: new Set(), hostId: null, mode: 'insieme', level: 2, secs: 15, phase: 'lobby', round: 0, card: null, r: null, deadline: 0, touched: Date.now() };
  const p = addPlayer(room, name);
  room.hostId = p.id; rooms.set(code, room);
  return { code, token: p.token };
}
const getRoom = code => rooms.get(String(code || '').toUpperCase().trim()) || err('Stanza non trovata. Controlla il codice.');
function join(code, name) { const room = getRoom(code), p = addPlayer(room, name); return { code: room.code, token: p.token }; }
function screen(code) {
  const room = getRoom(code);
  if (room.screens.length >= 10) err('Ci sono già troppi schermi collegati.');
  const s = { id: 'tv', tv: true, token: token(), seen: Date.now(), open: 0, on: true };
  room.screens.push(s); bump(room);
  return { code: room.code, token: s.token, tv: true };
}
function auth(code, tok) {
  const room = getRoom(code), p = room.players.find(x => x.token === tok) || room.screens.find(x => x.token === tok);
  if (!p) err('Non fai più parte di questa stanza.');
  p.seen = room.touched = Date.now();
  if (!p.on) { p.on = true; bump(room); }
  return [room, p];
}

// ---- Andamento della partita
function newCard(room) {
  room.round++; room.card = carta(room.mode, room.card && room.card.type, room.level);
  room.r = null; room.phase = 'pronti'; room.deadline = Date.now() + PRONTI_MS; bump(room);
}
// Chi ha sbagliato salta la carta dopo, a meno che non resti nessun altro a poter rispondere.
const salta = (room, p) => p.skip === room.round && room.players.some(x => x.on && x.skip !== room.round);

function gain(room, p) {
  const r = room.r, t = room.card.type;
  if (t === 'dettaglio') { p.pieces++; r.piece = true; }
  else if (p.cards.includes(t)) { p.cards.splice(p.cards.indexOf(t), 1); p.pieces++; r.piece = true; }
  else { p.cards.push(t); if (p.cards.length > MANO) r.discard = p.id; }
  if (p.pieces >= PEZZI) r.win = p.id;
}
function apply(room, ok) {
  const r = room.r, p = byId(room, r.id);
  Object.assign(r, { ok, piece: false, discard: null, win: null, gave: null, skipped: false });
  if (!p) return;
  if (ok) return gain(room, p);
  if (room.players.length === 2) { // in due la carta va all'altro giocatore e nessuno salta
    const o = room.players.find(x => x !== p);
    if (room.card.type !== 'dettaglio') { r.gave = o.id; r.gaveName = o.name; gain(room, o); }
  } else if (room.players.length > 2) { p.skip = room.round + 1; r.skipped = true; }
}
const auto = room => { room.deadline = room.mode === 'distanza' && !room.r.discard && !room.r.win ? Date.now() + AVANTI_MS : 0; };
function finish(room, ok, late = false) {
  const r = room.r;
  r.before = room.players.map(p => [p.id, [...p.cards], p.pieces, p.skip]); r.late = late;
  apply(room, ok); room.phase = 'esito'; auto(room); bump(room);
}
function nobody(room) { room.r = { id: null }; room.phase = 'esito'; auto(room); bump(room); }
function remove(room, id) {
  const p = byId(room, id); if (!p) return;
  room.players = room.players.filter(x => x !== p);
  if (!room.players.length) { rooms.delete(room.code); bump(room); return; }
  if (room.hostId === id) room.hostId = (room.players.find(x => online(x)) || room.players[0]).id;
  if (room.r && room.r.discard === id) { room.r.discard = null; auto(room); }
  if (room.phase === 'risposta' && room.r.id === id) nobody(room); else bump(room);
}
const testo = (c, a) => c.opts.kind === 'multi' ? lista((Array.isArray(a) ? a : []).slice(0, c.opts.n).filter(x => c.opts.list.includes(x)).map(nome))
  : c.opts.kind === 'sequenza' ? (Array.isArray(a) ? a : []).slice(0, c.opts.n).filter(x => c.opts.list.includes(x)).join(', ')
  : !c.opts.list.includes(a) ? '' : c.opts.kind === 'oggetti' ? nome(a) : a;

function act(code, tok, a) {
  const [room, me] = auth(code, tok), host = room.hostId === me.id, now = a.round === room.round, r = room.r;
  if (me.tv) { if (a.type === 'leave') { room.screens = room.screens.filter(x => x !== me); bump(room); } return; }
  const hostOnly = () => host || err('Può farlo solo chi ha creato la partita.');
  switch (a.type) {
    case 'mode': hostOnly(); if (room.phase !== 'lobby') return; if (!['insieme', 'distanza'].includes(a.mode)) err('Versione non valida.');
      room.mode = a.mode; if (a.mode === 'distanza' && !room.secs) room.secs = 15; bump(room); return;
    case 'level': hostOnly(); if (room.phase !== 'lobby') return; if (![1, 2, 3, 4].includes(a.level)) err('Livello non valido.'); room.level = a.level; bump(room); return;
    case 'secs': hostOnly(); if (room.phase !== 'lobby') return; if (!TEMPI.includes(a.secs) || (!a.secs && room.mode === 'distanza')) err('Tempo non valido.'); room.secs = a.secs; bump(room); return;
    case 'start': hostOnly(); if (room.phase !== 'lobby') return;
      if (room.players.filter(p => online(p)).length < 2) err('Servono almeno 2 giocatori.');
      if (room.mode === 'insieme' && !room.screens.some(s => online(s))) err('Collega prima la TV: le carte si vedono solo lì.');
      newCard(room); return;
    case 'buzz': // vale il primo arrivato; un tocco in ritardo non prenota la carta dopo
      if (room.phase !== 'gioco' || !now || salta(room, me)) return;
      room.r = { id: me.id, name: me.name, look: me.look }; room.phase = 'risposta'; room.deadline = room.secs ? Date.now() + room.secs * 1000 : 0; bump(room); return;
    case 'answer': if (room.mode !== 'distanza' || room.phase !== 'risposta' || !now || r.id !== me.id) return;
      r.said = testo(room.card, a.value); finish(room, giusta(room.card, a.value)); return;
    case 'judge': hostOnly(); if (room.mode === 'insieme' && room.phase === 'risposta' && now) finish(room, !!a.ok); return;
    case 'fix': { // il giudice ha toccato il tasto sbagliato: si torna a prima del giudizio e si rifà il conto
      hostOnly(); if (room.mode !== 'insieme' || room.phase !== 'esito' || !now || !r.before || !!a.ok === r.ok) return;
      for (const [id, cards, pieces, skip] of r.before) { const p = byId(room, id); if (p) Object.assign(p, { cards: [...cards], pieces, skip }); }
      r.late = false; apply(room, !!a.ok); auto(room); bump(room); return;
    }
    case 'pass': hostOnly(); if (room.phase === 'gioco' && now) nobody(room); return;
    case 'discard': if (room.phase !== 'esito' || !now || r.discard !== me.id || !me.cards.includes(a.card)) return;
      me.cards.splice(me.cards.indexOf(a.card), 1); r.discard = null; auto(room); bump(room); return;
    case 'next': hostOnly(); if (room.phase !== 'esito' || !now || r.win) return;
      if (r.discard) { const p = byId(room, r.discard); if (p && online(p)) err(`${p.name} deve prima scartare una carta.`); if (p) p.cards.shift(); }
      newCard(room); return;
    case 'reset': hostOnly(); room.players.forEach(p => Object.assign(p, { cards: [], pieces: 0, skip: 0 })); Object.assign(room, { phase: 'lobby', round: 0, card: null, r: null, deadline: 0 }); bump(room); return;
    case 'kick': hostOnly(); if (a.id !== me.id) remove(room, a.id); return;
    case 'leave': remove(room, me.id); return;
    default: err('Azione sconosciuta.');
  }
}

// Quello che vede UN telefono o UNA TV. La soluzione non esce dal server prima del tempo.
function view(room, me) {
  const c = room.card, r = room.r, ph = room.phase, dist = room.mode === 'distanza', host = me.id === room.hostId;
  const out = {
    code: room.code, v: room.v, me: me.id, tv: !!me.tv, host: room.hostId, mode: room.mode, level: room.level, phase: ph, round: room.round, secs: room.secs, tempi: TEMPI,
    screens: room.screens.filter(s => s.on).length, left: room.deadline ? Math.max(0, room.deadline - Date.now()) : null,
    players: room.players.map(p => ({ id: p.id, name: p.name, look: p.look, cards: p.cards, pieces: p.pieces, on: p.on, skip: ph !== 'lobby' && salta(room, p) }))
  };
  if (c) {
    out.type = c.type;
    if ((dist || me.tv) && (ph === 'gioco' || ph === 'esito')) out.card = c.pub; // durante la risposta la carta è coperta
    if (ph === 'esito') { out.sol = c.text; out.solv = c.sol; out.mark = c.mark; }
    if (ph === 'risposta' && dist && r.id === me.id) out.opts = c.opts;
    if (ph === 'risposta' && !dist && host) out.sol = c.text;
  }
  if (r) { out.r = { ...r }; delete out.r.before; }
  return out;
}
// Se non c'è niente di nuovo la risposta aspetta: così il BUZZ arriva a tutti subito.
function state(code, tok, v, ms = 20000, onAbort = () => {}) {
  const [room, me] = auth(code, tok);
  if (+v !== room.v) return Promise.resolve(view(room, me));
  me.open++;
  return new Promise(done => {
    let ended = false, t; const end = () => { if (ended) return; ended = true; clearTimeout(t); room.waiters.delete(end); me.open--; me.seen = Date.now(); done(); };
    t = setTimeout(end, ms); room.waiters.add(end); onAbort(end);
  }).then(() => {
    if (rooms.get(room.code) !== room) err('La stanza è stata chiusa.');
    if (me.token !== tok || !(me.tv ? room.screens : room.players).includes(me)) err('Non fai più parte di questa stanza.');
    return +v === room.v ? { same: true } : view(room, me);
  });
}
function tick(now = Date.now()) {
  for (const room of rooms.values()) {
    if (now - room.touched > IDLE_MS) { rooms.delete(room.code); bump(room); continue; }
    for (const p of [...room.players, ...room.screens]) if (p.on !== online(p, now)) { p.on = !p.on; bump(room); }
    room.screens = room.screens.filter(s => s.on || now - s.seen < 10 * 60e3);
    const h = byId(room, room.hostId);
    if (h && !h.open && now - h.seen > HOST_MS) { const n = room.players.find(p => p.on); if (n) { room.hostId = n.id; bump(room); } }
    if (!room.deadline || now < room.deadline) continue;
    room.deadline = 0;
    if (room.phase === 'pronti') { room.phase = 'gioco'; bump(room); }
    else if (room.phase === 'risposta') finish(room, false, true);
    else if (room.phase === 'esito') newCard(room);
  }
}
module.exports = { rooms, create, join, screen, act, state, tick };
