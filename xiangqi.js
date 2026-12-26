// 《汪汪小精靈 學習小伙伴》🀄 象棋（v3.71.0，益智挑戰：和五子棋、跳棋放在一起）
// 標準中國象棋（9×10），棋子用標準的圓形字棋；棋盤和配色做成清新可愛風（老師 12-18：棋子還是接近標準的象棋）。
//   ・📘 象棋小教室：一個棋子一關（俥、傌、炮、兵、相、仕帥），再學「將軍」「將死」，第一次全部學完有星星
//   ・🐶 跟狗狗下：簡單／普通／困難，贏了照難度給星星（每天有次數上限）；簡單級狗狗常常犯錯
//   ・👫 兩個人下：同一台平板輪流下，沒有獎勵
//   ・點一顆棋子會出現「可以走的點」，走不了的地方會說為什麼；💡 教我一步、⚠️ 小心被吃的提醒
// 狗狗的下法：alpha-beta 搜尋（簡單 1 層＋亂走、普通 2 層、困難最多 4 層），吃子再多看幾步（避免送子）。
(function () {
  'use strict';

  const W = 9, H = 10;
  const UNDO_MAX = 3;
  const MOVE_CAP = 300;
  const LEVELS = [
    { id: 'xq1', key: 'easy', name: '象棋（簡單）', short: '簡單', stars: 2, xp: 6, per: 2, desc: '狗狗剛學會，常常送你吃' },
    { id: 'xq2', key: 'normal', name: '象棋（普通）', short: '普通', stars: 5, xp: 14, per: 2, desc: '會吃子、也會保護自己' },
    { id: 'xq3', key: 'hard', name: '象棋（困難）', short: '困難', stars: 10, xp: 24, per: 1, desc: '會想好幾步，很厲害' }
  ];
  const TUT_LV = { id: 'xqt', name: '象棋小教室', stars: 3, xp: 8, per: 1 };
  // v3.71.0（老師 12-18）：🏁 入門讓子賽：小教室和正式對戰中間的階梯，狗狗先少掉一些棋子（第一次贏才有星星）
  const PRACTICE = [
    { id: 'xqp1', key: 'easy', name: '象棋讓子賽 1：狗狗沒有車馬炮', short: '狗狗沒有車馬炮', stars: 1, xp: 4, per: 1, desc: '練習用車馬炮把將「將死」', remove: [[0, 0], [0, 8], [0, 1], [0, 7], [2, 1], [2, 7]] },
    { id: 'xqp2', key: 'easy', name: '象棋讓子賽 2：狗狗沒有車', short: '狗狗沒有兩個車', stars: 1, xp: 5, per: 1, desc: '狗狗有馬和砲了，小心被吃', remove: [[0, 0], [0, 8]] },
    { id: 'xqp3', key: 'easy', name: '象棋讓子賽 3：狗狗少一個車', short: '狗狗少一個車', stars: 2, xp: 6, per: 1, desc: '差一點點就是正式比賽了', remove: [[0, 0]] }
  ];
  PRACTICE.forEach(l => { l.prac = true; });
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  PRACTICE.forEach(l => { BY_ID[l.id] = l; });

  // 棋子：大寫＝紅（你，在下面），小寫＝黑（狗狗，在上面）
  const NAME = { K: '帥', A: '仕', B: '相', N: '傌', R: '俥', C: '炮', P: '兵', k: '將', a: '士', b: '象', n: '馬', r: '車', c: '砲', p: '卒' };
  const CALL = { K: '帥', A: '仕', B: '相', N: '馬', R: '車', C: '炮', P: '兵' };   // 說明時的叫法
  const VAL = { K: 6000, R: 900, C: 450, N: 420, B: 200, A: 200, P: 100 };
  const isRed = ch => ch >= 'A' && ch <= 'Z';
  const sideOf = ch => ch ? (isRed(ch) ? 1 : 2) : 0;   // 1 紅 2 黑
  const up = ch => ch.toUpperCase();
  const at = (r, c) => r * W + c;
  const RC = i => [Math.floor(i / W), i % W];
  const inB = (r, c) => r >= 0 && r < H && c >= 0 && c < W;
  const inPalace = (r, c, s) => c >= 3 && c <= 5 && (s === 1 ? r >= 7 : r <= 2);
  const ownHalf = (r, s) => s === 1 ? r >= 5 : r <= 4;

  const START = [
    'rnbakabnr',
    '.........',
    '.c.....c.',
    'p.p.p.p.p',
    '.........',
    '.........',
    'P.P.P.P.P',
    '.C.....C.',
    '.........',
    'RNBAKABNR'
  ];
  function parse(rows) { const b = []; rows.forEach(s => { for (const ch of s) b.push(ch === '.' ? '' : ch); }); return b; }
  function fromList(list) { const b = new Array(W * H).fill(''); list.forEach(([ch, r, c]) => { b[at(r, c)] = ch; }); return b; }

  // ── 走法 ──
  // 回傳 from 這顆棋子的「看起來可以走」的目的地（還沒檢查會不會讓自己被將軍）
  function pseudo(b, from) {
    const ch = b[from]; if (!ch) return [];
    const s = sideOf(ch), [r, c] = RC(from), out = [];
    const add = (rr, cc) => { if (!inB(rr, cc)) return; const t = b[at(rr, cc)]; if (!t || sideOf(t) !== s) out.push(at(rr, cc)); };
    switch (up(ch)) {
      case 'K': {
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => { if (inPalace(r + dr, c + dc, s)) add(r + dr, c + dc); });
        // 王不見王：同一條直線中間沒有棋子，可以直接飛過去吃
        const dr = s === 1 ? -1 : 1;
        for (let rr = r + dr; rr >= 0 && rr < H; rr += dr) { const t = b[at(rr, c)]; if (t) { if (up(t) === 'K' && sideOf(t) !== s) out.push(at(rr, c)); break; } }
        break;
      }
      case 'A': [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([dr, dc]) => { if (inPalace(r + dr, c + dc, s)) add(r + dr, c + dc); }); break;
      case 'B': [[2, 2], [2, -2], [-2, 2], [-2, -2]].forEach(([dr, dc]) => {
        const rr = r + dr, cc = c + dc;
        if (inB(rr, cc) && ownHalf(rr, s) && !b[at(r + dr / 2, c + dc / 2)]) add(rr, cc);
      }); break;
      case 'N': [[-2, -1], [-2, 1], [2, -1], [2, 1], [-1, -2], [1, -2], [-1, 2], [1, 2]].forEach(([dr, dc]) => {
        const lr = Math.abs(dr) === 2 ? r + dr / 2 : r, lc = Math.abs(dc) === 2 ? c + dc / 2 : c;
        if (inB(r + dr, c + dc) && !b[at(lr, lc)]) add(r + dr, c + dc);
      }); break;
      case 'R': [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
        for (let rr = r + dr, cc = c + dc; inB(rr, cc); rr += dr, cc += dc) { const t = b[at(rr, cc)]; if (!t) out.push(at(rr, cc)); else { if (sideOf(t) !== s) out.push(at(rr, cc)); break; } }
      }); break;
      case 'C': [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
        let jumped = false;
        for (let rr = r + dr, cc = c + dc; inB(rr, cc); rr += dr, cc += dc) {
          const t = b[at(rr, cc)];
          if (!jumped) { if (!t) out.push(at(rr, cc)); else jumped = true; }
          else if (t) { if (sideOf(t) !== s) out.push(at(rr, cc)); break; }
        }
      }); break;
      case 'P': {
        const f = s === 1 ? -1 : 1;
        add(r + f, c);
        if (!ownHalf(r, s)) { add(r, c - 1); add(r, c + 1); }
        break;
      }
    }
    return out;
  }
  function kingPos(b, s) { const K = s === 1 ? 'K' : 'k'; return b.indexOf(K); }
  function attacked(b, sq, bySide) {
    for (let i = 0; i < W * H; i++) if (b[i] && sideOf(b[i]) === bySide && pseudo(b, i).indexOf(sq) >= 0) return true;
    return false;
  }
  function inCheck(b, s) { const k = kingPos(b, s); return k >= 0 && attacked(b, k, 3 - s); }
  // 真正可以走的（不會讓自己的帥被吃）；棋盤上沒有帥（小教室）就不檢查
  function legalFrom(b, from) {
    const s = sideOf(b[from]);
    const list = pseudo(b, from);
    if (kingPos(b, s) < 0) return list;
    return list.filter(to => { const cap = b[to]; b[to] = b[from]; b[from] = ''; const bad = inCheck(b, s); b[from] = b[to]; b[to] = cap; return !bad; });
  }
  function legalAll(b, s) {
    const out = [];
    for (let i = 0; i < W * H; i++) if (b[i] && sideOf(b[i]) === s) legalFrom(b, i).forEach(to => out.push([i, to]));
    return out;
  }

  // ── 狗狗怎麼想 ──
  function pst(ch, i) {
    const [r, c] = RC(i), s = sideOf(ch), rr = s === 1 ? r : 9 - r;   // rr：從自己這邊看的列（0＝對方底線）
    const center = 4 - Math.abs(c - 4);
    switch (up(ch)) {
      case 'P': return rr <= 4 ? 90 + (4 - rr) * 12 + center * 8 - (rr === 0 ? 40 : 0) : 0;   // 過河的兵變值錢
      case 'N': return center * 6 + (rr <= 6 && rr >= 2 ? 16 : 0) - (rr === 9 ? 10 : 0);
      case 'C': return center * 3 + (rr === 7 ? 6 : 0);
      case 'R': return center * 2 + (rr <= 3 ? 10 : 0);
      default: return 0;
    }
  }
  function evalSide(b, s) {
    let v = 0;
    for (let i = 0; i < W * H; i++) { const ch = b[i]; if (!ch) continue; const x = VAL[up(ch)] + pst(ch, i); v += sideOf(ch) === s ? x : -x; }
    return v;
  }
  const MATE = 100000;
  function genAll(b, s) {
    const out = [];
    for (let i = 0; i < W * H; i++) if (b[i] && sideOf(b[i]) === s) pseudo(b, i).forEach(to => out.push([i, to, b[to] ? VAL[up(b[to])] * 10 - VAL[up(b[i])] / 10 : 0]));
    out.sort((x, y) => y[2] - x[2]);
    return out;
  }
  let nodes = 0, deadline = 0, stopped = false;
  function quiesce(b, s, alpha, beta, qd) {
    nodes++;
    const caps = genAll(b, s);
    for (const [, t] of caps) if (b[t] && up(b[t]) === 'K') return MATE;   // 可以吃到將：直接贏
    const stand = evalSide(b, s);
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    if (qd <= 0) return stand;
    for (const [f, t, sc] of caps) {
      if (!sc) break;   // 只看吃子（已經排在前面）
      const cap = b[t];
      b[t] = b[f]; b[f] = '';
      const v = -quiesce(b, 3 - s, -beta, -alpha, qd - 1);
      b[f] = b[t]; b[t] = cap;
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }
  function search(b, s, depth, alpha, beta, ply) {
    nodes++;
    if ((nodes & 1023) === 0 && deadline && Date.now() > deadline) stopped = true;
    if (stopped) return 0;
    if (depth <= 0) return quiesce(b, s, alpha, beta, 4);
    const list = genAll(b, s);
    let best = -MATE + ply, any = false;
    for (const [f, t] of list) {
      const cap = b[t];
      if (cap && up(cap) === 'K') return MATE - ply;
      b[t] = b[f]; b[f] = '';
      const v = -search(b, 3 - s, depth - 1, -beta, -alpha, ply + 1);
      b[f] = b[t]; b[t] = cap;
      if (stopped) return 0;
      any = true;
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return any ? best : -MATE + ply;
  }
  // 回傳 [from, to]；seen：之前出現過的局面（避免一直重複）
  function aiMove(b, s, key, seen) {
    const legal = legalAll(b, s);
    if (!legal.length) return null;
    b = b.slice();
    const rep = m => { if (!seen) return 0; const cap = b[m[1]]; b[m[1]] = b[m[0]]; b[m[0]] = ''; const k = b.join(',') + s; b[m[0]] = b[m[1]]; b[m[1]] = cap; return (seen[k] || 0) >= 1 ? 60 : 0; };
    const score = (depth, noise) => {
      const out = [];
      for (const m of legal) {
        const [f, t] = m, cap = b[t];
        b[t] = b[f]; b[f] = '';
        const v = -search(b, 3 - s, depth - 1, -MATE - 1, MATE + 1, 1);
        b[f] = b[t]; b[t] = cap;
        if (stopped) return null;
        out.push({ m, v: v - rep(m) + (Math.random() - 0.5) * noise });
      }
      out.sort((x, y) => y.v - x.v);
      return out;
    };
    nodes = 0; stopped = false; deadline = 0;
    if (key === 'easy') {
      // 三成亂走；其他時候只看一步，而且很粗心（常常沒看到會被吃）
      if (Math.random() < 0.3) return legal[Math.floor(Math.random() * legal.length)];
      const out = [];
      for (const m of legal) { const [f, t] = m, cap = b[t]; const v = (cap ? VAL[up(cap)] * (Math.random() < 0.6 ? 1 : 0.2) : 0) + pst(b[f], t) - pst(b[f], f) + Math.random() * 120; out.push({ m, v }); }
      out.sort((x, y) => y.v - x.v);
      return out[0].m;
    }
    if (key === 'normal') return score(2, 30)[0].m;
    // 困難：一層一層加深，時間到就用上一層的答案
    let best = score(2, 6)[0].m;
    deadline = Date.now() + 1200;
    for (let d = 3; d <= 4; d++) {
      const r = score(d, 4);
      if (!r) break;
      best = r[0].m;
      if (r[0].v > MATE / 2) break;
    }
    deadline = 0; stopped = false;
    return best;
  }

  // ── 📘 象棋小教室 ──
  // pieces: [棋子, 列, 行]；goal: eat（把這些格子上的黑棋吃掉）｜reach（紅棋走到星星）｜mate（將死）｜info
  const LESSONS = [
    { title: '認識棋盤', info: true, board: START,
      text: ['象棋有<b>紅、黑</b>兩邊，你是<b class="xq-red">紅色</b>（下面），狗狗是<b>黑色</b>（上面）。紅色先走。', '中間的河叫<b>楚河漢界</b>；畫了 ✕ 的格子叫<b>九宮</b>，是帥（將）的家。', '每一邊都有：<b>帥、仕、相、傌、俥、炮、兵</b>。把對方的<b>將「將死」</b>（逃不掉）就贏了！'] },
    { title: '俥（車）：走直線', goal: 'eat', limit: 3,
      pieces: [['R', 8, 1], ['p', 2, 1], ['p', 2, 6], ['p', 6, 6]], eat: [[2, 1], [2, 6], [6, 6]],
      text: ['<b>俥</b>走<b>直線</b>，前後左右都可以，要走幾格都行，但<b>不能跳過棋子</b>。', '俥是最厲害的棋子！用 <b>3 步</b>吃掉 3 個黑卒。'] },
    { title: '傌（馬）：走日字', goal: 'eat', limit: 2,
      pieces: [['N', 9, 1], ['P', 8, 1], ['p', 6, 4]], eat: [[6, 4]],
      text: ['<b>馬走「日」字</b>：先直走一格，再斜走一格。', '直走的那一格叫<b>馬腳</b>，<b>馬腳被擋住就不能往那邊走</b>（蹩馬腿）。這匹馬上面被兵擋住了！用 <b>2 步</b>吃掉黑卒。'] },
    { title: '炮：隔一個吃', goal: 'eat', limit: 2,
      pieces: [['C', 7, 4], ['p', 3, 1], ['r', 0, 1]], eat: [[0, 1]],
      text: ['<b>炮</b>平常走路和俥一樣走直線。', '但是<b>炮要吃子，中間一定要剛好隔一顆棋子</b>（叫「炮架」）。用 <b>2 步</b>吃掉黑車！'] },
    { title: '兵：過河才能橫走', goal: 'reach', limit: 5,
      pieces: [['P', 6, 2]], target: [[3, 4]],
      text: ['<b>兵</b>一次走一格，<b>只能往前</b>，永遠不能後退。', '<b>過了河</b>以後，兵就可以<b>往左、往右</b>走了。用 <b>5 步</b>走到 ⭐。'] },
    { title: '相：走田字', goal: 'reach', limit: 2,
      pieces: [['B', 9, 2], ['P', 8, 1]], target: [[5, 6]],
      text: ['<b>相</b>走<b>「田」字的對角</b>，一次斜走兩格。', '田字中間被擋住就不能走（<b>塞象眼</b>），而且<b>相不能過河</b>，是守家的。用 <b>2 步</b>走到 ⭐。'] },
    { title: '仕和帥：守在九宮', goal: 'reach', limit: 2,
      pieces: [['K', 9, 4], ['A', 9, 3]], target: [[7, 5]],
      text: ['<b>帥</b>一次直走一格，<b>仕</b>一次斜走一格，兩個都<b>不能走出九宮</b>（畫 ✕ 的地方）。', '還有：<b>帥和將不能在同一條直線上面對面</b>（中間沒有棋子）。用 <b>2 步</b>讓一顆紅棋走到 ⭐。'] },
    { title: '將軍！將死！', goal: 'mate', limit: 1,
      pieces: [['K', 9, 3], ['R', 1, 0], ['R', 9, 8], ['k', 0, 4], ['p', 3, 2]],
      text: ['下一步可以吃掉對方的將，叫<b>「將軍」</b>。被將軍的一方一定要想辦法逃。', '如果將<b>怎麼逃都逃不掉</b>，就是<b>「將死」</b>，你就贏了！試試看：走<b>一步</b>把黑將將死。（提示：上面的俥已經擋住一條路了）'] },
    { title: '馬後炮', goal: 'mate', limit: 1,
      pieces: [['K', 9, 3], ['N', 2, 4], ['C', 5, 0], ['k', 0, 4], ['p', 3, 2]],
      text: ['有名的殺法<b>「馬後炮」</b>：馬站在將的前面當炮架，也把將旁邊的路擋住。', '走<b>一步</b>把黑將將死！（提示：讓炮和馬、將排成一直線）'] },
    { title: '小撇步', info: true, board: START,
      text: ['🚀 <b>先出大子</b>：開始時先把<b>俥、傌、炮</b>走出來，不要一直走兵。', '👀 <b>走之前先看</b>：這一步走完，我的棋子會不會被吃？有沒有棋子保護它？', '🛡️ <b>保護帥</b>：仕、相留在家附近守著帥。', '💡 卡住的時候按「<b>教我一步</b>」，狗狗會教你。'] }
  ];
  const TUT_KEY = 'puppy_xq_tut';
  function tutDone() { try { return Math.max(0, parseInt(localStorage.getItem(TUT_KEY) || '0', 10) || 0); } catch (e) { return 0; } }
  function setTutDone(n) { try { if (n > tutDone()) localStorage.setItem(TUT_KEY, String(n)); } catch (e) { /* 忽略 */ } }
  function lessonBoard(L) { return L.board ? parse(L.board) : fromList(L.pieces); }
  function isMate(b, s) { return !legalAll(b, s).length && inCheck(b, s); }
  function lessonOk(b, L) {
    if (L.goal === 'eat') return L.eat.every(([r, c]) => !b[at(r, c)] || isRed(b[at(r, c)]));
    if (L.goal === 'reach') return L.target.every(([r, c]) => b[at(r, c)] && isRed(b[at(r, c)]));
    if (L.goal === 'mate') return isMate(b, 2);
    return false;
  }

  let ctx = null;
  let g = null;   // { mode, lv, b[], turn 1|2, sel, hist[{f,t,cap,ch}], undo, over, started, result, thinking, ln, used, seen{}, hintMove }

  function start(mode, id, ln) {
    const lv = id ? BY_ID[id] : null;
    const b = mode === 'tut' ? lessonBoard(LESSONS[ln]) : parse(START);
    if (lv && lv.remove) lv.remove.forEach(([r, c]) => { b[at(r, c)] = ''; });
    g = { mode, lv, b, turn: 1, sel: -1, hist: [], undo: 0, over: false, started: 0, result: null, thinking: false, ln: ln || 0, used: 0, seen: {}, hintMove: null };
    ctx.enter(api, lv && lv.id, mode === 'tut');   // v3.78.0：記這一關開始幾次（算卡關）
    render();
  }

  // ── 畫面 ──
  function homeHtml() {
    const done = tutDone();
    const card = lv => {
      const wins = ctx.wins(lv.id), left = ctx.dayLeft(lv);
      return `<button class="pz-level${wins ? ' done' : ''}" data-xq="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">🐶 跟狗狗下：${lv.short}</span></span>
        <span class="pz-lv-sub">${ctx.esc(lv.desc)}</span>
        <span class="pz-lv-prize">贏了 ⭐ ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${wins ? `｜贏過 ${wins} 次` : ''}</span>
      </button>`;
    };
    return `
      <h3 class="pz-h3">🀄 象棋</h3>
      <p class="section-sub" style="margin-top:0;">你是<b class="xq-red">紅色</b>、先走。把狗狗的<b>將「將死」</b>（逃不掉）就贏了！點一顆棋子，會出現可以走的地方。完全不會也沒關係，先上「象棋小教室」。</p>
      <h4 class="ck-step">📘 第 1 步：從零開始學${ctx.freeTag}</h4>
      ${ctx.freeNote}
      <div class="pz-levels">
        <button class="pz-level xq-tut-card${done >= LESSONS.length ? ' done' : ''}" data-xqt="1">
          <span class="pz-lv-top"><span class="pz-lv-name">📘 象棋小教室</span></span>
          <span class="pz-lv-sub">從零開始，${LESSONS.length} 小關：每種棋子怎麼走、怎麼贏</span>
          <span class="pz-lv-prize">全部學完 ⭐ ${TUT_LV.stars}（第一次）</span>
          <span class="pz-lv-sub">${done >= LESSONS.length ? '✅ 學完了，可以再複習' : done ? `學到第 ${done + 1} 關` : '還沒開始'}</span>
        </button>
      </div>
      <h4 class="ck-step">🏁 第 2 步：入門讓子賽（狗狗先少幾顆棋子，一關比一關難）</h4>
      <div class="pz-levels">${PRACTICE.map(lv => { const w = ctx.wins(lv.id); return `<button class="pz-level ck-prac-card${w ? ' done' : ''}" data-xq="${lv.id}">
          <span class="pz-lv-top"><span class="pz-lv-name">🏁 ${ctx.esc(lv.short)}</span></span>
          <span class="pz-lv-sub">${ctx.esc(lv.desc)}</span>
          <span class="pz-lv-prize">第一次贏 ⭐ ${lv.stars}</span>
          <span class="pz-lv-sub">${w ? `✅ 贏過 ${w} 次` : '還沒贏過'}</span></button>`; }).join('')}</div>
      <h4 class="ck-step">🐶 第 3 步：跟狗狗正式比賽（棋子一樣多）</h4>
      <div class="pz-levels">${LEVELS.map(card).join('')}</div>
      <div class="pz-practice"><b>👫 跟同學下（同一台輪流下，沒有獎勵）：</b><button class="btn btn-soft" data-xq2="1">開始</button></div>`;
  }
  function titleText() {
    if (g.mode === 'tut') return `📘 象棋小教室 ${g.ln + 1}／${LESSONS.length}：${LESSONS[g.ln].title}`;
    if (g.lv && g.lv.prac) return `🏁 ${g.lv.name}`;
    return g.lv ? `🀄 跟狗狗下象棋（${g.lv.short}）` : '🀄 兩個人下象棋';
  }
  function playHtml() {
    const L = g.mode === 'tut' ? LESSONS[g.ln] : null;
    return `
      <div class="card-box pz-play xq-play">
        <div class="pz-top">
          <b class="pz-title">${titleText()}</b>${g.mode === 'tut' ? ctx.freeTag : ''}
          ${L ? (L.limit ? `<span class="pz-stat">第 <span id="xqN">0</span>／${L.limit} 步</span>` : '') : '<span class="pz-stat">第 <span id="xqN">0</span> 手</span>'}
          <button class="btn btn-soft pz-quit" id="xqQuit">🏠 回益智選單</button>
        </div>
        ${L ? `<div class="ck-lesson xq-lesson"><span class="ck-lesson-dog">🐶</span><div>${L.text.map(t => `<p>${t}</p>`).join('')}</div></div>` : ''}
        <div class="pz-msg" id="xqMsg"></div>
        <div class="xq-wrap">
          <svg class="xq-board" id="xqBoard" viewBox="-0.75 -0.75 9.5 10.5"></svg>
          <div class="xq-check" id="xqCheck" hidden>將軍！</div>
        </div>
        <div class="xq-caps" id="xqCaps"></div>
        <div class="pz-tools">
          ${L ? `${g.ln > 0 ? '<button class="btn btn-soft" id="xqPrev">◀ 上一關</button>' : ''}${L.info ? '' : '<button class="btn btn-soft" id="xqRetry">🔁 再試一次</button><button class="btn btn-soft" id="xqHint">💡 提示</button>'}${L.info ? '<button class="btn btn-orange" id="xqNext">我知道了 ▶</button>' : ''}`
    : `<button class="btn btn-soft" id="xqUndo">↶ 悔棋${g.lv ? `（剩 <span id="xqUndoN">${UNDO_MAX}</span> 次）` : ''}</button>
          <button class="btn btn-soft" id="xqHint">💡 教我一步</button>
          <button class="btn btn-soft" id="xqNew">🔁 重新開始</button>`}
        </div>
        <div class="pz-result" id="xqResult" hidden></div>
      </div>`;
  }
  function boardStatic() {
    const L = [];
    for (let r = 0; r < H; r++) L.push(`<line x1="0" y1="${r}" x2="8" y2="${r}"/>`);
    for (let c = 0; c < W; c++) {
      if (c === 0 || c === 8) L.push(`<line x1="${c}" y1="0" x2="${c}" y2="9"/>`);
      else L.push(`<line x1="${c}" y1="0" x2="${c}" y2="4"/>`, `<line x1="${c}" y1="5" x2="${c}" y2="9"/>`);
    }
    L.push('<line x1="3" y1="0" x2="5" y2="2"/><line x1="5" y1="0" x2="3" y2="2"/><line x1="3" y1="7" x2="5" y2="9"/><line x1="5" y1="7" x2="3" y2="9"/>');
    // 炮、兵位置的小花記號
    const marks = [];
    const flower = (r, c) => { const q = 0.09, d = 0.26; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { const x = c + sx * q, y = r + sy * q; if (c + sx * d < 0 || c + sx * d > 8) return; marks.push(`<polyline points="${x + sx * 0.16},${y} ${x},${y} ${x},${y + sy * 0.16}"/>`); }); };
    [[2, 1], [2, 7], [7, 1], [7, 7], [3, 0], [3, 2], [3, 4], [3, 6], [3, 8], [6, 0], [6, 2], [6, 4], [6, 6], [6, 8]].forEach(([r, c]) => flower(r, c));
    return `<rect class="xq-bg" x="-0.62" y="-0.62" width="9.24" height="10.24" rx="0.45"/>
      <rect class="xq-river" x="0" y="4" width="8" height="1"/>
      <g class="xq-lines">${L.join('')}<rect x="0" y="0" width="8" height="9" fill="none"/></g>
      <g class="xq-marks">${marks.join('')}</g>
      <text class="xq-rv" x="2" y="4.62">楚 河</text><text class="xq-rv" x="6" y="4.62">漢 界</text>
      <text class="xq-deco" x="0.5" y="4.6">🌸</text><text class="xq-deco" x="7.5" y="4.6">🍀</text>
      <g id="xqMarkL"></g><g id="xqPieces"></g><g id="xqDots"></g>`;
  }
  function pieceSvg(ch, i) {
    const [r, c] = RC(i);
    // v3.84.1：不用 SVG 濾鏡（陰影）和 url(#漸層)：iPad Safari 會整顆棋子畫不出來，改成一般圓形疊出陰影和亮面
    return `<g class="xq-pc ${isRed(ch) ? 'red' : 'blk'}${g && i === g.sel ? ' sel' : ''}" transform="translate(${c},${r})">
      <circle r="0.44" cy="0.06" class="xq-shadow"/><circle r="0.44" class="xq-disc"/><circle r="0.3" cx="-0.07" cy="-0.09" class="xq-shine"/><circle r="0.36" class="xq-ring"/><text class="xq-ch" y="0.015">${NAME[ch]}</text></g>`;
  }
  function paint() {
    const pane = ctx.pane, svg = pane && pane.querySelector('#xqBoard');
    if (!svg || !g) return;
    if (!svg.querySelector('#xqPieces')) svg.innerHTML = boardStatic();
    const L = g.mode === 'tut' ? LESSONS[g.ln] : null;
    const mk = [];
    if (L && L.target) L.target.forEach(([r, c]) => mk.push(`<text class="xq-target" x="${c}" y="${r}">⭐</text>`));
    const last = g.hist[g.hist.length - 1];
    if (last) { const [r1, c1] = RC(last.f), [r2, c2] = RC(last.t); mk.push(`<rect class="xq-last" x="${c1 - 0.4}" y="${r1 - 0.4}" width="0.8" height="0.8" rx="0.2"/><rect class="xq-last to" x="${c2 - 0.48}" y="${r2 - 0.48}" width="0.96" height="0.96" rx="0.48"/>`); }
    svg.querySelector('#xqMarkL').innerHTML = mk.join('');
    const pcs = [];
    g.b.forEach((ch, i) => { if (ch) pcs.push(pieceSvg(ch, i)); });
    svg.querySelector('#xqPieces').innerHTML = pcs.join('');
    const dots = [];
    if (g.sel >= 0) legalFrom(g.b, g.sel).forEach(t => { const [r, c] = RC(t); dots.push(g.b[t] ? `<circle class="xq-eat" cx="${c}" cy="${r}" r="0.47"/>` : `<circle class="xq-dot" cx="${c}" cy="${r}" r="0.14"/>`); });
    if (g.hintMove) { const [r, c] = RC(g.hintMove[1]); dots.push(`<circle class="xq-hint" cx="${c}" cy="${r}" r="0.46"/>`); }
    svg.querySelector('#xqDots').innerHTML = dots.join('');
    const n = pane.querySelector('#xqN'); if (n) n.textContent = L ? g.used : g.hist.length;
    // 吃掉的棋子
    const caps = pane.querySelector('#xqCaps');
    if (caps) {
      const red = g.hist.filter(h => h.cap && !isRed(h.cap)).map(h => NAME[h.cap]), blk = g.hist.filter(h => h.cap && isRed(h.cap)).map(h => NAME[h.cap]);
      caps.innerHTML = (red.length || blk.length) && !L ? `<span>你吃到：<b class="xq-blk-t">${red.join(' ') || '—'}</b></span><span>${g.lv ? '狗狗' : '黑方'}吃到：<b class="xq-red">${blk.join(' ') || '—'}</b></span>` : '';
    }
    const ck = pane.querySelector('#xqCheck');
    if (ck) { const c1 = !g.over && kingPos(g.b, g.turn) >= 0 && inCheck(g.b, g.turn); ck.hidden = !c1; }
    const u = pane.querySelector('#xqUndo');
    if (u) u.disabled = g.over || g.thinking || !g.hist.length || (g.lv && (g.undo >= UNDO_MAX || g.hist.length < 2));
    const un = pane.querySelector('#xqUndoN'); if (un) un.textContent = UNDO_MAX - g.undo;
    const h = pane.querySelector('#xqHint'); if (h) h.disabled = g.over || g.thinking || (g.lv && g.turn !== 1);
  }
  function say(m, cls) { const el = ctx.pane && ctx.pane.querySelector('#xqMsg'); if (el) { el.innerHTML = m; el.className = 'pz-msg' + (cls ? ' ' + cls : ''); } }
  function sideName(s) { return s === 1 ? '<b class="xq-red">紅方</b>' : '<b class="xq-blk-t">黑方</b>'; }
  function turnMsg(extra) {
    if (!g || g.over) return;
    if (g.mode === 'tut') {
      const L = LESSONS[g.ln];
      say(L.info ? '看完了就按「我知道了」。' : g.sel >= 0 ? `這是<b>${NAME[g.b[g.sel]]}</b>：點亮亮的點走過去${legalFrom(g.b, g.sel).some(t => g.b[t]) ? '，<b>紅圈</b>是可以吃的棋子' : ''}。` : '👆 先點一顆紅色棋子。');
      return;
    }
    const chk = kingPos(g.b, g.turn) >= 0 && inCheck(g.b, g.turn);
    let m;
    if (g.lv) m = g.thinking ? '🐶 狗狗想一想……' : (chk ? '⚠️ <b>你被將軍了！</b>快讓帥逃走，或擋住、吃掉對方的棋子。' : g.sel >= 0 ? `這是<b>${NAME[g.b[g.sel]]}</b>，點亮亮的點走過去（<b>紅圈</b>＝可以吃）。` : '輪到你了（紅方），點一顆紅色棋子。');
    else m = `輪到${sideName(g.turn)}${chk ? '，<b>被將軍了！</b>' : ''}`;
    say((extra ? extra + '<br>' : '') + m, chk ? 'warn' : '');
  }
  function render() {
    const pane = ctx.pane;
    if (!pane || !g) return;
    pane.innerHTML = playHtml();
    paint(); turnMsg();
    const on = (sel, fn) => { const el = pane.querySelector(sel); if (el) el.addEventListener('click', fn); };
    on('#xqQuit', async () => {
      if (g && g.lv && g.hist.length && !g.over && !await PuppyAsk('要離開這一盤嗎？這一盤不會記錄。')) return;
      g = null; ctx.back();
    });
    on('#xqNew', async () => { if (g.hist.length && !g.over && !await PuppyAsk('要重新開始嗎？')) return; start(g.mode, g.lv ? g.lv.id : null); });
    on('#xqUndo', undo);
    on('#xqHint', hint);
    on('#xqRetry', () => start('tut', null, g.ln));
    on('#xqPrev', () => start('tut', null, g.ln - 1));
    on('#xqNext', () => lessonDone());
    pane.querySelector('#xqBoard').addEventListener('click', onClick);
    if (g.over && g.result) showResult();
    ctx.focus();
  }

  function onClick(ev) {
    if (!g || g.over || g.thinking) return;
    const svg = ctx.pane.querySelector('#xqBoard'), m = svg.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    const c = Math.round(p.x), r = Math.round(p.y);
    if (!inB(r, c) || Math.hypot(p.x - c, p.y - r) > 0.5) return;
    tap(at(r, c));
  }
  function mySide() { return g.mode === 'two' ? g.turn : 1; }
  function tap(i) {
    if (!g || g.over || g.thinking) return false;
    const L = g.mode === 'tut' ? LESSONS[g.ln] : null;
    if (L && (L.info || (L.limit && g.used >= L.limit))) return false;
    if (g.lv && g.turn !== 1) return false;
    const me = mySide(), ch = g.b[i];
    if (ch && sideOf(ch) === me) {
      g.sel = g.sel === i ? -1 : i; g.hintMove = null;
      paint(); turnMsg();
      if (g.sel >= 0 && !legalFrom(g.b, i).length) say(pseudo(g.b, i).length ? `這顆${NAME[ch]}現在不能動：一動，你的帥就會被吃掉！` : `這顆${NAME[ch]}現在被擋住了，走不動，換一顆試試。`, 'warn');
      return true;
    }
    if (g.sel < 0) { if (ch) say(g.mode === 'two' ? `現在輪到${sideName(me)}喔。` : '那是狗狗的黑棋，點你自己的紅色棋子。', 'warn'); return false; }
    if (legalFrom(g.b, g.sel).indexOf(i) >= 0) { move(g.sel, i); return true; }
    say(whyNot(g.b, g.sel, i), 'warn');
    return false;
  }
  // 走不了的時候，用白話說為什麼
  function whyNot(b, f, t) {
    const ch = b[f], k = up(ch), s = sideOf(ch);
    if (pseudo(b, f).indexOf(t) >= 0) return '不行喔！這樣走完，你的帥會被吃掉（被將軍）。';
    const [r1, c1] = RC(f), [r2, c2] = RC(t), dr = r2 - r1, dc = c2 - c1;
    switch (k) {
      case 'R': return (dr && dc) ? '俥只能走直線（前後左右）。' : '俥不能跳過棋子喔！';
      case 'C': if (dr && dc) return '炮只能走直線。';
        return b[t] ? '炮要吃子，中間一定要<b>剛好隔一顆</b>棋子（炮架）。' : '炮走路的時候不能跳過棋子；要隔一顆跳過去，只有吃子才可以。';
      case 'N': {
        const isL = (Math.abs(dr) === 2 && Math.abs(dc) === 1) || (Math.abs(dr) === 1 && Math.abs(dc) === 2);
        return isL ? '馬腳被擋住了（蹩馬腿），不能往這邊走！看看馬旁邊直走那一格。' : '馬要走「日」字：直走一格再斜走一格。';
      }
      case 'B': if (Math.abs(dr) === 2 && Math.abs(dc) === 2) return ownHalf(r2, s) ? '田字中間被擋住了（塞象眼），不能走！' : '相不能過河喔，它是守家的。';
        return '相走「田」字的對角（斜走兩格）。';
      case 'A': return '仕只能在九宮裡斜走一格。';
      case 'K': return (Math.abs(dr) + Math.abs(dc) === 1) ? '帥不能走出九宮喔。' : '帥只能在九宮裡直走一格。';
      case 'P': if ((s === 1 && dr > 0) || (s === 2 && dr < 0)) return '兵不能後退喔！';
        if (!dr && ownHalf(r1, s)) return '兵還沒過河，只能往前走；過了河才能左右走。';
        return '兵一次只能走一格。';
    }
    return '走不到那裡喔。';
  }
  function key() { return g.b.join(',') + g.turn; }
  function move(f, t) {
    const cap = g.b[t], ch = g.b[f];
    g.b[t] = ch; g.b[f] = '';
    g.hist.push({ f, t, cap, ch });
    if (!g.started) g.started = Date.now();
    g.sel = -1; g.hintMove = null;
    if (g.mode === 'tut') { g.used++; paint(); checkLesson(cap); return; }
    g.turn = 3 - g.turn;
    const k = key(); g.seen[k] = (g.seen[k] || 0) + 1;
    afterMove(cap, ch);
  }
  function afterMove(cap, ch) {
    const s = g.turn;   // 現在輪到誰
    if (!legalAll(g.b, s).length) { finish(3 - s, inCheck(g.b, s) ? 'mate' : 'stuck'); return; }
    if (g.hist.length >= MOVE_CAP) { finish(0); return; }
    if (g.seen[key()] >= 3) { finish(0, 'rep'); return; }
    paint();
    let extra = '';
    if (g.lv && s === 1) {
      const h = g.hist[g.hist.length - 1];
      extra = `🐶 狗狗走了<b>${NAME[h.ch]}</b>${h.cap ? `，吃掉你的<b>${NAME[h.cap]}</b>！` : '。'}`;
      if (g.lv.key !== 'hard') { const w = danger(g.b, 1); if (w && !inCheck(g.b, 1)) extra += `　⚠️ 小心！你的<b>${NAME[w]}</b>可能會被吃掉。`; }
    } else if (cap && g.mode === 'two') extra = `${NAME[ch]}吃掉了${NAME[cap]}！`;
    else if (cap && g.lv) extra = `👍 吃到狗狗的<b>${NAME[cap]}</b>！`;
    turnMsg(extra);
    if (inCheck(g.b, s)) bumpCheck();
    if (g.lv && s === 2) aiTurn();
  }
  // 我方最值錢、會被吃又沒人保護（或被比較便宜的吃）的棋子
  function danger(b, s) {
    let worst = null, wv = 0;
    for (let i = 0; i < W * H; i++) {
      const ch = b[i]; if (!ch || sideOf(ch) !== s || up(ch) === 'K') continue;
      let cheapest = Infinity;
      for (let j = 0; j < W * H; j++) if (b[j] && sideOf(b[j]) !== s && pseudo(b, j).indexOf(i) >= 0) cheapest = Math.min(cheapest, VAL[up(b[j])]);
      if (cheapest === Infinity) continue;
      const save = b[i]; b[i] = '';
      const guarded = (() => { b[i] = (s === 1 ? 'p' : 'P'); const gd = attacked(b, i, s); b[i] = ''; return gd; })();
      b[i] = save;
      const v = VAL[up(ch)];
      if ((!guarded || cheapest < v) && v > wv) { wv = v; worst = ch; }
    }
    return worst;
  }
  function bumpCheck() { const el = ctx.pane && ctx.pane.querySelector('#xqCheck'); if (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }
  function aiTurn() {
    g.thinking = true; paint(); turnMsg();
    const mine = g;
    setTimeout(() => {
      if (g !== mine || g.over) return;
      const m = aiMove(g.b, 2, g.lv.key, g.seen);
      g.thinking = false;
      if (!m) { finish(1, 'mate'); return; }
      move(m[0], m[1]);
    }, 420);
  }
  function hint() {
    if (!g || g.over || g.thinking) return;
    const me = mySide();
    let m = null;
    if (g.mode === 'tut') m = tutHint();
    else m = aiMove(g.b, me, 'normal', g.seen);
    if (!m) return;
    g.sel = m[0]; g.hintMove = m;
    paint();
    const cap = g.b[m[1]];
    say(`💡 試試看：把<b>${NAME[g.b[m[0]]]}</b>走到有圈圈的地方${cap ? `，吃掉<b>${NAME[cap]}</b>` : ''}。`, 'good');
  }
  // 小教室的提示：找一條在步數內過關的路，告訴第一步
  function tutHint() {
    const L = LESSONS[g.ln];
    const left = L.limit - g.used;
    if (left <= 0) return null;
    const path = solve(g.b, L, left);
    return path ? path[0] : null;
  }
  function solve(b0, L, limit) {
    const seen = new Set();
    let layer = [[b0, []]];
    for (let d = 0; d < limit; d++) {
      const nx = [];
      for (const [b, path] of layer) for (const m of legalAll(b, 1)) {
        const c = b.slice(); c[m[1]] = c[m[0]]; c[m[0]] = '';
        const p2 = path.concat([m]);
        if (lessonOk(c, L)) return p2;
        const k = c.join(',');
        if (!seen.has(k)) { seen.add(k); nx.push([c, p2]); }
      }
      layer = nx;
    }
    return null;
  }
  function undo() {
    if (!g || g.over || g.thinking || !g.hist.length) return;
    const n = g.lv ? 2 : 1;
    if (g.lv && (g.undo >= UNDO_MAX || g.hist.length < 2)) return;
    for (let k = 0; k < n; k++) {
      const kk = key(); if (g.seen[kk]) g.seen[kk]--;
      const h = g.hist.pop();
      g.b[h.f] = h.ch; g.b[h.t] = h.cap;
      g.turn = 3 - g.turn;
    }
    if (g.lv) g.undo++;
    g.sel = -1; g.hintMove = null;
    paint(); turnMsg();
  }

  function checkLesson(cap) {
    const L = LESSONS[g.ln];
    if (lessonOk(g.b, L)) { lessonDone(); return; }
    if (L.limit && g.used >= L.limit) {
      say(`步數用完了（最多 ${L.limit} 步）。沒關係，按「🔁 再試一次」，也可以按「💡 提示」。`, 'warn');
      paint();
      return;
    }
    if (L.goal === 'mate' && inCheck(g.b, 2)) say('有將軍，可是黑將還逃得掉喔。按「🔁 再試一次」！', 'warn');
    else turnMsg();
    if (cap) say(`👍 吃掉${NAME[cap]}了！繼續。`, 'good');
  }
  function lessonDone() {
    const next = g.ln + 1;
    setTutDone(next);
    if (next >= LESSONS.length) {
      g.over = true;
      let r = { text: '🎓 象棋小教室全部學完了！', win: true, tut: true };
      if (ctx.wins(TUT_LV.id) === 0) r = Object.assign(r, ctx.grant(TUT_LV, 1, LESSONS.length));
      else r.note = '複習完畢！小教室的星星只有第一次學完才有。';
      g.result = r;
      showResult();
      return;
    }
    const L = LESSONS[g.ln];
    if (L.info) { start('tut', null, next); return; }
    g.over = true;
    paint();
    g.result = { text: L.goal === 'mate' ? '🎉 將死了！黑將逃不掉！' : `👏 第 ${g.ln + 1} 關「${L.title}」過關！`, tut: true, next: true };
    ctx.petSay(['汪！好厲害！', '你學會了！', '汪汪～下得好！'][g.ln % 3]);
    showResult();
  }
  function finish(winner, why) {
    g.over = true; g.sel = -1;
    const sec = Math.max(1, Math.round((Date.now() - (g.started || Date.now())) / 1000));
    const how = why === 'mate' ? '將死' : why === 'stuck' ? '困斃（沒有棋可以走）' : '';
    if (!g.lv) {
      g.result = { text: winner ? `${winner === 1 ? '紅方' : '黑方'}贏了！${how ? '（' + how + '）' : ''}` : (why === 'rep' ? '一直重複，算和棋！' : '和棋！') };
    } else if (winner === 1 && g.lv.prac && ctx.wins(g.lv.id) > 0) {
      g.result = { text: `🎉 你贏了狗狗！${how ? '（' + how + '）' : ''}`, win: true, note: '這個讓子賽以前贏過了，星星只有第一次有。試試下一關，或去「第 3 步」跟狗狗正式比賽！' };
    } else if (winner === 1) {
      const r = ctx.grant(g.lv, sec, g.hist.length);
      g.result = Object.assign({ text: `🎉 你贏了狗狗！${how ? '（' + how + '）' : ''}`, win: true }, r);
      if (g.lv.prac) { const k = PRACTICE.indexOf(g.lv); g.result.note = (r.note ? r.note + ' ' : '') + (k < PRACTICE.length - 1 ? `下一關：${PRACTICE[k + 1].short}！` : '讓子賽全部過關！去「第 3 步」跟狗狗正式比賽吧！'); }
    } else {
      g.result = { text: winner === 2 ? `🐶 這一盤狗狗贏了（${how || '將死'}），再試一次！` : (why === 'rep' ? '一直重複，算和棋！' : '和棋！'), lose: winner === 2 };
      if (winner === 2) ctx.petSay('汪！將死你了～再來一盤吧！');
    }
    paint();
    const ck = ctx.pane && ctx.pane.querySelector('#xqCheck'); if (ck) ck.hidden = true;
    showResult();
  }
  function showResult() {
    const box = ctx.pane.querySelector('#xqResult'), r = g.result;
    if (!box || !r) return;
    box.hidden = false;
    box.className = 'pz-result' + (r.lose ? ' lose' : '');
    const tutBtns = r.next
      ? '<button class="btn btn-soft" id="xqRe">🔁 再玩一次這關</button><button class="btn btn-orange" id="xqGo">下一關 ▶</button>'
      : r.tut ? '<button class="btn btn-soft pz-quit" id="xqHome">🏠 回益智選單</button><button class="btn btn-orange" id="xqPlay">🐶 跟狗狗下一盤</button>' : '';
    box.innerHTML = `
      <div class="pz-win">${r.text}</div>
      ${r.win && !r.tut ? `<div class="ty-result-grid"><div><b>${g.hist.length}</b><span>手數</span></div><div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div><div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div></div>` : ''}
      ${r.tut && r.stars ? `<p class="ty-note">得到 ⭐ ${r.stars}、✨ ${r.xp || 0} XP！</p>` : ''}
      ${r.note ? `<p class="ty-note">${ctx.esc(r.note)}</p>` : ''}
      <div class="pz-result-btns">
        ${tutBtns || `<button class="btn btn-soft pz-quit" id="xqHome">🏠 回益智選單</button>
        <button class="btn btn-orange" id="xqAgain">🔁 再下一盤</button>`}
      </div>`;
    const on = (sel, fn) => { const el = box.querySelector(sel); if (el) el.addEventListener('click', fn); };
    on('#xqHome', () => { g = null; ctx.back(); });
    on('#xqAgain', () => start(g.mode, g.lv ? g.lv.id : null));
    on('#xqRe', () => start('tut', null, g.ln));
    on('#xqGo', () => start('tut', null, g.ln + 1));
    on('#xqPlay', () => start('ai', 'xq1'));
    say('');
  }

  // ── 自我測試 ──
  function checkAll() {
    const errs = [];
    const b = parse(START);
    const n = legalAll(b, 1).length;
    if (n !== 44) errs.push('開局紅方有 ' + n + ' 種走法（應該 44）');
    // 蹩馬腿
    const b1 = fromList([['N', 9, 1], ['P', 8, 1]]);
    if (pseudo(b1, at(9, 1)).some(t => t === at(7, 0) || t === at(7, 2))) errs.push('蹩馬腿');
    // 炮隔一個吃
    const b2 = fromList([['C', 7, 1], ['p', 3, 1], ['r', 0, 1]]);
    const c2 = pseudo(b2, at(7, 1));
    if (c2.indexOf(at(0, 1)) < 0 || c2.indexOf(at(3, 1)) >= 0) errs.push('炮吃子');
    // 兵過河才能橫走
    if (pseudo(fromList([['P', 6, 2]]), at(6, 2)).length !== 1 || pseudo(fromList([['P', 4, 2]]), at(4, 2)).length !== 3) errs.push('兵');
    // 相不能過河
    if (pseudo(fromList([['B', 5, 2]]), at(5, 2)).some(t => RC(t)[0] < 5)) errs.push('相過河');
    // 王不見王：帥不能走到和將面對面
    const b3 = fromList([['K', 9, 3], ['k', 0, 4]]);
    if (legalFrom(b3, at(9, 3)).indexOf(at(9, 4)) >= 0) errs.push('王不見王');
    PRACTICE.forEach(lv => { const pb = parse(START); lv.remove.forEach(([r, c]) => { if (!pb[at(r, c)] || isRed(pb[at(r, c)])) errs.push(lv.short + '拿錯棋子'); }); });
    LESSONS.forEach((L, i) => { if (!L.info && !solve(lessonBoard(L), L, L.limit)) errs.push('小教室第 ' + (i + 1) + ' 關過不了'); });
    // 狗狗看得到一步殺、會吃白送的車
    const b4 = fromList([['K', 9, 3], ['R', 1, 0], ['R', 9, 8], ['k', 0, 4], ['p', 3, 2]]);
    const m4 = aiMove(b4, 1, 'normal');
    if (m4) { const c = b4.slice(); c[m4[1]] = c[m4[0]]; c[m4[0]] = ''; if (!isMate(c, 2)) errs.push('普通級沒看到一步殺'); } else errs.push('沒有走法');
    // v3.84.1：棋子不能用濾鏡或 url(#…)（iPad Safari 會畫不出來）
    const ps = pieceSvg('R', 0) + boardStatic();
    if (/filter|url\(#/.test(ps)) errs.push('棋子用了 iPad 畫不出來的濾鏡');
    checkAll.errs = errs;
    return !errs.length;
  }
  function selfPlay(k1, k2, cap, remove) {
    const b = parse(START), seen = {};
    (remove || []).forEach(([r, c]) => { b[at(r, c)] = ''; });
    let s = 1;
    for (let n = 0; n < (cap || MOVE_CAP); n++) {
      const m = aiMove(b, s, s === 1 ? k1 : k2, seen);
      if (!m) return { winner: 3 - s, n };
      b[m[1]] = b[m[0]]; b[m[0]] = '';
      s = 3 - s;
      const k = b.join(',') + s; seen[k] = (seen[k] || 0) + 1;
      if (seen[k] >= 3) return { winner: 0, n, rep: true };
    }
    return { winner: 0, n: cap || MOVE_CAP };
  }

  const api = {
    attach(c) { ctx = c; },
    home(el) {
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-xq]').forEach(b => b.addEventListener('click', () => start('ai', b.dataset.xq)));
      el.querySelectorAll('[data-xq2]').forEach(b => b.addEventListener('click', () => start('two', null)));
      el.querySelectorAll('[data-xqt]').forEach(b => b.addEventListener('click', () => start('tut', null, Math.min(tutDone(), LESSONS.length - 1))));
    },
    render() { if (g) render(); else ctx.back(); },
    isPlaying() { return !!g && !g.over && g.mode !== 'tut'; },
    isFree() { return !!g && g.mode === 'tut'; },   // v3.100.0：小教室不扣時間
    ROOMS: ['小教室'],
    learn() { start('tut', null, Math.min(tutDone(), LESSONS.length - 1)); },
    hide() { },
    LEVELS, PRACTICE,
    _t: { start, tap, aiMove, legalAll, legalFrom, pseudo, inCheck, isMate, parse, fromList, at, LESSONS, solve, lessonBoard, checkAll, selfPlay, game: () => g, whyNot }
  };
  window.PuppyXiangqi = api;
})();
