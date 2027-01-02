// 《汪汪小精靈 學習小伙伴》🧩 益智挑戰（v3.14.0）
// 第一個遊戲：魔術方塊（2×2、3×3、4×4），用 CSS 3D 畫，不用外部函式庫，平板手指和滑鼠都能轉。
//   ・拖方塊上的貼紙：轉那一層（手指拖到哪，那一層就跟著轉到哪，放開自動對齊）
//   ・拖方塊旁邊的空白處：轉整顆方塊看其他面；也可以按「⟲ ⟳ ⇅」按鈕
//   ・挑戰：依難度打亂，轉回六面同色就過關，依難度給星星和經驗值（每關每天有次數上限，經驗值每天最多 DAY_XP_CAP）
//   ・練習：自由轉、隨時打亂或還原，不給獎勵
// 紀錄在 state.puzzle：best（最快秒數，越小越好）、bestm（最少步數）、wins（總過關次數）、days（每天經驗值、各關次數，只留 30 天）
(function () {
  'use strict';

  const DAY_XP_CAP = 80;
  // 挑戰關卡：steps＝打亂幾步（0＝完全打亂）；per＝每天最多拿幾次獎勵
  const LEVELS = [
    { id: 'c3a', n: 3, steps: 2, name: '3×3 暖身', desc: '打亂 2 步', stars: 1, xp: 4, per: 1 },
    { id: 'c3b', n: 3, steps: 4, name: '3×3 小挑戰', desc: '打亂 4 步', stars: 2, xp: 8, per: 1 },
    { id: 'c3c', n: 3, steps: 7, name: '3×3 大挑戰', desc: '打亂 7 步', stars: 3, xp: 15, per: 2 },
    // v3.74.0（老師 12-18：再加關卡）：打亂 10 步（不再慢慢播給你看，要自己想）
    { id: 'c3d', n: 3, steps: 10, name: '3×3 高手挑戰', desc: '打亂 10 步（不播放打亂過程）', stars: 4, xp: 20, per: 1 },
    { id: 'c3', n: 3, steps: 0, name: '3×3 魔術方塊', desc: '完全打亂', stars: 6, xp: 30, per: 2 },
    { id: 'c2a', n: 2, steps: 3, name: '2×2 暖身', desc: '打亂 3 步', stars: 1, xp: 4, per: 1 },
    { id: 'c2', n: 2, steps: 0, name: '2×2 小方塊', desc: '完全打亂', stars: 3, xp: 12, per: 2 },
    { id: 'c4a', n: 4, steps: 3, name: '4×4 暖身', desc: '打亂 3 步', stars: 2, xp: 8, per: 1 },
    { id: 'c4b', n: 4, steps: 6, name: '4×4 小挑戰', desc: '打亂 6 步', stars: 4, xp: 18, per: 1 },
    { id: 'c4', n: 4, steps: 0, name: '4×4 魔術方塊', desc: '完全打亂', stars: 10, xp: 50, per: 1 }
  ];
  const BY_ID = {};
  LEVELS.forEach(l => { BY_ID[l.id] = l; });
  const FULL_STEPS = { 2: 15, 3: 25, 4: 40 };
  const SHOW_STEPS_MAX = 7;          // 打亂 7 步以內：慢慢轉給學生看（可以倒著轉回去）

  // 六個面：右、左、上、下、前、後（座標跟 CSS 一樣：x 往右、y 往下、z 朝向螢幕外）
  const FACES = [[1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]];
  const COLORS = ['#e53935', '#ff8f00', '#ffffff', '#fdd835', '#2fa84f', '#1e6fd9'];
  const COLOR_NAME = ['紅', '橘', '白', '黃', '綠', '藍'];
  const FACE_TF = ['rotateY(90deg)', 'rotateY(-90deg)', 'rotateX(90deg)', 'rotateX(-90deg)', '', 'rotateY(180deg)'];
  const AX = ['X', 'Y', 'Z'];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const R = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

  // ════════════════════════════════════════════════════════════════════
  //  方塊模型（座標用兩倍整數：3×3 是 -2、0、2；4×4 是 -3、-1、1、3）
  // ════════════════════════════════════════════════════════════════════
  const I3 = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  function mulMV(M, v) { return [0, 1, 2].map(i => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]); }
  function mulMM(A, B) { return [0, 1, 2].map(i => [0, 1, 2].map(j => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j])); }
  // 繞 axis 軸轉 q 個 90 度（方向跟 CSS rotateX／Y／Z 的正角度一樣）
  function rotM(axis, q) {
    const t = q * Math.PI / 2, c = Math.round(Math.cos(t)), s = Math.round(Math.sin(t));
    if (axis === 0) return [[1, 0, 0], [0, c, -s], [0, s, c]];
    if (axis === 1) return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
    return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
  }
  function faceIndex(v) { return FACES.findIndex(f => f[0] === v[0] && f[1] === v[1] && f[2] === v[2]); }

  function makeCube(n) {
    const m = n - 1, cubies = [];
    for (let x = -m; x <= m; x += 2) for (let y = -m; y <= m; y += 2) for (let z = -m; z <= m; z += 2) {
      if (Math.abs(x) !== m && Math.abs(y) !== m && Math.abs(z) !== m) continue;   // 裡面看不到的不畫
      const p = [x, y, z];
      const col = FACES.map((f, i) => {
        const k = f[0] ? 0 : f[1] ? 1 : 2;
        return p[k] * f[k] === m ? i : -1;
      });
      cubies.push({ p, M: I3(), col });
    }
    return { n, cubies };
  }
  function turn(cube, axis, layer, q) {
    q = ((q % 4) + 4) % 4;
    if (!q) return;
    const Rm = rotM(axis, q);
    cube.cubies.forEach(c => {
      if (c.p[axis] !== layer) return;
      c.p = mulMV(Rm, c.p);
      c.M = mulMM(Rm, c.M);
    });
  }
  function isSolved(cube) {
    const seen = [-1, -1, -1, -1, -1, -1];
    for (const c of cube.cubies) {
      for (let i = 0; i < 6; i++) {
        if (c.col[i] < 0) continue;
        const w = faceIndex(mulMV(c.M, FACES[i]));
        if (seen[w] === -1) seen[w] = c.col[i];
        else if (seen[w] !== c.col[i]) return false;
      }
    }
    return true;
  }
  function layersOf(n) { const out = []; for (let v = -(n - 1); v <= n - 1; v += 2) out.push(v); return out; }
  // 打亂：不連續轉同一個軸；少步數的關卡只轉外層（比較像真的方塊、學生看得懂）
  function scrambleMoves(n, steps) {
    const full = !steps, k = full ? FULL_STEPS[n] : steps;
    const all = layersOf(n), outer = [-(n - 1), n - 1];
    const out = [];
    let lastAxis = -1;
    for (let i = 0; i < k; i++) {
      let axis;
      do { axis = R(0, 2); } while (axis === lastAxis);
      lastAxis = axis;
      const pool = full ? all : outer;
      const layer = pool[R(0, pool.length - 1)];
      const q = full ? [1, -1, 2][R(0, 2)] : (Math.random() < 0.5 ? 1 : -1);
      out.push([axis, layer, q]);
    }
    return out;
  }

  // ════════════════════════════════════════════════════════════════════
  //  紀錄與獎勵
  // ════════════════════════════════════════════════════════════════════
  let api = null, pane = null;
  // v3.64.1（老師 12-17：「學生可以一直反覆按提示鈕來完成」）：益智遊戲共用的提示規則
  //   每一局提示次數有上限（看難度），用一次要先自己想 HINT_WAIT 秒才能再用；用完就只能自己想、重來或換一題。
  const HINT_WAIT = 15;
  window.PuppyHint = {
    WAIT: HINT_WAIT,
    // 可以用提示回傳 ''，不行回傳要顯示的話。g＝這一局的資料（g.hints＝用過幾次）、max＝上限、n＝目前用了幾次
    why(g, max, n) {
      const used = n === undefined ? (g.hints || 0) : n;
      if (used >= max) return `💡 這一局的 ${max} 次提示用完了。自己再想想看，你可以的！`;
      const s = Math.ceil(HINT_WAIT - (Date.now() - (g.hintAt || 0)) / 1000);
      return s > 0 ? `💡 先自己想一想，${s} 秒後才能再看提示。` : '';
    },
    used(g) { g.hintAt = Date.now(); },
    // 按鈕上的字：還剩幾次
    // v3.108.3：還要等的時候，按鈕上直接倒數（學生回報「寫剩一次，按很多次都沒反應」：說明在畫面最上面，捲下來按按鈕時看不到）
    text(g, left) {
      const s = Math.ceil(HINT_WAIT - (Date.now() - (g.hintAt || 0)) / 1000);
      return !left ? '💡 提示用完了' : s > 0 ? `💡 再等 ${s} 秒（剩 ${left} 次提示）` : `💡 提示（剩 ${left} 次）`;
    },
    label(id, g, max, n) {
      const b = document.getElementById(id), left = Math.max(0, max - (n === undefined ? (g.hints || 0) : n));
      if (!b) return;
      clearInterval(b.hintTick);
      b.textContent = this.text(g, left); b.disabled = !left;
      if (!left || !/秒/.test(b.textContent)) return;
      const tick = b.hintTick = setInterval(() => {   // 只改字，不動能不能按；按鈕換掉或停用了就停
        if (!b.isConnected || b.disabled) { clearInterval(tick); if (b.isConnected) b.textContent = `💡 提示（剩 ${left} 次）`; return; }
        b.textContent = this.text(g, left);
        if (!/秒/.test(b.textContent)) clearInterval(tick);
      }, 500);
    }
  };
  // v3.74.0（老師 12-18）：📖 解答鈕，平常看不到。v3.135.0（老師 12-29）：不看星星了，改成經驗值滿 ANSWER_MIN 而且累積學習滿 ANSWER_DAYS 天（不用連續）；
  //   超級 VIP（老師輸入代碼的帳號）經驗值可能很低，一定看得到。
  //   方便學生來問時給答案參考。看過解答的那一局過關不給星星、經驗值，也不算「過關過」（以後自己過還是有第一次的星星）。
  //   每個子遊戲：按鈕用 PuppyAnswer.btn('xxAns')，按下去先呼叫 PuppyAnswer.used()，再把答案畫出來（或用 PuppyAnswer.show 開說明框）。
  const ANSWER_MIN = 3000, ANSWER_DAYS = 20;
  let answerPeeked = false;
  window.PuppyAnswer = {
    MIN: ANSWER_MIN, DAYS: ANSWER_DAYS,
    ok() { try { const st = api && api.getState && api.getState(); return !!st && (!!(st.vip && st.vip.on) || ((+st.xp_total || 0) >= ANSWER_MIN && api.learnDays() >= ANSWER_DAYS)); } catch (e) { return false; } },
    btn(id, label) { return this.ok() ? `<button class="btn btn-soft pz-ans" id="${id}" title="經驗值滿 ${ANSWER_MIN}、學習滿 ${ANSWER_DAYS} 天才看得到">${label || '📖 解答'}</button>` : ''; },
    used() { answerPeeked = true; },
    peeked() { return answerPeeked; },
    reset() { answerPeeked = false; },
    // 共用說明框：title 標題、html 內容（呼叫的人負責跳脫）
    show(title, html) {
      const old = document.getElementById('pzAnsBox');
      if (old) old.remove();
      const box = document.createElement('div');
      box.id = 'pzAnsBox';
      box.className = 'pz-ans-mask';
      box.innerHTML = `<div class="pz-ans-card" role="dialog" aria-label="解答"><div class="pz-ans-head"><b>📖 ${esc(title)}</b><button class="btn btn-soft" data-ans-close>✕ 關閉</button></div><div class="pz-ans-body">${html}</div><p class="pz-ans-foot">看過解答的這一局，過關不給星星和經驗值。</p></div>`;
      box.addEventListener('click', ev => { if (ev.target === box || ev.target.closest('[data-ans-close]')) box.remove(); });
      document.body.appendChild(box);
      return box;
    },
    close() { const b = document.getElementById('pzAnsBox'); if (b) b.remove(); }
  };
  function todayStr() { const d = new Date(); const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }
  function data() {
    const st = api.getState();
    if (!st.puzzle || typeof st.puzzle !== 'object' || Array.isArray(st.puzzle)) st.puzzle = {};
    const p = st.puzzle;
    ['best', 'bestm', 'wins', 'days', 'tries', 'tryd', 'tryt', 'sb'].forEach(k => { if (!p[k] || typeof p[k] !== 'object' || Array.isArray(p[k])) p[k] = {}; });
    return p;
  }
  function today() {
    const p = data(), d = todayStr();
    if (!p.days[d] || typeof p.days[d] !== 'object') p.days[d] = { xp: 0, wins: {} };
    if (!p.days[d].wins || typeof p.days[d].wins !== 'object') p.days[d].wins = {};
    Object.keys(p.days).sort().slice(0, -30).forEach(k => { delete p.days[k]; });
    return p.days[d];
  }
  // v3.78.0（老師 12-20：想知道哪些關卡學生反覆嘗試還過不了）：每開一局挑戰（含重來）記一次，存在 puzzle.tries[關卡代號]
  //   雲端整理時跟 wins（過關次數）比：開始 ≥ 3 次還沒過＝卡住；3 天以上每天都試 2 次以上還沒過＝努力卡關。練習、自由實驗不記。
  function tryLv(id) {
    if (!id || typeof id !== 'string' || id.length > 40 || !api) return;
    const p = data(), d = todayStr();
    p.tries[id] = Math.min(9999, (+p.tries[id] || 0) + 1);
    // 老師 12-20：同一天一直重來不算數，要在「不同的 3 天以上、每天都試好幾次」才算努力卡關
    //   tryt＝今天每一關開始幾次（只留今天）；同一關今天第 2 次開始時，tryd[關卡]（試了好幾次的天數）+1
    if (p.tryt.d !== d || !p.tryt.c || typeof p.tryt.c !== 'object') p.tryt = { d, c: {} };
    p.tryt.c[id] = (+p.tryt.c[id] || 0) + 1;
    if (p.tryt.c[id] === 2) p.tryd[id] = Math.min(999, (+p.tryd[id] || 0) + 1);
    try { api.save(); } catch (e) { /* 忽略 */ }
  }
  // 過關：回傳這次的結果（獎勵已經算好）
  // v3.57.0（老師 12-12）：fixed＝題目固定的關卡（記住答案就能一直過）：只有第一次過關給星星，之後重玩只給經驗值
  // v3.157.0（老師 2026-12-31：遊戲的星星少一點，學習的星星多一點）：
  //   每天可以重複領的關卡（fixed 沒給）：第一次過關照給；之後重複領的，全部遊戲合計每天最多 REPEAT_STAR_CAP 顆（記在 days[日期].rs）
  //   fixed＝'best'（實驗室、國語教室）：之後拿到更多星星可以補差額，每一關拿過的最好成績記在 sb；old＝以前在這台的最好成績
  const REPEAT_STAR_CAP = 6;
  const repeatLeft = () => Math.max(0, REPEAT_STAR_CAP - (+today().rs || 0));
  function reward(lv, sec, moves, fixed, old) {
    const p = data(), d = today();
    const before = d.wins[lv.id] || 0;
    const everWon = (p.wins[lv.id] || 0) > 0;
    d.wins[lv.id] = before + 1;
    p.wins[lv.id] = (p.wins[lv.id] || 0) + 1;
    let stars = 0, xp = 0, note = '';
    if (before < lv.per) {
      stars = (fixed && everWon) ? 0 : lv.stars;
      const full = stars;
      if (!fixed && everWon) { stars = Math.min(stars, repeatLeft()); d.rs = (+d.rs || 0) + stars; }
      const left = Math.max(0, DAY_XP_CAP - (d.xp || 0));
      xp = Math.min(lv.xp, left);
      if (stars < full) note = `🌟 今天重複過關的星星已經拿滿 ${REPEAT_STAR_CAP} 顆了（全部益智遊戲合計）${stars ? `，這次給 ${stars} 顆` : ''}。還是可以繼續玩！想多一點遊戲時間和星星，就去學習區完成關卡。`;
      else if (!stars) note = `「${lv.name}」以前已經過關了，重玩只有經驗值、沒有星星。挑戰還沒過的關卡才有星星喔！`;
      else if (!left) note = `今天益智挑戰的經驗值已經滿了（${DAY_XP_CAP}），星星照樣給你！`;
    } else {
      note = `「${lv.name}」今天的獎勵已經拿過 ${lv.per} 次了，明天再來拿！（還是可以繼續挑戰、刷新紀錄）`;
    }
    if (fixed === 'best') {
      const had = lv.id in p.sb ? +p.sb[lv.id] || 0 : everWon ? (+old || 9) : 0;
      if (everWon && lv.stars > had) { stars = lv.stars - had; note = `📈 進步了！從 ${had} 顆星變成 ${lv.stars} 顆星，補給你 +${stars}⭐！`; }
      else if (everWon && had < 3 && !stars) note = `這一關拿過 ${had} 顆星，做到更多顆就會補給你！`;
      if (had < 9 || lv.id in p.sb) p.sb[lv.id] = Math.max(had, lv.stars);
    }
    d.xp = (d.xp || 0) + xp;
    const newBest = !p.best[lv.id] || sec < p.best[lv.id];
    if (newBest) p.best[lv.id] = sec;
    if (!p.bestm[lv.id] || moves < p.bestm[lv.id]) p.bestm[lv.id] = moves;
    return { stars, xp, note, newBest };
  }

  // ════════════════════════════════════════════════════════════════════
  //  畫面狀態
  // ════════════════════════════════════════════════════════════════════
  let view = 'home';           // home｜play（魔術方塊）｜sub（七巧板、五子棋自己畫畫面）
  let sub = null;              // view === 'sub' 時正在玩的遊戲模組
  let hub = 'cube';            // 首頁選了哪一個遊戲：cube｜tangram｜gomoku
  try { hub = localStorage.getItem('puppy_puzzle_hub') || 'cube'; } catch (e) { /* 忽略 */ }
  let game = null;             // { lv（挑戰關卡，練習時 null）, n, cube, moves, undo:[], started, scrambling, solved, result }
  // v3.164.1（學生回報）：看方塊的角度改用矩陣記，上下左右都能一直轉下去（原本上下最多到 90 度，轉到底面就卡住）
  let VM = null;
  let busy = false;            // 正在播放轉動動畫
  let els = null;              // { stage, cube, cubieEls[], s }
  let drag = null;
  let ticker = 0;
  let resizeT = 0;

  function cubeSizePx() {
    const w = (pane && pane.clientWidth) || 360;
    return Math.round(Math.max(140, Math.min(w * (w < 600 ? 0.5 : 0.58), 330)));   // 手機留多一點空白，方便拖空白處轉整顆
  }

  function homeHtml() {
    const p = data(), d = today();
    const card = lv => {
      const best = p.best[lv.id], wins = p.wins[lv.id] || 0, got = d.wins[lv.id] || 0;
      const left = Math.max(0, lv.per - got);
      return `<button class="pz-level${wins ? ' done' : ''}" data-lv="${lv.id}">
        <span class="pz-lv-top"><span class="pz-lv-name">${esc(lv.name)}</span><span class="pz-lv-desc">${esc(lv.desc)}</span></span>
        <span class="pz-lv-prize">⭐ ${lv.stars}　✨ ${lv.xp} XP</span>
        <span class="pz-lv-sub">${left ? `今天還可以領 ${left} 次` : '今天的獎勵領完了'}${best ? `｜最快 ${fmtTime(best)}` : ''}</span>
      </button>`;
    };
    return `
      <div class="card-box pz-home">
        <div class="section-title"><span>🧩 益智挑戰</span><span class="ty-today-pill">今天益智經驗值 ${d.xp || 0}／${DAY_XP_CAP}　重複過關的星星 ${Math.min(REPEAT_STAR_CAP, +d.rs || 0)}／${REPEAT_STAR_CAP}</span></div>
        <p class="section-sub">動動腦、練空間感、推理和心算！第一次過關有星星和經驗值；之後重複過關，全部遊戲合計每天最多 ${REPEAT_STAR_CAP}⭐。領完還是可以玩、刷新自己的紀錄。<b>想多玩一點，就去學習區完成關卡，每一關多 2 分鐘。</b></p>
        ${hubHtml()}
        ${hub !== 'cube' && subMod(hub) ? '<div id="pzSubHome"></div></div>' : ''}
        ${hub !== 'cube' && subMod(hub) ? '' : `
        <h3 class="pz-h3">🟥 魔術方塊</h3>
        <p class="section-sub" style="margin-top:0;">把打亂的方塊轉回<b>六面同色</b>。新手先從「暖身」開始：看清楚怎麼打亂的，<b>倒著轉回去</b>就過關了！</p>
        <div class="pz-levels">${LEVELS.map(card).join('')}</div>
        <div class="pz-practice">
          <b>🎮 自由練習（沒有獎勵）：</b>
          <button class="btn btn-soft" data-practice="2">2×2</button>
          <button class="btn btn-soft" data-practice="3">3×3</button>
          <button class="btn btn-soft" data-practice="4">4×4</button>
        </div>
        <details class="pz-help"><summary>📘 3×3 怎麼轉回來？（新手七步驟）</summary>
          <ol>
            <li><b>白色十字</b>：把四個白色邊塊轉到白色中心旁邊，側面顏色也要對上側面中心。</li>
            <li><b>白色角塊</b>：把四個白色角塊放回去，第一層就完成了。</li>
            <li><b>第二層邊塊</b>：把沒有黃色的邊塊從頂層放到第二層的左邊或右邊。</li>
            <li><b>黃色十字</b>：把白色那面朝下，在頂層做出黃色十字。</li>
            <li><b>黃色面</b>：把頂層四個角都轉成黃色朝上。</li>
            <li><b>頂層角塊歸位</b>：讓四個角的側面顏色對上。</li>
            <li><b>頂層邊塊歸位</b>：最後把邊塊換到正確位置，完成！</li>
          </ol>
          <p class="section-sub">每一步都有固定的「轉法口訣」，可以請老師或家人一起查「魔術方塊 新手解法」。中心塊不會動，<b>中心是什麼顏色，那一面就是什麼顏色</b>。</p>
        </details>
      </div>`}`;
  }
  const HUBS = [
    { id: 'cube', ico: '🟥', name: '魔術方塊', sub: '轉回六面同色' },
    // v3.132.0（老師 12-29）：拼圖樂園：縣市、臺中各區、動物、樂器、世界、自己的圖
    { id: 'jigsaw', ico: '🧩', name: '拼圖樂園', sub: '地圖、動物、樂器拼圖' },
    { id: 'tangram', ico: '🔺', name: '七巧板', sub: '7 片拼出圖形' },
    { id: 'gomoku', ico: '⚫', name: '五子棋', sub: '先連成 5 顆就贏' },
    // v3.71.0（老師 12-18）：跳棋、象棋（有小教室、跟狗狗下、兩人下）
    { id: 'checkers', ico: '🔴', name: '跳棋', sub: '彈珠跳到對面（有小教室）' },
    { id: 'xiangqi', ico: '🀄', name: '象棋', sub: '將死對方（有小教室）' },
    // v3.98.0（老師 12-25）：西洋棋、黑白棋（規則教室 → 技巧教室 → 練習賽 → 跟狗狗下）
    { id: 'chess', ico: '♞', name: '西洋棋', sub: '從零學會，將死國王' },
    { id: 'reversi', ico: '⚪', name: '黑白棋', sub: '夾住就翻面（有小教室）' },
    // v3.173.0（老師 2027-01-02）：早期電腦內建的經典遊戲
    { id: 'mines', ico: '💣', name: '踩地雷', sub: '經典推理遊戲（有小教室）' },
    // v3.179.0（老師 2027-01-02）：用寵物夥伴的圖案繡十字繡
    { id: 'stitch', ico: '🧵', name: '汪汪十字繡', sub: '照號碼繡出寵物（有教學）' },
    // v3.180.0（老師 2027-01-02）：把放錯的寶石搬到對的顏色
    { id: 'gem', ico: '💎', name: '汪汪寶石畫', sub: '搬寶石，排出圖案（有教學）' },
    { id: 'sudoku', ico: '🔢', name: '數獨', sub: '數字不重複' },
    { id: 'slide', ico: '🔲', name: '數字華容道', sub: '滑回 1、2、3' },
    // v3.37.1：⚖️ 槓桿天平拿掉（和 🔬 實驗室的槓桿平衡工坊重複）
    { id: 'laser', ico: '🔦', name: '雷射迷宮', sub: '光的反射打中靶心' },
    { id: 'pento', ico: '🟩', name: '五格骨牌', sub: '5 格骨牌拼滿框框' },
    { id: 'geo', ico: '📌', name: '數學釘板', sub: '橡皮筋圍圖形' },
    { id: 'marble', ico: '🎱', name: '滾珠軌道', sub: '物理：彈珠滾進杯子（25 關）' },
    { id: 'soma', ico: '🧊', name: '索瑪立方塊', sub: '3D 七巧板＋三視圖' },
    // v3.48.0：推理、心算、規劃三款
    { id: 'code', ico: '🔐', name: '密碼破解王', sub: '猜數字 1A2B、顏色密碼' },
    { id: 'm24', ico: '🎯', name: '24 點', sub: '＋－×÷ 算出 24' },
    { id: 'jam', ico: '🚗', name: '塞車大脫困', sub: '停車場、曹操華容道' },
    // v3.49.0：第二批
    { id: 'flow', ico: '🔗', name: '一筆連線', sub: '連起來、填滿每一格' },
    { id: 'bot', ico: '🤖', name: '小狗程式迷宮', sub: '排指令讓狗狗撿骨頭' },
    { id: 'word', ico: '🔤', name: '英語猜字', sub: '6 次內猜中英文單字' },
    { id: 'set', ico: '🃏', name: '找一組', sub: '都一樣或都不一樣' },
    { id: 'hanoi', ico: '🗼', name: '河內塔', sub: '大的不能壓小的' },
    // v3.54.0：第三批：音樂、畫圖、物理（老師 12-10：動態操作、物理數學、音樂、畫圖）
    { id: 'melody', ico: '🎹', name: '小狗木琴', sub: '音樂：聽旋律再敲出來' },
    { id: 'nono', ico: '🎨', name: '數字畫圖', sub: '照數字塗格子變出圖' },
    { id: 'toss', ico: '🏀', name: '拋物線投籃', sub: '物理：角度＋力量' },
    // v3.56.0：物理設計第二款（老師 12-12：類似滾珠軌道、不同類型）
    { id: 'magnet', ico: '🧲', name: '磁力彈珠', sub: '物理：同極相斥、異極相吸' },
    // v3.72.0（老師 12-18）：自己設計創意骨牌，推倒再酷炫地站回來
    { id: 'domino', ico: '🧱', name: '創意骨牌', sub: '設計機關、推倒再站回來' },
    // v3.85.0（老師 12-21）：懷念的「吐泡泡包怪物」闖關遊戲，主角小藍龍，100 關、可 2 人
    { id: 'bubble', ico: '🐲', name: '小藍龍泡泡島', sub: '吐泡泡闖關（100 關、可 2 人）' },
    // v3.86.0（老師 12-21）：3D 機關工坊（創意力學設計場）：滾珠、碰撞、音樂表演 3 個工坊＋自由創作
    { id: 'mech', ico: '⚙️', name: '機關工坊', sub: '3D 連鎖機關（19 關＋自由創作）' },
    // v3.87.0（老師 12-21）：懷念的「接水管」益智遊戲：佇列送來隨機水管，倒數放水前接好，30 關
    { id: 'pipe', ico: '💧', name: '汪汪接水管', sub: '水來之前接好水管（30 關）' },
    // 外部網站：開新分頁，沒有星星、經驗值（老師 12-05 要求）
    { id: 'quickdraw', ico: '✏️', name: '猜畫小遊戲', sub: 'Quick, Draw!（新分頁、不計獎勵）', url: 'https://quickdraw.withgoogle.com/?locale=zh_TW' }
    // v3.34.0：🪞 對稱魔法工坊搬到 🔬 互動實驗室（lab.js）
  ];
  const SUBS = { jigsaw: 'PuppyJigsaw', tangram: 'PuppyTangram', gomoku: 'PuppyGomoku', checkers: 'PuppyCheckers', xiangqi: 'PuppyXiangqi', chess: 'PuppyChess', reversi: 'PuppyReversi', mines: 'PuppyMines', stitch: 'PuppyStitch', gem: 'PuppyGem', sudoku: 'PuppySudoku', slide: 'PuppySlide', laser: 'PuppyLaser', pento: 'PuppyPento', geo: 'PuppyGeo', marble: 'PuppyMarble', soma: 'PuppySoma', code: 'PuppyCode', m24: 'Puppy24', jam: 'PuppyJam', flow: 'PuppyFlow', bot: 'PuppyBot', word: 'PuppyWord', set: 'PuppySet', hanoi: 'PuppyHanoi', melody: 'PuppyMelody', nono: 'PuppyNono', toss: 'PuppyToss', magnet: 'PuppyMagnet', domino: 'PuppyDomino', bubble: 'PuppyBubble', mech: 'PuppyMech', pipe: 'PuppyPipe' };
  // v3.52.0：正在玩的遊戲叫什麼（今天紀錄用）
  function hubName() {
    const id = Object.keys(SUBS).find(k => sub && window[SUBS[k]] === sub);
    const h = HUBS.find(x => x.id === id);
    return h ? h.name : '小遊戲';
  }
  // v3.57.0（老師 12-12）：每次題目都不一樣的遊戲（重玩一樣要動腦）：照舊每天可以領星星；其他（題目固定）只有第一次過關給星星
  const RANDOM_HUBS = ['mines', 'sudoku', 'slide', 'm24', 'code', 'set', 'word', 'gomoku', 'melody', 'checkers', 'xiangqi', 'chess', 'reversi'];
  // v3.55.0（老師 12-11）：沒輸入同步碼（訪客）只開放這幾款動腦遊戲，其他的要輸入同步碼才能玩
  const GUEST_HUBS = ['m24', 'sudoku', 'bot', 'code'];
  function isGuest() { try { const T = window.PuppyPlaytime; return !!(T && T.guest && T.guest()); } catch (e) { return false; } }
  function hubOpen(id) { return !isGuest() || GUEST_HUBS.indexOf(id) >= 0; }
  function subMod(id) { return SUBS[id] ? window[SUBS[id]] || null : null; }
  function hubHtml() {
    const list = HUBS.filter(h => h.id === 'cube' || h.url || subMod(h.id));
    if (list.length < 2) return '';
    // h.url：外部網站，用連結開新分頁（不進遊戲、不給獎勵）
    const g = isGuest();
    if (g) list.sort((a, b) => (hubOpen(b.id) ? 1 : 0) - (hubOpen(a.id) ? 1 : 0));   // 訪客：開放的排前面
    const note = g ? `<p class="pz-guest-note">🔑 還沒輸入同步碼，只能玩 ${GUEST_HUBS.map(id => { const h = HUBS.find(x => x.id === id); return h ? h.ico + ' ' + h.name : ''; }).filter(Boolean).join('、')}。到「同步碼」那一頁登入，全部遊戲都可以玩！</p>` : '';
    return note + `<div class="pz-hub">${window.PuppyVisit ? window.PuppyVisit.fairTile() + window.PuppyVisit.tile() : ''}${list.map(h => !hubOpen(h.id)
      ? `<button class="pz-hub-btn pz-hub-lock" data-hub-lock="${h.id}" title="輸入同步碼才能玩"><span class="pz-hub-ico">🔒</span><b>${h.name}</b><small>輸入同步碼才能玩</small></button>`
      : h.url
      ? `<a class="pz-hub-btn pz-hub-ext" href="${h.url}" target="_blank" rel="noopener noreferrer"><span class="pz-hub-ico">${h.ico}</span><b>${h.name} ↗</b><small>${h.sub}</small></a>`
      : `<button class="pz-hub-btn${hub === h.id ? ' on' : ''}" data-hub="${h.id}"><span class="pz-hub-ico">${h.ico}</span><b>${h.name}</b><small>${h.sub}</small></button>`).join('')}</div>`;
  }

  function playHtml() {
    const g = game, lv = g.lv;
    const title = lv ? `${esc(lv.name)}（${esc(lv.desc)}）` : `${g.n}×${g.n} 自由練習`;
    return `
      <div class="card-box pz-play">
        <div class="pz-top">
          <b class="pz-title">${title}</b>
          <span class="pz-stat">⏱ <span id="pzTime">0 秒</span></span>
          <span class="pz-stat">🔄 <span id="pzMoves">0</span> 步</span>
          <button class="btn btn-soft pz-quit" id="pzQuit">🏠 回益智選單</button>
        </div>
        <div class="pz-msg" id="pzMsg"></div>
        <div class="pz-stage" id="pzStage"><div class="pz-cube" id="pzCube"></div></div>
        <div class="pz-tools">
          <button class="btn btn-soft" id="pzLeft" title="整顆往左轉">⟲ 左轉</button>
          <button class="btn btn-soft" id="pzFlip" title="翻過來看底面">⇅ 翻面</button>
          <button class="btn btn-soft" id="pzRight" title="整顆往右轉">右轉 ⟳</button>
          <button class="btn btn-soft" id="pzUndo" title="退回上一步">↶ 退一步</button>
          ${lv ? window.PuppyAnswer.btn('pzAns', '📖 解答示範') : '<button class="btn btn-orange" id="pzMix">🔀 打亂</button><button class="btn btn-soft" id="pzReset">✨ 還原</button>'}
        </div>
        <p class="section-sub pz-tip">👆 <b>拖方塊上的色塊</b>：轉那一層　｜　👆 <b>拖方塊旁邊的空白處</b>：轉整顆方塊看其他面</p>
        <div class="pz-result" id="pzResult" hidden></div>
      </div>`;
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    return sec >= 60 ? `${Math.floor(sec / 60)} 分 ${sec % 60} 秒` : `${sec} 秒`;
  }

  function render() {
    if (!pane) return;
    stopDrag();
    document.body.classList.toggle('pz-playing', (view === 'play' && !!game) || (view === 'sub' && !!sub));   // 手機上玩的時候先收起狗狗那一欄
    if (view === 'sub' && sub) {
      sub.render();
    } else if (view === 'play' && game) {
      pane.innerHTML = playHtml();
      buildScene();
      bindPlay();
      paintStats();
      if (game.solved && game.result) showResult();
    } else {
      view = 'home';
      els = null;
      if (timeOut()) {
        // v3.39.0：今天的益智遊戲時間用完了 → 休息卡（去學習區賺時間）
        const vt = window.PuppyVisit ? window.PuppyVisit.tile() : '';   // v3.119.0：寵物作客有自己的每日時間，益智時間用完也可以去
        pane.innerHTML = PT().lockHtml() + (vt ? `<div class="pz-hub">${vt}</div>` : '');
        PT().bindLock(pane);
        pane.querySelectorAll('[data-room]').forEach(b => b.addEventListener('click', () => { const [id, k] = b.dataset.room.split(','); hub = id; subMod(id).learn(+k); }));
        try { if (api && api.focus) api.focus(); } catch (e) { /* 忽略 */ }
        return;
      }
      if (!hubOpen(hub)) hub = GUEST_HUBS.find(id => subMod(id)) || hub;   // v3.55.0：訪客停在沒開放的遊戲 → 換到開放的
      pane.innerHTML = homeHtml();
      pane.querySelectorAll('[data-lv]').forEach(b => b.addEventListener('click', () => startLevel(b.dataset.lv)));
      pane.querySelectorAll('[data-practice]').forEach(b => b.addEventListener('click', () => startPractice(+b.dataset.practice)));
      pane.querySelectorAll('[data-hub]').forEach(b => b.addEventListener('click', () => {
        hub = b.dataset.hub;
        try { localStorage.setItem('puppy_puzzle_hub', hub); } catch (e) { /* 忽略 */ }
        render();
      }));
      pane.querySelectorAll('[data-hub-lock]').forEach(b => b.addEventListener('click', () => {
        try { if (api && api.petSay) api.petSay('🔑 這個遊戲要到「同步碼」那一頁登入才能玩喔！'); } catch (e) { /* 忽略 */ }
      }));
      const sh = pane.querySelector('#pzSubHome'), m = subMod(hub);
      if (sh && m) m.home(sh);
      // v3.113.0：跳棋、象棋、西洋棋首頁：戰車與城堡的解鎖進度
      const hc = sh && api && api.hubCard ? api.hubCard(hub) : '';
      if (hc) { sh.insertAdjacentHTML('afterend', hc); api.hubCardDraw(pane); }
    }
    try { if (api && api.focus) api.focus(); } catch (e) { /* 忽略 */ }
  }

  // ── 3D 場景 ──
  function buildScene() {
    const stage = pane.querySelector('#pzStage'), cubeEl = pane.querySelector('#pzCube');
    if (!stage || !cubeEl) return;
    const size = cubeSizePx(), n = game.n, s = size / n, h = s / 2;
    stage.style.height = Math.round(size * 1.75) + 'px';
    stage.style.perspective = Math.round(size * 4.2) + 'px';
    const cubieEls = game.cube.cubies.map((c, ci) => {
      const el = document.createElement('div');
      el.className = 'pz-cubie';
      el.style.width = el.style.height = s + 'px';
      el.style.left = el.style.top = (-h) + 'px';
      el.innerHTML = FACES.map((f, i) => {
        const tf = `${FACE_TF[i]} translateZ(${h}px)`;
        return c.col[i] >= 0
          ? `<div class="pz-face" style="transform:${tf}"><div class="pz-st" data-c="${ci}" data-f="${i}" style="background:${COLORS[c.col[i]]}"></div></div>`
          : `<div class="pz-face" style="transform:${tf}"></div>`;
      }).join('');
      cubeEl.appendChild(el);
      return el;
    });
    els = { stage, cube: cubeEl, cubieEls, s };
    paintView();
    paintAll();
  }
  function cubieTf(c, s) {
    const M = c.M, k = s / 2;
    return `matrix3d(${M[0][0]},${M[1][0]},${M[2][0]},0,${M[0][1]},${M[1][1]},${M[2][1]},0,${M[0][2]},${M[1][2]},${M[2][2]},0,${c.p[0] * k},${c.p[1] * k},${c.p[2] * k},1)`;
  }
  function paintAll() {
    if (!els) return;
    game.cube.cubies.forEach((c, i) => { els.cubieEls[i].style.transform = cubieTf(c, els.s); });
  }
  function paintLayer(axis, layer, deg) {
    if (!els || !game) return;
    game.cube.cubies.forEach((c, i) => {
      if (c.p[axis] !== layer) return;
      els.cubieEls[i].style.transform = `rotate${AX[axis]}(${deg}deg) ${cubieTf(c, els.s)}`;
    });
  }
  const T3 = m => m[0].map((_, i) => m.map(r => r[i]));
  const rotX = d => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
  const rotY = d => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
  const viewOf = (x, y) => mulMM(rotX(x), rotY(y));
  VM = viewOf(-28, -38);
  // 現在是方塊的哪一面朝上：傳回 S（把方塊擺正的 90 度整數轉法），VM × S 的反轉 = 往前後斜 a 度、往左右轉 b 度
  function upright(V) {
    let k = 0; [1, 2].forEach(i => { if (Math.abs(V[1][i]) > Math.abs(V[1][k])) k = i; });
    const y = [0, 0, 0], x = [0, 0, 0]; y[k] = V[1][k] < 0 ? -1 : 1; x[(k + 1) % 3] = 1;
    const S = [x, y, cross(x, y)], W = mulMM(V, T3(S));
    return { S, a: Math.atan2(W[2][1], W[1][1]) * 180 / Math.PI, b: Math.atan2(W[0][2], W[0][0]) * 180 / Math.PI };
  }
  function paintView() { if (els) { const V = VM; els.cube.style.transform = `matrix3d(${[0, 1, 2].map(c => [0, 1, 2].map(r => V[r][c].toFixed(5)).join(',') + ',0').join(',')},0,0,0,1)`; } }
  function paintStats() {
    if (!pane || !game) return;
    const m = pane.querySelector('#pzMoves'); if (m) m.textContent = game.moves;
    const t = pane.querySelector('#pzTime');
    if (t) t.textContent = game.started ? fmtTime(((game.endAt || Date.now()) - game.started) / 1000) : '0 秒';
    const u = pane.querySelector('#pzUndo'); if (u) u.disabled = !game.undo.length || game.solved || game.scrambling;
  }
  function say(msg, kind) {
    const el = pane && pane.querySelector('#pzMsg');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'pz-msg' + (kind ? ' ' + kind : '');
  }

  // ── 動畫 ──
  function animate(from, to, ms, step, done) {
    if (ms <= 0 || from === to) { step(to); done(); return; }
    const t0 = performance.now();
    busy = true;
    const tick = now => {
      const k = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      step(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(tick);
      else { busy = false; done(); }
    };
    requestAnimationFrame(tick);
  }
  // 轉一層（含動畫），轉完更新模型
  function doTurn(axis, layer, q, fromDeg, ms, done) {
    const g0 = game;
    animate(fromDeg || 0, q * 90, ms, deg => paintLayer(axis, layer, deg), () => {
      if (!g0 || game !== g0) return;   // v3.39.0：動畫中途被「時間用完」關掉了
      turn(game.cube, axis, layer, q);
      paintAll();
      if (done) done();
    });
  }

  // ── 開始遊戲 ──
  // v3.39.0：⏰ 每日遊戲時間用完（而且不是「玩完這一局」的寬限）就不能開新的一局
  const PT = () => window.PuppyPlaytime || null;
  // v3.100.0（老師 12-25）：棋類小教室不扣時間；時間用完也可以進去學
  function isFree() { return view === 'sub' && !!sub && !!sub.isFree && sub.isFree(); }
  const rooms = () => HUBS.filter(h => hubOpen(h.id) && subMod(h.id) && subMod(h.id).learn).map(h => ({ id: h.id, ico: h.ico, name: h.name, list: subMod(h.id).ROOMS }));
  const ptPaint = () => { const t = PT(); if (t && t.refresh) t.refresh(); };
  function timeOut() { const t = PT(); return !!(t && t.locked() && !t.isGrace()); }
  function newGame(lv, n) {
    if (timeOut()) { view = 'home'; game = null; render(); return; }
    game = { lv, n, cube: makeCube(n), moves: 0, undo: [], all: [], started: 0, endAt: 0, scrambling: false, solved: false, result: null };
    answerPeeked = false; window.PuppyAnswer.close();   // v3.74.0
    VM = viewOf(-28, -38);
    view = 'play';
    render();
    try { if (pane.getBoundingClientRect().top < 0) pane.scrollIntoView({ block: 'start' }); } catch (e) { /* 忽略 */ }
  }
  function startLevel(id) {
    const lv = BY_ID[id];
    if (!lv) return;
    tryLv(lv.id);
    newGame(lv, lv.n);
    scramble(lv.steps);
  }
  function startPractice(n) {
    newGame(null, [2, 3, 4].includes(n) ? n : 3);
    say('自由練習：隨便轉轉看，按「🔀 打亂」來挑戰自己。這裡沒有獎勵。', '');
  }
  function scramble(steps) {
    const g = game;
    const list = scrambleMoves(g.n, steps);
    g.mix = list;                                     // 記下打亂的步驟（自動測試用；v3.74.0 解答也用它）
    g.moves = 0; g.undo = []; g.all = []; g.started = 0; g.endAt = 0; g.solved = false; g.result = null;
    const res = pane && pane.querySelector('#pzResult'); if (res) res.hidden = true;
    if (steps && steps <= SHOW_STEPS_MAX && els) {
      g.scrambling = true;
      say(`👀 看清楚！方塊要被打亂 ${steps} 步……`, 'warn');
      let i = 0;
      const next = () => {
        if (game !== g || !els) return;
        if (i >= list.length) {
          g.scrambling = false;
          if (isSolved(g.cube)) { scramble(steps); return; }      // 剛好轉回原狀：重來
          say(`換你了！把方塊轉回六面同色。小撇步：倒著轉回去！`, '');
          paintStats();
          return;
        }
        const [a, l, q] = list[i++];
        setTimeout(() => doTurn(a, l, q, 0, 420, next), 180);
      };
      paintStats();
      next();
    } else {
      list.forEach(([a, l, q]) => turn(g.cube, a, l, q));
      if (isSolved(g.cube)) { scramble(steps); return; }
      paintAll();
      say(g.lv ? '方塊打亂好了！轉回六面同色就過關。第一次轉動時開始計時。' : '打亂好了，加油！', '');
      paintStats();
    }
  }

  // 學生轉了一步之後
  function afterMove(axis, layer, q, isUndo) {
    const g = game;
    if (!g.started) g.started = Date.now();
    g.moves += 1;
    if (!isUndo) { g.undo.push([axis, layer, q]); if (g.undo.length > 200) g.undo.shift(); if (g.all) g.all.push([axis, layer, q]); }
    paintStats();
    if (!isSolved(g.cube)) return;
    g.solved = true;
    g.endAt = Date.now();
    paintStats();
    const sec = Math.max(1, Math.round((g.endAt - g.started) / 1000));
    if (g.lv && answerPeeked) {   // v3.74.0：看過解答 → 不給獎勵、不記紀錄
      g.result = { sec, moves: g.moves, stars: 0, xp: 0, peek: true, note: '📖 這一局看過解答，所以沒有星星和經驗值。下次自己挑戰看看！' };
    } else if (g.lv) {
      const r = reward(g.lv, sec, g.moves);
      g.result = Object.assign({ sec, moves: g.moves }, r);
      api.save();
      if (r.stars > 0 || r.xp > 0) api.award(r.xp, r.stars, 'puzzle', `益智挑戰：${g.lv.name}過關`, `益智挑戰／魔術方塊／${g.lv.name}`);
      else if (api.petSay) api.petSay(`🎉 ${g.lv.name}過關！用了 ${fmtTime(sec)}、${g.moves} 步。`);
    } else {
      g.result = { sec, moves: g.moves, practice: true };
    }
    celebrate();
    showResult();
  }
  function celebrate() {
    if (!els) return;
    const V0 = VM, S = upright(V0).S;
    animate(0, 360, 900, d => { VM = mulMM(V0, mulMM(T3(S), mulMM(rotY(d), S))); paintView(); }, () => { VM = V0; paintView(); });
  }
  function showResult() {
    const box = pane && pane.querySelector('#pzResult');
    const g = game, r = g && g.result;
    if (!box || !r) return;
    box.hidden = false;
    box.innerHTML = `
      <div class="pz-win">🎉 六面同色，過關了！</div>
      <div class="ty-result-grid">
        <div><b>${fmtTime(r.sec)}</b><span>用時${r.newBest ? '（新紀錄！）' : ''}</span></div>
        <div><b>${r.moves}</b><span>步數</span></div>
        ${r.practice ? '' : `<div><b>${r.stars ? '+' + r.stars + '⭐' : '—'}</b><span>星星</span></div><div><b>${r.xp ? '+' + r.xp : '—'}</b><span>經驗值</span></div>`}
      </div>
      ${r.note ? `<p class="ty-note">${esc(r.note)}</p>` : ''}
      ${r.practice ? '<p class="section-sub">練習模式沒有獎勵。到「益智挑戰」選一關正式挑戰吧！</p>' : ''}
      <div class="pz-result-btns">
        <button class="btn btn-soft pz-quit" id="pzHome">🏠 回益智選單</button>
        ${g.lv ? '<button class="btn btn-orange" id="pzAgain">🔁 再挑戰一次</button>' : '<button class="btn btn-orange" id="pzMix2">🔀 再打亂一次</button>'}
      </div>`;
    const on = (sel, fn) => { const el = box.querySelector(sel); if (el) el.addEventListener('click', fn); };
    on('#pzHome', () => { game = null; view = 'home'; render(); });
    on('#pzAgain', () => startLevel(g.lv.id));
    on('#pzMix2', () => scramble(0));
    say('', '');
  }

  // ── 操作：按鈕 ──
  // 按鈕：轉過去的同時把方塊擺正（go 收到現在的斜度 a、左右角度 b，回傳要去的角度）
  function spinView(go) {
    if (busy || !els) return;
    const V0 = VM, u = upright(V0), [a, b] = go(u.a, u.b), V1 = mulMM(viewOf(a, b), u.S);
    // 先歪著的部分（V0 和擺正後的差）慢慢收掉，再加上要轉的角度
    const R = mulMM(V0, T3(mulMM(viewOf(u.a, u.b), u.S)));
    const c = Math.max(-1, Math.min(1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2)), w = Math.acos(c), sn = Math.sin(w);
    const ax = sn > 1e-4 ? [R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]].map(v => v / (2 * sn)) : null;
    const part = k => {
      if (!ax) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      const t = w * (1 - k), C = Math.cos(t), D = Math.sin(t), [x, y, z] = ax, m = 1 - C;
      return [[C + x * x * m, x * y * m - z * D, x * z * m + y * D], [y * x * m + z * D, C + y * y * m, y * z * m - x * D], [z * x * m - y * D, z * y * m + x * D, C + z * z * m]];
    };
    animate(0, 1, 320, k => { VM = mulMM(part(k), mulMM(viewOf(u.a + (a - u.a) * k, u.b + (b - u.b) * k), u.S)); paintView(); }, () => { VM = V1; paintView(); });
  }
  function bindPlay() {
    const on = (sel, fn) => { const el = pane.querySelector(sel); if (el) el.addEventListener('click', fn); };
    on('#pzQuit', async () => {
      if (game && game.lv && game.moves && !game.solved && !await PuppyAsk('要放棄這一關嗎？這次不會記錄。')) return;
      game = null; view = 'home'; render();
    });
    on('#pzLeft', () => spinView((a, b) => [a, b - 90]));
    on('#pzRight', () => spinView((a, b) => [a, b + 90]));
    on('#pzFlip', () => spinView((a, b) => [a < 0 ? 28 : -28, b]));   // 從上面看 ↔ 從下面看
    on('#pzUndo', () => {
      const g = game;
      if (busy || !g || g.solved || g.scrambling || !g.undo.length) return;
      const [a, l, q] = g.undo.pop();
      if (g.all) g.all.pop();
      doTurn(a, l, -q, 0, 220, () => afterMove(a, l, -q, true));
    });
    // v3.74.0：📖 解答示範：把「打亂的步驟＋你轉過的步驟」倒著一步一步轉回去
    on('#pzAns', async () => {
      const g = game;
      if (busy || !g || !g.lv || g.solved || g.scrambling || !g.mix) return;
      if (!await PuppyAsk('要看解答示範嗎？方塊會自己一步一步倒著轉回去（這一局就不給星星了）。') || game !== g) return;
      answerPeeked = true;
      const seq = g.mix.concat(g.all || []).reverse().map(([a, l, q]) => [a, l, q === 2 ? 2 : -q]);
      g.scrambling = true;
      let i = 0;
      const next = () => {
        if (game !== g || !els) return;
        if (i >= seq.length || g.solved) { g.scrambling = false; paintStats(); return; }
        const [a, l, q] = seq[i++];
        say(`📖 解答示範：第 ${i} / ${seq.length} 步（把打亂的步驟倒著轉回去）`, 'warn');
        setTimeout(() => doTurn(a, l, q, 0, 380, () => { g.scrambling = i < seq.length; afterMove(a, l, q, true); next(); }), 120);
      };
      next();
    });
    on('#pzMix', () => { if (!busy && game && !game.scrambling) scramble(0); });
    on('#pzReset', () => {
      if (busy || !game || game.scrambling) return;
      game.cube = makeCube(game.n); game.moves = 0; game.undo = []; game.started = 0; game.endAt = 0; game.solved = false; game.result = null;
      render();
      say('還原好了。', '');
    });
    const stage = els && els.stage;
    if (!stage) return;
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('lostpointercapture', onUp);
  }

  // ── 操作：拖曳 ──
  // 視角矩陣：畫方塊和判斷「往哪邊拖」用同一個
  function viewMatrix() { return VM; }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // 拖貼紙時，決定轉哪一個軸、哪一層、哪個方向
  function pickTurn(ci, fi, dx, dy) {
    const c = game.cube.cubies[ci];
    const nw = mulMV(c.M, FACES[fi]);
    const center = [0, 1, 2].map(k => c.p[k] / 2 + nw[k] * 0.5);   // 貼紙中心（單位：一個小方塊）
    const V = viewMatrix();
    const len = Math.hypot(dx, dy) || 1;
    let best = null;
    [0, 1, 2].forEach(axis => {
      if (nw[axis] !== 0) return;                       // 不能繞著貼紙朝外的方向轉
      const e = [0, 0, 0]; e[axis] = 1;
      const v = mulMV(V, cross(e, center));            // 轉動時貼紙在螢幕上的移動方向
      const vl = Math.hypot(v[0], v[1]);
      if (vl < 1e-6) return;
      const dot = (dx * v[0] + dy * v[1]) / (vl * len);
      if (!best || Math.abs(dot) > Math.abs(best.dot)) best = { axis, layer: c.p[axis], dot, vx: v[0] / vl, vy: v[1] / vl, vl };
    });
    return best;
  }
  function onDown(ev) {
    if (drag || busy || !game || game.scrambling) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    const st = ev.target.closest && ev.target.closest('.pz-st');
    drag = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, mode: st && !game.solved ? 'sticker' : 'view', ci: st ? +st.dataset.c : -1, fi: st ? +st.dataset.f : -1, V0: VM, S: upright(VM).S, turn: null, deg: 0 };
    try { els.stage.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
    ev.preventDefault();
  }
  function onMove(ev) {
    if (!drag || ev.pointerId !== drag.id || !els) return;
    const dx = ev.clientX - drag.x0, dy = ev.clientY - drag.y0;
    if (drag.mode === 'view') {
      VM = mulMM(rotX(-dy * 0.5), mulMM(drag.V0, mulMM(T3(drag.S), mulMM(rotY(dx * 0.5), drag.S))));   // 左右拖＝繞著現在最直的那根軸轉；上下拖不設限
      paintView();
      return;
    }
    if (!drag.turn) {
      if (Math.hypot(dx, dy) < 8) return;
      drag.turn = pickTurn(drag.ci, drag.fi, dx, dy);
      if (!drag.turn) { drag.mode = 'view'; return; }
    }
    const t = drag.turn;
    const px = Math.max(t.vl, 0.7) * els.s;            // 轉 1 弧度大約要拖多少像素
    // 斜斜拖（例如在斜看的頂面上直直往下拖）時，拖的方向跟轉動方向不太一致，放大一點才不會「拖了沒反應」
    const boost = 1 / Math.max(Math.abs(t.dot), 0.5);
    drag.deg = Math.max(-200, Math.min(200, (dx * t.vx + dy * t.vy) * boost / px * 180 / Math.PI));
    paintLayer(t.axis, t.layer, drag.deg);
  }
  function onUp(ev) {
    if (!drag || (ev && ev.pointerId !== undefined && ev.pointerId !== drag.id)) return;
    const d = drag;
    drag = null;
    try { els && els.stage.releasePointerCapture(d.id); } catch (e) { /* 忽略 */ }
    if (d.mode !== 'sticker' || !d.turn || !game) return;
    const a = Math.abs(d.deg);
    const q = (a < 28 ? 0 : a < 135 ? 1 : 2) * (d.deg < 0 ? -1 : 1);   // 轉超過 28 度就算一步，放開自動對齊
    const t = d.turn;
    if (!q) { animate(d.deg, 0, 120, deg => paintLayer(t.axis, t.layer, deg), () => paintAll()); return; }
    const from = d.deg;
    animate(from, q * 90, 140, deg => paintLayer(t.axis, t.layer, deg), () => {
      turn(game.cube, t.axis, t.layer, q);
      paintAll();
      afterMove(t.axis, t.layer, q, false);
    });
  }
  function stopDrag() { drag = null; }

  // v3.39.0：⏰ 每日遊戲時間用完 → 結束目前畫面，回到首頁（首頁會顯示休息卡）
  function stopAll() {
    stopDrag();
    if (sub && sub.hide) { try { sub.hide(); } catch (e) { /* 忽略 */ } }
    sub = null; game = null; view = 'home'; busy = false; els = null;
    if (pane && pane.getClientRects().length) render();
    else document.body.classList.remove('pz-playing');
  }

  const ctx = {
    get pane() { return pane; },
    esc, fmtTime,
    // 過關：照關卡（id、name、stars、xp、per）算獎勵、存檔、給星星，回傳結果
    grant(lv, sec, moves) {
      const id = Object.keys(SUBS).find(k => sub && window[SUBS[k]] === sub);
      if (answerPeeked) {   // v3.74.0：看過解答 → 不給獎勵、不記紀錄
        const r0 = { stars: 0, xp: 0, newBest: false, peek: true, note: '📖 這一局看過解答，所以沒有星星和經驗值。下次自己挑戰看看！' };
        if (api.petSay) api.petSay(`🎉 照著解答完成「${lv.name}」！下次自己試試看。`);
        return r0;
      }
      const r = reward(lv, sec, moves, !!id && RANDOM_HUBS.indexOf(id) < 0);
      api.save();
      if (r.stars > 0 || r.xp > 0) api.award(r.xp, r.stars, 'puzzle', `益智挑戰：${lv.name}`, `益智挑戰／${hubName()}／${lv.name}`);
      else if (api.petSay) api.petSay(`🎉 ${lv.name}過關！`);
      if (api.won) api.won();
      return r;
    },
    data, save() { api.save(); },   // v3.179.0：十字繡繡到一半要存
    dayLeft(lv) { const d = today(); return Math.max(0, lv.per - ((d.wins && d.wins[lv.id]) || 0)); },
    wins(id) { return data().wins[id] || 0; },
    best(id) { return data().best[id] || 0; },
    freeTag: '<span class="free-tag">⏰ 不扣時間</span>',
    freeNote: '<div class="free-note">📗 <b>小教室不扣遊戲時間</b>，可以慢慢學、學很多次！今天的時間用完了也能進來。<small>（練習賽和比賽才會開始計時）</small></div>',
    enter(mod, id, free) {
      tryLv(id);              // v3.78.0：id＝關卡代號（練習、自由玩不給）
      answerPeeked = false;   // v3.74.0：每開一局重新計算有沒有看解答
      window.PuppyAnswer.close();
      // v3.39.0：時間用完還開新的一局 → 馬上回到休息卡（子遊戲會先畫出來，下一瞬間換掉）
      if (!free && timeOut()) { setTimeout(() => { if (timeOut() && !isFree()) stopAll(); }, 0); }
      sub = mod; view = 'sub';
      document.body.classList.add('pz-playing');
      ptPaint();
      try { if (pane.getBoundingClientRect().top < 0) pane.scrollIntoView({ block: 'start' }); } catch (e) { /* 忽略 */ }
    },
    back() { sub = null; view = 'home'; render(); ptPaint(); },
    focus() { try { if (api && api.focus) api.focus(); } catch (e) { /* 忽略 */ } },
    petSay(msg) { try { if (api && api.petSay) api.petSay(msg); } catch (e) { /* 忽略 */ } }
  };

  window.PuppyPuzzle = {
    isPlaying() { return (view === 'play' && !!game && !game.solved) || (view === 'sub' && !!sub && !!sub.isPlaying()); },
    mount(el, hooks) {
      pane = el; api = hooks;
      Object.keys(SUBS).forEach(k => { const m = subMod(k); if (m && m.attach) m.attach(ctx); });
      if (!ticker) ticker = setInterval(() => { if (view === 'play' && game && game.started && !game.solved && pane && pane.getClientRects().length) paintStats(); }, 500);
      window.addEventListener('resize', () => {
        clearTimeout(resizeT);
        resizeT = setTimeout(() => { if (view === 'play' && game && pane && pane.getClientRects().length && !busy && !drag) { const res = game.result; render(); if (res) showResult(); } }, 200);
      });
    },
    canResume() { return view === 'sub' && !!sub && !!sub.saves && !!sub.isPlaying(); },   // v3.180.0：玩到一半會存進度的遊戲
    show() { render(); },
    stop() { stopAll(); },
    atHome() { return view === 'home'; },
    isFree, rooms,
    hide() { stopDrag(); if (sub && sub.hide) sub.hide(); document.body.classList.remove('pz-playing'); },
    LEVELS,
    ctx,
    GUEST_HUBS, hubOpen, RANDOM_HUBS,
    _t: { tryLv, setHub: h => { hub = h; }, sub: () => sub, hubName, setSub: m => { sub = m; }, makeCube, turn, isSolved, scrambleMoves, reward, repeatLeft, REPEAT_STAR_CAP, data, today, BY_ID, DAY_XP_CAP, pickTurn, startLevel, startPractice, game: () => game, view: () => view, afterMove, rotM, faceIndex, mulMV, setView: (x, y) => { VM = viewOf(x, y); paintView(); }, vm: () => VM, upright }
  };
})();
