// 《汪汪小精靈 學習小伙伴》🐲 小藍龍泡泡島（v3.85.0 起，益智挑戰；老師 12-21：想要像以前那種「一個畫面一關、吐泡泡包住怪物再撞破」的懷念遊戲，主角用小藍龍）
// 玩法元素（角色、怪物、關卡、畫面、音樂全部原創）：
//   ・一個畫面一關，共 100 關（10 個世界 × 10 關），第 50 關、第 100 關是頭目
//   ・吐泡泡把怪物包起來，再撞破泡泡 → 怪物變成水果；一次撞破好幾個會「連鎖」，分數一路加倍
//   ・按住跳躍鍵落在泡泡上可以「踩泡泡」往上彈；地板中間有洞的關卡，從下面掉下去會從上面掉回來
//   ・泡泡包太久，怪物會逃出來並且「生氣」（變紅、變快）
//   ・特殊泡泡：⚡ 雷電泡泡（閃電橫著打）、🔥 火焰泡泡（地上燒一排火）、💧 水流泡泡（大水把怪物沖走）
//   ・字母泡泡 L U C K Y：集滿 5 個 → 多一條命，而且直接過關
//   ・拖太久會出現「快一點！」，再拖就有打不倒的「黑雲怪」來追
//   ・道具：水果加分、糖果（射更遠／連發／更快）、跑鞋、時鐘、愛心、炸彈、魔法藥水、雨傘（跳 3 關）；有些要達成「小秘密」才會出現
//   ・1 人或 2 人一起玩（2P 是粉紅色的小龍），電腦用鍵盤、平板用螢幕上的大按鈕
// 關卡資料在 bubble_levels.js（由老師電腦 tools\make_bubble_levels.js 產生），每一關都經過：
//   ① 地形檢查：用遊戲本身的跳躍物理，從出生點把走得到的地方全部算出來，每一塊平台、每一隻怪物、泡泡飄去的地方都要碰得到
//   ② 自動玩家：用同一套遊戲程式讓電腦自己玩（不會被打到的測試模式），每一關都要真的打完
(function () {
  'use strict';

  // ════════════════════════════════════════════════════════════════════
  //  常數（單位：像素、每秒 60 格）
  // ════════════════════════════════════════════════════════════════════
  const T = 16, COLS = 28, ROWS = 22, W = COLS * T, H = ROWS * T, HUD = 30;
  const XL = 2 * T, XR = W - 2 * T;             // 左右牆壁內側
  const G = 0.25, JUMP = 5.5, MAXF = 2.6, WALK = 1.4;
  const PW = 12, PH = 14, MW = 14, MH = 14, BR = 8;
  const NLV = 100;
  const LETTERS = ['L', 'U', 'C', 'K', 'Y'];
  const LS_KEY = 'puppy_bubble_v1';
  const GAP0 = 12, GAP1 = 15;                   // 地板、天花板中間的洞（第 12～15 格）
  const START_C = [3, 24];
  const WORLDS = [
    { n: '草原', t: '#7bc96f', e: '#4f9a45', b: ['#bfe9ff', '#eefaff'], d: 'flower' },
    { n: '海邊', t: '#f2c879', e: '#c99a45', b: ['#7fcdf2', '#d9f3ff'], d: 'wave' },
    { n: '糖果', t: '#ff9ec7', e: '#e0679f', b: ['#ffd9ec', '#fff6fb'], d: 'dot' },
    { n: '森林', t: '#9b7650', e: '#6a4d31', b: ['#a8e6a1', '#e8f8e3'], d: 'leaf' },
    { n: '冰雪', t: '#bfeeff', e: '#6cbfe0', b: ['#dff0ff', '#ffffff'], d: 'snow' },
    { n: '沙漠', t: '#eaa762', e: '#b8722f', b: ['#ffdf9e', '#fff5dc'], d: 'sun' },
    { n: '雲端', t: '#ffffff', e: '#a9b9d6', b: ['#8fbaff', '#dbe9ff'], d: 'cloud' },
    { n: '火山', t: '#c8583c', e: '#7d2c1c', b: ['#ffab80', '#ffe3d1'], d: 'ember' },
    { n: '星空', t: '#8a7dff', e: '#4b3fc4', b: ['#17153f', '#37327a'], d: 'star', dark: true },
    { n: '雷雲城', t: '#7c8a9a', e: '#454f5b', b: ['#3e4360', '#727aa0'], d: 'bolt', dark: true }
  ];
  // 怪物（全部原創）
  const MON = {
    g: { n: '咕嚕球', sp: 0.7, as: 1.3, d: '圓滾滾，走來走去，偶爾往上跳' },
    h: { n: '蹦蹦菇', sp: 0.9, as: 1.4, d: '一直蹦蹦跳，會朝你跳過來' },
    f: { n: '嗡嗡蜂', sp: 0.8, as: 1.3, d: '斜斜地飛，碰到牆就反彈，平台擋不住牠' },
    s: { n: '噗噗掌', sp: 0.5, as: 0.9, d: '仙人掌，看到你在同一排就吐種子' },
    c: { n: '霧霧', sp: 0.32, as: 0.6, d: '一團小霧，慢慢飄過來，平台擋不住牠' },
    r: { n: '滾滾蝟', sp: 1.1, as: 1.8, d: '跑得快，很愛往上跳' },
    M: { n: '大王菇', hp: 16, d: '第 50 關的頭目：超大的蹦蹦菇' },
    B: { n: '雷雲大王', hp: 24, d: '第 100 關的最終頭目：會丟星星' }
  };
  // 連鎖的水果：一次撞破越多，分數越高
  const CHAIN_FRUIT = [['🍌', 1000], ['🍉', 2000], ['🍇', 4000], ['🍑', 8000], ['🍍', 16000], ['🍰', 32000], ['💎', 64000]];
  const SMALL_FRUIT = [['🍓', 100], ['🍒', 200], ['🍊', 300], ['🍋', 400], ['🥝', 500], ['🍈', 600], ['🍐', 700], ['🥥', 800]];
  const ITEMS = {
    pink: { e: '🍬', n: '粉紅糖果', d: '泡泡射得更遠' },
    blue: { e: '🍭', n: '藍色棒棒糖', d: '泡泡連發更快' },
    yellow: { e: '🍮', n: '黃色布丁', d: '泡泡飛得更快' },
    shoe: { e: '👟', n: '跑鞋', d: '走路變快' },
    clock: { e: '⏰', n: '時鐘', d: '怪物全部暫停 6 秒' },
    heart: { e: '💖', n: '愛心', d: '8 秒無敵，碰到怪物就變水果' },
    bomb: { e: '💣', n: '炸彈', d: '畫面上的怪物全部變水果' },
    potion: { e: '🧪', n: '魔法藥水', d: '怪物全部變水果，天上還會掉巧克力' },
    umbrella: { e: '☂️', n: '雨傘', d: '直接跳過 3 關（不會跳過頭目）' }
  };
  const MILESTONES = [];
  for (let k = 1; k <= 10; k++) {
    MILESTONES.push({ id: 'bb' + (k * 10), name: `小藍龍泡泡島：過完第 ${k * 10} 關`, short: `🐲 第 ${k * 10} 關`, desc: `${WORLDS[k - 1].n}世界（第 ${k * 10 - 9}～${k * 10} 關）`, stars: [1, 1, 2, 2, 3, 2, 2, 3, 3, 5][k - 1], xp: 4 + k * 2, per: 1, lv: k * 10 });
  }

  // ════════════════════════════════════════════════════════════════════
  //  小工具
  // ════════════════════════════════════════════════════════════════════
  function rngOf(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const hitRR = (a, b, s) => a.x + s < b.x + b.w - s && a.x + a.w - s > b.x + s && a.y + s < b.y + b.h - s && a.y + a.h - s > b.y + s;
  function hitCR(cx, cy, r, b) {
    const nx = clamp(cx, b.x, b.x + b.w), ny = clamp(cy, b.y, b.y + b.h);
    return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) < r * r;
  }

  // ════════════════════════════════════════════════════════════════════
  //  關卡
  // ════════════════════════════════════════════════════════════════════
  // 原始資料：m＝第 1～20 列（每列 24 格，'#'＝平台），g＝地板／天花板中間有洞，e＝怪物 [種類, 欄, 列]，
  //           s＝特殊泡泡（t 雷、f 火、w 水），a＝泡泡集合點 [x, y]，h＝幾秒後「快一點！」，n＝關卡名字
  function decode(i, src) {
    src = src || (window.PUPPY_BUBBLE_LEVELS || [])[i];
    if (!src) return null;
    const solid = [];
    for (let r = 0; r < ROWS; r++) solid.push(new Array(COLS).fill(false));
    for (let r = 1; r <= 20; r++) {
      const row = src.m[r - 1] || '';
      for (let c = 2; c < COLS - 2; c++) solid[r][c] = row[c - 2] === '#';
    }
    for (let c = 2; c < COLS - 2; c++) {
      const hole = src.g && c >= GAP0 && c <= GAP1;
      solid[ROWS - 1][c] = !hole; solid[0][c] = !hole;
    }
    return {
      n: i + 1, solid, gap: !!src.g, mons: (src.e || []).map(e => ({ t: e[0], c: e[1], r: e[2] })),
      sp: src.s || '', air: src.a || [W / 2, 28], hurry: src.h || 40, w: Math.min(9, Math.floor(i / 10)), name: src.n || '',
      boss: (src.e || []).some(e => e[0] === 'M' || e[0] === 'B')
    };
  }
  function isSurf(L, c, r) { return r >= 2 && r < ROWS && c >= 2 && c < COLS - 2 && L.solid[r][c] && !L.solid[r - 1][c]; }
  function groundUnder(L, x, w, feet) {
    const r = Math.round(feet / T);
    if (Math.abs(r * T - feet) > 0.001) return false;
    const c0 = Math.floor((x + 1) / T), c1 = Math.floor((x + w - 1) / T);
    for (let c = c0; c <= c1; c++) if (isSurf(L, c, r)) return true;
    return false;
  }
  // 身體移動：左右走（牆壁擋住）、重力、單向平台（從下面可以穿上來，從上面落下會站住）、上下穿越
  function moveBody(L, b, dx, wantJump, jv) {
    b.x += dx;
    if (b.x < XL) b.x = XL;
    if (b.x > XR - b.w) b.x = XR - b.w;
    let ev = 0;
    if (b.og && !groundUnder(L, b.x, b.w, b.y + b.h)) { b.og = false; b.vy = 0; }
    if (b.og && wantJump) { b.og = false; b.vy = -(jv || JUMP); ev = 1; }
    if (!b.og) {
      b.vy = Math.min(b.vy + G, MAXF);
      if (b.vy > 0) {
        const f0 = b.y + b.h, f1 = f0 + b.vy;
        const k0 = Math.ceil(f0 / T - 1e-6), k1 = Math.floor(f1 / T + 1e-6);
        for (let k = k0; k <= k1; k++) {
          if (k * T >= f0 - 1e-6 && groundUnder(L, b.x, b.w, k * T)) { b.y = k * T - b.h; b.vy = 0; b.og = true; ev |= 2; break; }
        }
      }
      if (!b.og) b.y += b.vy;
      if (b.y > H) b.y -= H + T;
      else if (b.y < -2 * T) b.y += H + T;
    }
    return ev;
  }
  function surfCells(L) {
    const a = [];
    for (let r = 2; r < ROWS; r++) for (let c = 2; c < COLS - 2; c++) if (isSurf(L, c, r)) a.push([c, r]);
    return a;
  }
  function segments(L) {
    const a = [];
    for (let r = 2; r < ROWS; r++) {
      let c0 = -1;
      for (let c = 2; c <= COLS - 2; c++) {
        const s = c < COLS - 2 && isSurf(L, c, r);
        if (s && c0 < 0) c0 = c;
        if (!s && c0 >= 0) { a.push({ r, c0, c1: c - 1 }); c0 = -1; }
      }
    }
    return a;
  }

  // ── 地形檢查（可到達分析）：用一樣的物理，從每個站得住的格子試各種走法、跳法 ──
  // 招式：w＝走一格、f＝一直走到掉下去、j＝起跳（d 方向按住 k 格）
  const MACROS = [
    { j: 0, d: -1, k: 12, w: 1 }, { j: 0, d: 1, k: 12, w: 1 },
    { j: 0, d: -1, k: 999 }, { j: 0, d: 1, k: 999 },
    { j: 1, d: 0, k: 0 }
  ];
  [-1, 1].forEach(d => [6, 14, 24, 36, 999].forEach(k => MACROS.push({ j: 1, d, k })));
  [-1, 1].forEach(d => MACROS.push({ j: 1, d, k: 999, back: 22 }));   // 起跳後往回拉
  function nodeX(c) { return c * T + T / 2 - PW / 2; }
  function landNode(L, b) {
    const r = Math.round((b.y + b.h) / T);
    const cc = Math.floor((b.x + b.w / 2) / T);
    if (isSurf(L, cc, r)) return [cc, r];
    const c0 = Math.floor((b.x + 1) / T), c1 = Math.floor((b.x + b.w - 1) / T);
    for (let c = c0; c <= c1; c++) if (isSurf(L, c, r)) return [c, r];
    return null;
  }
  function macroInput(m, f) {
    let d = f < m.k ? m.d : 0;
    if (m.back && f >= m.back) d = -m.d;
    return { d, j: !!(m.j && f === 0) };
  }
  function runMacro(L, c, r, m, traj) {
    const b = { x: nodeX(c), y: r * T - PH, w: PW, h: PH, vy: 0, og: true };
    let left = false;
    for (let f = 0; f < 420; f++) {
      const inp = macroInput(m, f);
      if (m.w && f >= m.k) break;
      moveBody(L, b, inp.d * WALK, inp.j);
      if (traj && f < 90) traj.push(b.x + PW / 2, b.y + PH / 2);
      if (!b.og) left = true;
      if (left && b.og) return landNode(L, b);
      if (!m.j && !m.w && !left && f > 200) return null;
    }
    if (m.w && b.og) return landNode(L, b);
    return null;
  }
  function reach(L, opt) {
    opt = opt || {};
    const key = (c, r) => r * COLS + c;
    const nodes = new Map();
    function node(c, r) {
      const k = key(c, r);
      let n = nodes.get(k);
      if (!n) {
        n = { c, r, k, e: [], air: false, tr: [] };
        nodes.set(k, n);
        MACROS.forEach((m, mi) => {
          const tr = m.j ? [] : null;
          const to = runMacro(L, c, r, m, tr);
          if (tr) n.tr.push([mi, tr]);
          if (to && key(to[0], to[1]) !== k) n.e.push({ m: mi, to: key(to[0], to[1]), c: to[0], r: to[1] });
        });
      }
      return n;
    }
    const start = [];
    START_C.forEach(c => { for (let r = ROWS - 1; r >= 2; r--) if (isSurf(L, c, r)) { start.push(key(c, r)); node(c, r); break; } });
    const seen = new Set(start), q = start.slice();
    while (q.length) {
      const k = q.shift(), n = nodes.get(k);
      n.e.forEach(e => { if (!seen.has(e.to)) { seen.add(e.to); node(e.c, e.r); q.push(e.to); } });
    }
    // 泡泡集合點碰得到嗎（跳起來時身體碰到集合點附近）
    const [ax, ay] = L.air;
    let airOk = false;
    seen.forEach(k => {
      const n = nodes.get(k);
      n.tr.forEach(([, tr]) => { for (let i = 0; i < tr.length; i += 2) if (Math.abs(tr[i] - ax) < BR + 6 && Math.abs(tr[i + 1] - ay) < BR + 7) { n.air = true; airOk = true; break; } });
    });
    return { nodes, seen, start, airOk, key };
  }
  // 地形檢查：每一塊平台都走得到、每隻怪物站的平台走得到、泡泡集合點碰得到
  function staticCheck(L, R) {
    R = R || reach(L);
    const bad = [];
    const segs = segments(L);
    segs.forEach(s => {
      let ok = false;
      for (let c = s.c0; c <= s.c1; c++) if (R.seen.has(R.key(c, s.r))) { ok = true; break; }
      if (!ok) bad.push(`第 ${s.r} 列 ${s.c0}～${s.c1} 格的平台走不到`);
    });
    L.mons.forEach(m => {
      if ('ghsr'.indexOf(m.t) >= 0 && !(isSurf(L, m.c, m.r) && R.seen.has(R.key(m.c, m.r)))) bad.push(`怪物 ${m.t}（${m.c},${m.r}）不是站在走得到的平台上`);
      if ('fcMB'.indexOf(m.t) >= 0 && (m.c < 2 || m.c > COLS - 3 || m.r < 1 || m.r > ROWS - 2)) bad.push(`怪物 ${m.t} 在牆壁裡`);
    });
    if (!R.airOk) bad.push('泡泡集合點碰不到');
    if (!L.mons.length) bad.push('沒有怪物');
    return { ok: bad.length === 0, bad, segs: segs.length, nodes: R.seen.size };
  }

  // ════════════════════════════════════════════════════════════════════
  //  遊戲本體（不用畫面也能跑：自動測試、自動玩家用同一套）
  // ════════════════════════════════════════════════════════════════════
  function newPlayer(id) {
    return {
      id, x: 0, y: 0, w: PW, h: PH, vy: 0, og: true, face: id ? -1 : 1, lives: 3, score: 0, inv: 0, dead: 0, out: false,
      cool: 0, mouth: 0, letters: [0, 0, 0, 0, 0], pw: {}, star: 0, water: null, inp: { l: 0, r: 0, j: 0, b: 0 }, anim: 0,
      st: { shot: 0, jump: 0, pop: 0, walk: 0, bounce: 0, empty: 0, thunder: 0, water: 0 }, ext: 0
    };
  }
  function newGame(opt) {
    const g = {
      np: opt.np || 1, lv: (opt.lv || 1) - 1, seed: opt.seed == null ? (Date.now() & 0xffff) : opt.seed, god: !!opt.god,
      players: [], over: false, win: false, paused: false, ev: [], hi: opt.hi || 0, cleared: [], frames: 0
    };
    for (let i = 0; i < g.np; i++) g.players.push(newPlayer(i));
    loadLevel(g, g.lv);
    return g;
  }
  function placePlayer(g, p) {
    const L = g.L, c = START_C[p.id];
    let r = ROWS - 1;
    for (let rr = ROWS - 1; rr >= 2; rr--) if (isSurf(L, c, rr)) { r = rr; break; }
    p.x = nodeX(c); p.y = r * T - PH; p.vy = 0; p.og = true; p.face = p.id ? -1 : 1; p.water = null;
  }
  function loadLevel(g, i) {
    g.lv = i;
    g.L = decode(i);
    g.rng = rngOf(g.seed * 131 + i * 7919 + 1);
    g.t = 0; g.mons = []; g.bubbles = []; g.fruits = []; g.items = []; g.shots = []; g.fires = []; g.waters = []; g.pops = []; g.chains = [];
    g.hurry = false; g.chaser = null; g.clearT = 0; g.freeze = 0; g.boss = null; g.banner = { t: 150, txt: `第 ${i + 1} 關`, sub: g.L.name || WORLDS[g.L.w].n + '世界' };
    g.spT = 240; g.letT = 600 + Math.floor(g.rng() * 300); g.itemN = 0; g.bigChain = 0; g.skipTo = 0; g.cells = surfCells(g.L);
    g.L.mons.forEach((m, k) => addMon(g, m.t, m.c, m.r, 70 + k * 15));   // 怪物一隻一隻出場，開場先給小朋友看清楚
    g.players.forEach(p => { if (!p.out) { placePlayer(g, p); p.inv = 150; } });
    g.R = null;
  }
  function addMon(g, t, c, r, wait) {
    const big = t === 'M' || t === 'B';
    const m = {
      t, x: 0, y: 0, w: big ? (t === 'B' ? 48 : 40) : MW, h: big ? (t === 'B' ? 44 : 40) : MH, vy: 0, og: false, face: g.rng() < 0.5 ? -1 : 1,
      st: 'live', angry: false, wait: wait || 0, think: 60 + Math.floor(g.rng() * 90), cool: 90 + Math.floor(g.rng() * 90), vx: 0, anim: Math.floor(g.rng() * 60)
    };
    if ('ghsr'.indexOf(t) >= 0) { m.x = c * T + T / 2 - m.w / 2; m.y = r * T - m.h; m.og = true; }
    else { m.x = c * T + T / 2 - m.w / 2; m.y = r * T + T / 2 - m.h / 2; }
    if (t === 'f') { m.vx = m.face * 0.8; m.vy = (g.rng() < 0.5 ? -1 : 1) * 0.8; }
    if (big) {
      m.hp = m.hp0 = MON[t].hp + (g.np > 1 ? (t === 'B' ? 10 : 6) : 0);
      m.x = clamp(m.x, XL, XR - m.w); m.y = clamp(m.y, T, H - T - m.h);
      if (t === 'B') { m.vx = 1; m.vy = 0.7; }
      m.flash = 0; m.summon = 0; g.boss = m;
    }
    g.mons.push(m);
    return m;
  }
  function liveMons(g) { return g.mons.filter(m => m.st === 'live' || m.st === 'bub' || m.st === 'water' || m.st === 'trap'); }
  function nearestPlayer(g, x, y) {
    let best = null, bd = 1e9;
    g.players.forEach(p => { if (p.out || p.dead) return; const d = Math.abs(p.x - x) + Math.abs(p.y - y); if (d < bd) { bd = d; best = p; } });
    return best;
  }
  function say(g, k, x, y, txt) { g.ev.push(k); if (txt) g.pops.push({ x, y, txt, t: 60 }); }
  function addScore(g, p, v, x, y) {
    if (!p) p = g.players.find(q => !q.out) || g.players[0];
    const before = p.score;
    p.score += v;
    [100000, 300000, 600000].forEach(s => { if (before < s && p.score >= s) { p.lives++; say(g, 'extend', p.x, p.y - 10, '多一條命！'); } });
    if (x != null) g.pops.push({ x, y, txt: String(v), t: 50 });
    if (p.score > g.hi) g.hi = p.score;
  }
  function addFruit(g, x, y, e, v, p) {
    g.fruits.push({ x: x - 7, y: y - 7, w: 14, h: 14, vy: -3 - g.rng() * 1.5, vx: (g.rng() - 0.5) * 3, og: false, e, v, t: 0, life: 600, p });
  }
  // 怪物被打倒 → 變水果；chain＝同一次連鎖的第幾隻
  function killMon(g, m, p, chainObj) {
    if (m.st === 'dead') return;
    m.st = 'dead';
    if (m.t === 'M' || m.t === 'B') return;
    let k = 0;
    if (chainObj) { k = chainObj.kills++; }
    const fr = CHAIN_FRUIT[Math.min(k, CHAIN_FRUIT.length - 1)];
    addFruit(g, m.x + m.w / 2, m.y + m.h / 2, fr[0], fr[1], p);
    if (k >= 2) g.bigChain = Math.max(g.bigChain, k + 1);
    say(g, 'kill');
  }
  // ── 泡泡 ──
  function shoot(g, p) {
    const range = p.pw.pink ? 100 : 68, sp = p.pw.yellow ? 6.5 : 4.6;
    const b = { x: p.x + p.w / 2 + p.face * 6, y: p.y + p.h / 2, vx: p.face * sp, ph: 0, d: 0, range, t: 0, k: 'n', mon: null, pop: -1, owner: p };
    if (b.x < XL + BR) b.x = XL + BR;
    if (b.x > XR - BR) b.x = XR - BR;
    g.bubbles.push(b);
    p.cool = p.pw.blue ? 9 : 17; p.mouth = 8; p.st.shot++;
    say(g, 'shoot');
  }
  function startPop(g, b, p, chainObj) {
    if (b.pop >= 0) return;
    const ch = chainObj || { kills: 0, p, n: 0 };
    b.pop = 0; b.chain = ch; b.by = p; ch.n++;
    g.chains.push({ b, wait: chainObj ? 4 : 0 });
  }
  function popNow(g, b) {
    const p = b.by, ch = b.chain;
    b.dead = true;
    if (p) { p.st.pop++; }
    if (b.k === 'n') {
      if (b.mon) {
        if (b.mon.t === 'M' || b.mon.t === 'B') { bossBeaten(g, b.mon, p); }
        else killMon(g, b.mon, p, ch);
      } else { if (p) { p.st.empty++; addScore(g, p, 10); } }
      say(g, 'pop');
    } else if (b.k === 'L') {
      if (p) {
        p.letters[b.letter] = 1;
        addScore(g, p, 500, b.x, b.y - 10);
        say(g, 'letter');
        if (p.letters.every(Boolean)) {
          p.letters = [0, 0, 0, 0, 0]; p.lives++; p.ext++;
          g.banner = { t: 150, txt: 'L U C K Y！', sub: '多一條命，直接過關！' };
          say(g, 'extend');
          g.mons.forEach(m => { if (m.st === 'live' || m.st === 'bub') killMon(g, m, p, ch); });
          g.bubbles.forEach(x => { if (x.mon) x.dead = true; });
          g.skipTo = Math.min(g.lv + 1, nextBossIdx(g.lv));
          g.clearT = 1;
        }
      }
    } else if (b.k === 't') {
      if (p) p.st.thunder++;
      const dir = p ? p.face : 1;
      g.shots.push({ k: 'bolt', x: b.x - 8, y: b.y - 7, w: 16, h: 14, vx: dir * 4.5, p, chain: { kills: 0, p }, t: 0 });
      say(g, 'thunder');
    } else if (b.k === 'f') {
      g.shots.push({ k: 'fireball', x: b.x - 5, y: b.y - 5, w: 10, h: 10, vy: 1, p, chain: { kills: 0, p }, t: 0 });
      say(g, 'fire');
    } else if (b.k === 'w') {
      if (p) p.st.water++;
      g.waters.push({ x: b.x - 6, y: b.y - 6, w: 12, h: 12, vy: 0, og: false, dir: p ? p.face : 1, trail: [], t: 0, p, chain: { kills: 0, p }, riders: [], mons: [] });
      say(g, 'water');
    }
    // 連鎖：碰在一起的泡泡也一起破
    g.bubbles.forEach(o => {
      if (o.dead || o.pop >= 0 || o.ph === 0) return;
      if (Math.hypot(o.x - b.x, o.y - b.y) < 2 * BR + 4) startPop(g, o, p, ch);
    });
  }
  function nextBossIdx(i) { return i < 49 ? 49 : 99; }
  function bossBeaten(g, m, p) {
    m.st = 'dead';
    addFruit(g, m.x + m.w / 2, m.y + m.h / 2, m.t === 'B' ? '👑' : '🏆', m.t === 'B' ? 100000 : 50000, p);
    g.banner = { t: 160, txt: m.t === 'B' ? '打敗雷雲大王！' : '打敗大王菇！', sub: '撿起寶物吧！' };
    say(g, 'boss');
    g.mons.forEach(o => { if (o !== m && (o.st === 'live' || o.st === 'bub')) killMon(g, o, p, { kills: 0 }); });
  }
  function stepBubbles(g) {
    const L = g.L, [ax, ay] = L.air;
    g.bubbles.forEach(b => {
      if (b.dead || b.pop >= 0) return;
      b.t++;
      if (b.ph === 0) {
        b.x += b.vx; b.d += Math.abs(b.vx);
        if (b.x < XL + BR) { b.x = XL + BR; b.ph = 1; }
        if (b.x > XR - BR) { b.x = XR - BR; b.ph = 1; }
        if (b.d >= b.range) b.ph = 1;
        // 包住怪物
        for (const m of g.mons) {
          if (m.st !== 'live' || m.wait > 0) continue;
          if (!hitCR(b.x, b.y, BR + 1, m)) continue;
          if (m.t === 'M' || m.t === 'B') {
            m.hp--; m.flash = 8; b.dead = true; say(g, 'bossHit');
            if (m.hp <= 0) { m.st = 'trap'; const nb = { x: m.x + m.w / 2, y: m.y + m.h / 2, ph: 1, t: 0, k: 'n', mon: m, pop: -1, big: true, r: m.w / 2 + 8 }; g.bubbles.push(nb); }
            break;
          }
          m.st = 'bub'; b.mon = m; b.ph = 1; b.t = 0; say(g, 'catch');
          break;
        }
        return;
      }
      const up = b.k === 'n' ? 0.5 : 0.6;
      if (b.y > ay + 0.5) { b.y -= Math.min(up, b.y - ay); b.x += Math.sin((b.t + b.x) / 23) * 0.25; }
      else { const dx = ax - b.x; b.x += clamp(dx, -0.4, 0.4); b.y += Math.sin(b.t / 17) * 0.12; }
      const r = b.r || BR;
      b.x = clamp(b.x, XL + r, XR - r);
      if (b.y < T + r) b.y = T + r;
      // 壽命
      if (b.k === 'n' && !b.mon && b.t > 600) b.dead = true;
      if (b.k === 'n' && b.mon && !b.big && b.t > 540) {
        const m = b.mon; m.st = 'live'; m.angry = true; m.x = b.x - m.w / 2; m.y = b.y - m.h / 2; m.og = false; m.vy = 0; b.dead = true;
        if (m.t === 'f') { m.vx = (g.rng() < 0.5 ? -1 : 1) * MON.f.as; m.vy = -MON.f.as; }
        say(g, 'escape');
      }
      if (b.k !== 'n' && b.t > 900) b.dead = true;
      if (b.k === 'n' && b.mon) { b.mon.x = b.x - b.mon.w / 2; b.mon.y = b.y - b.mon.h / 2; }
    });
    // 互相推開（聚成一團）
    const fl = g.bubbles.filter(b => !b.dead && b.ph === 1 && b.pop < 0);
    for (let i = 0; i < fl.length; i++) for (let j = i + 1; j < fl.length; j++) {
      const a = fl[i], b = fl[j], ra = a.r || BR, rb = b.r || BR;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, need = ra + rb - 1;
      if (d < need) { const k = (need - d) / 2 * 0.5; a.x -= dx / d * k; a.y -= dy / d * k; b.x += dx / d * k; b.y += dy / d * k; }
    }
    // 連鎖破掉
    for (let i = 0; i < g.chains.length; i++) {
      const c = g.chains[i];
      if (c.wait-- <= 0) { if (!c.b.dead) popNow(g, c.b); c.done = true; }
    }
    g.chains = g.chains.filter(c => !c.done);
    g.bubbles = g.bubbles.filter(b => !b.dead);
  }
  function spawnSpecial(g) {
    const L = g.L;
    if (!L.sp) return;
    const n = g.bubbles.filter(b => 'tfw'.indexOf(b.k) >= 0).length;
    if (n >= 4) return;
    const k = L.sp[Math.floor(g.rng() * L.sp.length)];
    const x = XL + BR + 8 + g.rng() * (XR - XL - 2 * BR - 16);
    g.bubbles.push({ x, y: H + BR, ph: 1, t: 0, k, pop: -1 });
  }
  function spawnLetter(g) {
    if (g.bubbles.some(b => b.k === 'L') || g.L.boss) return;
    const p = g.players.find(q => !q.out) || g.players[0];
    const need = [];
    p.letters.forEach((v, i) => { if (!v) need.push(i); });
    if (!need.length) return;
    const li = need[Math.floor(g.rng() * need.length)];
    const x = XL + BR + 8 + g.rng() * (XR - XL - 2 * BR - 16);
    g.bubbles.push({ x, y: H + BR, ph: 1, t: 0, k: 'L', letter: li, pop: -1 });
  }
  // ── 道具：有些要達成小秘密才出現 ──
  function pickItem(g) {
    const ps = g.players.filter(p => !p.out);
    const p = ps[Math.floor(g.rng() * ps.length)] || g.players[0];
    const s = p.st;
    if (s.water >= 3 && g.lv + 4 <= nextBossIdx(g.lv)) { s.water = 0; return 'umbrella'; }
    if (s.empty >= 40) { s.empty = 0; return 'potion'; }
    if (s.thunder >= 3) { s.thunder = 0; return 'clock'; }
    if (g.bigChain >= 3) { g.bigChain = 0; return 'bomb'; }
    if (s.bounce >= 10) { s.bounce = 0; return 'heart'; }
    if (!p.pw.pink && s.shot >= 30) { s.shot = 0; return 'pink'; }
    if (!p.pw.blue && s.jump >= 30) { s.jump = 0; return 'blue'; }
    if (!p.pw.yellow && s.pop >= 25) { s.pop = 0; return 'yellow'; }
    if (!p.pw.shoe && s.walk >= 60 * T) { s.walk = 0; return 'shoe'; }
    if (g.rng() < 0.08) return 'clock';
    return null;
  }
  function spawnItem(g) {
    if (!g.cells.length) return;
    const free = g.cells.filter(([c, r]) => r < ROWS - 1 || Math.abs(c - 13.5) < 9);
    const [c, r] = free[Math.floor(g.rng() * free.length)] || g.cells[0];
    const it = pickItem(g);
    const base = { x: c * T + 1, y: r * T - 14, w: 14, h: 14, t: 0, life: 600 };
    if (it) g.items.push(Object.assign(base, { k: it, e: ITEMS[it].e }));
    else { const f = SMALL_FRUIT[Math.min(SMALL_FRUIT.length - 1, Math.floor(g.rng() * (2 + g.lv / 15)))]; g.items.push(Object.assign(base, { k: 'fruit', e: f[0], v: f[1] })); }
  }
  function useItem(g, p, it) {
    const I = ITEMS[it.k];
    if (it.k === 'fruit') { addScore(g, p, it.v, it.x, it.y); say(g, 'fruit'); return; }
    say(g, 'item', it.x, it.y - 6, I.n + '：' + I.d);
    addScore(g, p, 100);
    if (it.k === 'pink' || it.k === 'blue' || it.k === 'yellow' || it.k === 'shoe') p.pw[it.k] = 1;
    else if (it.k === 'clock') g.freeze = 360;
    else if (it.k === 'heart') p.star = 480;
    else if (it.k === 'bomb' || it.k === 'potion') {
      const ch = { kills: 0, p };
      g.mons.forEach(m => { if (m.st === 'live' && m.t !== 'M' && m.t !== 'B') killMon(g, m, p, ch); });
      g.bubbles.forEach(b => { if (b.mon && !b.big) { killMon(g, b.mon, p, ch); b.dead = true; } });
      if (it.k === 'potion') for (let i = 0; i < 14; i++) g.fruits.push({ x: XL + 8 + g.rng() * (XR - XL - 24), y: -20 - g.rng() * 120, w: 14, h: 14, vy: 0, vx: 0, og: false, e: '🍫', v: 300, t: 0, life: 700, p });
    } else if (it.k === 'umbrella') {
      g.skipTo = Math.min(g.lv + 3, nextBossIdx(g.lv));
      g.banner = { t: 120, txt: '☂️ 雨傘！', sub: `飛到第 ${g.skipTo + 1} 關` };
      g.mons.forEach(m => { if (m.st !== 'dead') m.st = 'dead'; });
      g.bubbles.forEach(b => { if (b.mon) b.dead = true; });
      g.clearT = 1;
    }
  }
  // ── 怪物 ──
  function stepMon(g, m) {
    const L = g.L, info = MON[m.t];
    m.anim++;
    if (m.wait > 0) { m.wait--; return; }
    if (m.st !== 'live') return;
    if (m.flash > 0) m.flash--;
    if (g.freeze > 0) return;
    const p = nearestPlayer(g, m.x, m.y);
    const sp = m.angry ? info.as : info.sp;
    if (m.t === 'g' || m.t === 'r' || m.t === 's') {
      let jump = false;
      if (m.og) {
        if (--m.think <= 0) {
          m.think = (m.t === 'r' ? 50 : 90) + Math.floor(g.rng() * 100);
          if (p && p.y + p.h < m.y + m.h - 20 && g.rng() < (m.t === 'r' ? 0.8 : 0.55)) jump = true;
          else if (p && g.rng() < 0.6) m.face = p.x > m.x ? 1 : -1;
          else if (g.rng() < 0.3) m.face = -m.face;
        }
      }
      const x0 = m.x;
      moveBody(L, m, m.face * sp, jump);
      if (m.x === x0 && m.og) m.face = -m.face;
      if (m.t === 's' && p && --m.cool <= 0) {
        const dy = Math.abs((p.y + p.h / 2) - (m.y + m.h / 2)), dx = (p.x - m.x) * m.face;
        if (dy < 12 && dx > 0 && dx < 220) {
          g.shots.push({ k: 'seed', x: m.x + m.w / 2 - 3 + m.face * 6, y: m.y + 5, w: 6, h: 6, vx: m.face * (m.angry ? 3 : 2.2), t: 0 });
          m.cool = m.angry ? 90 : 150; say(g, 'spit');
        } else m.cool = 20;
      }
    } else if (m.t === 'h') {
      if (m.og) {
        if (--m.think <= 0) { m.think = m.angry ? 10 : 24; if (p) m.face = p.x > m.x ? 1 : -1; moveBody(L, m, 0, true, 4.4); return; }
        moveBody(L, m, 0, false);
      } else moveBody(L, m, m.face * sp, false);
    } else if (m.t === 'f') {
      const s = m.angry ? info.as : info.sp;
      m.vx = Math.sign(m.vx || 1) * s; m.vy = Math.sign(m.vy || 1) * s;
      m.x += m.vx; m.y += m.vy;
      if (m.x < XL) { m.x = XL; m.vx = s; } if (m.x > XR - m.w) { m.x = XR - m.w; m.vx = -s; }
      if (m.y < T) { m.y = T; m.vy = s; } if (m.y > H - T - m.h) { m.y = H - T - m.h; m.vy = -s; }
      m.face = m.vx > 0 ? 1 : -1;
    } else if (m.t === 'c') {
      if (p) {
        const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
        m.x += dx / d * sp; m.y += dy / d * sp + Math.sin(m.anim / 15) * 0.3;
        m.face = dx > 0 ? 1 : -1;
      }
      m.x = clamp(m.x, XL, XR - m.w); m.y = clamp(m.y, T, H - T - m.h);
    } else if (m.t === 'M') {
      if (m.og) {
        if (--m.think <= 0) { m.think = m.hp < m.hp0 / 2 ? 30 : 50; if (p) m.face = p.x > m.x ? 1 : -1; moveBody(L, m, 0, true, g.rng() < 0.5 ? 5.4 : 4.2); return; }
        moveBody(L, m, 0, false);
      } else moveBody(L, m, m.face * 1.1, false);
      if (m.hp < m.hp0 * 0.66 && m.summon < 1 || m.hp < m.hp0 * 0.33 && m.summon < 2) { m.summon++; addMon(g, 'h', 6, 3, 30); addMon(g, 'h', 21, 3, 30); }
    } else if (m.t === 'B') {
      const s = m.hp < m.hp0 / 2 ? 1.4 : 1;
      m.x += Math.sign(m.vx) * s; m.y += Math.sign(m.vy) * s * 0.7;
      if (m.x < XL) { m.x = XL; m.vx = 1; } if (m.x > XR - m.w) { m.x = XR - m.w; m.vx = -1; }
      if (m.y < T) { m.y = T; m.vy = 1; } if (m.y > H - 3 * T - m.h) { m.y = H - 3 * T - m.h; m.vy = -1; }
      m.face = m.vx > 0 ? 1 : -1;
      if (p && --m.cool <= 0) {
        m.cool = m.hp < m.hp0 / 2 ? 130 : 180;
        const cx = m.x + m.w / 2, cy = m.y + m.h / 2, a0 = Math.atan2(p.y - cy, p.x - cx);
        [-0.35, 0, 0.35].forEach(da => g.shots.push({ k: 'star', x: cx - 4, y: cy - 4, w: 8, h: 8, vx: Math.cos(a0 + da) * 1.5, vy: Math.sin(a0 + da) * 1.5, t: 0 }));
        say(g, 'spit');
      }
      if (m.hp < m.hp0 * 0.66 && m.summon < 1 || m.hp < m.hp0 * 0.33 && m.summon < 2) { m.summon++; addMon(g, 'c', 4, 6, 30); addMon(g, 'c', 23, 6, 30); }
    }
  }
  // 黑雲怪（拖太久才出現，打不倒）
  function stepChaser(g) {
    const c = g.chaser;
    if (!c) return;
    c.t++; c.sp = Math.min(1.25, c.sp + 0.0015);
    const p = nearestPlayer(g, c.x, c.y);
    if (!p) return;
    const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy) || 1;
    c.x += dx / d * c.sp; c.y += dy / d * c.sp;
    c.face = dx > 0 ? 1 : -1;
  }
  function stepShots(g) {
    const L = g.L;
    g.shots.forEach(s => {
      s.t++;
      if (s.k === 'seed' || s.k === 'star') {
        s.x += s.vx; s.y += s.vy || 0;
        if (s.x < XL - 4 || s.x > XR - s.w + 4 || s.y < 0 || s.y > H || s.t > 500) s.dead = true;
      } else if (s.k === 'bolt') {
        s.x += s.vx;
        if (s.x < XL - 16 || s.x > XR) s.dead = true;
        g.mons.forEach(m => {
          if (m.st !== 'live' || m.wait > 0 || !hitRR(s, m, 0)) return;
          if (m.t === 'M' || m.t === 'B') {
            if (!s.hitBoss) { s.hitBoss = true; m.hp -= 3; m.flash = 10; say(g, 'bossHit'); if (m.hp <= 0) { m.st = 'trap'; g.bubbles.push({ x: m.x + m.w / 2, y: m.y + m.h / 2, ph: 1, t: 0, k: 'n', mon: m, pop: -1, big: true, r: m.w / 2 + 8 }); } }
          } else killMon(g, m, s.p, s.chain);
        });
      } else if (s.k === 'fireball') {
        s.vy = Math.min(s.vy + 0.15, 3);
        const f0 = s.y + s.h, f1 = f0 + s.vy;
        const k0 = Math.ceil(f0 / T - 1e-6), k1 = Math.floor(f1 / T + 1e-6);
        let landed = -1;
        for (let k = k0; k <= k1; k++) if (groundUnder(L, s.x, s.w, k * T)) { landed = k; break; }
        if (landed >= 0) {
          s.dead = true;
          const c = Math.floor((s.x + s.w / 2) / T), r = landed;
          for (let cc = c; cc >= Math.max(2, c - 3) && isSurf(L, cc, r); cc--) g.fires.push({ x: cc * T, y: r * T - 14, w: T, h: 14, t: 0, life: 240 + Math.abs(cc - c) * 6, p: s.p, chain: s.chain });
          for (let cc = c + 1; cc <= Math.min(COLS - 3, c + 3) && isSurf(L, cc, r); cc++) g.fires.push({ x: cc * T, y: r * T - 14, w: T, h: 14, t: 0, life: 240 + Math.abs(cc - c) * 6, p: s.p, chain: s.chain });
          say(g, 'burn');
        } else s.y += s.vy;
        if (s.y > H) s.dead = true;
      }
    });
    g.shots = g.shots.filter(s => !s.dead);
    g.fires.forEach(f => {
      f.t++;
      if (f.t > f.life) f.dead = true;
      g.mons.forEach(m => { if (m.st === 'live' && m.wait <= 0 && m.t !== 'M' && m.t !== 'B' && hitRR(f, m, 2)) killMon(g, m, f.p, f.chain); });
    });
    g.fires = g.fires.filter(f => !f.dead);
    // 大水：沿著平台流、到邊緣往下掉，碰到的怪物被沖走
    g.waters.forEach(w => {
      w.t++;
      const x0 = w.x;
      moveBody(L, w, w.dir * 2.6, false);
      if (w.og && w.x === x0) w.dir = -w.dir;
      w.trail.unshift([w.x, w.y]); if (w.trail.length > 14) w.trail.pop();
      g.mons.forEach(m => {
        if (m.st !== 'live' || m.wait > 0 || m.t === 'M' || m.t === 'B') return;
        if (w.trail.some(([x, y]) => Math.abs(x - m.x) < 12 && Math.abs(y - m.y) < 12)) { m.st = 'water'; w.mons.push(m); say(g, 'catch'); }
      });
      w.mons.forEach((m, i) => { m.x = w.x - w.dir * i * 4; m.y = w.y - 2; });
      g.players.forEach(p => {
        if (p.out || p.dead || p.water) return;
        if (Math.abs(p.x - w.x) < 10 && Math.abs(p.y - w.y) < 12) { p.water = w; w.riders.push(p); }
      });
      w.riders.forEach(p => { if (p.water !== w) return; p.x = clamp(w.x, XL, XR - p.w); p.y = w.y - 2; p.vy = 0; p.og = false; });
      if (w.y < -T || (w.t > 30 && w.y < 4) || w.t > 420 || (w.prevY != null && w.prevY > w.y + 100)) w.dead = true;
      w.prevY = w.y;
      if (w.dead) {
        w.mons.forEach(m => { m.st = 'live'; killMon(g, m, w.p, w.chain); });
        w.riders.forEach(p => { if (p.water !== w) return; p.water = null; p.vy = 0; p.og = false; const r = clamp(Math.round(p.y / T), 1, ROWS - 2); if (p.y < 0 || p.y > H - PH) { p.y = (r) * T - PH; } });
      }
    });
    g.waters = g.waters.filter(w => !w.dead);
  }
  function stepPickups(g) {
    const L = g.L;
    g.fruits.forEach(f => {
      f.t++;
      if (!f.og) {
        f.x = clamp(f.x + f.vx, XL, XR - f.w); f.vx *= 0.98;
        moveBody(L, f, 0, false);
      }
      if (f.t > f.life) f.dead = true;
    });
    g.items.forEach(it => { it.t++; if (it.t > it.life) it.dead = true; });
    g.players.forEach(p => {
      if (p.out || p.dead) return;
      g.fruits.forEach(f => { if (!f.dead && f.t > 20 && hitRR(p, f, 0)) { f.dead = true; addScore(g, p, f.v, f.x, f.y); say(g, 'fruit'); if (f.e === '👑') g.winNow = true; } });
      g.items.forEach(it => { if (!it.dead && hitRR(p, it, 0)) { it.dead = true; useItem(g, p, it); } });
    });
    g.fruits = g.fruits.filter(f => !f.dead);
    g.items = g.items.filter(i => !i.dead);
  }
  function killPlayer(g, p) {
    if (g.god || p.dead || p.inv > 0 || p.out) return;
    p.dead = 90; p.water = null; p.pw = {}; p.star = 0;
    say(g, 'die');
  }
  function collide(g) {
    g.players.forEach(p => {
      if (p.out || p.dead) return;
      g.mons.forEach(m => {
        if (m.st !== 'live' || m.wait > 0 || !hitRR(p, m, 3)) return;
        if (p.star > 0 && m.t !== 'M' && m.t !== 'B') { killMon(g, m, p, { kills: 0, p }); return; }
        if (g.freeze > 0) return;
        killPlayer(g, p);
      });
      g.shots.forEach(s => { if ((s.k === 'seed' || s.k === 'star') && hitRR(p, s, 1)) { if (p.star > 0) s.dead = true; else killPlayer(g, p); } });
      if (g.chaser && p.star <= 0 && hitRR(p, g.chaser, 5)) killPlayer(g, p);
      // 碰到泡泡：按住跳落在泡泡上＝往上彈；其他＝撞破
      if (p.water) return;
      for (const b of g.bubbles) {
        if (b.dead || b.pop >= 0 || b.ph === 0) continue;
        const r = b.r || BR;
        if (!hitCR(b.x, b.y, r + 1, p)) continue;
        if (p.vy > 0 && p.inp.j && p.y + p.h < b.y + 3 && !b.big) {
          p.vy = -JUMP; p.og = false; b.y += 2; p.st.bounce++; say(g, 'bounce');
          break;
        }
        startPop(g, b, p);
      }
    });
  }
  function stepPlayers(g) {
    const L = g.L;
    g.players.forEach(p => {
      if (p.out) return;
      p.anim++;
      if (p.dead) {
        if (--p.dead === 0) {
          p.lives--;
          if (p.lives <= 0) { p.out = true; }
          else { placePlayer(g, p); p.inv = 150; g.t = Math.min(g.t, 60); g.hurry = false; g.chaser = null; }
        }
        return;
      }
      if (p.inv > 0) p.inv--;
      if (p.star > 0) p.star--;
      if (p.cool > 0) p.cool--;
      if (p.mouth > 0) p.mouth--;
      if (p.water) return;
      const i = p.inp, dir = (i.r ? 1 : 0) - (i.l ? 1 : 0);
      if (dir) p.face = dir;
      const sp = WALK * (p.pw.shoe ? 1.45 : 1);
      const x0 = p.x;
      const ev = moveBody(L, p, dir * sp, !!i.j);
      p.st.walk += Math.abs(p.x - x0);
      if (ev & 1) { p.st.jump++; say(g, 'jump'); }
      if (i.b && p.cool <= 0) shoot(g, p);
    });
  }
  // 一格（1/60 秒）
  function step(g) {
    g.ev.length = 0;
    if (g.over || g.paused) return;
    g.frames++;
    if (g.trans) { stepTrans(g); return; }
    g.t++;
    if (g.banner && g.banner.t > 0) g.banner.t--;
    stepPlayers(g);
    g.mons.forEach(m => stepMon(g, m));
    if (g.freeze > 0) g.freeze--;
    stepChaser(g);
    stepBubbles(g);
    stepShots(g);
    stepPickups(g);
    collide(g);
    g.pops.forEach(o => { o.t--; o.y -= 0.4; });
    g.pops = g.pops.filter(o => o.t > 0);
    const L = g.L;
    if (L.sp && --g.spT <= 0) { g.spT = 200 + Math.floor(g.rng() * 160); spawnSpecial(g); }
    if (--g.letT <= 0) { g.letT = 700 + Math.floor(g.rng() * 500); if (g.rng() < 0.6) spawnLetter(g); }
    if (!L.boss && (g.t === 420 || g.t === 960)) spawnItem(g);
    if (!L.boss && !g.clearT) {
      if (!g.hurry && g.t >= L.hurry * 60) { g.hurry = true; g.banner = { t: 90, txt: '快一點！', sub: '怪物生氣了！' }; g.mons.forEach(m => { if (m.st === 'live') m.angry = true; }); say(g, 'hurry'); }
      if (g.hurry && !g.chaser && g.t >= (L.hurry + 6) * 60) { g.chaser = { x: W / 2 - 10, y: -24, w: 20, h: 18, sp: 0.45, t: 0, face: 1 }; say(g, 'chaser'); }
    }
    // 全部打倒 → 過關
    if (!g.clearT && !liveMons(g).length && g.mons.length) { g.clearT = 1; g.chaser = null; }
    if (g.clearT) {
      g.clearT++;
      const wait = g.skipTo ? 60 : g.L.boss ? 400 : 200;
      if ((g.clearT > wait && (!g.fruits.length || g.clearT > wait + 160)) || g.winNow) levelDone(g);
    }
    if (g.players.every(p => p.out)) { g.over = true; say(g, 'over'); }
  }
  function levelDone(g) {
    const n = g.lv + 1;
    g.cleared.push(n);
    say(g, 'clear');
    if (n >= NLV) { g.win = true; g.over = true; g.winNow = false; return; }
    const to = g.skipTo || n;
    for (let k = n + 1; k <= to; k++) g.cleared.push(k);
    g.trans = { t: 0, from: g.L, to };
    g.clearT = 0; g.skipTo = 0; g.winNow = false;
  }
  function stepTrans(g) {
    const tr = g.trans;
    tr.t++;
    if (tr.t === 1) { g.bubbles = []; g.shots = []; g.fires = []; g.waters = []; g.fruits = []; g.items = []; g.chaser = null; }
    if (tr.t >= 100) {
      g.players.forEach(p => { if (p.dead) { p.dead = 0; p.lives--; if (p.lives <= 0) p.out = true; } });
      g.trans = null;
      loadLevel(g, tr.to);
    }
  }

  // ════════════════════════════════════════════════════════════════════
  //  畫面（canvas 2D，全部用程式畫，不用圖檔）
  // ════════════════════════════════════════════════════════════════════
  const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji","PuppyEmoji",sans-serif';
  const PAL = [
    { main: '#82C8DC', sub: '#FDF9E8', acc: '#4DA6BE', cheek: '#FF9EB5', dark: '#2C221E' },   // 小藍龍（嘟嘟）
    { main: '#F8B5C8', sub: '#FDF9E8', acc: '#E07A98', cheek: '#FF7597', dark: '#2C221E' }    // 2P：蜜桃粉龍
  ];
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function ell(c, x, y, rx, ry, col) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); c.fillStyle = col; c.fill(); }
  function bgCanvas(L, sc) {
    const cv = document.createElement('canvas');
    cv.width = Math.round(W * sc); cv.height = Math.round(H * sc);
    const c = cv.getContext('2d');
    c.scale(sc, sc);
    const wd = WORLDS[L.w];
    const gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, wd.b[0]); gr.addColorStop(1, wd.b[1]);
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    // 背景小裝飾（每關位置不同）
    const rnd = rngOf(L.n * 977);
    c.globalAlpha = wd.dark ? 0.8 : 0.35;
    for (let i = 0; i < 26; i++) {
      const x = XL + rnd() * (XR - XL), y = T + rnd() * (H - 3 * T), s = 2 + rnd() * 4;
      c.fillStyle = wd.dark ? '#fff8c0' : '#ffffff';
      if (wd.d === 'star' || wd.d === 'snow' || wd.d === 'bolt') { c.beginPath(); c.arc(x, y, s * 0.4, 0, 7); c.fill(); }
      else if (wd.d === 'cloud' || wd.d === 'wave') { ell(c, x, y, s * 3, s * 1.2, '#ffffff'); }
      else if (wd.d === 'ember') { ell(c, x, y, s * 0.5, s * 0.5, '#ffd8a8'); }
      else { ell(c, x, y, s * 0.7, s * 0.7, '#ffffff'); }
    }
    c.globalAlpha = 1;
    // 平台
    for (let r = 0; r < ROWS; r++) for (let cc = 2; cc < COLS - 2; cc++) {
      if (!L.solid[r][cc]) continue;
      const x = cc * T, y = r * T;
      c.fillStyle = wd.e; c.fillRect(x, y, T, T);
      rr(c, x + 1, y + 1, T - 2, T - 2, 3); c.fillStyle = wd.t; c.fill();
      if (!L.solid[r - 1] || !L.solid[r - 1][cc]) { c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(x + 2, y + 2, T - 4, 2); }
      c.fillStyle = 'rgba(0,0,0,0.12)';
      if (wd.d === 'dot' || wd.d === 'flower') { c.beginPath(); c.arc(x + 8, y + 9, 2, 0, 7); c.fill(); }
      else if (wd.d === 'leaf' || wd.d === 'sun') { c.fillRect(x + 4, y + 8, 8, 2); }
      else if (wd.d === 'wave' || wd.d === 'snow') { c.fillRect(x + 3, y + 10, 3, 2); c.fillRect(x + 10, y + 7, 3, 2); }
      else { c.fillRect(x + 6, y + 6, 4, 4); }
    }
    // 左右牆壁
    [0, COLS - 2].forEach(c0 => {
      for (let r = 0; r < ROWS; r++) {
        const x = c0 * T, y = r * T;
        c.fillStyle = wd.e; c.fillRect(x, y, 2 * T, T);
        rr(c, x + 1, y + 1, 2 * T - 2, T - 2, 4); c.fillStyle = wd.t; c.fill();
        c.fillStyle = 'rgba(0,0,0,0.13)'; c.fillRect(x + (r % 2 ? 6 : 18), y + 3, 2, T - 6);
      }
    });
    // 關卡號碼寫在左邊牆上
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.font = 'bold 10px sans-serif'; c.textAlign = 'center';
    c.fillText(String(L.n), T, H - 4 * T);
    return cv;
  }
  function drawDragon(c, p, pal, t) {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2 - 1;
    c.save();
    c.translate(cx, cy);
    if (p.dead) { c.rotate((90 - p.dead) * 0.25); c.globalAlpha = Math.min(1, p.dead / 40); }
    c.scale(p.face, 1);
    const walk = p.og && (p.inp.l || p.inp.r) ? Math.sin(p.anim / 3) : 0;
    const bob = Math.abs(walk) * -0.8;
    c.translate(0, bob);
    // 尾巴
    c.beginPath(); c.moveTo(-6, 3); c.quadraticCurveTo(-13, 4, -12, -1); c.quadraticCurveTo(-10, 5, -4, 6); c.fillStyle = pal.main; c.fill();
    // 背上的刺
    [[-7, -5], [-8.5, -0.5], [-8, 4]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x + 2, y - 2); c.lineTo(x - 2.5, y); c.lineTo(x + 2, y + 2.5); c.fillStyle = pal.acc; c.fill(); });
    // 腳
    ell(c, -3 + walk * 1.5, 7.5, 3, 2.2, pal.main);
    ell(c, 3.5 - walk * 1.5, 7.5, 3, 2.2, pal.main);
    // 身體、肚子
    ell(c, 0, 2, 8, 6.8, pal.main);
    ell(c, 2.2, 3.6, 4.6, 4, pal.sub);
    // 頭
    ell(c, 2, -4, 7.2, 6.2, pal.main);
    ell(c, 0, -10, 1.6, 2.2, pal.acc); ell(c, 4.6, -10, 1.6, 2.2, pal.acc);
    // 眼睛、臉頰、嘴巴
    const blink = (t + p.id * 37) % 180 < 6;
    if (blink) { c.fillStyle = pal.dark; c.fillRect(4, -4.5, 3.2, 1); }
    else { ell(c, 5.4, -4.2, 1.6, 2.2, pal.dark); ell(c, 5.9, -5.1, 0.6, 0.7, '#ffffff'); }
    ell(c, 7, -0.8, 1.6, 1, pal.cheek);
    if (p.mouth > 0) { ell(c, 8.6, -1.2, 2, 2.2, '#ff758f'); }
    else { c.strokeStyle = pal.dark; c.lineWidth = 0.7; c.beginPath(); c.arc(8, -2.2, 1.2, 0.2, 1.8); c.stroke(); }
    // 手
    ell(c, 5, 2, 1.8, 1.5, pal.main);
    c.restore();
  }
  function monColor(m, base, angry) { return m.angry ? angry : base; }
  function drawMon(c, m, t, frozen) {
    const cx = m.x + m.w / 2, cy = m.y + m.h / 2;
    c.save();
    c.translate(cx, cy);
    if (m.st === 'bub') c.scale(0.8, 0.8);
    c.scale(m.face || 1, 1);
    const a = m.anim || 0;
    const eye = (x, y, s) => { ell(c, x, y, 1.6 * (s || 1), 2 * (s || 1), '#ffffff'); ell(c, x + 0.5, y + 0.3, 0.9 * (s || 1), 1.2 * (s || 1), '#222'); };
    const brow = (x, y) => { if (!m.angry) return; c.strokeStyle = '#222'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x - 2, y - 1.6); c.lineTo(x + 2, y); c.stroke(); };
    if (m.t === 'g') {
      const sq = Math.sin(a / 6) * 0.6;
      ell(c, 0, 1 - sq * 0.5, 7 + sq, 6 - sq, monColor(m, '#7ad151', '#ff5b5b'));
      ell(c, -1.5, -1.5, 3, 2, 'rgba(255,255,255,0.35)');
      ell(c, -3, 6.5, 2.2, 1.3, '#3d7a25'); ell(c, 3, 6.5, 2.2, 1.3, '#3d7a25');
      eye(2.5, -0.5); brow(2.5, -3);
    } else if (m.t === 'h') {
      ell(c, 0, 3, 4, 4, '#fff3dc');
      c.beginPath(); c.ellipse(0, -1, 7.5, 5.5, 0, Math.PI, 0); c.fillStyle = monColor(m, '#ff6b6b', '#c92a2a'); c.fill();
      c.fillRect(-7.5, -1.2, 15, 1.4);
      ell(c, -3, -3, 1.4, 1.2, '#fff'); ell(c, 3, -4, 1.2, 1, '#fff');
      eye(1.6, 3, 0.8); brow(1.6, 1);
    } else if (m.t === 'f') {
      const fl = Math.sin(a / 2) * 2;
      ell(c, -2, -5 - fl * 0.5, 3.2, 2 + fl * 0.4, 'rgba(255,255,255,0.8)'); ell(c, 2, -5 + fl * 0.5, 3.2, 2 - fl * 0.4, 'rgba(255,255,255,0.8)');
      ell(c, 0, 1, 7, 5.5, monColor(m, '#ffd43b', '#ff8787'));
      c.fillStyle = '#333'; c.fillRect(-3.5, -3, 1.6, 8); c.fillRect(-0.5, -4, 1.6, 9.5);
      c.beginPath(); c.moveTo(-7, 1); c.lineTo(-10, 2); c.lineTo(-7, 3); c.fill();
      eye(3.6, 0); brow(3.6, -2.4);
    } else if (m.t === 's') {
      const col = monColor(m, '#40c057', '#e03131');
      rr(c, -4, -6, 8, 13, 4); c.fillStyle = col; c.fill();
      rr(c, -8, -2, 4, 6, 2); c.fill(); rr(c, 4, -4, 4, 5, 2); c.fill();
      c.fillStyle = '#d3f9d8'; [[-2, -3], [1, 1], [-2, 4]].forEach(([x, y]) => c.fillRect(x, y, 1, 1));
      ell(c, 0, -7, 2, 1.4, '#ff8fab');
      eye(1.6, -2, 0.8); brow(1.6, -4);
      ell(c, 3.2, 1.6, 1, 0.8, '#1b4d2a');
    } else if (m.t === 'c') {
      c.globalAlpha = 0.92;
      const col = monColor(m, '#e5dbff', '#ffa8a8');
      ell(c, 0, -1, 7, 5.5, col); ell(c, -4, 2, 3.5, 3.5, col); ell(c, 4, 2, 3.5, 3.5, col);
      [-4, 0, 4].forEach((x, i) => ell(c, x, 5 + Math.sin(a / 5 + i) * 0.8, 2, 1.6, col));
      c.globalAlpha = 1;
      eye(-1.5, -1, 0.8); eye(2.5, -1, 0.8); brow(2.5, -3);
    } else if (m.t === 'r') {
      c.fillStyle = monColor(m, '#a0703f', '#d9480f');
      c.beginPath();
      for (let i = 0; i <= 8; i++) { const ang = Math.PI + i / 8 * Math.PI, rad = i % 2 ? 7.5 : 9.5; c.lineTo(Math.cos(ang) * rad - 1, Math.sin(ang) * rad + 3); }
      c.closePath(); c.fill();
      ell(c, 3, 3, 4.5, 3.6, '#f1d3b3');
      ell(c, 7.4, 3.2, 1, 1, '#333');
      eye(3.6, 1.4, 0.75); brow(3.6, -0.6);
      ell(c, -2, 6.5, 2, 1.2, '#6b4423'); ell(c, 3, 6.5, 2, 1.2, '#6b4423');
    } else if (m.t === 'M') {
      const s = m.w / 16;
      c.scale(s, s);
      ell(c, 0, 3, 4.2, 4.2, '#fff3dc');
      c.beginPath(); c.ellipse(0, -1, 8, 6, 0, Math.PI, 0); c.fillStyle = m.flash > 0 && m.flash % 2 ? '#ffffff' : '#9c36b5'; c.fill();
      c.fillRect(-8, -1.2, 16, 1.4);
      ell(c, -3, -3.5, 1.5, 1.2, '#ffd43b'); ell(c, 3.4, -4, 1.3, 1, '#ffd43b');
      c.fillStyle = '#ffd43b'; c.beginPath(); c.moveTo(-3, -6.6); c.lineTo(-2, -9); c.lineTo(0, -7.2); c.lineTo(2, -9); c.lineTo(3, -6.6); c.fill();
      eye(1.6, 3, 0.8);
      c.strokeStyle = '#222'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-0.5, 1.4); c.lineTo(3, 2.2); c.stroke();
    } else if (m.t === 'B') {
      const s = m.w / 20;
      c.scale(s, s);
      const col = m.flash > 0 && m.flash % 2 ? '#ffffff' : '#5c5f7a';
      ell(c, 0, 1, 9, 6.5, col); ell(c, -6, 3, 5, 4.5, col); ell(c, 6, 3, 5, 4.5, col); ell(c, -3, -4, 5, 4.5, col); ell(c, 4, -4, 5.5, 5, col);
      c.fillStyle = '#ffd43b'; c.beginPath(); c.moveTo(-4, -8); c.lineTo(-3, -12); c.lineTo(-1, -9.5); c.lineTo(1, -13); c.lineTo(3, -9.5); c.lineTo(5, -12); c.lineTo(5.5, -8); c.closePath(); c.fill();
      eye(-2.5, 0, 1.1); eye(3.5, 0, 1.1);
      c.strokeStyle = '#111'; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, -2.6); c.lineTo(-0.5, -1.4); c.moveTo(6, -2.6); c.lineTo(1.6, -1.4); c.stroke();
      c.fillStyle = '#ffd43b'; c.beginPath(); c.moveTo(-1, 8); c.lineTo(2, 8); c.lineTo(0, 11); c.lineTo(3, 11); c.lineTo(-1.5, 16); c.lineTo(0, 12); c.lineTo(-2.5, 12); c.closePath(); c.fill();
    }
    if (frozen) { c.fillStyle = 'rgba(120,200,255,0.45)'; c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill(); }
    c.restore();
  }
  function drawChaser(c, ch, t) {
    c.save(); c.translate(ch.x + ch.w / 2, ch.y + ch.h / 2);
    c.globalAlpha = 0.95;
    const col = '#2b2d42';
    ell(c, 0, 0, 13, 10, 'rgba(255,255,255,0.28)');
    ell(c, 0, 0, 10, 7, col); ell(c, -7, 2, 5, 4.5, col); ell(c, 7, 2, 5, 4.5, col); ell(c, -2, -5, 6, 5, col);
    ell(c, -3, -0.5, 2, 2.4, '#ff6b6b'); ell(c, 3.5, -0.5, 2, 2.4, '#ff6b6b');
    c.fillStyle = '#ffe066'; if (t % 20 < 10) { c.beginPath(); c.moveTo(-2, 7); c.lineTo(1, 7); c.lineTo(-1, 11); c.lineTo(2, 11); c.lineTo(-3, 16); c.lineTo(-1, 12); c.lineTo(-4, 12); c.fill(); }
    c.restore();
  }
  function drawBubble(c, b, t) {
    const r = b.r || BR;
    c.save();
    if (b.pop >= 0) { c.globalAlpha = 0.5; }
    if (b.mon) drawMon(c, b.mon, t, false);
    let stroke = '#4dabf7', fill = 'rgba(190,235,255,0.28)';
    if (b.k === 'n' && b.mon && !b.big) { if (b.t > 480) stroke = t % 8 < 4 ? '#ff6b6b' : '#ffffff'; else if (b.t > 300) stroke = '#fcc419'; }
    if (b.k === 'n' && !b.mon && b.t > 500 && t % 10 < 5) stroke = 'rgba(77,171,247,0.4)';
    if (b.k === 't') { stroke = '#fab005'; fill = 'rgba(255,236,153,0.45)'; }
    if (b.k === 'f') { stroke = '#ff6b2c'; fill = 'rgba(255,190,150,0.45)'; }
    if (b.k === 'w') { stroke = '#1c7ed6'; fill = 'rgba(150,200,255,0.5)'; }
    if (b.k === 'L') { stroke = '#e64980'; fill = 'rgba(255,214,232,0.75)'; }
    c.beginPath(); c.arc(b.x, b.y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
    c.lineWidth = 1.4; c.strokeStyle = stroke; c.stroke();
    c.beginPath(); c.arc(b.x - r * 0.35, b.y - r * 0.35, r * 0.28, 0, 7); c.fillStyle = 'rgba(255,255,255,0.8)'; c.fill();
    if (b.k === 'L') { c.fillStyle = '#c2255c'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(LETTERS[b.letter], b.x, b.y + 1); }
    else if (b.k !== 'n') { c.font = '10px ' + EMOJI_FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.k === 't' ? '⚡' : b.k === 'f' ? '🔥' : '💧', b.x, b.y + 1); }
    c.restore();
  }
  function drawEmoji(c, e, x, y, size) {
    c.font = size + 'px ' + EMOJI_FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, x, y);
  }
  function drawWorld(c, g, cache, t) {
    const L = g.L;
    c.drawImage(cache(L), 0, 0, W, H);
    g.fires.forEach(f => {
      const h = 10 + Math.sin((t + f.x) / 3) * 3;
      c.fillStyle = '#ff922b'; c.beginPath(); c.moveTo(f.x + 1, f.y + f.h); c.quadraticCurveTo(f.x + 3, f.y + f.h - h, f.x + 8, f.y + f.h - h - 3); c.quadraticCurveTo(f.x + 13, f.y + f.h - h, f.x + 15, f.y + f.h); c.fill();
      c.fillStyle = '#ffe066'; c.beginPath(); c.moveTo(f.x + 5, f.y + f.h); c.quadraticCurveTo(f.x + 8, f.y + f.h - h * 0.7, f.x + 11, f.y + f.h); c.fill();
    });
    g.items.forEach(it => { if (it.life - it.t > 120 || t % 10 < 6) drawEmoji(c, it.e, it.x + 7, it.y + 8, 13); });
    g.fruits.forEach(f => { if (f.life - f.t > 120 || t % 10 < 6) drawEmoji(c, f.e, f.x + 7, f.y + 8, f.e === '👑' || f.e === '🏆' ? 20 : 13); });
    g.mons.forEach(m => { if (m.st === 'live' || m.st === 'water') { if (m.wait > 0 && m.wait % 6 < 3) return; drawMon(c, m, t, g.freeze > 0); } });
    g.waters.forEach(w => {
      w.trail.forEach(([x, y], i) => { c.fillStyle = `rgba(51,154,240,${0.85 - i * 0.05})`; c.beginPath(); c.arc(x + 6, y + 7, 7 - i * 0.25, 0, 7); c.fill(); });
      c.fillStyle = '#d0ebff'; c.beginPath(); c.arc(w.x + 4, w.y + 4, 2, 0, 7); c.fill();
    });
    g.players.forEach(p => {
      if (p.out) return;
      if (!p.dead && p.inv > 0 && t % 8 < 3) return;
      drawDragon(c, p, PAL[p.id], t);
      if (p.star > 0) { c.strokeStyle = `hsl(${t * 12 % 360},90%,60%)`; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x + p.w / 2, p.y + p.h / 2, 11, 0, 7); c.stroke(); }
    });
    g.bubbles.forEach(b => drawBubble(c, b, t));
    g.shots.forEach(s => {
      if (s.k === 'seed') { ell(c, s.x + 3, s.y + 3, 3, 2.4, '#5c940d'); }
      else if (s.k === 'star') { c.fillStyle = '#ffd43b'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + t / 6, rad = i % 2 ? 2 : 5; c.lineTo(s.x + 4 + Math.cos(a) * rad, s.y + 4 + Math.sin(a) * rad); } c.fill(); }
      else if (s.k === 'bolt') { c.strokeStyle = '#ffe066'; c.lineWidth = 3; c.beginPath(); c.moveTo(s.x, s.y + 2); c.lineTo(s.x + 6, s.y + 8); c.lineTo(s.x + 9, s.y + 4); c.lineTo(s.x + 16, s.y + 12); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke(); }
      else if (s.k === 'fireball') { ell(c, s.x + 5, s.y + 5, 5, 5, '#ff6b2c'); ell(c, s.x + 5, s.y + 4, 2.6, 2.6, '#ffe066'); }
    });
    if (g.chaser) drawChaser(c, g.chaser, t);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    g.pops.forEach(o => {
      c.font = (o.txt.length > 6 ? 'bold 9px' : 'bold 10px') + ' sans-serif';
      c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.strokeText(o.txt, clamp(o.x, 60, W - 60), o.y);
      c.fillStyle = '#fff'; c.fillText(o.txt, clamp(o.x, 60, W - 60), o.y);
    });
  }
  function drawHud(c, g, t) {
    c.fillStyle = '#1f2140'; c.fillRect(0, 0, W, HUD);
    c.textBaseline = 'middle';
    g.players.forEach(p => {
      const left = p.id === 0, x = left ? 8 : W - 8;
      c.textAlign = left ? 'left' : 'right';
      c.font = 'bold 11px sans-serif'; c.fillStyle = PAL[p.id].main;
      c.fillText(`${p.id + 1}P ${p.score}`, x, 9);
      c.font = '10px sans-serif'; c.fillStyle = '#fff';
      const lv = p.out ? '休息中' : '❤'.repeat(Math.min(p.lives, 6)) + (p.lives > 6 ? '+' : '');
      c.fillStyle = '#ff8fab'; c.fillText(lv, x, 22);
      // LUCKY 字母
      LETTERS.forEach((ch, i) => {
        const lx = left ? 88 + i * 12 : W - 88 - (4 - i) * 12;
        c.textAlign = 'center';
        c.fillStyle = p.letters[i] ? '#ff6fae' : 'rgba(255,255,255,0.18)';
        c.beginPath(); c.arc(lx, 15, 5.5, 0, 7); c.fill();
        c.fillStyle = p.letters[i] ? '#fff' : 'rgba(255,255,255,0.5)'; c.font = 'bold 8px sans-serif'; c.fillText(ch, lx, 15.5);
      });
    });
    c.textAlign = 'center'; c.fillStyle = '#ffe066'; c.font = 'bold 12px sans-serif';
    c.fillText(`第 ${g.lv + 1} 關`, W / 2, 9);
    c.fillStyle = '#fff'; c.font = '9px sans-serif'; c.fillText(`最高 ${g.hi}`, W / 2, 22);
    if (g.np === 1) {
      const p = g.players[0], icons = [];
      ['pink', 'blue', 'yellow', 'shoe'].forEach(k => { if (p.pw[k]) icons.push(ITEMS[k].e); });
      if (icons.length) { c.textAlign = 'right'; c.font = '11px ' + EMOJI_FONT; c.fillText(icons.join(''), W - 8, 15); }
    }
  }
  function drawBanner(c, g) {
    const b = g.banner;
    if (!b || b.t <= 0) return;
    c.save();
    c.globalAlpha = Math.min(1, b.t / 20);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 26px sans-serif'; c.lineWidth = 5; c.strokeStyle = '#1f2140';
    c.strokeText(b.txt, W / 2, H / 2 - 30); c.fillStyle = '#ffe066'; c.fillText(b.txt, W / 2, H / 2 - 30);
    if (b.sub) { c.font = 'bold 13px sans-serif'; c.lineWidth = 4; c.strokeText(b.sub, W / 2, H / 2 - 4); c.fillStyle = '#fff'; c.fillText(b.sub, W / 2, H / 2 - 4); }
    c.restore();
  }
  function drawGame(c, g, cache, t) {
    drawHud(c, g, t);
    c.save();
    c.translate(0, HUD);
    c.beginPath(); c.rect(0, 0, W, H); c.clip();
    if (g.trans) {
      const k = Math.min(1, g.trans.t / 100), off = Math.round(k * k * (3 - 2 * k) * H);
      c.drawImage(cache(g.trans.from), 0, -off, W, H);
      const nextL = g.trans.toL || (g.trans.toL = decode(g.trans.to));
      c.drawImage(cache(nextL), 0, H - off, W, H);
      g.players.forEach(p => {
        if (p.out) return;
        const sx = nodeX(START_C[p.id]), sy = H - T - PH;
        const q = Object.assign({}, p, { x: p.x + (sx - p.x) * k, y: p.y + (sy - p.y) * k, dead: 0, mouth: 0 });
        drawDragon(c, q, PAL[p.id], t);
        c.beginPath(); c.arc(q.x + q.w / 2, q.y + q.h / 2, 12, 0, 7); c.strokeStyle = '#74c0fc'; c.lineWidth = 1.4; c.stroke();
      });
    } else {
      drawWorld(c, g, cache, t);
      drawBanner(c, g);
    }
    c.restore();
  }

  // ════════════════════════════════════════════════════════════════════
  //  音效與原創配樂（WebAudio 即時合成，不用音檔）
  // ════════════════════════════════════════════════════════════════════
  let ac = null, master = null, muted = false, bgmT = 0, bgmNext = 0, bgmI = 0, bgmSong = null;
  try { muted = localStorage.getItem('puppy_bubble_mute') === '1'; } catch (e) { /* 忽略 */ }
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
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const SFX = {
    shoot: () => tone(700, 0, 0.08, 'square', 0.05, 1200),
    jump: () => tone(320, 0, 0.12, 'square', 0.04, 640),
    catch: () => { tone(500, 0, 0.06, 'triangle', 0.1); tone(900, 0.05, 0.08, 'triangle', 0.1); },
    pop: () => tone(1400, 0, 0.05, 'sine', 0.08, 300),
    kill: () => tone(880, 0, 0.1, 'triangle', 0.1, 1760),
    fruit: () => { tone(1320, 0, 0.06, 'square', 0.05); tone(1760, 0.05, 0.08, 'square', 0.05); },
    bounce: () => tone(400, 0, 0.1, 'sine', 0.1, 900),
    letter: () => [1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.06, 0.1, 'triangle', 0.1)),
    extend: () => [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.14, 'square', 0.07)),
    item: () => [660, 880, 1100].forEach((f, i) => tone(f, i * 0.05, 0.08, 'triangle', 0.1)),
    thunder: () => { tone(120, 0, 0.35, 'sawtooth', 0.12, 40); tone(1800, 0, 0.1, 'square', 0.05, 200); },
    fire: () => tone(200, 0, 0.3, 'sawtooth', 0.08, 90),
    burn: () => tone(150, 0, 0.25, 'sawtooth', 0.06, 300),
    water: () => tone(300, 0, 0.4, 'sine', 0.12, 120),
    escape: () => tone(300, 0, 0.2, 'sawtooth', 0.06, 600),
    spit: () => tone(260, 0, 0.06, 'square', 0.04, 180),
    bossHit: () => tone(180, 0, 0.1, 'square', 0.08, 120),
    die: () => [600, 500, 400, 300, 200].forEach((f, i) => tone(f, i * 0.09, 0.12, 'square', 0.07)),
    hurry: () => [988, 988, 988].forEach((f, i) => tone(f, i * 0.14, 0.1, 'square', 0.07)),
    chaser: () => tone(90, 0, 0.6, 'sawtooth', 0.1, 60),
    clear: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.12, 'triangle', 0.1)),
    boss: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.2, 'square', 0.07)),
    over: () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.2, 0.25, 'triangle', 0.1))
  };
  function sfx(evs) { if (muted) return; const done = {}; evs.forEach(k => { if (!done[k] && SFX[k]) { done[k] = 1; try { SFX[k](); } catch (e) { /* 忽略 */ } } }); }
  // 原創配樂：輕快的 C 大調（一般關卡）、A 小調（頭目）
  const SONGS = {
    main: {
      bpm: 150,
      mel: [72, 76, 79, 76, 77, 74, 71, 74, 72, 76, 79, 84, 83, 79, 76, 0, 74, 77, 81, 77, 79, 76, 72, 76, 74, 72, 71, 74, 72, 0, 72, 0,
        81, 79, 77, 76, 77, 79, 81, 0, 79, 77, 76, 74, 76, 77, 79, 0, 77, 76, 74, 72, 74, 76, 77, 79, 76, 74, 72, 71, 72, 0, 0, 0],
      bass: [48, 43, 41, 43, 48, 43, 41, 48, 41, 48, 43, 48, 41, 48, 43, 48]
    },
    boss: {
      bpm: 168,
      mel: [69, 72, 76, 72, 74, 71, 68, 71, 69, 72, 76, 81, 80, 76, 72, 0, 67, 71, 74, 71, 72, 69, 65, 69, 71, 68, 64, 68, 69, 0, 69, 0],
      bass: [45, 40, 38, 40, 45, 43, 41, 40]
    }
  };
  function bgmTick() {
    const a = ac;
    if (!a || muted || !bgmSong || !g || g.paused || g.over || !loopOn) return;
    const song = SONGS[bgmSong], spd = (g && g.hurry ? 1.3 : 1);
    const e8 = 60 / song.bpm / 2 / spd;
    if (bgmNext < a.currentTime) bgmNext = a.currentTime + 0.05;
    while (bgmNext < a.currentTime + 0.25) {
      const n = song.mel[bgmI % song.mel.length];
      if (n) tone(midi(n), bgmNext, e8 * 0.9, 'square', 0.035);
      if (bgmI % 2 === 0) { const bn = song.bass[Math.floor(bgmI / 8) % song.bass.length]; tone(midi(bn + (bgmI % 4 ? 12 : 0)), bgmNext, e8 * 1.6, 'triangle', 0.07); }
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
    let m = +s.max || 1;
    MILESTONES.forEach(lv => { if (ctx && ctx.wins(lv.id) > 0) m = Math.max(m, lv.lv + 1); });
    return clamp(m, 1, NLV);
  }

  // ════════════════════════════════════════════════════════════════════
  //  畫面、操作
  // ════════════════════════════════════════════════════════════════════
  let ctx = null, g = null, cv = null, c2 = null, scale = 1, dpr = 1, loopOn = false, raf = 0, lastT = 0, acc = 0, padOn = null;
  const keys = {}, pad = {}, tapped = {};   // tapped：很快按一下（比一格還短）也要算到
  let bgCache = {};
  const cacheOf = L => { const k = L.n + ':' + scale * dpr; if (!bgCache[k]) { if (Object.keys(bgCache).length > 6) bgCache = {}; bgCache[k] = bgCanvas(L, scale * dpr); } return bgCache[k]; };
  const isTouch = () => { try { return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window; } catch (e) { return false; } };
  const KEYMAP1 = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', KeyZ: 'j', KeyK: 'j', KeyX: 'b', Space: 'b', KeyJ: 'b', KeyS: 'b', ArrowDown: 'b' };
  const KEYMAP2 = { KeyA: '0l', KeyD: '0r', KeyW: '0j', KeyS: '0b', KeyF: '0b', ArrowLeft: '1l', ArrowRight: '1r', ArrowUp: '1j', ArrowDown: '1b', Enter: '1b', Slash: '1b', Numpad0: '1b' };
  function mapKey(code) {
    if (!g) return null;
    if (g.np === 1) { const k = KEYMAP1[code]; return k ? '0' + k : null; }
    return KEYMAP2[code] || null;
  }
  function onKey(ev, down) {
    if (!g || !cv || !cv.isConnected) return;
    if (ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    if (down && (ev.code === 'KeyP' || ev.code === 'Escape')) { togglePause(); ev.preventDefault(); return; }
    const k = mapKey(ev.code);
    if (!k) return;
    ev.preventDefault();
    keys[k] = down;
    if (down) { tapped[k] = true; audio(); }
  }
  function applyInput() {
    g.players.forEach(p => { ['l', 'r', 'j', 'b'].forEach(a => { const k = p.id + a; p.inp[a] = (keys[k] || pad[k] || tapped[k]) ? 1 : 0; tapped[k] = false; }); });
  }
  function homeHtml() {
    const un = unlocked(), s = loadStore(), cur = clamp(+s.cur || 1, 1, un), hi = +s.hi || 0;
    const card = lv => {
      const wins = ctx.wins(lv.id);
      return `<div class="pz-level bb-ms${wins ? ' done' : ''}"><span class="pz-lv-top"><span class="pz-lv-name">${ctx.esc(lv.short)}</span><span class="pz-lv-desc">${ctx.esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ ${lv.stars}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${wins ? '✅ 已達成' : '過完這一關就拿得到'}</span></div>`;
    };
    let grid = '';
    for (let w = 0; w < 10; w++) {
      let btns = '';
      for (let i = w * 10 + 1; i <= w * 10 + 10; i++) btns += i <= un ? `<button class="bb-lvbtn${i === cur ? ' on' : ''}${i % 50 === 0 ? ' boss' : ''}" data-bb-lv="${i}">${i}</button>` : `<span class="bb-lvbtn lock">🔒</span>`;
      grid += `<div class="bb-world"><b>${WORLDS[w].n}</b>${btns}</div>`;
    }
    const monList = Object.keys(MON).map(k => `<li><b>${MON[k].n}</b>：${MON[k].d}</li>`).join('');
    const itemList = Object.keys(ITEMS).map(k => `<li>${ITEMS[k].e} <b>${ITEMS[k].n}</b>：${ITEMS[k].d}</li>`).join('');
    return `
      <h3 class="pz-h3">🐲 小藍龍泡泡島</h3>
      <p class="section-sub" style="margin-top:0;">小藍龍嘟嘟要把被<b>雷雲大王</b>搶走的泡泡島救回來！<b>吐泡泡</b>把怪物包起來，再<b>撞破泡泡</b>，怪物就變成水果。
        一個畫面一關，共 <b>100 關</b>（10 個世界），一次撞破好幾個會<b>連鎖</b>，分數一路加倍！可以 1 人玩，也可以 2 人一起合作。</p>
      <div class="bb-start">
        <button class="btn btn-orange bb-go" data-bb-play="1">▶ 1 人玩（第 ${cur} 關）</button>
        <button class="btn btn-soft bb-go" data-bb-play="2">👫 2 人一起玩（第 ${cur} 關）</button>
        <span class="bb-hi">🏆 最高分 ${hi}　｜　已經到第 ${un} 關</span>
      </div>
      <details class="bb-pick"><summary>📍 選關（到過的關卡都可以直接選）</summary><div class="bb-grid">${grid}</div></details>
      <details class="bb-help" open><summary>🎮 怎麼玩</summary>
        <ul>
          <li><b>電腦</b>：← → 走路、<b>Z</b> 或 ↑ 跳、<b>X</b> 或空白鍵吐泡泡（P 暫停）。2 人玩：1P 用 <b>A D</b> 走、<b>W</b> 跳、<b>S</b> 吐泡泡；2P 用 <b>← →</b> 走、<b>↑</b> 跳、<b>↓</b> 吐泡泡。</li>
          <li><b>平板</b>：畫面下面有大按鈕：左邊 ◀ ▶ 走路，右邊「跳」和「泡泡」，按住可以一直跳、一直吐。</li>
          <li>怪物被包起來以後，碰一下泡泡就破掉、怪物變成水果。<b>包太久</b>怪物會逃出來而且<b>生氣</b>（變紅、變快）！</li>
          <li>按住<b>跳</b>落在泡泡上，可以<b>踩泡泡</b>往上彈，到更高的地方。地板中間有洞的關卡，掉下去會從天上掉回來。</li>
          <li>特殊泡泡：⚡ 雷電（閃電往你面對的方向打出去）、🔥 火焰（地上燒一排火）、💧 水流（大水沖走怪物，你也會被沖著走）。</li>
          <li>字母泡泡 <b>L U C K Y</b>：集滿 5 個，多一條命，而且直接過關！</li>
          <li>拖太久會出現「<b>快一點！</b>」，再拖下去，打不倒的<b>黑雲怪</b>就會來追你。</li>
          <li>第 50 關、第 100 關有<b>頭目</b>：用泡泡一直打，打到牠被大泡泡包住，再去撞破！</li>
        </ul>
      </details>
      <details class="bb-help"><summary>👾 怪物和道具</summary><ul>${monList}</ul><ul>${itemList}</ul>
        <p class="section-sub">🤫 小秘密：有些道具要達成特別的條件才會出現，例如吐很多泡泡、跳很多次、踩泡泡很多次、撞破很多空泡泡、用了好幾次雷電或水流……自己找找看！</p></details>
      <p class="section-sub">每過完 10 關（第 10、20…100 關）可以拿一次星星（第一次過才有星星，之後只有經驗值）。</p>
      <div class="pz-levels">${MILESTONES.map(card).join('')}</div>`;
  }
  function padHtml() {
    const grp = (pid, cls) => `<div class="bb-grp ${cls}">
      <button class="bb-btn" data-k="${pid}l" aria-label="往左">◀</button><button class="bb-btn" data-k="${pid}r" aria-label="往右">▶</button>
      <button class="bb-btn bb-jump" data-k="${pid}j">跳</button><button class="bb-btn bb-blow" data-k="${pid}b">泡泡</button></div>`;
    if (g.np === 1) return `<div class="bb-grp bb-left"><button class="bb-btn" data-k="0l" aria-label="往左">◀</button><button class="bb-btn" data-k="0r" aria-label="往右">▶</button></div>
      <div class="bb-grp bb-right"><button class="bb-btn bb-jump" data-k="0j">跳</button><button class="bb-btn bb-blow" data-k="0b">泡泡</button></div>`;
    return grp(0, 'bb-p1') + grp(1, 'bb-p2');
  }
  function playHtml() {
    const show = padOn == null ? isTouch() : padOn;
    return `
      <div class="card-box pz-play bb-play">
        <div class="pz-top">
          <b class="pz-title">🐲 小藍龍泡泡島${g.np > 1 ? '（2 人）' : ''}</b>
          <button class="btn btn-soft bb-small" id="bbPause" title="暫停（P）">⏸ 暫停</button>
          <button class="btn btn-soft bb-small" id="bbSnd" title="聲音">${muted ? '🔇' : '🔊'}</button>
          <button class="btn btn-soft bb-small" id="bbPadT" title="顯示／收起螢幕按鈕">🎮 按鈕</button>
          <button class="btn btn-soft pz-quit" id="bbQuit">🏠 回益智選單</button>
        </div>
        <div class="bb-stage" id="bbStage"><canvas id="bbCanvas" aria-label="小藍龍泡泡島遊戲畫面"></canvas><div class="bb-over" id="bbOver" hidden></div>
          <div class="bb-pad${g.np > 1 ? ' two' : ''}" id="bbPad"${show ? '' : ' hidden'}>${padHtml()}</div></div>
        <p class="section-sub pz-tip">${g.np > 1 ? '⌨️ 1P：A D 走、W 跳、S 泡泡　｜　2P：← → 走、↑ 跳、↓ 泡泡' : '⌨️ ← → 走路、Z 或 ↑ 跳、X 或空白鍵吐泡泡　｜　平板：用下面的大按鈕'}　｜　P 暫停</p>
      </div>`;
  }
  function fit() {
    if (!cv) return;
    const stage = cv.parentElement, pw = Math.max(200, stage.clientWidth - 8);
    const padEl = ctx.pane.querySelector('#bbPad'), padShown = padEl && !padEl.hidden;
    const vh = window.innerHeight || 800;
    // 可以用的高度：從遊戲畫面的上緣（不會比上面的時間條高）到下面的分頁列（v3.105.0：分頁列在最上方時，下面可以多用 80）
    let top = 160;
    try { top = clamp(stage.getBoundingClientRect().top, 100, 300); } catch (e) { /* 忽略 */ }
    const avail = vh - top - (document.body.classList.contains('nav-top') ? 20 : 100);
    // 先試「按鈕放在畫面兩旁」（平板橫放、電腦寬螢幕）：兩旁要各留 170 像素
    let s = Math.min(pw / W, Math.max(240, avail) / (H + HUD), 3), side = false;
    if (padShown && pw - W * s >= 2 * 170) side = true;
    else if (padShown) s = Math.min(pw / W, Math.max(240, avail - 110) / (H + HUD), 3);
    if (padEl) padEl.classList.toggle('side', side);
    scale = s;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = Math.round(W * scale) + 'px'; cv.style.height = Math.round((H + HUD) * scale) + 'px';
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round((H + HUD) * scale * dpr);
    bgCache = {};
  }
  function draw() {
    if (!c2 || !g) return;
    c2.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    c2.clearRect(0, 0, W, H + HUD);
    drawGame(c2, g, cacheOf, g.frames);
    if (g.paused && !g.over) {
      c2.fillStyle = 'rgba(0,0,0,0.45)'; c2.fillRect(0, HUD, W, H);
      c2.fillStyle = '#fff'; c2.font = 'bold 22px sans-serif'; c2.textAlign = 'center'; c2.fillText('暫停中', W / 2, HUD + H / 2 - 8);
      c2.font = '12px sans-serif'; c2.fillText('按「⏸ 暫停」或 P 繼續', W / 2, HUD + H / 2 + 16);
    }
  }
  function togglePause(force) {
    if (!g || g.over) return;
    g.paused = force != null ? force : !g.paused;
    const b = ctx.pane && ctx.pane.querySelector('#bbPause');
    if (b) b.textContent = g.paused ? '▶ 繼續' : '⏸ 暫停';
    if (!g.paused) { bgmNext = 0; lastT = 0; }
    draw();
  }
  function handleCleared() {
    while (g.cleared.length) {
      const n = g.cleared.shift();
      const s = loadStore();
      s.max = Math.max(+s.max || 1, Math.min(NLV, n + 1)); s.cur = Math.min(NLV, n + 1);
      saveStore(s);
      if (n % 10 === 0) {
        const lv = MILESTONES[n / 10 - 1];
        const sec = Math.max(1, Math.round((Date.now() - g.startAt) / 1000));
        const r = ctx.grant(lv, sec, n);
        if (r && (r.stars || r.xp)) g.pops.push({ x: W / 2, y: H / 2 + 30, txt: `🎉 ${lv.short} 達成！${r.stars ? ' +' + r.stars + '⭐' : ''}${r.xp ? ' +' + r.xp + ' XP' : ''}`, t: 180 });
      }
    }
  }
  function saveHi() {
    const s = loadStore(), best = Math.max(...g.players.map(p => p.score));
    if (best > (+s.hi || 0)) { s.hi = best; saveStore(s); }
  }
  function showOver() {
    const box = ctx.pane && ctx.pane.querySelector('#bbOver');
    if (!box) return;
    saveHi();
    box.hidden = false;
    const sc = g.players.map(p => `${p.id + 1}P：${p.score} 分`).join('　');
    if (g.win) {
      const both = g.np > 1 && g.players.every(p => !p.out);
      box.innerHTML = `<div class="bb-over-card"><div class="pz-win">🎉 恭喜破關！</div>
        <p>${both ? '兩隻小龍手牽手，一起打敗了雷雲大王！泡泡島的泡泡全部回來了，天空出現一道好大的彩虹 🌈（2 人一起破關的特別結局）' : '小藍龍嘟嘟打敗了雷雲大王，泡泡島恢復和平！🌈'}</p>
        <p>${sc}</p><p class="section-sub">${g.np > 1 ? '' : '小提示：2 人一起玩、兩個人都留到最後，會看到特別結局喔！'}</p>
        <div class="pz-result-btns"><button class="btn btn-soft" data-bb-o="home">🏠 回選單</button><button class="btn btn-orange" data-bb-o="again">🔁 從第 1 關再玩</button></div></div>`;
    } else {
      box.innerHTML = `<div class="bb-over-card"><div class="bb-over-t">遊戲結束</div><p>${sc}</p><p>你玩到第 ${g.lv + 1} 關，下次可以從這一關接著玩！</p>
        <div class="pz-result-btns"><button class="btn btn-soft" data-bb-o="home">🏠 回選單</button><button class="btn btn-orange" data-bb-o="again">🔁 從第 ${g.lv + 1} 關再玩</button></div></div>`;
    }
    box.querySelectorAll('[data-bb-o]').forEach(b => b.addEventListener('click', () => {
      const np = g.np, lv = g.win ? 1 : g.lv + 1;
      if (b.dataset.bbO === 'home') { stopLoop(); g = null; ctx.back(); }
      else start(np, lv);
    }));
    try { window.PuppyFx && g.win && window.PuppyFx.confetti(box); } catch (e) { /* 忽略 */ }
  }
  function frame(ts) {
    raf = 0;
    if (!loopOn || !g) return;
    if (!cv || !cv.isConnected) { stopLoop(); return; }
    if (!lastT) lastT = ts;
    acc += Math.min(100, ts - lastT); lastT = ts;
    let n = 0;
    while (acc >= 1000 / 60 && n < 5) {
      acc -= 1000 / 60; n++;
      if (!g.paused && !g.over && !PuppyAsk.open) {
        applyInput();
        const wasTrans = !!g.trans;
        step(g);
        sfx(g.ev);
        if (g.cleared.length) handleCleared();
        if (wasTrans && !g.trans) { const s = g.L.boss ? 'boss' : 'main'; if (s !== bgmSong) { bgmSong = s; bgmI = 0; } }
        if (g.over) { draw(); showOver(); break; }
      }
    }
    if (n) draw();
    bgmTick();
    raf = requestAnimationFrame(frame);
  }
  function startLoop() { if (loopOn) return; loopOn = true; lastT = 0; acc = 0; bgmNext = 0; raf = requestAnimationFrame(frame); }
  function stopLoop() { loopOn = false; if (raf) cancelAnimationFrame(raf); raf = 0; Object.keys(pad).forEach(k => { pad[k] = false; }); Object.keys(keys).forEach(k => { keys[k] = false; }); }
  function bindPad() {
    const box = ctx.pane.querySelector('#bbPad');
    if (!box) return;
    const owner = {};   // pointerId → 按鈕代號
    const set = (id, k) => {
      if (owner[id] === k) return;
      if (owner[id]) pad[owner[id]] = false;
      owner[id] = k;
      if (k) { pad[k] = true; tapped[k] = true; }
      box.querySelectorAll('.bb-btn').forEach(b => b.classList.toggle('on', !!pad[b.dataset.k]));
    };
    const keyAt = (x, y) => { const el = document.elementFromPoint(x, y); const b = el && el.closest && el.closest('.bb-btn'); return b && box.contains(b) ? b.dataset.k : null; };
    box.addEventListener('pointerdown', ev => { const k = keyAt(ev.clientX, ev.clientY); if (!k) return; ev.preventDefault(); audio(); try { box.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ } set(ev.pointerId, k); });
    box.addEventListener('pointermove', ev => { if (!(ev.pointerId in owner)) return; ev.preventDefault(); set(ev.pointerId, keyAt(ev.clientX, ev.clientY)); });
    const up = ev => { if (!(ev.pointerId in owner)) return; set(ev.pointerId, null); delete owner[ev.pointerId]; };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); box.addEventListener('lostpointercapture', up);
    box.addEventListener('contextmenu', ev => ev.preventDefault());
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    cv = pane.querySelector('#bbCanvas'); c2 = cv.getContext('2d');
    fit();
    // 把遊戲捲到上面的時間條下面，整個畫面（含按鈕）都看得到
    try { const top = pane.querySelector('.bb-play').getBoundingClientRect().top; if (Math.abs(top - 100) > 4) { window.scrollBy(0, top - 100); fit(); } } catch (e) { /* 忽略 */ }
    bindPad();
    pane.querySelector('#bbPause').addEventListener('click', () => togglePause());
    pane.querySelector('#bbSnd').addEventListener('click', ev => {
      muted = !muted; try { localStorage.setItem('puppy_bubble_mute', muted ? '1' : '0'); } catch (e) { /* 忽略 */ }
      ev.currentTarget.textContent = muted ? '🔇' : '🔊'; if (!muted) { audio(); bgmNext = 0; }
    });
    pane.querySelector('#bbPadT').addEventListener('click', () => { const p = pane.querySelector('#bbPad'); p.hidden = !p.hidden; padOn = !p.hidden; fit(); draw(); });
    pane.querySelector('#bbQuit').addEventListener('click', async () => {
      if (!g.over && g.lv > 0 && !await PuppyAsk('要離開遊戲嗎？（到過的關卡下次可以直接選）')) return;
      saveHi(); stopLoop(); g = null; ctx.back();
    });
    if (g.over) { draw(); showOver(); }
    else { draw(); startLoop(); }
    ctx.focus();
  }
  function start(np, lv) {
    lv = clamp(lv || 1, 1, unlocked());
    const s = loadStore(); s.cur = lv; saveStore(s);
    stopLoop();
    g = newGame({ np, lv, hi: +s.hi || 0 });
    g.startAt = Date.now();
    bgmSong = g.L.boss ? 'boss' : 'main'; bgmI = 0;
    ctx.enter(api, MILESTONES[Math.min(9, Math.floor((lv - 1) / 10))].id);
    audio();
    render();
  }

  // ════════════════════════════════════════════════════════════════════
  //  自動玩家（測試用：證明每一關都打得完）
  // ════════════════════════════════════════════════════════════════════
  function botNew(seed) { return { m: null, f: 0, hold: 0, dir: 0, rng: rngOf(seed || 7), idle: 0 }; }
  function bfs(R, from, goalSet) {
    if (goalSet.has(from)) return { to: from, first: null };
    const prev = new Map([[from, null]]), q = [from];
    while (q.length) {
      const k = q.shift(), n = R.nodes.get(k);
      if (!n) continue;
      for (const e of n.e) {
        if (prev.has(e.to) || !R.seen.has(e.to)) continue;
        prev.set(e.to, { k, e });
        if (goalSet.has(e.to)) {
          let cur = e.to, step = prev.get(cur);
          while (step.k !== from) { cur = step.k; step = prev.get(cur); }
          return { to: e.to, first: step.e };
        }
        q.push(e.to);
      }
    }
    return null;
  }
  function botStep(g, p, B) {
    const inp = p.inp; inp.l = inp.r = inp.j = inp.b = 0;
    if (g.trans || p.out || p.dead || p.water) { B.m = null; B.hold = 0; return; }
    if (!g.R || g.R.L !== g.L) { g.R = reach(g.L); g.R.L = g.L; }
    const R = g.R;
    if (B.hold > 0) { B.hold--; inp.b = 1; return; }
    // 有怪物剛好在正前方 → 順手吐泡泡（走路、跳躍中也可以）
    const pcx = p.x + PW / 2, pcy = p.y + PH / 2, rng0 = p.pw.pink ? 100 : 68;
    const inLine = g.mons.some(m => m.st === 'live' && m.wait <= 0 && Math.abs(m.y + m.h / 2 - pcy) < (m.h > 20 ? m.h / 2 : 10) && (m.x + m.w / 2 - pcx) * p.face > 4 && Math.abs(m.x + m.w / 2 - pcx) < rng0 + 10);
    if (B.m) {
      const mi = macroInput(B.m, B.f); B.f++;
      if (inLine) inp.b = 1;
      if (mi.d < 0) inp.l = 1; if (mi.d > 0) inp.r = 1; if (mi.j) inp.j = 1;
      if (!p.og) B.air = true;
      if ((B.m.w && B.f >= B.m.k && p.og) || (B.air && p.og) || B.f > 500) B.m = null;
      return;
    }
    if (inLine) inp.b = 1;
    if (!p.og) return;
    const ln = landNode(g.L, p);
    if (!ln) { inp.r = 1; return; }
    const curK = R.key(ln[0], ln[1]);
    if (!R.nodes.has(curK)) { R.nodes.get(curK); }
    const tx = nodeX(ln[0]);
    const tol = WALK * (p.pw.shoe ? 1.45 : 1) / 2 + 0.05;
    const center = () => { if (Math.abs(p.x - tx) > tol) { if (p.x < tx) inp.r = 1; else inp.l = 1; return true; } return false; };
    const run = e => { if (center()) return; B.m = MACROS[e.m]; B.f = 0; B.air = false; botStep(g, p, B); };
    // ① 泡泡裡有怪物（或字母、特殊泡泡）→ 跳過去撞破
    // 跳躍路線索引：每 8 像素一格，記下「從哪個格子、用哪一招跳」會經過這裡
    if (!R.idx) {
      R.idx = new Map();
      R.seen.forEach(k => {
        const n = R.nodes.get(k);
        if (!n) return;
        n.tr.forEach(([mi, tr]) => { for (let i = 0; i < tr.length; i += 2) { const bk = ((tr[i] >> 3) + 8) * 1000 + ((tr[i + 1] >> 3) + 16); let a = R.idx.get(bk); if (!a) R.idx.set(bk, a = []); if (!a.length || a[a.length - 1][0] !== k || a[a.length - 1][1] !== mi) a.push([k, mi]); } });
      });
    }
    const goals = (targets) => {
      const set = new Map();
      targets.forEach(b => {
        const r = (b.r || BR) + 5;
        for (let x = (b.x - r) >> 3; x <= (b.x + r) >> 3; x++) for (let y = (b.y - r - 2) >> 3; y <= (b.y + r + 2) >> 3; y++) {
          const a = R.idx.get((x + 8) * 1000 + (y + 16));
          if (a) a.forEach(([k, mi]) => { if (!set.has(k)) set.set(k, { m: mi }); });
        }
      });
      return set;
    };
    const tryGoal = (set, act) => {
      if (!set.size) return false;
      const res = bfs(R, curK, set);
      if (!res) return false;
      if (res.first) { run(res.first); return true; }
      if (center()) return true;
      act(set.get(curK));
      return true;
    };
    const monB = g.bubbles.filter(b => b.ph === 1 && b.pop < 0 && b.mon);
    if (monB.length && tryGoal(goals(monB), a => { B.m = MACROS[a.m]; B.f = 0; B.air = false; botStep(g, p, B); })) return;
    // ② 吐泡泡打怪物（站在同一高度、面對牠）
    const shootSet = new Map();
    const range = p.pw.pink ? 100 : 68;
    g.mons.forEach(m => {
      if (m.st !== 'live' || m.wait > 0) return;
      const big = m.t === 'M' || m.t === 'B';
      const mcx = m.x + m.w / 2, mcy = m.y + m.h / 2;
      R.seen.forEach(k => {
        const n = R.nodes.get(k);
        if (!n) return;
        const ny = n.r * T - PH / 2, nx = n.c * T + T / 2, dx = mcx - nx;
        const okY = Math.abs(ny - mcy) < (big ? m.h / 2 - 2 : 9);
        const okX = Math.abs(dx) > (big ? m.w / 2 + 6 : 14) && Math.abs(dx) < range + (big ? m.w / 2 : 8);
        if (okY && okX && !shootSet.has(k)) shootSet.set(k, { dir: dx > 0 ? 1 : -1 });
      });
    });
    if (tryGoal(shootSet, a => { if (a.dir > 0) inp.r = 1; else inp.l = 1; inp.b = 1; B.hold = 16; })) return;
    const other = g.bubbles.filter(b => b.ph === 1 && b.pop < 0 && b.k !== 'n');
    if (other.length && tryGoal(goals(other), a => { B.m = MACROS[a.m]; B.f = 0; B.air = false; botStep(g, p, B); })) return;
    // ③ 沒事做 → 隨便走走
    const n = R.nodes.get(curK);
    if (n && n.e.length) run(n.e[Math.floor(B.rng() * n.e.length)]);
    else { inp.l = B.rng() < 0.5 ? 1 : 0; inp.r = 1 - inp.l; }
  }
  // 讓電腦玩一關：god＝不會被打到（證明關卡打得完）；回傳 { ok, frames, deaths }
  function botPlay(lvNo, opt) {
    opt = opt || {};
    const gg = newGame({ np: 1, lv: lvNo, seed: opt.seed == null ? 1 : opt.seed, god: opt.god !== false });
    const B = botNew(lvNo * 31 + (opt.seed || 0));
    const max = opt.max || 6 * 60 * 60;
    let deaths = 0;
    gg.players[0].lives = 99;
    for (let f = 0; f < max; f++) {
      botStep(gg, gg.players[0], B);
      const wasDead = gg.players[0].dead;
      step(gg);
      if (!wasDead && gg.players[0].dead) deaths++;
      if (gg.trans || gg.cleared.length || gg.win) return { ok: true, frames: f, deaths };
      if (gg.over) return { ok: false, frames: f, deaths };
    }
    return { ok: false, frames: max, deaths, left: liveMons(gg).length };
  }

  // ════════════════════════════════════════════════════════════════════
  //  對外
  // ════════════════════════════════════════════════════════════════════
  let resizeT = 0;
  const api = {
    attach(c) {
      if (!ctx) {
        window.addEventListener('keydown', ev => onKey(ev, true));
        window.addEventListener('keyup', ev => onKey(ev, false));
        window.addEventListener('blur', () => { Object.keys(keys).forEach(k => { keys[k] = false; }); });
        window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (g && cv && cv.isConnected) { fit(); draw(); } }, 200); });
        document.addEventListener('visibilitychange', () => { if (document.hidden && g && !g.over && loopOn) togglePause(true); });
      }
      ctx = c;
    },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-bb-play]').forEach(b => b.addEventListener('click', () => start(+b.dataset.bbPlay, clamp(+loadStore().cur || 1, 1, unlocked()))));
      el.querySelectorAll('[data-bb-lv]').forEach(b => b.addEventListener('click', () => {
        const s = loadStore(); s.cur = +b.dataset.bbLv; saveStore(s);
        api.home(el);
        const d = el.querySelector('.bb-pick'); if (d) d.open = true;
      }));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.over; },
    hide() { if (g && !g.over) g.paused = true; stopLoop(); },
    LEVELS: MILESTONES,
    _t: {
      decode, reach, staticCheck, segments, moveBody, newGame, step, botPlay, botStep, botNew, MACROS, MON, ITEMS, WORLDS, MILESTONES, LETTERS,
      game: () => g, start, loadStore, saveStore, LS_KEY, unlocked, liveMons, popNow, startPop, shoot, addMon, consts: { T, COLS, ROWS, W, H, JUMP, G, BR, PW, PH },
      checkAll(full) {
        const msgs = [];
        const ok = (c, m) => { if (!c) msgs.push(m); };
        const src = window.PUPPY_BUBBLE_LEVELS || [];
        ok(src.length === NLV, '關卡數不是 100：' + src.length);
        ok(MILESTONES.length === 10, '里程碑不是 10 個');
        let bossOk = true;
        for (let i = 0; i < src.length; i++) {
          const L = decode(i);
          if (!L || !L.mons.length || L.solid.length !== ROWS) { msgs.push('第 ' + (i + 1) + ' 關資料壞掉'); continue; }
          if ((i === 49 || i === 99) !== L.boss) bossOk = false;
        }
        ok(bossOk, '頭目應該在第 50、100 關');
        // 物理：跳起來大約 3.7 格高；從下面可以穿過平台、落下會站住
        const L1 = decode(0);
        const b = { x: 100, y: 21 * T - PH, w: PW, h: PH, vy: 0, og: true };
        let top = b.y;
        moveBody(L1, b, 0, true);
        for (let f = 0; f < 120 && !b.og; f++) { moveBody(L1, b, 0, false); top = Math.min(top, b.y); }
        ok(b.og && Math.abs((21 * T - PH) - top - 60) < 4, '跳躍高度不對：' + ((21 * T - PH) - top));
        // 地形檢查（測試時抽幾關；完整的 100 關在 tools\check_bubble.js）
        (full ? src.map((_, i) => i) : [0, 11, 36, 49, 63, 87, 99]).forEach(i => {
          const r = staticCheck(decode(i));
          ok(r.ok, `第 ${i + 1} 關地形檢查沒過：${r.bad.join('、')}`);
        });
        // 包住、撞破、連鎖
        const gg = newGame({ np: 1, lv: 1, seed: 3, god: true });
        gg.mons.forEach(m => { m.wait = 0; });
        const p = gg.players[0], m0 = gg.mons[0], m1 = gg.mons[1];
        gg.bubbles.push({ x: m0.x + 7, y: m0.y + 7, vx: 0, ph: 0, d: 0, range: 50, t: 0, k: 'n', mon: null, pop: -1, owner: p });
        gg.bubbles.push({ x: m1.x + 7, y: m1.y + 7, vx: 0, ph: 0, d: 0, range: 50, t: 0, k: 'n', mon: null, pop: -1, owner: p });
        step(gg);
        ok(m0.st === 'bub' && m1.st === 'bub', '泡泡沒有包住怪物');
        const bs = gg.bubbles.filter(x => x.mon);
        if (bs.length === 2) {
          bs[1].x = bs[0].x + 12; bs[1].y = bs[0].y;
          startPop(gg, bs[0], p);
          for (let f = 0; f < 12; f++) step(gg);
          const vals = gg.fruits.map(f => f.v).sort((a, b2) => a - b2);
          ok(vals.length === 2 && vals[0] === 1000 && vals[1] === 2000, '連鎖撞破應該得到 1000、2000 的水果：' + vals.join(','));
        }
        // 自動玩家打第 1 關
        const bp = botPlay(1, { max: 6000 });
        ok(bp.ok, '自動玩家打不完第 1 關');
        this.msgs = msgs;
        return msgs.length === 0;
      }
    }
  };
  window.PuppyBubble = api;
})();
