// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室：⚖️ 槓桿平衡工坊（v3.34.0，國小六年級「簡單機械」）
// 槓桿尺左右各 6 格、中間是支點；把 10g／20g／50g 砝碼拖到刻度上的掛勾。
// 平衡原理只用「重量 × 格數」：左邊加起來＝右邊加起來就平衡（程式裡 T＝Σ 重量×位置，右邊位置是正、左邊是負，T＝0 才平衡）。
// 不平衡時重的那邊往下沉，差越多傾斜越大，最多 12 度（像教室裡支點孔在中心上方一點點的實驗槓桿）。
// 任務挑戰：先「平衡鎖定」扶住，掛好再按「放手測試」；一次就成功 3 星、第二次 2 星、之後 1 星。
(function () {
  'use strict';

  const W = 800, H = 530;
  const P = { x: 400, y: 170 };          // 支點
  const U = 52;                          // 一格幾點
  const HALF = 360;                      // 尺的半長
  const MAX_DEG = 12;
  const STACK_MAX = 4;                   // 一個掛勾最多掛幾個
  const SIZES = { 10: [38, 24], 20: [44, 30], 50: [50, 38], box: [52, 44] };
  const COLORS = { 10: '#90a4ae', 20: '#7986cb', 50: '#ef6c00' };

  // ── 任務（answer：給自動測試驗算用的一組正確掛法 [位置, 重量]） ──
  const TASKS = [
    { id: 'lbL1', ico: '1️⃣', short: '左 4 右 2', desc: '右邊第 2 格要掛幾個？', xp: 5,
      text: '左邊<b>第 4 格</b>掛了 1 個 10g 砝碼。請在右邊<b>第 2 格</b>掛 10g 砝碼，讓槓桿平衡。要掛幾個呢？',
      fixed: [[-4, 10]], pal: { 10: 6 }, allow: [2], answer: [[2, 10], [2, 10]],
      learn: '右邊離支點比較近（第 2 格），要用 <b>2 倍的重量</b>才平衡：10g×4 格＝20g×2 格＝40。<br>出力的地方離支點越近，就要用越多力氣，這叫做<b>費力</b>。' },
    { id: 'lbL2', ico: '2️⃣', short: '只用一個 20g', desc: '找出 20g 要掛哪一格', xp: 5,
      text: '左邊<b>第 2 格</b>掛了 2 個 20g 砝碼（不能移動）。你只有 <b>1 個 20g 砝碼</b>，要掛在右邊第幾格才會平衡？',
      fixed: [[-2, 20], [-2, 20]], pal: { 20: 1 }, allow: [1, 2, 3, 4, 5, 6], answer: [[4, 20]],
      learn: '左邊 40g×2 格＝80；右邊只有 20g，要放到 <b>第 4 格</b>：20×4＝80。重量少一半，距離就要多一倍。' },
    { id: 'lbL3', ico: '3️⃣', short: '省力大力士', desc: '用 10g 舉起 50g 西瓜', xp: 6,
      text: '左邊<b>第 1 格</b>掛著 50g 的大西瓜 🍉。你只有 <b>1 個 10g 砝碼</b>，能讓槓桿平衡嗎？',
      fixed: [[-1, 50, '🍉']], pal: { 10: 1 }, allow: [1, 2, 3, 4, 5, 6], answer: [[5, 10]],
      learn: '10g 放在<b>第 5 格</b>：10×5＝50×1。出力的地方離支點越遠，用很小的力就能舉起重物，這叫做<b>省力</b>。開罐器、剪刀柄做得長，就是這個道理！' },
    { id: 'lbL4', ico: '🎁', short: '神秘禮物盒', desc: '用砝碼量出禮物有多重', xp: 8,
      text: '左邊<b>第 3 格</b>掛著一個看不出重量的禮物盒。先用砝碼讓槓桿平衡，再算算看：禮物盒有幾公克？',
      fixed: [[-3, 'box']], pal: { 10: 6, 20: 6, 50: 3 }, allow: [1, 2, 3, 4, 5, 6], mystery: [20, 30, 40],
      learn: '平衡時：禮物盒重量 × 3 格 ＝ 右邊「重量×格數」的總和。把右邊算出來再除以 3，就知道禮物盒有多重。槓桿也可以當<b>秤</b>來用喔！' },
    { id: 'lbL5', ico: '5️⃣', short: '三個砝碼大師', desc: '剛好用 3 個砝碼平衡', xp: 8,
      text: '左邊掛了 20g（第 3 格）和 10g（第 5 格）。請在右邊<b>剛好用 3 個砝碼</b>讓槓桿平衡！',
      fixed: [[-3, 20], [-5, 10]], pal: { 10: 6, 20: 6, 50: 3 }, allow: [1, 2, 3, 4, 5, 6], count: 3, answer: [[1, 50], [2, 20], [2, 10]],
      learn: '左邊 20×3＋10×5＝110。右邊有很多種掛法，例如 50×1＋20×2＋10×2＝110。只要兩邊的「重量×格數」加起來一樣，就會平衡！' }
  ];
  const LEVELS = TASKS.map(t => ({ id: t.id, name: `槓桿・${t.short}`, short: t.short, desc: t.desc, stars: 3, xp: t.xp, per: 1 }));

  // ── 物理 ──
  // items：[{ uid, pos（-6～-1、1～6）, g（10／20／50，禮物盒是真正重量）, box, fixed, ico }]
  function torque(items) { return items.reduce((s, it) => s + it.g * it.pos, 0); }
  function sideSum(items, sign) { return items.filter(it => Math.sign(it.pos) === sign).reduce((s, it) => s + it.g * Math.abs(it.pos), 0); }
  // 停下來的角度（度）：差越多越斜，最多 MAX_DEG
  function eqDeg(T) { return Math.max(-MAX_DEG, Math.min(MAX_DEG, Math.atan(T * 0.0052) * 180 / Math.PI)); }
  function hookAt(pos, deg) {
    const a = deg * Math.PI / 180, lx = pos * U, ly = 11;
    return { x: P.x + lx * Math.cos(a) - ly * Math.sin(a), y: P.y + lx * Math.sin(a) + ly * Math.cos(a) };
  }

  // ════════════════════════════════════════════════════════════════════
  let ctx = null, view = null, S = null, raf = 0, uid = 1;
  const OPT = { num: true, wt: true, lock: false, level: true, tq: false };
  try { Object.assign(OPT, JSON.parse(localStorage.getItem('puppy_lab_lever_opt') || '{}')); } catch (e) { /* 忽略 */ }
  const saveOpt = () => { try { localStorage.setItem('puppy_lab_lever_opt', JSON.stringify(OPT)); } catch (e) { /* 忽略 */ } };
  function bests() { try { return JSON.parse(localStorage.getItem('puppy_lab_best') || '{}') || {}; } catch (e) { return {}; } }
  function setBest(id, n) { try { const b = bests(); if (!b[id] || n > b[id]) { b[id] = n; localStorage.setItem('puppy_lab_best', JSON.stringify(b)); } } catch (e) { /* 忽略 */ } }
  const $ = s => ctx.pane.querySelector(s);

  function newScene(task) {
    const s = { task, items: [], deg: 0, vel: 0, locked: task ? true : OPT.lock, tries: 0, drag: null, done: false, phase: 'build', t0: Date.now(), msg: '', mcls: '' };
    if (task) {
      const mg = task.mystery ? task.mystery[Math.floor(Math.random() * task.mystery.length)] : 0;
      task.fixed.forEach(f => s.items.push(f[1] === 'box' ? { uid: uid++, pos: f[0], g: mg, box: true, fixed: true } : { uid: uid++, pos: f[0], g: f[1], fixed: true, ico: f[2] || '' }));
      s.mg = mg;
      s.left = Object.assign({}, task.pal);
    }
    return s;
  }

  // ── SVG ──
  function blockSvg(it, cx, top, ghost) {
    const [w, h] = SIZES[it.box ? 'box' : it.g];
    const x = cx - w / 2, op = ghost ? ' opacity=".8"' : '';
    const drag = !it.fixed && !ghost && it.uid ? ` data-drag="item:${it.uid}" style="cursor:grab"` : '';
    if (it.box) {
      return `<g${drag}${op}><rect x="${x}" y="${top}" width="${w}" height="${h}" rx="6" fill="#e91e63" stroke="#880e4f" stroke-width="2"/>
        <rect x="${cx - 5}" y="${top}" width="10" height="${h}" fill="#ffeb3b"/><rect x="${x}" y="${top + h / 2 - 5}" width="${w}" height="10" fill="#ffeb3b"/>
        <text x="${cx}" y="${top + h / 2 + 8}" text-anchor="middle" font-size="22" font-weight="900" fill="#880e4f">?</text></g>`;
    }
    if (it.ico) {
      return `<g${drag}${op}><circle cx="${cx}" cy="${top + h / 2}" r="${h / 2 + 4}" fill="#c8e6c9" stroke="#2e7d32" stroke-width="2"/>
        <text x="${cx}" y="${top + h / 2 + 10}" text-anchor="middle" font-size="28">${it.ico}</text>
        ${OPT.wt ? `<text x="${cx}" y="${top + h + 18}" text-anchor="middle" font-size="13" font-weight="900" fill="#1b5e20">${it.g}g</text>` : ''}</g>`;
    }
    const c = COLORS[it.g];
    return `<g${drag}${op}><path d="M${cx - 6} ${top} q6 -9 12 0" fill="none" stroke="#555" stroke-width="2.5"/>
      <rect x="${x}" y="${top}" width="${w}" height="${h}" rx="5" fill="${c}" stroke="${it.fixed ? '#3e2723' : '#37474f'}" stroke-width="${it.fixed ? 3 : 2}"/>
      ${OPT.wt || ghost ? `<text x="${cx}" y="${top + h / 2 + 5}" text-anchor="middle" font-size="${it.g === 10 ? 12 : 14}" font-weight="900" fill="#fff">${it.g}g</text>` : ''}
      ${it.fixed ? `<text x="${x - 2}" y="${top + 2}" text-anchor="middle" font-size="12">📌</text>` : ''}</g>`;
  }
  function staticSvg() {
    let h = `<defs><linearGradient id="lbWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcc80"/><stop offset="1" stop-color="#d7a15a"/></linearGradient></defs>
      <rect x="0" y="0" width="${W}" height="${H}" fill="#fbfdfc"/>
      <rect x="20" y="330" width="760" height="14" rx="7" fill="#a1887f"/>
      <path d="M${P.x} ${P.y} L${P.x - 30} 330 L${P.x + 30} 330 Z" fill="#8d6e63" stroke="#5d4037" stroke-width="3"/>
      <rect x="10" y="${H - 82}" width="${W - 20}" height="74" rx="16" fill="#eef7f5" stroke="#b9e3dc" stroke-width="2"/>
      <text x="26" y="${H - 60}" font-size="14" font-weight="900" fill="#0b6e61">砝碼盒</text>
      <text x="${W - 24}" y="${H - 18}" text-anchor="end" font-size="13" font-weight="800" fill="#6d8c86">把掛好的砝碼拖回這裡就拿下來</text>`;
    return h;
  }
  function palSvg() {
    const s = S, avail = s.task ? s.left : { 10: 99, 20: 99, 50: 99 };
    let h = '', x = 130;
    [10, 20, 50].forEach(g => {
      if (s.task && !(g in s.task.pal)) return;
      const n = avail[g] || 0, [w, hh] = SIZES[g];
      h += `<g data-drag="pal:${g}" style="cursor:${n ? 'grab' : 'not-allowed'}" opacity="${n ? 1 : .35}">
        <rect x="${x - 46}" y="${H - 76}" width="92" height="62" fill="transparent"/>
        ${blockSvg({ g }, x, H - 48 - hh / 2, true).replace(' opacity=".8"', '')}
        ${s.task ? `<text x="${x + 32}" y="${H - 20}" font-size="13" font-weight="900" fill="#0b6e61">剩 ${n}</text>` : ''}</g>`;
      x += 120;
    });
    return h;
  }
  function stacks(items) {
    const m = {};
    items.forEach(it => { (m[it.pos] = m[it.pos] || []).push(it); });
    return m;
  }
  function dynSvg() {
    const s = S, deg = s.deg, allow = s.task ? s.task.allow : null;
    let h = '';
    // 平衡鎖定：兩邊的支撐架
    if (s.locked) {
      [P.x - HALF + 6, P.x + HALF - 16].forEach(x => { h += `<rect x="${x}" y="${P.y + 11}" width="10" height="${330 - P.y - 11}" fill="#90a4ae" stroke="#546e7a" stroke-width="2"/>`; });
      h += `<text x="${P.x}" y="${318}" text-anchor="middle" font-size="13" font-weight="900" fill="#546e7a">🔒 平衡鎖定中（扶住）</text>`;
    }
    // 尺
    h += `<g transform="rotate(${deg.toFixed(3)} ${P.x} ${P.y})">
      <rect x="${P.x - HALF}" y="${P.y - 11}" width="${HALF * 2}" height="22" rx="7" fill="url(#lbWood)" stroke="#8d5a2b" stroke-width="2.5"/>`;
    for (let k = -6; k <= 6; k++) {
      if (!k) continue;
      const x = P.x + k * U, ok = !allow || allow.indexOf(k) >= 0;
      h += `<line x1="${x}" y1="${P.y - 11}" x2="${x}" y2="${P.y - 1}" stroke="#8d5a2b" stroke-width="2"/>
        <circle cx="${x}" cy="${P.y + 11}" r="5" fill="${s.drag ? (ok ? '#26a69a' : '#e0e0e0') : '#fff'}" stroke="#6d4c41" stroke-width="2"/>`;
      if (OPT.num) h += `<text x="${x}" y="${P.y - 17}" text-anchor="middle" font-size="15" font-weight="900" fill="${k < 0 ? '#1565c0' : '#c62828'}">${Math.abs(k)}</text>`;
    }
    if (OPT.num) h += `<text x="${P.x - HALF + 8}" y="${P.y - 17}" font-size="12" font-weight="800" fill="#1565c0">左</text><text x="${P.x + HALF - 8}" y="${P.y - 17}" text-anchor="end" font-size="12" font-weight="800" fill="#c62828">右</text>`;
    if (OPT.level) {
      const off = Math.max(-26, Math.min(26, -deg * 4)), lv = Math.abs(deg) < 0.3;
      h += `<rect x="${P.x - 34}" y="${P.y - 44}" width="68" height="16" rx="8" fill="${lv ? '#c8e6c9' : '#fff9c4'}" stroke="#558b2f" stroke-width="2"/>
        <line x1="${P.x - 7}" y1="${P.y - 44}" x2="${P.x - 7}" y2="${P.y - 28}" stroke="#558b2f"/><line x1="${P.x + 7}" y1="${P.y - 44}" x2="${P.x + 7}" y2="${P.y - 28}" stroke="#558b2f"/>
        <circle cx="${P.x + off}" cy="${P.y - 36}" r="5.5" fill="${lv ? '#43a047' : '#fbc02d'}"/>`;
    }
    h += `</g><circle cx="${P.x}" cy="${P.y}" r="8" fill="#5d4037" stroke="#fff" stroke-width="2"/>`;
    if (OPT.num) h += `<text x="${P.x}" y="362" text-anchor="middle" font-size="14" font-weight="900" fill="#5d4037">▲ 支點</text>`;
    // 掛著的砝碼
    const st = stacks(s.items);
    Object.keys(st).forEach(pos => {
      const hk = hookAt(+pos, deg);
      let y = hk.y + 26;
      h += `<line x1="${hk.x}" y1="${hk.y}" x2="${hk.x}" y2="${y}" stroke="#555" stroke-width="2"/>`;
      st[pos].forEach((it, i) => {
        const hh = SIZES[it.box ? 'box' : it.g][1] + (it.ico ? 8 : 0);
        if (i) h += `<line x1="${hk.x}" y1="${y - 6}" x2="${hk.x}" y2="${y}" stroke="#555" stroke-width="2"/>`;
        h += blockSvg(it, hk.x, y + (it.ico ? 4 : 0));
        y += hh + 6;
      });
    });
    // 力矩（重量×格數）
    if (OPT.tq) {
      const L = sideSum(s.items.filter(it => !it.box), -1), R = sideSum(s.items, 1), hasBox = s.items.some(it => it.box && it.pos < 0);
      const lt = hasBox ? `? ${L ? '＋' + L : ''}` : L, sym = hasBox ? '？' : L === R ? '＝' : L > R ? '＞' : '＜';
      h += `<g font-weight="900" text-anchor="middle"><rect x="${P.x - 300}" y="22" width="600" height="46" rx="14" fill="#fff" stroke="#b9e3dc" stroke-width="2"/>
        <text x="${P.x - 150}" y="52" font-size="20" fill="#1565c0">左：${lt}</text><text x="${P.x}" y="54" font-size="26" fill="#0b6e61">${sym}</text><text x="${P.x + 150}" y="52" font-size="20" fill="#c62828">右：${R}</text></g>`;
    }
    // 拖曳中
    if (s.drag && s.drag.at) h += blockSvg(s.drag.it, s.drag.at.x, s.drag.at.y - 10, true);
    return h;
  }

  function sideInfo() {
    const s = S, it = s.items;
    const part = sign => {
      const list = it.filter(x => Math.sign(x.pos) === sign);
      if (!list.length) return '（沒有）';
      return list.map(x => x.box ? `🎁?×${Math.abs(x.pos)}` : `${x.g}×${Math.abs(x.pos)}`).join('＋');
    };
    const T = torque(it), hasBox = it.some(x => x.box);
    let verdict;
    if (s.locked) verdict = '🔒 現在扶住了，按「✋ 放手測試」看看會怎樣';
    else if (!it.length) verdict = '把砝碼拖到槓桿的掛勾上試試看！';
    else if (T === 0) verdict = '⚖️ <b style="color:#2e7d32">平衡了！</b>';
    else verdict = T > 0 ? '➡️ 右邊比較重，右邊往下沉' : '⬅️ 左邊比較重，左邊往下沉';
    const tq = OPT.tq ? `<div>左邊：${part(-1)}${hasBox ? '' : `＝<b>${sideSum(it, -1)}</b>`}</div><div>右邊：${part(1)}＝<b>${sideSum(it, 1)}</b></div>` : '<div style="color:#888">勾選「重量×格數」可以看計算</div>';
    return `${tq}<div style="margin-top:4px">${verdict}</div>`;
  }
  function paintInfo() { const el = $('#lbInfo'); if (el) el.innerHTML = sideInfo(); const pb = $('#lbPal'); if (pb) pb.innerHTML = palSvg(); const rb = $('#lbRel'); if (rb) rb.textContent = S.locked ? '✋ 放手測試' : '🔒 扶住（鎖定）'; }
  function paint() { const g = $('#lbDyn'); if (g) g.innerHTML = dynSvg(); }
  function say(m, cls) { S.msg = m; S.mcls = cls || ''; const el = $('#lbMsg'); if (el) { el.innerHTML = m; el.className = 'lb-msg' + (cls ? ' ' + cls : ''); } }

  // ── 動畫 ──
  function loop() {
    raf = 0;
    if (!S || !view || !ctx.pane || !$('#lbDyn')) return;
    const target = S.locked ? 0 : eqDeg(torque(S.items));
    S.vel += (target - S.deg) * 0.06;
    S.vel *= 0.84;
    S.deg += S.vel;
    if (Math.abs(target - S.deg) < 0.01 && Math.abs(S.vel) < 0.01) { S.deg = target; S.vel = 0; }
    paint();
    raf = requestAnimationFrame(loop);
  }
  function startLoop() { if (!raf) raf = requestAnimationFrame(loop); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  // ── 拖曳 ──
  function bindDrag(svg) {
    const down = ev => {
      if (!S || S.done || S.phase !== 'build') return;
      const t = ev.target.closest('[data-drag]');
      if (!t) return;
      const [k, v] = t.dataset.drag.split(':');
      let it;
      if (k === 'pal') {
        const g = +v;
        if (S.task && !(S.left[g] > 0)) { say('這種砝碼用完了！可以把掛著的拿下來再用。', 'warn'); ctx.snd('bad'); return; }
        it = { uid: uid++, g, pos: 0 };
        if (S.task) S.left[g]--;
      } else {
        it = S.items.find(x => x.uid === +v);
        if (!it || it.fixed) return;
        S.items = S.items.filter(x => x !== it);
      }
      ev.preventDefault();
      if (S.task && !S.locked) { S.locked = true; }
      S.drag = { it, at: ctx.svgPt(svg, ev) };
      try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      ctx.snd('tap'); paintInfo(); paint();
    };
    const move = ev => { if (!S || !S.drag) return; ev.preventDefault(); S.drag.at = ctx.svgPt(svg, ev); paint(); };
    const up = ev => {
      if (!S || !S.drag) return;
      const d = S.drag, at = ctx.svgPt(svg, ev);
      S.drag = null;
      let bestK = 0, bd = 1e9;
      for (let k = -6; k <= 6; k++) {
        if (!k) continue;
        const hk = hookAt(k, S.deg), dx = Math.abs(at.x - hk.x), dy = at.y - hk.y;
        if (dx < 30 && dy > -60 && dy < 230 && dx < bd) { bd = dx; bestK = k; }
      }
      const allow = S.task ? S.task.allow : null;
      const back = () => { if (S.task) S.left[d.it.g] = (S.left[d.it.g] || 0) + 1; };
      if (!bestK) { back(); ctx.snd('remove'); }
      else if (allow && allow.indexOf(bestK) < 0) { back(); ctx.snd('bad'); say(S.task.allow.length === 1 ? `這一題要掛在右邊第 ${allow[0]} 格喔！` : '這一題只能掛在右邊喔！', 'warn'); }
      else if (S.items.filter(x => x.pos === bestK).length >= STACK_MAX) { back(); ctx.snd('bad'); say(`一個掛勾最多掛 ${STACK_MAX} 個砝碼。`, 'warn'); }
      else { d.it.pos = bestK; S.items.push(d.it); ctx.snd('place'); if (!S.task) say(''); else say('掛好了就按「✋ 放手測試」！'); }
      paintInfo(); paint(); startLoop();
    };
    svg.addEventListener('pointerdown', down);
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
  }

  // ── 畫面 ──
  function sideHtml() {
    return `<div class="lb-side"><h4>🔎 科學小提示</h4>
      ${ctx.chk('num', '刻度數字', OPT.num)}${ctx.chk('wt', '重量標示', OPT.wt)}${ctx.chk('tq', '重量 × 格數（力矩）', OPT.tq)}${ctx.chk('level', '水平儀', OPT.level)}
      ${S.task ? '' : ctx.chk('lock', '平衡鎖定（先掛好再放開）', S.locked)}
      <div class="lb-info" id="lbInfo"></div></div>`;
  }
  function renderPlay() {
    const s = S, t = s.task;
    const title = t ? `⚖️ 任務 ${TASKS.indexOf(t) + 1}：${ctx.esc(t.short)}` : '⚖️ 槓桿平衡工坊・自由實驗';
    ctx.pane.innerHTML = `<div class="card-box pz-play">${ctx.bar(title, { reset: true })}
      ${t ? `<div class="lb-task"><span class="lb-tno">任務 ${TASKS.indexOf(t) + 1}</span>${t.text}</div>` : ''}
      <div class="lb-wrap"><div><div class="lb-stage"><svg viewBox="0 0 ${W} ${H}" id="lbSvg">${staticSvg()}<g id="lbPal"></g><g id="lbDyn"></g></svg></div>
        <div class="lb-msg" id="lbMsg"></div>
        <div class="lb-row" id="lbActs">${t ? '<button class="btn btn-orange" id="lbRel">✋ 放手測試</button>' : '<button class="btn btn-soft" id="lbRel"></button>'}<button class="btn btn-soft" id="lbClear">🧹 拿下全部砝碼</button></div>
        <div id="lbQuiz"></div></div>
        ${sideHtml()}</div></div>`;
    ctx.bindBar({ reset: () => { S = newScene(t); renderPlay(); } });
    const svg = $('#lbSvg');
    bindDrag(svg);
    ctx.pane.querySelectorAll('[data-opt]').forEach(c => c.addEventListener('change', () => {
      const k = c.dataset.opt;
      if (k === 'lock') { S.locked = c.checked; OPT.lock = c.checked; } else OPT[k] = c.checked;
      saveOpt(); ctx.snd('tap'); paintInfo(); paint(); startLoop();
    }));
    $('#lbRel').addEventListener('click', () => (t ? test() : toggleLock()));
    $('#lbClear').addEventListener('click', () => {
      if (S.done || S.phase !== 'build') return;
      S.items.filter(x => !x.fixed).forEach(x => { if (S.task) S.left[x.g] = (S.left[x.g] || 0) + 1; });
      S.items = S.items.filter(x => x.fixed);
      if (S.task) S.locked = true;
      ctx.snd('remove'); say(''); paintInfo(); paint(); startLoop();
    });
    say(s.msg || (t ? '從下面的砝碼盒把砝碼拖到槓桿的掛勾上。' : '從下面的砝碼盒把砝碼拖到槓桿的掛勾上，看看會怎麼傾斜！'), s.mcls);
    paintInfo(); paint(); startLoop();
  }
  function toggleLock() {
    S.locked = !S.locked; OPT.lock = S.locked; saveOpt();
    const c = ctx.pane.querySelector('[data-opt="lock"]'); if (c) c.checked = S.locked;
    ctx.snd(S.locked ? 'place' : 'rotate'); paintInfo(); startLoop();
  }

  // 任務：放手測試
  function check() {
    const s = S, t = s.task, mine = s.items.filter(x => !x.fixed);
    if (!mine.length) return { ok: false, why: '右邊還沒有掛砝碼喔！' };
    const T = torque(s.items);
    if (t.count && mine.length !== t.count) return { ok: false, why: `要剛好用 ${t.count} 個砝碼，你現在用了 ${mine.length} 個。`, T };
    if (T !== 0) return { ok: false, why: T > 0 ? '右邊太重了，右邊往下沉！' : '左邊比較重，左邊往下沉！想想看：重量 × 格數要一樣。', T };
    return { ok: true, T };
  }
  function test() {
    if (S.done || S.phase !== 'build') return;
    const r = check();
    if (!S.items.some(x => !x.fixed)) { say(r.why, 'warn'); ctx.snd('bad'); return; }
    S.tries++; S.locked = false; S.phase = 'testing';
    paintInfo(); startLoop(); ctx.snd('rotate');
    say('放手囉……', '');
    const tk = S;
    setTimeout(() => {
      if (S !== tk || !view) return;
      if (r.ok) {
        ctx.snd('hit');
        if (S.task.mystery) { S.phase = 'quiz'; quiz(); }
        else finish();
      } else {
        S.phase = 'build';
        ctx.snd('bad');
        say(`❌ ${r.why}（再移動砝碼會自動扶好）`, 'bad');
        paintInfo();
      }
    }, 1300);
  }
  function quiz() {
    const right = sideSum(S.items, 1), opts = [10, 20, 30, 40, 50, 60];
    say(`⚖️ 平衡了！右邊「重量×格數」加起來是 ${right}。`, 'good');
    const q = $('#lbQuiz');
    q.innerHTML = `<div class="lb-task">🎁 禮物盒掛在左邊第 3 格。禮物盒 × 3 ＝ ${right}，所以禮物盒有幾公克？</div>
      <div class="lb-row">${opts.map(g => `<button class="btn btn-soft" data-g="${g}">${g}g</button>`).join('')}</div>`;
    q.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => {
      if (S.phase !== 'quiz') return;
      if (+b.dataset.g === S.mg) { ctx.snd('hit'); finish(); }
      else { S.tries++; ctx.snd('bad'); b.disabled = true; say(`再想想：${right} ÷ 3 ＝ ?`, 'bad'); }
    }));
  }
  function finish() {
    const s = S, t = s.task, lv = LEVELS[TASKS.indexOf(t)];
    s.done = true;
    const stars = ctx.triesStars(s.tries);
    setBest(t.id, stars);
    const r = ctx.grant(Object.assign({}, lv, { stars }), (Date.now() - s.t0) / 1000, s.tries);
    ctx.snd('win');
    const k = TASKS.indexOf(t), next = TASKS[k + 1];
    const learn = t.learn + (t.mystery ? `<br>這次的禮物盒是 <b>${s.mg}g</b>。` : '');
    const box = $('#lbQuiz'), acts = $('#lbActs');
    if (acts) acts.hidden = true;
    box.innerHTML = ctx.resultHtml({ title: `任務 ${k + 1}：${t.short}`, stars, r, learn, next: next ? next.short : '' });
    say('', '');
    ctx.confetti($('.lb-stage'));
    $('#lbAgain').addEventListener('click', () => startTask(k));
    $('#lbMenu').addEventListener('click', () => { ctx.snd('tap'); ctx.back(); });
    const nb = $('#lbNext'); if (nb) nb.addEventListener('click', () => startTask(k + 1));
    try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
  }

  function startTask(k) { S = newScene(TASKS[k]); view = 'play'; ctx.enter(api, LEVELS[k] && LEVELS[k].id); render(); }
  function startFree() { S = newScene(null); view = 'play'; ctx.enter(api); render(); }
  function render() { if (view === 'play' && S) renderPlay(); }

  function homeHtml() {
    const b = bests();
    return `<p class="section-sub" style="margin-top:0;">槓桿的中間是<b>支點</b>。掛砝碼的地方離支點有幾格，就是它的「距離」。<b>左邊的「重量×格數」＝右邊的「重量×格數」</b>，槓桿就會平衡！</p>
      <h4>🧪 自由實驗（沒有分數，老師上課示範也好用）</h4>
      <div class="pz-levels"><button class="pz-level" data-go="free"><span class="pz-lv-name">⚖️ 自由掛砝碼</span><span class="pz-lv-sub">10g、20g、50g 隨便掛，看槓桿怎麼傾斜</span></button></div>
      <h4>🏆 任務挑戰（一次成功 3 ⭐）</h4>
      <div class="pz-levels">${TASKS.map((t, k) => {
        const lv = LEVELS[k], best = b[t.id] || 0, left = ctx.dayLeft(lv);
        return `<button class="pz-level${best ? ' done' : ''}" data-go="task:${k}"><span class="pz-lv-name">${t.ico} ${ctx.esc(t.short)}</span><span class="pz-lv-sub">${ctx.esc(t.desc)}</span>
          <span class="pz-lv-prize">${best ? '最佳 ' + '⭐'.repeat(best) : '還沒挑戰'}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${left ? '今天可以領星星（最多 3 ⭐）' : '今天的獎勵領完了'}</span></button>`;
      }).join('')}</div>`;
  }

  const api = {
    attach(c) { ctx = c; },
    home(el) {
      view = null; S = null; stopLoop();
      el.innerHTML = homeHtml();
      el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
        ctx.snd('tap');
        const [a, v] = b.dataset.go.split(':');
        if (a === 'free') startFree(); else startTask(+v);
      }));
    },
    render() { if (view) render(); else ctx.back(); },
    isPlaying() { return view === 'play' && !!S && !!S.task && !S.done; },
    hide() { stopLoop(); if (S) S.drag = null; },
    leave() { stopLoop(); view = null; S = null; },
    LEVELS, TASKS,
    _t: {
      torque, sideSum, eqDeg, hookAt, state: () => S, startTask, startFree, check, test, finish,
      // 自動測試：每個任務照答案掛都平衡、什麼都不掛不平衡；禮物盒每種重量都量得出來
      checkAll() {
        const errs = [];
        TASKS.forEach(t => {
          const base = t.fixed.map(f => ({ pos: f[0], g: f[1] === 'box' ? 0 : f[1], box: f[1] === 'box' }));
          if (t.mystery) {
            // 禮物盒在左 3：每種重量都要有一組砝碼量得出來（不超過砝碼盒的數量）
            const SOL = { 20: [[6, 10]], 30: [[1, 50], [2, 20]], 40: [[6, 20]] };
            t.mystery.forEach(g => {
              const sol = SOL[g];
              if (!sol || torque([{ pos: -3, g }].concat(sol.map(a => ({ pos: a[0], g: a[1] })))) !== 0) errs.push(`${t.id} 禮物 ${g}g 量不出來`);
            });
            return;
          }
          const items = base.concat(t.answer.map(a => ({ pos: a[0], g: a[1] })));
          if (torque(items) !== 0) errs.push(`${t.id} 答案不平衡`);
          if (torque(base) === 0) errs.push(`${t.id} 一開始就平衡`);
          if (t.allow && t.answer.some(a => t.allow.indexOf(a[0]) < 0)) errs.push(`${t.id} 答案位置不允許`);
          if (t.count && t.answer.length !== t.count) errs.push(`${t.id} 個數`);
          const need = {}; t.answer.forEach(a => { need[a[1]] = (need[a[1]] || 0) + 1; });
          Object.keys(need).forEach(g => { if ((t.pal[g] || 0) < need[g]) errs.push(`${t.id} 砝碼不夠`); });
        });
        // 物理：左 4×10＝右 2×20 平衡；右邊重往右下（角度為正）；最多 12 度
        if (torque([{ pos: -4, g: 10 }, { pos: 2, g: 20 }]) !== 0 || !(eqDeg(10) > 0) || eqDeg(100000) !== MAX_DEG || eqDeg(-10) >= 0) errs.push('物理');
        api._t.errs = errs;
        return !errs.length;
      }
    }
  };
  window.PuppyLabLever = api;
})();
