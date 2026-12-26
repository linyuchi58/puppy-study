// 《汪汪小精靈 學習小伙伴》💧 汪汪接水管（v3.87.0，益智挑戰）
// 老師 12-21：想要早期很有名的「接水管」益智遊戲，玩法盡量一樣。名稱、畫面、音樂、關卡都是這裡原創的。
//   ・左邊（或上面）的水管排隊區會一直送來隨機的水管，最下面（最左邊）那一片就是「下一個」
//   ・點格子把它放上去；放錯可以直接蓋掉（扣 50 分，還要等一下下）
//   ・倒數結束，水塔就開始放水，水會沿著水管一格一格流過去
//   ・水流過的格數達到「目標」以後漏出來，就過關；還沒達到就漏出來＝失敗
//   ・十字管被水從兩個方向各流過一次 → 交叉加分；水庫、金色水管有加分；接到花盆有大加分
//   ・單行道水管只能照箭頭方向流；石頭不能放；傳送洞會把水送到另一個傳送洞
//   ・接好了可以按「💨 快放水」：水流變快，每格分數加倍
// 檢查：_t.checkAll()（自我測試）；tools/check_pipe.js 讓電腦模擬小朋友的速度（KID_ACT：花園 2.5 秒放 1 片…城堡 1.25 秒 1 片）、
//   每一關 40 種不同的隨機水管順序，全部都要過。
(function () {
  'use strict';

  const COLS = 10, ROWS = 7, CS = 40;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const opp = d => (d + 2) % 4;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const LS_KEY = 'puppy_pipe_v1';

  // ── 水管種類（玩家放的 7 種）：開口方向 0 上、1 右、2 下、3 左 ──
  const PIECES = {
    H: [1, 3], V: [0, 2], NE: [0, 1], ES: [1, 2], SW: [2, 3], WN: [3, 0], X: [0, 1, 2, 3]
  };
  const PIECE_KEYS = ['H', 'V', 'NE', 'ES', 'SW', 'WN', 'X'];
  // 一袋水管（洗牌後依序送出，送完再裝一袋）：不會一直等不到某一種
  const BAG = ['H', 'H', 'V', 'V', 'NE', 'NE', 'ES', 'ES', 'SW', 'SW', 'WN', 'WN', 'X'];

  // ── 世界（畫面配色） ──
  const WORLDS = [
    { n: '🌷 花園', a: '#cfeec0', b: '#c2e6b1', line: '#a9d494' },
    { n: '🌾 農場', a: '#f4e7b5', b: '#ecdca0', line: '#d9c27e' },
    { n: '🌲 森林', a: '#b9dcb2', b: '#aad2a2', line: '#8fbd86' },
    { n: '🪨 山洞', a: '#d8d2c8', b: '#cbc4b8', line: '#b0a796' },
    { n: '🏰 城堡', a: '#ddd5ee', b: '#d0c6e6', line: '#b6a8d6' }
  ];

  // ── 關卡（10×7）──
  //   .＝空地　#＝石頭　^ > v <＝水塔（出水方向）　U R D L＝花盆（開口朝上／右／下／左，水要從那一邊流進來）
  //   n e s w＝單行道水管（水只能往北／東／南／西流）　=＝橫的水庫　I＝直的水庫　-＝橫的金色水管　|＝直的金色水管
  //   P＝傳送洞（位置和開口方向寫在 tp：[[x, y, 開口], [x, y, 開口]]，兩個一組）
  //   need＝要流過幾格　wait＝幾秒後放水　tc＝水流過一格要幾秒
  const RAW = [
    // 🌷 花園
    { name: '第一條水管', need: 6, wait: 30, tc: 3.2, tip: '點格子把「下一個」水管放上去，從水塔接出去。接 6 格就過關！',
      m: ['..........', '..........', '..........', '...>......', '..........', '..........', '..........'] },
    { name: '轉個彎', need: 8, wait: 28, tc: 3.0, tip: '彎彎的水管可以讓水轉彎。放錯了？直接在上面再放一片就能蓋掉（扣 50 分）。',
      m: ['..........', '..v.......', '..........', '..........', '..........', '..........', '..........'] },
    { name: '繞著花圃走', need: 10, wait: 26, tc: 2.8, tip: '不想要的水管，可以先放到旁邊用不到的地方。不過過關時沒用到的水管會扣分喔！',
      m: ['..........', '..........', '.......<..', '..........', '..........', '..........', '..........'] },
    { name: '十字路口', need: 12, wait: 27, tc: 2.7, tip: '十字水管被水從直的、橫的各流過一次，就有「交叉加分 +500」！',
      m: ['..........', '..........', '..........', '..........', '..........', '....^.....', '..........'] },
    { name: '石頭擋路', need: 13, wait: 29, tc: 2.9, tip: '灰色的石頭上不能放水管，要繞過去。',
      m: ['..........', '..#....#..', '....>.....', '..#....#..', '..........', '....##....', '..........'] },
    { name: '花園大水管', need: 15, wait: 27, tc: 2.7, tip: '接好了可以按「💨 快放水」，水會流得很快，每格分數加倍！',
      m: ['#........#', '..........', '...#..#...', '..>.......', '...#..#...', '..........', '#........#'] },
    // 🌾 農場
    { name: '稻田小路', need: 14, wait: 26, tc: 2.7, tip: '水流會越來越快，先想好路線再放。',
      m: ['..........', '.###......', '.....v....', '......###.', '..........', '..##......', '.......##.'] },
    { name: '稻草牆', need: 16, wait: 22, tc: 2.2, tip: '中間有一道牆，要從下面繞過去。',
      m: ['....#.....', '....#.....', '.>..#.....', '....#.....', '..........', '..........', '....#.....'] },
    { name: '穀倉的柱子', need: 16, wait: 26, tc: 2.7, tip: '柱子很多，用彎管在柱子之間鑽來鑽去。',
      m: ['..........', '.#.#.#.#..', '..........', '.#.#^#.#..', '..........', '.#.#.#.#..', '..........'] },
    { name: '牛棚大迷宮', need: 18, wait: 24, tc: 2.4, tip: '水塔在牛棚裡面，牛棚上面、下面各有一個出口。',
      m: ['..........', '.######...', '.#......#.', '.#.<....#.', '.#......#.', '.######.#.', '..........'] },
    { name: '果園', need: 18, wait: 23, tc: 2.5, tip: '果樹（石頭）東一棵、西一棵，留意不要把自己圍住。',
      m: ['#...#....#', '..#....#..', '.....#....', '#..>...#..', '...#......', '.#....#..#', '....#.....'] },
    { name: '農場大挑戰', need: 20, wait: 23, tc: 2.3, tip: '兩道長長的圍牆，要接 20 格！',
      m: ['..#....#..', '..#.##.#..', '..#....#..', '..#.v..#..', '..#....#..', '..####.#..', '..........'] },
    // 🌲 森林
    { name: '單行道水管', need: 16, wait: 22, tc: 2.2, tip: '橘色箭頭水管是單行道：水只能照箭頭方向流，反方向進去會漏水。也算格數喔。',
      m: ['..........', '..e....w..', '..........', '....>.....', '..........', '..w....e..', '..........'] },
    { name: '森林大水庫', need: 16, wait: 20, tc: 2.0, tip: '水庫要裝滿水才會流出去，可以幫你多爭取時間，還有 +200 分。',
      m: ['..........', '....=.....', '..........', '..>.......', '..........', '.......I..', '..........'] },
    { name: '金色水管', need: 18, wait: 20, tc: 2.0, tip: '金色水管不能移動，水流過去有 +300 分。',
      m: ['..........', '..-....|..', '..........', '....v.....', '.|........', '......-...', '..........'] },
    { name: '過小溪', need: 18, wait: 20, tc: 2.0, tip: '小溪（石頭）只有兩座單行道小橋：一座往東、一座往西。',
      m: ['....#.....', '....#.....', '....e.....', '.>..#.....', '....w.....', '....#.....', '....#.....'] },
    { name: '樹根迷宮', need: 20, wait: 20, tc: 2.1, tip: '樹根到處都是，水庫可以幫你爭取時間。',
      m: ['#.#..#..#.', '..........', '.#.=..#.#.', '...#>.....', '.#..#.I.#.', '..........', '#..#..#..#'] },
    { name: '森林大挑戰', need: 22, wait: 20, tc: 2.1, tip: '單行道、水庫、金色水管全部出現！',
      m: ['....s.....', '.#..#..#..', '..-.....=.', '.#..^.#...', '....|.....', '..#...#.#.', '.....n....'] },
    // 🪨 山洞
    { name: '接到花盆', need: 12, wait: 24, tc: 2.4, tip: '這一關有花盆🌱：水要流過 12 格以上，而且最後要流進花盆才算過關！',
      m: ['..........', '..........', '..>.......', '..........', '..........', '.......L..', '..........'] },
    { name: '神奇傳送洞', need: 16, wait: 22, tc: 2.2, tip: '水流進一個傳送洞，會從另一個傳送洞跑出來（從開口那一邊進去）。',
      m: ['....#.....', '....#.....', '.>..#.P...', '....#.....', '.P..#.....', '....#.....', '....#.....'], tp: [[[1, 4, 2], [6, 2, 1]]] },
    { name: '石柱花盆', need: 18, wait: 21, tc: 2.1, tip: '花盆在右下角，先繞遠一點再流進去。',
      m: ['#........#', '..#....#..', '..#.>..#..', '..#....#..', '..#....#..', '..#....#..', '#........U'] },
    { name: '山洞傳送', need: 18, wait: 21, tc: 2.1, tip: '要用傳送洞穿過兩道岩壁，才能接到花盆。',
      m: ['..#...#...', '.P#...#.R.', '..#.^.#...', '..#...#...', '..#...#.P.', '..#...#...', '..........'], tp: [[[1, 1, 0], [8, 4, 2]]] },
    { name: '單行道花盆', need: 20, wait: 20, tc: 2.0, tip: '單行道加花盆，先看清楚箭頭方向！',
      m: ['..........', '.#.w..e.#.', '.#......#.', '.#..v...#.', '.#......#.', '.#.e..w.#.', '....U.....'] },
    { name: '山洞大挑戰', need: 22, wait: 20, tc: 2.0, tip: '傳送洞、水庫、花盆全都有。',
      m: ['P...#....L', '....#.....', '..=.#..I..', '..>.#.....', '....#..#..', '....#.....', '....#....P'], tp: [[[0, 0, 1], [9, 6, 0]]] },
    // 🏰 城堡
    { name: '城堡大廳', need: 22, wait: 18, tc: 1.8, tip: '一排排的柱子，加上兩根金色水管。',
      m: ['#.#.#.#.#.', '..........', '#.-.>.|.#.', '..........', '#.#.#.#.#.', '..........', '#.#.#.#.#.'] },
    { name: '城堡護城河', need: 22, wait: 18, tc: 1.8, tip: '水塔兩邊各有一座水庫，四個角落有單行道。',
      m: ['..........', '.e..##..w.', '.#......#.', '.#.=^=..#.', '.#......#.', '.w..##..e.', '..........'] },
    { name: '魔法傳送門', need: 18, wait: 19, tc: 1.9, tip: '傳送門把水送到右邊，再接到花盆。',
      m: ['...P#.....', '....#..P..', '.v..#.....', '....#.....', '....#..R..', '....#.....', '....#.....'], tp: [[[3, 0, 3], [7, 1, 0]]] },
    { name: '城牆迷宮', need: 24, wait: 18, tc: 1.8, tip: '城牆擋住了，要靠單行道穿過去，花盆在右下角。',
      m: ['....#....#', '.>..e..#..', '....#..#..', '###.#.##.#', '....w.....', '..#.#..#..', '....#....U'] },
    { name: '國王的花園', need: 24, wait: 17, tc: 1.7, tip: '金色水管、水庫一起用，分數會很高！',
      m: ['#..#...#..', '..-...|...', '.#..#..#.#', '...=.>....', '#..#..#.I.', '...|...-..', '..#...#..#'] },
    { name: '終極水管王', need: 26, wait: 18, tc: 1.8, tip: '最後一關！所有機關都在這裡，接 26 格！',
      m: ['P...#.....', '.=..e..#..', '..#.#..|..', '#...#.^...', '..|.#..#..', '.#..w...=.', '....#....P'], tp: [[[0, 0, 2], [9, 6, 3]]] }
  ];
  const NLV = RAW.length;
  const LEVELS = RAW.map((r, i) => {
    const w = Math.floor(i / 6);
    return { id: 'pp' + String(i + 1).padStart(2, '0'), no: i + 1, w, name: `汪汪接水管第 ${i + 1} 關「${r.name}」`, short: `💧 第 ${i + 1} 關`, desc: r.name,
      stars: [1, 1, 2, 2, 3][w] + (i % 6 === 5 ? 1 : 0), xp: 4 + w * 2 + (i % 6 === 5 ? 2 : 0), per: 1 };
  });

  // ── 把關卡文字變成格子 ──
  const CH_DIR = { '^': 0, '>': 1, 'v': 2, '<': 3 }, END_DIR = { U: 0, R: 1, D: 2, L: 3 }, OW_DIR = { n: 0, e: 1, s: 2, w: 3 };
  function decode(i) {
    const r = RAW[i], cells = [], tpMap = {};
    let start = null, end = null;
    (r.tp || []).forEach((pair, k) => {
      tpMap[pair[0][0] + ',' + pair[0][1]] = { d: pair[0][2], to: pair[1], k };
      tpMap[pair[1][0] + ',' + pair[1][1]] = { d: pair[1][2], to: pair[0], k };
    });
    for (let y = 0; y < ROWS; y++) {
      const row = [];
      for (let x = 0; x < COLS; x++) {
        const ch = (r.m[y] || '')[x] || '.';
        let c = null;
        if (ch === '#') c = { t: 'ROCK', fixed: true };
        else if (ch in CH_DIR) { c = { t: 'S', d: CH_DIR[ch], fixed: true }; start = { x, y, d: c.d }; }
        else if (ch in END_DIR) { c = { t: 'E', d: END_DIR[ch], fixed: true }; end = { x, y, d: c.d }; }
        else if (ch in OW_DIR) c = { t: 'OW', d: OW_DIR[ch], fixed: true };
        else if (ch === '=') c = { t: 'RES', ax: 'h', fixed: true };
        else if (ch === 'I') c = { t: 'RES', ax: 'v', fixed: true };
        else if (ch === '-') c = { t: 'BON', ax: 'h', fixed: true };
        else if (ch === '|') c = { t: 'BON', ax: 'v', fixed: true };
        else if (ch === 'P') { const p = tpMap[x + ',' + y]; c = { t: 'P', d: p ? p.d : 0, to: p ? { x: p.to[0], y: p.to[1], d: p.to[2] } : null, k: p ? p.k : 0, fixed: true }; }
        row.push(c);
      }
      cells.push(row);
    }
    return { i, no: i + 1, w: Math.floor(i / 6), need: r.need, wait: r.wait, tc: r.tc, name: r.name, tip: r.tip, cells, start, end };
  }
  function sidesOf(c) {
    if (!c) return [];
    if (PIECES[c.t]) return PIECES[c.t];
    if (c.t === 'S' || c.t === 'E' || c.t === 'P') return [c.d];
    if (c.t === 'OW') return [c.d, opp(c.d)];
    if (c.t === 'RES' || c.t === 'BON') return c.ax === 'h' ? [1, 3] : [0, 2];
    return [];
  }
  const axisOf = (a, b) => (a === 1 || a === 3) && (b === 1 || b === 3) ? 'h' : (a === 0 || a === 2) && (b === 0 || b === 2) ? 'v' : 'c';
  // 水從 ein 那一邊流進格子 c，會從哪一邊流出去？（-1＝流不進去、'end'＝花盆、'tp'＝傳送洞）
  function through(c, ein) {
    if (!c || sidesOf(c).indexOf(ein) < 0) return -1;
    if (c.t === 'S' || c.t === 'ROCK') return -1;
    if (c.t === 'E') return 'end';
    if (c.t === 'P') return 'tp';
    if (c.t === 'X') { const ax = (ein === 1 || ein === 3) ? 'h' : 'v'; return c.wet && c.wet[ax] ? -1 : opp(ein); }
    if (c.wet && c.wet.a) return -1;
    if (c.t === 'OW') return ein === opp(c.d) ? c.d : -1;
    const s = sidesOf(c);
    return s[0] === ein ? s[1] : s[0];
  }
  // 這一格需要哪一種水管（從 a 進、從 b 出）
  function shapeFor(a, b) {
    const k = [a, b].sort().join('');
    return { '13': 'H', '02': 'V', '01': 'NE', '12': 'ES', '23': 'SW', '03': 'WN' }[k];
  }
  const fits = (piece, need) => piece === need || (piece === 'X' && (need === 'H' || need === 'V'));

  // ── 亂數（可以指定種子，測試時每次一樣） ──
  function rngOf(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  // ════════════════════════════════════════════════════════════════════
  //  遊戲狀態與每一步
  // ════════════════════════════════════════════════════════════════════
  // 自動檢查用：模擬小朋友放一片水管要幾秒（世界越後面要越快）
  const KID_ACT = [2.5, 2.0, 1.7, 1.5, 1.25];
  const SCORE = { cell: 50, cross: 500, res: 200, bon: 300, end: 1000, replace: 50, unused: 30 };
  const REPLACE_WAIT = 0.45, FAST_TC = 0.09;
  function newGame(lvNo, seed) {
    const L = decode(lvNo - 1);
    const rng = rngOf(seed == null ? (Date.now() ^ (Math.random() * 1e9)) : seed);
    const g = { L, lvNo, rng, bag: [], queue: [], phase: 'wait', waitLeft: L.wait, t: 0, fast: false, segs: [], cur: null,
      count: 0, score: 0, busy: 0, ev: [], pops: [], placed: 0, replaced: 0, crosses: 0, result: null, paused: false, frames: 0, mood: 0 };
    for (let k = 0; k < 5; k++) g.queue.push(nextPiece(g));
    return g;
  }
  function nextPiece(g) {
    if (!g.bag.length) {
      const b = BAG.slice();
      for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(g.rng() * (i + 1)); const t = b[i]; b[i] = b[j]; b[j] = t; }
      g.bag = b;
    }
    return g.bag.pop();
  }
  const cellAt = (g, x, y) => (x >= 0 && y >= 0 && x < COLS && y < ROWS) ? g.L.cells[y][x] : undefined;
  const isWet = c => !!(c && c.wet && (c.wet.a || c.wet.h || c.wet.v));
  // 可不可以在 (x, y) 放水管：0＝可以、1＝要蓋掉舊的、-1＝不行
  function canPlace(g, x, y) {
    if (!g || g.phase === 'done' || g.busy > 0) return -1;
    const c = cellAt(g, x, y);
    if (c === undefined) return -1;
    if (!c) return 0;
    if (c.fixed || isWet(c)) return -1;
    return 1;
  }
  // 放水管（回傳 'place'｜'replace'｜''）
  function place(g, x, y) {
    const k = canPlace(g, x, y);
    if (k < 0) { if (g && g.phase !== 'done') g.ev.push('no'); return ''; }
    const t = g.queue.shift();
    g.queue.push(nextPiece(g));
    g.L.cells[y][x] = { t, mine: true, at: g.t };
    g.placed++;
    if (k === 1) {
      g.score -= SCORE.replace; g.replaced++; g.busy = REPLACE_WAIT;
      g.ev.push('boom'); g.pops.push({ x: x * CS + CS / 2, y: y * CS + CS / 2, txt: '-' + SCORE.replace, col: '#e03131', t: 50 });
      return 'replace';
    }
    g.ev.push('place');
    return 'place';
  }
  function segTime(g, c) {
    if (g.fast) return FAST_TC;
    return g.L.tc * (c && c.t === 'RES' ? 4 : 1);
  }
  function startFlow(g) {
    const s = g.L.start;
    g.phase = 'flow';
    g.cur = { x: s.x, y: s.y, a: -1, b: s.d, p: 0, dur: g.fast ? FAST_TC : g.L.tc * 0.6 };
    g.segs.push(g.cur);
    g.ev.push('flow');
  }
  function fast(g) {
    if (!g || g.phase === 'done' || g.fast) return false;
    g.fast = true;
    if (g.phase === 'wait') startFlow(g);
    else if (g.cur) { g.cur.dur = Math.min(g.cur.dur, FAST_TC); }
    g.ev.push('fast');
    return true;
  }
  function addScore(g, n, x, y, txt, col) {
    g.score += n;
    g.pops.push({ x: x * CS + CS / 2, y: y * CS + CS / 2 - 6, txt: txt || ('+' + n), col: col || '#1971c2', t: 45 });
  }
  function finish(g, how) {
    if (g.phase === 'done') return;
    g.phase = 'done';
    const L = g.L, needEnd = !!L.end;
    const ok = g.count >= L.need && (!needEnd || how === 'end');
    let unused = 0;
    if (ok) {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const c = L.cells[y][x]; if (c && c.mine && !isWet(c)) unused++; }
      g.score -= unused * SCORE.unused;
    }
    g.result = { ok, how, count: g.count, need: L.need, unused, score: g.score, crosses: g.crosses, sec: g.t, endMissing: needEnd && how !== 'end' };
    g.mood = ok ? 2 : -1;
    g.ev.push(ok ? 'win' : 'lose');
  }
  // 水流到下一格
  function advance(g) {
    const s = g.cur;
    if (s.b === -1) { finish(g, 'end'); return; }    // 已經在花盆裡
    let nx = s.x + DX[s.b], ny = s.y + DY[s.b], ein = opp(s.b);
    let c = cellAt(g, nx, ny);
    let out = through(c, ein);
    if (out === -1) { g.spill = { x: s.x, y: s.y, d: s.b }; finish(g, 'spill'); return; }
    if (out === 'end') {
      c.wet = { a: 1 };
      g.cur = { x: nx, y: ny, a: ein, b: -1, p: 0, dur: Math.min(segTime(g, c), 0.6) };
      g.segs.push(g.cur);
      addScore(g, SCORE.end, nx, ny, '花盆 +' + SCORE.end, '#2f9e44');
      g.ev.push('endpot');
      return;
    }
    if (out === 'tp') {
      // 進傳送洞 → 從另一個傳送洞的開口出來
      c.wet = { a: 1 };
      const to = c.to, c2 = cellAt(g, to.x, to.y);
      g.segs.push({ x: nx, y: ny, a: ein, b: -2, p: 1, dur: 1 });
      if (c2) c2.wet = { a: 1 };
      g.count++;
      addScore(g, g.fast ? SCORE.cell * 2 : SCORE.cell, nx, ny);
      g.cur = { x: to.x, y: to.y, a: -2, b: to.d, p: 0, dur: segTime(g, c2) };
      g.segs.push(g.cur);
      g.ev.push('tp');
      return;
    }
    // 一般水管
    if (c.t === 'X') {
      const ax = (ein === 1 || ein === 3) ? 'h' : 'v';
      c.wet = c.wet || {};
      c.wet[ax] = 1;
      if (c.wet.h && c.wet.v) { g.crosses++; addScore(g, SCORE.cross, nx, ny, '交叉 +' + SCORE.cross, '#f08c00'); g.ev.push('cross'); }
    } else c.wet = { a: 1 };
    g.count++;
    addScore(g, g.fast ? SCORE.cell * 2 : SCORE.cell, nx, ny);
    if (c.t === 'RES') { addScore(g, SCORE.res, nx, ny + 0.4, '水庫 +' + SCORE.res, '#1098ad'); g.ev.push('res'); }
    if (c.t === 'BON') { addScore(g, SCORE.bon, nx, ny + 0.4, '金水管 +' + SCORE.bon, '#e8590c'); g.ev.push('bon'); }
    g.cur = { x: nx, y: ny, a: ein, b: out, p: 0, dur: segTime(g, c) };
    g.segs.push(g.cur);
    g.ev.push(g.count === g.L.need ? 'goal' : 'drip');
  }
  // 往前走 dt 秒
  function step(g, dt) {
    g.ev = g.ev || [];
    if (g.phase === 'done' || g.paused) return;
    g.t += dt; g.frames++;
    if (g.busy > 0) g.busy = Math.max(0, g.busy - dt);
    if (g.phase === 'wait') {
      const before = Math.ceil(g.waitLeft);
      g.waitLeft -= dt;
      if (Math.ceil(g.waitLeft) !== before && g.waitLeft > 0 && g.waitLeft <= 5) g.ev.push('tick');
      if (g.waitLeft <= 0) startFlow(g);
      return;
    }
    let left = dt, guard = 0;
    while (left > 0 && g.phase === 'flow' && guard++ < 50) {
      const s = g.cur;
      const need = (1 - s.p) * s.dur;
      if (left < need) { s.p += left / s.dur; left = 0; break; }
      left -= need; s.p = 1;
      advance(g);
    }
  }
  // 水流的最前面距離下一格「還沒接好」的地方有幾格（狗狗緊張用）
  function danger(g) {
    if (g.phase !== 'flow' || !g.cur || g.cur.b < 0) return 9;
    let x = g.cur.x, y = g.cur.y, d = g.cur.b, n = 0;
    const seen = {};
    while (n < 6) {
      const nx = x + DX[d], ny = y + DY[d], c = cellAt(g, nx, ny);
      const out = through(c, opp(d));
      if (out === -1) return n;
      if (out === 'end' || out === 'tp') return 9;
      const key = nx + ',' + ny + ',' + d;
      if (seen[key]) return 9;
      seen[key] = 1;
      x = nx; y = ny; d = out; n++;
    }
    return 9;
  }

  // ════════════════════════════════════════════════════════════════════
  //  找路（自動檢查和電腦玩家用）：從水塔出發，找一條流得過 need 格的路
  // ════════════════════════════════════════════════════════════════════
  function plan(L, seed, maxNodes) {
    const rng = rngOf(seed || 1);
    const used = {};          // 'x,y' → 已經走過
    const path = [];          // { x, y, a, b, shape|null, fixed }
    let nodes = 0, best = null;
    const needEnd = !!L.end;
    const s = L.start;
    function dfs(x, y, d, cnt) {
      if (best || ++nodes > (maxNodes || 60000)) return;
      const nx = x + DX[d], ny = y + DY[d], ein = opp(d);
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) { if (!needEnd && cnt >= L.need) best = path.slice(); return; }
      const c = L.cells[ny][nx], key = nx + ',' + ny;
      if (!needEnd && cnt >= L.need) { best = path.slice(); return; }   // 夠長了，後面漏水也沒關係
      if (used[key]) return;
      if (c) {
        const out = through(c, ein);
        if (out === -1) return;
        if (out === 'end') { if (cnt >= L.need) best = path.slice(); return; }
        used[key] = 1;
        if (out === 'tp') {
          const to = c.to, k2 = to.x + ',' + to.y;
          if (used[k2]) { delete used[key]; return; }
          used[k2] = 1;
          path.push({ x: nx, y: ny, a: ein, b: -2, fixed: true });
          dfs(to.x, to.y, to.d, cnt + 1);
          path.pop(); delete used[k2];
        } else {
          path.push({ x: nx, y: ny, a: ein, b: out, fixed: true });
          dfs(nx, ny, out, cnt + 1);
          path.pop();
        }
        delete used[key];
        return;
      }
      used[key] = 1;
      const outs = [0, 1, 2, 3].filter(o => o !== ein);
      // 打亂順序，但有花盆的關卡：還不夠長時離花盆遠一點、夠長了就往花盆走
      const sc = o => {
        let v = rng();
        if (needEnd) {
          const tx = nx + DX[o], ty = ny + DY[o], dist = Math.abs(tx - L.end.x - DX[L.end.d]) + Math.abs(ty - L.end.y - DY[L.end.d]);
          v += (cnt + 1 >= L.need ? -dist : dist * 0.15);
        }
        return v;
      };
      outs.sort((p, q) => sc(q) - sc(p));
      for (const o of outs) {
        path.push({ x: nx, y: ny, a: ein, b: o, shape: shapeFor(ein, o) });
        dfs(nx, ny, o, cnt + 1);
        path.pop();
        if (best) break;
      }
      delete used[key];
    }
    used[s.x + ',' + s.y] = 1;
    dfs(s.x, s.y, s.d, 0);
    return best;
  }
  function findPlan(L, tries) {
    for (let k = 1; k <= (tries || 30); k++) { const p = plan(L, k * 7919); if (p) return p; }
    return null;
  }

  function findPlans(L, k) {
    const out = [], seen = {};
    for (let i = 1; i <= k * 3 && out.length < k; i++) {
      const p = plan(L, i * 7919, 20000);
      if (!p) continue;
      const key = p.map(r => r.x + ',' + r.y + (r.shape || '')).join('|');
      if (!seen[key]) { seen[key] = 1; out.push(p); }
    }
    return out;
  }

  // ── 電腦玩家：每 act 秒只能放 1 片。先選一條「需要的水管種類最平均」的路線（比較快等到），
  //    「下一個」水管用得上就放到路線上最靠近水塔的那一格，用不上就丟到路線以外、離水塔最遠的地方 ──
  function botPlay(lvNo, seed, opt) {
    opt = opt || {};
    const act = opt.act || KID_ACT[Math.floor((lvNo - 1) / 6)], dt = 1 / 30;
    const g = newGame(lvNo, seed);
    const cands = findPlans(g.L, opt.routes || 24);
    if (!cands.length) return { ok: false, why: '找不到路' };
    // 一袋 13 片：直的、橫的各 2（十字管也能用）、4 種彎管各 2 → 需要的種類越平均，越快等到
    const cost = p => { const n = { H: 0, V: 0, NE: 0, ES: 0, SW: 0, WN: 0 }; let all = 0; p.forEach(r => { if (r.shape) { n[r.shape]++; all++; } });
      return Math.max(n.H / 2.5, n.V / 2.5, n.NE / 2, n.ES / 2, n.SW / 2, n.WN / 2, (n.H + n.V) / 5) * 13 + all * 0.3; };
    cands.sort((p, q) => cost(p) - cost(q));
    const need = cands[0].filter(r => r.shape);
    const onRoute = {};
    need.forEach(r => { onRoute[r.x + ',' + r.y] = r; });
    const sx = g.L.start.x, sy = g.L.start.y;
    let nextAct = act;
    for (let f = 0; f < 60 * 60 * 30 && g.phase !== 'done'; f++) {
      if (g.t >= nextAct && g.busy <= 0) {
        nextAct = g.t + act;
        const head = g.queue[0];
        const todo = need.filter(r => { const c = g.L.cells[r.y][r.x]; return !(c && c.mine && fits(c.t, r.shape)) && !isWet(c); });
        if (!todo.length) fast(g);
        else {
          const tgt = todo.find(r => fits(head, r.shape));
          if (tgt) place(g, tgt.x, tgt.y);
          else {
            let spot = null, bs = -1;
            for (let pass = 0; pass < 2 && !spot; pass++) {
              for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
                const c = g.L.cells[y][x];
                if (onRoute[x + ',' + y]) continue;
                if (pass === 0 ? c !== null : !(c && c.mine && !isWet(c))) continue;
                const d = Math.abs(x - sx) + Math.abs(y - sy);
                if (d > bs) { bs = d; spot = [x, y]; }
              }
            }
            if (spot) place(g, spot[0], spot[1]);
          }
        }
      }
      step(g, dt);
      g.ev = []; g.pops = [];
    }
    return { ok: !!(g.result && g.result.ok), count: g.count, need: g.L.need, score: g.score, sec: Math.round(g.t), how: g.result && g.result.how, replaced: g.replaced };
  }

  // ════════════════════════════════════════════════════════════════════
  //  畫面（canvas）
  // ════════════════════════════════════════════════════════════════════
  // 邊的中點（0～1）；-1、-2＝格子中央
  const EDGE = [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]];
  function curve(a, b, n) {
    n = n || 12;
    const pa = a < 0 ? [0.5, 0.5] : EDGE[a], pb = b < 0 ? [0.5, 0.5] : EDGE[b], out = [];
    if (a < 0 || b < 0 || a === opp(b)) {
      for (let i = 0; i <= n; i++) out.push([pa[0] + (pb[0] - pa[0]) * i / n, pa[1] + (pb[1] - pa[1]) * i / n]);
      return out;
    }
    // 彎管：以兩個開口之間的角落為圓心，半徑半格的四分之一圓
    const cx = (a === 1 || b === 1) ? 1 : 0, cy = (a === 2 || b === 2) ? 1 : 0;
    const a0 = Math.atan2(pa[1] - cy, pa[0] - cx), a1 = Math.atan2(pb[1] - cy, pb[0] - cx);
    let da = a1 - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    for (let i = 0; i <= n; i++) { const t = a0 + da * i / n; out.push([cx + 0.5 * Math.cos(t), cy + 0.5 * Math.sin(t)]); }
    return out;
  }
  function strokePts(c, pts, ox, oy, upto) {
    const n = pts.length - 1, lim = upto == null ? n : upto * n;
    c.beginPath();
    c.moveTo(ox + pts[0][0] * CS, oy + pts[0][1] * CS);
    for (let i = 1; i <= n; i++) {
      if (i <= lim) c.lineTo(ox + pts[i][0] * CS, oy + pts[i][1] * CS);
      else { const f = lim - (i - 1); if (f > 0) c.lineTo(ox + (pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f) * CS, oy + (pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f) * CS); break; }
    }
    c.stroke();
  }
  // 一段水管（兩個開口）：深色外框＋淺色管身＋亮光
  function pipeBody(c, a, b, ox, oy, col) {
    const pts = curve(a, b);
    c.lineCap = 'butt';
    c.strokeStyle = col.dark; c.lineWidth = 17; strokePts(c, pts, ox, oy);
    c.strokeStyle = col.mid; c.lineWidth = 13; strokePts(c, pts, ox, oy);
    c.strokeStyle = col.hi; c.lineWidth = 3; c.globalAlpha = 0.55;
    c.save(); c.translate(-2, -2); strokePts(c, pts, ox, oy); c.restore();
    c.globalAlpha = 1;
  }
  function flange(c, side, ox, oy, col) {
    // 開口的接頭（短短的粗環）
    const p = EDGE[side], horiz = side === 1 || side === 3;
    c.fillStyle = col.dark;
    const w = horiz ? 5 : 21, h = horiz ? 21 : 5;
    c.fillRect(ox + p[0] * CS - w / 2 + (side === 1 ? -2.5 : side === 3 ? 2.5 : 0), oy + p[1] * CS - h / 2 + (side === 2 ? -2.5 : side === 0 ? 2.5 : 0), w, h);
  }
  const COL = {
    pipe: { dark: '#5f6b7a', mid: '#c9d3de', hi: '#ffffff' },
    mine: { dark: '#4a7a9c', mid: '#a8d4f0', hi: '#ffffff' },
    ow: { dark: '#b35a00', mid: '#ffb760', hi: '#fff2d6' },
    bon: { dark: '#a86b00', mid: '#ffd43b', hi: '#fff9db' },
    res: { dark: '#0b7285', mid: '#99e9f2', hi: '#ffffff' },
    ghost: { dark: 'rgba(60,90,120,.55)', mid: 'rgba(168,212,240,.55)', hi: 'rgba(255,255,255,.4)' }
  };
  const WATER = '#228be6', WATER_HI = '#74c0fc';
  function drawPiece(c, t, ox, oy, col) {
    const s = PIECES[t];
    if (!s) return;
    if (t === 'X') {
      pipeBody(c, 0, 2, ox, oy, col);
      pipeBody(c, 1, 3, ox, oy, col);
      // 橋：橫的從直的上面跨過去
      c.strokeStyle = col.dark; c.lineWidth = 2;
      c.beginPath(); c.moveTo(ox + CS * 0.5 - 9, oy + CS * 0.5 - 9); c.lineTo(ox + CS * 0.5 + 9, oy + CS * 0.5 - 9); c.stroke();
      c.beginPath(); c.moveTo(ox + CS * 0.5 - 9, oy + CS * 0.5 + 9); c.lineTo(ox + CS * 0.5 + 9, oy + CS * 0.5 + 9); c.stroke();
    } else pipeBody(c, s[0], s[1], ox, oy, col);
    s.forEach(d => flange(c, d, ox, oy, col));
  }
  function arrow(c, d, cx, cy, sz, col) {
    c.save(); c.translate(cx, cy); c.rotate(d * Math.PI / 2);
    c.fillStyle = col; c.beginPath(); c.moveTo(0, -sz); c.lineTo(sz * 0.8, sz * 0.4); c.lineTo(-sz * 0.8, sz * 0.4); c.closePath(); c.fill();
    c.restore();
  }
  function drawRock(c, ox, oy, k) {
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(ox + CS / 2, oy + CS * 0.78, CS * 0.38, CS * 0.12, 0, 0, 7); c.fill();
    c.fillStyle = ['#8d8d8d', '#9a948a', '#7c8a7a', '#8f8576', '#8b86a0'][k % 5];
    c.beginPath(); c.moveTo(ox + 6, oy + 30); c.quadraticCurveTo(ox + 4, oy + 12, ox + 16, oy + 8); c.quadraticCurveTo(ox + 28, oy + 4, ox + 34, oy + 16); c.quadraticCurveTo(ox + 38, oy + 30, ox + 30, oy + 33); c.lineTo(ox + 10, oy + 34); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(ox + 16, oy + 14, 5, 3, -0.5, 0, 7); c.fill();
  }
  function drawTower(c, g, ox, oy, d) {
    // 水塔：出水口朝 d；倒數時裡面的水慢慢升高
    pipeBody(c, d, -1, ox, oy, COL.pipe); flange(c, d, ox, oy, COL.pipe);
    c.fillStyle = '#495057'; c.beginPath(); c.roundRect ? c.roundRect(ox + 7, oy + 7, 26, 26, 6) : c.rect(ox + 7, oy + 7, 26, 26); c.fill();
    c.fillStyle = '#e7f5ff'; c.fillRect(ox + 10, oy + 10, 20, 20);
    const f = g ? (g.phase === 'wait' ? 1 - g.waitLeft / g.L.wait : 1) : 0.3;
    c.fillStyle = WATER; c.fillRect(ox + 10, oy + 10 + 20 * (1 - f), 20, 20 * f);
    c.fillStyle = '#fff'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (g && g.phase === 'wait') { c.fillStyle = '#0b2e4f'; c.fillText(String(Math.ceil(g.waitLeft)), ox + 20, oy + 20); }
    else { c.font = '13px sans-serif'; c.fillText('💧', ox + 20, oy + 21); }
  }
  function drawPot(c, ox, oy, d, bloom) {
    pipeBody(c, d, -1, ox, oy, COL.pipe); flange(c, d, ox, oy, COL.pipe);
    c.fillStyle = '#c0632b'; c.beginPath(); c.moveTo(ox + 9, oy + 18); c.lineTo(ox + 31, oy + 18); c.lineTo(ox + 27, oy + 35); c.lineTo(ox + 13, oy + 35); c.closePath(); c.fill();
    c.fillStyle = '#9c4a1c'; c.fillRect(ox + 8, oy + 16, 24, 5);
    c.font = (bloom ? 20 : 15) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(bloom ? '🌻' : '🌱', ox + 20, oy + (bloom ? 9 : 11));
  }
  function drawPortal(c, ox, oy, d, k, t) {
    pipeBody(c, d, -1, ox, oy, COL.pipe); flange(c, d, ox, oy, COL.pipe);
    const cols = [['#7048e8', '#d0bfff'], ['#0ca678', '#96f2d7']][k % 2];
    c.fillStyle = cols[0]; c.beginPath(); c.arc(ox + 20, oy + 20, 13, 0, 7); c.fill();
    c.strokeStyle = cols[1]; c.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(ox + 20, oy + 20, 4 + i * 3, t * 3 + i * 2, t * 3 + i * 2 + 3.6); c.stroke(); }
  }
  function drawRes(c, ox, oy, ax, fill) {
    const h = ax === 'h';
    pipeBody(c, h ? 1 : 0, h ? 3 : 2, ox, oy, COL.res);
    (h ? [1, 3] : [0, 2]).forEach(s => flange(c, s, ox, oy, COL.res));
    const x = ox + (h ? 4 : 8), y = oy + (h ? 8 : 4), w = h ? 32 : 24, hh = h ? 24 : 32;
    c.fillStyle = COL.res.dark; c.fillRect(x - 2, y - 2, w + 4, hh + 4);
    c.fillStyle = '#e3fafc'; c.fillRect(x, y, w, hh);
    if (fill > 0) { c.fillStyle = WATER; c.fillRect(x, y + hh * (1 - fill), w, hh * fill); }
    c.fillStyle = COL.res.dark; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('水庫', ox + 20, oy + 20);
  }
  // 狗狗工程師（原創造型：奶油色小狗＋黃色安全帽）
  function drawPup(c, cx, cy, r, mood, t) {
    const bob = Math.sin(t * (mood === 1 ? 14 : 4)) * (mood === 1 ? 1.5 : 1);
    cy += bob;
    c.fillStyle = '#b07a46';
    c.beginPath(); c.ellipse(cx - r * 0.78, cy + r * 0.05, r * 0.32, r * 0.55, 0.35, 0, 7); c.fill();
    c.beginPath(); c.ellipse(cx + r * 0.78, cy + r * 0.05, r * 0.32, r * 0.55, -0.35, 0, 7); c.fill();
    c.fillStyle = '#f6e3c5'; c.beginPath(); c.arc(cx, cy + r * 0.1, r * 0.78, 0, 7); c.fill();
    c.fillStyle = '#fff6e8'; c.beginPath(); c.ellipse(cx, cy + r * 0.38, r * 0.42, r * 0.3, 0, 0, 7); c.fill();
    // 安全帽
    c.fillStyle = '#fcc419'; c.beginPath(); c.arc(cx, cy - r * 0.22, r * 0.66, Math.PI, 0); c.fill();
    c.fillRect(cx - r * 0.85, cy - r * 0.26, r * 1.7, r * 0.14);
    c.fillStyle = '#f59f00'; c.fillRect(cx - r * 0.08, cy - r * 0.86, r * 0.16, r * 0.6);
    // 眼睛、鼻子、嘴巴
    c.fillStyle = '#2b2b2b';
    if (mood === 2) {
      c.strokeStyle = '#2b2b2b'; c.lineWidth = r * 0.08;
      [-1, 1].forEach(k => { c.beginPath(); c.arc(cx + k * r * 0.3, cy + r * 0.08, r * 0.1, Math.PI, 0); c.stroke(); });
    } else {
      [-1, 1].forEach(k => { c.beginPath(); c.arc(cx + k * r * 0.3, cy + r * 0.06, r * (mood === 1 ? 0.12 : 0.09), 0, 7); c.fill(); });
    }
    c.beginPath(); c.ellipse(cx, cy + r * 0.3, r * 0.11, r * 0.08, 0, 0, 7); c.fill();
    c.strokeStyle = '#2b2b2b'; c.lineWidth = r * 0.06; c.beginPath();
    if (mood === -1) c.arc(cx, cy + r * 0.56, r * 0.13, Math.PI * 1.15, Math.PI * 1.85);
    else if (mood === 1) { c.moveTo(cx - r * 0.12, cy + r * 0.48); c.lineTo(cx + r * 0.12, cy + r * 0.48); }
    else c.arc(cx, cy + r * 0.38, r * 0.14, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
    if (mood === 1) { c.fillStyle = '#74c0fc'; c.beginPath(); c.ellipse(cx + r * 0.62, cy - r * 0.05, r * 0.08, r * 0.14, 0, 0, 7); c.fill(); }
    if (mood === -1) { c.fillStyle = '#74c0fc'; c.beginPath(); c.ellipse(cx - r * 0.3, cy + r * 0.25, r * 0.05, r * 0.1, 0, 0, 7); c.fill(); }
  }

  // 版面：寬螢幕＝排隊區在左邊（直的），窄螢幕＝排隊區在上面（橫的）
  function layoutFor(tall) {
    if (tall) return { tall: true, W: COLS * CS, H: ROWS * CS + 66, bx: 0, by: 66 };
    return { tall: false, W: COLS * CS + 66, H: ROWS * CS, bx: 66, by: 0 };
  }
  function drawGame(c, g, lay, cursor, hover) {
    const L = g.L, wd = WORLDS[L.w], t = g.t;
    // 排隊區
    c.fillStyle = '#5c4b3b'; c.fillRect(0, 0, lay.W, lay.H);
    const slots = g.queue.slice(0, 5);
    if (!lay.tall) {
      c.fillStyle = '#3d3128'; c.fillRect(0, 0, 66, lay.H);
      c.fillStyle = '#fff'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('水管', 33, 9);
      for (let k = 0; k < 5; k++) {
        const y = 17 + (4 - k) * 41, x = 13;
        c.fillStyle = k === 0 ? '#fff3bf' : '#efe6da'; c.fillRect(x - 2, y - 2, CS + 4, CS + 4);
        drawPiece(c, slots[k], x, y, COL.mine);
      }
      c.fillStyle = '#fcc419'; c.font = 'bold 10px sans-serif'; c.fillText('▲ 下一個', 33, 17 + 4 * 41 + CS + 9);
      drawPup(c, 33, lay.H - 21, 18, g.mood, t);
    } else {
      c.fillStyle = '#3d3128'; c.fillRect(0, 0, lay.W, 66);
      c.fillStyle = '#fcc419'; c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('▲ 下一個', 30, 57);
      for (let k = 0; k < 5; k++) {
        const x = 10 + k * 48 + (k ? 8 : 0), y = 6;
        c.fillStyle = k === 0 ? '#fff3bf' : '#efe6da'; c.fillRect(x - 2, y - 2, CS + 4, CS + 4);
        drawPiece(c, slots[k], x, y, COL.mine);
      }
      drawPup(c, lay.W - 34, 33, 22, g.mood, t);
    }
    // 地面
    const bx = lay.bx, by = lay.by;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      c.fillStyle = (x + y) % 2 ? wd.a : wd.b; c.fillRect(bx + x * CS, by + y * CS, CS, CS);
    }
    c.strokeStyle = wd.line; c.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) { c.beginPath(); c.moveTo(bx + x * CS + 0.5, by); c.lineTo(bx + x * CS + 0.5, by + ROWS * CS); c.stroke(); }
    for (let y = 0; y <= ROWS; y++) { c.beginPath(); c.moveTo(bx, by + y * CS + 0.5); c.lineTo(bx + COLS * CS, by + y * CS + 0.5); c.stroke(); }
    // 格子裡的東西
    let rk = 0;
    const endBloom = g.result && g.result.how === 'end';
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const cell = L.cells[y][x], ox = bx + x * CS, oy = by + y * CS;
      if (!cell) continue;
      if (cell.t === 'ROCK') drawRock(c, ox, oy, rk++);
      else if (cell.t === 'S') drawTower(c, g, ox, oy, cell.d);
      else if (cell.t === 'E') drawPot(c, ox, oy, cell.d, endBloom);
      else if (cell.t === 'P') drawPortal(c, ox, oy, cell.d, cell.k, t);
      else if (cell.t === 'RES') {
        let f = 0;
        const sg = g.segs.find(s => s.x === x && s.y === y);
        if (sg) f = sg === g.cur ? sg.p : 1;
        drawRes(c, ox, oy, cell.ax, f);
      } else if (cell.t === 'OW') {
        pipeBody(c, cell.d, opp(cell.d), ox, oy, COL.ow);
        [cell.d, opp(cell.d)].forEach(s => flange(c, s, ox, oy, COL.ow));
      } else if (cell.t === 'BON') {
        pipeBody(c, cell.ax === 'h' ? 1 : 0, cell.ax === 'h' ? 3 : 2, ox, oy, COL.bon);
        (cell.ax === 'h' ? [1, 3] : [0, 2]).forEach(s => flange(c, s, ox, oy, COL.bon));
      } else {
        // 剛放下去的水管：從大變小「咚」一下
        const age = g.t - (cell.at || -9);
        if (age >= 0 && age < 0.15) { const k = 1 + (0.15 - age) * 1.6; c.save(); c.translate(ox + CS / 2, oy + CS / 2); c.scale(k, k); c.translate(-ox - CS / 2, -oy - CS / 2); drawPiece(c, cell.t, ox, oy, COL.mine); c.restore(); }
        else drawPiece(c, cell.t, ox, oy, COL.mine);
      }
    }
    // 水
    c.lineCap = 'round';
    g.segs.forEach(sg => {
      if (sg.b === -2 || sg.a === -2 && sg.b < 0) return;
      const cell = L.cells[sg.y][sg.x];
      if (cell && cell.t === 'RES') return;   // 水庫畫在上面了
      const pts = curve(sg.a, sg.b), ox = bx + sg.x * CS, oy = by + sg.y * CS;
      c.strokeStyle = WATER; c.lineWidth = 8; strokePts(c, pts, ox, oy, sg.p);
      c.strokeStyle = WATER_HI; c.lineWidth = 2.5; c.save(); c.translate(-1.5, -1.5); strokePts(c, pts, ox, oy, sg.p); c.restore();
    });
    // 重畫單行道箭頭、十字管的橋（壓在水上面）
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const cell = L.cells[y][x], ox = bx + x * CS, oy = by + y * CS;
      if (!cell) continue;
      if (cell.t === 'OW') arrow(c, cell.d, ox + CS / 2, oy + CS / 2, 7, isWet(cell) ? '#fff' : '#7a3d00');
      if (cell.t === 'BON') { c.font = '11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⭐', ox + CS / 2, oy + CS / 2 + 1); }
      if (cell.t === 'X' && cell.wet && cell.wet.v && !cell.wet.h) {
        // 直的有水、橫的沒水：把橫的管身蓋回去（看得出是「跨過去」）
        c.lineCap = 'butt'; c.strokeStyle = COL.mine.dark; c.lineWidth = 17; c.beginPath(); c.moveTo(ox + 12, oy + 20); c.lineTo(ox + 28, oy + 20); c.stroke();
        c.strokeStyle = COL.mine.mid; c.lineWidth = 13; c.beginPath(); c.moveTo(ox + 11, oy + 20); c.lineTo(ox + 29, oy + 20); c.stroke();
        c.lineCap = 'round';
      }
    }
    // 漏水
    if (g.spill) {
      const sx = bx + (g.spill.x + 0.5 + DX[g.spill.d] * 0.55) * CS, sy = by + (g.spill.y + 0.5 + DY[g.spill.d] * 0.55) * CS;
      c.fillStyle = 'rgba(34,139,230,.55)';
      const r = Math.min(26, 8 + (g.t - (g.result ? g.result.sec : g.t)) * 30 + 10);
      c.beginPath(); c.ellipse(sx, sy, r, r * 0.6, 0, 0, 7); c.fill();
      c.font = '18px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('💦', sx, sy);
    }
    // 滑鼠移到格子上：預覽「下一個」水管
    if (hover && g.phase !== 'done') {
      const k = canPlace(g, hover.x, hover.y), ox = bx + hover.x * CS, oy = by + hover.y * CS;
      if (k >= 0) {
        c.fillStyle = k === 1 ? 'rgba(255,107,107,.25)' : 'rgba(255,255,255,.45)'; c.fillRect(ox, oy, CS, CS);
        c.globalAlpha = 0.6; drawPiece(c, g.queue[0], ox, oy, COL.ghost); c.globalAlpha = 1;
      }
    }
    if (cursor) {
      c.strokeStyle = '#f59f00'; c.lineWidth = 3; c.strokeRect(bx + cursor.x * CS + 2, by + cursor.y * CS + 2, CS - 4, CS - 4);
    }
    // 跳出來的分數
    g.pops.forEach(p => {
      c.globalAlpha = Math.min(1, p.t / 20);
      c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 3; c.strokeStyle = '#fff'; c.strokeText(p.txt, bx + p.x, by + p.y - (45 - p.t) * 0.5);
      c.fillStyle = p.col; c.fillText(p.txt, bx + p.x, by + p.y - (45 - p.t) * 0.5);
      c.globalAlpha = 1;
    });
    if (g.paused && g.phase !== 'done') {
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(bx, by, COLS * CS, ROWS * CS);
      c.fillStyle = '#fff'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('暫停中', bx + COLS * CS / 2, by + ROWS * CS / 2 - 8);
      c.font = '12px sans-serif'; c.fillText('按「▶ 繼續」或 P 繼續', bx + COLS * CS / 2, by + ROWS * CS / 2 + 16);
    }
  }

  // ════════════════════════════════════════════════════════════════════
  //  音效與原創配樂（WebAudio 即時合成）
  // ════════════════════════════════════════════════════════════════════
  let ac = null, master = null, muted = false, bgmNext = 0, bgmI = 0;
  try { muted = localStorage.getItem('puppy_pipe_mute') === '1'; } catch (e) { /* 忽略 */ }
  function audio() {
    if (muted || window.PUPPY_SOUND_OFF) return null;
    try {
      if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination); }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function tone(f, t0, dur, type, vol, f2) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), gn = a.createGain(), t = (t0 > 10 ? t0 : a.currentTime + t0);
    o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  let dripN = 0;
  const SFX = {
    place: () => tone(520, 0, 0.07, 'square', 0.05, 380),
    boom: () => { tone(160, 0, 0.25, 'sawtooth', 0.09, 50); tone(900, 0, 0.06, 'square', 0.04, 300); },
    no: () => tone(180, 0, 0.12, 'square', 0.05),
    tick: () => tone(1200, 0, 0.05, 'square', 0.05),
    flow: () => { tone(300, 0, 0.5, 'sine', 0.12, 120); tone(600, 0.1, 0.3, 'sine', 0.06, 200); },
    drip: () => { dripN = (dripN + 1) % 8; tone(midi(72 + [0, 2, 4, 5, 7, 9, 11, 12][dripN]), 0, 0.08, 'sine', 0.07); },
    goal: () => [784, 988, 1175].forEach((f, i) => tone(f, i * 0.07, 0.12, 'triangle', 0.1)),
    cross: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.05, 0.1, 'square', 0.05)),
    res: () => tone(220, 0, 0.6, 'sine', 0.1, 440),
    bon: () => [1319, 1760].forEach((f, i) => tone(f, i * 0.06, 0.1, 'triangle', 0.1)),
    tp: () => tone(1500, 0, 0.3, 'sine', 0.08, 300),
    endpot: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.16, 'triangle', 0.1)),
    fast: () => tone(400, 0, 0.3, 'sawtooth', 0.05, 1200),
    win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.14, 'triangle', 0.1)),
    lose: () => [440, 392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.22, 'triangle', 0.1))
  };
  function sfx(evs) { if (muted || !evs || !evs.length) return; const done = {}; evs.forEach(k => { if (!done[k] && SFX[k]) { done[k] = 1; try { SFX[k](); } catch (e) { /* 忽略 */ } } }); }
  // 原創配樂：F 大調、輕快的「工作歌」，放水以後變快
  const SONG = {
    bpm: 132,
    mel: [65, 69, 72, 69, 70, 67, 64, 67, 65, 69, 72, 77, 76, 72, 69, 0, 67, 70, 74, 70, 72, 69, 65, 69, 67, 65, 64, 67, 65, 0, 0, 0,
      72, 72, 74, 72, 70, 69, 67, 0, 69, 69, 70, 69, 67, 65, 64, 0, 65, 67, 69, 70, 72, 74, 76, 77, 76, 74, 72, 70, 69, 67, 65, 0],
    bass: [41, 36, 38, 36, 41, 36, 34, 36]
  };
  function bgmTick() {
    const a = ac;
    if (!a || muted || !g || g.paused || g.phase === 'done' || !loopOn) return;
    const spd = g.phase === 'flow' ? (g.fast ? 1.5 : 1.2) : 1;
    const e8 = 60 / SONG.bpm / 2 / spd;
    if (bgmNext < a.currentTime) bgmNext = a.currentTime + 0.05;
    while (bgmNext < a.currentTime + 0.25) {
      const n = SONG.mel[bgmI % SONG.mel.length];
      if (n) tone(midi(n), bgmNext, e8 * 0.85, 'square', 0.025);
      if (bgmI % 2 === 0) { const bn = SONG.bass[Math.floor(bgmI / 8) % SONG.bass.length]; tone(midi(bn + (bgmI % 4 ? 7 : 0)), bgmNext, e8 * 1.5, 'triangle', 0.06); }
      bgmNext += e8; bgmI++;
    }
  }

  // ════════════════════════════════════════════════════════════════════
  //  進度（這台裝置）
  // ════════════════════════════════════════════════════════════════════
  function loadStore() { try { const s = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } }
  function saveStore(s) { try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch (e) { /* 忽略 */ } }
  function unlocked() {
    const s = loadStore();
    let m = (+s.max || 0) + 1;
    LEVELS.forEach(lv => { if (ctx && ctx.wins(lv.id) > 0) m = Math.max(m, lv.no + 1); });
    return clamp(m, 1, NLV);
  }
  const bestOf = (s, no) => (s.best && +s.best[no]) || 0;
  function totalBest(s) { let t = 0; for (let i = 1; i <= NLV; i++) t += Math.max(0, bestOf(s, i)); return t; }

  // ════════════════════════════════════════════════════════════════════
  //  畫面與操作
  // ════════════════════════════════════════════════════════════════════
  let ctx = null, g = null, cv = null, c2 = null, lay = layoutFor(false), scale = 1, dpr = 1;
  let raf = 0, loopOn = false, lastT = 0, hover = null, cursor = null, lastHud = '';
  const isTouch = () => { try { return window.matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };

  function homeHtml() {
    const un = unlocked(), s = loadStore(), cur = clamp(+s.cur || un, 1, un);
    let grid = '';
    for (let w = 0; w < WORLDS.length; w++) {
      let btns = '';
      for (let i = w * 6 + 1; i <= w * 6 + 6; i++) {
        const lv = LEVELS[i - 1], done = ctx.wins(lv.id) > 0 || (+s.max || 0) >= i, b = bestOf(s, i);
        btns += i <= un ? `<button class="pp-lvbtn${i === cur ? ' on' : ''}${done ? ' done' : ''}" data-pp-lv="${i}" title="${ctx.esc(RAW[i - 1].name)}${b ? '｜最高 ' + b + ' 分' : ''}"><b>${i}</b><small>${done ? '✅' : '⭐' + lv.stars}</small></button>`
          : `<span class="pp-lvbtn lock">🔒</span>`;
      }
      grid += `<div class="pp-world"><b>${WORLDS[w].n}</b>${btns}</div>`;
    }
    const L = RAW[cur - 1];
    return `
      <h3 class="pz-h3">💧 汪汪接水管</h3>
      <p class="section-sub" style="margin-top:0;">花園的花都口渴了！狗狗工程師要在<b>水塔放水之前</b>把水管接好。水管會一片一片隨機送來，把它們放到格子上，讓水<b>流得越遠越好</b>。
        水流過的格數達到目標才過關。共 <b>30 關</b>（5 個世界），越後面水流越快、機關越多。</p>
      <div class="pp-start">
        <button class="btn btn-orange pp-go" data-pp-play="${cur}">▶ 開始第 ${cur} 關「${ctx.esc(L.name)}」</button>
        <span class="pp-hi">🏆 總分（每關最高分加起來）${totalBest(s)}　｜　已經到第 ${un} 關</span>
      </div>
      <div class="pp-grid">${grid}</div>
      <details class="pp-help" open><summary>🎮 怎麼玩</summary>
        <ul>
          <li><b>放水管</b>：排隊區最下面（平板直放時是最左邊）那一片是「<b>下一個</b>」。<b>點格子</b>就放上去。電腦也可以用 <b>方向鍵</b>移動黃框、<b>空白鍵</b>放下。</li>
          <li><b>蓋掉</b>：在已經放好的水管上再點一次，會換成新的那一片，但是<b>扣 50 分</b>，還要等一下下才能再放。水已經流進去的水管不能換。</li>
          <li><b>倒數</b>：水塔上的數字數到 0，水就開始流。水流到沒有接好的地方就會<b>漏出來</b>，這一關就結束。</li>
          <li><b>過關</b>：漏水以前流過的格數 ≥ 目標就過關。有<b>花盆🌱</b>的關卡，水還要流進花盆才算數。</li>
          <li><b>💨 快放水</b>（或按 <b>F</b>）：接好了就按，水會流得很快，每格分數<b>加倍</b>。<b>P</b> 暫停。</li>
        </ul>
      </details>
      <details class="pp-help"><summary>🔧 水管和機關</summary>
        <ul>
          <li>直管、彎管（4 種方向）、<b>十字管</b>：十字管可以讓水<b>交叉</b>，直的、橫的各流過一次就有 <b>+500</b>。</li>
          <li><b>石頭</b>：不能放水管。　<b>單行道</b>（橘色箭頭）：水只能照箭頭方向流。</li>
          <li><b>水庫</b>：要裝滿才會流出去，可以多爭取時間，<b>+200</b>。　<b>金色水管⭐</b>：<b>+300</b>。</li>
          <li><b>傳送洞</b>：水從開口流進去，會從另一個傳送洞的開口流出來。　<b>花盆🌱</b>：水流進去 <b>+1000</b>。</li>
          <li>分數：每流過一格 +50（快放水 +100）；過關時<b>沒用到的水管每片 −30</b>。</li>
        </ul>
      </details>
      <p class="section-sub">每一關第一次過關有星星（⭐ 數字寫在關卡按鈕上），之後重玩只有經驗值。電腦已經模擬小朋友放水管的速度（花園每 2.5 秒才放 1 片，越後面越快，城堡每 1.25 秒 1 片），每一關都換 40 種不同的水管順序試過，全部過得了。</p>`;
  }
  function playHtml() {
    return `
      <div class="card-box pz-play pp-play">
        <div class="pz-top">
          <b class="pz-title">💧 第 ${g.lvNo} 關「${ctx.esc(g.L.name)}」</b>
          <button class="btn btn-soft pp-small" id="ppPause" title="暫停（P）">⏸ 暫停</button>
          <button class="btn btn-soft pp-small" id="ppSnd" title="聲音">${muted ? '🔇' : '🔊'}</button>
          <button class="btn btn-soft pz-quit" id="ppQuit">🏠 回益智選單</button>
        </div>
        <div class="pp-hud" id="ppHud"></div>
        <div class="pp-stage" id="ppStage"><canvas id="ppCanvas" aria-label="汪汪接水管遊戲畫面"></canvas><div class="pp-over" id="ppOver" hidden></div></div>
        <div class="pp-tools">
          <button class="btn btn-orange pp-fast" id="ppFast" title="快放水（F）">💨 快放水</button>
          <span class="pp-tip">💡 ${ctx.esc(g.L.tip)}</span>
        </div>
        <p class="section-sub pz-tip">👆 點格子放水管（平板用手指點）　｜　⌨️ 方向鍵移動、空白鍵放下、F 快放水、P 暫停</p>
      </div>`;
  }
  function hudHtml() {
    const left = Math.max(0, g.L.need - g.count);
    const st = g.phase === 'wait' ? `⏳ ${Math.ceil(g.waitLeft)} 秒後放水` : g.phase === 'flow' ? (g.fast ? '💨 快放水中' : '💧 水在流了！') : (g.result && g.result.ok ? '🎉 過關' : '💦 漏水了');
    return `<span class="pp-need${left ? '' : ' ok'}">${left ? `還要流 <b>${left}</b> 格` : '✅ 達到目標了！'}</span>
      <span>🎯 目標 ${g.L.need} 格${g.L.end ? '＋流進花盆🌱' : ''}</span><span>⭐ ${g.score} 分</span><span class="pp-state">${st}</span>`;
  }
  function paintHud() {
    const el = ctx.pane && ctx.pane.querySelector('#ppHud');
    if (!el || !g) return;
    const h = hudHtml();
    if (h !== lastHud) { el.innerHTML = h; lastHud = h; }
    const fb = ctx.pane.querySelector('#ppFast'); if (fb) fb.disabled = g.phase === 'done' || g.fast;
  }
  function fit() {
    if (!cv) return;
    const stage = cv.parentElement, pw = Math.max(240, stage.clientWidth - 8);
    const vh = window.innerHeight || 800;
    let top = 160;
    try { top = clamp(stage.getBoundingClientRect().top, 80, 320); } catch (e) { /* 忽略 */ }
    const avail = Math.max(220, vh - top - (document.body.classList.contains('nav-top') ? 70 : 150));   // 下面還有「快放水」那一排和分頁列
    const A = layoutFor(false), B = layoutFor(true);
    const sa = Math.min(pw / A.W, avail / A.H, 2.6), sb = Math.min(pw / B.W, avail / B.H, 2.6);
    lay = sb > sa * 1.04 ? B : A;
    scale = Math.max(0.5, lay === B ? sb : sa);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = Math.round(lay.W * scale) + 'px'; cv.style.height = Math.round(lay.H * scale) + 'px';
    cv.width = Math.round(lay.W * scale * dpr); cv.height = Math.round(lay.H * scale * dpr);
  }
  function draw() {
    if (!c2 || !g) return;
    c2.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    c2.clearRect(0, 0, lay.W, lay.H);
    drawGame(c2, g, lay, cursor, hover);
  }
  function cellFromEvent(ev) {
    const r = cv.getBoundingClientRect();
    const x = (ev.clientX - r.left) / scale - lay.bx, y = (ev.clientY - r.top) / scale - lay.by;
    const cx = Math.floor(x / CS), cy = Math.floor(y / CS);
    return (cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS) ? { x: cx, y: cy } : null;
  }
  function doPlace(x, y) {
    if (!g || g.paused) return;
    audio();
    const r = place(g, x, y);
    if (!r) {
      const c = cellAt(g, x, y);
      if (c && isWet(c)) say('水已經流進這一格了，不能換。');
      else if (c && c.fixed) say(c.t === 'ROCK' ? '石頭上不能放水管。' : '這是固定的機關，不能換。');
    }
    flush(); draw(); paintHud();
  }
  function say(t) { try { if (ctx) ctx.petSay('💧 ' + t); } catch (e) { /* 忽略 */ } }
  function flush() { sfx(g.ev); g.ev = []; }
  function frame(ts) {
    raf = 0;
    if (!loopOn || !g) return;
    if (!cv || !cv.isConnected) { stopLoop(); return; }
    if (!lastT) lastT = ts;
    const dt = Math.min(0.1, (ts - lastT) / 1000); lastT = ts;
    if (!g.paused && g.phase !== 'done' && !PuppyAsk.open) {
      step(g, dt);
      const dg = danger(g);
      if (g.phase !== 'done') g.mood = dg <= 1 ? 1 : 0;
      flush();
      if (g.phase === 'done') { onDone(); }
    }
    g.pops.forEach(p => { p.t -= 1; });
    g.pops = g.pops.filter(p => p.t > 0);
    draw(); paintHud();
    bgmTick();
    raf = requestAnimationFrame(frame);
  }
  function startLoop() { if (loopOn) return; loopOn = true; lastT = 0; bgmNext = 0; raf = requestAnimationFrame(frame); }
  function stopLoop() { loopOn = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  function togglePause(force) {
    if (!g || g.phase === 'done') return;
    g.paused = force != null ? force : !g.paused;
    const b = ctx.pane && ctx.pane.querySelector('#ppPause');
    if (b) b.textContent = g.paused ? '▶ 繼續' : '⏸ 暫停';
    if (!g.paused) { lastT = 0; bgmNext = 0; }
    draw();
  }
  function onDone() {
    const r = g.result;
    if (!r || r.shown) return;
    r.shown = true;
    flush();
    let grant = null;
    if (r.ok) {
      const s = loadStore();
      s.max = Math.max(+s.max || 0, g.lvNo);
      s.cur = Math.min(NLV, g.lvNo + 1);
      s.best = s.best || {};
      if (r.score > bestOf(s, g.lvNo)) { s.best[g.lvNo] = r.score; r.newHi = true; }
      saveStore(s);
      grant = ctx.grant(LEVELS[g.lvNo - 1], Math.max(1, Math.round(r.sec)), g.placed);
    }
    setTimeout(() => showOver(grant), r.ok ? 900 : 1200);
  }
  function showOver(grant) {
    const box = ctx.pane && ctx.pane.querySelector('#ppOver');
    if (!box || !g || !g.result) return;
    const r = g.result, last = g.lvNo >= NLV;
    box.hidden = false;
    if (r.ok) {
      box.innerHTML = `<div class="pp-over-card"><div class="pz-win">🎉 第 ${g.lvNo} 關過關！</div>
        <div class="ty-result-grid">
          <div><b>${r.count}</b><span>流過的格數（目標 ${r.need}）</span></div>
          <div><b>${r.score}</b><span>分數${r.newHi ? '（新紀錄！）' : ''}</span></div>
          <div><b>${grant && grant.stars ? '+' + grant.stars + '⭐' : '—'}</b><span>星星</span></div>
          <div><b>${grant && grant.xp ? '+' + grant.xp : '—'}</b><span>經驗值</span></div>
        </div>
        <p>${r.crosses ? `🔀 交叉 ${r.crosses} 次　` : ''}${r.unused ? `沒用到的水管 ${r.unused} 片（−${r.unused * SCORE.unused}）` : '🏅 沒有浪費任何一片水管！'}</p>
        ${grant && grant.note ? `<p class="ty-note">${ctx.esc(grant.note)}</p>` : ''}
        ${last ? '<p>🏆 30 關全部完成！你是真正的水管王！</p>' : ''}
        <div class="pz-result-btns"><button class="btn btn-soft" data-pp-o="home">🏠 回選單</button><button class="btn btn-soft" data-pp-o="again">🔁 再玩一次</button>${last ? '' : '<button class="btn btn-orange" data-pp-o="next">▶ 下一關</button>'}</div></div>`;
      try { if (window.PuppyFx) window.PuppyFx.confetti(box); } catch (e) { /* 忽略 */ }
    } else {
      const why = r.endMissing && r.count >= r.need ? '格數夠了，可是水沒有流進花盆🌱。' : `還差 <b>${r.need - r.count}</b> 格。`;
      box.innerHTML = `<div class="pp-over-card"><div class="pp-over-t">💦 水漏出來了！</div>
        <p>流過 ${r.count} 格，${why}</p><p class="section-sub">小祕訣：先接水塔附近的路；不要的水管放到角落；快來不及時，先接最前面那一格！</p>
        <div class="pz-result-btns"><button class="btn btn-soft" data-pp-o="home">🏠 回選單</button><button class="btn btn-orange" data-pp-o="again">🔁 再試一次</button></div></div>`;
    }
    box.querySelectorAll('[data-pp-o]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.ppO, no = g.lvNo;
      if (k === 'home') { stopLoop(); g = null; ctx.back(); }
      else start(k === 'next' ? no + 1 : no);
    }));
  }
  function bindCanvas() {
    cv.addEventListener('pointermove', ev => {
      if (ev.pointerType === 'touch') return;
      const h = cellFromEvent(ev);
      if ((h && hover && h.x === hover.x && h.y === hover.y) || (!h && !hover)) return;
      hover = h; if (!loopOn) draw();
    });
    cv.addEventListener('pointerleave', () => { hover = null; if (!loopOn) draw(); });
    cv.addEventListener('pointerdown', ev => {
      if (ev.button != null && ev.button > 0) return;
      ev.preventDefault();
      const h = cellFromEvent(ev);
      if (!h) return;
      cursor = null;
      if (g && g.paused) togglePause(false);
      doPlace(h.x, h.y);
    });
    cv.addEventListener('contextmenu', ev => ev.preventDefault());
  }
  function onKey(ev) {
    if (!g || !cv || !cv.isConnected || !ctx || !ctx.pane || !ctx.pane.getClientRects().length) return;
    const tag = (ev.target && ev.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = ev.key;
    if (k === 'p' || k === 'P') { togglePause(); ev.preventDefault(); return; }
    if (g.phase === 'done') return;
    if (k === 'f' || k === 'F') { audio(); if (fast(g)) { flush(); paintHud(); } ev.preventDefault(); return; }
    const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
    if (mv) {
      if (!cursor) cursor = { x: g.L.start.x, y: g.L.start.y };
      cursor = { x: clamp(cursor.x + mv[0], 0, COLS - 1), y: clamp(cursor.y + mv[1], 0, ROWS - 1) };
      hover = null; draw(); ev.preventDefault(); return;
    }
    if ((k === ' ' || k === 'Enter') && cursor) { doPlace(cursor.x, cursor.y); ev.preventDefault(); }
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    lastHud = '';
    cv = pane.querySelector('#ppCanvas'); c2 = cv.getContext('2d');
    paintHud();
    fit();
    try { const top = pane.querySelector('.pp-play').getBoundingClientRect().top; if (Math.abs(top - 90) > 4) { window.scrollBy(0, top - 90); fit(); } } catch (e) { /* 忽略 */ }
    bindCanvas();
    pane.querySelector('#ppPause').addEventListener('click', () => togglePause());
    pane.querySelector('#ppSnd').addEventListener('click', ev => {
      muted = !muted; try { localStorage.setItem('puppy_pipe_mute', muted ? '1' : '0'); } catch (e) { /* 忽略 */ }
      ev.currentTarget.textContent = muted ? '🔇' : '🔊'; if (!muted) { audio(); bgmNext = 0; }
    });
    pane.querySelector('#ppFast').addEventListener('click', () => { audio(); if (g && fast(g)) { flush(); paintHud(); } });
    pane.querySelector('#ppQuit').addEventListener('click', async () => {
      if (g.phase !== 'done' && g.placed > 0 && !await PuppyAsk('要離開這一關嗎？')) return;
      stopLoop(); g = null; ctx.back();
    });
    paintHud(); draw();
    if (g.phase === 'done') showOver(null);
    else startLoop();
    ctx.focus();
  }
  function start(no) {
    no = clamp(no || 1, 1, unlocked());
    const s = loadStore(); s.cur = no; saveStore(s);
    stopLoop();
    g = newGame(no);
    hover = null; cursor = null; bgmI = 0;
    ctx.enter(api, LEVELS[no - 1].id);
    audio();
    render();
  }

  // ════════════════════════════════════════════════════════════════════
  //  對外
  // ════════════════════════════════════════════════════════════════════
  let resizeT = 0;
  const api = {
    attach(c) {
      if (!ctx) {
        window.addEventListener('keydown', onKey);
        window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (g && cv && cv.isConnected) { fit(); draw(); } }, 200); });
        document.addEventListener('visibilitychange', () => { if (document.hidden && g && g.phase !== 'done' && loopOn) togglePause(true); });
      }
      ctx = c;
    },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-pp-play]').forEach(b => b.addEventListener('click', () => start(+b.dataset.ppPlay)));
      el.querySelectorAll('[data-pp-lv]').forEach(b => b.addEventListener('click', () => start(+b.dataset.ppLv)));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && g.phase !== 'done'; },
    hide() { if (g && g.phase !== 'done') g.paused = true; stopLoop(); },
    LEVELS,
    _t: {
      RAW, WORLDS, PIECES, KID_ACT, findPlans, BAG, decode, through, sidesOf, shapeFor, plan, findPlan, botPlay, newGame, step, place, canPlace, fast, danger, curve, layoutFor, unlocked, loadStore, saveStore, LS_KEY,
      game: () => g, start, consts: { COLS, ROWS, CS, SCORE },
      // 自我測試：關卡資料、找得到路、規則（放、蓋掉、水流、交叉、單行道、傳送、花盆）、電腦玩第 1 關
      checkAll(full, seeds) {
        const msgs = [];
        const ok = (c, m) => { if (!c) msgs.push(m); };
        ok(NLV === 30 && LEVELS.length === 30, '關卡數不是 30');
        RAW.forEach((r, i) => {
          const L = decode(i);
          ok(r.m.length === ROWS && r.m.every(row => row.length === COLS), `第 ${i + 1} 關大小不對`);
          ok(!!L.start, `第 ${i + 1} 關沒有水塔`);
          if (!L.start) return;
          const nx = L.start.x + DX[L.start.d], ny = L.start.y + DY[L.start.d];
          ok(nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS, `第 ${i + 1} 關水塔朝外面`);
          (r.tp || []).forEach(p => { ok(r.m[p[0][1]][p[0][0]] === 'P' && r.m[p[1][1]][p[1][0]] === 'P', `第 ${i + 1} 關傳送洞位置不對`); });
          ok(!!findPlan(L, 40), `第 ${i + 1} 關找不到可以過關的路`);
        });
        // 規則
        const t = newGame(1, 5);
        t.queue[0] = 'H';
        const s = t.L.start;
        ok(place(t, s.x + 1, s.y) === 'place', '空地放不下水管');
        ok(place(t, s.x, s.y) === '', '水塔上不應該能放');
        t.queue[0] = 'V';
        ok(place(t, s.x + 1, s.y) === 'replace' && t.score === -SCORE.replace && t.busy > 0, '蓋掉舊水管沒有扣分或沒有等待');
        // 走一條直線：水塔 → 3 片橫管 → 漏水
        const t2 = newGame(1, 9);
        for (let k = 1; k <= 3; k++) { t2.queue[0] = 'H'; t2.busy = 0; place(t2, s.x + k, s.y); }
        for (let f = 0; f < 3000 && t2.phase !== 'done'; f++) step(t2, 0.05);
        ok(t2.phase === 'done' && t2.count === 3 && t2.result && !t2.result.ok, '水流格數或漏水判斷不對：' + t2.count);
        // 十字管交叉加分
        const L4 = decode(3);
        const cross = { t: 'X' };
        ok(through(cross, 3) === 1 && through(cross, 0) === 2, '十字管方向不對');
        cross.wet = { h: 1 }; ok(through(cross, 1) === -1 && through(cross, 2) === 0, '十字管第二次流過不對');
        ok(L4.need === 12, '第 4 關資料不對');
        // 單行道
        const ow = { t: 'OW', d: 1 };
        ok(through(ow, 3) === 1 && through(ow, 1) === -1, '單行道方向不對');
        // 傳送洞、花盆
        const L20 = decode(19), pc = L20.cells[4][1];
        ok(pc && pc.t === 'P' && pc.to && pc.to.x === 6 && pc.to.y === 2 && through(pc, 2) === 'tp' && through(pc, 0) === -1, '傳送洞不對');
        const L19 = decode(18);
        ok(L19.end && through(L19.cells[L19.end.y][L19.end.x], L19.end.d) === 'end', '花盆不對');
        // 快放水
        const t3 = newGame(1, 3);
        fast(t3);
        ok(t3.phase === 'flow' && t3.fast, '快放水沒有馬上放水');
        // 電腦玩（測試時只玩幾關；完整的 30 關×40 種順序在 tools\check_pipe.js）
        const list = full ? RAW.map((_, i) => i + 1) : [1, 13, 20];
        const nSeeds = full ? (seeds || 40) : 2;
        list.forEach(no => {
          for (let sd = 1; sd <= nSeeds; sd++) {
            const r = botPlay(no, sd * 101 + no);
            if (!r.ok) { msgs.push(`第 ${no} 關電腦沒過（順序 ${sd}：流 ${r.count}/${r.need}，${r.how || r.why}）`); break; }
          }
        });
        api._t.msgs = msgs;
        return !msgs.length;
      }
    }
  };
  window.PuppyPipe = api;
})();
