// 《汪汪小精靈 學習小伙伴》📚 國語教室：🏛️ 圖書館探險隊（v3.141.0：33 堂，分低、中、高年級）
// 一堂課五步：接任務 → 先學會（圖解、例子、示範）→ 動手玩 → 自己試 → 帶著走，大約 15 分鐘。內容在 zh_lib_data.js（最早的 3 堂）和 zh_lib_data2.js 以後（用資料寫，玩法在 zh_lib_act.js），低年級的注音在 zh_lib_zy.js。
// 星星只看「自己試」和要下判斷的題目第一次有沒有答對（R.one）；「動手玩」放錯沒有關係。
// 每個年級各是一個 PuppyLabKit 模組，外面包一層選單（寫法和 zh_read.js 一樣）。
(function () {
  'use strict';
  const K = window.PuppyLabKit, D = window.PUPPY_LIB; if (!K || !D) return;
  const { shuffle, starsBy } = K, ZY = window.PUPPY_LIB_ZY || {};
  const plain = s => String(s).replace(/<[^>]*>/g, '');

  const css = { id: 'lqCss', text: window.PuppyLibActCss + `
.lq{max-width:980px;margin:0 auto;color:#3b3229;font-size:1.15rem;line-height:1.75;text-align:left}
.lq.low{font-size:1.4rem;line-height:1.95}
.lq-steps{list-style:none;display:flex;gap:6px;margin:0 0 10px;padding:0;font-size:1rem;line-height:1.4}
.lq-steps li{flex:1;text-align:center;font-weight:900;border-radius:12px;padding:7px 4px;background:#eee7de;color:#6d5c50}
.lq-steps li.on{background:#8a4b2a;color:#fff}.lq-steps li.ok{background:#d9efd9;color:#1b5e20}
.lq-say{display:flex;gap:14px;align-items:center;background:#fff8ec;border:2px solid #ecd3a8;border-radius:20px;padding:14px 18px;font-weight:700}
.lq-say>span{font-size:4.4rem;line-height:1.1;flex:0 0 auto}.lq-say p{margin:0 0 4px}
.lq-h{display:flex;align-items:center;gap:10px;font-weight:900;margin:6px 0 8px;color:#7a3e16}
.lq-tip{background:#fff9db;border:2px solid #ffe066;border-radius:14px;padding:8px 14px;font-weight:700;margin:8px 0}
.lq-v{font:inherit;font-size:1.1rem;flex:0 0 auto;min-width:46px;min-height:46px;border-radius:50%;border:2px solid #ecd3a8;background:#fff;cursor:pointer;line-height:1}
.lq-tags{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;min-height:62px;margin:8px 0}
.lq .lk-it{font-size:1em;line-height:1.6}
.lq .lk-ask{font-size:1em;line-height:1.75;max-width:none}.lq .lk-c{font-size:.95em;line-height:1.6}
.lq.low .lk-ch{grid-template-columns:1fr}
.lq-pt{position:relative;cursor:pointer;border:4px dashed transparent;border-radius:10px;box-sizing:border-box;font:inherit;color:inherit;text-align:center;padding:0;background:none}
.lq-pt.open{border-color:#e8590c}.lq-pt.done{border-style:solid;border-color:#2e7d32}.lq-pt.no{border-color:#c62828;border-style:solid}
.lq-pt:focus-visible,.lq-sl:focus-visible,.lq-bk:focus-visible,.lq-ln:focus-visible{outline:4px solid #1c7ed6;outline-offset:2px}
.lq-nm{display:block;background:#2e7d32;color:#fff;border-radius:8px;padding:0 10px;font-weight:900;font-size:.8em;margin:4px auto 0;width:max-content;max-width:100%}
.lq-nm .zc i{color:#fff}
.lq-cv{display:grid;grid-template-columns:minmax(0,1fr) 74px minmax(0,1fr);max-width:660px;margin:0 auto;align-items:stretch;font-weight:900}
.lq-cv .lq-pt>div{height:250px;box-sizing:border-box;padding:12px 10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:#a5d8ff;line-height:1.6}
.lq-cv .sp>div{background:#339af0;color:#fff;padding:8px 0;font-size:1.25rem;gap:4px}.lq-cv .sp i{font-style:normal;line-height:1.25}
.lq-cv .bk>div{font-size:.78em}.lq-cv .ti{font-size:1.15em}.lq-cv svg{width:120px;max-width:100%}.lq-cv small{font-size:.66em;font-weight:700}
.lq-pg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;max-width:860px;margin:10px auto 0}
.lq-pg .lq-pt>div{min-height:210px;box-sizing:border-box;background:#fffef6;border:1px solid #d8cdb8;border-radius:4px;padding:12px 8px;font-size:.72em;font-weight:700;display:flex;flex-direction:column;justify-content:center;gap:4px;line-height:1.8}
.lq-pg .toc p{display:flex;justify-content:space-between;margin:0;border-bottom:2px dotted #bba}.lq-pg p{margin:0}.lq-pg .big{font-size:1.45em;font-weight:900}
.lq-pg .copy>div{text-align:left}
.lq-two .lq-cv .lq-pt>div{height:200px}.lq-two .lq-pg .lq-pt>div{min-height:176px}
.lq-guest{display:flex;gap:12px;align-items:center;background:#fff;border:3px solid #ffa94d;border-radius:18px;padding:6px 14px;font-weight:900;margin:8px 0}.lq-guest>span{font-size:2.8rem;line-height:1.2}
.lq-todo{background:#fffef6;border:3px solid #d8b98a;border-radius:18px;padding:12px 18px}.lq-todo label{display:flex;gap:12px;align-items:center;font-weight:700;padding:5px 0;cursor:pointer}.lq-todo input{width:28px;height:28px;flex:0 0 auto;accent-color:#2e7d32}
.lq-todo b{color:#7a3e16}
.lq-row{display:flex;align-items:flex-end;background:linear-gradient(#f6e6cd,#ecd5b0);border-bottom:14px solid #a0683a;border-radius:8px 8px 0 0;padding:10px 6px 0;overflow-x:auto;justify-content:safe center}
.lq-bk{flex:0 0 auto;width:72px;height:186px;display:flex;flex-direction:column;justify-content:flex-start;align-items:center;box-sizing:border-box;border:2px solid rgba(0,0,0,.35);border-radius:6px 6px 0 0;background:var(--c);color:#fff;position:relative;font-family:inherit;padding:8px 0 0;margin:0 1px;touch-action:none;user-select:none;-webkit-user-select:none}
.lq-bk>span{display:flex;flex-direction:column;align-items:center;font-weight:900;font-size:.95rem;line-height:1.12}.lq-bk>span u{text-decoration:none}
.lq-bk>i{position:absolute;left:3px;right:3px;bottom:7px;background:#fff;color:#222;font:800 14.5px/1.25 Arial,sans-serif;border-radius:4px;padding:3px 0;min-height:56px;display:flex;flex-direction:column;justify-content:center;text-align:center}
button.lq-bk{cursor:pointer}.lq-bk.on{outline:5px solid #ffca28;transform:translateY(-8px)}.lq-bk.ok{outline:5px solid #2e7d32}.lq-bk.no{outline:5px solid #c62828}
.lq-sl{flex:0 0 32px;height:186px;border:3px dashed #a0683a;border-radius:8px;background:rgba(255,255,255,.55);color:#7a3e16;font-family:inherit;font-weight:900;font-size:1.7rem;cursor:pointer;padding:0}
.lq-on .lb-msg:not(:empty){position:sticky;bottom:10px;z-index:5;background:#fff;border:3px solid currentColor;border-radius:16px;padding:8px 14px;max-width:900px;margin:8px auto;box-shadow:0 4px 14px rgba(0,0,0,.18);line-height:1.6}
.lq-on .lb-row{scroll-margin-bottom:120px}.lq-tags:empty{display:none}
.lq-on.lq-lo .lb-msg{font-size:1.3rem;line-height:1.9}.lq-on.lq-lo .lb-learn{font-size:1.2rem;line-height:2}
.lq-sl:hover,.lq-sl.ho{background:#fff3bf}
.lq-cart{display:flex;gap:16px;justify-content:center;align-items:flex-end;min-height:202px;background:#e7f0f4;border-radius:16px;padding:8px 12px;margin:8px 0;box-sizing:border-box}
.lq-cart .lq-bk{cursor:grab;border-radius:6px}
.lq-lab{display:grid;grid-template-columns:200px minmax(0,1fr);gap:18px;align-items:center}
.lq-lab .lb{background:#fff;border:4px solid #1f6f8b;border-radius:12px;overflow:hidden}.lq-lab .lb button{display:block;width:100%;font:900 1.7rem/1.3 Arial,sans-serif;border:0;border-bottom:2px solid #cfe0e6;background:#fff;color:#222;min-height:62px;cursor:pointer}.lq-lab .lb button.on{background:#ffec99}.lq-lab .lb button.seen::after{content:' ✓';color:#2e7d32}
.lq-want{display:inline-block;background:#fff;border:3px solid #1f6f8b;border-radius:10px;padding:2px 14px;font:900 1.2rem/1.5 Arial,sans-serif;color:#222}
.lq-br{border:2px solid #9aa7b1;border-radius:14px;overflow:hidden;background:#fff}
.lq-br>div{background:#dfe5ea;padding:7px 12px;font:700 .95rem/1.4 Arial,sans-serif;color:#33414d;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lq-br h3{margin:10px 16px 4px;font-size:1.3rem;color:#22323f}
.lq-ln{display:block;width:calc(100% - 20px);margin:5px 10px;text-align:left;font:inherit;font-weight:700;color:#22323f;background:#fff;border:2px solid transparent;border-radius:10px;padding:7px 10px;min-height:46px;cursor:pointer}
.lq-ln:hover{border-color:#91c8f2;background:#f1f8ff}.lq-ln.g{background:#e6f6e6;border-color:#69b56b}.lq-ln.b{background:#fff0e6;border-color:#f08c5a}.lq-ln small{display:block;font-weight:800;line-height:1.5}
.lq-ln[disabled]{color:#22323f;cursor:default}.lq-ln.z{opacity:.6}
.lq-six{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin:8px 0}.lq-six span{background:#eee7de;border-radius:10px;text-align:center;font-weight:900;font-size:1rem;line-height:1.35;padding:6px 2px;color:#5f5046}.lq-six small{display:block;font-size:.8rem;font-weight:700}.lq-six .on{background:#1c6fb5;color:#fff}
.lq-chat{display:grid;gap:8px;margin:8px 0}.lq-chat div{border-radius:16px;padding:8px 14px;font-weight:700;max-width:80%}.lq-chat .me{background:#d0ebff;justify-self:end}.lq-chat .ai{background:#f1f3f5}
.lq-map{width:100%;height:auto;display:block;border-radius:22px;margin-bottom:12px}
.lq-hall{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.lq-u{margin:16px 0 8px;font-size:1.35rem}
.lq-go{font-family:inherit;text-align:left;border:3px solid var(--c);border-radius:20px;background:#fff;color:#3b3229;padding:14px 16px;cursor:pointer;line-height:1.6;box-shadow:0 5px 0 var(--c);display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start}
.lq-go:active{transform:translateY(4px);box-shadow:0 1px 0 var(--c)}
.lq-go b{display:block;font-size:1.3rem;color:var(--c)}.lq-go em{font-style:normal;font-weight:900;background:var(--c);color:#fff;border-radius:99px;padding:1px 12px;font-size:.9rem}.lq-go small{display:block;font-size:.98rem;font-weight:700}
.zn{white-space:nowrap}.zc{display:inline-block;position:relative;padding-right:.62em;text-indent:0;line-height:1.5}
.zc i{position:absolute;right:.2em;top:50%;transform:translateY(-50%);width:.38em;font-style:normal;font-weight:700;color:#6b4a1c;text-align:center;line-height:1}
.zc s{display:block;font-size:.37em;line-height:1.02;text-decoration:none}.zc u{display:block;font-size:.4em;height:.45em;line-height:.8;text-decoration:none}
.zc em{position:absolute;left:92%;bottom:.3em;font-size:.44em;font-style:normal;line-height:1}
@media (max-width:760px){.lq-hall{grid-template-columns:1fr}.lq-row{justify-content:flex-start}.lq-six{grid-template-columns:repeat(3,1fr)}.lq-say>span{font-size:3rem}.lq.low{font-size:1.2rem}.lq-lab{grid-template-columns:1fr}.lq-steps{font-size:.85rem}.lq-pg{gap:4px}.lq-pg .lq-pt>div{font-size:.6em;padding:8px 4px}.lq-cv{grid-template-columns:minmax(0,1fr) 48px minmax(0,1fr)}.lq-cv .lq-pt>div{padding:6px 3px}.lq-cv .ti{font-size:1em}.lq-pg .zn{white-space:normal}.lq-pg .big{font-size:1.2em}}` };

  // ── 注音（低年級；和閱讀島用同一個開關）──
  const zyOn = () => { try { return localStorage.getItem('puppy_read_zy') !== '0'; } catch (e) { return true; } };
  function zc(ch, r) { const t = (r.match(/[ˊˇˋ]/) || [''])[0], l = r[0] === '˙', b = r.replace(/[˙ˊˇˋ]/g, ''); return `<span class="zc">${ch}<i aria-hidden="true">${l ? '<u>˙</u>' : ''}${b.split('').map(x => `<s>${x}</s>`).join('')}${t ? `<em>${t}</em>` : ''}</i></span>`; }
  function z(s) {
    if (!zyOn()) return s;
    const m = ZY[plain(s)]; if (!m) return s;
    const a = m.split(' '); let k = 0;
    return s.replace(/<[^>]*>|(「?)([\u4e00-\u9fff])([，。！？：；、」…]*)/g, (x, l, c, e) => { if (!c) return x; const h = l + zc(c, a[k++] || '') + e; return l || e ? `<span class="zn">${h}</span>` : h; });
  }

  // ── 一堂課的外殼 ──：steps＝五個函式 (main, next)；R.one(ok) 記一題第一次有沒有答對
  const NAMES = ['接任務', '先學會', '動手玩', '自己試', '帶著走'];
  function run(g, low, steps) {
    const R = { n: 0, ok: 0, step: 0, one(ok) { R.n++; if (ok) R.ok++; } }, t = low ? z : (s => s);
    g.body.innerHTML = `<div class="lq${low ? ' low' : ''}"><ol class="lq-steps"></ol><div id="lqMain"></div></div>`;
    { const w = g.body.parentNode; w.classList.add('lq-on'); if (low) w.classList.add('lq-lo'); }
    const go = i => {
      R.step = i; R.key = null; g.say(''); g.box.innerHTML = '';
      g.q('.lq-steps').innerHTML = NAMES.map((n, k) => `<li class="${k === i ? 'on' : k < i ? 'ok' : ''}"${k === i ? ' aria-current="step"' : ''}>${k < i ? '✓ ' : k + 1 + ' '}${n}</li>`).join('');
      steps[i](g.q('#lqMain'), () => { if (i + 1 < steps.length) go(i + 1); else g.finish(starsBy(R.n - R.ok, 1, Math.ceil(R.n * .4))); }, R, t);
      if (i) top(g);
    };
    R.go = go; g.st = R; go(0);
  }
  const top = g => { try { const e = g.q('.lq'); if (e.getBoundingClientRect().top < 0) e.scrollIntoView({ block: 'start' }); } catch (x) { /* 忽略 */ } };
  const btn = (el, label, fn, g) => { const r = document.createElement('div'); r.className = 'lb-row'; r.innerHTML = `<button class="btn btn-orange" data-nx="1">${label}</button>`; el.appendChild(r); r.firstChild.addEventListener('click', () => { g.ctx.snd('tap'); g.say(''); fn(); }, { once: true }); try { r.scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ } };
  const voice = (el, g, text) => el.querySelectorAll('.lq-v').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); g.talk([].concat(typeof text === 'function' ? text() : text).map(plain), .8); }));
  const V = '<button class="lq-v" title="唸給我聽" aria-label="唸給我聽">🔊</button>';
  // 第一步：故事
  const tale = (g, D0, t, go) => (el, next) => { el.innerHTML = `<div class="lq-say"><span aria-hidden="true">🦉</span><div>${D0.tale.map(x => `<p>${t(x)}</p>`).join('')}</div>${V}</div>`; voice(el, g, D0.tale); btn(el, go, next, g); };
  // 選擇題（用 lab_kit 的 ask，答錯可以再選）；記第一次有沒有答對
  function ask(g, el, q, R, t, done, o) {
    const m = { q: t(q.q) + ' ' + V, ch: q.ch.map(t), why: t(q.why), bad: q.bad.map(x => (x ? t(x) : '')), pic: q.pic };
    g.ask(m, ok => { R.one(ok); done(); }, Object.assign({ el, last: '繼續 ▶' }, o));
    voice(el, g, () => [q.q].concat([].map.call(el.querySelectorAll('.lk-c'), b => q.ch[+b.dataset.i])));
    if (el.firstElementChild) el.querySelectorAll('.lk-ch').forEach(x => { if (q.ch.every(c => plain(c).length > 14)) x.style.gridTemplateColumns = '1fr'; });
  }
  const asks = (g, el, list, R, t, done, pre) => { let i = 0; const nx = () => { if (i >= list.length) { done(); return; } const q = list[i++]; ask(g, el, q, R, t, nx, { head: list.length > 1 ? `${pre || '第'} ${i}／${list.length} 題` : '' }); }; nx(); };
  // 第四步：帶走的任務卡（不計分，不用打勾也能完成）
  const card = (g, D0, t, label, tip) => (el, next) => {
    el.innerHTML = `<div class="lq-todo"><b>🎒 ${t(D0.card)}</b> ${V}${D0.todo.map(x => `<label><input type="checkbox"><span>${t(x)}</span></label>`).join('')}<div class="section-sub" style="margin:4px 0 0">${tip}</div></div>`;
    voice(el, g, [D0.card].concat(D0.todo)); btn(el, label, next, g);
  };

  // ════════════ 低年級：書的結構 ════════════
  const CLOUD = '<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M10 74q18-22 36-4t36-6 32 10z" fill="#4dabf7"/><g fill="#fff"><circle cx="44" cy="38" r="16"/><circle cx="62" cy="28" r="20"/><circle cx="80" cy="40" r="15"/><rect x="42" y="38" width="40" height="17" rx="8"/></g><circle cx="56" cy="34" r="2.6"/><circle cx="70" cy="34" r="2.6"/><path d="M58 41q5 5 10 0" fill="none" stroke="#222" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const bookPart = (id, k) => {
    const b = D.book.bk, h = { front: `<span class="ti">${z(b.name)}</span>${CLOUD}<small>${z(b.by)}</small><small>${z(b.pic)}</small>`, spine: b.name.split('').map(c => `<i>${c}</i>`).join(''), back: `<span>${z(b.blurb)}</span>`,
      title: `<p class="big">${z(b.name)}</p><p>${z(b.by)}</p><p>${z(b.pic)}</p><p>${z(b.pub)}</p>`, toc: `<p class="big" style="justify-content:center;border:0">${k ? '⋯' : z(b.cap)}</p>${b.rows.map(r => `<p><span>${z(r[0])}</span><b>${r[1]}</b></p>`).join('')}`, copy: b.cp.map(x => `<p>${z(x)}</p>`).join('') }[id];
    return `<div class="lq-pt ${{ spine: 'sp', back: 'bk', toc: 'toc', copy: 'copy' }[id] || ''}" role="button" tabindex="0" data-pt="${id}" aria-label="書的一個地方"><div>${h}</div></div>`;
  };
  const OUT = ['back', 'spine', 'front'], INN = ['title', 'toc', 'copy'];
  const press = (e, fn) => { e.addEventListener('click', fn); e.addEventListener('keydown', x => { if (x.target === e && (x.key === 'Enter' || x.key === ' ')) { x.preventDefault(); fn(); } }); };
  // 把名字放到書的對應位置
  function tags(g, el, ids, tip, done) {
    const P = D.book.parts, left = shuffle(ids); let pick = null;
    el.innerHTML = `<div class="lq-h">${V}<span>${z(tip)}</span></div><div class="lq-tags"></div><div class="${ids === OUT ? 'lq-cv' : 'lq-pg'}">${(ids === OUT ? ids : shuffle(ids)).map(i => bookPart(i, 1)).join('')}</div><div class="lq-tip">${z(D.book.tip)}</div>`;
    voice(el, g, [tip, D.book.tip]);
    const box = el.querySelector('.lq-tags'), pt = i => el.querySelector(`[data-pt="${i}"]`);
    el.querySelectorAll('[data-pt]').forEach(e => { e.classList.add('open'); press(e, () => { if (e.classList.contains('done')) { g.talk(P[e.dataset.pt][1]); return; } if (!pick) { g.say(z(D.book.pickFirst), 'warn'); return; } put(pick, e.dataset.pt); }); });
    const draw = () => { box.innerHTML = left.map(i => `<button class="lk-it${pick === i ? ' on' : ''}" data-n="${i}">${z(P[i][0])}</button>`).join(''); box.querySelectorAll('[data-n]').forEach(b => g.drag(b, '[data-pt].open', h => put(b.dataset.n, h.dataset.pt), () => { pick = pick === b.dataset.n ? null : b.dataset.n; g.ctx.snd('tap'); draw(); if (pick) g.talk(P[pick][0]); })); };
    const put = (n, p) => {
      const e = pt(p); pick = null;
      if (n !== p) { g.miss(z(D.book.wrong)); e.classList.add('no', 'lk-shake'); g.after(600, () => e.classList.remove('no', 'lk-shake')); draw(); return; }
      left.splice(left.indexOf(n), 1); e.classList.remove('open'); e.classList.add('done'); e.insertAdjacentHTML('beforeend', `<span class="lq-nm">${z(P[n][0])}</span>`);
      g.good(z(P[n][1])); g.talk(P[n][1]); draw(); if (!left.length) { el.querySelector('.lq-tip').remove(); btn(el, z(D.book.next) + ' ▶', done, g); }
    };
    draw();
  }
  // 客人問問題，學生點書的位置
  function guests(g, el, R, done) {
    let i = 0;
    const nx = () => {
      if (i >= D.book.guests.length) { done(); return; }
      const [ico, q, ans, why] = D.book.guests[i++]; let clean = true, over = false;
      el.innerHTML = `<div class="lq-two"><div class="lq-h" style="margin:0"><span>${z(D.book.askTip)}　${i}／${D.book.guests.length}</span></div><div class="lq-guest"><span aria-hidden="true">${ico}</span><div>${z(q)}</div>${V}</div><div class="lq-cv">${OUT.map(p => bookPart(p)).join('')}</div><div class="lq-pg">${INN.map(p => bookPart(p)).join('')}</div></div>`;
      voice(el, g, q);
      el.querySelectorAll('[data-pt]').forEach(e => press(e, () => {
        if (over) return; const id = e.dataset.pt;
        if (ans.includes(id)) { over = true; R.one(clean); e.classList.add('done'); g.good(z(why)); g.talk(why); btn(el, z(D.book.next) + ' ▶', nx, g); }
        else { clean = false; g.miss(z(D.book.wrong) + ' ' + z(D.book.parts[id][1])); e.classList.add('no', 'lk-shake'); g.after(600, () => e.classList.remove('no', 'lk-shake')); }
      }));
    };
    nx();
  }
  const playBook = g => run(g, true, [
    tale(g, D.book, z, z(D.book.go) + ' ▶'),
    teach(g, D.book, z),
    (el, next) => tags(g, el, OUT, D.book.out, () => tags(g, el, INN, D.book.inn, next)),
    (el, next, R) => guests(g, el, R, () => asks(g, el, [Object.assign({ pic: `<div class="lq-pg" style="grid-template-columns:min(320px,80vw);margin:0">${bookPart('toc').replace('role="button" tabindex="0"', '')}</div>` }, D.book.try1), D.book.try2], R, z, next)),
    card(g, D.book, z, z(D.book.done) + ' 🎉', z(D.book.cardTip))
  ]);

  // ════════════ 中年級：索書號 ════════════
  const COL = ['#c92a2a', '#1864ab', '#2b8a3e', '#862e9c', '#a34700', '#0b7285', '#5f3dc4', '#364fc7'];
  const nos = id => D.B[id].slice(1).filter(Boolean);
  // 比兩本書誰在前面：分類號（小數）→ 作者號 → 第幾集
  const vol = b => +(b[3] || 'v.0').slice(2);
  const cmp = (a, b) => { const x = D.B[a], y = D.B[b]; return parseFloat(x[1]) - parseFloat(y[1]) || +x[2] - +y[2] || vol(x) - vol(y); };
  const sorted = a => a.every((x, i) => !i || cmp(a[i - 1], x) <= 0);
  // 說明 a 為什麼在 b 的左邊
  function because(a, b) {
    if (cmp(a, b) > 0) [a, b] = [b, a];
    const x = D.B[a], y = D.B[b], [xi, xd = ''] = x[1].split('.'), [yi, yd = ''] = y[1].split('.');
    if (xi !== yi) return `先比分類號：<b>${x[1]}</b> 比 <b>${y[1]}</b> 小，要在左邊。`;
    if (xd !== yd) { let i = 0; while (xd[i] === yd[i]) i++; return xd[i] === undefined ? `<b>${x[1]}</b> 比 <b>${y[1]}</b> 小，要在左邊。` : `小數點前面都是 ${xi}，再比小數點後第 ${i + 1} 位：<b>${xd[i]}</b> 比 <b>${yd[i]}</b> 小，所以 ${x[1]} 在左邊。`; }
    if (x[2] !== y[2]) return `分類號一樣，比作者號：<b>${x[2]}</b> 比 <b>${y[2]}</b> 小，要在左邊。`;
    return `前面都一樣，比第幾集：<b>${x[3] || '沒有集數'}</b> 在 <b>${y[3]}</b> 的左邊。`;
  }
  const bk = (id, tag, at) => `<${tag || 'div'} class="lq-bk" data-bk="${id}" ${at || ''} style="--c:${COL[Object.keys(D.B).indexOf(id) % COL.length]}" aria-label="${D.B[id][0]}，索書號 ${nos(id).join(' ')}"><span>${D.B[id][0].replace(/[，]/g, '').split('').map(c => `<u>${c}</u>`).join('')}</span><i>${nos(id).map(x => `<b>${x}</b>`).join('')}</i></${tag || 'div'}>`;
  // 認識書標
  function label(g, el, R, done) {
    const L = D.call.lines, v = ['388.5', '2610', 'v.2'], seen = {};
    el.innerHTML = `<div class="lq-h">把書標放大來看。每一行都點點看，它在說什麼？</div><div class="lq-lab"><div class="lb">${L.map((l, i) => `<button data-l="${i}">${v[i]}</button>`).join('')}</div><div class="lq-tip" id="lqEx">👈 點書標的每一行</div></div><div id="lqMore"></div>`;
    el.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.l; g.ctx.snd('tap'); el.querySelectorAll('[data-l]').forEach(x => x.classList.toggle('on', x === b)); b.classList.add('seen'); el.querySelector('#lqEx').innerHTML = `<b>${L[i][1]}</b>：${L[i][2]}`;
      if (!seen[i]) { seen[i] = 1; if (Object.keys(seen).length === L.length) { el.querySelector('#lqMore').innerHTML = `<div class="lq-tip">💡 ${D.call.note}</div>`; btn(el, '看懂了 ▶', () => asks(g, el, D.call.lq, R, s => s, done, '小測試'), g); } }
    }));
  }
  // 把還書車的書放回書架
  function shelve(g, el, o, done) {
    let shelf = o.shelf.slice(), cart = shuffle(o.cart), pick = null;
    el.innerHTML = `<div class="lq-h">🚚 ${o.h}</div><div class="lq-tip">${o.tip}</div><div class="lq-cart"></div><div class="lq-row"></div><div class="section-sub" style="margin:6px 0 0">點一本書，再點書架上的「＋」；也可以直接拖過去。</div>`;
    const C = el.querySelector('.lq-cart'), S = el.querySelector('.lq-row');
    const draw = last => {
      C.innerHTML = cart.length ? cart.map(i => bk(i, 'button')).join('') : '<b style="align-self:center">🎉 這一車都送回家了！</b>';
      if (pick) { const e = C.querySelector(`[data-bk="${pick}"]`); if (e) e.classList.add('on'); }
      const sl = i => (cart.length ? `<button class="lq-sl" data-sl="${i}" aria-label="放在第 ${i + 1} 個位置">＋</button>` : '');
      S.innerHTML = sl(0) + shelf.map((id, i) => bk(id) + sl(i + 1)).join('');
      if (last) { const e = S.querySelector(`[data-bk="${last}"]`); if (e) { e.classList.add('ok'); try { if (S.scrollWidth > S.clientWidth) S.scrollLeft = e.offsetLeft - S.clientWidth / 2; } catch (x) { /* 忽略 */ } } }
      C.querySelectorAll('[data-bk]').forEach(b => g.drag(b, '[data-sl]', h => put(b.dataset.bk, +h.dataset.sl), () => { pick = pick === b.dataset.bk ? null : b.dataset.bk; g.ctx.snd('tap'); draw(); }));
      S.querySelectorAll('[data-sl]').forEach(b => b.addEventListener('click', () => { if (!pick) { g.say('先點一本還書車上的書喔！', 'warn'); return; } put(pick, +b.dataset.sl); }));
    };
    const put = (id, i) => {
      const n = shelf.slice(); n.splice(i, 0, id); pick = null;
      if (sorted(n)) { shelf = n; cart.splice(cart.indexOf(id), 1); g.good(i ? because(shelf[i - 1], id) : because(id, shelf[1])); draw(id); if (!cart.length) btn(el, o.btn || '下一車 ▶', done, g); }
      else { const bad = i && cmp(shelf[i - 1], id) > 0 ? shelf[i - 1] : shelf[i]; g.miss(`再看一次。${because(id, bad)}`); draw(); }
    };
    draw();
  }
  const CASE = Object.keys(D.B).filter(k => k !== 's2').sort(cmp);
  const caseHtml = ids => [0, 6, 12].map(k => `<div class="lq-row">${ids.slice(k, k + 6).map(i => bk(i, 'button')).join('')}</div>`).join('');
  // 照索書號找書；抓出放錯的書
  function hunt(g, el, R, done) {
    const Q = D.call.find.map(id => ({ id })).concat(D.call.swap.map(s => ({ s }))); let i = 0;
    const nx = () => {
      if (i >= Q.length) { asks(g, el, [D.call.last], R, s => s, done); return; }
      const q = Q[i++], ids = CASE.slice(); let clean = true, over = false;
      if (q.s) { const [a, b] = q.s.map(x => ids.indexOf(x)); [ids[a], ids[b]] = [ids[b], ids[a]]; }
      const ok = q.id ? [q.id] : q.s;
      el.innerHTML = `<div class="lq-h">第 ${i}／${Q.length} 題　${q.id ? `客人要找這本書：<span class="lq-want">${nos(q.id).join('　')}</span>` : '🔍 有兩本書放反了，點出其中一本。'}</div>${i === 1 ? `<div class="lq-tip">${D.call.zig}</div>` : ''}<div>${caseHtml(ids)}</div>`;
      el.querySelectorAll('[data-bk]').forEach(b => b.addEventListener('click', () => {
        if (over) return; const id = b.dataset.bk;
        if (ok.includes(id)) { over = true; R.one(clean); ok.forEach(x => el.querySelector(`[data-bk="${x}"]`).classList.add('ok')); g.good(q.id ? `找到了，是《${D.B[id][0]}》！` : `抓到了！${because(q.s[0], q.s[1])}`); btn(el, '繼續 ▶', nx, g); }
        else {
          clean = false; b.classList.add('no'); g.after(700, () => b.classList.remove('no'));
          if (q.id) g.miss(`這本是 ${nos(id).join(' ')}。${cmp(id, q.id) < 0 ? '你要找的還在後面。' : '你要找的在前面。'}`);
          else { const k = Math.floor(ids.indexOf(q.s[0]) / 6), k2 = Math.floor(ids.indexOf(q.s[1]) / 6); g.miss(`這本沒有放錯。看看第 ${k === k2 ? k + 1 : [k + 1, k2 + 1].sort().join(' 層和第 ')} 層，一本一本往右比。`); }
        }
      }));
    };
    nx();
  }
  const playCall = g => run(g, false, [
    tale(g, D.call, s => s, '看懂書的地址 ▶'),
    teach(g, D.call, same),
    (el, next, R) => label(g, el, R, () => { let i = 0; const nx = () => { if (i >= D.call.rounds.length) { next(); return; } const r = D.call.rounds[i++]; shelve(g, el, Object.assign({ btn: i < D.call.rounds.length ? '下一車 ▶' : '圖書館開門了 ▶' }, r), nx); }; nx(); }),
    (el, next, R) => hunt(g, el, R, next),
    card(g, D.call, s => s, '完成任務 🎉', '可以先抄下來。這是去圖書館做的，現在不用打勾。')
  ]);
  // 自由練習：每次隨機出一車（沒有分數，老師上課示範也好用）
  function playFree(g) {
    const ids = CASE.concat('s2').filter(k => k !== 's31'), nx = () => { g.body.parentNode.classList.add('lq-on'); const p = shuffle(ids).slice(0, 7), cart = p.slice(0, 3), shelf = p.slice(3).sort(cmp); shelve(g, g.q('#lqMain'), { h: '隨機的一車書', tip: '先比分類號，再比作者號，最後比第幾集。', shelf, cart, btn: '再來一車 ▶' }, nx); };
    g.body.innerHTML = '<div class="lq"><div id="lqMain"></div></div>'; nx();
  }

  // ════════════ 高年級：網路資料評估 ════════════
  const six = on => `<div class="lq-six" aria-label="六何檢查表">${Object.keys(D.SIX).map(k => `<span class="${on[k] ? 'on' : ''}">${D.SIX[k][0]}<small>${D.SIX[k][1]}</small></span>`).join('')}</div>`;
  const frame = (url, t, inner) => `<div class="lq-br"><div>🌐 ${url}</div><h3>${t}</h3>${inner}<div style="height:6px;padding:0;background:none"></div></div>`;
  function pages(g, el, R, done) {
    const W = D.web, on = {}; let i = 0;
    const nx = () => {
      if (i >= W.pages.length) { done(); return; }
      const p = W.pages[i++], need = p.L.filter(l => l[1]).length; let got = 0;
      el.innerHTML = `<div class="lq-h">🔎 第 ${i}／${W.pages.length} 個網頁</div>${i === 1 ? `<div class="lq-tip">${W.how}</div>` : ''}<div id="lqSix">${six(on)}</div>${frame(p.url, p.t, p.L.map((l, k) => `<button class="lq-ln" data-k="${k}">${l[0]}</button>`).join(''))}<div class="lk-prog" id="lqN">找到線索 0／${need}</div><div id="lqRate"></div>`;
      el.querySelectorAll('.lq-ln').forEach(b => b.addEventListener('click', () => {
        const l = p.L[+b.dataset.k]; b.disabled = true;
        if (!l[1]) { b.classList.add('z'); g.ctx.snd('tap'); g.say('這一行和「能不能相信」沒有關係，再找找別行。', 'warn'); return; }
        got++; on[l[1]] = 1; g.ctx.snd('hit'); g.say(''); b.classList.add(l[2] ? 'g' : 'b'); b.insertAdjacentHTML('beforeend', `<small>${l[2] ? '👍' : '⚠️'} ${D.SIX[l[1]][0]}：${l[3]}</small>`);
        el.querySelector('#lqSix').innerHTML = six(on); el.querySelector('#lqN').textContent = `找到線索 ${got}／${need}`;
        if (got === need) { el.querySelectorAll('.lq-ln').forEach(x => { x.disabled = true; }); rate(p); }
      }));
    };
    const rate = p => {
      const box = el.querySelector('#lqRate'); let clean = true;
      box.innerHTML = `<div class="lq-h" style="justify-content:center">看完線索，你覺得這個網頁可以用嗎？</div><div class="lb-row">${D.web.rate.map((r, k) => `<button class="btn btn-soft" data-r="${k}">${['👍', '🔎', '🚫'][k]} ${r}</button>`).join('')}</div>`;
      // 「還要再查」是比較小心的答案：對獸醫那一頁也算對
      const good = k => k === p.ans || (k === 1 && p.ans === 0);
      box.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => {
        const k = +b.dataset.r; if (b.disabled) return;
        if (good(k)) { R.one(clean); box.querySelectorAll('button').forEach(x => { x.disabled = true; }); g.good(p.why); btn(box, i < D.web.pages.length ? '下一個網頁 ▶' : '繼續 ▶', nx, g); }
        else { clean = false; b.disabled = true; g.miss(k === 1 ? '小心是對的！不過線索已經很清楚了，再看一次那些 ⚠️。' : p.ans === 0 ? '再看一次綠色的線索：作者是誰？有沒有參考資料？' : '再看一次那些 ⚠️ 的線索。'); }
      }));
      try { box.scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ }
    };
    nx();
  }
  function aiAsk(g, el, R, done) { const a = D.web.ai; ask(g, el, Object.assign({ pic: `<div class="lq-chat" style="width:100%;text-align:left"><div class="me">🙋 ${a.ask}</div><div class="ai">🤖 ${a.say}</div></div>` }, a), R, same, done, { head: '小安也問了聊天機器人' }); }
  function lateral(g, el, R, done) {
    const n = D.web.inst;
    ask(g, el, Object.assign({ pic: `<div style="width:100%;text-align:left">${frame(n.url, n.t, n.L.map(x => `<div style="background:none;white-space:normal;font:inherit;padding:3px 18px">${x}</div>`).join(''))}</div>` }, n), R, same, () => {
      let clean = true, over = false; const rs = shuffle(n.res);
      el.innerHTML = `<div class="lq-h">🗂️ ${n.find}</div>${frame('搜尋：世界狗狗營養中心', '搜尋結果', rs.map((r, k) => `<button class="lq-ln" data-k="${k}">🔗 ${r[0]}</button>`).join(''))}`;
      el.querySelectorAll('.lq-ln').forEach(b => b.addEventListener('click', () => { if (over || b.disabled) return; const r = rs[+b.dataset.k]; if (r[1]) { over = true; R.one(clean); b.classList.add('g'); g.good(r[2]); btn(el, '繼續 ▶', done, g); } else { clean = false; b.disabled = true; b.classList.add('b'); g.miss(r[2]); } }));
    }, { head: '小安又找到一個網頁' });
  }
  const playWeb = g => run(g, false, [
    tale(g, D.web, same, '先學會怎麼查證 ▶'),
    teach(g, D.web, same),
    (el, next, R) => pages(g, el, R, () => aiAsk(g, el, R, () => lateral(g, el, R, () => ask(g, el, D.web.cite, R, same, next)))),
    (el, next, R) => asks(g, el, D.web.more, R, same, next),
    card(g, D.web, same, '完成任務 🎉', '可以先抄下來。寫報告、查資料的時候再用。')
  ]);

  // ── 「先學會」的圖 ──
  const same = s => s;
  const fig = h => `<div style="font-size:1.1rem;width:100%;pointer-events:none">${h}</div>`;
  const still = h => h.replace(/ role="button" tabindex="0"/g, '');
  const rowPic = ids => () => fig(`<div class="lq-row" style="padding-left:10px;padding-right:10px">${ids.map(i => bk(i)).join('')}</div>`);
  const art = {
    lb: () => fig(`<div style="display:grid;grid-template-columns:max-content max-content;gap:6px 16px;justify-content:center;align-items:center;font-weight:900">${[['388.5', '分類號：哪一類'], ['2610', '作者號：誰寫的'], ['v.2', '冊次號：第幾集']].map(x => `<span class="lq-want" style="font-size:1.5rem;text-align:center">${x[0]}</span><span style="text-align:left">👈 ${x[1]}</span>`).join('')}</div>`),
    r1: rowPic(['star', 'leaf', 'cook']), r2: rowPic(['fish', 'shark', 'bird']), r3: rowPic(['s1', 's31', 's3', 's4']),
    zig: () => `<svg viewBox="0 0 420 170" style="width:420px" aria-hidden="true">${[0, 1, 2].map(r => `<rect x="20" y="${46 + r * 52}" width="380" height="8" fill="#a0683a"/>${Array.from({ length: 15 }, (_, k) => `<rect x="${28 + k * 25}" y="${10 + r * 52}" width="19" height="36" rx="2" fill="${['#ffa8a8', '#ffe066', '#8ce99a', '#a5d8ff'][(k + r) % 4]}"/>`).join('')}`).join('')}<path d="M34 28H386L34 80H386L34 132H378" fill="none" stroke="#c92a2a" stroke-width="5" stroke-linejoin="round"/><path d="M392 132l-18-10v20z" fill="#c92a2a"/></svg>`,
    six: () => fig(six({ who: 1, when: 1, where: 1, what: 1, why: 1, how: 1 }))
  };
  OUT.forEach(p => { art['bk-' + p] = () => fig(`<div class="lq-two"><div class="lq-cv">${OUT.map(q => still(bookPart(q)).replace('class="lq-pt', `style="${q === p ? '' : 'opacity:.3'}" class="lq-pt${q === p ? ' open' : ''}`)).join('')}</div></div>`); });
  INN.forEach(p => { art['bk-' + p] = () => fig(`<div class="lq-pg" style="grid-template-columns:min(300px,80vw);justify-content:center;margin:0 auto">${still(bookPart(p))}</div>`); });
  const ACT = window.PuppyLibAct({ btn, voice, V, asks, shuffle, art, U: D.ui, plain, same });
  const teach = (g, D0, t) => (el, next, R) => ACT.teach(g, el, R, t, D0.teach, next);

  // 第 2 期以後用的圖（圖裡沒有字，不用注音）
  const svg = (w, h, x, W) => `<svg viewBox="0 0 ${w} ${h}" style="width:${W || w}px" aria-hidden="true">${x}</svg>`;
  Object.assign(art, {
    marker: () => svg(360, 130, `<rect y="112" width="360" height="12" fill="#a0683a"/>${[0, 1, 2, 5, 6, 7].map((k, i) => `<rect x="${40 + k * 34}" y="${22 + i % 3 * 6}" width="30" height="${90 - i % 3 * 6}" rx="3" fill="${['#ff8787', '#ffd43b', '#69db7c', '#74c0fc', '#b197fc', '#ffa94d'][i]}"/>`).join('')}<rect x="146" y="6" width="16" height="106" rx="3" fill="#fff" stroke="#c92a2a" stroke-width="4"/><path d="M180 96c30-60 60-70 110-60" fill="none" stroke="#8a4b2a" stroke-width="4" stroke-dasharray="7 6"/><rect x="292" y="24" width="34" height="80" rx="3" fill="#20c997" transform="rotate(14 309 64)"/>`),
    knot: () => svg(360, 110, `<path d="M10 55H60M90 55H150M190 55H250M280 55H350" stroke="#a0683a" stroke-width="10" stroke-linecap="round"/>${[[75, 16], [170, 22], [265, 14]].map(k => `<circle cx="${k[0]}" cy="55" r="${k[1]}" fill="none" stroke="#a0683a" stroke-width="10"/><path d="M${k[0] - k[1]} 55l${k[1] * 2} ${k[1] - 6}" stroke="#7a4a22" stroke-width="8"/>`).join('')}`),
    bone: () => svg(300, 140, '<ellipse cx="150" cy="72" rx="112" ry="62" fill="#ead9b5" stroke="#b79b6b" stroke-width="5"/><path d="M150 12v120M80 40q70 24 140 0M62 76q88 24 176 0M88 108q62 16 124 0" fill="none" stroke="#c9b184" stroke-width="4"/><g fill="none" stroke="#5b3a1a" stroke-width="5" stroke-linecap="round"><path d="M104 54v22M94 62h20M96 80l8-8 8 8"/><path d="M186 54a11 11 0 1 0 .1 0M186 60v10"/><path d="M116 100q10-14 20 0M170 98h22M181 90v18"/></g>'),
    bamboo: () => svg(320, 140, `${Array.from({ length: 9 }, (_, k) => `<rect x="${16 + k * 32}" y="10" width="28" height="120" rx="4" fill="#e2c383" stroke="#9a7738" stroke-width="2"/><g stroke="#4a3416" stroke-width="4" stroke-linecap="round"><path d="M${24 + k * 32} 36h12M${30 + k * 32} 30v16M${24 + k * 32} 62h12M${25 + k * 32} 72h10M${30 + k * 32} 86v14M${24 + k * 32} 92h12"/></g>`).join('')}<path d="M10 24H306M10 116H306" stroke="#7a3e16" stroke-width="5"/>`),
    ten: () => fig(`<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;font-weight:900;font-size:.95rem;line-height:1.4">${['總類', '哲學', '宗教', '科學', '應用科學', '社會科學', '中國史地', '世界史地', '語言文學', '藝術'].map((x, k) => `<div style="background:#f3e6d6;border-radius:10px;padding:5px 2px"><span style="font-size:1.4rem;color:#a34700">${k}00</span><br>${x}</div>`).join('')}</div>`),
    opac: () => fig('<table class="lq-dt" style="max-width:520px;margin:0 auto"><tr><th>書名</th><td>一起打球</td></tr><tr><th>索書號</th><td>528.9 1160</td></tr><tr><th>放在哪裡</th><td>兒童書架</td></tr><tr><th>狀態</th><td style="background:#fff3bf">在架上　👈 先看這裡</td></tr></table>'),
    cc: () => fig(`<div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;font-weight:900">${[['BY', '姓名標示'], ['NC', '非商業性'], ['ND', '禁止改作'], ['SA', '相同方式分享']].map(x => `<div><span style="display:inline-block;width:56px;height:56px;line-height:48px;border:4px solid #222;border-radius:50%;font:900 1.25rem/48px Arial;background:#fff;box-sizing:border-box">${x[0]}</span><br>${x[1]}</div>`).join('')}</div>`)
  });

  // 第 3 期用的圖（只有中、高年級用，圖裡的字不用注音）
  Object.assign(art, {
    six2: () => fig(`<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:520px;margin:0 auto">${[['何人', '是誰？'], ['何時', '什麼時候？'], ['何地', '在哪裡？'], ['何事', '發生什麼事？'], ['為何', '為什麼？'], ['如何', '怎麼做到的？']].map(x => `<div style="background:#1f6f8b;color:#fff;border-radius:12px;padding:6px 4px;line-height:1.5"><b style="color:#fff">${x[0]}</b><br>${x[1]}</div>`).join('')}</div>`),
    shots: () => fig(`<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;max-width:620px;margin:0 auto;font-weight:900">${[['遠景：看環境', '<g font-size="22"><text x="10" y="80">🌲</text><text x="34" y="84">🌲</text><text x="120" y="80">🌲</text></g><text x="82" y="88" font-size="16">👧</text>'], ['中景：看動作', '<text x="40" y="92" font-size="66">👧</text><text x="104" y="92" font-size="34">🐕</text>'], ['特寫：看表情', '<text x="14" y="106" font-size="112">👧</text>']].map(x => `<div><svg viewBox="0 0 160 100" style="width:100%;border:4px solid #222;border-radius:8px;background:#bfe6f5;box-sizing:border-box" aria-hidden="true">${x[1]}</svg>${x[0]}</div>`).join('')}</div>`),
    hill: () => svg(420, 170, '<path d="M10 150H70L200 40L300 130H410" fill="none" stroke="#a0683a" stroke-width="8" stroke-linejoin="round"/><g font-size="17" font-weight="900" fill="#3b3229" text-anchor="middle"><text x="42" y="135">開始</text><text x="100" y="90">遇到問題</text><text x="205" y="26">最緊張</text><text x="305" y="90">想出辦法</text><text x="365" y="120">結果</text></g>'),
    paper: () => fig(`<div class="lq-paper" style="margin:0 auto;font-size:1rem;line-height:1.5;text-align:left"><div class="s f" style="font-size:1.5rem;font-weight:900">① 老榕樹生日 全校唱歌慶祝</div><div class="s f" style="color:#5f5348">② 記者小安／學校報導</div><div class="s f"><b>③ 星光國小昨天在操場，替一百歲的老榕樹過生日。</b></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="s f">④ 三百多位學生圍著老樹唱歌，還送上自己畫的卡片⋯⋯</div><div class="s f" style="text-align:center"><span style="font-size:2.6rem">🌳🎂</span><br>⑤ 學生替老榕樹掛上卡片</div></div></div>`),
    bar90: () => window.PuppyLibBars([['甲牌', 92], ['乙牌', 96]], 90, 98, '分'), bar0: () => window.PuppyLibBars([['甲牌', 92], ['乙牌', 96]], 0, 100, '分'),
    opac2: () => fig('<table class="lq-dt" style="max-width:560px;margin:0 auto"><tr><th>東區分館</th><td>已借出，20 天後才要還</td></tr><tr><th>總館</th><td>在架上（搭車要一小時）</td></tr><tr><th>服務</th><td>可以申請送書到分館，大約 3 天</td></tr></table>'),
    table: () => fig('<table class="lq-dt" style="max-width:560px;margin:0 auto"><tr><th></th><th>住在哪裡</th><th>吃什麼</th></tr><tr><th>海馬</th><td>海草床、珊瑚礁</td><td>很小的蝦</td></tr><tr><th>水獺</th><td>河邊、水塘</td><td>魚、蝦、蟹</td></tr></table>')
  });

  // ════════════ 用資料寫的課（zh_lib_data2.js 以後）════════════
  const seq = (g, t, list) => (el, next, R) => { let i = 0; const nx = () => { if (i >= list.length) { next(); return; } const a = list[i++]; el.innerHTML = ''; ACT[a.k](g, el, R, t, a, nx); }; nx(); };
  const playMore = l => g => { const low = l.b === 'low', t = low ? z : same; run(g, low, [tale(g, l, t, t(l.go) + ' ▶'), teach(g, l, t), seq(g, t, l.play), seq(g, t, l.tr), card(g, l, t, low ? z(D.book.done) + ' 🎉' : '完成任務 🎉', low ? z(D.book.cardTip) : '可以先抄下來。這是離開電腦以後做的，現在不用打勾。')]); };

  // ════════════ 選單 ════════════
  const BAND = { low: ['低年級', '#c2560c'], mid: ['中年級', '#2b7a3a'], high: ['高年級', '#5f3dc4'] }, UNITS = ['認識圖書館', '圖書資源', '媒體識讀', '閱讀課', '探究'];
  const ALL = [
    { b: 'low', id: 'lqBook', ico: '📖', short: '把書拼回去', unit: '圖書資源', topic: '書的結構', desc: '認識封面、書背、目次和版權頁', learn: D.book.learn, play: playBook },
    { b: 'mid', id: 'lqCall', ico: '🚚', short: '送書回家', unit: '認識圖書館', topic: '索書號', desc: '看懂書標，把書排回書架', learn: D.call.learn, play: playCall },
    { b: 'high', id: 'lqWeb', ico: '🔎', short: '小記者查證記', unit: '媒體識讀', topic: '網路資料評估', desc: '用六何找線索，看看別人怎麼說', learn: D.web.learn, play: playWeb }
  ].concat((D.more || []).map(l => Object.assign({}, l, { play: playMore(l) })));
  const BS = Object.keys(BAND);
  const OFB = BS.map(b => UNITS.reduce((a, u) => a.concat(ALL.filter(l => l.b === b && l.unit === u)), []));
  const MOD = BS.map((b, i) => K.make({ pre: '圖書館探險隊・' + BAND[b][0], voice: true, css, check: b === 'low' ? check : () => {}, intro: '', frees: b === 'mid' ? [{ id: 'shelf', name: '📚 排書練習場', desc: '每次都不一樣，可以一直練', tip: '沒有分數，老師上課示範也好用。', play: playFree }] : [], groups: [{ h: BAND[b][0], ids: OFB[i].map(l => l.id) }], tasks: OFB[i].map(l => ({ id: l.id, ico: l.ico, short: l.short, desc: `${l.topic}：${l.desc}`, goal: `${l.topic}　大約 15 分鐘`, learn: b === 'low' ? z(l.learn) : l.learn, xp: 10, play: l.play })) }));
  let band = 'low'; try { const x = localStorage.getItem('puppy_lib_band'); if (BAND[x]) band = x; } catch (e) { /* 忽略 */ }
  // 自己的小圖書館：一堂課一座書架，完成就亮燈
  function map(done) {
    const n = done.length, w = 860 / n, cs = ['#ff8787', '#ffd43b', '#69db7c', '#74c0fc', '#b197fc', '#ffa94d'], m = Math.floor((w - 22) / 15);
    return `<svg class="lq-map" viewBox="0 0 900 200" role="img" aria-label="我的小圖書館，${n} 座書架，${done.filter(Boolean).length} 座亮燈"><rect width="900" height="200" fill="#4a3528"/><rect y="176" width="900" height="24" fill="#7a5a3c"/>${done.map((on, i) => { const x = 20 + i * w; return `<g><path d="M${x + w / 2} 0v10" stroke="#ddd" stroke-width="3"/><path d="M${x + w / 2 - 15} 24q15-28 30 0z" fill="${on ? '#ffd43b' : '#8c7b6e'}"/><rect x="${x + 4}" y="30" width="${w - 8}" height="146" rx="6" fill="${on ? '#fff3bf' : '#5e4a3c'}"/>${[0, 1, 2].map(r => `${Array.from({ length: m }, (_, k) => { const h = 34 - (k * 7 + r * 5) % 11; return `<rect x="${x + 11 + k * 15}" y="${72 + r * 46 - h}" width="12" height="${h}" rx="2" fill="${on ? cs[(k + r * 2 + i) % 6] : '#7a685b'}"/>`; }).join('')}<rect x="${x + 6}" y="${72 + r * 46}" width="${w - 12}" height="6" fill="${on ? '#a0683a' : '#463427'}"/>`).join('')}</g>`; }).join('')}</svg>`;
  }
  function lowTexts() { const o = [], w = (x, k) => { if (typeof x === 'string') { if (!/^(front|spine|back|title|toc|copy)$/.test(x) && /[\u4e00-\u9fff]/.test(x)) o.push(x); } else if (x && typeof x === 'object') Object.keys(x).forEach(i => w(x[i], i)); }; w(D.book); w(D.ui); if (D.exam) w(D.exam.low); (D.more || []).filter(l => l.b === 'low').forEach(w); return o; }
  function check(e) {
    lowTexts().forEach(s => { const t = plain(s), m = ZY[t]; if (!m || m.split(' ').length !== (t.match(/[\u4e00-\u9fff]/g) || []).length) e.push('少注音：' + t.slice(0, 10)); });
    [D.book, D.call, D.web].concat(D.more || []).forEach(x => { if (!x.teach || x.teach.length < 4 || x.teach.some(p => !p.h || !p.t.length) || !x.teach.some(p => p.dm)) e.push('少了先學會的教材：' + (x.short || '')); });
    const qs = [D.book.try1, D.book.try2, D.call.last, D.web.ai, D.web.inst, D.web.cite].concat(D.call.lq, D.web.more, ...(D.more || []).map(l => [].concat(...l.play.concat(l.tr).filter(a => a.k === 'qs').map(a => a.list))));
    checkMore(e); if (EXM) EXM._t.errs(e);
    qs.forEach(q => { if (new Set(q.ch).size !== 3 || !q.why || q.bad.length !== 3 || q.bad[0] || !q.bad[1] || !q.bad[2]) e.push('題目不完整：' + q.q.slice(0, 10)); });
    if (qs.filter(q => q.ch[1].length < q.ch[0].length && q.ch[2].length < q.ch[0].length).length > qs.length / 2 + 1) e.push('正確答案太常是最長的');
    if (!['387.7', '388.5', '388.591', '388.8', '389'].every((x, i, a) => !i || parseFloat(a[i - 1]) < parseFloat(x))) e.push('分類號順序');
    D.call.rounds.forEach((r, i) => { const a = r.shelf.concat(r.cart).sort(cmp); if (!sorted(r.shelf) || new Set(a).size !== a.length || a.some((x, k) => k && cmp(a[k - 1], x) === 0)) e.push(`第 ${i + 1} 車排不出唯一的順序`); });
    if (CASE.length !== 17 || CASE.some((x, k) => k && cmp(CASE[k - 1], x) === 0) || !D.call.swap.every(s => s.every(x => CASE.includes(x)))) e.push('書架的書重複');
    D.web.pages.forEach(p => { if (p.L.filter(l => l[1]).length !== 3 || p.L.some(l => l[1] && (!D.SIX[l[1]] || !l[3]))) e.push('網頁線索：' + p.id); });
    if (D.book.guests.some(x => x[2].some(k => !D.book.parts[k]))) e.push('客人的答案');
  }
  // 用資料寫的課：玩法存在、分類的答案有籃子、查詢題查得到、釣魚題的解答剛好釣到要的
  function checkMore(e) {
    const bad = (l, m) => e.push(l.short + '：' + m);
    (D.more || []).forEach(l => {
      if (!BAND[l.b] || !UNITS.includes(l.unit) || !l.learn || !l.todo.length || !l.tale.length) bad(l, '資料不完整');
      if (!l.tr.some(a => a.k === 'qs')) bad(l, '沒有自己試的題目');
      l.play.concat(l.tr).forEach(a => {
        if (!ACT[a.k]) { bad(l, '沒有這種玩法 ' + a.k); return; }
        if (a.k === 'sort') { a.items.forEach(x => { if (!a.bins.some(b => b[0] === x[2]) || !x[3]) bad(l, '分類 ' + x[1].slice(0, 8)); }); if (a.bins.length < 6 && a.bins.some(b => !a.items.some(x => x[2] === b[0]))) bad(l, '有空的籃子'); }
        if (a.k === 'map' && !a.walk) a.qs.forEach(x => { if (!x[2].every(p => a.places[p])) bad(l, '地圖 ' + x[1]); });
        if (a.k === 'sim') a.steps.forEach(x => { if (x.b.filter(b => b[1]).length !== 1) bad(l, '畫面 ' + x.h); });
        if (a.k === 'opac') a.qs.forEach(x => { const b = a.books[x.ok]; if (!b || !x.kw.includes(x.k) || !(x.f === 0 ? b[0].includes(x.k) : x.f === 1 ? b[1] === x.k : b[3].includes(x.k))) bad(l, '查不到 ' + x.ok); });
        if (a.k === 'fish') a.rounds.forEach(x => { const h = x.docs.filter(d => x.ok.every(w => d[1].includes(w))); if (!h.length || h.some(d => !d[2]) || h.length > (x.max || 4) || !x.ok.every(w => x.words.includes(w))) bad(l, '釣魚 ' + x.ok.join()); });
        if (a.k === 'note' && (!a.rows.length || a.rows.some(r => !a.paras.some(p => p.includes(`{${r[1]}|`)) || !r[2]) || new Set(a.rows.map(r => r[1])).size !== a.rows.length)) bad(l, '筆記 ' + a.title);
        if (a.k === 'story' && a.pages.some(p => !p.t.length || (p.find && (p.s.filter(x => x[4] === p.find.id).length !== 1 || !p.find.why || !p.find.hint)))) bad(l, '故事書');
        if (a.k === 'build' && (!a.fin || a.slots.some(x => x.b.length < 3 || x.b.filter(b => b[1]).length !== 1 || x.b.some(b => !b[2])))) bad(l, '海報 ' + a.title);
        if (a.k === 'week' && (a.ok.filter(x => x === 1).length !== a.need || a.ok.some((x, k) => x && a.days[k][2]) || a.ok.indexOf(2) < a.ok.lastIndexOf(1))) bad(l, '一週計畫');
      });
    });
    if (new Set(ALL.map(l => l.id)).size !== ALL.length) e.push('關卡代號重複');
  }
  // 🏮 30 分鐘檢測（zh_lib_exam.js）
  const playId = id => { OFB.forEach((L, i) => { const k = L.findIndex(l => l.id === id); if (k < 0) return; ctx.back(); band = BS[i]; MOD[i]._t.startTask(k); }); };
  const EXM = window.PuppyLibExam ? window.PuppyLibExam({ z, zyOn, art, V, voice, plain, talk: K.talk, lessons: (b, u) => ALL.filter(l => l.b === b && l.unit === u), play: playId }) : null;
  let ctx = null;
  const allOf = k => [].concat(...MOD.map(m => m[k]));
  const api = {
    attach(c) { ctx = c; MOD.forEach(m => m.attach(c)); if (EXM) EXM.attach(c); },
    goBand(b) { if (BAND[b]) { band = b; ctx.back(); } },   // 網址 #go=liblow…
    openExam(b) { if (EXM) EXM.open(BAND[b] ? b : band); },   // 網址 #exam=lib、#exam=libmid…
    home(el) {
      if (!document.getElementById(css.id)) { const s = document.createElement('style'); s.id = css.id; s.textContent = css.text; document.head.appendChild(s); }
      MOD.forEach(m => m.leave());
      const bi = BS.indexOf(band), Ls = OFB[bi], done = Ls.map(l => ctx.wins(l.id) > 0), n = done.filter(Boolean).length, c = BAND[band][1];
      const total = ALL.filter(l => ctx.wins(l.id) > 0).length;
      el.innerHTML = `<p class="section-sub" style="margin-top:0">每一堂都先教再練：先看教材和示範，再動手玩。每完成一堂，你的小圖書館就會<b>亮起一座書架</b>。</p>
        <div class="lb-row" style="margin:0 0 10px">${BS.map(b => `<button class="btn ${b === band ? 'btn-orange' : 'btn-soft'}" data-lb="${b}"${b === band ? ' aria-pressed="true"' : ''}>${BAND[b][0]}</button>`).join('')}</div>
        ${map(done)}<p class="section-sub" style="margin:0 0 6px">💡 ${BAND[band][0]}亮燈 ${n}／${Ls.length}　全部年級 ${total}／${ALL.length}</p>
        ${UNITS.map(u => { const a = Ls.filter(l => l.unit === u); if (!a.length) return ''; return `<h3 class="lq-u" style="color:${c}">${u}${a.every(l => ctx.wins(l.id) > 0) ? ' 🏅' : ''}</h3><div class="lq-hall">${a.map(l => { const k = Ls.indexOf(l); return `<button class="lq-go" data-lq="${k}" style="--c:${c}"><em>${l.topic}</em><b>${l.ico} ${l.short}</b><small>${l.desc}</small><small>⏱️ 約 15 分鐘　${done[k] ? '💡 已亮燈' : '還沒亮燈'}</small></button>`; }).join('')}</div>${u === '閱讀課' ? '<div class="lb-row"><button class="btn btn-soft" data-rd="1">📖 想讀更多文章？去閱讀島練習</button></div>' : ''}`; }).join('')}
        ${band === 'mid' ? '<div class="lb-row"><button class="btn btn-soft" data-fr="1">📚 排書練習場（每次都不一樣）</button></div>' : ''}
        <div id="lqExam"></div>
        <p class="lk-note">🏫 給老師：想分享給別的學校用，看<a href="./share.html" target="_blank" rel="noopener">分享說明</a>。學習目標參考<a href="https://cirn.k12ea.gov.tw/web1186/List.aspx?fid=12453" target="_blank" rel="noopener">《國小圖書資訊利用教育教學綱要》</a>，教材、故事、圖和題目都是另外編寫的；故事裡的書、網站和小鎮都是想像的；名人傳記那一堂的人物是真的。</p>`;
      el.querySelectorAll('[data-lb]').forEach(b => b.addEventListener('click', () => { band = b.dataset.lb; try { localStorage.setItem('puppy_lib_band', band); } catch (e) { /* 忽略 */ } ctx.snd('tap'); api.home(el); }));
      el.querySelectorAll('[data-lq]').forEach(b => b.addEventListener('click', () => { ctx.snd('tap'); MOD[bi]._t.startTask(+b.dataset.lq); }));
      if (EXM) EXM.tile(el.querySelector('#lqExam'), band);
      const rd = el.querySelector('[data-rd]'); if (rd) rd.addEventListener('click', () => { ctx.snd('tap'); window.PuppyMandarin.open('read'); });
      const fr = el.querySelector('[data-fr]'); if (fr) fr.addEventListener('click', () => { ctx.snd('tap'); MOD[1]._t.startFree('shelf'); });
    },
    render() { if (EXM && EXM.isPlaying()) { EXM.render(); return; } const m = MOD.find(x => x._t.state()); if (m) m.render(); else ctx.back(); },
    isPlaying: () => MOD.some(m => m.isPlaying()) || !!(EXM && EXM.isPlaying()),
    hide() { MOD.forEach(m => m.hide()); if (EXM) EXM.hide(); }, leave() { MOD.forEach(m => m.leave()); if (EXM) EXM.leave(); },
    LEVELS: allOf('LEVELS'), TASKS: allOf('TASKS'), FREES: allOf('FREES'),
    EXM,
    _t: { errs: [], MOD, ALL, OFB, cmp, because, sorted, lowTexts, CASE, checkAll() { const e = []; MOD.forEach(m => { m._t.checkAll(); e.push(...m._t.errs); }); api._t.errs = e; return !e.length; } }
  };
  window.PuppyZhLib = api;
})();
