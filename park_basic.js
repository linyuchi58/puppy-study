// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》小狗樂園第四批活動（v3.161.0）：最基礎的四種
//   找影子、顏色混一混（玩一玩）；比一比、接下來是誰（數一數）
// 老師 2026-12-31：「不用另開一個「小小孩」分頁，因為有些小學生低成就孩子的程度也像幼兒園」→ 放在現有分頁，畫面和大人設定都不寫年齡
// 出題、提示、升降級都用 park_life.js 的 choose（kit），這裡只放題目
(function () {
  'use strict';
  window.PuppyParkBasic = function (A, K) {
    const { shuf, pick, say, snd, note, later, idle, tap, bits } = A, { choose, begin, el, mid, ask, pickNew, T } = K, S = () => A.S();
    const L2 = s => s.split(',').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; });

    // ════ 找影子 ════
    // 前面幾級用外形差很多的；最後一級同一類，要看仔細
    const SA = L2('🐘 大象,🍌 香蕉,☂️ 雨傘,🚲 腳踏車,🐟 魚,✂️ 剪刀,🔑 鑰匙,🐰 兔子,⭐ 星星,🚀 火箭,🦋 蝴蝶,👖 褲子'), SB = [L2('🐘 大象,🐢 烏龜,🐟 魚,🦋 蝴蝶,🦆 鴨子'), L2('🍎 蘋果,🍌 香蕉,🍇 葡萄,🍓 草莓'), L2('🚲 腳踏車,🚌 公車,🚀 火箭,🚂 火車'), L2('👕 衣服,👖 褲子,🧦 襪子,👟 鞋子,🧢 帽子')];
    const HL = [null, { n: 2, ms: 0, t: '兩個影子選一個，馬上提示' }, { n: 2, ms: 5000, t: '兩個影子選一個' }, { n: 3, ms: 6000, t: '三個影子選一個' }, { n: 3, ms: 7000, rev: 1, t: '看影子，猜是什麼' }, { n: 3, ms: 9000, near: 1, t: '同一類的影子，要看仔細' }];
    const dark = e => `<i class="shd">${e}</i>`;
    function shade(n0) {
      const n = n0 || 0, L = HL[S().shade.lv], P = L.near ? pick(SB) : SA, i = pickNew('shade' + (L.near ? SB.indexOf(P) : ''), P.length), g = P[i], ot = shuf(P.filter((_, j) => j !== i)).slice(0, L.n - 1), q = L.rev ? '這是誰的影子？' : `${g[1]}的影子，是哪一個？`;
      choose({ k: 'shade', n, N: 5, max: HL.length - 1, ms: L.ms, next: shade, q, tip: `${g[1]}的影子在這裡！`, yes: `對了！是${g[1]}！`, head: `<div class="ask"><i class="bg${L.rev ? ' shd' : ''}">${g[0]}</i><span>${L.rev ? '這是誰的影子？' : '找影子'}</span></div>`,
        done: d => d.querySelectorAll('.opt.yes .shd, .ask .shd').forEach(x => x.classList.add('lit')), ops: [g].concat(ot).map(x => ({ h: L.rev ? `<i>${x[0]}</i>` : dark(x[0]), no: L.rev ? `這是${x[1]}。看看影子的樣子，是${g[1]}！` : `這是${x[1]}的影子。${g[1]}的影子在這裡！` })) });
    }

    // ════ 接下來是誰（規律）════
    const PT = [L2('🍎 蘋果,🍌 香蕉,🍇 葡萄'), L2('🐶 小狗,🐱 小貓,🐰 兔子'), L2('⭐ 星星,🌙 月亮,☀️ 太陽'), L2('🚌 公車,🚲 腳踏車,🚀 火箭'), L2('👕 衣服,👖 褲子,👟 鞋子'), L2('👏 拍手,🦶 踏腳,🙌 舉手')];
    // p＝重複的樣子、w＝要排幾個（最後一個是問號）；mid＝問號在中間
    const PL = [null, { p: ['01'], w: [5], n: 2, ms: 0, t: '兩種輪流，馬上提示' }, { p: ['01'], w: [5, 6], n: 2, ms: 6000, t: '兩種輪流' }, { p: ['001', '011'], w: [6, 7], n: 2, ms: 7000, t: '兩個一樣的＋一個不一樣的' }, { p: ['012'], w: [6, 7], n: 3, ms: 8000, t: '三種輪流' }, { p: ['01', '001', '011', '012'], w: [6], n: 3, mid: 1, ms: 9000, t: '中間少了一個' }];
    function pat(n0) {
      const n = n0 || 0, L = PL[S().pat.lv], I = shuf(PT[pickNew('pat', PT.length)]), p = pick(L.p), w = pick(L.w), Q = Array.from({ length: w }, (_, i) => +p[i % p.length]), at = L.mid ? 2 + Math.floor(Math.random() * 3) : w - 1, g = I[Q[at]];
      const ot = shuf([0, 1, 2].filter(i => i !== Q[at] && (L.n > 2 || p.includes(i)))).slice(0, L.n - 1).map(i => I[i]), q = `${Q.map((x, i) => (i === at ? (L.mid ? '嗯？' : '') : I[x][1])).filter(Boolean).join('，')}。${L.mid ? '少了誰？' : '接下來是誰？'}`, one = p.length === 2 ? `${I[+p[0]][1]}，${I[+p[1]][1]}，一直輪流` : `${[...p].map(x => I[+x][1]).join('，')}，一直重複`;
      const d = choose({ k: 'pat', n, N: 5, max: PL.length - 1, ms: L.ms, next: pat, wait: 4200, q, tip: `${one}。這裡是${g[1]}！`, yes: `對了！是${g[1]}！${one}。`, head: `<div class="ptr" style="--n:${w}">${Q.map((x, i) => `<u class="${i === at ? 'q' : ''}">${i === at ? '？' : I[x][0]}</u>`).join('')}</div>`, row: 'low',
        done: e => { const u = e.querySelector('.ptr .q'); u.textContent = g[0]; u.className = 'f hop2'; }, ops: [g].concat(ot).map(x => ({ h: `<i>${x[0]}</i>${x[1]}`, cls: 'w', no: `${x[1]}？再看一次：${one}。這裡是${g[1]}！` })) });
      // 一個一個亮過去，看得出順序
      const us = [...d.querySelectorAll('.ptr u')]; us.forEach((u, i) => later(() => { if (T.cur.over) return; us.forEach(x => x.classList.remove('now')); u.classList.add('now'); }, 300 + i * 620)); later(() => us.forEach(x => x.classList.remove('now')), 300 + w * 620);
      T.cur.pq = { Q, at, w, p };
    }

    // ════ 比一比 ════
    const BG = L2('🐘 隻大象,🐶 隻小狗,🍎 顆蘋果,⚽ 顆球,🐟 條魚,🎁 個禮物'), MN = L2('🍓 草莓,🍪 餅乾,⭐ 星星,🐥 小雞');
    const pen = v => `<svg class="cmp" viewBox="0 0 200 60" aria-hidden="true"><path d="M8 15h${v * 150}l26 15l-26 15h${-v * 150}z" fill="#ffcf3f" stroke="#4a3826" stroke-width="4" stroke-linejoin="round"/><path d="M8 15h16v30h-16z" fill="#ff8fa0" stroke="#4a3826" stroke-width="4"/><path d="M${8 + v * 150 + 17} 25l9 5l-9 5z" fill="#4a3826"/></svg>`;
    const flw = v => { const y = 176 - v * 130; return `<svg class="cmp tall" viewBox="0 0 100 190" aria-hidden="true"><path d="M50 184V${y}" stroke="#3f9d3a" stroke-width="8" stroke-linecap="round"/><path d="M50 170q-26 0 -30 -18q24 -2 30 18zM50 170q26 0 30 -18q-24 -2 -30 18z" fill="#57c46a"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${50 + Math.sin(a * Math.PI / 180) * 15}" cy="${y - Math.cos(a * Math.PI / 180) * 15}" r="12" fill="#ff8ab3" stroke="#4a3826" stroke-width="3"/>`).join('')}<circle cx="50" cy="${y}" r="10" fill="#ffcf3f" stroke="#4a3826" stroke-width="3"/><path d="M10 186h80" stroke="#8a5a32" stroke-width="7" stroke-linecap="round"/></svg>`; };
    // 每一種：[多的說法, 少的說法, 東西的名稱, 畫法, 兩個選的值, 三個選的值, 三個選而且比較接近的值]
    const CM = {
      big: ['大', '小', () => pick(BG), (v, x) => `<i class="cbg" style="--v:${v}">${x[0]}</i>`, [1, 0.4], [1, 0.62, 0.32], [1, 0.74, 0.5]],
      many: ['多', '少', () => pick(MN), (v, x) => `<span class="cmn">${`<u>${x[0]}</u>`.repeat(v)}</span>`, [7, 2], [8, 4, 1], [7, 5, 3]],
      long: ['長', '短', () => ['✏️', '枝鉛筆'], v => pen(v), [1, 0.35], [1, 0.6, 0.25], [1, 0.74, 0.48]],
      tall: ['高', '矮', () => ['🌸', '朵花'], v => flw(v), [1, 0.25], [1, 0.55, 0.15], [1, 0.72, 0.44]]
    };
    const ZL = [null, { c: ['big'], up: 1, v: 4, ms: 0, t: '哪一個大，馬上提示' }, { c: ['big', 'many'], v: 4, ms: 5000, t: '大和小、多和少' }, { c: ['big', 'many', 'long', 'tall'], v: 4, ms: 6000, t: '再加長和短、高和矮' }, { c: ['big', 'many', 'long', 'tall'], v: 5, ms: 7000, t: '三個比，找最大、最小' }, { c: ['big', 'many', 'long', 'tall'], v: 6, ms: 9000, t: '三個比，差一點點，要看仔細' }];
    function size(n0) {
      const n = n0 || 0, L = ZL[S().size.lv], c = CM[L.c[pickNew('size' + S().size.lv, L.c.length)]], V = c[L.v], up = L.up || Math.random() < 0.5, x = c[2](), most = V.length > 2 ? '最' : '比較', w = c[up ? 0 : 1], o = c[up ? 1 : 0], O = up ? V : V.slice().reverse(), q = `哪一${x[1]}${most}${w}？`, cap = O.map((_, i) => (i === 0 ? most.replace('比較', '') + w : i === O.length - 1 ? most.replace('比較', '') + o : '中間'));
      choose({ k: 'size', n, N: 5, max: ZL.length - 1, ms: L.ms, next: size, wait: 3600, q: c === CM.many ? `哪一邊的${x[1]}${most}${w}？` : q, tip: `這個${most}${w}！`, yes: `對了！這個${most}${w}！`, head: ask(`<b class="qs">哪一個${most}<b class="cw">${w}</b>？</b>`), row: 'cmpr',
        done: d => d.querySelectorAll('.opts > .opt').forEach(b => { b.querySelector('.cp').textContent = cap[+b.dataset.i]; b.classList.remove('dim'); }), ops: O.map((v, i) => ({ h: `<div class="cmb">${c[3](v, x)}</div><b class="cp"></b>`, no: i === O.length - 1 ? `這個${most}${o}。${most}${w}的在這裡！` : `這個在中間，還有更${w}的！${most}${w}的在這裡！` })) });
      T.cur.O = O; T.cur.up = up;
    }

    // ════ 顏色混一混 ════
    const CL = { r: ['紅色', '#e0332c'], y: ['黃色', '#ffd21f'], b: ['藍色', '#2b7de0'], w: ['白色', '#ffffff'], ry: ['橘色', '#f5871f'], yb: ['綠色', '#3fa34d'], rb: ['紫色', '#8a4fc8'], rw: ['粉紅色', '#f7a1c4'], yw: ['淡黃色', '#fff0a3'], bw: ['淡藍色', '#a5d3f7'] };
    const mixOf = (a, b) => (a === b ? a : CL[a + b] ? a + b : b + a), cup = k => `<b class="pnt" style="--p:${CL[k][1]}"></b>`;
    const LIKE = { ry: ['🍊', '橘子'], yb: ['🐸', '青蛙'], rb: ['🍇', '葡萄'], rw: ['🐷', '小豬'], yw: ['🐥', '小雞'], bw: ['🧊', '冰塊'] };
    const BL = [null, { free: 1, t: '自己選兩個顏色倒進去，看變成什麼' }, { c: ['ry', 'yb', 'rb'], n: 2, ms: 0, t: '猜會變成什麼顏色，兩個選，馬上提示' }, { c: ['ry', 'yb', 'rb', 'rw'], n: 3, ms: 7000, t: '猜會變成什麼顏色，三個選' }, { c: ['ry', 'yb', 'rb', 'rw'], n: 3, ms: 9000, rev: 1, t: '想要一個顏色，要再加什麼' }];
    function blend(n0) {
      const n = n0 || 0, L = BL[S().blend.lv]; if (L.free) return pour(n);
      const m = L.c[pickNew('blend', L.c.length)], [a, b] = shuf([...m]), nm = k => CL[k][0], ok = L.rev ? b : m;
      const ot = L.rev ? shuf(['r', 'y', 'b', 'w'].filter(x => x !== a && x !== b && !(x === 'w' && !L.c.includes('rw')))).slice(0, L.n - 1) : shuf(['ry', 'yb', 'rb', 'rw'].filter(x => x !== m)).slice(0, L.n - 1);
      const res = `${nm(a)}加${nm(b)}，變成${nm(m)}`, q = L.rev ? `想要${nm(m)}！${nm(a)}，要再加什麼顏色？` : `${nm(a)}加${nm(b)}，會變成什麼顏色？`;
      choose({ k: 'blend', n, N: 4, max: BL.length - 1, ms: L.ms, next: blend, wait: 4400, q, tip: `${res}！`, yes: `對了！${res}！像${LIKE[m][1]}一樣。`, head: `<div class="mxq">${cup(a)}<s>＋</s>${L.rev ? '<b class="pnt qq">？</b>' : cup(b)}<s>＝</s>${L.rev ? cup(m) : '<b class="pnt qq">？</b>'}<em></em></div>`,
        done: d => { const x = d.querySelector('.qq'); x.textContent = ''; x.className = 'pnt hop2'; x.style.setProperty('--p', CL[ok][1]); d.querySelector('.mxq em').textContent = LIKE[m][0]; }, ops: [ok].concat(ot).map(x => ({ h: `${cup(x)}${nm(x)}`, cls: 'w pn', no: L.rev ? `${nm(a)}加${nm(x)}，會變成${nm(mixOf(a, x))}。想要${nm(m)}，要加${nm(b)}！` : `這是${nm(x)}。${res}！` })) });
      T.cur.m = m; T.cur.ab = [a, b];
    }
    // 第 1 級：沒有對錯，隨便倒兩個
    function pour(n) {
      begin('blend', 4, n); const got = []; let over = false;
      const d = el(`<div class="ask"><span>選兩個顏色倒進去！</span></div><div class="pot" id="pot"><b class="pnt big2" id="pb"></b><em></em></div><div class="opts cups">${['r', 'y', 'b', 'w'].map(k => `<button class="opt w pn" data-k="${k}">${cup(k)}${CL[k][0]}</button>`).join('')}</div>`), pb = d.querySelector('#pb'), bs = [...d.querySelectorAll('.opt')], tx = d.querySelector('.ask span');
      say(n ? '再混一次！選兩個顏色。' : '選兩個顏色，倒進去，看看變成什麼！');
      const drop = b => { const c = b.querySelector('.pnt'), a = mid(c), z = mid(pb), f = document.createElement('b'); f.className = 'pnt drop'; f.style.cssText = `--p:${CL[b.dataset.k][1]};left:${a[0]}px;top:${a[1]}px`; d.appendChild(f); void f.offsetWidth; f.style.transform = `translate(-50%,-50%) translate(${z[0] - a[0]}px,${z[1] - a[1]}px) scale(.6)`; later(() => f.remove(), 480); };
      bs.forEach(b => tap(b, () => {
        if (over || (got.length && got.busy)) return; const k = b.dataset.k; got.push(k); got.busy = true; note(got.length > 1 ? 659 : 523, 0, 0.25, 'sine', 0.14); drop(b);
        if (got.length < 2) { later(() => { pb.style.setProperty('--p', CL[k][1]); pb.classList.add('in'); say(`${CL[k][0]}！再選一個！`, true); tx.textContent = `${CL[k][0]}，再加一個！`; got.busy = false; }, 450); return; }
        over = true; const [x, y] = got, m = mixOf(x, y); later(() => { pb.classList.add('stir'); pb.style.setProperty('--p', CL[y][1]); }, 450);
        later(() => { pb.style.setProperty('--p', CL[m][1]); snd.yes(); bits(...mid(pb), 16); if (LIKE[m]) d.querySelector('.pot em').textContent = LIKE[m][0]; tx.textContent = x === y ? `還是${CL[m][0]}！` : `變成${CL[m][0]}！`; say(x === y ? `${CL[x][0]}加${CL[x][0]}，還是${CL[x][0]}！` : `${CL[x][0]}加${CL[y][0]}，變成${CL[m][0]}！像${LIKE[m][1]}一樣。`, true); }, 1500);
        const o = S().blend; A.log('blend', true); if (++o.up >= 8) { o.up = 0; o.lv = 2; } A.save(); later(() => (n + 1 >= 4 ? A.reward() : blend(n + 1)), 6000);
      }));
      let i = 0; idle(() => { if (over || got.busy) return; bs.forEach(b => b.classList.remove('hint')); bs[i++ % 4].classList.add('hint'); say(got.length ? '再選一個顏色！' : '點一個顏色，倒進去！', true); }, 9000);
      T.cur = { k: 'blend', free: 1, bs, got, get over() { return over; } };
    }

    const row = (k, t, X) => [k, t, () => `第 ${S()[k].lv} 級／共 ${X.length - 1} 級（${X[S()[k].lv].t}）`, X.length - 1];
    return {
      games: [['shade', '<span class="shd">🐰</span>', '找影子', '#7a6ff0'], ['blend', '<svg viewBox="0 0 100 100" style="width:1em;height:1em;vertical-align:-.12em" aria-hidden="true"><circle cx="50" cy="34" r="28" fill="#e0332c"/><circle cx="33" cy="64" r="28" fill="#ffd21f"/><circle cx="67" cy="64" r="28" fill="#2b7de0" fill-opacity=".85"/></svg>', '混顏色', '#e0559a'], ['size', '<span class="two2">🐘<small>🐘</small></span>', '比一比', '#f08a24'], ['pat', '<span class="two2 p3">🍎🍌❓</span>', '接下來', '#1f9d55']],
      run: { shade, blend, size, pat }, mixOf, CL,
      levels: [row('shade', '找影子', HL), row('blend', '顏色混一混', BL), row('size', '比一比', ZL), row('pat', '接下來是誰（規律）', PL)],
      names: { shade: '找影子', blend: '顏色混一混', size: '比一比', pat: '接下來是誰' }
    };
  };
})();
