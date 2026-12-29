// 《汪汪小精靈 學習小伙伴》📚 國語教室：🗺️ 閱讀島（低年級 24 關、中年級 80 關、高年級 40 關，加上挑戰遊戲 zh_read_game.js）
// 8 座島：詞語、句子、尋寶（找訊息）、推理、重點、結構、評論、查證。選低、中、高年級，各有自己的文章和題目（zh_read_data.js）；低年級的字旁邊有注音（zh_read_zy.js）。文章和題目都是為這個網站新寫的原創內容，沒有取自任何書籍或網站。
// 一關的流程：認識關鍵詞 → 一段一段讀（可以畫重點、聽）→ 答題（很確定／有點猜）→ 推理題要在文章裡點出證據 → 看看這次掉進哪些陷阱。
// 答錯時先說明掉進哪一種陷阱、把要重讀的那一段標出來，再試一次；不直接給答案，也不比誰讀得快。
// 加題目的寫法在 zh_read_data.js 最上面。畫面框架在 lab_kit.js；每個年級是一個 PuppyLabKit 模組，外面包一層選年級的畫面。
(function () {
  'use strict';
  const K = window.PuppyLabKit; if (!K) return;
  const { shuffle, starsBy } = K;

  const DATA = window.PUPPY_READ; if (!DATA) return;
  const { ART, LV, TRAP, ISL } = DATA;

  const css = { id: 'rdCss', text: `
.rd{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:14px;align-items:start;text-align:left}
.rd.solo{grid-template-columns:minmax(0,1fr);max-width:860px;margin:0 auto}
.rd-art{background:#fffef8;border:2px solid #f0dcb4;border-radius:18px;padding:12px 16px;color:#3b3229;font-size:var(--rf,1.2rem);line-height:2}
.rd-art h3{margin:0 0 6px;font-size:1.25em;line-height:1.5;color:#8a4b08}
.rd-art h3 small{font-size:.7em;color:#6d5c50;font-weight:700}
.rd-h{font-weight:900;font-size:.88em;color:#8a4b08;background:#fff1d6;border-radius:10px;padding:2px 10px;margin:10px 0 2px;line-height:1.7}
.rd-p{margin:0 0 8px;padding:2px 6px 2px 34px;position:relative;border-radius:12px}
.rd-p>i{position:absolute;left:4px;top:.55em;width:22px;height:22px;border-radius:50%;background:#f0dcb4;color:#5a3b10;font:800 13px/22px sans-serif;text-align:center}
.rd-p.look{background:#fff3bf;box-shadow:0 0 0 3px #fcc419}
.rd-p.ln .rd-s{display:block}
.rd-s{cursor:pointer;border-radius:6px;padding:2px 0}
.rd-s:focus-visible{outline:3px solid #1c7ed6}
.rd-s.mk{background:linear-gradient(transparent 45%,#ffe066 45%)}
.rd-art.pick .rd-s:hover{background:#d0ebff}
.rd-art .rd-s.ok{background:#b2f2bb}.rd-art .rd-s.no{background:#ffc9c9}
.rd-art table{border-collapse:collapse;margin:6px auto 10px;font-size:.95em;line-height:1.6}
.rd-art caption{font-size:.8em;font-weight:800;color:#6d5c50}
.rd-art th,.rd-art td{border:2px solid #e3cfa6;padding:4px 14px}.rd-art th{background:#fff1d6}
.rd-tools{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}
.rd-w{background:#e7f5ff;border-radius:14px;padding:8px 12px;margin-bottom:8px;line-height:1.7;font-weight:700}
.rd-w b{color:#1864ab}
.rd-q{background:#fff;border:2px solid #b2dfdb;border-radius:18px;padding:12px;font-size:1.12rem;line-height:1.7;font-weight:700;color:#3b3229}
.rd-q .rd-no{font-weight:900;color:#0b6e61;font-size:.95rem}
.rd-ch{display:grid;gap:9px;margin-top:10px}
.rd-ch .lk-c{text-align:left;min-height:50px}
.rd-ch .lk-c.sel{border-color:#1c7ed6;background:#e7f5ff}
.rd-hint{border-radius:14px;padding:8px 12px;margin-top:10px;line-height:1.7;font-weight:800;background:#fff0f0;border:2px solid #ffa8a8;color:#a51111}
.rd-hint.ok{background:#ebfbee;border-color:#8ce99a;color:#1b5e20}
.rd-hint.tip{background:#fff9db;border-color:#ffe066;color:#6b4e00}
.rd-ord{display:grid;gap:8px;margin-top:10px}
.rd-ta{width:100%;box-sizing:border-box;min-height:84px;border:2px solid #b2dfdb;border-radius:12px;padding:8px 10px;font:inherit}
.rd-rep{background:#f8f9fa;border-radius:14px;padding:8px 14px;margin:8px 0;line-height:1.8;font-weight:700}
.zn{white-space:nowrap}
.zc{display:inline-block;position:relative;padding-right:.62em;text-indent:0;line-height:1.5}
.zc i{position:absolute;right:.2em;top:50%;transform:translateY(-50%);width:.38em;font-style:normal;font-weight:700;color:#6b4a1c;text-align:center;line-height:1}
.zc s{display:block;font-size:.37em;line-height:1.02;text-decoration:none}.zc u{display:block;font-size:.4em;height:.45em;line-height:.8;text-decoration:none}
.zc em{position:absolute;left:92%;bottom:.3em;font-size:.44em;font-style:normal;line-height:1}
.rd-art.low{line-height:2}.rd-ch.low .lk-c,.rd-q.low,.rd-q.low .rd-hint{font-size:1.45rem;line-height:1.75}.rd-w.low{font-size:1.3rem;line-height:1.9}
.rd-band{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:4px 0 14px}
.rd-band button{font-family:inherit;border:3px solid var(--bc);border-radius:18px;background:#fff;color:#3b3229;padding:12px 10px;cursor:pointer;min-height:84px;line-height:1.5}
.rd-band button b{display:block;font-size:1.3rem;color:var(--bc)}.rd-band button small{display:block;font-weight:700}
.rd-band button.on{background:var(--bc);color:#fff}.rd-band button.on b{color:#fff}
.rd-isl{margin:8px 0}.rd-isl summary{cursor:pointer;display:flex;gap:10px;align-items:center;justify-content:space-between;min-height:48px;padding:8px 14px;border-radius:12px;background:#fff;border:2px solid var(--ic);color:var(--ic);font-size:17px}
.rd-isl summary::before{content:'▶';font-size:13px}.rd-isl[open] summary::before{content:'▼'}.rd-isl summary b{flex:1}.rd-isl summary::-webkit-details-marker{display:none}.rd-isl .pz-levels{margin-top:8px}
.rd-lib summary{cursor:pointer;font-weight:900;color:#0b6e61;background:#e6f7f4;border-radius:14px;padding:10px 14px;margin-bottom:8px}
.rd-sug{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:center;background:#fff9db;border:2px solid #ffe066;border-radius:16px;padding:8px 14px;margin:0 0 12px;font-weight:800;color:#5c4400}
.rd-boss{display:flex;align-items:center;gap:12px;background:#2b2140;color:#fff;border-radius:18px;padding:8px 14px;margin-bottom:12px;text-align:left}
.rd-boss>div{flex:1;min-width:0}.rd-boss small{font-weight:700;color:#ffe8a3;font-size:.95rem}.rd-bi{font-size:2.8rem;line-height:1.1}.rd-ht{white-space:nowrap}
.rd-hp{display:flex;gap:3px;margin:4px 0}.rd-hp i{flex:1;max-width:44px;height:12px;border-radius:5px;background:#5a4d78}.rd-hp i.on{background:#ff6b6b}
@media (max-width:560px){.rd-ht{white-space:normal;width:4.2em;font-size:.9rem;line-height:1.3}}
@media (max-width:560px){.rd-band button small span{display:none}}
@media (max-width:900px){.rd{grid-template-columns:minmax(0,1fr)}.rd.qs .rd-art{max-height:44vh;overflow:auto;-webkit-overflow-scrolling:touch}}` };

  const plain = s => s.replace(/<[^>]*>/g, '');
  // 低年級的注音：放在國字右邊（直排），可以關掉
  const ZY = window.PUPPY_READ_ZY || {};
  let zyOn = true; try { zyOn = localStorage.getItem('puppy_read_zy') !== '0'; } catch (e) { /* 忽略 */ }
  const zc = (ch, r) => { const t = (r.match(/[ˊˇˋ]/) || [''])[0], l = r[0] === '˙', b = r.replace(/[˙ˊˇˋ]/g, ''); return `<span class="zc n${b.length}${l ? ' l' : ''}">${ch}<i aria-hidden="true">${l ? '<u>˙</u>' : ''}${b.split('').map(x => `<s>${x}</s>`).join('')}${t ? `<em>${t}</em>` : ''}</i></span>`; };
  function zy(s, low) {
    if (!low || !zyOn) return s;
    const m = ZY[plain(s)]; if (!m) return s;
    const a = m.split(' '); let k = 0;
    return s.replace(/<[^>]*>|(「?)([\u4e00-\u9fff])([，。！？：；、」…]*)/g, (x, l, c, e) => { if (!c) return x; const h = l + zc(c, a[k++] || '') + e; return l || e ? `<span class="zn">${h}</span>` : h; });   // 標點跟著字走，不會跑到行首
  }

  const FS = [1.05, 1.2, 1.4, 1.65];
  let fs = 1; try { const v = localStorage.getItem('puppy_read_fs'); if (v !== null && FS[+v]) fs = +v; } catch (e) { /* 忽略 */ }

  // 文章的 HTML；upto＝顯示到第幾段
  function artHtml(a, upto, low) {
    const z = s => zy(s, low);
    const sp = (s, id) => `<span class="rd-s" data-s="${id}" role="button" tabindex="0">${z(s)}</span>`;
    return `<h3>${a.ico} ${z(a.t)} <small>${a.kind}</small></h3>` + a.P.slice(0, upto).map((p, i) => `${a.h ? `<div class="rd-h">${z(a.h[i])}</div>` : ''}<div class="rd-p${a.ln ? ' ln' : ''}" data-p="${i + 1}"><i>${i + 1}</i>${p.map((s, j) => sp(s, `${i + 1}.${j + 1}`)).join('')}</div>${a.tb && a.tb.at === i + 1 ? `<table><caption>${a.tb.cap}</caption><thead><tr>${a.tb.head.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${a.tb.rows.map((r, k) => `<tr><td>${sp(r[0], 't.' + (k + 1))}</td>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}`).join('');
  }
  const sents = a => { const o = {}; a.P.forEach((p, i) => p.forEach((s, j) => { o[`${i + 1}.${j + 1}`] = s; })); if (a.tb) a.tb.rows.forEach((r, k) => { o['t.' + (k + 1)] = r[0]; }); return o; };

  // 閱讀畫面：左邊文章、右邊操作
  function setup(g, a, low) {
    g.body.innerHTML = `<div class="rd${a ? '' : ' solo'}">${a ? `<div><div class="rd-tools"><button class="lk-b" data-t="s" title="字變小">字小一點</button><button class="lk-b" data-t="b" title="字變大">字大一點</button><button class="lk-b" data-t="v">🔊 唸給我聽</button>${low ? '<button class="lk-b" data-t="z">ㄅ 注音開／關</button>' : ''}</div><div class="rd-art${low ? ' low' : ''}" id="rdArt"></div></div>` : ''}<div id="rdSide"></div></div>`;
    const S = { a, low, z: s => zy(s, low), art: g.q('#rdArt'), side: g.q('#rdSide'), on: null, marks: {}, upto: 0 };
    if (!a) return S;
    const size = () => S.art.style.setProperty('--rf', FS[fs] * (low ? 1.4 : 1) + 'rem'); size();
    g.on(g.body, 'click', '[data-t]', b => {
      const t = b.dataset.t;
      if (t === 'v') { const from = S.on || S.upto >= a.P.length ? 0 : S.upto - 1; g.talk(a.P.slice(from, S.upto).map(p => p.join('')), .85); return; }
      if (t === 'z') { zyOn = !zyOn; try { localStorage.setItem('puppy_read_zy', zyOn ? '1' : '0'); } catch (e) { /* 忽略 */ } S.show(S.upto); g.ctx.snd('tap'); return; }
      fs = Math.max(0, Math.min(FS.length - 1, fs + (t === 'b' ? 1 : -1))); try { localStorage.setItem('puppy_read_fs', fs); } catch (e) { /* 忽略 */ } size();
    });
    const hit = s => { const id = s.dataset.s; if (S.on) { S.on(id, s); return; } if (S.marks[id]) delete S.marks[id]; else S.marks[id] = 1; s.classList.toggle('mk', !!S.marks[id]); g.ctx.snd('tap'); };
    g.on(S.art, 'click', '.rd-s', hit);
    S.art.addEventListener('keydown', e => { const s = e.target.closest('.rd-s'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hit(s); } });
    S.show = n => { S.upto = n; S.art.innerHTML = artHtml(a, n, low); Object.keys(S.marks).forEach(id => { const e = S.art.querySelector(`[data-s="${id}"]`); if (e) e.classList.add('mk'); }); };
    S.look = p => { S.art.querySelectorAll('.look').forEach(e => e.classList.remove('look')); if (!p) return; const e = S.art.querySelector(`[data-p="${p}"]`); if (e) { e.classList.add('look'); S.scroll(e); } };
    // 只捲文章自己的框，不要把題目捲走
    S.scroll = e => { if (S.art.scrollHeight > S.art.clientHeight + 4) S.art.scrollTop += e.getBoundingClientRect().top - S.art.getBoundingClientRect().top - 12; };
    S.pickOn = fn => { S.on = fn; S.art.classList.toggle('pick', !!fn); if (!fn) S.art.querySelectorAll('.ok,.no').forEach(e => e.classList.remove('ok', 'no')); };
    return S;
  }

  // 第一步：關鍵詞；第二步：一段一段讀
  function read(g, S, done) {
    const a = S.a, need = a.P.reduce((n, p) => n + p.join('').length, 0) / 12; let t0 = Date.now(), warned = false;
    const words = `<div class="rd-w${S.low ? ' low' : ''}">🔑 先認識幾個詞：${a.w.map(x => `<div><b>${S.z(x[0])}</b>：${S.z(x[1])}</div>`).join('')}</div>`;
    const draw = () => {
      const all = S.upto >= a.P.length;
      S.side.innerHTML = `${words}<div class="rd-q"><div class="rd-no">📖 讀文章：第 ${S.upto}／${a.P.length} 段</div>${all ? '讀完了！不懂的地方可以再看一次。答題時也能回頭看文章。' : '慢慢讀，讀懂了再看下一段。<br>👆 點句子可以畫重點。'}<div class="lb-row">${all ? '<button class="btn btn-orange" id="rdGo">我讀完了，開始答題 ▶</button>' : '<button class="btn btn-orange" id="rdNx">下一段 ▼</button><button class="btn btn-soft" id="rdAll">全部顯示</button>'}</div></div>`;
      const nx = g.q('#rdNx'), al = g.q('#rdAll'), go = g.q('#rdGo');
      if (nx) nx.addEventListener('click', () => { g.ctx.snd('tap'); S.show(S.upto + 1); draw(); const e = S.art.querySelector(`[data-p="${S.upto}"]`); try { e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (x) { /* 忽略 */ } });
      if (al) al.addEventListener('click', () => { g.ctx.snd('tap'); S.show(a.P.length); draw(); });
      if (go) go.addEventListener('click', () => {
        if (!warned && (Date.now() - t0) / 1000 < need) { warned = true; g.say('🐶 哇，好快！真的都讀懂了嗎？再看一遍，或是再按一次開始答題。', 'warn'); return; }
        g.ctx.snd('tap'); g.say(''); done();
      });
    };
    S.show(1); draw();
  }

  // 魔王長文上面的血條：答對一題魔王掉一格血；答錯少一顆愛心，愛心用完小狗會補，不會失敗
  function hud(g, lv) {
    const n = lv.Q.length, e = document.createElement('div'); let hp = n, h = 5, say = '答對一題，牠就掉一格血！';
    e.className = 'rd-boss'; g.body.prepend(e);
    const draw = k => { e.innerHTML = `<span class="rd-bi${k ? ' ' + k : ''}" aria-hidden="true">${hp ? lv.boss.ico : '💫'}</span><div><b>${lv.boss.name}</b><div class="rd-hp" role="img" aria-label="魔王還有 ${hp} 格血">${'<i class="on"></i>'.repeat(hp)}${'<i></i>'.repeat(n - hp)}</div><small>${say}</small></div><span class="rd-ht" role="img" aria-label="還有 ${h} 顆愛心">${'❤️'.repeat(h)}${'🤍'.repeat(5 - h)}</span>`; };
    draw();
    return {
      hit() { hp--; say = hp ? '打中了！' : '你讀懂了整篇文章，魔王被打敗了！'; draw('lk-shake'); },
      hurt() { h--; say = '小心，再看一次文章！'; if (h < 1) { h = 3; say = '🐶 小狗幫你補了 3 顆愛心，先回頭讀文章，再慢慢答。'; } draw(); },
      get hp() { return hp; }, get hearts() { return h; }
    };
  }

  function play(lv) {
    return g => {
      const a = lv.art ? ART[lv.art] : null, low = lv.b === 'low', S = setup(g, a, low), z = S.z, help = needHelp(lv.b), R = g.st = { trap: {}, sureNo: 0, guessOk: 0, first: 0, i: 0 };
      const boss = lv.boss ? hud(g, lv) : null;
      const start = () => { if (a) { S.show(a.P.length); g.q('.rd').classList.add('qs'); } ask(0); };
      const end = () => {
        const n = lv.Q.length, tr = Object.keys(R.trap).sort((x, y) => R.trap[y] - R.trap[x]);
        S.side.innerHTML = `<div class="rd-rep">📋 第一次就答對：<b>${R.first}／${n} 題</b>
          ${tr.length ? `<br>這次掉進的陷阱：${tr.map(k => `<b>${TRAP[k][0]}</b>（${R.trap[k]} 次）`).join('、')}<br>💡 ${TRAP[tr[0]][1]}` : '<br>一個陷阱都沒有掉進去，太棒了！'}
          ${R.sureNo ? `<br>🔎 有 ${R.sureNo} 題你說「很確定」，但第一次沒答對。下次選完再回頭看一次文章。` : ''}
          ${R.guessOk ? `<br>💪 有 ${R.guessOk} 題你說「有點猜」，其實第一次就答對了，可以對自己更有信心！` : ''}</div>`;
        S.look && S.look(0); if (!lv.game) note(lv.id, R.first / n);
        (lv.end || ((x, s) => x.finish(s)))(g, starsBy(n - R.first, 1, Math.ceil(n / 2)));
      };
      const ask = i => {
        if (i >= lv.Q.length) { if (a && lv.gist) gist(g, S, a, end); else end(); return; }
        R.i = i; S.look && S.look(0); g.say('');
        let clean = true, opt0 = null;
        const q = lv.Q[i], head = `<div class="rd-no">第 ${i + 1}／${lv.Q.length} 題 <button class="lk-b" id="rdSay" style="padding:2px 10px;min-height:38px" title="唸題目" aria-label="唸題目">🔊</button></div><div>${z(q.q)}</div>`;
        const slip = trap => { if (clean) { clean = false; g.misses++; } if (boss) boss.hurt(); if (trap) R.trap[trap] = (R.trap[trap] || 0) + 1; g.ctx.snd('bad'); };
        const next = why => {
          if (clean) R.first++;
          if (boss) boss.hit();
          g.ctx.snd('hit'); S.pickOn && S.on && (S.on = () => {});
          hint(`✅ ${z(why)}`, 'ok');
          const r = document.createElement('div'); r.className = 'lb-row'; r.innerHTML = `<button class="btn btn-orange" id="rdNext">${i + 1 < lv.Q.length ? '下一題 ▶' : '完成 ▶'}</button>`; S.side.querySelector('.rd-q').appendChild(r);
          r.firstChild.addEventListener('click', () => { g.ctx.snd('tap'); S.pickOn && S.pickOn(null); ask(i + 1); });
          try { r.scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ }
        };
        const hint = (h, k) => { let e = S.side.querySelector('.rd-hint'); if (!e) { e = document.createElement('div'); S.side.querySelector('.rd-q').appendChild(e); } e.className = 'rd-hint' + (k ? ' ' + k : ''); e.innerHTML = h; e.setAttribute('role', 'status'); };
        // 在文章裡點句子
        const picking = (ans, why, tip, trap) => S.pickOn((id, el) => {
          S.art.querySelectorAll('.no').forEach(e => e.classList.remove('no'));
          if (ans.includes(id)) { el.classList.add('ok'); S.look(0); next(why); }
          else { el.classList.add('no'); if (trap) slip(null); else g.ctx.snd('bad'); hint(`🔎 不是這一句。${z(tip)}`); if (q.p) S.look(q.p); }
        });

        if (q.k === 'c') {
          const opt = opt0 = shuffle([[q.ok]].concat(q.bad)); let sel = null, over = false;
          S.side.innerHTML = `<div class="rd-q${low ? ' low' : ''}">${head}<div class="rd-ch${low ? ' low' : ''}">${opt.map((o, k) => `<button class="lk-c" data-o="${k}">${z(o[0])}</button>`).join('')}</div><div class="lb-row" id="rdSure"><button class="btn btn-orange" data-sure="1" disabled>💪 很確定</button><button class="btn btn-soft" data-sure="0" disabled>🤔 有點猜</button></div></div>`;
          const bs = Array.from(S.side.querySelectorAll('[data-o]')), sb = Array.from(S.side.querySelectorAll('[data-sure]'));
          bs.forEach(b => b.addEventListener('click', () => { if (over || b.disabled) return; sel = +b.dataset.o; g.ctx.snd('tap'); bs.forEach(x => x.classList.toggle('sel', x === b)); sb.forEach(x => { x.disabled = false; }); }));
          sb.forEach(b => b.addEventListener('click', () => {
            if (over || sel === null) return;
            const o = opt[sel], sure = b.dataset.sure === '1', el = bs[sel];
            el.classList.remove('sel');
            if (o.length === 1) {
              over = true; if (clean && !sure) R.guessOk++;
              el.classList.add('right'); bs.forEach(x => { x.disabled = true; }); g.q('#rdSure').remove(); S.look && S.look(0);
              if (q.ev) { g.ctx.snd('hit'); hint('✅ 答對了！你是從哪一句知道的？<b>請在文章裡點出證據。</b>', 'tip'); picking(q.ev, q.why, '再想想看，哪一句能證明你的答案？'); if (q.p) S.look(q.p); } else next(q.why);
            } else {
              if (clean && sure) R.sureNo++;
              slip(o[1]); el.classList.add('wrong'); el.disabled = true; sel = null; sb.forEach(x => { x.disabled = true; });
              hint(`🕳️ <b>${TRAP[o[1]][0]}</b>：${z(o[2])}${a && q.p ? `<br>👀 再讀一次第 ${q.p} 段。` : ''}`);
              if (a && q.p) S.look(q.p);
            }
          }));
        } else if (q.k === 'pick') {
          S.side.innerHTML = `<div class="rd-q${low ? ' low' : ''}">${head}<div class="rd-hint tip">👆 直接點文章裡的句子。</div></div>`;
          picking(q.ans, q.why, q.hint, true);
        } else if (q.k === 'order') {
          const opt = shuffle(q.list); if (opt.every((x, k) => x === q.list[k])) opt.reverse(); let n = 0;
          S.side.innerHTML = `<div class="rd-q${low ? ' low' : ''}">${head}<div class="rd-ord">${opt.map(x => `<button class="lk-c" data-k="${q.list.indexOf(x)}">${z(x)}</button>`).join('')}</div></div>`;
          S.side.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => {
            if (b.disabled) return;
            if (+b.dataset.k === n) { n++; b.disabled = true; b.classList.remove('wrong'); b.classList.add('right'); b.insertAdjacentHTML('afterbegin', `<b>${n}. </b>`); g.ctx.snd('tap'); const h = S.side.querySelector('.rd-hint'); if (h) h.remove(); if (n === q.list.length) next(q.why); }
            else { slip('mix'); b.classList.add('lk-shake'); setTimeout(() => b.classList.remove('lk-shake'), 420); hint(`🕳️ <b>順序弄混了</b>：想一想，第 ${n + 1} 個應該是什麼？可以回頭看文章。`); }
          }));
        } else {
          S.side.innerHTML = `<div class="rd-q${low ? ' low' : ''}">${head}<div id="rdBin"></div></div>`;
          const m0 = g.misses, items = q.items.map((x, k) => ({ id: 'x' + k, name: z(x[0]), bin: x[1] }));
          g.sorter(g.q('#rdBin'), items, q.b.map(b => ({ id: b[0], name: z(b[1]), color: b[2] })), () => {
            const bad = g.misses - m0; g.misses = m0; g.say('');
            if (bad) { clean = false; g.misses++; if (boss) boss.hurt(); R.trap.mix = (R.trap.mix || 0) + bad; }
            next(q.why);
          });
        }
        const say = S.side.querySelector('#rdSay'); if (say) say.addEventListener('click', () => g.talk([plain(q.q).replace(/（　）/g, '，什麼，')].concat(q.k === 'c' ? [].map.call(S.side.querySelectorAll('[data-o]'), b => opt0[+b.dataset.o][0]) : []), .85));
        if (help && q.p && a && q.k !== 'bins' && q.k !== 'order') { hint(`🐶 小提示：答案的線索在第 ${q.p} 段。`, 'tip'); S.look(q.p); }
        if (!a) try { S.side.scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ }
      };
      g.st.ask = ask;
      if (a) read(g, S, start); else start();
    };
  }
  // 用一句話說重點：不計分、不存、不上傳，寫完和參考答案比一比
  function gist(g, S, a, done) {
    S.pickOn(null); S.look(0);
    S.side.innerHTML = `<div class="rd-q"><div class="rd-no">✍️ 最後一步（不計分）</div>用一句話，把這篇文章的重點說給小狗聽。<textarea class="rd-ta" id="rdTa" maxlength="120" placeholder="可以打字，也可以用說的"></textarea><div class="lb-row"><button class="btn btn-orange" id="rdCmp">看參考答案</button></div></div>`;
    g.q('#rdCmp').addEventListener('click', () => {
      g.ctx.snd('tap'); g.q('#rdCmp').parentNode.remove(); g.q('#rdTa').readOnly = true;
      S.side.querySelector('.rd-q').insertAdjacentHTML('beforeend', `<div class="rd-hint ok">📘 參考答案：${S.z(a.gist)}<br>比一比：你有說到「誰」和「最重要的事」嗎？不用一模一樣。</div><div class="lb-row"><button class="btn btn-orange" id="rdFin">看我的成績 ▶</button></div>`);
      g.q('#rdFin').addEventListener('click', done);
    });
  }
  // 每篇文章第一次出現的那一關，最後加「一句話說重點」
  { const seen = {}; LV.forEach(l => { if (l.art && !seen[l.art]) { seen[l.art] = 1; l.gist = true; } }); }

  function checkLv(e, L) {
    L.forEach(l => {
      const a = l.art && ART[l.art], ids = a ? sents(a) : {};
      if (l.art && !a) { e.push(`${l.short} 找不到文章`); return; }
      if (!ISL[l.isl]) e.push(`${l.short} 沒有島`);
      l.Q.forEach((q, i) => {
        const w = `${l.short} 第 ${i + 1} 題`;
        if (!q.q || !q.why) e.push(`${w} 少題目或說明`);
        if (q.p && (!a || !a.P[q.p - 1])) e.push(`${w} 要重讀的段落不存在`);
        [].concat(q.ev || [], q.ans || []).forEach(x => { if (!ids[x]) e.push(`${w} 證據句 ${x} 不存在`); });
        if (q.k === 'c') { const o = [q.ok].concat(q.bad.map(b => b[0])); if (o.length !== 4 || new Set(o).size !== 4) e.push(`${w} 選項要 4 個不重複`); q.bad.forEach(b => { if (!TRAP[b[1]] || !b[2]) e.push(`${w} 錯誤選項少提示`); }); }
        if (q.k === 'pick' && (!q.ans.length || !q.hint)) e.push(`${w} 少答案或提示`);
        if (q.k === 'order' && new Set(q.list).size !== q.list.length) e.push(`${w} 排序重複`);
        if (q.k === 'bins' && q.items.some(x => !q.b.some(b => b[0] === x[1]))) e.push(`${w} 分類籃子不對`);
      });
    });
    // 低年級每一句都要有注音，而且數量和國字一樣多
    const zc1 = (s, w) => { const t = plain(s), m = ZY[t]; if (!m || m.split(' ').length !== (t.match(/[\u4e00-\u9fff]/g) || []).length) e.push(`${w} 少注音：${t.slice(0, 8)}`); };
    L.filter(l => l.b === 'low').forEach(l => { const a = l.art && ART[l.art]; if (a) [].concat(a.t, a.gist, ...a.w, ...a.P, a.h || []).forEach(s => zc1(s, l.short)); l.Q.forEach(q => [].concat(q.q, q.why, q.hint || [], q.k === 'c' ? [q.ok].concat(...q.bad.map(b => [b[0], b[2]])) : [], q.list || [], (q.b || []).map(b => b[1]), (q.items || []).map(x => x[0])).forEach(s => zc1(s, l.short))); });
  }
  function check(e) {
    checkLv(e, LV);
    // 表格每一列的格數要和標題一樣，真的畫出來也要一樣
    Object.keys(ART).forEach(k => { const a = ART[k], n = a.tb && a.tb.head.length; if (n && (a.tb.rows.some(x => x.length !== n) || (artHtml(a, a.P.length).match(/<td>/g) || []).length !== n * a.tb.rows.length)) e.push(`《${a.t}》表格少一欄`); if (a.h && a.h.length !== a.P.length) e.push(`《${a.t}》小標題數量不對`); });
    if (new Set(LV.map(l => l.id)).size !== LV.length) e.push('關卡代號重複');
    const all = [].concat(...LV.map(l => l.Q.map(q => l.b + (l.art || '') + plain(q.q)))); if (new Set(all).size !== all.length) e.push('題目重複');
    if (Object.keys(ISL).some(k => BANDS.some(b => !LV.some(l => l.isl === k && l.b === b[0])))) e.push('有的島沒有關卡');
    // 正確答案不能老是最長的那一個，不然不讀文章也猜得到
    const cs = [].concat(...LV.map(l => l.Q.filter(q => q.k === 'c'))), long = cs.filter(q => q.bad.every(b => b[0].length < q.ok.length)).length;
    if (long > cs.length * .5) e.push(`正確答案最長的題目太多（${long}／${cs.length}）`);
  }

  // ── 推薦下一關（v3.128.0）──
  // log＝這次打開網頁後玩過的關卡 [{ id, p }]，p＝第一次就答對的比例。只放在這個分頁（sessionStorage），共用電腦時不會看到上一個同學的。
  // 連續兩關八成以上 → 換難一點；最近一關不到五成 → 先多給提示；連續兩關不到五成 → 換簡單一點。
  const DN = ['', '易', '中', '難'], dOf = l => l.d || (l.b === 'mid' && /2$/.test(l.id) ? 2 : 1);
  let log = []; try { log = JSON.parse(sessionStorage.getItem('puppy_read_log') || '[]') || []; } catch (e) { log = []; }
  const lvOf = id => LV.find(l => l.id === id);
  const logOf = (b, lg) => (lg || log).filter(x => { const l = lvOf(x.id); return l && l.b === b; });
  function note(id, p) { log.push({ id, p }); log = log.slice(-12); try { sessionStorage.setItem('puppy_read_log', JSON.stringify(log)); } catch (e) { /* 忽略 */ } }
  const needHelp = (b, lg) => { const a = logOf(b, lg), x = a[a.length - 1]; return !!x && x.p < .5; };
  function suggest(b, win, lg) {
    const L = LV.filter(l => l.b === b), a = logOf(b, lg), [x, y] = a.slice(-2), last = a[a.length - 1];
    const cur = last ? dOf(lvOf(last.id)) : 1; let d = cur, why = last ? '照你現在的程度，下一關試試這個。' : '從這一關開始吧！', up = false;
    if (y && x.p >= .8 && y.p >= .8) { d = cur + 1; up = true; why = '你連續兩關都讀得很好，挑戰難一點的吧！'; }
    else if (y && x.p < .5 && y.p < .5) { d = Math.max(1, cur - 1); why = '先玩這一關打好基礎，慢慢來沒關係。'; }
    else if (last && last.p < .5) why = '這一關會多給你提示，慢慢讀。';
    const left = L.filter(l => !win(l.id)); if (!left.length) return { done: true, up };
    const cnt = {}; Object.keys(ISL).forEach(k => { cnt[k] = L.filter(l => l.isl === k && win(l.id)).length; });
    const ord = Object.keys(ISL), avoid = last && lvOf(last.id).isl;
    // 先挑難度最接近的，再挑過關最少的島，最後避開剛玩過的島
    const best = left.slice().sort((m, n) => Math.abs(dOf(m) - d) - Math.abs(dOf(n) - d) || cnt[m.isl] - cnt[n.isl] || (m.isl === avoid) - (n.isl === avoid) || ord.indexOf(m.isl) - ord.indexOf(n.isl))[0];
    return { l: best, why, up };
  }

  // ── 三個年級：各是一個模組，外面包一層選年級 ──
  const BANDS = [['low', '低年級', '一、二年級', '有注音，文章短短的', '#e8590c'], ['mid', '中年級', '三、四年級', '故事、說明文、公告', '#2f9e44'], ['high', '高年級', '五、六年級', '長一點，要會評論和查證', '#5f3dc4']];
  const free = (id, low) => ({ id, name: `${ART[id].ico} ${ART[id].t}`, desc: `${ART[id].kind}・只讀文章，不答題`, tip: '這裡沒有題目，可以自己讀、聽，或是全班一起討論。', play(g) {
    const S = setup(g, ART[id], low); S.show(ART[id].P.length);
    S.side.innerHTML = `<div class="rd-w${low ? ' low' : ''}">🔑 關鍵詞${ART[id].w.map(x => `<div><b>${S.z(x[0])}</b>：${S.z(x[1])}</div>`).join('')}</div><div class="rd-q">💬 讀完說說看：<br>1. 這篇在說什麼？<br>2. 你最有印象的是哪一句？為什麼？<br>3. 有沒有哪裡看不懂？</div>`;
  } });
  const MOD = {};
  BANDS.forEach(([b, name]) => {
    const L = LV.filter(l => l.b === b).sort((m, n) => Object.keys(ISL).indexOf(m.isl) - Object.keys(ISL).indexOf(n.isl) || dOf(m) - dOf(n)), arts = Array.from(new Set(L.map(l => l.art).filter(Boolean)));
    MOD[b] = K.make({
      pre: '閱讀島・' + name, voice: true, css, check: b === 'low' ? check : () => {}, freeH: '📖 文章圖書館（只讀不考，老師上課也好用）',
      intro: '先把文章讀懂，再到文章裡找證據！答錯沒關係，小狗會告訴你掉進哪一種陷阱。<b>這裡不比誰快。</b>',
      frees: arts.map(id => free(id, b === 'low')),
      groups: L.length > 8 ? Object.keys(ISL).map(k => ({ h: ISL[k][0], ids: L.filter(l => l.isl === k).map(l => l.id) })) : [{ h: '🗺️ 8 座島，一座島一關', ids: L.map(l => l.id) }],   // 一座島只有一關時排在一起，選單才不會太長
      tasks: L.map(l => ({ id: l.id, ico: l.ico, short: l.short, desc: (L.length > 8 ? `【${DN[dOf(l)]}】` : `${ISL[l.isl][0]}　`) + (l.art ? `《${ART[l.art].t}》` : '') + l.desc, goal: `${ISL[l.isl][0]}　${l.desc}`, learn: l.learn, xp: 8, play: play(l) }))
    });
  });
  // 挑戰遊戲（zh_read_game.js）：每個年級也各是一個模組
  const GM = window.PUPPY_READ_GAMES ? window.PUPPY_READ_GAMES({ K, DATA, css, setup, artHtml, play, zy, plain, ZY, check: checkLv, ctx: () => ctx }) : null;
  const MODS = [].concat(...BANDS.map(x => GM ? [MOD[x[0]], GM[x[0]]] : [MOD[x[0]]]));
  // 30 分鐘閱讀評量（zh_exam.js）
  const EX = window.PUPPY_READ_EXAMS ? window.PUPPY_READ_EXAMS({ css, artHtml, ISL, setBand: b => { band = b; } }) : null;
  // 先看上次選的；沒選過就照網站上面選的年級（國中以上從高年級開始）
  let band = null, ctx = null;
  function pickBand() {
    let v = null; try { v = localStorage.getItem('puppy_read_band'); } catch (e) { /* 忽略 */ }
    if (!MOD[v]) { const gs = document.getElementById('gradeSelect'); v = gs && gs.value; if (v === 'jh' || v === 'sh') v = 'high'; }
    return MOD[v] ? v : 'mid';
  }
  const all = k => [].concat(...MODS.map(m => m[k]));
  const api = {
    attach(c) { ctx = c; MODS.forEach(m => m.attach(c)); if (EX) EX.attach(c); },
    home(el) {
      band = band || pickBand();
      if (!document.getElementById(css.id)) { const s = document.createElement('style'); s.id = css.id; s.textContent = css.text; document.head.appendChild(s); }
      el.innerHTML = `<div class="rd-band" role="group" aria-label="選年級">${BANDS.map(x => { const L = MOD[x[0]].LEVELS, n = L.filter(l => ctx.wins(l.id) > 0).length; return `<button data-band="${x[0]}" class="${x[0] === band ? 'on' : ''}" aria-pressed="${x[0] === band}" style="--bc:${x[4]}"><b>${x[1]}</b><small>${x[2]}<span>・${x[3]}</span></small><small>🏆 ${n}／${L.length} 關</small></button>`; }).join('')}</div><div id="rdSug"></div><div id="rdExam"></div><div id="rdGame"></div><div id="rdHome"></div>`;
      el.querySelectorAll('[data-band]').forEach(b => b.addEventListener('click', () => { band = b.dataset.band; try { localStorage.setItem('puppy_read_band', band); } catch (e) { /* 忽略 */ } ctx.snd('tap'); api.home(el); }));
      MOD[band].home(el.querySelector('#rdHome'));
      if (EX) EX.tile(el.querySelector('#rdExam'), band);
      if (GM) GM[band].tiles(el.querySelector('#rdGame'));
      // 文章多的時候，圖書館先收起來，關卡才不會被擠到下面
      const hm = el.querySelector('#rdHome'), fh = hm.querySelector('h4'), fl = hm.querySelector('.pz-levels');
      if (MOD[band].FREES.length > 6 && fh && fl) { const dt = document.createElement('details'); dt.className = 'rd-lib'; dt.innerHTML = `<summary>${fh.innerHTML}　共 ${MOD[band].FREES.length} 篇，點這裡打開</summary>`; fh.replaceWith(dt); dt.appendChild(fl); }
      const g = suggest(band, id => ctx.wins(id) > 0), box = el.querySelector('#rdSug');
      // 關卡很多時，一座島收成一列，先打開推薦的那一座
      const lg = logOf(band), played = lg.length && lvOf(lg[lg.length - 1].id).isl;
      const isls = Object.keys(ISL).map(k => [k, LV.filter(l => l.b === band && l.isl === k)]);
      if (isls.some(x => x[1].length > 3)) [...hm.children].filter(e => e.tagName === 'H4').forEach((h, i) => {
        const [k, L] = isls[i], ls = h.nextElementSibling, dt = document.createElement('details'), n = L.filter(l => ctx.wins(l.id) > 0).length;
        dt.className = 'rd-isl'; dt.dataset.isl = k; dt.open = (g.l ? g.l.isl === k : i === 0) || k === played;
        dt.innerHTML = `<summary style="--ic:${ISL[k][1]}"><b>${ISL[k][0]}</b><span>${n === L.length ? '🏆 全部過關' : `過關 ${n}／${L.length}`}</span></summary>`;
        h.replaceWith(dt); dt.appendChild(ls);
      });
      if (g.l) {
        box.innerHTML = `<div class="rd-sug"><span>🐶 ${g.why}</span><button class="btn btn-orange" id="rdSugGo">${g.l.ico} ${g.l.short} ▶</button></div>`;
        box.querySelector('#rdSugGo').addEventListener('click', () => { ctx.snd('tap'); MOD[band]._t.startTask(MOD[band].TASKS.findIndex(t => t.id === g.l.id)); });
      } else box.innerHTML = `<div class="rd-sug"><span>🎉 這個年級的關卡全部過關了！${band === 'high' ? '可以回頭挑戰還沒拿到三顆星的。' : '可以試試上面更高的年級。'}</span></div>`;
    },
    render() { (MODS.find(m => m._t.state()) || MOD[band || pickBand()]).render(); },
    isPlaying: () => MODS.some(m => m.isPlaying()),
    hide() { MODS.forEach(m => m.hide()); }, leave() { MODS.forEach(m => m.leave()); },
    LEVELS: all('LEVELS'), TASKS: all('TASKS'), FREES: all('FREES'),
    _t: { ART, LV, TRAP, ISL, MOD, GM, EX, BANDS, ZY, zy, suggest, needHelp, dOf, errs: [], band: b => { band = b; }, checkAll() { const e = []; MODS.forEach(m => { m._t.checkAll(); e.push(...m._t.errs); }); if (EX) e.push(...EX._t.errs()); api._t.errs = e; return !e.length; } }
  };
  window.PuppyZhRead = api;
})();
