// 《汪汪小精靈 學習小伙伴》📚 國語教室：🔍 生字小偵探（v3.147.0；v3.153.0 三家出版社、一到六年級上學期）
// 一課一關（10 題），另外可以自己選範圍（一課或好幾課，可以給網址和 QR Code）、弱點複習、生字總覽、寫寫看。書目在 zh_zi_data.js；每一冊的注音、句子、易混字在 zi/冊.js，打開那一冊才下載（全班一起用才不會塞車）。資料都由 tools/zi/build_zi.py 產生。
// 三種題目：pick 選對的字（只看句子）、zy 看注音選國字、typo 錯字偵探（先抓錯字，再換成對的）。
// 寫寫看：直接嵌入教育部《國字標準字體筆順學習網》提供的嵌入碼（dictFrame.jsp?ID=字的 Unicode），由教育部的網頁檢查筆順；沒有下載、沒有修改，我們也拿不到寫得對不對。
// 練習紀錄只存在這台裝置：localStorage puppy_zi_know = { 字: [對, 錯, 第幾次複習, 哪一天再練] }
(function () {
  'use strict';
  const K = window.PuppyLabKit, D = window.PUPPY_ZI; if (!K || !D) return;
  const { shuffle, starsBy } = K, C = D.C, B = D.B, KEY = 'puppy_zi_know', TY = { pick: '選對的字', zy: '看注音選國字', typo: '錯字偵探' }, GAP = [1, 3, 7];
  const LS = [].concat(...B.map(b => b.L.map(l => ({ k: b.id + l[0], b, no: l[0], t: l[1], c: Array.from(l[2]) })))), LBY = {}; LS.forEach(l => { LBY[l.k] = l; });
  const ALL = new Set([].concat(...LS.map(l => l.c))), les = l => (l.no ? `第 ${l.no} 課` : '課前');
  // 載入 zi/冊.js、bi/課.js：網站太忙或斷線時，隔一下再試，最多 3 次；時間錯開，全班才不會同時重試
  const SRC = (document.currentScript && document.currentScript.src) || './zh_zi.js', jobs = {};
  function loadJs(f, t) {
    return jobs[f] || (jobs[f] = new Promise((ok, no) => { const go = n => { const s = document.createElement('script'); s.src = SRC.replace(/zh_zi\.js/, f); s.onload = () => ok(); s.onerror = () => { s.remove(); if (n < 3) setTimeout(() => go(n + 1), (t || 700) * n + Math.random() * 1500); else { delete jobs[f]; no(new Error('load ' + f)); } }; document.head.appendChild(s); }; go(1); }));
  }
  // 一些字需要哪幾冊（或哪幾課）：從包含最多字的開始挑
  function cover(cs, units) { let left = [...new Set(cs)].filter(c => ALL.has(c)); const out = []; while (left.length) { let b = null, m = 0; units.forEach(u => { const n = left.reduce((k, c) => k + (u.has.has(c) ? 1 : 0), 0); if (n > m) { m = n; b = u; } }); if (!b) break; out.push(b.id); left = left.filter(c => !b.has.has(c)); } return out; }
  const UB = B.map(b => ({ id: b.id, has: new Set([].concat(...b.L.map(l => Array.from(l[2])))) }));
  const need = cs => Promise.all(cover(cs.filter(c => !C[c]), UB).map(id => loadJs(`zi/${id}.js`)));
  // 先顯示「載入中」，好了再畫；失敗可以再按一次
  function wait(el, cs, fn) { if (cs.every(c => C[c])) { fn(); return; } el.innerHTML = '<div class="lk-ask">⏳ 拿題目中…</div>'; const me = el.firstChild; need(cs).then(() => { if (el.isConnected && el.firstChild === me) fn(); }, () => { if (!el.isConnected || el.firstChild !== me) return; el.innerHTML = '<div class="lk-ask">📶 題目沒有下載成功，請檢查網路。<div class="lb-row"><button class="btn btn-orange" data-re="1">再試一次</button></div></div>'; el.querySelector('[data-re]').onclick = () => wait(el, cs, fn); }); }
  // 選課本：記住這台裝置上次用的那一本
  const BK = 'puppy_zi_book', curB = () => B.find(b => b.id === (get(BK, '') || String(get('puppy_bi_ls', '')).slice(0, 3))) || B.find(b => b.id === 'h4a') || B[0], setB = id => put(BK, id);
  const bookSel = (b, id) => `<select class="zi-sel" id="${id}" aria-label="選課本">${['康軒', '翰林', '南一'].map(p => `<optgroup label="${p}版">${B.filter(x => x.p === p).map(x => `<option value="${x.id}"${x === b ? ' selected' : ''}>${p}版　${x.g}</option>`).join('')}</optgroup>`).join('')}</select>`;
  const day = () => Math.floor((Date.now() + 288e5) / 864e5);
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 忽略 */ } };
  // 答錯：明天再練；之後答對就隔 3 天、7 天，連對三次才從弱點拿掉
  function mark(c, ok) {
    const d = get(KEY, {}), a = d[c] = d[c] || [0, 0, 0, 0]; a[ok ? 0 : 1]++;
    if (!ok) { a[2] = 0; a[3] = day() + 1; } else if (a[3] && a[3] <= day()) { a[2]++; a[3] = a[2] >= GAP.length ? 0 : day() + GAP[a[2]]; }
    put(KEY, d);
  }
  const weak = () => { const d = get(KEY, {}); return Object.keys(d).filter(c => ALL.has(c) && d[c][3]).sort((a, b) => d[a][3] - d[b][3] || d[b][1] - d[a][1]); };
  const zv = z => { const t = (z.match(/[ˊˇˋ˙]/) || [''])[0]; return `<span class="zv"><span class="zc">${t === '˙' ? '<i class="zl">˙</i>' : ''}${Array.from(z.replace(/[ˊˇˋ˙]/, '')).map(c => `<b>${c}</b>`).join('')}</span><i class="zt">${t === '˙' ? '' : t}</i></span>`; };
  const fill = (c, h) => C[c][1].split('＿').join(h), big = c => `<span class="zi-c">${c}</span>`;
  const why = c => `${fill(c, `<b class="zi-a">${c}</b>`)}<br>💡 ${C[c][3]}`;

  function qOf(c, ty, n) {
    const bad = shuffle(Array.from(C[c][2])).slice(0, (n || 3) - 1);
    if (ty === 'typo') return { c, ty, w: bad[0], ch: [c].concat(Array.from(C[c][2]).filter(x => x !== bad[0])) };
    return { c, ty, q: `<div class="zi-h">${ty === 'zy' ? '看注音，選出正確的字' : '哪一個字才對？'}</div><div class="zi-s">${fill(c, ty === 'zy' ? `<span class="zi-z">${zv(C[c][0])}</span>` : '<span class="zi-b"></span>')}</div>`, ch: [c].concat(bad).map(big), why: why(c) };
  }
  function build(chars, n, tys, ch) {
    const out = []; let pool = [];
    for (let i = 0; i < n; i++) { if (!pool.length) pool = shuffle(chars).filter(c => chars.length < 2 || !out.length || c !== out[out.length - 1].c); out.push(qOf(pool.pop(), tys[i % tys.length], ch)); }
    return out;
  }
  // 錯字偵探：句子裡每個字都可以點
  function typo(g, q, done, o) {
    let clean = true, i = 0; const parts = C[q.c][1].split('＿'), pun = /[，。！？「」、：]/;
    const h = parts.map((p, k) => (k ? `<button class="zi-t" data-w="1">${q.w}</button>` : '') + Array.from(p).map(c => (pun.test(c) ? c : `<button class="zi-t">${c}</button>`)).join('')).join('');
    o.el.innerHTML = `<div class="lk-ask"><div class="lk-prog">${o.head}</div><div class="zi-h">🕵️ 有一個字寫錯了，把它點出來！</div><div class="zi-s zi-ty">${h}</div><div class="zi-x"></div></div>`;
    const x = o.el.querySelector('.zi-x');
    o.el.querySelectorAll('.zi-t').forEach(b => b.addEventListener('click', () => {
      if (i) return;
      if (!b.dataset.w) { clean = false; b.classList.add('no'); g.miss('這個字沒有寫錯，再找找看。'); return; }
      i = 1; o.el.querySelectorAll('[data-w]').forEach(e => e.classList.add('bad')); g.good(`抓到了！「${q.w}」是錯的，應該是哪一個字？`);
      x.innerHTML = `<div class="lk-ch">${shuffle(q.ch).map(c => `<button class="lk-c" data-c="${c}">${big(c)}</button>`).join('')}</div>`;
      x.querySelectorAll('[data-c]').forEach(e => e.addEventListener('click', () => {
        if (i > 1 || e.disabled) return;
        if (e.dataset.c !== q.c) { clean = false; e.disabled = true; e.classList.add('wrong'); g.miss('再想想看，它的部首和意思有關。'); return; }
        i = 2; e.classList.add('right'); x.querySelectorAll('[data-c]').forEach(v => { v.disabled = true; }); o.el.querySelectorAll('[data-w]').forEach(v => { v.textContent = q.c; v.className = 'zi-t ok'; });
        g.good(why(q.c)); x.insertAdjacentHTML('beforeend', '<div class="lb-row"><button class="btn btn-orange" data-nx="1">繼續 ▶</button></div>');
        const nb = x.querySelector('[data-nx]'); nb.addEventListener('click', () => { g.snd('tap'); g.say(''); done(clean); }); try { nb.scrollIntoView({ block: 'nearest' }); } catch (v) { /* 忽略 */ }
      }));
    }));
  }
  function run(g, el, L, done) {
    let i = 0; const wrong = [];
    const nx = () => {
      if (i >= L.length) { done(L.length - wrong.length, wrong); return; }
      const q = L[i], o = { el, head: `第 ${i + 1}／${L.length} 題` }, fin = ok => { mark(q.c, ok); if (!ok) wrong.push(q.c); i++; nx(); };
      if (q.ty === 'typo') typo(g, q, fin, o); else g.ask(q, fin, o);
    }; nx();
  }
  const result = (n, r, w) => `<div class="lb-result"><div class="lb-big">${n} 題，第一次就答對 ${r} 題！</div>${w.length ? `<p>再看一次這幾個字，過幾天會再考你：</p><div class="zi-w">${[...new Set(w)].map(c => `<div>${big(c)}<p>${C[c][3]}</p></div>`).join('')}</div>` : '<p>🎉 全部都對，太厲害了！</p>'}</div>`;
  const task = l => g => { g.body.innerHTML = '<div id="ziQ"></div>'; setB(l.b.id); wait(g.q('#ziQ'), l.c, () => { g.t0 = Date.now(); run(g, g.q('#ziQ'), build(l.c, 10, ['pick', 'zy', 'typo'], 3), (r, w) => { g.q('#ziQ').innerHTML = w.length ? result(10, r, w) : ''; g.finish(w.length <= 1 ? 3 : w.length <= 4 ? 2 : 1); }); }); };

  // ── 自己選範圍 ──
  const DEF = { ls: ['h4a7'], n: 10, ch: 3, ty: ['pick', 'zy', 'typo'] };
  const clean = s => { const ls = ((s && s.ls) || []).filter(k => LBY[k]), ty = ((s && s.ty) || []).filter(t => TY[t]); return { ls, n: [10, 20, 30].includes(+s.n) ? +s.n : 10, ch: +s.ch === 2 ? 2 : 3, ty: ty.length ? ty : DEF.ty.slice() }; };
  const link = s => location.origin + location.pathname + '#zi=' + B.map(b => [b.id, s.ls.filter(k => LBY[k].b === b).map(k => LBY[k].no)]).filter(x => x[1].length).map(x => x[0] + '.' + x[1].join('.')).join('_') + `-${s.n}-${s.ch}-${s.ty.map(t => Object.keys(TY).indexOf(t)).join('')}`;
  function parse(h) {
    const m = /^#zi=([a-z0-9._]+)-(\d+)-(\d)-([012]+)$/.exec(h || ''); if (!m) return null;
    const ls = []; m[1].split('_').forEach(p => { const a = p.split('.'); a.slice(1).forEach(n => ls.push(a[0] + n)); });
    const s = clean({ ls, n: m[2], ch: m[3], ty: [...new Set(m[4])].map(i => Object.keys(TY)[i]) }); return s.ls.length ? s : null;
  }
  let S = null, auto = false;
  function fPick(g) {
    S = S || clean(get('puppy_zi_pick', DEF));
    const play = () => { put('puppy_zi_pick', S); const cs = [...new Set([].concat(...S.ls.map(k => LBY[k].c)))]; g.body.innerHTML = '<div id="ziQ"></div>'; wait(g.q('#ziQ'), cs, () => run(g, g.q('#ziQ'), build(cs, S.n, S.ty, S.ch), (r, w) => { g.snd('win'); g.q('#ziQ').innerHTML = result(S.n, r, w) + '<div class="lb-row"><button class="btn btn-orange" id="ziA">再練一次</button><button class="btn btn-soft" id="ziP">換範圍</button></div>'; g.q('#ziA').onclick = play; g.q('#ziP').onclick = draw; })); };
    const btn = (on, d, t) => `<button class="lk-b${on ? ' on' : ''}" aria-pressed="${!!on}" ${d}>${t}</button>`;
    const draw = () => {
      const n = new Set([].concat(...S.ls.map(k => LBY[k].c))).size, b = curB(), oth = S.ls.filter(k => LBY[k].b !== b);
      g.body.innerHTML = `<div class="zi-p"><h4>課本</h4>${bookSel(b, 'ziBk')}<h4>要考哪幾課　<button class="lk-b zi-all" data-all="${b.id}">${b.L.every(l => S.ls.includes(b.id + l[0])) ? '全部不選' : '全選'}</button></h4><div class="zi-ls">${LS.filter(l => l.b === b).map(l => btn(S.ls.includes(l.k), `data-l="${l.k}"`, `${les(l)}<small>${l.t}</small>`)).join('')}</div>${oth.length ? `<p class="lk-note">還選了別本：${oth.map(k => LBY[k].b.p + ' ' + LBY[k].b.g + les(LBY[k])).join('、')}　<button class="lk-b zi-all" data-clr="1">清掉別本的</button></p>` : ''}
        <h4>題型</h4><div class="zi-ls">${Object.keys(TY).map(t => btn(S.ty.includes(t), `data-ty="${t}"`, TY[t])).join('')}</div>
        <h4>題數和選項</h4><div class="zi-ls">${[10, 20, 30].map(x => btn(S.n === x, `data-n="${x}"`, x + ' 題')).join('')}${[2, 3].map(x => btn(S.ch === x, `data-ch="${x}"`, x === 2 ? '二選一' : '三選一')).join('')}</div>
        <p class="lk-note">選了 ${S.ls.length} 課，${n} 個字。「錯字偵探」是先找出錯字再改正。</p>
        <div class="lb-row"><button class="btn btn-orange" id="ziGo"${n ? '' : ' disabled'}>開始練習 ▶</button><button class="btn btn-soft" id="ziSh"${n ? '' : ' disabled'}>給學生的網址、QR Code、測驗碼</button></div><div id="ziL"></div></div>`;
      const tg = (a, v) => (a.includes(v) ? a.filter(x => x !== v) : a.concat(v));
      const on = (s, f) => g.qa(s).forEach(b => b.addEventListener('click', () => { g.snd('tap'); f(b.dataset); draw(); }));
      on('[data-l]', d => { S.ls = tg(S.ls, d.l); }); on('[data-ty]', d => { const t = tg(S.ty, d.ty); if (t.length) S.ty = Object.keys(TY).filter(x => t.includes(x)); }); on('[data-n]', d => { S.n = +d.n; }); on('[data-ch]', d => { S.ch = +d.ch; });
      on('[data-all]', d => { const ks = LS.filter(l => l.b.id === d.all).map(l => l.k), a = ks.every(k => S.ls.includes(k)); S.ls = S.ls.filter(k => !ks.includes(k)).concat(a ? [] : ks); });
      g.q('#ziBk').onchange = e => { setB(e.target.value); draw(); }; on('[data-clr]', () => { S.ls = S.ls.filter(k => LBY[k].b === curB()); });
      g.q('#ziGo').onclick = play;
      g.q('#ziSh').onclick = () => { g.q('#ziL').innerHTML = window.PuppyTestCode.box(link(S).slice(link(S).indexOf('#'))); window.PuppyTestCode.bind(g.q('#ziL')); g.q('#ziL').scrollIntoView({ block: 'nearest' }); };
    };
    if (auto) { auto = false; g.body.innerHTML = `<div class="lk-ask"><div class="zi-h">老師選好的範圍</div><p>${S.ls.map(k => `${LBY[k].b.p} ${LBY[k].b.g}　${les(LBY[k])}　${LBY[k].t}`).join('<br>')}</p><p>${S.n} 題，${S.ty.map(t => TY[t]).join('、')}</p><div class="lb-row"><button class="btn btn-orange" id="ziGo">開始 ▶</button></div></div>`; g.q('#ziGo').onclick = play; } else draw();
  }
  function fWeak(g) {
    const w = weak(), due = w.filter(c => get(KEY, {})[c][3] <= day()), L = due.concat(w.filter(c => !due.includes(c))).slice(0, 10);
    g.body.innerHTML = '<div id="ziQ"></div>'; const el = g.q('#ziQ');
    if (!L.length) { el.innerHTML = '<div class="lk-ask">目前沒有常弄錯的字。先去練一課，答錯的字會自動放到這裡。</div>'; return; }
    el.innerHTML = `<div class="lk-ask"><div>有 ${w.length} 個字要再練習${due.length ? `，今天該複習 ${due.length} 個` : ''}</div><div class="zi-s">${L.join(' ')}</div><div class="lb-row"><button class="btn btn-orange" id="ziGo">開始複習 ▶</button></div></div>`;
    g.q('#ziGo').onclick = () => wait(el, L, () => run(g, el, L.map((c, i) => qOf(c, ['pick', 'zy', 'typo'][i % 3], 3)), (r, x) => { g.snd('win'); el.innerHTML = result(L.length, r, x); }));
  }
  // 選一課、點一個字；show(字) 畫右邊
  function browse(g, show) {
    let b = curB(), l = LS.find(x => x.b === b), c = l.c[0];
    const draw = () => {
      g.body.innerHTML = `${bookSel(b, 'ziBk')} <select class="zi-sel" id="ziLs" aria-label="選一課">${LS.filter(x => x.b === b).map(x => `<option value="${x.k}"${x === l ? ' selected' : ''}>${les(x)}　${x.t}</option>`).join('')}</select><div class="zi-g">${l.c.map(x => `<button class="${x === c ? 'on' : ''}" data-z="${x}">${x}</button>`).join('')}</div><div id="ziD"></div>`;
      g.q('#ziBk').onchange = e => { setB(e.target.value); b = curB(); l = LS.find(x => x.b === b); c = l.c[0]; draw(); }; g.q('#ziLs').onchange = e => { l = LBY[e.target.value]; c = l.c[0]; draw(); };
      g.qa('[data-z]').forEach(z => { z.onclick = () => { c = z.dataset.z; g.snd('tap'); draw(); }; }); const d = g.q('#ziD'); wait(d, [c], () => show(d, c));
    }; draw();
  }
  const fBook = g => browse(g, (el, c) => { el.innerHTML = `<div class="lk-ask zi-d"><div>${big(c)}<span class="zi-z">${zv(C[c][0])}</span></div><p class="zi-s">${fill(c, `<b class="zi-a">${c}</b>`)}</p><p>💡 ${C[c][3]}</p><p>不要寫成：${Array.from(C[c][2]).map(big).join('　')}</p><button class="lk-b" style="flex:0 0 auto" id="ziV">🔊 唸給我聽</button></div>`; g.q('#ziV').onclick = () => g.talk(fill(c, c), .85); });
  const fWrite = g => browse(g, (el, c) => { const u = 'https://stroke-order.learningweb.moe.edu.tw/dictFrame.jsp?ID=' + c.codePointAt(0); el.innerHTML = `<div class="zi-wr"><iframe title="教育部筆順練習：${c}" src="${u}" allow="fullscreen"></iframe><p class="lk-note">先看「筆順播放」，再按上面的「筆順練習」自己寫。筆順對不對，由教育部的網頁檢查，要連網路才能用。<br>來源：中華民國教育部《<a href="https://stroke-order.learningweb.moe.edu.tw/dictView.jsp?ID=${c.codePointAt(0)}" target="_blank" rel="noopener">國字標準字體筆順學習網</a>》，創用 CC 姓名標示－非商業性－禁止改作 3.0 臺灣。</p></div>`; });

  const CSS = `
.zi-c,.zi-s,.zi-g button{font-family:"BiauKai","DFKai-SB","標楷體","Kaiti TC",var(--zi-f,inherit)}.zi-c{font-size:2.6rem;line-height:1.2;font-weight:700}.zi-h{font-size:1.1rem;color:#5d4037}.lk-ch:has(.zi-c){grid-template-columns:repeat(3,minmax(0,1fr))}
.zi-s{font-size:1.7rem;line-height:1.9;font-weight:700;margin:6px 0}.zi-a{color:#c2255c}.zi-b{display:inline-block;width:1.5em;height:1.4em;border:3px dashed #c2700a;border-radius:10px;vertical-align:middle;margin:0 .12em;background:#fff8ec}
.zi-z{display:inline-block;border:3px solid #1c7ed6;border-radius:10px;background:#eef6ff;padding:2px 6px;vertical-align:middle;margin:0 .15em;font-size:1.15rem}
.zv{display:inline-flex;align-items:center;font-style:normal;line-height:1;vertical-align:middle;font-weight:900}.zv .zc{display:flex;flex-direction:column;align-items:center;line-height:1.05}.zv b{display:block;width:1.1em;text-align:center}.zv i{font-style:normal}.zv .zl{height:.45em;line-height:.6em}
.zi-t{font:inherit;color:inherit;background:none;border:0;border-bottom:3px solid #d9a066;padding:2px 3px;margin:0 1px;min-width:1.25em;min-height:46px;cursor:pointer;border-radius:8px 8px 0 0}.zi-t.no{opacity:.45}.zi-t.bad{background:#ffe3e3;border-color:#c62828;color:#c62828}.zi-t.ok{background:#e8f5e9;border-color:#2e7d32;color:#1b5e20}
.zi-w{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;text-align:left}.zi-w>div{display:flex;gap:10px;align-items:center;background:#fff8ec;border-radius:14px;padding:8px 12px}.zi-w p{margin:0;font-weight:700;line-height:1.5}
.zi-p h4{margin:14px 0 6px}.zi-ls{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.zi-ls small{display:block;font-weight:700;line-height:1.35}.zi-all{padding:4px 12px;min-height:40px}
.zi-qr{width:min(260px,70vw);margin:8px auto}.zi-qr svg{width:100%;height:auto;display:block}.zi-u{width:100%;box-sizing:border-box;font:inherit;font-size:1rem;padding:8px;border:2px solid #cfd8dc;border-radius:10px;text-align:center}
.zi-sel{font:inherit;font-weight:800;width:100%;max-width:520px;min-height:48px;border-radius:12px;border:3px solid #9ad3c9;padding:4px 10px;background:#fff;color:#3b3229}.zi-g{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.zi-g button{width:58px;height:58px;font-size:1.9rem;font-weight:700;border-radius:14px;border:3px solid #d9a066;background:#fffdf5;color:#3b3229;cursor:pointer}.zi-g .on{background:#ffd43b;border-color:#c2700a}
.zi-d p{margin:6px 0}.zi-d p .zi-c{font-size:1.8rem;color:#c62828}.zi-wr{text-align:center}.zi-wr iframe{width:100%;max-width:420px;height:640px;border:0;border-radius:16px;background:#ffe3e3}
@media (max-width:560px){.zi-s{font-size:1.4rem}.zi-ty{font-size:1.3rem}.zi-ls{grid-template-columns:1fr 1fr}.zi-g button{width:50px;height:50px;font-size:1.6rem}}`;   // v3.150.0：筆順小教練也用
  const TASKS = LS.map(l => ({ id: 'zi' + l.k, ico: '📗', short: `${l.b.p} ${l.b.g} ${les(l)}`, desc: `${l.t}（${l.c.length} 個字）`, goal: `《${l.t}》選對的字、看注音選字、抓錯字，一共 10 題`, learn: '看部首，再想字的意思，就不容易選錯。', xp: 8, play: task(l) }));
  const api = K.make({
    pre: '生字小偵探', voice: true, freeH: '📖 練習和複習（沒有分數）', tasks: TASKS,
    groups: B.map(b => ({ b: b.id, h: `📗 ${b.p}版　${b.g}（115 學年度）`, ids: b.L.map(l => 'zi' + b.id + l[0]) })),
    intro: '句子裡該用哪個字？<b>看部首、想意思</b>，把長得很像的字分清楚。',
    pick: { html: () => `<h4>選課本</h4>${bookSel(curB(), 'ziHm')}`, show: gr => gr.b === curB().id, bind: (el, again) => { el.querySelector('#ziHm').onchange = e => { setB(e.target.value); again(); }; } },
    frees: [
      { id: 'pick', name: '🎯 自己選範圍', desc: '選出版社、選一課或好幾課；老師可以把網址、QR Code 或測驗碼給學生', play: fPick },
      { id: 'weak', name: '💪 我的弱點複習', desc: '答錯的字隔幾天會再出現，連對三次才算學會', play: fWeak },
      { id: 'book', name: '📖 生字總覽', desc: '每個字的注音、句子、容易弄錯的字', play: fBook },
      { id: 'write', name: '✍️ 寫寫看', desc: '看筆順、自己寫，由教育部筆順網檢查每一筆', play: fWrite }
    ],
    css: { id: 'ziCss', text: CSS },
    check(e) {
      const ZC = (window.PUPPY_ZY && window.PUPPY_ZY.C) || {}, use = {}, NOZY = '怎胖藏吔嗯晃賊';   // 這幾個音不在注音王國的音節表，2026-12-31 對過教育百科
     
      LS.forEach(l => { if (!l.c.length || new Set(l.c).size !== l.c.length) e.push('課 ' + l.k); l.c.forEach(c => { use[c] = 1; }); });
      Object.keys(C).forEach(c => { const [z, s, x, w] = C[c], X = Array.from(x); if (!use[c] || (!ZC[z] && !'煦裳'.includes(c) && !NOZY.includes(c)) ||   /* 這兩個音不在音節表，已對過教育百科 */ !s.includes('＿') || s.includes(c) || X.length !== 2 || new Set(X.concat(c)).size !== 3 || X.some(y => s.includes(y)) || !w.includes('「')) e.push('字 ' + c); });
      const s = { ls: ['h4a7', 'h4a8', 'n5a12'], n: 20, ch: 2, ty: ['pick', 'typo'] }; if (JSON.stringify(parse('#zi' + link(s).split('#zi')[1])) !== JSON.stringify(s) || parse('#zi=x.9-10-3-0') || parse('#zi=<b>')) e.push('網址');
      const q = build(LBY.h4a7.c, 30, ['pick', 'zy', 'typo'], 3); if (q.length !== 30 || q.some((v, i) => i && v.c === q[i - 1].c) || q.some(v => new Set(v.ch).size !== v.ch.length)) e.push('出題');
    }
  });
  api.want = () => !!parse(location.hash);
  api.fromLink = () => { S = parse(location.hash); auto = !!S; if (S) api._t.startFree('pick'); };
  Object.assign(api._t, { ALL, need, loadJs, cover, wait, les, curB, setB, bookSel, loadAll: () => Promise.all(B.map(b => loadJs(`zi/${b.id}.js`))), fill, zv, CSS, LS, C, B, parse, link, build, mark, weak, KEY, day });
  window.PuppyZi = api;
})();
