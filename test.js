const A = require('assert'), G = require('./gioco'), P = require('./prove'), { OGG } = require('./public/oggetti');
(async () => {
  // --- Le prove: 250 carte per tipo e livello, ognuna con una sola soluzione
  const conta = a => a.reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {});
  for (const l of [1, 2, 3, 4]) for (const t of P.TIPI) for (let i = 0; i < (t === 'intruso' ? 40 : 250); i++) {
    const c = { type: t, ...P.PROVE[t]('distanza', l) }, p = c.pub;
    A(P.giusta(c, c.sol), t); A(c.text);
    if (c.opts.kind === 'testo' || c.opts.kind === 'oggetti') { A.equal(new Set(c.opts.list).size, c.opts.list.length); A.equal(c.opts.list.filter(x => P.giusta(c, x)).length, 1); }
    if (t === 'memoria') A(!P.giusta(c, c.opts.list.filter(x => !c.sol.includes(x)).slice(0, c.sol.length)));
    if (t === 'doppione') { const n = conta(p.items.map(x => x.k)); A.deepEqual(Object.keys(n).filter(k => n[k] > 1), [c.sol]); A.equal(n[c.sol], 2); }
    if (t === 'frequenza') { const n = conta(p.items.map(x => x.k)); A(Object.keys(n).every(k => k === c.sol || n[k] < n[c.sol])); }
    if (t === 'colori') { const H = { ROSSO: '#d92b2b', BLU: '#2457d6', VERDE: '#1f9d48', GIALLO: '#dba800', VIOLA: '#7d3bd1', ARANCIO: '#f07c13', ROSA: '#f062a8', NERO: '#1b1b1b', MARRONE: '#8a4b1f', GRIGIO: '#8b9196' }; A.deepEqual(p.items.filter(x => H[x.w] === x.c).map(x => x.w), [c.sol]); }
    if (t === 'labirinto') {
      const N = p.n, seen = new Set([p.start * N]);
      for (const c0 of seen) { if (p.cells[c0] & 1) seen.add(c0 + 1); if (p.cells[c0] & 2) seen.add(c0 + N); if (c0 % N && p.cells[c0 - 1] & 1) seen.add(c0 - 1); if (c0 >= N && p.cells[c0 - N] & 2) seen.add(c0 - N); }
      const ok = p.exits.map(e => e.s === 't' ? e.p : e.s === 'b' ? (N - 1) * N + e.p : e.p * N + N - 1).map((x, j) => seen.has(x) ? 'ABCD'[j] : '').join(''); A.equal(ok, c.sol);
    }
    if (t === 'calcolo') { const T = p.t, rossi = T.map((x, i) => x.s > 0 ? i : -1).filter(i => i >= 0); A(rossi.length >= 2 && rossi.length < T.length); A(rossi.every(k => String(T.map((_, i) => T[(i + k) % T.length]).reduce((a, x, i) => i ? a + x.s * x.n : x.n, 0)) === c.sol)); A(!P.giusta(c, String(+c.sol + 1)) && !P.giusta(c, '') && !P.giusta(c, null)); }
    if (t === 'costellazioni') {
      const n = p.g.map(x => x.p.length).sort((a, b) => b - a); A(n[0] > n[1]); A.equal(p.g.find(x => x.c === c.sol).p.length, n[0]);
      p.g.forEach(x => { A.equal(x.e.length, x.p.length - 1); const s = new Set([0]); x.e.forEach(([a, b]) => { A(s.has(a)); s.add(b); }); A.equal(s.size, x.p.length); });
    }
    if (t === 'puzzle') { const ok = []; for (let k = 1; k < 1 << p.o.length; k++) { const L = [...'ABCDEF'].filter((_, i) => k >> i & 1); if (p.o.reduce((u, x, i) => k >> i & 1 ? u | x : u, 0) === p.target) ok.push(L); } A.deepEqual(ok, [c.sol]); A(P.giusta(c, [...c.sol].reverse())); A(!P.giusta(c, c.opts.list)); }
    if (t === 'intruso' && i < 60) { const k = 'ABCDE'.indexOf(c.sol), f = p.items; f.forEach((x, j) => f.forEach((y, h) => { if (j < h) { const d = P.lontane(x, y); A(j === k || h === k ? d > .2 : d < .12, 'intruso ' + d); } })); }
    if (t === 'animale') { A.deepEqual(p.items.filter(x => x.f === p.items[p.i].b).map(x => x.k), [c.sol]); A(p.items.every(x => x.f !== x.b)); }
    if (t === 'logica') { A.equal(new Set(p.o.map(x => JSON.stringify(x))).size, l === 4 ? 6 : 4); A.deepEqual(p.o['ABCDEF'.indexOf(c.sol)], c.mark.g); }
  }
  let last = null; for (let i = 0; i < 500; i++) { const c = P.carta('insieme', last); A.notEqual(c.type, last); last = c.type; }

  // --- Regole
  const setup = (mode, n) => {
    const h = G.create('Marco'), c = h.code, ps = [h]; for (let i = 1; i < n; i++) ps.push(G.join(c, 'G' + i));
    const room = G.rooms.get(c), act = (i, a) => G.act(c, ps[i].token, { round: room.round, ...a }), see = t => G.state(c, t, 0);
    act(0, { type: 'mode', mode });
    const card = t => { room.card = { type: t, ...P.PROVE[t](mode, room.level) }; room.phase = 'gioco'; room.deadline = 0; };
    return { room, act, see, ps, c, card, pl: i => room.players.find(p => p.token === ps[i].token) };
  };
  // Insieme, 14 giocatori
  let g = setup('insieme', 14), { room, act, see, ps, card, pl } = g;
  A.throws(() => act(0, { type: 'start' }), /TV/); const tv = G.screen(g.c); A.throws(() => act(1, { type: 'start' }), /creato/);
  act(0, { type: 'start' }); A.equal(room.phase, 'attesa'); A.equal((await see(tv.token)).phase, 'attesa');
  for (let i = 0; i < 13; i++) act(i, { type: 'ready' }); G.tick(Date.now() + 3000); A.equal(room.phase, 'attesa'); // ne manca uno
  act(2, { type: 'ready', value: false }); act(13, { type: 'ready' }); A.equal(room.phase, 'attesa'); act(2, { type: 'ready' }); A.equal(room.phase, 'pronti'); act(3, { type: 'buzz' }); A.equal(room.phase, 'pronti');
  let s = await see(tv.token); A(s.type && !s.card); G.tick(Date.now() + 3100); A.equal(room.phase, 'gioco');
  card('memoria'); A((await see(tv.token)).card); A(!(await see(ps[1].token)).card); // la carta è solo sulla TV
  act(3, { type: 'buzz' }); act(4, { type: 'buzz' }); A.equal(room.r.name, 'G3');
  s = await see(tv.token); A(!s.card && !s.sol); A(!(await see(ps[3].token)).sol); A((await see(ps[0].token)).sol); // coperta; soluzione solo al giudice
  A.throws(() => act(3, { type: 'judge', ok: true }), /creato/);
  act(0, { type: 'judge', ok: false }); A.equal(pl(3).skip, 2); act(0, { type: 'fix', ok: true }); A.deepEqual(pl(3).cards, ['memoria']); A.equal(pl(3).skip, 0);
  act(0, { type: 'fix', ok: true }); A.equal(pl(3).cards.length, 1);
  act(0, { type: 'next' }); A.equal(room.round, 2); act(0, { type: 'next', round: 1 }); A.equal(room.round, 2);
  card('memoria'); act(3, { type: 'buzz' }); act(0, { type: 'judge', ok: true }); A.equal(pl(3).pieces, 1); A.equal(pl(3).cards.length, 0);
  act(0, { type: 'fix', ok: false }); A.equal(pl(3).pieces, 0); A.deepEqual(pl(3).cards, ['memoria']);
  act(0, { type: 'next' }); card('colori'); act(3, { type: 'buzz' }); A.equal(room.phase, 'gioco'); A((await see(ps[3].token)).players[3].skip); // salta una carta
  act(0, { type: 'pass' }); A.equal(room.phase, 'esito'); act(0, { type: 'next' }); card('colori'); act(3, { type: 'buzz' }); A.equal(room.phase, 'risposta'); act(0, { type: 'judge', ok: true });
  for (const t of ['doppione', 'logica', 'frequenza']) { act(0, { type: 'next' }); card(t); act(3, { type: 'buzz' }); act(0, { type: 'judge', ok: true }); }
  A.equal(room.r.discard, pl(3).id); A.throws(() => act(0, { type: 'next' }), /scartare/); act(3, { type: 'discard', card: 'logica' }); A.equal(pl(3).cards.length, 4);
  act(0, { type: 'next' }); card('dettaglio'); act(3, { type: 'buzz' }); act(0, { type: 'judge', ok: true }); A.equal(pl(3).pieces, 1);
  pl(3).pieces = 3; act(0, { type: 'next' }); card('dettaglio'); act(3, { type: 'buzz' }); act(0, { type: 'judge', ok: true }); A.equal(room.r.win, pl(3).id);
  act(0, { type: 'next' }); A.equal(room.phase, 'esito'); act(0, { type: 'fix', ok: false }); A.equal(room.r.win, null); act(0, { type: 'fix', ok: true }); A(room.r.win);
  act(0, { type: 'reset' }); A.equal(room.phase, 'lobby'); A(room.players.every(p => !p.pieces && !p.cards.length));
  // La TV apre la stanza, il primo che entra fa da giudice
  { const t = G.createTv(), v = async () => G.state(t.code, t.token, 0); let z = await v(); A(z.tv && !z.host && z.phase === 'lobby');
    const a = G.join(t.code, 'Primo'), b = G.join(t.code, 'Secondo'), R = G.rooms.get(t.code), id = n => R.players.find(p => p.name === n).id; A.equal(R.hostId, id('Primo'));
    A.throws(() => G.act(t.code, b.token, { type: 'host', id: id('Secondo') }), /creato/); G.act(t.code, a.token, { type: 'host', id: id('Secondo') }); A.equal(R.hostId, id('Secondo'));
    G.act(t.code, b.token, { type: 'start' }); A.equal(R.phase, 'attesa');
    G.act(t.code, a.token, { type: 'leave' }); G.act(t.code, b.token, { type: 'leave' }); z = await v(); A.equal(z.phase, 'lobby'); A.equal(z.players.length, 0); // la TV resta pronta
    G.join(t.code, 'Terzo'); A.equal(R.hostId, id('Terzo'));
    // partita creata dal telefono: la TV passa nella sua stanza senza toccarla
    const h = G.create('Tel'), t2 = G.createTv(), w = G.state(t2.code, t2.token, G.rooms.get(t2.code).v, 5000);
    A.throws(() => G.act(h.code, h.token, { type: 'linktv', tv: t.code }), /libera/); G.act(h.code, h.token, { type: 'linktv', tv: t2.code.toLowerCase() });
    z = await w; A.equal(z.code, h.code); A(z.tv); A.equal(G.rooms.get(h.code).screens.length, 1); A.equal((await G.state(t2.code, t2.token, 0)).code, h.code);
    G.join(t2.code, 'Vecchio QR'); A.equal(G.rooms.get(h.code).players.length, 2);
    G.tick(Date.now() + 31 * 60e3); A(!G.rooms.has(h.code) || !G.rooms.get(h.code).players.length); }
  // A distanza, in due
  ({ room, act, see, ps, card, pl } = g = setup('distanza', 2));
  act(0, { type: 'level', level: 4 }); A.throws(() => act(1, { type: 'level', level: 1 }), /creato/); A.throws(() => act(0, { type: 'level', level: 9 }), /Livello/);
  act(0, { type: 'start' }); act(0, { type: 'level', level: 1 }); act(0, { type: 'next' }); A.equal(room.level, 4); card('colori'); s = await see(ps[1].token); A(s.card); A(!JSON.stringify(s).includes('"sol"'));
  act(1, { type: 'buzz' }); A(!(await see(ps[0].token)).opts); A(!(await see(ps[0].token)).card); A((await see(ps[1].token)).opts);
  act(0, { type: 'answer', value: room.card.sol }); A.equal(room.phase, 'risposta'); act(0, { type: 'judge', ok: true }); A.equal(room.phase, 'risposta');
  act(1, { type: 'answer', value: 'X' }); A.equal(room.r.ok, false); A.deepEqual(pl(0).cards, ['colori']); A.equal(pl(1).skip, 0); // in due va all'altro
  G.tick(Date.now() + 9000); A.equal(room.phase, 'esito'); // non va avanti da sola
  act(0, { type: 'ready' }); act(0, { type: 'ready', round: 0 }); A.equal(room.phase, 'esito'); act(1, { type: 'ready' }); A.equal(room.phase, 'pronti'); card('coordinazione'); act(1, { type: 'buzz' }); act(1, { type: 'answer', value: room.card.sol }); A.equal(room.r.ok, true);
  act(0, { type: 'next' }); card('memoria'); act(0, { type: 'buzz' }); G.tick(Date.now() + 15100); A.equal(room.r.late, true);
  act(0, { type: 'next' }); card('memoria'); act(1, { type: 'buzz' }); act(1, { type: 'leave' }); A.equal(room.phase, 'esito'); A.equal(room.players.length, 1);
  const x = G.join(g.c, 'Assente'); act(0, { type: 'ready' }); A.equal(room.phase, 'esito'); room.players[1].seen = Date.now() - 13000; G.tick(); A.equal(room.phase, 'pronti'); // chi si scollega non blocca
  G.act(g.c, x.token, { type: 'leave' }); room.phase = 'esito'; room.r = { id: null };
  const w = G.state(g.c, ps[0].token, room.v, 5000), t0 = Date.now(); G.join(g.c, 'Nuovo'); await w; A(Date.now() - t0 < 50);
  A(Object.keys(OGG).length > 30); console.log('Tutte le prove superate.'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
