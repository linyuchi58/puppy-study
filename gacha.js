// 《汪汪小精靈 學習小伙伴》🎰 國語扭蛋機（v3.99.0，國語教室的努力獎勵）
// 老師 2026-12-25：「加一個模擬扭蛋的獎勵方式，放在國語的分頁中，針對努力進行國語挑戰的，給予轉扭蛋的額外獎勵」
// 規則（AI 訂的）：
//   ・⚡ 能量 3 格＝轉 1 次。國語教室「第一次過一關」＝3 格（馬上轉 1 次）；過過的關卡再複習＝1 格，拿到 3 顆星＝2 格。
//   ・複習的能量：同一關每天最多算 2 次、每天最多 6 格（＝2 次扭蛋），避免一直刷同一關。新關卡沒有上限。
//   ・只能用努力換，不能用星星買；每顆扭蛋一定有東西：1 個公仔＋1 份小禮物（星星或狗狗道具），沒有「銘謝惠顧」。
//   ・24 個公仔分 4 組（成語、注音），重複的換 1⭐，而且不會連續兩次重複；集滿一組送一個「限定裝飾」（和禮物盒同一批）。
//   ・v3.117.0（學生回報）：收藏櫃裡多的公仔可以再換 1⭐ 或 5 經驗值，自己選；每種一定留 1 個，以前累積的也能換。
// 紀錄 state.gacha = { rv: { 日期: 當天複習能量 }, rc: { '日期|關卡': 次數 }, used, figs: { 公仔: 個數 }, sets: { 組: 日期 }, dup, ex: { 公仔: 已經換掉幾個 } }
//   figs 只加不減（同步取大的才不會出錯），換掉的另外記在 ex；手上的個數＝figs－ex。
//   新關卡的能量直接看過關紀錄算出來（不另外存），所以更新前過的關卡也算；雲端合併取大的，不會變少。
(function () {
  'use strict';
  const NEED = 3, NEW_E = 3, DAY_E = 6, SAME = 2, EX_STAR = 1, EX_XP = 5;
  const SETS = [
    { id: 'a', name: '動物成語', color: '#ff8a65', figs: [
      ['a1', '🐰', '守株待兔', 'ㄕㄡˇ ㄓㄨ ㄉㄞˋ ㄊㄨˋ', '不努力，只想等好運自己來。'],
      ['a2', '🦊', '狐假虎威', 'ㄏㄨˊ ㄐㄧㄚˇ ㄏㄨˇ ㄨㄟ', '借別人的力量來嚇人。'],
      ['a3', '🐑', '亡羊補牢', 'ㄨㄤˊ ㄧㄤˊ ㄅㄨˇ ㄌㄠˊ', '出了錯趕快改，還來得及。'],
      ['a4', '🐸', '井底之蛙', 'ㄐㄧㄥˇ ㄉㄧˇ ㄓ ㄨㄚ', '看到的太少，以為世界只有這麼大。'],
      ['a5', '🐍', '畫蛇添足', 'ㄏㄨㄚˋ ㄕㄜˊ ㄊㄧㄢ ㄗㄨˊ', '多做了不需要的事，反而弄壞了。'],
      ['a6', '🐮', '對牛彈琴', 'ㄉㄨㄟˋ ㄋㄧㄡˊ ㄊㄢˊ ㄑㄧㄣˊ', '說話不看對象，對方聽不懂。']] },
    { id: 'b', name: '加油成語', color: '#ffb300', figs: [
      ['b1', '🐔', '聞雞起舞', 'ㄨㄣˊ ㄐㄧ ㄑㄧˇ ㄨˇ', '很早就起來努力練習。'],
      ['b2', '🐴', '馬到成功', 'ㄇㄚˇ ㄉㄠˋ ㄔㄥˊ ㄍㄨㄥ', '事情很快就順利成功。'],
      ['b3', '🐟', '如魚得水', 'ㄖㄨˊ ㄩˊ ㄉㄜˊ ㄕㄨㄟˇ', '遇到很適合自己的環境或伙伴。'],
      ['b4', '🦅', '一箭雙鵰', 'ㄧ ㄐㄧㄢˋ ㄕㄨㄤ ㄉㄧㄠ', '做一件事，得到兩種好處。'],
      ['b5', '🐦', '一鳴驚人', 'ㄧ ㄇㄧㄥˊ ㄐㄧㄥ ㄖㄣˊ', '平常不顯眼，突然有很棒的表現。'],
      ['b6', '🐲', '畫龍點睛', 'ㄏㄨㄚˋ ㄌㄨㄥˊ ㄉㄧㄢˇ ㄐㄧㄥ', '加上最重要的一筆，變得更精彩。']] },
    { id: 'c', name: '注音好朋友（一）', color: '#4fc3f7', figs: [
      ['c1', '🐱', 'ㄇ 貓', 'ㄇㄠ', '「貓」的開頭是 ㄇ。'], ['c2', '🐶', 'ㄍ 狗', 'ㄍㄡˇ', '「狗」的開頭是 ㄍ。'], ['c3', '🐷', 'ㄓ 豬', 'ㄓㄨ', '「豬」的開頭是 ㄓ。'],
      ['c4', '🐻', 'ㄒ 熊', 'ㄒㄩㄥˊ', '「熊」的開頭是 ㄒ。'], ['c5', '🐵', 'ㄏ 猴', 'ㄏㄡˊ', '「猴」的開頭是 ㄏ。'], ['c6', '🦁', 'ㄕ 獅', 'ㄕ', '「獅」只有一個注音 ㄕ！']] },
    { id: 'd', name: '注音好朋友（二）', color: '#81c784', figs: [
      ['d1', '🦋', 'ㄉ 蝶', 'ㄉㄧㄝˊ', '「蝶」的開頭是 ㄉ。'], ['d2', '🐝', 'ㄈ 蜂', 'ㄈㄥ', '「蜂」的開頭是 ㄈ。'], ['d3', '🦌', 'ㄌ 鹿', 'ㄌㄨˋ', '「鹿」的開頭是 ㄌ。'],
      ['d4', '🐧', 'ㄑ 企鵝', 'ㄑㄧˋ ㄜˊ', '「企」的開頭是 ㄑ。'], ['d5', '🦆', 'ㄧ 鴨', 'ㄧㄚ', '「鴨」的開頭是 ㄧ。'], ['d6', '🐢', 'ㄨ 烏龜', 'ㄨ ㄍㄨㄟ', '「烏」只有一個注音 ㄨ！']] }
  ];
  const FIGS = [], BY = {};
  SETS.forEach(s => s.figs.forEach(f => { const o = { id: f[0], ico: f[1], name: f[2], zy: f[3], mean: f[4], set: s }; FIGS.push(o); BY[o.id] = o; }));
  // 小禮物：[種類, 代號, 數量, 重量]
  const GIFTS = [['star', 1, 1, 3], ['star', 2, 2, 3], ['star', 3, 3, 1], ['item', 'can', 1, 1], ['item', 'bone', 2, 2], ['item', 'ball', 2, 2], ['item', 'yarn', 2, 2], ['item', 'frisbee', 2, 1], ['item', 'bath', 1, 1]];
  const COLS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#f783ac'];

  let H = null, ov = null, view = 'spin', M = null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function data() {
    const st = H.getState();
    if (!isObj(st.gacha)) st.gacha = {};
    const G = st.gacha;
    ['rv', 'rc', 'figs', 'sets', 'ex'].forEach(k => { if (!isObj(G[k])) G[k] = {}; });
    G.used = Math.max(0, parseInt(G.used, 10) || 0); G.dup = G.dup ? 1 : 0;
    return G;
  }
  // 國語教室全部關卡裡，已經過關幾關
  function doneCount() {
    const L = window.PuppyLab; if (!L) return 0;
    let n = 0;
    L.LABS.filter(l => l.home === 'zh' && window[l.mod]).forEach(l => window[l.mod].LEVELS.forEach(v => { if (L.ctx.wins(v.id) > 0) n++; }));
    return n;
  }
  function energy() { const G = data(); return doneCount() * NEW_E + Object.values(G.rv).reduce((a, x) => a + (+x || 0), 0); }
  // v3.101.0：🐞 回報的問題是真的，每件送 1 次（和能量分開）
  const bugN = () => { const b = H.getState().bug; return Object.values((b && b.got) || {}).filter(v => +v === 1).length; };   // v3.150.0：新的回報獎勵（＝2）沒有扭蛋
  const demoOn = () => !!H && !!(window.PuppyDemo && window.PuppyDemo.on());   // v3.151.0：👑 老師展示：不限次數，抽到的只顯示、不寫進紀錄
  const left = () => demoOn() ? 99 : Math.max(0, Math.floor(energy() / NEED) + bugN() - data().used);
  const times = n => (demoOn() ? '不限次數' : `可以轉 ${n} 次`);
  const rest = () => energy() % NEED;
  // 國語教室過關後由 lab.js 呼叫。first＝第一次過這一關；stars＝這次幾顆星。回傳要顯示的文字
  function onPass(id, first, stars) {
    if (!H) return null;
    const G = data(), td = H.today();
    let add = 0, why = '';
    if (first) { add = NEW_E; why = '第一次過這一關'; }
    else {
      const k = td + '|' + id, did = +G.rc[k] || 0, used = +G.rv[td] || 0;
      if (did >= SAME) why = `這一關今天已經算過 ${SAME} 次能量了，換別的關卡試試！`;
      else if (used >= DAY_E) why = '今天複習的能量滿了，挑戰沒過的新關卡還是有能量喔！';
      else {
        add = Math.min(DAY_E - used, stars >= 3 ? 2 : 1); why = stars >= 3 ? '複習還拿到 3 顆星' : '認真複習';
        Object.keys(G.rc).forEach(x => { if (x.indexOf(td + '|') !== 0) delete G.rc[x]; });
        G.rc[k] = did + 1; G.rv[td] = used + add;
      }
      H.save();
    }
    return { add, why, left: left(), rest: rest() };
  }
  function passHtml(r) {
    if (!r) return '';
    css();
    return `<div class="ga-pass"><span>🎰 ${r.add ? `<b>扭蛋能量 +${r.add}</b>（${esc(r.why)}）` : esc(r.why)}</span>${bar(r.rest)}${r.left ? `<button class="btn btn-orange" data-gacha="spin">🎰 去轉扭蛋（${demoOn() ? '不限次數' : r.left + ' 次'}）</button>` : `<small>再 ${NEED - r.rest} 格就能轉一次！</small>`}</div>`;
  }
  const bar = n => `<span class="ga-bar" role="img" aria-label="能量 ${n} 格，共 ${NEED} 格">${Array.from({ length: NEED }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

  // 抽一顆：先記錄再播動畫，關掉網頁也不會不見。rnd 給測試用
  function draw(rnd) {
    const R = rnd || Math.random, demo = demoOn(), G = demo ? JSON.parse(JSON.stringify(data())) : data();
    if (left() < 1) return null;
    const miss = FIGS.filter(f => !G.figs[f.id]), have = FIGS.filter(f => G.figs[f.id]);
    const isNew = miss.length > 0 && (!have.length || G.dup === 1 || R() < Math.max(0.6, miss.length / FIGS.length));
    const pool = isNew ? miss : have, f = pool[Math.floor(R() * pool.length)];
    G.used += 1; G.figs[f.id] = (+G.figs[f.id] || 0) + 1; G.dup = isNew ? 0 : 1;
    const out = { f, isNew, col: COLS[Math.floor(R() * COLS.length)], lines: [], stars: 0 };
    let t = R() * GIFTS.reduce((a, x) => a + x[3], 0), g = GIFTS[0];
    for (const x of GIFTS) { g = x; t -= x[3]; if (t < 0) break; }
    if (g[0] === 'star' || !window.PuppyGift) { const n = g[0] === 'star' ? g[2] : 1; out.stars += n; out.lines.push(`⭐ 星星 ×${n}`); }
    else { if (!demo) window.PuppyGift.addItem(g[1], g[2]); const it = H.ITEMS[g[1]]; out.lines.push(`${it[0]} 免費${it[1]} ×${g[2]}（餵狗狗、陪牠玩時會先用免費的）`); }
    if (!isNew) { out.stars += 1; out.lines.push('🔁 這個公仔已經有了，多送 ⭐ ×1'); out.lines.push(`🏆 多的公仔還可以到收藏櫃換 ${EX_STAR}⭐ 或 ${EX_XP} 經驗值`); }
    const S = f.set;
    if (!G.sets[S.id] && S.figs.every(x => G.figs[x[0]])) {
      G.sets[S.id] = H.today(); out.setDone = S.name;
      if (demo) out.lines.push('🎁 集滿一組：限定裝飾 1 個');
      else if (window.PuppyGift) { const w = window.PuppyGift.addWear(n => { out.stars += n; }); out.lines.push('🎁 集滿一組：' + w.text); }
      else { out.stars += 3; out.lines.push('🎁 集滿一組：⭐ ×3'); }
    }
    if (demo) out.lines.push(`👑 ${window.PuppyDemo.NOTE}`);
    else if (out.stars) H.addStars(out.stars, `🎰 國語扭蛋：+${out.stars}⭐`); else H.save();
    return out;
  }

  // 多的公仔：每種留 1 個，其他的可以換
  const spareOf = id => { const G = data(); return Math.max(0, (+G.figs[id] || 0) - 1 - (+G.ex[id] || 0)); };
  const spare = () => FIGS.reduce((a, f) => a + spareOf(f.id), 0);
  // 全部換掉。kind＝'star'｜'xp'；沒有多的回傳 null
  function swap(kind) {
    const G = data(), n = spare();
    if (!n) return null;
    FIGS.forEach(f => { const k = spareOf(f.id); if (k) G.ex[f.id] = (+G.ex[f.id] || 0) + k; });
    const got = n * (kind === 'xp' ? EX_XP : EX_STAR), text = `🔁 ${n} 個重複的公仔換到：+${got}${kind === 'xp' ? ' 經驗值' : '⭐'}`;
    if (kind === 'xp') H.addXp(got, text); else H.addStars(got, text);
    return { n, got, text };
  }

  // ── 國語教室首頁的卡片 ──
  function cardHtml() {
    if (!H) return '';
    css();
    const n = left(), k = Object.keys(data().figs).filter(x => BY[x]).length;
    return `<div class="ga-card"><div class="ga-mini" aria-hidden="true">${machineSvg(true)}</div>
      <div class="ga-txt"><b>🎰 國語扭蛋機</b><span>認真挑戰國語就能轉！<b>第一次過關</b>＝3 格能量，<b>複習</b>＝1 格（拿到 3 顆星＝2 格）。集滿 3 格轉 1 次，每顆都有獎。</span>
      <span class="ga-row">⚡ 能量 ${bar(rest())} <b>${rest()}／${NEED}</b></span>
      <span class="ga-row"><button class="btn ${n ? 'btn-orange ga-hot' : 'btn-soft'}" data-gacha="spin">${n ? `🎰 轉扭蛋（${demoOn() ? '👑 老師展示，不限次數' : times(n)}）` : '🎰 看看扭蛋機'}</button><button class="btn btn-soft" data-gacha="box">🏆 收藏櫃 ${k}／${FIGS.length}${spare() ? `（${spare()} 個可以換獎勵）` : ''}</button></span></div></div>`;
  }

  // ── 扭蛋機 ──
  const CX = 160, CY = 122, RR = 96, BR = 17;
  function machineSvg(mini) {
    const balls = mini ? [[-52, 52, 0], [-18, 72, 1], [18, 70, 2], [52, 50, 3], [-34, 26, 4], [0, 36, 5], [34, 24, 6], [-12, 2, 0], [20, -4, 3]].map(([x, y, c]) => ballSvg(CX + x, CY + y, COLS[c])).join('') : '<g class="ga-balls"></g>';
    return `<svg viewBox="0 0 320 440" class="ga-svg"><ellipse cx="160" cy="424" rx="124" ry="11" fill="#000" opacity=".12"/>
      <rect x="44" y="204" width="232" height="212" rx="28" fill="#f0565b"/><rect x="44" y="204" width="232" height="28" rx="14" fill="#d43d46"/><rect x="58" y="246" width="204" height="156" rx="20" fill="#ffe3cf"/>
      <circle cx="${CX}" cy="${CY}" r="108" fill="#f2fbff" stroke="#f0565b" stroke-width="9"/>${balls}
      <path d="M88 74Q108 38 146 30" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".85"/>
      <rect x="118" y="2" width="84" height="20" rx="10" fill="#d43d46"/>
      <text x="160" y="272" text-anchor="middle" font-size="19" font-weight="900" fill="#b4235a">國語扭蛋機</text>
      <g class="ga-knob" ${mini ? '' : 'tabindex="0" role="button" aria-label="轉動旋鈕"'}><circle cx="160" cy="318" r="37" fill="#fff" stroke="#d9b48f" stroke-width="5"/><g class="ga-kr"><rect x="151" y="287" width="18" height="62" rx="9" fill="#ffb300" stroke="#c98500" stroke-width="3"/><circle cx="160" cy="297" r="4" fill="#fff"/></g></g>
      <rect x="112" y="368" width="96" height="42" rx="16" fill="#7a3b3f"/><path d="M118 374h84v12h-84z" fill="#5c2a2e"/><g class="ga-out"></g></svg>`;
  }
  function ballSvg(x, y, c, r) { r = r || BR; return `<g transform="translate(${x},${y})"><circle r="${r}" fill="#fffdf8"/><path d="M${-r} 0A${r} ${r} 0 0 1 ${r} 0Z" fill="${c}"/><circle r="${r}" fill="none" stroke="#00000026" stroke-width="1.5"/><path d="M${-r} 0H${r}" stroke="#00000033" stroke-width="2"/></g>`; }
  function startMachine() {
    const svg = ov.querySelector('.ga-stage .ga-svg'), box = svg.querySelector('.ga-balls'), kr = svg.querySelector('.ga-kr'), knob = svg.querySelector('.ga-knob');
    const B = Array.from({ length: 15 }, (_, i) => ({ x: ((i % 5) - 2) * 30, y: 10 + Math.floor(i / 5) * 30 - (i % 2) * 4, vx: 0, vy: 0, a: Math.random() * 360, c: COLS[i % COLS.length] }));
    box.innerHTML = B.map(b => `<g class="b">${ballSvg(0, 0, b.c)}</g>`).join('');
    const E = Array.from(box.querySelectorAll('.b'));
    const m = { ang: 0, sum: 0, busy: false, raf: 0, dead: false, B };
    // 扭蛋在圓罩裡滾：重力、碰罩子、互相推開
    const step = () => {
      for (const b of B) { b.vy += 0.34; b.vx *= 0.985; b.vy *= 0.985; b.x += b.vx; b.y += b.vy; }
      for (let k = 0; k < 4; k++) {
        for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
          const p = B[i], q = B[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.01; if (d >= BR * 2) continue;
          const nx = dx / d, ny = dy / d, o = (BR * 2 - d) / 2; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
          const v = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (v < 0) { const z = v * 0.62; p.vx += nx * z; p.vy += ny * z; q.vx -= nx * z; q.vy -= ny * z; }
        }
        for (const b of B) { const d = Math.hypot(b.x, b.y), mx = RR + 6 - BR; if (d > mx) { const nx = b.x / d, ny = b.y / d; b.x = nx * mx; b.y = ny * mx; const v = b.vx * nx + b.vy * ny; if (v > 0) { b.vx -= nx * v * 1.35; b.vy -= ny * v * 1.35; } } }
      }
      let s = 0; for (const b of B) { b.a += b.vx * 3; s = Math.max(s, Math.abs(b.vx) + Math.abs(b.vy)); }
      return s;
    };
    const show = () => E.forEach((e, i) => e.setAttribute('transform', `translate(${(CX + B[i].x).toFixed(1)},${(CY + B[i].y).toFixed(1)}) rotate(${B[i].a.toFixed(0)})`));
    for (let i = 0; i < 200; i++) step();
    show();
    let calm = 0;
    const loop = () => { if (m.dead) return; const s = step(); show(); calm = s < 0.9 ? calm + 1 : 0; m.raf = calm > 30 ? 0 : requestAnimationFrame(loop); };
    const wake = () => { calm = 0; if (!m.raf) m.raf = requestAnimationFrame(loop); };
    const stir = p => { B.forEach(b => { b.vx += (Math.random() - 0.5) * p; b.vy -= Math.random() * p * 0.9; }); wake(); };
    let tick = 0;
    const turn = d => {   // 旋鈕轉 d 度（兩個方向都算）
      if (m.busy || m.dead) return;
      m.ang += d; m.sum += Math.abs(d); kr.setAttribute('transform', `rotate(${m.ang.toFixed(1)} 160 318)`);
      const t = Math.floor(m.sum / 45); if (t > tick) { tick = t; snd('roll'); stir(5); }
      const p = ov.querySelector('.ga-prog i'); if (p) p.style.width = Math.min(100, m.sum / 3.6) + '%';
      if (m.sum >= 360) { m.busy = true; pop(); }
    };
    const auto = () => { if (m.busy || m.auto) return; m.auto = true; let k = 0; const go = () => { if (m.dead || m.busy) return; turn(12); if (++k < 30) requestAnimationFrame(go); else m.auto = false; }; go(); };   // v3.108.3：點一下就轉完一整圈（原本要點 3 下）
    const can = () => { if (left() > 0) return true; note('能量還不夠喔！去挑戰國語關卡，集滿 3 格就能轉。'); return false; };
    const angOf = e => { const r = knob.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
    const TAP = 14;   // 手指點的時候會晃幾點，14 點以內都算「點一下」（以前看角度，點旋鈕中間晃一下就不算）
    let dn = null;
    const btn = ov.querySelector('.ga-go'); if (btn) btn.addEventListener('click', () => { if (can()) auto(); });
    knob.addEventListener('pointerdown', e => { if (e.button || m.busy || !can()) return; dn = { a: angOf(e), mv: 0, x: e.clientX, y: e.clientY, far: 0 }; try { knob.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } e.preventDefault(); });
    knob.addEventListener('pointermove', e => { if (!dn) return; dn.far = Math.max(dn.far, Math.hypot(e.clientX - dn.x, e.clientY - dn.y)); const a = angOf(e); let d = a - dn.a; if (d > 180) d -= 360; if (d < -180) d += 360; dn.a = a; if (Math.abs(d) > 90) return; dn.mv += Math.abs(d); if (dn.far > TAP) turn(d); });
    const up = () => { if (!dn) return; const tap = dn.far <= TAP; dn = null; if (tap) auto(); };
    knob.addEventListener('pointerup', up); knob.addEventListener('pointercancel', up);
    knob.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (can()) auto(); } });
    // 掉出來 → 點開
    const pop = () => {
      const r = draw(); if (!r) { m.busy = false; return; }
      if (btn) btn.disabled = true;
      stir(9); snd('bounce'); note('咚！掉出來了～');
      const out = svg.querySelector('.ga-out'); out.innerHTML = `<g class="ga-drop">${ballSvg(160, 388, r.col, 19)}</g>`;
      m.to = setTimeout(() => {
        if (m.dead) return;
        const c = document.createElement('button'); c.className = 'ga-cap'; c.setAttribute('aria-label', '打開扭蛋');
        c.innerHTML = `<span class="ga-half t" style="background:${r.col}"></span><span class="ga-half d"></span><span class="ga-tap">點我打開！</span>`;
        ov.querySelector('.ga-stage').appendChild(c); c.focus();
        c.addEventListener('click', () => { if (c.classList.contains('open')) return; c.classList.add('open'); snd('win'); m.to = setTimeout(() => { if (!m.dead) reveal(r); }, 480); });
      }, 900);
    };
    m.turn = turn; m.stop = () => { m.dead = true; cancelAnimationFrame(m.raf); clearTimeout(m.to); };
    return m;
  }
  const snd = k => { if (window.PuppyFx) window.PuppyFx.tone(k); };
  function note(t) { const e = ov && ov.querySelector('.ga-note'); if (e) e.textContent = t; }
  function talk(f) { const t = f.name.replace(/^[ㄅ-ㄩ] /, ''); if (window.PuppyLabKit) window.PuppyLabKit.talk(`${t}。${f.set.id < 'c' ? f.mean : ''}`); }

  function reveal(r) {
    const f = r.f, n = left(), G = data(), k = f.set.figs.filter(x => G.figs[x[0]]).length;
    ov.querySelector('.ga-body').innerHTML = `<div class="ga-res" style="--c:${f.set.color}">
      <div class="ga-tag${r.isNew ? '' : ' old'}">${r.isNew ? '✨ 新公仔！' : '重複的公仔'}</div>
      <div class="ga-fig">${f.ico}</div><b class="ga-name">${f.name}</b><div class="ga-zy">${f.zy}</div><p>${f.mean}　<button class="btn btn-soft ga-say">🔊 唸給我聽</button></p>
      <ul>${r.lines.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${r.setDone ? `<div class="ga-set">🎉「${r.setDone}」6 個全部收集到了！</div>` : `<small>「${f.set.name}」已經收集 ${k}／6</small>`}
      <div class="ga-row c"><button class="btn btn-soft" data-gacha="box">${spare() ? `🔁 拿重複的公仔換獎勵（${spare()} 個）` : '🏆 看收藏櫃'}</button>${n ? `<button class="btn btn-orange" data-gacha="spin">🎰 再轉一次（${demoOn() ? '不限次數' : `剩 ${n} 次`}）</button>` : '<button class="btn btn-orange" data-gacha="close">太棒了，謝謝！</button>'}</div></div>`;
    ov.querySelector('.ga-say').addEventListener('click', () => talk(f));
    if (window.PuppyFx) { try { window.PuppyFx.confetti(ov.querySelector('.ga-res')); } catch (e) { /* 忽略 */ } }
    head();
  }
  function swapHtml() {
    const n = spare();
    return `<div class="ga-swap"><b>🔁 重複的公仔換獎勵</b>${n ? `<span>你有 <b>${n}</b> 個多的公仔（每種都會幫你留 1 個），想換哪一種？</span><div class="ga-row c"><button class="btn btn-orange" data-swap="star">換 ⭐ 星星 ×${n * EX_STAR}</button><button class="btn btn-orange" data-swap="xp">換 📘 經驗值 +${n * EX_XP}</button></div>` : `<span>現在沒有多的公仔。轉到重複的，每個可以換 ${EX_STAR}⭐ 或 ${EX_XP} 經驗值。</span>`}</div>`;
  }
  function boxHtml() {
    const G = data();
    return `<p class="ga-hint">點一個公仔，聽聽看怎麼唸。集滿一組 6 個，送狗狗<b>限定裝飾</b>！</p>${swapHtml()}${SETS.map(s => { const n = s.figs.filter(x => G.figs[x[0]]).length; return `<div class="ga-shelf" style="--c:${s.color}"><h4>${s.name}　${n}／6 ${G.sets[s.id] ? '✅' : ''}</h4><div>${s.figs.map(x => { const f = BY[x[0]], c = G.figs[f.id] ? 1 + spareOf(f.id) : 0; return c ? `<button class="ga-it" data-fig="${f.id}"><span>${f.ico}</span><b>${f.name}</b>${c > 1 ? `<i>×${c}</i>` : ''}</button>` : '<span class="ga-it no"><span>❓</span><b>還沒收集到</b></span>'; }).join('')}</div></div>`; }).join('')}<div class="ga-note" aria-live="polite"></div>`;
  }
  function head() { const e = ov && ov.querySelector('.ga-head'); if (e) e.innerHTML = `<b>🎰 國語扭蛋機</b><span>⚡ ${bar(rest())}</span><span class="ga-left">${demoOn() ? '👑 不限次數' : `可以轉 <b>${left()}</b> 次`}</span>`; }
  function show(v) {
    view = v;
    if (M) { M.stop(); M = null; }
    if (ov && !ov.isConnected) ov = null;
    if (!ov) {
      css();
      ov = document.createElement('div'); ov.className = 'ga-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '國語扭蛋機');
      ov.innerHTML = '<div class="ga-panel"><button class="ga-x" data-gacha="close" aria-label="關閉">✕</button><div class="ga-head"></div><div class="ga-body"></div></div>';
      PuppyShell.layer().appendChild(ov);
      ov.addEventListener('click', e => { if (e.target === ov && !(M && M.busy)) close(); });
    }
    head();
    const b = ov.querySelector('.ga-body'), n = left();
    if (v === 'box') {
      b.innerHTML = boxHtml() + `<div class="ga-row c"><button class="btn btn-orange" data-gacha="spin">🎰 回扭蛋機</button></div>`;
      b.querySelectorAll('[data-swap]').forEach(x => x.addEventListener('click', () => {
        const r = swap(x.dataset.swap); if (!r) return;
        show('box'); snd('win');
        const e = ov.querySelector('.ga-swap span'); e.textContent = `🎉 ${r.text.replace('🔁 ', '')}！`; e.className = 'ok'; e.setAttribute('role', 'status');
      }));
      b.querySelectorAll('[data-fig]').forEach(x => x.addEventListener('click', () => { const f = BY[x.dataset.fig]; b.querySelectorAll('.on').forEach(y => y.classList.remove('on')); x.classList.add('on'); note(`${f.name}（${f.zy}）：${f.mean}`); talk(f); }));
    } else {
      b.innerHTML = `<div class="ga-stage">${machineSvg(false)}</div><div class="ga-prog"><i></i></div><div class="ga-note" aria-live="polite">${n ? '👉 用手指轉動黃色旋鈕，轉一整圈！也可以按下面的「轉一次」。' : `能量還差 ${NEED - rest()} 格。去挑戰國語關卡就會增加！`}</div>
        <div class="ga-row c">${n ? '<button class="btn btn-orange ga-go">🎰 轉一次</button>' : ''}<button class="btn btn-soft" data-gacha="box">🏆 收藏櫃</button>${n ? '' : '<button class="btn btn-orange" data-gacha="close">去挑戰國語關卡</button>'}</div>`;
      M = startMachine();
    }
  }
  function close() {
    if (M) { M.stop(); M = null; }
    if (ov) { ov.remove(); ov = null; }
    document.querySelectorAll('.ga-pass [data-gacha="spin"]').forEach(b => { b.textContent = left() ? `🎰 去轉扭蛋（${demoOn() ? '不限次數' : left() + ' 次'}）` : '🎰 看看扭蛋機'; });
    try { if (H.refresh) H.refresh(); } catch (e) { /* 忽略 */ }
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-gacha]'); if (!t || !H) return; const v = t.dataset.gacha; if (v === 'close') close(); else show(v); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ov && !(M && M.busy)) close(); });

  function css() {
    if (document.getElementById('gaCss')) return;
    const s = document.createElement('style'); s.id = 'gaCss';
    s.textContent = `.ga-card{display:flex;gap:16px;align-items:center;background:linear-gradient(135deg,#fff0f3,#fff8e1);border:3px solid #ffc9d6;border-radius:22px;padding:12px 16px;margin:14px 0}
.ga-mini{flex:0 0 118px}.ga-mini svg{display:block;width:100%}.ga-txt{display:flex;flex-direction:column;gap:8px;line-height:1.6;min-width:0}.ga-txt>b{font-size:1.3rem;color:#b4235a}
.ga-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.ga-row.c{justify-content:center;margin-top:10px}
.ga-bar{display:inline-flex;gap:4px;vertical-align:middle}.ga-bar i{width:26px;height:14px;border-radius:7px;background:#eadfd3;border:2px solid #d9c5ae}.ga-bar i.on{background:#ffb300;border-color:#e08e00}
.ga-hot{animation:gaHot 1.6s ease-in-out infinite}@keyframes gaHot{50%{transform:scale(1.05)}}
.ga-pass{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:center;background:#fff3d6;border:2px dashed #ffb300;border-radius:16px;padding:8px 12px;margin:8px auto;max-width:640px;font-weight:700}
.ga-ov{position:fixed;inset:0;z-index:9000;background:rgba(40,30,24,.55);display:flex;align-items:center;justify-content:center;padding:10px}
.ga-panel{position:relative;background:#fffdf6;border-radius:24px;width:100%;max-width:560px;max-height:96vh;overflow:auto;padding:14px 16px 16px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.3)}
.ga-x{position:absolute;right:10px;top:8px;width:44px;height:44px;border:0;border-radius:50%;background:#f3e6d8;font-size:1.2rem;font-weight:900;color:#6d4c41;cursor:pointer}
.ga-head{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;justify-content:center;padding:4px 48px 6px 8px;font-size:1.05rem;color:#4a3b32}.ga-head>b{color:#b4235a;font-size:1.2rem}
.ga-stage{position:relative;height:min(440px,58vh);display:flex;justify-content:center}.ga-stage .ga-svg{height:100%;max-width:100%}
.ga-knob{cursor:grab;touch-action:none;outline-offset:4px}.ga-stage .ga-knob:focus-visible circle{stroke:#1e88e5}
.ga-drop{animation:gaDrop .7s cubic-bezier(.3,1.5,.6,1)}@keyframes gaDrop{from{transform:translateY(-34px);opacity:0}}
.ga-prog{height:10px;border-radius:9px;background:#eee1d3;max-width:300px;margin:6px auto;overflow:hidden}.ga-prog i{display:block;height:100%;width:0;background:#ffb300}
.ga-note{font-weight:800;color:#6d4c41;min-height:1.6em;line-height:1.6;margin:4px 0}
.ga-cap{position:absolute;left:50%;top:46%;width:170px;height:170px;margin:-85px 0 0 -85px;border:0;background:none;cursor:pointer;animation:gaIn .4s ease-out,gaShake 1.2s .5s ease-in-out infinite;padding:0;font-family:inherit}
@keyframes gaIn{from{transform:translateY(150px) scale(.2)}}@keyframes gaShake{0%,60%,100%{transform:rotate(0)}70%{transform:rotate(-9deg)}80%{transform:rotate(9deg)}90%{transform:rotate(-5deg)}}
.ga-half{position:absolute;left:0;width:170px;height:85px;box-sizing:border-box;border:4px solid rgba(0,0,0,.14);transition:transform .45s,opacity .45s}.ga-half.t{top:0;border-radius:85px 85px 0 0}.ga-half.d{bottom:0;border-radius:0 0 85px 85px;background:#fffdf8}
.ga-cap.open{animation:none}.ga-cap.open .t{transform:translateY(-90px) rotate(-22deg);opacity:0}.ga-cap.open .d{transform:translateY(60px);opacity:0}
.ga-tap{position:absolute;left:8px;right:8px;top:66px;background:#ff7043;color:#fff;font-weight:900;border-radius:99px;padding:6px 0;font-size:1.05rem}.ga-cap.open .ga-tap{opacity:0}
.ga-res{border:4px solid var(--c);border-radius:22px;padding:12px;background:#fff;color:#3b3229;position:relative}.ga-tag{display:inline-block;background:var(--c);color:#fff;font-weight:900;border-radius:99px;padding:4px 16px}.ga-tag.old{background:#a1887f}
.ga-fig{font-size:6rem;line-height:1.25;animation:gaPop .5s ease-out}@keyframes gaPop{from{transform:scale(.2);opacity:0}}.ga-name{font-size:1.7rem}.ga-zy{color:#8a6d5a;font-weight:700}
.ga-res p{margin:8px 0;line-height:1.6;font-weight:700}.ga-res ul{list-style:none;margin:8px auto;padding:8px 12px;background:#fff8e1;border-radius:14px;line-height:1.8;font-weight:700;max-width:440px}.ga-set{font-weight:900;color:#d84315;font-size:1.15rem}
.ga-swap{background:#fff3d6;border:2px dashed #ffb300;border-radius:16px;padding:8px 12px;margin:8px 0;line-height:1.6;color:#4a3b32}.ga-swap>b{display:block;color:#b4235a}.ga-swap .ga-row{margin-top:6px}.ga-swap .ok{font-weight:900;color:#d84315;font-size:1.1rem}
.ga-hint{margin:4px 0;line-height:1.6}.ga-shelf{background:#fff;border:3px solid var(--c);border-radius:18px;padding:6px 10px 10px;margin:8px 0}.ga-shelf h4{margin:2px 0 6px;text-align:left;color:#4a3b32}.ga-shelf>div{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.ga-it{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;border:2px solid #efe2d2;border-radius:14px;background:#fffaf3;padding:6px 2px;font-family:inherit;cursor:pointer;color:#4a3b32;min-width:0}.ga-it span{font-size:2rem;line-height:1.2}.ga-it b{font-size:.82rem}.ga-it i{position:absolute;right:3px;top:2px;font-size:.75rem;font-weight:900;font-style:normal;color:#e65100}.ga-it.no{opacity:.45;cursor:default}.ga-it.on{border-color:#ff7043;background:#fff0e0}
@media(max-width:560px){.ga-card{flex-direction:column;text-align:center}.ga-mini{flex:none;width:112px}.ga-row{justify-content:center}.ga-shelf>div{grid-template-columns:repeat(3,1fr)}}`;
    document.head.appendChild(s);
  }

  // ── 自我測試 ──（用假的存檔，不碰真的資料）
  function checkAll() {
    const e = [], keepH = H, L = window.PuppyLab, keepW = L.ctx.wins, keepG = window.PuppyGift;
    const wins = {}, zh = [].concat(...L.LABS.filter(l => l.home === 'zh').map(l => window[l.mod].LEVELS.map(v => v.id)));
    let st = {}, stars = 0, xp = 0, wear = 0, day = '2026-01-01';
    try {
      L.ctx.wins = id => wins[id] || 0;
      window.PuppyGift = { addItem() { }, addWear() { wear++; return { text: '測試裝飾' }; } };
      H = { getState: () => st, save() { }, addStars: n => { stars += n; }, addXp: n => { xp += n; }, today: () => day, ITEMS: keepH.ITEMS };
      if (FIGS.length !== 24 || new Set(FIGS.map(f => f.id)).size !== 24 || SETS.some(s => s.figs.length !== 6)) e.push('公仔數量');
      if (GIFTS.some(g => g[0] === 'item' && !H.ITEMS[g[1]])) e.push('小禮物的道具不存在');
      if (left() !== 0 || draw()) e.push('還沒過關就能轉');
      wins[zh[0]] = 1; const p = onPass(zh[0], true, 2); if (p.add !== 3 || left() !== 1 || rest() !== 0) e.push('第一次過關應該可以轉 1 次');
      if (onPass(zh[0], false, 2).add !== 1 || onPass(zh[0], false, 3).add !== 2 || onPass(zh[0], false, 3).add !== 0) e.push('複習能量、同一關一天 2 次');
      onPass(zh[1], false, 3); if (onPass(zh[2], false, 3).add !== 1 || onPass(zh[3], false, 3).add !== 0 || left() !== 3) e.push('複習能量每天最多 6 格');
      day = '2026-01-02'; if (onPass(zh[0], false, 1).add !== 1 || Object.keys(st.gacha.rc).length !== 1) e.push('隔天可以再算');
      const a = JSON.parse(JSON.stringify(st)), b = JSON.parse(JSON.stringify(st)); draw();
      if (window.PuppyMerge) { const m = window.PuppyMerge.merge({ gacha: st.gacha, saved_at: 1 }, { gacha: a.gacha, saved_at: 2 }).gacha; if (m.used !== 1 || Object.keys(m.figs).length !== 1 || m.rv['2026-01-01'] !== 6) e.push('同步合併'); }
      // 一直轉到收集完：每次都有東西、不會連續兩次重複、4 組都送裝飾
      st = b; st.gacha.rv = { x: 600 }; let n = 0, last = true;
      while (Object.keys(st.gacha.figs).length < 24 && n < 100) { const r = draw(); n++; if (!r.lines.length) e.push('有扭蛋是空的'); if (!r.isNew && !last) e.push('連續兩次重複'); last = r.isNew; }
      if (n > 48 || wear !== 4) e.push(`收集完要 ${n} 次、送 ${wear} 個裝飾`);
      if (draw().isNew) e.push('全部收集完還說是新的');
      // 重複的公仔換獎勵：每種留 1 個、不能重複換、兩台同步不會變回來
      st = { gacha: { figs: { a1: 3, a2: 1, b1: 2 } } }; stars = 0; xp = 0;
      const old = JSON.parse(JSON.stringify(st)), sw = spare(), r1 = swap('star');
      if (sw !== 3 || r1.n !== 3 || stars !== 3 * EX_STAR || xp || spare() !== 0 || swap('xp') || st.gacha.figs.a1 !== 3) e.push('重複公仔換星星');
      if (window.PuppyMerge) { st = { gacha: window.PuppyMerge.merge({ gacha: st.gacha, saved_at: 1 }, { gacha: old.gacha, saved_at: 2 }).gacha }; if (spare() !== 0) e.push('換過的公仔同步後又出現'); }
      st.gacha.figs.a2 = 2; if (!swap('xp') || xp !== EX_XP || stars !== 3 * EX_STAR) e.push('重複公仔換經驗值');
      if (/url\(#|filter/.test(machineSvg(false))) e.push('用了 iPad 畫不出來的濾鏡');
    } catch (x) { e.push('檢查程式出錯：' + x.message); }
    finally { H = keepH; L.ctx.wins = keepW; window.PuppyGift = keepG; }
    api._t.errs = e; return !e.length;
  }
  const api = {
    mount(h) { H = h; }, onPass, passHtml, cardHtml, open: show, close, left, isOpen: () => !!ov,
    _t: { errs: [], checkAll, FIGS, SETS, draw, data, energy, rest, spare, swap, machine: () => M }
  };
  window.PuppyGacha = api;
})();
