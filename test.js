const A = require('assert'), G = require('./gioco');
(async () => {
  const h = G.create('Marco'), c = h.code, ps = [];
  for (let i = 1; i <= 24; i++) ps.push(G.join(c, 'G' + i));
  const see = t => G.state(c, t, 0), room = G.rooms.get(c), sc = n => room.players.find(p => p.name === n).score;
  A.equal((await see(h.token)).players.length, 25);                       // più di 10 giocatori
  A.throws(() => G.join(c, 'g1'), /già/); A.throws(() => G.join('ZZZ', 'x'), /non trovata/);
  const act = (t, a) => G.act(c, t, a);
  act(ps[0].token, { type: 'buzz', round: 1 }); act(ps[1].token, { type: 'buzz', round: 1 });
  let s = await see(h.token); A.equal(s.r.name, 'G1'); A.equal(s.phase, 'answer'); A(s.r.left > 9000); // vale il primo
  A.throws(() => act(ps[0].token, { type: 'judge', ok: true, round: 1 }), /creato/);
  act(h.token, { type: 'judge', ok: true, round: 1 }); act(h.token, { type: 'judge', ok: true, round: 1 }); A.equal(sc('G1'), 1); // doppio tocco: un punto solo
  act(h.token, { type: 'fix', ok: false, round: 1 }); A.equal(sc('G1'), 0); act(h.token, { type: 'fix', ok: true, round: 1 }); A.equal(sc('G1'), 1);
  act(ps[2].token, { type: 'buzz', round: 1 }); A.equal(room.phase, 'result');
  act(h.token, { type: 'next', round: 1 }); act(h.token, { type: 'next', round: 1 }); A.equal(room.round, 2);
  act(ps[2].token, { type: 'buzz', round: 1 }); A.equal(room.phase, 'open');       // tocco in ritardo ignorato
  act(ps[2].token, { type: 'buzz', round: 2 }); act(h.token, { type: 'judge', ok: false, round: 2 });
  act(ps[3].token, { type: 'buzz', round: 2 }); A.equal(room.phase, 'result'); A.equal(sc('G3'), 0); // sbagliata: turno finito
  act(h.token, { type: 'next', round: 2 }); act(ps[4].token, { type: 'buzz', round: 3 }); G.tick(Date.now() + 10001);
  A.equal(room.phase, 'result'); A.equal(room.r.late, true);                       // tempo scaduto
  act(h.token, { type: 'next', round: 3 }); act(h.token, { type: 'secs', secs: 0 }); act(ps[5].token, { type: 'buzz', round: 4 });
  G.tick(Date.now() + 11000); A.equal(room.phase, 'answer');                       // senza tempo
  act(ps[5].token, { type: 'leave' }); A.equal(room.phase, 'result');
  const w = G.state(c, ps[0].token, room.v, 5000), t = Date.now(); act(h.token, { type: 'next', round: 4 }); s = await w; A.equal(s.round, 5); A(Date.now() - t < 50);
  const k = G.state(c, ps[6].token, room.v, 5000); act(h.token, { type: 'kick', id: room.players.find(p => p.name === 'G7').id }); await A.rejects(k, /Non fai più/);
  act(h.token, { type: 'reset' }); A(room.players.every(p => !p.score));
  act(h.token, { type: 'leave' }); A.equal(room.hostId, room.players[0].id);
  console.log('Tutte le prove superate.');
})().catch(e => { console.error(e); process.exit(1); });
