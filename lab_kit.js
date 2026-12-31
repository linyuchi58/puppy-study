// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室共用框架（v3.92.0）
// 岩石礦物實驗室（lab_rock.js）、地震防災實驗室（lab_quake.js）用的共用零件，省得每個實驗室重寫：
//   PuppyLabKit.make(cfg) → 一個實驗室模組（attach、home、render、isPlaying、hide、leave、LEVELS…，給 lab.js 用）
//   cfg：{ pre（關卡名稱前綴）, intro, frees:[{id,name,desc,play(g)}], groups:[{h,ids}], tasks:[{id,ico,short,desc,learn,xp,play(g)}], check() }
//   play(g)：把畫面畫進 g.body；g 裡有 say、snd、ask、quiz、sorter、pairs、loop、after、miss、finish 等小工具
(function () {
  'use strict';
  const rint = (a, b, r) => a + Math.floor((r || Math.random)() * (b - a + 1));
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((r || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function bests() { try { return JSON.parse(localStorage.getItem('puppy_lab_best') || '{}') || {}; } catch (e) { return {}; } }
  function setBest(id, n) { try { const b = bests(); if (!b[id] || n > b[id]) { b[id] = n; localStorage.setItem('puppy_lab_best', JSON.stringify(b)); } } catch (e) { /* 忽略 */ } }
  const starsBy = (miss, a, b) => miss <= a ? 3 : miss <= b ? 2 : 1;

  function injectCss() {
    if (document.getElementById('lkCss')) return;
    const st = document.createElement('style'); st.id = 'lkCss';
    st.textContent = `
.lk-ask{background:#fff;border:2px solid #b2dfdb;border-radius:16px;padding:12px;margin:8px auto;max-width:860px;text-align:center;font-size:1.12rem;font-weight:800;line-height:1.6;color:#3b3229}
.lk-ask .lk-pic{margin:4px auto 8px;display:flex;justify-content:center;gap:10px;flex-wrap:wrap}
.lk-ch{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-top:10px}
.lk-ch.pic{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.lk-c{font-family:inherit;font-size:1.05rem;font-weight:800;line-height:1.45;padding:10px 12px;min-height:56px;border-radius:14px;border:3px solid #cfd8dc;background:#fafafa;color:#3b3229;cursor:pointer}
.lk-c:hover{border-color:#0f9d8a;background:#f1fbf9}
.lk-c img{display:block;margin:0 auto 4px;max-width:100%;height:auto}
.lk-c.right{border-color:#2e7d32;background:#e8f5e9}.lk-c.wrong{border-color:#c62828;background:#ffebee;opacity:.75}
.lk-c[disabled]{cursor:default}
.lk-prog{font-weight:900;color:#0b6e61;text-align:center;margin:4px 0}
.lk-items{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;min-height:70px;margin:8px 0}
.lk-it{font-family:inherit;font-weight:900;font-size:1.02rem;color:#4e342e;background:#fffde7;border:3px solid #f9a825;border-radius:14px;padding:8px 12px;min-height:52px;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;max-width:260px}
.lk-it img{display:block;margin:0 auto;pointer-events:none;-webkit-user-drag:none}
.lk-it.on{background:#ffca28;box-shadow:0 0 0 4px #fff176}
.lk-bins{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}
.lk-bin{border:3px dashed var(--bc,#90a4ae);border-radius:18px;background:var(--bb,#f5f5f5);padding:10px;min-height:150px;cursor:pointer;text-align:center;font-family:inherit}
.lk-bin b{display:block;font-size:1.2rem;color:var(--bc,#455a64)}
.lk-bin small{display:block;font-weight:700;color:#5d4037;line-height:1.45;margin-bottom:6px}
.lk-bin .lk-got{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.lk-bin .lk-got span{background:#fff;border-radius:10px;padding:3px 8px;font-weight:800;font-size:.92rem;border:2px solid var(--bc,#90a4ae)}
.lk-bin .lk-got img{width:72px;height:auto;display:block;margin:0 auto}
.lk-ghost{position:fixed;z-index:9999;pointer-events:none;transform:translate(-50%,-60%);opacity:.92;box-shadow:0 8px 20px rgba(0,0,0,.3)}
.lk-shake{animation:lkSh .4s}
@keyframes lkSh{0%,100%{transform:translateX(0)}25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
.lk-pairs{display:grid;grid-template-columns:1fr 1fr;gap:10px 26px;max-width:860px;margin:8px auto}
.lk-pairs .lk-c.on{border-color:#f9a825;background:#fff8e1;box-shadow:0 0 0 3px #fff176}
.lk-pairs .lk-c.right{opacity:.85}
.lk-btns{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}
.lk-b{font-family:inherit;font-weight:900;font-size:1rem;color:#0b6e61;background:#fff;border:2px solid #9ad3c9;border-radius:12px;padding:8px 12px;min-height:46px;cursor:pointer;flex:1 1 auto}
.lk-b.on{background:#0f9d8a;color:#fff;border-color:#0f9d8a}
.lk-b[disabled]{opacity:.45;cursor:default}
.lk-lab{font-weight:900;color:#5d4037;margin:8px 0 2px;display:flex;justify-content:space-between;gap:8px}
.lk-range{width:100%;height:36px;accent-color:#0f9d8a}
.lk-pics{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
.lk-p{font-family:inherit;font-weight:800;font-size:.92rem;color:#4e342e;background:#fff;border:3px solid #e0e0e0;border-radius:14px;padding:5px;cursor:pointer}
.lk-p img{width:100%;height:auto;display:block}
.lk-p.on{border-color:#f9a825;background:#fff8e1}
.lk-cv{display:block;margin:0 auto;width:100%;height:auto;touch-action:none;border-radius:14px}
.lk-note{font-size:.92rem;color:#6d5c50;font-weight:700;line-height:1.55}
.lb-stage [data-hit]{cursor:pointer}
@media (prefers-reduced-motion:reduce){.lk-shake{animation:none}}
`;
    document.head.appendChild(st);
  }

  // v3.95.0：電腦語音（臺灣國語）；連按會先停掉上一句
  function zhVoice() { try { const v = window.speechSynthesis.getVoices().filter(x => /^zh[-_](TW|Hant)/i.test(x.lang)); return v.find(x => /Google|Microsoft|Natural/.test(x.name)) || v[0] || null; } catch (e) { return null; } }
  function talk(t, rate) {
    try {
      if (window.PuppyZySound) { window.PuppyZySound.speak(t, { rate }); return; }   // v3.97.0：「#ㄅ」播教育部真人發音
      if (!('speechSynthesis' in window) || window.PUPPY_SOUND_OFF) return;
      const sy = window.speechSynthesis; sy.cancel();
      [].concat(t).forEach(x => { const u = new SpeechSynthesisUtterance(x); u.lang = 'zh-TW'; u.rate = rate || .8; u.pitch = 1.08; const v = zhVoice(); if (v) u.voice = v; sy.speak(u); });
    } catch (e) { /* 忽略 */ }
  }
  function make(cfg) {
    const TASKS = cfg.tasks, FREES = cfg.frees;
    const LEVELS = TASKS.map(t => ({ id: t.id, name: `${cfg.pre}・${t.short}`, short: t.short, desc: t.desc, stars: 3, xp: t.xp || 8, per: 1 }));
    let ctx = null, G = null;
    const $ = s => ctx.pane.querySelector(s);

    function stop(g) { if (!g) return; g.dead = true; if (cfg.voice) { try { if (window.PuppyZySound) window.PuppyZySound.stop(); window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ } } if (g.timer) clearInterval(g.timer); g.timer = 0; g.tos.forEach(clearTimeout); g.tos = []; g.offs.forEach(f => { try { f(); } catch (e) { /* 忽略 */ } }); g.offs = []; document.querySelectorAll('.lk-ghost').forEach(x => x.remove()); }

    function newGame(task, free) {
      const g = {
        task, free, done: false, dead: false, misses: 0, t0: Date.now(), timer: 0, tos: [], offs: [], st: {},
        get body() { return $('#lkBody'); }, get box() { return $('#lbQuiz'); },
        $, ctx, rint, shuffle,
        q: s => g.body.querySelector(s),
        qa: s => Array.from(g.body.querySelectorAll(s)),
        snd: k => ctx.snd(k),
        talk: (t, rate) => { if (!ctx.mute) talk(t, rate); },   // v3.95.0：國語教室用，唸出來（音效關掉就不唸）
        say(m, c) { const e = $('#lbMsg'); if (e && !g.dead) { e.innerHTML = m || ''; e.className = 'lb-msg ' + (c || ''); } },
        miss(m) { g.misses++; ctx.snd('bad'); if (m) g.say('❌ ' + m, 'bad'); },
        good(m) { ctx.snd('hit'); if (m) g.say('✅ ' + m, 'good'); },
        after(ms, fn) { const id = setTimeout(() => { if (!g.dead) fn(); }, ms); g.tos.push(id); return id; },
        loop(fn) { g.unloop(); let last = Date.now(); g.timer = setInterval(() => { if (!document.body.contains(ctx.pane) || !g.body) { g.unloop(); return; } const n = Date.now(), dt = Math.min(0.1, (n - last) / 1000); last = n; fn(dt); }, 33); },
        unloop() { if (g.timer) clearInterval(g.timer); g.timer = 0; },
        // 左邊舞台、右邊操作
        layout(stage, side) { g.body.innerHTML = `<div class="lb-wrap"><div class="lb-stage">${stage}</div><div class="lb-side" id="lkSide">${side || ''}</div></div>`; },
        side(h) { const e = $('#lkSide'); if (e) e.innerHTML = h; return e; },
        on(root, ev, sel, fn) { root.addEventListener(ev, e => { const t = e.target.closest(sel); if (t && root.contains(t)) fn(t, e); }); },
        next(label, fn) { g.box.innerHTML = `<div class="lb-row"><button class="btn btn-orange" id="lkNext">${label}</button></div>`; $('#lkNext').addEventListener('click', () => { ctx.snd('tap'); g.box.innerHTML = ''; g.say(''); fn(); }); try { $('#lkNext').scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ } },
        // 一題選擇題：q＝{ q, ch:[第一個是正確答案…], why, pic }；答錯可以再選（retry）或直接看答案
        ask(q, done, o) {
          o = o || {};
          const el = o.el || g.box, ord = shuffle(q.ch.map((_, i) => i));
          el.innerHTML = `<div class="lk-ask">${o.head ? `<div class="lk-prog">${o.head}</div>` : ''}${q.pic ? `<div class="lk-pic">${typeof q.pic === 'function' ? q.pic() : q.pic}</div>` : ''}<div>${q.q}</div>
            <div class="lk-ch${o.pics ? ' pic' : ''}">${ord.map(i => `<button class="lk-c" data-i="${i}">${q.ch[i]}</button>`).join('')}</div></div>`;
          let over = false, wrong = 0;
          el.querySelectorAll('.lk-c').forEach(b => b.addEventListener('click', () => {
            if (over || b.disabled) return;
            const ok = b.dataset.i === '0';
            if (ok) { over = true; b.classList.add('right'); g.good(q.why || '答對了！'); el.querySelectorAll('.lk-c').forEach(x => { x.disabled = true; }); }
            else {
              wrong++; b.classList.add('wrong'); b.disabled = true;
              g.miss((q.bad && q.bad[+b.dataset.i]) || (o.once ? '答案是「' + String(q.ch[0]).replace(/<img[^>]*>/g, '') + '」。' + (q.why || '') : '再想想看！'));
              if (o.once) { over = true; el.querySelectorAll('.lk-c').forEach(x => { x.disabled = true; if (x.dataset.i === '0') x.classList.add('right'); }); }
            }
            if (over) {
              const r = document.createElement('div'); r.className = 'lb-row'; r.innerHTML = `<button class="btn btn-orange" data-nx="1">${o.last || '繼續 ▶'}</button>`;
              el.querySelector('.lk-ask').appendChild(r);
              r.firstChild.addEventListener('click', () => { ctx.snd('tap'); el.innerHTML = ''; g.say(''); done(wrong === 0); });
              try { r.scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ }
            }
          }));
        },
        // 連續好幾題（答錯可以再選）
        asks(list, done, o) { let i = 0, right = 0; const nx = () => { if (i >= list.length) { done(right); return; } g.ask(list[i], ok => { if (ok) right++; i++; nx(); }, Object.assign({ head: `第 ${i + 1}／${list.length} 題` }, o)); }; nx(); },
        // 綜合快問快答：抽 n 題、答對 pass 題過關
        quiz(bank, n, pass) {
          const qs = pickQuiz(bank, n); g.body.innerHTML = '<div id="lkQ"></div>';
          g.asks(qs, right => {
            if (right >= pass) g.finish(right >= n ? 3 : right >= n - 1 ? 2 : 1);
            else { g.q('#lkQ').innerHTML = `<div class="lb-result"><div class="lb-big">答對 ${right}／${n} 題</div><p>差一點點！答對 ${pass} 題才過關，回選單複習一下再來挑戰吧！</p><div class="lb-row"><button class="btn btn-orange" id="lkRe">🔁 再挑戰</button></div></div>`; $('#lkRe').addEventListener('click', () => again()); }
          }, { el: g.q('#lkQ'), once: true });
        },
        // 分類：把東西點一下（或拖）到正確的籃子
        sorter(el, items, bins, done, o) {
          o = o || {};
          const left = shuffle(items), got = {}; let pick = null;
          const draw = () => {
            el.innerHTML = `<div class="lk-prog">${o.tip || '點一張卡，再點籃子（也可以直接拖過去）'}　還剩 ${left.length} 張</div><div class="lk-items">${left.map(t => `<button class="lk-it${pick === t.id ? ' on' : ''}" data-it="${t.id}">${t.img ? `<img src="${t.img}" width="96" alt="">` : ''}${t.name}</button>`).join('')}</div>
              <div class="lk-bins">${bins.map(b => `<div class="lk-bin" role="button" tabindex="0" data-bin="${b.id}" style="--bc:${b.color};--bb:${b.color}14"><b>${b.name}</b><small>${b.sub || ''}</small><div class="lk-got">${(got[b.id] || []).map(t => `<span>${t.img ? `<img src="${t.img}" alt="">` : ''}${t.name}</span>`).join('')}</div></div>`).join('')}</div>`;
            el.querySelectorAll('[data-it]').forEach(b => g.drag(b, '[data-bin]', hit => put(b.dataset.it, hit.dataset.bin), () => { pick = pick === b.dataset.it ? null : b.dataset.it; ctx.snd('tap'); draw(); }));
            el.querySelectorAll('[data-bin]').forEach(b => { const f = () => { if (!pick) { g.say('先點一張上面的卡片喔！', 'warn'); return; } put(pick, b.dataset.bin); }; b.addEventListener('click', f); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); });
          };
          const put = (id, bin) => {
            const k = left.findIndex(t => t.id === id); if (k < 0) return;
            const t = left[k];
            if (t.bin === bin) { left.splice(k, 1); (got[bin] = got[bin] || []).push(t); pick = null; g.good(t.why || `「${t.name}」放對了！`); draw(); if (!left.length) g.after(700, done); }
            else { g.miss(t.hint || `「${t.name}」不是放在這裡，再想想看！`); pick = null; draw(); const e = el.querySelector(`[data-bin="${bin}"]`); if (e) e.classList.add('lk-shake'); }
          };
          draw();
        },
        // 配對：左右各點一個
        pairs(el, list, done) {
          const L = shuffle(list), R = shuffle(list), ok = {}; let a = null;
          el.innerHTML = `<div class="lk-pairs"><div>${L.map(p => `<button class="lk-c" style="width:100%;margin:5px 0" data-l="${p.id}">${p.a}</button>`).join('')}</div><div>${R.map(p => `<button class="lk-c" style="width:100%;margin:5px 0" data-r="${p.id}">${p.b}</button>`).join('')}</div></div>`;
          el.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => { if (ok[b.dataset.l]) return; el.querySelectorAll('[data-l]').forEach(x => x.classList.remove('on')); a = b.dataset.l; b.classList.add('on'); ctx.snd('tap'); g.say('👉 再點右邊的答案'); }));
          el.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => {
            if (ok[b.dataset.r]) return;
            if (!a) { g.say('先點左邊一個喔！', 'warn'); return; }
            const p = list.find(x => x.id === a), lb = el.querySelector(`[data-l="${a}"]`);
            lb.classList.remove('on');
            if (a === b.dataset.r) { ok[a] = 1; [lb, b].forEach(x => { x.classList.add('right'); x.disabled = true; }); const n = Object.keys(ok).length; lb.insertAdjacentHTML('beforeend', ` <b>${'①②③④⑤⑥⑦⑧'[n - 1]}</b>`); b.insertAdjacentHTML('beforeend', ` <b>${'①②③④⑤⑥⑦⑧'[n - 1]}</b>`); g.good(p.why); if (n === list.length) g.after(800, done); }
            else { g.miss(p.hint || '這兩個不是一對，再看看它的特徵！'); b.classList.add('lk-shake'); setTimeout(() => b.classList.remove('lk-shake'), 420); }
            a = null;
          }));
        },
        // 拖曳：放開時底下有 sel 就呼叫 drop；沒拖動（只點一下）呼叫 tap。鍵盤也能用（click）
        drag(el, sel, drop, tap) {
          el.addEventListener('pointerdown', ev => {
            if (ev.button) return;
            const x0 = ev.clientX, y0 = ev.clientY; let gh = null;
            try { el.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
            const mv = e => {
              if (!gh && Math.hypot(e.clientX - x0, e.clientY - y0) > 9) { gh = el.cloneNode(true); gh.classList.add('lk-ghost'); gh.style.width = el.offsetWidth + 'px'; PuppyShell.layer().appendChild(gh); el.style.opacity = '.35'; }
              if (gh) { gh.style.left = e.clientX + 'px'; gh.style.top = e.clientY + 'px'; }
            };
            const up = e => {
              el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
              g.tapAt = Date.now(); el.style.opacity = '';
              if (gh) { gh.remove(); if (e.type === 'pointerup') { const h = document.elementFromPoint(e.clientX, e.clientY), p = h && h.closest(sel); if (p) drop(p); } }
              else if (e.type === 'pointerup' && tap) tap();
            };
            el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
          });
          el.addEventListener('click', () => { if (Date.now() - (g.tapAt || 0) > 500 && tap) tap();   /* 觸控點一下會再送一個 click，不要算兩次 */ });
        },
        // 在 svg／canvas 上按住拖動：fn(點, 階段)，階段＝down｜move｜up；svg 用 viewBox 座標、canvas 用像素座標
        track(el, fn) {
          const pt = e => { if (el.createSVGPoint) return ctx.svgPt(el, e); const r = el.getBoundingClientRect(); return { x: (e.clientX - r.left) * el.width / r.width, y: (e.clientY - r.top) * el.height / r.height }; };
          let on = false;
          el.addEventListener('pointerdown', e => { if (e.button) return; on = true; try { el.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } fn(pt(e), 'down', e); });
          el.addEventListener('pointermove', e => { fn(pt(e), on ? 'move' : 'hover', e); });
          const up = e => { if (on) { on = false; fn(pt(e), 'up', e); } };
          el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
        },
        finish(stars) {
          if (g.done || g.dead) return;
          if (!g.task) { g.say('🎉 完成了！（這裡沒有星星，想拿星星請到任務挑戰）', 'good'); return; }
          g.done = true; g.unloop();
          stars = Math.max(1, Math.min(3, stars || 1));
          const k = TASKS.indexOf(g.task), lv = LEVELS[k], next = TASKS[k + 1];
          setBest(g.task.id, stars);
          const r = ctx.grant(Object.assign({}, lv, { stars }), (Date.now() - g.t0) / 1000, g.misses);
          ctx.snd('win'); g.say('');
          g.box.innerHTML = ctx.resultHtml({ title: cfg.pick ? g.task.short : `任務 ${k + 1}：${g.task.short}`, stars, r, learn: g.task.learn, next: next ? next.short : '' });
          ctx.confetti($('.card-box'));
          $('#lbAgain').addEventListener('click', () => startTask(k));
          $('#lbMenu').addEventListener('click', () => { ctx.snd('tap'); ctx.back(); });
          const nb = $('#lbNext'); if (nb) nb.addEventListener('click', () => startTask(k + 1));
          try { g.box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
        }
      };
      return g;
    }
    function again() { if (!G) return; if (G.task) startTask(TASKS.indexOf(G.task)); else startFree(G.free.id); }
    function draw() {
      if (!G) return;
      injectCss(); if (cfg.css && !document.getElementById(cfg.css.id)) { const s = document.createElement('style'); s.id = cfg.css.id; s.textContent = cfg.css.text; document.head.appendChild(s); }
      const t = G.task, k = t ? TASKS.indexOf(t) : -1;
      ctx.pane.innerHTML = `<div class="card-box">${ctx.bar(t ? `${t.ico} ${t.short}` : G.free.name, { reset: true })}
        ${t ? `<div class="lb-task"><span class="lb-tno">${cfg.pick ? '任務' : `任務 ${k + 1}`}</span>${t.goal || t.desc}</div>` : (G.free.tip ? `<div class="lb-task">💡 ${G.free.tip}</div>` : '')}
        <div id="lkBody"></div><div class="lb-msg" id="lbMsg" aria-live="polite"></div><div id="lbQuiz"></div></div>`;
      ctx.bindBar({ reset: again });
      (t || G.free).play(G);
    }
    function startTask(k) { stop(G); G = newGame(TASKS[k], null); ctx.enter(api, LEVELS[k].id); draw(); }
    function startFree(id) { stop(G); G = newGame(null, FREES.find(f => f.id === id)); ctx.enter(api); draw(); }
    function homeHtml() {
      const b = bests();
      const card = t => { const k = TASKS.indexOf(t), lv = LEVELS[k], best = b[t.id] || 0; return `<button class="pz-level${best ? ' done' : ''}" data-go="task:${k}"><span class="pz-lv-name">${t.ico} ${cfg.pick ? '' : k + 1 + '. '}${t.short}</span><span class="pz-lv-sub">${t.desc}</span><span class="pz-lv-prize">${best ? '最佳 ' + '⭐'.repeat(best) : '還沒挑戰'}　✨ ${lv.xp} XP</span><span class="pz-lv-sub">${ctx.dayLeft(lv) ? '今天可以領星星（最多 3 ⭐）' : '今天的獎勵領完了'}</span></button>`; };
      return `<p class="section-sub" style="margin-top:0;">${cfg.intro}</p><h4>${cfg.freeH || '🧪 自由實驗（沒有分數，老師上課示範也好用）'}</h4>
        <div class="pz-levels">${FREES.map(f => `<button class="pz-level" data-go="free:${f.id}"><span class="pz-lv-name">${f.name}</span><span class="pz-lv-sub">${f.desc}</span></button>`).join('')}</div>
        ${cfg.pick ? cfg.pick.html() : ''}${cfg.groups.filter(gr => !cfg.pick || cfg.pick.show(gr)).map(gr => `<h4>${gr.h}</h4><div class="pz-levels">${gr.ids.map(id => card(TASKS.find(t => t.id === id))).join('')}</div>`).join('')}`;
    }
    const api = {
      attach(c) { ctx = c; },
      home(el) {
        stop(G); G = null; injectCss(); el.innerHTML = homeHtml(); if (cfg.pick) cfg.pick.bind(el, () => api.home(el));   // v3.153.0：關卡很多時（生字 201 課）先選一本再列出來
       
        el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { ctx.snd('tap'); const [a, v] = b.dataset.go.split(':'); if (a === 'free') startFree(v); else startTask(+v); }));
      },
      render() { if (G) again(); else ctx.back(); },
      isPlaying() { return !!G && !!G.task && !G.done; },
      hide() { if (G) G.unloop(); },
      leave() { stop(G); G = null; },
      LEVELS, TASKS, FREES,
      _t: {
        errs: [], state: () => G, startTask, startFree,
        checkAll() {
          const e = [];
          if (new Set(LEVELS.map(l => l.id)).size !== LEVELS.length) e.push('關卡代號重複');
          const inG = [].concat(...cfg.groups.map(x => x.ids)); if (inG.length !== TASKS.length || TASKS.some(t => inG.indexOf(t.id) < 0)) e.push('選單少列關卡');
          try { cfg.check(e); } catch (x) { e.push('檢查程式出錯：' + x.message); }
          api._t.errs = e; return !e.length;
        }
      }
    };
    return api;
  }
  function pickQuiz(bank, n, r) {   // 每一類（k）輪流抽，題目分散
    const by = {}; shuffle(bank, r).forEach(q => { (by[q.k || 0] = by[q.k || 0] || []).push(q); });
    const ks = shuffle(Object.keys(by), r), out = [];
    while (out.length < n && ks.some(k => by[k].length)) ks.forEach(k => { if (out.length < n && by[k].length) out.push(by[k].pop()); });
    return shuffle(out, r);
  }
  function checkBank(name, bank, e) {
    const seen = {};
    bank.forEach((q, i) => { if (!q.q || !q.why || q.ch.length < 3 || new Set(q.ch).size !== q.ch.length) e.push(`${name} 第 ${i + 1} 題`); if (seen[q.q]) e.push(`${name} 題目重複：${q.q}`); seen[q.q] = 1; });
  }
  window.PuppyLabKit = { make, talk, zhVoice, rint, shuffle, rng, starsBy, pickQuiz, checkBank };
})();
