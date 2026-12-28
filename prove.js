// Le tredici prove, in 4 livelli (1 Facile, 2 Medio, 3 Difficile, 4 Genio). Ogni carta è generata al momento: { type, pub: cosa si vede, opts: risposte da toccare, sol: soluzione, text: soluzione a parole, mark: cosa evidenziare }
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

const ANIMALI = Object.keys(OGG).filter(k => k.startsWith('a_') && k !== 'a_pesce');
const TINTE = ['#16324a', '#ffd23f', '#f07c13', '#6cc4ee', '#1f9d48', '#f58fc0', '#7d3bd1', '#8a4b1f', '#c9d1d3'];
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return .3 * r + .59 * g + .11 * b; };
const incrocia = (a, b, c, d) => { const o = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const distSeg = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };

// Figure a linee per "Intruso": punti lungo il tratto, centrati, per confrontare due figure con qualsiasi rotazione.
const campiona = p => { const o = []; for (let i = 1; i < p.length; i++) for (let k = 0; k < 3; k++) o.push([0, 1].map(j => p[i - 1][j] + (p[i][j] - p[i - 1][j]) * k / 3)); o.push(p[p.length - 1]); return o; };
const centra = p => { const s = campiona(p), c = [0, 1].map(j => s.reduce((a, q) => a + q[j], 0) / s.length), r = Math.max(...p.map(q => Math.hypot(q[0] - c[0], q[1] - c[1]))); return p.map(q => q.map((v, j) => (v - c[j]) / r)); };
const ruota = (p, g) => { const a = g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return p.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
const lontane = (p, q) => { const a = campiona(p), b = campiona(q), m = (u, v) => Math.max(...u.map(x => Math.min(...v.map(y => Math.hypot(x[0] - y[0], x[1] - y[1]))))); let d = 9; for (let g = 0; g < 360; g += 10) { const r = ruota(b, g); d = Math.min(d, Math.max(m(a, r), m(r, a))); } return d; };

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
  // Un anello di numeri. Rossi quelli con il + davanti, blu quelli con il −: partendo da qualsiasi rosso, in senso orario, il risultato è lo stesso.
  calcolo(modo, l) {
    const n = per(l, 4, 5, 6, 7), max = per(l, 5, 9, 12, 19);
    for (;;) {
      const t = Array.from({ length: n }, () => ({ s: randomInt(2) ? 1 : -1, n: randomInt(1, max + 1) })), sum = t.reduce((a, x) => a + x.s * x.n, 0);
      if (t[0].s < 0 || sum < 0 || t.filter(x => x.s < 0).length < 2 || t.filter(x => x.s > 0).length < 2) continue;
      const k = randomInt(n); // in alto può capitare anche un numero blu
      return { pub: { t: [...t.slice(k), ...t.slice(0, k)] }, opts: { kind: 'numero' }, sol: String(sum), text: t.map((x, i) => (i ? x.s > 0 ? ' + ' : ' − ' : '') + x.n).join('') + ' = ' + sum };
    }
  },
  costellazioni(modo, l) {
    const q = per(l, [6, 4, 3], [9, 8, 6], [12, 11, 9], [14, 13, 12]), tot = q[0] + q[1] + q[2], min = per(l, 15, 11.5, 9.5, 8.6), nomi = shuffle(['BIANCA', 'GIALLA', 'ROSSA']);
    for (;;) {
      const pts = []; for (let k = 0; k < 3000 && pts.length < tot + 6; k++) { const p = { x: +rnd(8, 92).toFixed(1), y: +rnd(8, 92).toFixed(1) }; if (pts.every(o => Math.hypot(o.x - p.x, o.y - p.y) >= min)) pts.push(p); }
      if (pts.length < tot) continue;
      const free = new Set(pts), segs = [], g = q.map((m, i) => ({ c: nomi[i], m, p: [], e: [] }));
      const ang = rnd(0, 6.28); // tre punti di partenza lontani tra loro
      g.forEach((x, i) => { const cx = 50 + 30 * Math.cos(ang + i * 2.09), cy = 50 + 30 * Math.sin(ang + i * 2.09), s = [...free].sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0]; free.delete(s); x.p.push(s); });
      let ok = true;
      while (ok && g.some(x => x.p.length < x.m)) for (const x of g) {
        if (x.p.length >= x.m) continue;
        const c = []; x.p.forEach((a, i) => free.forEach(b => { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < min * 3.2) c.push([d + rnd(0, min), i, b]); }));
        const e = c.sort((a, b) => a[0] - b[0]).find(([, i, b]) => !segs.some(([p, r]) => incrocia(x.p[i], b, p, r) || distSeg(b, p, r) < 3.6) && !pts.some(p => p !== b && p !== x.p[i] && distSeg(p, x.p[i], b) < 3.6));
        if (!e) { ok = false; break; }
        free.delete(e[2]); segs.push([x.p[e[1]], e[2]]); x.p.push(e[2]); x.e.push([e[1], x.p.length - 1]);
      }
      if (!ok) continue;
      const out = shuffle(g.map(({ c, p, e }) => ({ c, p, e })));
      return { pub: { g: out }, opts: { kind: 'testo', list: ['BIANCA', 'GIALLA', 'ROSSA'] }, sol: nomi[0], text: `${nomi[0]} (${q[0]} punti)`, mark: 1 };
    }
  },
  puzzle(modo, l) {
    const N = per(l, 3, 3, 4, 4), n = per(l, 3, 4, 5, 6), usa = per(l, 2, 2, 2, 3), T = N * N;
    const pezzo = () => { const s = new Set([randomInt(T)]), m = randomInt(N, N + 2); while (s.size < m) { const c = pick([...s]), x = c % N, y = c / N | 0, v = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), a = x + v[0], b = y + v[1]; if (a >= 0 && b >= 0 && a < N && b < N) s.add(b * N + a); } return [...s].reduce((m, c) => m | 1 << c, 0); };
    const bits = m => { let k = 0; for (; m; m &= m - 1) k++; return k; };
    for (;;) {
      const p = Array.from({ length: n }, pezzo); if (new Set(p).size < n) continue;
      const target = p.slice(0, usa).reduce((a, b) => a | b, 0); if (bits(target) > T - 2) continue;
      if (p.slice(usa).some(x => bits(x & ~target) !== 1)) continue; // i pezzi sbagliati sporgono di una casella sola
      const sums = []; for (let k = 1; k < 1 << n; k++) { let u = 0; for (let i = 0; i < n; i++) if (k >> i & 1) u |= p[i]; if (u === target) sums.push(k); }
      if (sums.length !== 1) continue;
      const giusti = new Set(p.slice(0, usa)), o = shuffle(p), sol = o.map((x, i) => giusti.has(x) ? 'ABCDEF'[i] : '').filter(Boolean);
      return { pub: { N, target, o }, opts: { kind: 'lettere', list: [...'ABCDEF'.slice(0, n)] }, sol, text: sol.join(' + '), mark: 1 };
    }
  },
  // Figure uguali ma ruotate. Facile: l'intruso ha un angolo spostato. Dagli altri livelli è allo specchio.
  intruso(modo, l) {
    const n = per(l, 3, 3, 4, 5), m = per(l, 5, 6, 7, 8), H = Math.sqrt(3) / 2;
    for (;;) {
      const nodi = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) nodi.push([x + (y % 2) / 2, y * H]);
      const p = [pick(nodi)], xy = v => ({ x: v[0], y: v[1] }); let inc = 0;
      while (p.length < m) { // un punto alla volta: niente tratti troppo vicini e pochi incroci
        const u = xy(p[p.length - 1]), S = p.slice(1).map((v, k) => [xy(p[k]), xy(v)]);
        const v = shuffle(nodi.filter(x => !p.includes(x))).find(x => { const w = xy(x), c = S.filter(([a, b]) => incrocia(a, b, u, w)).length;
          return inc + c <= (l > 2 ? 2 : 1) && p.slice(0, -1).every(o => distSeg(xy(o), u, w) >= .4) && S.every(([a, b]) => distSeg(w, a, b) >= .4); });
        if (!v) break;
        inc += S.filter(([a, b]) => incrocia(a, b, u, xy(v))).length; p.push(v);
      }
      if (p.length < m) continue;
      const a = centra(p), q = l === 1 ? p.map((v, i) => i === m - 1 ? pick(nodi.filter(x => !p.includes(x))) : v) : p.map(([x, y]) => [-x, y]), b = centra(q);
      if (lontane(a, b) < per(l, .42, .32, .27, .24)) continue; // la differenza deve vedersi
      const base = randomInt(360), g = shuffle([...Array(n).keys()]).map(i => base + i * 360 / n + rnd(-12, 12)), k = randomInt(n);
      return { pub: { items: g.map((r, i) => ruota(i === k ? b : a, r).map(v => v.map(z => +z.toFixed(3)))) }, opts: { kind: 'testo', list: [...'ABCDE'.slice(0, n)] }, sol: 'ABCDE'[k], text: 'L\'intruso è ' + 'ABCDE'[k], mark: 1 };
    }
  },
  animale(modo, l) {
    const n = per(l, 3, 4, 6, 9), a = shuffle(ANIMALI).slice(0, n);
    let bg, fg; do { bg = shuffle(TINTE).slice(0, n); fg = shuffle(bg); } while (bg.some((c, i) => c === fg[i] || Math.abs(lum(c) - lum(fg[i])) < 45));
    const i = randomInt(n), sol = a[fg.indexOf(bg[i])], altri = shuffle(ANIMALI.filter(k => !a.includes(k))).slice(0, Math.max(0, 4 - n));
    return { pub: { items: a.map((k, j) => ({ k, b: bg[j], f: fg[j], r: l > 1 ? Math.round(rnd(-40, 40)) : 0 })), i }, opts: { kind: 'oggetti', list: shuffle([...a, ...altri]) }, sol, text: nome(sol), mark: 1 };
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
  if (c.opts.kind === 'lettere') return Array.isArray(a) && a.length === c.sol.length && c.sol.every(x => a.includes(x));
  if (c.opts.kind === 'numero') return /^\d{1,3}$/.test(a) && String(+a) === c.sol;
  if (c.opts.kind === 'sequenza') return Array.isArray(a) && a.length === c.sol.length && a.every((x, i) => x === c.sol[i]);
  return a === c.sol;
}
module.exports = { lontane, PROVE, TIPI, carta, giusta, nome, lista };
