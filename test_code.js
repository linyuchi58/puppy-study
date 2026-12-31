// 《汪汪小精靈 學習小伙伴》🔢 測驗碼和短網址（v3.153.0）
// 老師 2026-12-31 08:53：「隨堂測驗（老師用）除了 QR Code，有可能產生沒有廣告且方便使用的短網址嗎？…主要是要讓使用電腦或是 chromebook 的學生也方便連線（未來所有類似的隨堂測驗功能也比照辦理）」
// 查過的結果：da.gd 對新網址會先跳英文警告頁，is.gd、TinyURL 不讓網頁直接產生，所以不用別人的短網址。
// 做法：把「考什麼」換算成 7～9 位數字，最後一位是檢查碼。數字裡就有全部的內容，不用雲端、不會過期。
//   短網址：網站#數字；也可以在「今天 → 線上測驗」或登入畫面輸入數字。
// 用法：PuppyTestCode.box(設定的 hash) → 一整塊 HTML（QR、短網址、測驗碼、複製、放大）；放進畫面後呼叫 PuppyTestCode.bind(容器)。
// 以後新增隨堂測驗：在 KINDS 最後面加一種（不要插在中間，不然舊的數字會變成別的考試），畫面一律用 box()。
(function () {
  'use strict';
  const PUB = 'hnk', LN = 13, TYS = ['0', '1', '2', '01', '02', '12', '012'];   // 書＝出版社×年級×上下學期，共 36 冊；課＝第 0～12 課
  const book = id => { const m = /^([hnk])([1-6])([ab])$/.exec(id); return m ? PUB.indexOf(m[1]) * 12 + (m[2] - 1) * 2 + (m[3] === 'b' ? 1 : 0) : -1; };
  const bookId = i => PUB[Math.floor(i / 12)] + (Math.floor(i % 12 / 2) + 1) + 'ab'[i % 2];
  // 每一種：size＝每個範圍有幾種設定；enc 把設定變成 0～size-1；dec 變回網址後半段
  const KINDS = [
    { k: 'bi', size: 4, enc: r => [5, 10, 15, 20].indexOf(+r), dec: x => String([5, 10, 15, 20][x]) },
    { k: 'zi', size: 42, enc: r => { const m = /^(10|20|30)-([23])-([012]+)$/.exec(r), t = m ? TYS.indexOf([...m[3]].sort().join('')) : -1; return t < 0 ? -1 : ([10, 20, 30].indexOf(+m[1]) * 2 + (m[2] - 2)) * 7 + t; }, dec: x => `${[10, 20, 30][Math.floor(x / 14)]}-${Math.floor(x / 7) % 2 + 2}-${TYS[x % 7]}` }
  ], SPAN = 36 * (1 << LN);
  function luhn(s) { let t = 0; [...s].reverse().forEach((c, i) => { let d = +c; if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; } t += d; }); return String((10 - t % 10) % 10); }
  // '#bi=h4a.7.8-10' → '1234567'；一次選兩本以上的課本時沒有數字，用原本的網址
  function encode(hash) {
    const m = /^#(\w+)=([hnk][1-6][ab])((?:\.\d+)+)-(.+)$/.exec(hash || ''); if (!m) return ''; let base = 0, K = null;
    for (const x of KINDS) { if (x.k === m[1]) { K = x; break; } base += SPAN * x.size; } if (!K) return '';
    const ls = m[3].slice(1).split('.').map(Number), o = K.enc(m[4]); if (o < 0 || ls.some(n => n >= LN)) return '';
    const s = String(base + ((book(m[2]) << LN) + ls.reduce((a, n) => a | 1 << n, 0)) * K.size + o).padStart(6, '0'); return s + luhn(s);
  }
  function decode(code) {
    const s = String(code || '').replace(/[\s-]/g, ''); if (!/^\d{7,9}$/.test(s) || luhn(s.slice(0, -1)) !== s.slice(-1)) return ''; let v = +s.slice(0, -1);
    for (const K of KINDS) { const all = SPAN * K.size; if (v < all) { const o = v % K.size, r = Math.floor(v / K.size), mask = r & (1 << LN) - 1, b = r >> LN; if (!mask) return ''; return `#${K.k}=${bookId(b)}.${Array.from({ length: LN }, (_, i) => i).filter(i => mask >> i & 1).join('.')}-${K.dec(o)}`; } v -= all; }
    return '';
  }
  // 網址後面只有數字：4 位＝線上測驗（老師頁出的題目），7～9 位＝測驗碼
  const route = h => { const m = /^#(\d+)$/.exec(h || ''); return m ? (m[1].length === 4 ? '#quiz=' + m[1] : decode(m[1])) : ''; };
  function fix() { const to = route(location.hash); if (to) try { history.replaceState(null, '', location.pathname + location.search + to); } catch (e) { /* 忽略 */ } }
  function go(code) { const to = decode(code); if (!to) return false; if (location.hash === to) history.replaceState(null, '', location.pathname + location.search); location.hash = to; return true; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), show = c => (c.length > 7 ? c.replace(/(\d+)(\d{4})$/, '$1 $2') : c.replace(/^(\d{3})(\d{4})$/, '$1 $2'));
  const base = () => location.origin + location.pathname.replace(/index\.html$/, '');
  function qr(t) { try { const q = window.qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 5, margin: 10, scalable: true }); } catch (e) { return ''; } }
  function css() {
    if (document.getElementById('tcCss')) return; const s = document.createElement('style'); s.id = 'tcCss';
    s.textContent = `.tc-box{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center;background:#fff;border:3px solid #74c0fc;border-radius:20px;padding:12px 18px;margin:10px 0;color:#24304f;font-weight:700;line-height:1.6;text-align:left}.tc-box *{box-sizing:border-box}.tc-qr{flex:0 0 auto;width:min(240px,70vw)}.tc-qr svg{width:100%;height:auto;display:block}.tc-r{flex:1 1 300px;min-width:0}.tc-r h4{margin:6px 0 2px;font-size:1.05rem}
.tc-u{display:block;font-size:1.25rem;font-weight:900;color:#0b5394;background:#e7f5ff;border-radius:12px;padding:6px 12px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}.tc-c{font-size:2.3rem;font-weight:900;letter-spacing:.06em;color:#c2255c;line-height:1.3;user-select:all;-webkit-user-select:all}.tc-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.tc-row button{font:inherit;font-weight:800;min-height:46px;padding:6px 16px;border-radius:14px;border:3px solid #74c0fc;background:#fff;color:#24304f;cursor:pointer}.tc-m{min-height:1.5em;color:#2b8a3e}
.tc-big{position:fixed;inset:0;z-index:9500;background:#fff;overflow:auto;padding:2vmin 4vmin}.tc-big .tc-box{border:0;min-height:88vh;justify-content:center;margin:0}.tc-big .tc-qr{width:min(70vh,46vw)}.tc-big .tc-r{flex:1 1 40vw}.tc-big h4{font-size:clamp(1.1rem,2.6vw,2.2rem)}.tc-big .tc-u{font-size:clamp(1.2rem,2.7vw,2.6rem)}.tc-big .tc-c{font-size:clamp(2.6rem,8vw,7rem)}.tc-big .tc-p{font-size:clamp(1rem,2vw,1.6rem)}
@media (max-width:700px){.tc-big .tc-qr{width:80vw}}`; document.head.appendChild(s);
  }
  const inner = (hash, big) => { const c = encode(hash), u = base() + '#' + (c || hash.slice(1)); return `<div class="tc-qr">${qr(u)}</div><div class="tc-r"><h4>📱 平板、手機：掃 QR Code</h4><h4>💻 電腦、Chromebook：在網址列打</h4><span class="tc-u">${esc(u.replace(/^https?:\/\//, ''))}</span>${c ? `<h4>已經打開學習小伙伴：輸入測驗碼</h4><div class="tc-c">${show(c)}</div><div class="tc-p">「🌟 今天」→「📝 線上測驗」→ 輸入數字；登入畫面也可以輸入。</div>` : '<div class="tc-p">一次選兩本以上的課本時沒有測驗碼。只選同一本，就會有短網址和測驗碼。</div>'}<div class="tc-row">${big ? '<button type="button" data-tc="x">✕ 關閉</button>' : `<button type="button" data-tc="u" data-u="${esc(u)}">📋 複製網址</button><button type="button" data-tc="b" data-h="${esc(hash)}">🔍 放大給全班看</button>`}</div><div class="tc-m" role="status"></div></div>`; };
  const box = hash => { css(); return `<div class="tc-box">${inner(hash)}</div>`; };
  function copy(t, done) { const old = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* 忽略 */ } a.remove(); done(ok); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => done(true), old); else old(); }
  function bind(root) {
    root.querySelectorAll('[data-tc]').forEach(b => { b.onclick = () => {
      if (b.dataset.tc === 'u') copy(b.dataset.u, ok => { const m = b.closest('.tc-box').querySelector('.tc-m'); m.textContent = ok ? '✅ 複製好了，可以貼到 Google Classroom 或 LINE。' : '沒有複製成功，請用滑鼠選網址再複製。'; });
      else if (b.dataset.tc === 'b') { const o = document.createElement('div'); o.className = 'tc-big'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', '測驗網址和測驗碼'); o.innerHTML = `<div class="tc-box">${inner(b.dataset.h, true)}</div>`; document.body.appendChild(o); const off = () => { o.remove(); document.removeEventListener('keydown', k); }, k = e => { if (e.key === 'Escape') off(); }; document.addEventListener('keydown', k); const x = o.querySelector('[data-tc="x"]'); x.onclick = off; x.focus(); }
    }; });
  }
  window.PuppyTestCode = { encode, decode, route, go, box, bind, copy, base };
  fix(); window.addEventListener('hashchange', fix);   // 要比 app.js 早執行，才會在換成測驗網址以後才打開
})();
