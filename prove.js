// Le otto prove, in 4 livelli (1 Facile, 2 Medio, 3 Difficile, 4 Genio). Ogni carta è generata al momento: { type, pub: cosa si vede, opts: risposte da toccare, sol: soluzione, text: soluzione a parole, mark: cosa evidenziare }
const { randomInt } = require('crypto');
const { OGG } = require('./public/oggetti');
const pick = a => a[randomInt(a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a, b) => a + (b - a) * randomInt(10001) / 10000;
const COSE = Object.keys(OGG).filter(k => OGG[k].z);
const nome = k => OGG[k].n;
const COLORI = { ROSSO: '#d92b2b', BLU: '#2457d6', VERDE: '#1f9d48', GIALLO: '#dba800', VIOLA: '#7d3bd1', ARANCIO: '#f07c13', ROSA: '#f062a8', NERO: '#1b1b1b', MARRONE: '#8a4b1f', GRIGIO: '#8b9196' };
const per = (l, ...v) => v[l - 1]; // valore per il livello
const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];

// Oggetti sparsi su una griglia, con posizione, misura e rotazione un po' irregolari.
function sparsi(keys, cols, rows) {
  const w = 96 / cols, h = 96 / rows, m = Math.min(w, h);
  const celle = shuffle([...Array(cols * rows).keys()]).slice(0, keys.length);
  return shuffle(keys).map((k, i) => {
    const s = m * rnd(.68, .9), c = celle[i];
    return { k, s: +s.toFixed(1), x: +(2 + (c % cols + .5) * w + rnd(-1, 1) * (w - s) / 2).toFixed(1), y: +(2 + ((c / cols | 0) + .5) * h + rnd(-1, 1) * (h - s) / 2).toFixed(1), r: Math.round(rnd(-45, 45)) };
  });
}

const PROVE = {
  memoria(modo, l) {
    const n = per(l, 4, 5, 6, 7), o = shuffle(COSE).slice(0, per(l, 8, 12, 16, 16)), sol = o.slice(0, n);
    return { pub: { items: sol }, opts: { kind: 'multi', n, list: shuffle(o) }, sol, text: lista(sol.map(nome)) };
  },
  labirinto(modo, l) {
    const N = per(l, 7, 10, 13, 16), id = (x, y) => y * N + x, D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (;;) {
      const open = Array.from({ length: N * N }, () => new Set()), seen = new Set([0]), st = [0];
      while (st.length) {
        const c = st[st.length - 1], x = c % N, y = c / N | 0;
        const nb = D.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen.has(id(a, b)));
        if (!nb.length) { st.pop(); continue; }
        const n = id(...pick(nb)); open[c].add(n); open[n].add(c); seen.add(n); st.push(n);
      }
      const start = id(0, randomInt(2, N - 2));
      const exits = [{ s: 't', p: randomInt(2, N - 1) }, { s: 'r', p: randomInt(1, N * .4 | 0) }, { s: 'r', p: randomInt(N * .6 | 0, N - 1) }, { s: 'b', p: randomInt(2, N - 1) }];
      const cell = e => e.s === 't' ? id(e.p, 0) : e.s === 'b' ? id(e.p, N - 1) : id(N - 1, e.p);
      const from = { [start]: -1 }, q = [start];
      for (const c of q) for (const n of open[c]) if (!(n in from)) { from[n] = c; q.push(n); }
      const path = c => { const p = []; for (; c !== -1; c = from[c]) p.push(c); return p.reverse(); };
      const right = randomInt(4), good = path(cell(exits[right]));
      if (good.length < per(l, 9, 16, 26, 38) || exits.some((e, i) => i !== right && good.includes(cell(e)))) continue;
      // Ogni uscita sbagliata viene chiusa in un punto della sua strada: ne resta raggiungibile una sola.
      exits.forEach((e, i) => { if (i === right) return; const p = path(cell(e)); let j = p.findIndex(c => !good.includes(c)); j = randomInt(j, p.length); open[p[j]].delete(p[j - 1]); open[p[j - 1]].delete(p[j]); });
      const cells = open.map((s, c) => (s.has(c + 1) && c % N < N - 1 ? 1 : 0) + (s.has(c + N) ? 2 : 0));
      return { pub: { n: N, cells, start: start / N | 0, exits }, opts: { kind: 'testo', list: ['A', 'B', 'C', 'D'] }, sol: 'ABCD'[right], text: 'Uscita ' + 'ABCD'[right], mark: good };
    }
  },
  colori(modo, l) {
    const w = shuffle(Object.keys(COLORI).slice(0, per(l, 6, 8, 10, 10))), g = pick(w), rest = w.filter(x => x !== g);
    let ink; do ink = shuffle(rest); while (ink.some((c, i) => c === rest[i]));
    const items = w.map(x => ({ w: x, c: COLORI[x === g ? g : ink[rest.indexOf(x)]], s: +rnd(9, 12).toFixed(1), r: l === 4 ? Math.round(rnd(-11, 11)) : 0 }));
    return { pub: { items }, opts: { kind: 'testo', list: shuffle(w) }, sol: g, text: g };
  },
  coordinazione(modo, l) {
    if (modo === 'insieme') {
      const parti = shuffle([['naso', 'sul naso'], ['orecchio', 'sull\'orecchio destro', 'destro'], ['orecchio', 'sull\'orecchio sinistro', 'sinistro'], ['mento', 'sul mento'], ['fronte', 'sulla fronte'], ['spalla', 'sulla spalla sinistra', 'sinistra'], ['spalla', 'sulla spalla destra', 'destra']]).slice(0, 2);
      const viso = pick(['occhi chiusi', 'lingua fuori', 'bocca aperta', 'guance gonfie']);
      // Facile: solo le mani. Medio: anche il viso. Difficile: anche la testa. Genio: le mani vanno scambiate.
      const extra = [viso, 'testa inclinata a ' + pick(['destra', 'sinistra'])].slice(0, l - 1), inv = l === 4, [d, s] = inv ? [parti[1], parti[0]] : parti;
      return { pub: { rows: parti.map((p, i) => ({ m: i ? 'SINISTRA' : 'DESTRA', p: p[0], l: p[2] || '' })), extra, inv }, sol: null, text: ['Mano destra ' + d[1], 'mano sinistra ' + s[1], ...extra].join(', ') };
    }
    const n = per(l, 4, 5, 6, 8), cols = shuffle(['ROSSO', 'BLU', 'VERDE', 'GIALLO', 'VIOLA', 'ARANCIO', ...(l > 2 ? ['ROSA', 'NERO'] : [])]).slice(0, n), pos = sparsi(cols, 3, l > 2 ? 3 : 2), nums = {};
    cols.forEach((c, i) => { nums[c] = i + 1; });
    return { pub: { dots: pos.map(p => ({ x: p.x, y: p.y, c: COLORI[p.k], n: nums[p.k] })) }, opts: { kind: 'sequenza', n, list: shuffle(cols), col: COLORI }, sol: cols, text: cols.join(', ') };
  },
  doppione(modo, l) {
    const [k, c, r] = per(l, [8, 3, 3], [14, 4, 4], [22, 5, 5], [29, 5, 6]), o = shuffle(COSE).slice(0, k), g = o[0];
    return { pub: { items: sparsi([g, ...o], c, r) }, opts: { kind: 'oggetti', list: shuffle(o.slice(0, 8)) }, sol: g, text: nome(g) };
  },
  frequenza(modo, l) {
    const q = per(l, [5, 3, 3], [6, 5, 5, 4], [7, 6, 6, 5], [7, 6, 6, 6, 5]), [c, r] = per(l, [4, 3], [4, 5], [5, 5], [5, 6]);
    const o = shuffle(COSE).slice(0, q.length), k = q.flatMap((n, i) => Array(n).fill(o[i]));
    return { pub: { items: sparsi(k, c, r) }, opts: { kind: 'oggetti', list: shuffle(o) }, sol: o[0], text: `${nome(o[0])} (${q[0]} volte)` };
  },
  logica(modo, l) {
    const F = shuffle(['cerchio', 'quadrato', 'triangolo', 'stella']).slice(0, 3), C = shuffle(['#d92b2b', '#2457d6', '#1f9d48', '#f07c13']).slice(0, 3), T = shuffle([1, 2, 3]);
    const at = (r, c) => ({ f: F[(r + c) % 3], c: C[(r + 2 * c) % 3], n: l === 1 ? 1 : T[randT ? r : c], b: l > 2 ? B[randT ? c : r] : 0 }), randT = randomInt(2), B = shuffle([0, 1, 2]);
    const grid = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) grid.push(at(r, c));
    const q = randomInt(9), g = grid[q], altro = (l, x) => pick(l.filter(y => y !== x));
    // Facile: forma e colore. Medio: anche la quantità. Difficile: anche lo sfondo. Genio: 6 risposte invece di 4.
    const f = altro(F, g.f), c = altro(C, g.c), alt = [{ ...g, f }, { ...g, c }, { ...g, f, c }];
    if (l > 1) alt.push({ ...g, n: altro(T, g.n) });
    if (l > 2) alt.push({ ...g, b: altro(B, g.b) }, { ...g, b: altro(B, g.b), c: altro(C, g.c) });
    const o = shuffle([g, ...shuffle(alt).slice(0, l === 4 ? 5 : 3)]), let6 = 'ABCDEF'.slice(0, o.length); grid[q] = null;
    const sol = let6[o.indexOf(g)];
    return { pub: { grid, o }, opts: { kind: 'testo', list: [...let6] }, sol, text: 'Risposta ' + sol, mark: { q, g } };
  },
  dettaglio(modo, l) {
    const g = pick(COSE.filter(k => OGG[k].z[l - 1].length)), o = [g, ...shuffle(COSE.filter(k => k !== g)).slice(0, per(l, 3, 7, 11, 15))];
    return { pub: { k: g, z: pick(OGG[g].z[l - 1]), r: pick([0, 90, 180, 270]) }, opts: { kind: 'oggetti', list: shuffle(o) }, sol: g, text: nome(g) };
  }
};
const TIPI = Object.keys(PROVE);
// Mai due prove uguali di fila. "Dettaglio" è la carta speciale: vale subito un pezzo ed è più rara.
function carta(modo, ultimo, livello = 2) {
  const type = ultimo !== 'dettaglio' && randomInt(13) === 0 ? 'dettaglio' : pick(TIPI.filter(t => t !== ultimo && t !== 'dettaglio'));
  return { type, ...PROVE[type](modo, livello) };
}
function giusta(c, a) {
  if (c.opts.kind === 'multi') return Array.isArray(a) && a.length === c.sol.length && new Set(a).size === a.length && a.every(x => c.sol.includes(x));
  if (c.opts.kind === 'sequenza') return Array.isArray(a) && a.length === c.sol.length && a.every((x, i) => x === c.sol[i]);
  return a === c.sol;
}
module.exports = { PROVE, TIPI, carta, giusta, nome, lista };
