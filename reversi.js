// 《汪汪小精靈 學習小伙伴》⚪ 黑白棋（v3.98.0，益智挑戰）
// 夾住對方就翻成自己的顏色，最後棋子多的贏。規則一分鐘就會，技巧（角落、少翻、讓對方沒地方下）可以練很久。
//   第 1 步 規則教室 → 第 2 步 技巧教室 → 第 3 步 練習賽（6×6 小棋盤、先送角落）→ 第 4 步 跟狗狗正式比賽；另外可以兩個人下
// 畫面和流程在 boardkit.js；這裡只有規則、教室關卡、棋盤畫法、狗狗怎麼想。
(function () {
  'use strict';
  // 棋盤：n×n 陣列，1＝黑（你，先下）、2＝白（狗狗）、0＝空的
  const DIR = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const RAYS = {};
  function rays(n) {   // 每一格往 8 個方向的格子，先算好
    if (!RAYS[n]) RAYS[n] = Array.from({ length: n * n }, (_, i) => DIR.map(([y, x]) => { const o = []; for (let r = Math.floor(i / n) + y, c = i % n + x; r >= 0 && r < n && c >= 0 && c < n; r += y, c += x) o.push(r * n + c); return o; }).filter(a => a.length > 1));
    return RAYS[n];
  }
  function flips(b, n, i, w) {   // 下在 i 會翻哪些；不能下就是空的
    if (b[i]) return [];
    const foe = 3 - w, out = [];
    for (const L of rays(n)[i]) {
      let k = 0; while (k < L.length && b[L[k]] === foe) k++;
      if (k && k < L.length && b[L[k]] === w) for (let j = 0; j < k; j++) out.push(L[j]);
    }
    return out;
  }
  function list(b, n, w) { const o = []; for (let i = 0; i < n * n; i++) { if (b[i]) continue; const f = flips(b, n, i, w); if (f.length) o.push({ t: i, fl: f }); } return o; }
  const count = (b, w) => { let k = 0; for (const x of b) if (x === w) k++; return k; };
  const moves = st => list(st.b, st.n, st.turn);
  function play(st, m) {
    const b = st.b.slice(), w = st.turn; b[m.t] = w; m.fl.forEach(i => { b[i] = w; });
    let turn = 3 - w;
    if (!list(b, st.n, turn).length && list(b, st.n, w).length) turn = w;   // 對方沒地方下 → 跳過，再換我
    return { b, n: st.n, turn };
  }
  function over(st) {
    if (moves(st).length) return null;
    if (list(st.b, st.n, 3 - st.turn).length) return null;
    const a = count(st.b, 1), c = count(st.b, 2);
    return { winner: a > c ? 1 : c > a ? 2 : 0, how: `黑 ${a}：白 ${c}` };
  }
  const key = st => st.b.join('') + st.turn;
  const corners = n => [0, n - 1, n * (n - 1), n * n - 1];
  const RC = (i, n) => [Math.floor(i / n), i % n];
  // 角落旁邊的格子（角落還空著的時候很危險）→ 回傳那個角落，不是就 -1；x：只看斜的那一格
  function nearCorner(i, n, x) {
    const [r, c] = RC(i, n);
    for (const k of corners(n)) { const [a, d] = RC(k, n), y = Math.abs(a - r), z = Math.abs(d - c); if (k !== i && (x ? y === 1 && z === 1 : y <= 1 && z <= 1)) return k; }
    return -1;
  }
  const nameSq = (i, n) => 'ABCDEFGH'[i % n] + (Math.floor(i / n) + 1);
  // 永遠翻不回來的棋子（從角落連出來的邊）
  function safeEdge(b, n, w) {
    const s = new Set();
    corners(n).forEach(k => { if (b[k] !== w) return; const [r, c] = RC(k, n), dr = r ? -1 : 1, dc = c ? -1 : 1; for (let j = 0; j < n && b[k + j * dc] === w; j++) s.add(k + j * dc); for (let j = 0; j < n && b[k + j * dr * n] === w; j++) s.add(k + j * dr * n); });
    return s.size;
  }

  // ── 狗狗怎麼想 ──
  function evalB(b, n, w) {   // 從 w 看的分數
    const foe = 3 - w; let v = 0;
    corners(n).forEach(k => {
      if (b[k] === w) v += 110; else if (b[k] === foe) v -= 110;
      else { const [r, c] = RC(k, n), dr = r ? -1 : 1, dc = c ? -1 : 1; [[dr, dc, 45], [dr, 0, 18], [0, dc, 18]].forEach(([y, x, p]) => { const q = b[(r + y) * n + c + x]; if (q === w) v -= p; else if (q === foe) v += p; }); }
    });
    v += (safeEdge(b, n, w) - safeEdge(b, n, foe)) * 14;
    const a = list(b, n, w).length, d = list(b, n, foe).length;
    v += (a - d) * 9 + (!a ? -30 : 0) + (!d ? 30 : 0);
    // 旁邊有空格的棋子越少越好
    let fw = 0, ff = 0;
    for (let i = 0; i < n * n; i++) { if (!b[i]) continue; const [r, c] = RC(i, n); for (const [y, x] of DIR) { const rr = r + y, cc = c + x; if (rr >= 0 && rr < n && cc >= 0 && cc < n && !b[rr * n + cc]) { if (b[i] === w) fw++; else ff++; break; } } }
    return v + (ff - fw) * 4;
  }
  let nodes = 0, stopAt = 0, stopped = false;
  function search(b, n, w, d, al, be, passed, exact) {
    if ((++nodes & 255) === 0 && stopAt && Date.now() > stopAt) stopped = true;
    if (stopped) return 0;
    if (d <= 0 && !exact) return evalB(b, n, w);
    const ms = list(b, n, w);
    if (!ms.length) {
      if (passed) return (count(b, w) - count(b, 3 - w)) * 1000;   // 下完了
      return -search(b, n, 3 - w, d, -be, -al, true, exact);
    }
    const cs = corners(n);
    ms.forEach(m => { m.o = cs.indexOf(m.t) >= 0 ? 100 : nearCorner(m.t, n, true) >= 0 ? -100 : -m.fl.length; });
    ms.sort((x, y) => y.o - x.o);
    for (const m of ms) {
      b[m.t] = w; for (const i of m.fl) b[i] = w;
      const v = -search(b, n, 3 - w, d - 1, -be, -al, false, exact);
      b[m.t] = 0; for (const i of m.fl) b[i] = 3 - w;
      if (stopped) return 0;
      if (v > al) al = v;
      if (al >= be) break;
    }
    return al;
  }
  const INF = 1e9;
  // k：easy 愛貪吃（翻最多的），又常常亂下｜normal 想 2 步｜hard 想很多步，最後十步全部算完｜hint 給學生的提示
  function ai(st, k) {
    const { n, turn: w } = st, ms = moves(st), b = st.b.slice();
    if (!ms.length) return null;
    if (k === 'easy') {
      if (Math.random() < 0.4) return ms[Math.floor(Math.random() * ms.length)];
      return ms.map(m => ({ m, v: m.fl.length + Math.random() * 2 })).sort((x, y) => y.v - x.v)[0].m;
    }
    const run = (d, noise, exact) => {
      const out = []; let al = -INF;
      for (const m of ms) {
        b[m.t] = w; m.fl.forEach(i => { b[i] = w; });
        const v = -search(b, n, 3 - w, d - 1, -INF, noise ? INF : -al, false, exact) + (noise ? (Math.random() - 0.5) * noise : 0);
        b[m.t] = 0; m.fl.forEach(i => { b[i] = 3 - w; });
        if (stopped) return null;
        if (v > al) al = v;
        out.push({ m, v });
      }
      return out.sort((x, y) => y.v - x.v);
    };
    nodes = 0; stopped = false; stopAt = 0;
    if (k === 'normal') return run(2, 40)[0].m;
    let r = run(2, k === 'hint' ? 0 : 6), best = r[0].m;
    const empty = count(b, 0);
    stopAt = Date.now() + (k === 'hint' ? 700 : 1200);
    if (empty <= 11) { const q = run(20, 0, true); if (q) { stopAt = 0; return q[0].m; } stopped = false; for (let i = 0; i < b.length; i++) b[i] = st.b[i]; stopAt = Date.now() + 500; }
    for (let d = 3; d <= Math.min(empty, 8); d++) {
      ms.sort((x, y) => (y === best) - (x === best));
      const q = run(d, 0); if (!q) break;
      best = q[0].m;
    }
    stopAt = 0; stopped = false;
    return best;
  }

  // ── 教室關卡 ── X＝黑（你）、O＝白（狗狗）
  const START = ['........', '........', '........', '...OX...', '...XO...', '........', '........', '........'];
  const RULES = [
    { title: '認識黑白棋', info: true, b: START,
      text: ['你是<b>黑色</b>、先下，狗狗是<b>白色</b>。棋子<b>一面黑、一面白</b>，可以翻過來。', '一開始中間就有 4 顆。輪流放一顆棋子，<b>夾住對方就能把它翻成自己的顏色</b>。', '最後棋盤上<b>誰的棋子多，誰就贏</b>！很簡單吧？'] },
    { title: '夾住就翻面', limit: 1, goal: 'flip', n: 3, b: ['........', '........', '........', '.XOOO...', '........', '........', '........', '........'],
      win: '黑、白白白、黑：中間 3 顆全部翻成黑色了！',
      text: ['用<b>兩顆黑棋把白棋夾在中間</b>，中間的白棋就全部翻成黑色。', '左邊已經有 1 顆黑棋了。<b>亮亮的點</b>就是可以下的地方，點點看！'], any: true },
    { title: '直的、斜的都可以', limit: 2, goal: 'none', b: ['........', '........', '..O..X..', '..O..O..', '..X.....', '........', '........', '........'],
      text: ['不只橫的，<b>直的、斜的</b>也可以夾。', '用 <b>2 步</b>，把白棋<b>全部</b>翻成黑色。（這次狗狗不動）'] },
    { title: '一次夾好幾排', limit: 1, goal: 'flip', n: 6, b: ['...X....', '.X.X.OO.', '.OOXXOX.', '..OOOX..', '.OOOX...', '..OXX...', '........', '........'],
      bad: (st, m) => `這裡只翻了 ${m.fl.length} 顆，有一個地方可以翻 6 顆喔！`,
      text: ['一顆棋子可以<b>同時夾好幾個方向</b>，被夾住的全部翻過來！', '找出可以<b>一次翻 6 顆</b>的地方。'] },
    { title: '沒夾到就不能下', limit: 1, goal: 'at', at: ['G2'], quiet: true, any: true, b: ['....OOO.', '....XO..', '...XX...', '...XX...', '...XX...', '....X...', '........', '........'],
      win: '對！其他地方都夾不到白棋，所以不能下。',
      text: ['重要規則：<b>每次一定要夾到至少 1 顆</b>，不然就不能下在那裡。', '這個盤面黑棋<b>只有一個地方</b>可以下（這次不給你看亮點），找找看！'] },
    { title: '沒地方下就跳過', limit: 2, goal: 'none', foe: true, b: ['XOOO.OO.', '........', '........', '........', '........', '........', '........', '........'],
      win: '狗狗沒有地方可以下，只好跳過，你就連下兩次！',
      text: ['如果一方<b>找不到地方可以下</b>，就要<b>跳過</b>，換對方再下一次。', '下 1 步看看，狗狗會不會被跳過？用 <b>2 步</b>把白棋全部翻光。'] },
    { title: '下完了來數一數', limit: 1, goal: 'win', b: ['.OOOOOOX', 'OOOXOOOX', 'OOXOOOOO', 'OXOOXXOO', 'OOXXOXOO', 'OOXXXXOO', 'OXXOOOOO', 'XXXXOOXX'],
      any: true, win: (st, m, s2) => `黑 ${count(s2.b, 1)} 顆、白 ${count(s2.b, 2)} 顆，你贏了！最後一刻也能大逆轉。`,
      text: ['兩邊都沒地方下，比賽就結束，<b>數一數誰的棋子多</b>。', '只剩最後一格了！你現在比較少，下下去看看會怎麼樣？'] }
  ];
  const SKILLS = [
    { title: '角落是寶座', limit: 1, goal: 'corner', b: ['.OX.....', '..O.....', '..XO....', '...OXO..', '...OXX..', '........', '........', '........'],
      bad: () => '可以下，但是角落空著，好可惜！',
      win: '角落的棋子沒有辦法被夾住，所以<b>永遠不會被翻走</b>！',
      text: ['棋盤<b>四個角落</b>最珍貴：角落沒有辦法從兩邊夾，所以<b>永遠不會被翻走</b>！', '有機會就一定要搶。找到角落，下下去！'] },
    { title: '不要靠近空的角落', limit: 1, goal: 'nogive', b: ['........', 'X.......', '.X...O..', '..XXO...', '..XXX...', 'OOO.XX..', '........', '........'], marks: true,
      bad: (st, m, s2) => { const c = gives(s2); return c >= 0 ? `😱 下完以後，狗狗可以搶到角落 ${nameSq(c, 8)} 了！` : '再想想看。'; },
      win: '沒有把角落送給狗狗，很好！',
      text: ['角落<b>還空著</b>的時候，它旁邊的格子（<b>紅色斜線</b>）很危險：你下在那裡，狗狗就能<b>夾住你、搶走角落</b>。', '走一步，<b>不要讓狗狗搶到角落</b>。'] },
    { title: '從角落往外蓋', limit: 2, goal: 'edge', n: 6, foe: false, b: ['XOO.OO..', 'O.......', 'O..OX...', '...XO...', '........', '........', '........', '........'],
      win: '從角落連出來的這一整排，也永遠不會被翻走了。',
      text: ['搶到角落以後，<b>緊緊靠著角落往外連</b>，連成一排的棋子也<b>不會被翻走</b>。', '用 <b>2 步</b>，讓最上面一排從角落開始連成 <b>6 顆</b>黑棋。（這次狗狗不動）'] },
    { title: '前面少翻一點', limit: 1, goal: 'few', b: ['........', '........', '..OOO..X', '..OOOOXO', '..OOOX..', '...OX...', '........', '........'],
      bad: (st, m, s2) => `這樣下完，狗狗有 ${moves(s2).length} 個地方可以下。還有更好的下法，可以讓牠更少。`,
      win: '翻得少，狗狗能下的地方也少，牠就會被逼著下到不好的地方。',
      text: ['黑白棋最奇妙的祕訣：<b>前半場不要貪心翻很多</b>！你的棋子太多，狗狗到處都能夾你。', '走一步，讓<b>狗狗可以下的地方變最少</b>。（每個點下面的小數字＝下完以後狗狗還有幾個地方可以下）'], nums: true },
    { title: '讓狗狗跳過', limit: 1, goal: 'pass', b: ['XXXXXXX.', 'XXOXO...', 'XXXOOO..', 'XXOOOOOO', 'X.OOOOO.', '.O..OO..', 'O.....O.', '........'],
      bad: (st, m, s2) => `狗狗還有 ${moves(s2).length} 個地方可以下。`,
      win: '狗狗沒地方下，你可以連下兩次！',
      text: ['最厲害的一招：下完以後讓<b>狗狗沒有地方可以下</b>，牠就要跳過，你能<b>連下兩次</b>！', '找出會讓狗狗跳過的那一步。'] },
    { title: '小撇步', info: true, b: START,
      text: ['記住 4 句口訣：', '① 👑 <b>角落最大，有就搶</b>　② ⚠️ <b>角落旁邊先別碰</b>', '③ 🌱 <b>前面少翻，後面多翻</b>　④ 🧱 <b>靠著角落往外連</b>', '前半場棋子比較少<b>不用緊張</b>，最後才算數！去練習賽試試看吧。'] }
  ];
  function parse(rows, turn) { return { b: rows.join('').split('').map(c => (c === 'X' ? 1 : c === 'O' ? 2 : 0)), n: rows.length, turn: turn || 1 }; }
  function gives(st) { const o = list(st.b, st.n, 2).find(m => corners(st.n).indexOf(m.t) >= 0); return o ? o.t : -1; }   // 狗狗下一步搶得到的角落
  const lessonInit = L => parse(L.b);
  function lessonOk(st, L, m, before) {
    switch (L.goal) {
      case 'flip': return m.fl.length >= L.n;
      case 'none': return !count(st.b, 2);
      case 'at': return L.at.indexOf(nameSq(m.t, st.n)) >= 0;
      case 'win': { const o = over(st); return !!o && o.winner === 1; }
      case 'corner': return corners(st.n).indexOf(m.t) >= 0;
      case 'nogive': return gives(st) < 0;
      case 'edge': { for (let i = 0; i < L.n; i++) if (st.b[i] !== 1) return false; return true; }
      case 'few': { const f = x => list(play(before, x).b, before.n, 2).length; return f(m) === Math.min(...moves(before).map(f)); }
      case 'pass': return st.turn === 1 && moves(st).length > 0;
    }
    return false;
  }

  // ── 畫面 ──
  function draw(st, o) {
    const n = st.n, L = o.L, out = [], z = 8 / n;   // 6×6 也放大到一樣寬
    out.push(`<rect class="rv-bg" x="-0.32" y="-0.32" width="8.64" height="8.64" rx="0.35"/><g transform="scale(${z})">`);
    const xy = i => RC(i, n);
    for (let i = 0; i < n * n; i++) { const [r, c] = xy(i); out.push(`<rect class="rv-sq${(r + c) % 2 ? ' d' : ''}" x="${c + 0.025}" y="${r + 0.025}" width=".95" height=".95" rx=".1"/>`); }
    if (L && L.marks) for (let i = 0; i < n * n; i++) if (nearCorner(i, n) >= 0 && corners(n).indexOf(i) < 0) { const [r, c] = xy(i); out.push(`<path class="rv-bad" d="M${c + 0.1} ${r + 0.5}L${c + 0.5} ${r + 0.1}M${c + 0.1} ${r + 0.9}L${c + 0.9} ${r + 0.1}M${c + 0.5} ${r + 0.9}L${c + 0.9} ${r + 0.5}"/>`); }
    if (L && (L.marks || L.goal === 'corner')) corners(n).forEach(i => { if (!st.b[i]) { const [r, c] = xy(i); out.push(`<text class="rv-crown" x="${c + 0.5}" y="${r + 0.28}">👑</text>`); } });
    const fl = o.last ? o.last.fl : [];
    st.b.forEach((p, i) => {
      if (!p) return; const [r, c] = xy(i);
      out.push(`<g transform="translate(${c + 0.5},${r + 0.5})"><circle class="rv-sh" cy=".05" r=".4"/><g class="rv-pc ${p === 1 ? 'k' : 'w'}${fl.indexOf(i) >= 0 ? ' fl' : ''}"><circle class="rv-disc" r=".4"/><circle class="rv-e" cx="-.12" cy="-.05" r=".045"/><circle class="rv-e" cx=".12" cy="-.05" r=".045"/><path class="rv-m" d="M-.07 .08Q0 .15 .07 .08"/></g>${o.last && o.last.t === i ? '<circle class="rv-last" r=".44"/>' : ''}</g>`);
    });
    if (o.mine && !(L && L.quiet)) moves(st).forEach(m => {
      const [r, c] = xy(m.t), num = L && L.nums ? list(play(st, m).b, n, 2).length : 0;
      out.push(`<circle class="xq-dot" cx="${c + 0.5}" cy="${r + 0.5}" r=".13"/>`);
      if (L && L.nums) out.push(`<text class="rv-num" x="${c + 0.5}" y="${r + 0.83}">${num}</text>`);
    });
    if (o.hint) { const [r, c] = xy(o.hint.t); out.push(`<circle class="xq-hint" cx="${c + 0.5}" cy="${r + 0.5}" r=".42"/>`); }
    return out.join('') + '</g>';
  }
  const side = w => (w === 1 ? '⚫ 黑方' : '⚪ 白方');
  const S = {
    id: 'rv', ico: '⚪', name: '黑白棋', viewBox: '-0.4 -0.4 8.8 8.8', pause: 800, lessonInfo: true,
    intro: '夾住對方，就能把它<b>翻成自己的顏色</b>！最後誰的棋子多誰就贏。規則一分鐘就會，可是要下得好，有很多祕訣喔。你是<b>黑色</b>、先下。',
    pracNote: '先用小棋盤，再讓狗狗先送你角落',
    PARTS: [
      { key: 'r', ico: '📘', name: '規則教室', sub: '怎麼夾、怎麼翻、什麼時候不能下', lessons: RULES, lv: { id: 'rvt', name: '黑白棋規則教室', stars: 2, xp: 6, per: 1 } },
      { key: 's', ico: '🎯', name: '技巧教室', sub: '角落、危險格、少翻一點、讓對方跳過', lessons: SKILLS, lv: { id: 'rvs', name: '黑白棋技巧教室', stars: 3, xp: 8, per: 1 } }
    ],
    PRACTICE: [
      { id: 'rvp1', key: 'easy', name: '黑白棋練習賽 1：6×6 小棋盤', short: '6×6 小棋盤', stars: 1, xp: 4, per: 1, desc: '格子比較少，一下子就下完', n: 6 },
      { id: 'rvp2', key: 'easy', name: '黑白棋練習賽 2：先送你 4 個角落', short: '先送你 4 個角落', stars: 1, xp: 4, per: 1, desc: '練習靠著角落往外連', cor: 4 },
      { id: 'rvp3', key: 'normal', name: '黑白棋練習賽 3：先送你 2 個角落', short: '先送你 2 個角落，但是狗狗變聰明了', stars: 2, xp: 6, per: 1, desc: '狗狗會搶角落了，要小心', cor: 2 }
    ],
    LEVELS: [
      { id: 'rv1', key: 'easy', name: '黑白棋（簡單）', short: '簡單', stars: 2, xp: 5, per: 2, desc: '狗狗很貪心，只想翻很多' },
      { id: 'rv2', key: 'normal', name: '黑白棋（普通）', short: '普通', stars: 4, xp: 11, per: 2, desc: '會搶角落、會避開危險格' },
      { id: 'rv3', key: 'hard', name: '黑白棋（困難）', short: '困難', stars: 9, xp: 20, per: 1, desc: '會想好幾步，最後幾步全部算完' }
    ],
    init(lv) {
      const n = lv && lv.n || 8, b = new Array(n * n).fill(0), h = n / 2;
      b[(h - 1) * n + h - 1] = 2; b[(h - 1) * n + h] = 1; b[h * n + h - 1] = 1; b[h * n + h] = 2;
      if (lv && lv.cor) { const c = corners(n); (lv.cor === 4 ? c : [c[0], c[3]]).forEach(i => { b[i] = 1; }); }
      return { b, n, turn: 1 };
    },
    lessonInit, lessonOk, moves, play, over, key, ai, draw, side,
    lessonWhy(before, m, st, L) { return L.goal === 'none' ? `還有 ${count(st.b, 2)} 顆白棋。` : L.goal === 'edge' ? '最上面一排還沒有連成 6 顆黑棋。' : ''; },
    skip: st => (st.turn === 2 ? { b: st.b, n: st.n, turn: 1 } : st),
    selOf: () => -1,
    hit(x, y, st) { const z = 8 / st.n, c = Math.floor(x / z), r = Math.floor(y / z); return c >= 0 && c < st.n && r >= 0 && r < st.n ? r * st.n + c : -1; },
    tap(st, sel, i) {
      const m = moves(st).find(x => x.t === i); if (m) return { move: m };
      if (st.b[i]) return { msg: '這裡已經有棋子了，要下在空格。' };
      const [r, c] = RC(i, st.n), foe = 3 - st.turn;
      const near = DIR.some(([y, x]) => { const a = r + y, d = c + x; return a >= 0 && a < st.n && d >= 0 && d < st.n && st.b[a * st.n + d] === foe; });
      return { msg: near ? '下這裡夾不到喔！對方棋子的<b>另一頭</b>要有你的棋子，才算夾住。' : '旁邊沒有對方的棋子，夾不到，不能下這裡。' };
    },
    moveText: (st, m) => `下在 <b>${nameSq(m.t, st.n)}</b>，翻了 <b>${m.fl.length}</b> 顆${corners(st.n).indexOf(m.t) >= 0 ? '，<b>搶到角落</b>！' : '。'}`,
    passText: (w, dog) => (dog ? (w === 2 ? '🙅 狗狗沒地方下，跳過！<b>再換你下。</b>' : '🙅 你沒有地方可以下，跳過，狗狗再下一次。') : `🙅 ${side(w)}沒地方下，跳過！`),
    turnText: (st, sel, mode) => (mode === 'two' ? `輪到${side(st.turn)}` : mode === 'tut' ? '👆 點一個空格，下黑棋。' : '輪到你了，點亮亮的點下黑棋。'),
    info(st, hist, lv) { const a = count(st.b, 1), c = count(st.b, 2), t = a + c; return `<span class="rv-sc k">⚫ ${lv ? '你' : '黑'} <b>${a}</b></span><span class="rv-bar"><i style="width:${Math.round(a / t * 100)}%"></i></span><span class="rv-sc w"><b>${c}</b> ${lv ? '狗狗' : '白'} ⚪</span>`; },
    // 走完馬上提醒：把角落送出去了
    coach(st, m, s2, lv) {
      if (lv.key === 'hard' || s2.turn !== 2) return null;
      const c = gives(s2); if (c < 0 || gives({ b: st.b, n: st.n }) === c) return null;
      return { slip: true, msg: `🤔 你${S.moveText(st, m)}咦？這樣狗狗可以搶到<b>角落 ${nameSq(c, st.n)}</b> 了……下次小心角落旁邊的格子。` };
    },
    review(g) {
      const my = g.hist.filter(h => h.st.turn === 1 && corners(h.st.n).indexOf(h.m.t) >= 0).length, dog = g.hist.filter(h => h.st.turn === 2 && corners(h.st.n).indexOf(h.m.t) >= 0).length;
      return `📝 狗狗的小筆記：這一盤你搶到 <b>${my}</b> 個角落，狗狗搶到 <b>${dog}</b> 個。${g.lv.key === 'hard' ? '' : g.slips ? `有 ${g.slips} 次把角落送給狗狗，下次少下角落旁邊的格子。` : '你沒有把角落送給狗狗，很棒！'}`;
    },
    hintText(st, m, L) {
      const at = nameSq(m.t, st.n); if (L) return `試試看下在有圈圈的地方（${at}）。`;
      const s2 = play(st, m), left = count(s2.b, 0), o = over(s2), opp = list(s2.b, st.n, 3 - st.turn).length;
      const why = o ? '下完就結束了。' : corners(st.n).indexOf(m.t) >= 0 ? '搶到角落，永遠不會被翻走！' : s2.turn === st.turn ? '對方會沒地方下，你可以連下兩次！' : left < 12 ? '算過了，這樣最後棋子會比較多。' : opp <= 4 ? `這樣對方只剩 ${opp} 個地方可以下。` : nearCorner(m.t, st.n) < 0 ? '這裡比較安全，不會把角落送出去。' : '其他地方更不好，這裡最划算。';
      return `試試看下在 <b>${at}</b>（翻 ${m.fl.length} 顆）：${why}`;
    }
  };
  const api = window.PuppyBoardKit.make(S);

  // ── 自我測試 ──
  function perft(st, d) { if (!d) return 1; const ms = moves(st); if (!ms.length) return 1; let n = 0; ms.forEach(m => { n += perft(play(st, m), d - 1); }); return n; }
  function checkAll() {
    const errs = api._t.checkLessons();
    [4, 12, 56, 244, 1396, 8200].forEach((w, i) => { const n = perft(S.init(), i + 1); if (n !== w) errs.push(`走法數第 ${i + 1} 層 ${n}，應該 ${w}`); });   // 國際通用的驗算數字
    const only = RULES.find(L => L.goal === 'at'); if (moves(lessonInit(only)).length !== 1) errs.push('「沒夾到就不能下」應該只有一個地方可以下');
    ['normal', 'hard', 'hint'].forEach(k => { const st = lessonInit(SKILLS[0]); if (corners(8).indexOf(ai(st, k).t) < 0) errs.push(k + ' 沒搶角落'); });
    const p = S.PRACTICE.map(l => S.init(l)); if (p[0].n !== 6 || count(p[1].b, 1) !== 6 || count(p[2].b, 1) !== 4) errs.push('練習賽開局');
    if (/filter|url\(#/.test(draw(S.init(), { sel: -1, mine: true }))) errs.push('棋子用了 iPad 畫不出來的濾鏡');
    checkAll.errs = errs;
    return !errs.length;
  }
  Object.assign(api._t, { parse, flips, list, moves, play, over, ai, perft, gives, corners, nameSq, count, checkAll });
  window.PuppyReversi = api;
})();
