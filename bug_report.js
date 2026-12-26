// 《汪汪小精靈 學習小伙伴》🐞 回報問題（v3.101.0，在「🌟 今天」分頁，今天的學習和玩耍紀錄上面）
// 老師 2026-12-25：學生用文字寫清楚哪個功能、哪一關、出現什麼 bug；測試後真的有問題，就送 30 顆星星＋夾娃娃機夾到一次＋扭蛋一次。
//   ・要先登入（同步碼、信箱、帳號）才能送，獎勵才知道要給誰。
//   ・送到雲端（Code.gs 第 13 版 bugSend）→ 管理者收到信、後台看到紅字 → 按「確認有問題」→ 學生打開網頁自動領（bugMine）。
//   ・夾娃娃（夾到為止）和扭蛋的次數用「領過幾件」算：claw.js 的 bugOn、gacha.js 的 left 都看 state.bug.got。
// 紀錄 state.bug = { got: { 回報編號: 1 }, sent: { 回報編號: 1 等老師看｜2 有結果了 } }，雲端合併取大的，不會重複領。
(function () {
  'use strict';
  const url = () => (window.PUPPY_CLOUD || {}).scriptUrl;      // cloud_config.js 比這個檔晚載入，要用的時候才讀
  const STARS = 30, MIN = 10;
  const WHERE = ['🌟 今天', '🦉 英語闖關', '✅ 自我打卡', '🧮 數學教室', '📚 國語教室', '🧩 益智挑戰', '🔬 實驗室', '🎨 電腦教室：小畫家', '⌨️ 電腦教室：打字練習', '📖 寵物圖鑑', '🐶 狗狗、裝飾、道具', '🕹️ 夾娃娃機', '🎰 國語扭蛋機', '📦 搬家碼、登入', '❓ 其他'];
  const ST = { new: ['⏳', '老師還沒看'], ok: ['✅', '真的有問題，謝謝你！'], no: ['🔎', '測試後沒有發現問題'] };
  const ERR = {
    short: `請寫清楚一點：要選功能、寫哪一關，內容至少 ${MIN} 個字。`,
    open: '你有 3 件還在等老師看，等老師看完再回報新的喔！',
    day: '今天回報 5 件了，謝謝你！明天再來。',
    auth: '登入過期了，請到「搬家碼」重新登入再送。',
    bad_action: '老師的雲端還沒更新，現在收不到。你寫的內容先幫你留著，過幾天再送一次。'
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  let H = null, open = false, busy = false, claiming = false, msg = '', cls = '', list = null, last = 0, repaint = () => { }, ack = [], win = null;
  let F = { where: '', level: '', text: '', id: '' };      // 寫到一半的內容（換分頁、重新整理也還在）
  const DKEY = 'puppy_bug_draft';
  try { const d = JSON.parse(localStorage.getItem(DKEY) || 'null'); if (isObj(d)) Object.keys(F).forEach(k => { if (typeof d[k] === 'string') F[k] = d[k]; }); } catch (e) { /* 忽略 */ }
  const keep = () => { try { localStorage.setItem(DKEY, JSON.stringify(F)); } catch (e) { /* 忽略 */ } };
  let post = async body => {
    const c = typeof AbortController === 'function' ? new AbortController() : null, t = c && setTimeout(() => c.abort(), 30000);
    try { const r = await fetch(url(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: c ? c.signal : undefined }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); }
  };
  function data() { const st = H.getState(); if (!isObj(st.bug)) st.bug = {}; ['got', 'sent'].forEach(k => { if (!isObj(st.bug[k])) st.bug[k] = {}; }); return st.bug; }
  const newId = () => 'b' + Array.from(crypto.getRandomValues(new Uint8Array(12)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
  const waiting = () => Object.values(data().sent).some(v => +v === 1);

  // ── 畫面 ──
  function cardHtml() {
    if (!H) return '';
    css();
    const btn = `<button class="btn bg-btn${open ? ' open' : ''}" id="bgBtn" type="button" aria-expanded="${open}"><span class="bg-main">🐞 發現問題？告訴老師，拿大獎！</span><span class="bg-sub">真的有問題就送 ⭐${STARS}＋🕹️ 夾娃娃機夾到一次＋🎰 扭蛋一次　${open ? '收起 ▲' : '打開寫 ▼'}</span></button>`;
    if (!open) return btn;
    const m = H.login();
    const box = !m ? `<div class="bg-need"><b>🔑 要先登入才能回報</b><br>這樣老師才知道獎勵要送給誰。用<b>同步碼</b>或<b>信箱</b>登入都可以。<br><button class="btn btn-orange" id="bgLogin">去登入</button></div>`
      : `<p class="bg-tip">寫得越清楚，老師越容易找到問題！老師測試後<b>真的有這個問題</b>，就會送你獎勵。</p>
        <label>① 哪個功能？<select id="bgWhere"><option value="">請選一個</option>${WHERE.map(w => `<option${F.where === w ? ' selected' : ''}>${w}</option>`).join('')}</select></label>
        <label>② 哪一關？或哪個地方？<input id="bgLevel" maxlength="60" autocomplete="off" placeholder="例如：西洋棋規則教室第 3 關" value="${esc(F.level)}"></label>
        <label>③ 發生什麼事？<textarea id="bgText" maxlength="1000" rows="5" placeholder="我做了什麼：我按了「提示」&#10;結果怎麼樣：棋子不見了，按什麼都沒反應&#10;本來應該：出現圈圈告訴我走哪裡">${esc(F.text)}</textarea></label>
        <p class="bg-tip small">不要寫名字、電話、密碼。老師會看到你登入用的信箱。</p>
        <button class="btn btn-green bg-send" id="bgSend"${busy ? ' disabled' : ''}>${busy ? '⏳ 送出中…' : '📨 送給老師'}</button>`;
    const mine = m && list && list.length ? `<h4>我回報過的</h4><ul class="bg-list">${list.map(x => { const s = ST[x.st] || ST.new; return `<li class="${esc(x.st)}"><b>${s[0]} ${s[1]}</b>${x.st === 'ok' ? `<span class="bg-got">${data().got[x.id] ? '🎁 獎勵領到了' : '🎁 獎勵準備中，等一下會自動送來'}</span>` : ''}<br>${esc(x.where)}／${esc(x.level)}<small>${esc(x.at)}</small>${x.reply ? `<div class="bg-reply">👩‍🏫 老師說：${esc(x.reply)}</div>` : ''}</li>`; }).join('')}</ul>` : '';
    return `${btn}<div class="bg-box">${box}<div class="bg-msg ${cls}" id="bgMsg" role="status">${msg}</div>${mine}</div>`;
  }
  function bind(pane, again) {
    repaint = again;
    const on = (id, ev, fn) => { const e = pane.querySelector('#' + id); if (e) e.addEventListener(ev, fn); };
    on('bgBtn', 'click', () => { open = !open; msg = ''; again(); if (open && H.login()) refresh(true); });
    on('bgLogin', 'click', () => H.goLogin());
    [['bgWhere', 'where', 'change'], ['bgLevel', 'level', 'input'], ['bgText', 'text', 'input']].forEach(([id, k, ev]) => on(id, ev, e => { F[k] = e.target.value; keep(); }));
    on('bgSend', 'click', send);
  }
  function tell(t, c) { msg = t; cls = c || ''; repaint(); }
  async function send() {
    const m = H.login();
    if (busy || !m) return;
    if (!F.where) { tell('請先選「哪個功能」。', 'bad'); return; }
    if (!F.level.trim()) { tell('請寫「哪一關」或「哪個地方」。', 'bad'); return; }
    if (F.text.trim().length < MIN) { tell(`「發生什麼事」請寫清楚一點，至少 ${MIN} 個字。`, 'bad'); return; }
    if (!F.id) { F.id = newId(); keep(); }                    // 網路斷掉再送一次，用同一個編號就不會重複
    busy = true; tell('');
    let r = null;
    try { r = await post({ a: 'bugSend', sub: m.sub, key: m.key, id: F.id, where: F.where, level: F.level, text: F.text, dev: `${H.ver()}｜${window.innerWidth}×${window.innerHeight}｜${navigator.userAgent}` }); } catch (e) { /* 沒網路 */ }
    busy = false;
    const now = H.login();
    if (!now || now.sub !== m.sub) { repaint(); return; }     // 送出的時候換人登入了
    if (r && r.ok) {
      data().sent[F.id] = Math.max(1, +data().sent[F.id] || 0); H.save();
      F = { where: '', level: '', text: '', id: '' }; keep();
      tell('✅ 送出去了，謝謝你！老師測試後會告訴你結果，獎勵也會自動送來。', 'good');
      H.say('🐞 收到你的回報了！老師會去測試看看，汪！');
      refresh(true);
    } else tell(r ? ERR[r.err] || '⚠️ 雲端暫時不能用，內容幫你留著，請等一下再送。' : '📶 連不上網路，內容幫你留著，請等一下再送。', 'bad');
  }

  // ── 看結果、領獎（只有「有回報過、還沒結果」或打開這張卡片時才連雲端）──
  async function refresh(force) {
    const m = H && H.login();
    if (!m || claiming || !url() || (!force && (!waiting() || Date.now() - last < 120000))) return 0;
    claiming = true; last = Date.now();
    let n = 0;
    try {
      const same = () => { const x = H.login(); return !!x && x.sub === m.sub; };
      const r = await post({ a: 'bugMine', sub: m.sub, key: m.key, ack });
      if (r.ok && same()) {
        const D = data(); list = r.list; ack = [];
        r.list.forEach(x => { D.sent[x.id] = x.st === 'new' || x.rw === 'sent' ? Math.max(1, +D.sent[x.id] || 0) : 2; });
        const got = r.give.filter(id => !D.got[id]);
        r.give.forEach(id => { D.got[id] = 1; D.sent[id] = 2; });
        n = got.length;
        if (n) H.addStars(STARS * n, `🐞 回報的問題是真的，謝謝你！+${STARS * n}⭐`);
        if (r.list.length) H.save();
        if (r.give.length) {
          ack = r.give.slice();
          try { const b = await post({ a: 'bugMine', sub: m.sub, key: m.key, ack }); if (b.ok) ack = []; } catch (e) { /* 下次再回報 */ }
        }
        if (n) celebrate(n, r.list.filter(x => got.indexOf(x.id) >= 0));
      }
    } catch (e) { /* 沒網路：下次再看 */ }
    claiming = false;
    if (open && !(document.activeElement && /^bg(Where|Level|Text)$/.test(document.activeElement.id))) repaint();   // 正在打字就不要重畫
    return n;
  }
  function celebrate(n, xs) {
    css();
    if (win) win.remove();
    win = document.createElement('div'); win.className = 'bg-ov'; win.setAttribute('role', 'dialog'); win.setAttribute('aria-modal', 'true'); win.setAttribute('aria-label', '回報問題的獎勵');
    win.innerHTML = `<div class="bg-win"><div class="bg-big">🏅</div><h2>你發現的問題是真的！</h2><p>謝謝你幫忙，學習小伙伴變得更好了！</p>${xs.map(x => `<p class="bg-what">${esc(x.where)}／${esc(x.level)}${x.reply ? `<br>👩‍🏫 老師說：${esc(x.reply)}` : ''}</p>`).join('')}
      <ul><li>⭐ 星星 ＋${STARS * n}</li><li>🕹️ 夾娃娃機：夾到為止 ×${n}</li><li>🎰 國語扭蛋 ×${n}</li></ul>
      <div class="bg-row"><button class="btn btn-orange" data-w="claw">🕹️ 去夾娃娃</button><button class="btn btn-orange" data-w="gacha">🎰 去轉扭蛋</button><button class="btn btn-soft" data-w="">等一下再玩</button></div><small>沒玩的會幫你留著：夾娃娃機在「🌟 今天」，扭蛋機在「📚 國語教室」。</small></div>`;
    document.body.appendChild(win);
    win.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', () => { const w = b.dataset.w; win.remove(); win = null; H.refresh(); if (w === 'claw') window.PuppyClaw.open(); if (w === 'gacha') window.PuppyGacha.open('spin'); }));
    if (window.PuppyFx) { window.PuppyFx.tone('win'); try { window.PuppyFx.confetti(win.querySelector('.bg-win')); } catch (e) { /* 忽略 */ } }
  }
  function css() {
    if (document.getElementById('bgCss')) return;
    const s = document.createElement('style'); s.id = 'bgCss';
    s.textContent = `.bg-btn{display:flex;width:100%;flex-direction:column;align-items:center;gap:2px;margin-top:10px;padding:12px 16px;min-height:64px;background:linear-gradient(135deg,#7048e8,#9c6bff);color:#fff;border-radius:18px}
.bg-main{font-size:1.2rem;font-weight:900}.bg-sub{font-size:.92rem;font-weight:700}
.bg-box{border:3px solid #9c6bff;border-radius:18px;background:#fbf9ff;padding:12px 14px;margin-top:8px;color:#3b3229}
.bg-box label{display:block;font-weight:800;margin:10px 0}.bg-box select,.bg-box input,.bg-box textarea{display:block;width:100%;box-sizing:border-box;margin-top:4px;font:inherit;font-size:1.05rem;font-weight:600;padding:10px 12px;border:2px solid #cbb9f5;border-radius:12px;background:#fff;color:#3b3229}
.bg-box textarea{resize:vertical;line-height:1.6}.bg-tip{margin:4px 0;line-height:1.6}.bg-tip.small{font-size:.9rem;color:#6d5f7d}.bg-send{font-size:1.1rem;min-height:50px;width:100%}
.bg-msg{font-weight:800;line-height:1.6;margin:8px 0 0}.bg-msg.bad{color:#c0392b}.bg-msg.good{color:#1f7a4c}
.bg-need{text-align:center;line-height:1.8}.bg-need .btn{margin-top:6px}
.bg-list{list-style:none;margin:0;padding:0}.bg-list li{border-radius:12px;background:#fff;border:2px solid #e3dbf5;padding:8px 12px;margin:6px 0;line-height:1.6;overflow-wrap:anywhere}.bg-list li.ok{border-color:#69c08a;background:#effaf2}.bg-list small{color:#7d6e8a;margin-left:8px}.bg-got{margin-left:8px;color:#b35900;font-weight:800}.bg-reply{font-weight:700;color:#5b3fb8}
.bg-ov{position:fixed;inset:0;z-index:9100;background:rgba(40,30,24,.55);display:flex;align-items:center;justify-content:center;padding:12px}.bg-win{background:#fffdf6;border:4px solid #ffc83d;border-radius:24px;max-width:480px;width:100%;max-height:94vh;overflow:auto;padding:16px;text-align:center;color:#3b3229;box-sizing:border-box}
.bg-big{font-size:4.5rem;line-height:1.2}.bg-win h2{margin:4px 0;color:#d84315}.bg-win ul{list-style:none;margin:10px auto;padding:10px;background:#fff3cd;border-radius:16px;font-size:1.2rem;font-weight:900;line-height:1.9}.bg-what{background:#f1ecff;border-radius:12px;padding:6px 10px;overflow-wrap:anywhere}.bg-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0}`;
    document.head.appendChild(s);
  }

  window.PuppyBug = {
    mount(h) {
      H = h;
      if (H.test) return;
      const go = () => { if (document.hidden) return; if (H.busy()) { setTimeout(go, 15000); return; } refresh(false); };
      setTimeout(go, 9000 + Math.random() * 9000);
      setInterval(go, 600000 + Math.random() * 120000);
    },
    cardHtml, bind, isOpen: () => !!win, STARS,
    _t: { refresh, send, data, set post(f) { post = f; }, form: o => { F = Object.assign({ where: '', level: '', text: '', id: '' }, o); }, state: () => ({ F, msg, list, ack, open }), setOpen: v => { open = v; }, close: () => { if (win) win.remove(); win = null; }, reset: () => { list = null; ack = []; msg = ''; open = false; last = 0; } }
  };
})();
