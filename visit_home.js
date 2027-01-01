// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 🏠 寵物作客的「我的家」（v3.120.0）
// 作客的房間擺的都是主人自己努力來的東西：公仔、夥伴、換來的裝飾、娃娃、獎盃、書、小樹、星星罐……東西越多，家裡越熱鬧。
// 只讀主人這一台的紀錄（app.js 的 home() 給），不寫存檔，也不放進 QR Code 和代碼；沒有姓名、座號、照片。
// 這個檔案只管：有哪些東西、畫在哪裡、怎麼說。舞台和流程在 visit.js。
(function () {
  'use strict';
  const EMOJI = '"PuppyEmoji","Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif', TAU = Math.PI * 2;
  const em = (c, ch, x, y, sz) => { c.font = `${sz}px ${EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4a3b32'; c.fillText(ch, x, y); };
  const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const dash = (c, x, y, w, h, r) => { c.save(); c.setLineDash([4, 4]); c.lineWidth = 1.6; c.strokeStyle = 'rgba(74,59,50,.38)'; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); c.restore(); };
  const steps = (n, list) => list.filter(q => n >= q).length;
  const WOOD = '#b98552', DARK = '#8f5f36', IN = '#f6e6cd';

  // d（app.js 給）：{ sets:[{name,color,figs:[[id,圖,名]]}], figs:{id:1}, pals:[pid…], palAll, pal(c,x,y,r,pid), wear:[[圖,名,是不是用星星換的]…], wearAll,
  //   dolls, cups:[[圖,名,有沒有,怎麼來]…], eng, math, hw, days, streak, stamps, paint, paintAll, stars }
  const books = d => d.eng + d.math + d.hw;
  const lastOf = L => L[L.length - 1];
  const ITEMS = [
    { id: 'figs', ico: '🎰', name: '公仔櫃', at: [212, 20, 172, 116], got: d => Object.keys(d.figs).length, need: d => d.sets.reduce((n, s) => n + s.figs.length, 0), unit: '個', how: '國語扭蛋機轉到的公仔會站上來。集滿一組，那一排會變成金色。',
      show: d => d.sets.flatMap(s => s.figs.filter(f => d.figs[f[0]]).map(f => f[1])),
      talk: (d, n) => { const L = d.sets.flatMap(s => s.figs.filter(f => d.figs[f[0]])), f = L[n % L.length]; return [`哇！你收集了|${L.length} 個公仔！`, `我最喜歡這個|「${f[2]}」！`]; } },
    { id: 'pals', ico: '🖼️', name: '夥伴照片牆', at: [112, 26, 92, 100], got: d => d.pals.length, need: d => d.palAll, unit: '位', how: '認識新的夥伴，牆上就多一張照片。牆上掛的是最要好的 4 位。',
      talk: d => ['牆上好多照片！', `我們家認識了|${d.pals.length} 位夥伴喔！`] },
    { id: 'wear', ico: '🎩', name: '衣帽架', at: [602, 40, 36, 200], got: d => d.wear.length, need: d => d.wearAll, unit: '件', how: '用星星換的、活動拿到的裝飾會掛在這裡，新的掛最上面。',
      show: d => d.wear.map(w => w[0]),
      talk: (d, n) => { const w = d.wear[n % Math.min(6, d.wear.length)]; return [`這個「${w[1]}」|好好看！`, w[2] ? '這是主人用|存的星星換來的！' : '這是主人努力|得到的禮物！']; } },
    { id: 'cups', ico: '🏆', name: '獎盃', at: [228, 146, 108, 32], got: d => d.cups.filter(q => q[2]).length, need: d => d.cups.length, unit: '座', how: '',
      show: d => d.cups.filter(q => q[2]).map(q => q[0]),
      talk: (d, n) => { const L = d.cups.filter(q => q[2]), q = L[n % L.length]; return [`有 ${L.length} 座獎盃！|好厲害！`, `這座是「${q[1]}」|的獎盃！`]; } },
    { id: 'books', ico: '📚', name: '書櫃', at: [228, 178, 108, 62], got: books, need: () => 120, unit: '次', how: '外語教室、數學關卡、自我打卡每完成 5 次，書櫃多 1 本書。',
      talk: d => ['好大的書櫃！', `主人已經完成|${books(d)} 次學習了！`] },
    { id: 'dolls', ico: '🧸', name: '娃娃堆', at: [418, 186, 56, 56], got: d => d.dolls, need: () => 20, unit: '個', how: '夾娃娃機夾到越多，娃娃堆越高。',
      talk: d => ['好多娃娃！|可以抱一下嗎？', `可以啊！主人在|娃娃機夾到 ${d.dolls} 個！`] },
    { id: 'tree', ico: '🌳', name: '學習小樹', at: [4, 126, 66, 118], got: d => d.days, need: () => 20, unit: '天', how: '有學習的日子，小樹就會長高。滿 20 天會結果子。',
      talk: d => ['這棵小樹|是誰種的？', `主人學習 ${d.days} 天，|它就長這麼大！`] },
    { id: 'jar', ico: '⭐', name: '星星罐', at: [74, 184, 40, 58], got: d => d.stars, need: () => 1000, unit: '顆', how: '從以前到現在賺到的星星，換東西用掉了也不會變少。',
      talk: d => ['星星罐|閃閃發亮！', `主人一共賺了|${d.stars} 顆星星！`] },
    { id: 'paint', ico: '🎨', name: '彩虹畫', at: [392, 24, 80, 58], got: d => d.paint, need: d => d.paintAll, unit: '關', how: '小畫家魔法學院過越多關，彩虹的顏色越多。',
      talk: d => ['這張畫|好漂亮！', `主人在小畫家|過了 ${d.paint} 關！`] },
    { id: 'streak', ico: '🔥', name: '連續學習獎牌', at: [392, 88, 37, 48], got: d => d.streak, need: () => 30, unit: '天', how: '連續學習 3 天銅牌、7 天銀牌、14 天金牌、30 天彩虹牌。',
      talk: d => ['這面獎牌|是怎麼來的？', `主人連續學習|${d.streak} 天得到的！`] },
    { id: 'stamps', ico: '🌸', name: '老師蓋章獎狀', at: [435, 88, 37, 48], got: d => d.stamps, need: () => 20, unit: '次', how: '老師蓋章越多次，獎狀上的花越多。',
      talk: d => ['哇！|有老師的獎狀！', `老師幫主人|蓋了 ${d.stamps} 次章！`] }
  ];
  const BY = Object.fromEntries(ITEMS.map(a => [a.id, a]));
  const LEVELS = [[0, '剛搬來的家'], [0.08, '溫暖的家'], [0.3, '熱鬧的家'], [0.6, '閃亮亮的家'], [0.9, '夢想中的家']];
  function list(d) {
    return ITEMS.map(a => { const n = Math.max(0, Math.floor(+a.got(d) || 0)), need = Math.max(1, a.need(d)); return Object.assign({}, a, { n, need, k: Math.min(1, n / need), how: a.id === 'cups' ? d.cups.filter(q => !q[2]).map(q => q[3]).join('；') || '全部拿到了！' : a.how }); });
  }
  const rate = d => { const L = list(d); return L.reduce((s, a) => s + a.k, 0) / L.length; };
  const level = d => { const k = rate(d); return LEVELS.filter(q => k >= q[0]).pop()[1]; };

  // ── 畫（房間背景只畫一次，不會每一格都重畫）──
  function draw(c, d) {
    c.save();
    // 天花板的燈串：全部的收藏加起來越多，亮的燈越多
    const N = 18, on = Math.round(rate(d) * N), col = ['#ff6b6b', '#ffd84d', '#4fc3f7', '#81d68b', '#c792ea'];
    c.strokeStyle = '#8a7768'; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i < 6; i++) { c.moveTo(i * 107, 2); c.quadraticCurveTo(i * 107 + 53, 16, (i + 1) * 107, 2); } c.stroke();
    for (let i = 0; i < N; i++) {
      const x = 18 + i * 35.5, u = (x % 107) / 107, y = 2 + 28 * u * (1 - u) + 5;
      if (i < on) { c.globalAlpha = 0.3; c.fillStyle = col[i % 5]; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); c.globalAlpha = 1; }
      c.fillStyle = i < on ? col[i % 5] : '#dcd6cc'; c.beginPath(); c.arc(x, y, 4.2, 0, TAU); c.fill();
    }
    ITEMS.forEach(a => PAINT[a.id](c, d, ...a.at));
    c.restore();
  }
  const PAINT = {
    figs(c, d, x, y, w, h) {
      box(c, x, y, w, h, 7, DARK); box(c, x + 4, y + 4, w - 8, h - 8, 4, IN);
      d.sets.slice(0, 4).forEach((s, r) => {
        const y0 = y + 4 + r * 27, all = s.figs.every(f => d.figs[f[0]]);
        if (all) box(c, x + 4, y0, w - 8, 26, 3, '#ffe28a');
        c.fillStyle = all ? '#e0a100' : WOOD; c.fillRect(x + 4, y0 + 24, w - 8, 3.5);
        s.figs.forEach((f, i) => {
          const fx = x + 19 + i * 26.8;
          if (d.figs[f[0]]) { c.fillStyle = s.color; c.beginPath(); c.ellipse(fx, y0 + 23, 10, 3, 0, 0, TAU); c.fill(); em(c, f[1], fx, y0 + 13, 20); } else { c.fillStyle = 'rgba(120,85,50,.2)'; c.beginPath(); c.arc(fx, y0 + 15, 6.5, 0, TAU); c.fill(); }
        });
      });
    },
    pals(c, d, x, y) {
      for (let i = 0; i < 4; i++) {
        const fx = x + (i % 2) * 47, fy = y + (i > 1) * 51, p = d.pals[i];
        if (!p) { dash(c, fx + 1, fy + 1, 42, 46, 4); continue; }
        box(c, fx, fy, 44, 48, 4, ['#f0883e', '#3d8fd6', '#2fa86b', '#c65fa0'][i]); box(c, fx + 4, fy + 4, 36, 40, 2, '#fffdf8');
        c.save(); c.beginPath(); c.rect(fx + 4, fy + 4, 36, 40); c.clip(); try { d.pal(c, fx + 22, fy + 25, 15, p); } catch (e) { /* 照片畫不出來就留白 */ } c.restore();
      }
    },
    wear(c, d, x, y, w, h) {
      const m = x + w / 2; c.fillStyle = WOOD; c.fillRect(m - 2.5, y, 5, h - 4); box(c, m - 13, y + h - 7, 26, 6, 3, DARK);
      c.fillStyle = DARK; c.beginPath(); c.arc(m, y, 5, 0, TAU); c.fill();
      for (let i = 0; i < 6; i++) { const yy = y + 19 + i * 29; c.fillStyle = DARK; c.fillRect(m - 8, yy - 12, 16, 3); if (d.wear[i]) em(c, d.wear[i][0], m, yy, 24); }
    },
    cups(c, d, x, y, w, h) {
      const g = w / d.cups.length;
      d.cups.forEach((q, i) => { const cx = x + g * (i + 0.5); if (q[2]) { em(c, '🏆', cx, y + h - 12, 22); } else { c.fillStyle = 'rgba(74,59,50,.16)'; c.beginPath(); c.arc(cx, y + h - 15, 6, 0, TAU); c.fillRect(cx - 1.5, y + h - 10, 3, 7); c.fillRect(cx - 5, y + h - 4, 10, 3); c.fill(); } });
    },
    books(c, d, x, y, w, h) {
      box(c, x, y, w, h, 4, DARK); box(c, x + 4, y + 4, w - 8, h - 8, 2, IN); c.fillStyle = WOOD; c.fillRect(x + 4, y + 29, w - 8, 3);
      // 藍＝英語、橘＝數學、綠＝打卡
      const n = Math.min(24, Math.floor(books(d) / 5)), all = books(d) || 1, a = Math.round(n * d.eng / all), b = Math.round(n * (d.eng + d.math) / all);
      for (let i = 0; i < n; i++) { const r = Math.floor(i / 12), hh = 18 + (i * 7) % 5, bx = x + 7 + (i % 12) * 8; box(c, bx, y + (r ? 57 : 29) - hh, 7, hh, 1, i < a ? '#4a90d9' : i < b ? '#f0883e' : '#4caf7a'); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(bx + 1.5, y + (r ? 57 : 29) - hh + 4, 4, 2.5); }
    },
    dolls(c, d, x, y, w, h) {
      const n = steps(d.dolls, [1, 3, 6, 10, 15, 20]), P = [[14, 0], [42, 0], [28, 2], [20, 18], [37, 18], [28, 34]], G = ['🧸', '🐰', '🐻', '🐧', '🐶', '👑'];
      if (!n) { c.fillStyle = 'rgba(74,59,50,.14)'; c.beginPath(); c.ellipse(x + 28, y + h - 5, 24, 6, 0, 0, TAU); c.fill(); return; }
      for (let i = 0; i < n; i++) em(c, G[i], x + P[i][0], y + h - 13 - P[i][1], 27);
    },
    tree(c, d, x, y, w, h) {
      const g = Math.min(1, d.days / 20), m = x + w / 2, b = y + h;
      const top = b - 26 - 52 * g;
      c.strokeStyle = '#9a6b3f'; c.lineWidth = 2.5 + 5 * g; c.lineCap = 'round'; c.beginPath(); c.moveTo(m, b - 20); c.lineTo(m, top + 6); c.stroke();
      if (d.days < 1) { c.fillStyle = '#9ccc65'; c.beginPath(); c.arc(m, b - 28, 4, 0, TAU); c.fill(); } else if (d.days < 4) { c.fillStyle = '#66bb6a'; [-1, 1].forEach(s => { c.beginPath(); c.ellipse(m + s * 8, top, 9, 5, s * -0.5, 0, TAU); c.fill(); }); } else {
        const r = 11 + 13 * g; [['#4caf50', 0, -r * 0.7], ['#57b85b', -r * 0.8, 0], ['#57b85b', r * 0.8, 0], ['#6cc670', 0, r * 0.15]].forEach(q => { c.fillStyle = q[0]; c.beginPath(); c.arc(m + q[1] * 0.8, top + q[2] * 0.8, r * 0.85, 0, TAU); c.fill(); });
        const n = d.days >= 20 ? 6 : d.days >= 10 ? 4 : 0; for (let i = 0; i < n; i++) { const a = i * 2.4; c.fillStyle = d.days >= 20 ? '#ff5252' : '#ffb7d5'; c.beginPath(); c.arc(m + Math.cos(a) * r * 0.85, top + Math.sin(a) * r * 0.8, 4, 0, TAU); c.fill(); }
      }
      c.fillStyle = '#e07b4f'; c.beginPath(); c.moveTo(m - 17, b - 22); c.lineTo(m + 17, b - 22); c.lineTo(m + 12, b); c.lineTo(m - 12, b); c.fill(); box(c, m - 19, b - 26, 38, 7, 2, '#c9653c');
    },
    jar(c, d, x, y, w, h) {
      const k = Math.min(1, d.stars / 1000), t = y + 10, H = h - 12;
      box(c, x + 2, t, w - 4, H, 9, 'rgba(255,255,255,.72)');
      const n = d.stars ? Math.max(1, Math.round(k * 12)) : 0;
      for (let i = 0; i < n; i++) em(c, '⭐', x + 10 + (i % 3) * 10, t + H - 8 - Math.floor(i / 3) * 10, 13);
      c.strokeStyle = '#7fb0cc'; c.lineWidth = 2; c.beginPath(); c.roundRect(x + 2, t, w - 4, H, 9); c.stroke(); box(c, x + 5, y + 4, w - 10, 8, 3, '#f0883e');
    },
    paint(c, d, x, y, w, h) {
      box(c, x, y, w, h, 5, '#d9a441'); box(c, x + 5, y + 5, w - 10, h - 10, 2, '#fffdf8');
      const n = Math.ceil(Math.min(1, d.paint / d.paintAll) * 7), C = ['#8e63ce', '#5c6bc0', '#42a5f5', '#66bb6a', '#ffd54f', '#ffa040', '#ef5350'];
      c.save(); c.beginPath(); c.rect(x + 5, y + 5, w - 10, h - 10); c.clip(); c.lineWidth = 3.6;
      C.forEach((q, i) => { c.strokeStyle = i < n ? q : '#e6e0d8'; c.beginPath(); c.arc(x + w / 2, y + h - 9, 9 + i * 3.6, Math.PI, TAU); c.stroke(); });
      if (n) { c.fillStyle = '#8bd18f'; c.fillRect(x + 5, y + h - 11, w - 10, 7); } c.restore();
    },
    streak(c, d, x, y, w) {
      const t = steps(d.streak, [3, 7, 14, 30]), m = x + w / 2;
      if (!t) { dash(c, x + 3, y + 2, w - 6, 43, 6); return; }
      c.fillStyle = '#e0524a'; c.beginPath(); c.moveTo(m - 13, y); c.lineTo(m + 1, y); c.lineTo(m + 5, y + 24); c.lineTo(m - 3, y + 24); c.fill(); c.fillStyle = '#3d8fd6'; c.beginPath(); c.moveTo(m + 13, y); c.lineTo(m - 1, y); c.lineTo(m - 5, y + 24); c.lineTo(m + 3, y + 24); c.fill();
      c.fillStyle = ['#cd8b52', '#c3ccd4', '#ffcf33', '#ff8ac2'][t - 1]; c.beginPath(); c.arc(m, y + 32, 14, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); em(c, '🔥', m, y + 32, 16);
    },
    stamps(c, d, x, y, w, h) {
      if (!d.stamps) { dash(c, x + 1, y + 2, w - 2, 43, 4); return; }
      box(c, x, y, w, h - 1, 3, '#d64545'); box(c, x + 3, y + 3, w - 6, h - 7, 1, '#fff8e1');
      const n = steps(d.stamps, [1, 6, 12, 20]); [[11, 14], [26, 14], [11, 32], [26, 32]].slice(0, n).forEach(q => em(c, '🌸', x + q[0], y + q[1], 14));
    }
  };

  // 老師展示用：把家擺成 k（0 剛搬來～1 全部擺滿）的樣子。只是畫面，不會寫進紀錄。d 要有 allPals、allWear
  function demo(d, k) {
    const cut = L => L.slice(0, Math.round(L.length * k)), n = q => Math.round(q * k);
    return Object.assign({}, d, {
      figs: Object.fromEntries(cut(d.sets.flatMap(s => s.figs.map(f => [f[0], 1])))), pals: k ? cut(d.allPals.slice().reverse()) : d.allPals.slice(0, 1), wear: cut(d.allWear), cups: d.cups.map((q, i) => [q[0], q[1], i < n(d.cups.length), q[3]]),
      eng: n(50), math: n(50), hw: n(50), days: n(20), streak: n(30), stamps: n(20), paint: n(d.paintAll), dolls: n(20), stars: n(1000)
    });
  }
  const hit = (x, y) => { const L = ITEMS.filter(a => x >= a.at[0] - 3 && x <= a.at[0] + a.at[2] + 3 && y >= a.at[1] - 3 && y <= a.at[1] + a.at[3] + 3); return L.length ? L[0].id : ''; };
  // 點一下：名字、有多少、怎麼變多
  function card(d, id) { const a = list(d).find(q => q.id === id); return a && { title: `${a.ico} ${a.name}`, count: `${a.n} ${a.unit}${a.n >= a.need ? '，擺滿了！' : `（滿滿的要 ${a.need} ${a.unit}）`}`, show: a.show ? a.show(d) : [], how: a.how }; }
  // 參觀：挑兩樣有東西的，客人稱讚、主人的寵物介紹。n＝第幾次參觀，每次看不一樣的
  function tour(d, n) {
    const L = list(d).filter(a => a.n > 0), pick = L.length > 2 ? [L[(n * 2) % L.length], L[(n * 2 + 1) % L.length]] : L;
    return pick.map(a => ({ id: a.id, x: a.at[0] + a.at[2] / 2, at: a.at, say: BY[a.id].talk(d, n) }));
  }
  function html(d) {
    const L = list(d);
    return `<h4>🏠 我的家 <span>${level(d)}</span></h4><p>作客的房間擺的是主人自己的收藏，東西越多越熱鬧。點房間裡的東西，會告訴你怎麼變多。</p><ul>${L.map(a => `<li class="${a.n ? 'ok' : ''}"><span class="ic" aria-hidden="true">${a.ico}</span><div><b>${a.name}</b><small>${a.n} / ${a.need} ${a.unit}</small><span class="bar"><i style="width:${Math.round(a.k * 100)}%"></i></span><small>${a.how}</small></div></li>`).join('')}</ul>`;
  }
  window.PuppyHome = { ITEMS, list, rate, level, draw, demo, hit, card, tour, html };
})();
