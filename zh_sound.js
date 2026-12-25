// 《汪汪小精靈 學習小伙伴》🔊 注音發音（v3.97.0）
// 電腦語音唸不出單獨的注音（ㄅ 會變成「撥」），所以單獨的符號直接播教育部《國字標準字體筆順學習網》的真人女聲
// （只連過去播，不下載存進本網站），前後的字、詞、句子才用電腦語音。教育部連不上時，改唸「爸爸的爸」這種例子，不唸怪音。
// 用法：文字裡寫「#ㄅ」就是要播 ㄅ 的真人發音，例如 PuppyZySound.speak('#ㄅ，在哪裡？')
(function () {
  'use strict';
  const ORDER = 'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦㄧㄨㄩ';   // 和教育部檔案 F1～F37 同順序
  const url = s => 'https://stroke-order.learningweb.moe.edu.tw/sound/F/F' + (ORDER.indexOf(s) + 1) + '.WAV';
  const FB = { ㄅ: '爸爸的爸', ㄆ: '蘋果的蘋', ㄇ: '媽媽的媽', ㄈ: '飛機的飛', ㄉ: '弟弟的弟', ㄊ: '兔子的兔', ㄋ: '牛奶的牛', ㄌ: '老虎的老', ㄍ: '哥哥的哥', ㄎ: '可樂的可', ㄏ: '猴子的猴', ㄐ: '公雞的雞', ㄑ: '氣球的氣', ㄒ: '西瓜的西', ㄓ: '蜘蛛的蜘', ㄔ: '車子的車', ㄕ: '獅子的獅', ㄖ: '日出的日', ㄗ: '足球的足', ㄘ: '草莓的草', ㄙ: '三個的三', ㄧ: '衣服的衣', ㄨ: '烏龜的烏', ㄩ: '小魚的魚', ㄚ: '喝茶的茶', ㄛ: '外婆的婆', ㄜ: '天鵝的鵝', ㄝ: '葉子的葉', ㄞ: '愛心的愛', ㄟ: '杯子的杯', ㄠ: '帽子的帽', ㄡ: '小狗的狗', ㄢ: '大山的山', ㄣ: '大門的門', ㄤ: '山羊的羊', ㄥ: '電燈的燈', ㄦ: '耳朵的耳' };
  const SILENT = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
  let el = null, tok = 0, downTill = 0, told = false, timer = 0, keep = null;

  // 拆成一段一段：[{ s: 'ㄅ' }, { t: '在哪裡？' }]；只有標點的不唸
  function plan(list) {
    const o = [];
    [].concat(list).forEach(x => String(x).split('|').forEach(p => p.split(/(#[ㄅ-ㄩ])/).forEach(q => {
      if (/^#[ㄅ-ㄩ]$/.test(q)) o.push({ s: q[1] });
      else if (/[^\s，。、？！…：；,.?!]/.test(q)) o.push({ t: q.replace(/^[，。、？！\s]+/, '') });
    })));
    return o;
  }
  const plain = list => plan(list).map(x => x.s ? FB[x.s] : x.t);
  function audio() { if (!el) { el = new Audio(); el.preload = 'auto'; } return el; }
  function stop() { tok++; clearTimeout(timer); try { if (el) { el.onended = el.onerror = el.onplaying = null; el.pause(); } } catch (e) { /* 忽略 */ } try { window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ } }
  function voice() { try { const v = window.speechSynthesis.getVoices().filter(x => /^zh[-_](TW|Hant)/i.test(x.lang)); return v.find(x => /Google|Microsoft|Natural/.test(x.name)) || v[0] || null; } catch (e) { return null; } }
  function tts(t, o, done) {
    if (!('speechSynthesis' in window)) { done(); return; }
    try {
      const u = keep = new SpeechSynthesisUtterance(t), v = voice(); let once = false; const end = () => { if (!once) { once = true; clearTimeout(timer); done(); } };
      u.lang = 'zh-TW'; u.rate = o.rate || .8; u.pitch = o.pitch || 1.08; if (v) u.voice = v;
      u.onend = u.onerror = end; timer = setTimeout(end, 2500 + t.length * 600); window.speechSynthesis.speak(u);   // 有些瀏覽器不會通知唸完，時間到就往下
    } catch (e) { done(); }
  }
  function notice() {
    if (told) return; told = true;
    const d = document.createElement('div'); d.textContent = '🔇 教育部的真人發音現在連不上，先改唸例子（例如「爸爸的爸」）。請檢查網路，等一下會自動再試。'; d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);max-width:92vw;background:#fff3bf;color:#5f4300;border:3px solid #fcc419;border-radius:14px;padding:10px 16px;font-weight:800;z-index:99999';
    document.body.appendChild(d); setTimeout(() => d.remove(), 6000);
  }
  function symbol(s, o, done) {
    const fail = () => { downTill = Date.now() + 30000; notice(); tts(FB[s], o, done); };   // 連不上：30 秒內先唸例子，之後再試
    if (Date.now() < downTill || (typeof navigator !== 'undefined' && navigator.onLine === false)) { fail(); return; }
    const a = audio(), me = tok; let fin = false;
    const end = ok => { if (fin || me !== tok) return; fin = true; clearTimeout(timer); a.onended = a.onerror = a.onplaying = null; if (ok) { told = false; done(); } else { try { a.pause(); } catch (e) { /* 忽略 */ } fail(); } };
    a.onended = () => end(true); a.onerror = () => end(false); a.onplaying = () => { clearTimeout(timer); timer = setTimeout(() => end(true), 3000); };
    timer = setTimeout(() => end(false), 5000);
    a.src = url(s); a.volume = 1;
    const p = a.play(); if (p && p.catch) p.catch(e => { if (e && e.name === 'AbortError') return; if (e && e.name === 'NotAllowedError') { if (!fin && me === tok) { fin = true; clearTimeout(timer); done(); } return; } end(false); });   // NotAllowed：還沒點過畫面，不算連不上
  }
  // 播放一串；o：{ rate, pitch }
  function speak(list, o) {
    stop(); if (window.PUPPY_SOUND_OFF) return;
    const L = plan(list), me = tok; let i = 0; o = o || {};
    const nx = () => { if (me !== tok || i >= L.length) return; const x = L[i++]; if (x.s) symbol(x.s, o, nx); else tts(x.t, o, nx); };
    nx();
  }
  // iPad 規定聲音要在手指點過之後才能播：第一次點畫面時先播一個無聲的
  if (typeof document !== 'undefined' && document.addEventListener) { const un = () => { document.removeEventListener('click', un, true); try { const a = audio(); if (!a.src) { a.src = SILENT; const p = a.play(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* 忽略 */ } }; document.addEventListener('click', un, true); }
  window.PuppyZySound = { speak, stop, plan, plain, url, ORDER, FB, get down() { return Date.now() < downTill; } };
})();
