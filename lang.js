// 《汪汪小精靈 學習小伙伴》🌍 外語教室（v3.171.0，老師 2027-01-01）
// 大廳：🦉 英語單字闖關（app.js 原本的）、✏️ 英語句子教室（lang_en.js）、日語、韓語、越南語、泰語教室（lang_asia.js，v3.172.0、v3.181.0）。分頁代號還是 english，舊紀錄、寵物解鎖、後台統計都不受影響。
// 這個檔是大廳＋所有語言教室共用的「學一學→闖關→複習」引擎；每間教室的課文和題目在 lang_xx.js，按了才下載（英語句子有兩個檔）。
// 教室（window.PuppyLangRooms[代號]）要有：
//   { id, ico, name, sub, lang（語音代號）, color, stages:[名稱], lessons:[{ id, st, ico, name, sub, gr }], learn(課, 容器, 工具), quiz(課, 'a'|'b') → 題目[], review(弱點 sid[], 學過的課[]) → 題目[] }
// 題目：{ t:'pick', q, pic, hear, opts:[{ h, ok }], why, say, zh, sid, time }、{ t:'order', zh, pic, tiles, ans:[[…]], end, why, say, sid }、{ t:'spot', zh, pic, toks, bad:[第幾張], fix, why, say, sid }
// 紀錄 state.lang = { 教室代號: { done: { '課＋a/b': 日期 }, m: { sid: 答錯次數 }, r: { sid: 錯過以後答對次數 } } }。數字只會變大，雲端合併（取大的）才不會壞。
(function () {
  'use strict';
  const ROOMS = window.PuppyLangRooms = window.PuppyLangRooms || {};
  const CARDS = [
    { id: 'words', ico: '🦉', name: '英語單字闖關', sub: '聽發音、認單字、拼拼看。從國小入門 300 字開始。', c: '#2b8a3e' },
    { id: 'es', file: ['lang_en2.js', 'lang_en.js'], ico: '✏️', name: '英語句子教室', sub: '把單字排成句子！從「我是誰」到國中一年級，共七站 42 課。', c: '#1c6fb8', n: 84 },
    { id: 'jp', file: 'lang_asia.js', ico: '🌸', name: '日語教室', sub: '從あいうえお開始認五十音，再學打招呼、數字、買東西。', c: '#c2255c', n: 50 },
    { id: 'kr', file: 'lang_asia.js', ico: '한', name: '韓語教室', sub: '韓文字母像積木，拼一拼就會唸！再學打招呼、數字、買東西。', c: '#1864ab', n: 24 },
    { id: 'vn', file: 'lang_asia.js', ico: '🍜', name: '越南語教室', sub: '打招呼、家人、買東西，還能學會在越南餐廳點餐。', c: '#0b7285', n: 18 },
    { id: 'th', file: 'lang_asia.js', ico: '🐘', name: '泰語教室', sub: '薩瓦滴！學打招呼、數字、買東西，還能在泰國餐廳點餐。', c: '#6741d9', n: 18 },   // v3.181.0
    { id: 'tw', file: ['lang_asia.js', 'lang_tw.js', 'tw_audio.js'], ico: '🏮', art: 1, name: '閩南語教室', sub: '教育部真人錄音！家族關係圖、逛夜市吃小吃，還有過年吉祥話。', c: '#b5391f', n: 50 }   // v3.184.0；art＝放在 🎪 綜合教室（v3.184.1，老師：閩南語不是外語）
  ];
  const PASS = 7;   // 答對 7 成才過關，和單字闖關一樣
  let api = null, pane = null, room = null, run = null, view = 'home', lesson = null, busy = false;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rec = id => { const s = api.getState(); if (!s.lang || typeof s.lang !== 'object' || Array.isArray(s.lang)) s.lang = {}; const o = s.lang[id] = s.lang[id] && typeof s.lang[id] === 'object' ? s.lang[id] : {}; ['done', 'm', 'r'].forEach(k => { if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = {}; }); return o; };
  const weak = id => { const o = rec(id); return Object.keys(o.m).filter(k => o.m[k] > (o.r[k] || 0)); };

  // ── 發音：用裝置的語音。有語音清單、但是沒有這種語言，才算「不會唸」；清單是空的（有些平板問不到）就照樣試
  const SY = () => ('speechSynthesis' in window ? window.speechSynthesis : null);
  const voices = lang => { try { const p = lang.slice(0, 2).toLowerCase(); return SY().getVoices().filter(v => String(v.lang).toLowerCase().startsWith(p)); } catch (e) { return []; } };
  // v3.184.0：閩南語用教育部的真人錄音（tw_audio.js），不靠裝置的語音
  const TWA = () => window.PuppyTwAudio || {}, TW = 'nan-TW'; let au = null, auU = '';
  function playTw(t, rate) { const b = TWA()[t]; if (!b) return false; try { const a = atob(b), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); au = au || new Audio(); au.pause(); if (auU) URL.revokeObjectURL(auU); au.src = auU = URL.createObjectURL(new Blob([u], { type: 'audio/mpeg' })); au.playbackRate = rate && rate < 0.8 ? 0.75 : 1; const p = au.play(); if (p && p.catch) p.catch(() => {}); return true; } catch (e) { return false; } }
  function canSay(lang) { if (lang === TW) return !window.PUPPY_SOUND_OFF && api.ttsOn() && !!window.PuppyTwAudio; const s = SY(); if (!s || window.PUPPY_SOUND_OFF || !api.ttsOn()) return false; try { return !s.getVoices().length || voices(lang).length > 0; } catch (e) { return false; } }
  function noVoice(lang) { if (lang === TW) return false; const s = SY(); try { return !!s && s.getVoices().length > 0 && !voices(lang).length; } catch (e) { return false; } }
  function say(text, rate, lang) {
    lang = lang || (room && room.lang) || 'en-US'; if (!canSay(lang)) return false; if (lang === TW) return playTw(text, rate);
    try { const s = SY(), u = new SpeechSynthesisUtterance(text), vs = voices(lang); s.cancel(); u.lang = lang; u.rate = rate || 0.85; const v = vs.find(x => x.lang.replace('_', '-') === lang && /Google|Natural|Premium|Enhanced/i.test(x.name)) || vs.find(x => x.lang.replace('_', '-') === lang) || vs[0]; if (v) u.voice = v; s.speak(u); return true; } catch (e) { return false; }
  }
  const hush = () => { if (au) au.pause(); try { SY().cancel(); } catch (e) { /* 忽略 */ } };
  let ac = null;
  function ding(ok) { if (window.PUPPY_SOUND_OFF) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); (ok ? [659, 880] : [233, 196]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.1; o.type = ok ? 'triangle' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.26); }); } catch (e) { /* 忽略 */ } }

  function css() {
    if (document.getElementById('lgCss')) return; const s = document.createElement('style'); s.id = 'lgCss';
    s.textContent = `.lg-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px;margin:14px 0 4px}
.lg-card{--c:#1c6fb8;text-align:left;border:3px solid var(--c);background:#fff;border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:6px;color:var(--text);cursor:pointer;min-height:180px;font:inherit}
.lg-card:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(0,0,0,.12)}.lg-card .i{font-size:3rem;line-height:1.1}.lg-card b{font-size:1.28rem;color:var(--c)}.lg-card small{font-size:.96rem;line-height:1.55}.lg-card em{font-style:normal;font-weight:800;color:var(--c);margin-top:auto}
.lg-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.lg-top h2{margin:0;font-size:1.4rem;flex:1;min-width:170px}
.lg-st{margin:20px 0 8px;font-size:1.12rem;font-weight:900}
.lg-les{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.lg-le{border:2px solid var(--line,#eadfce);border-radius:18px;padding:12px;background:#fff;display:flex;flex-direction:column;gap:6px}.lg-le b{font-size:1.08rem}.lg-le small{color:var(--muted);line-height:1.5}
.lg-le div{display:flex;gap:6px;margin-top:auto}.lg-le button{flex:1;min-height:46px;border-radius:13px;border:2px solid var(--rc);background:#fff;color:var(--rc);font:inherit;font-weight:800;cursor:pointer;padding:4px}
.lg-le button.ok{background:var(--green-l);border-color:var(--green);color:var(--green-d)}.lg-le button.l{background:var(--rc);color:#fff}
.lg-note{background:#fff6dc;border-radius:14px;padding:10px 14px;line-height:1.65;margin:10px 0}
.lg-bar{height:12px;border-radius:9px;background:#eee;overflow:hidden;flex:1;min-width:90px}.lg-bar i{display:block;height:100%;background:var(--rc);transition:width .3s}
.lg-pic{font-size:4.2rem;text-align:center;line-height:1.25;animation:lgp .35s}@keyframes lgp{from{transform:scale(.6)}}
.lg-q{text-align:center;font-size:1.3rem;font-weight:800;line-height:1.6;margin:6px 0 12px}.lg-q .s{font-size:1.65rem;display:block}.lg-q .k{font-size:1rem;color:var(--muted);display:block}
.lg-gap{display:inline-block;min-width:74px;border-bottom:4px solid var(--rc);color:var(--rc)}
.lg-opts{display:grid;gap:10px;max-width:640px;margin:0 auto}.lg-opts.c{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}
.lg-o{min-height:58px;border-radius:16px;border:3px solid #d9cfc0;background:#fff;font:inherit;font-size:1.24rem;font-weight:800;color:var(--text);cursor:pointer;padding:8px 12px}.lg-o.ok{background:var(--green-l);border-color:var(--green)}.lg-o.no{background:var(--red-l);border-color:var(--red)}.lg-o:disabled{cursor:default;opacity:1}
.lg-slot{min-height:70px;border:3px dashed var(--rc);border-radius:18px;padding:9px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;max-width:760px;margin:0 auto 14px}
.lg-tiles{min-height:62px;display:flex;flex-wrap:wrap;gap:9px;justify-content:center;max-width:760px;margin:0 auto}
.lg-t{min-height:52px;min-width:52px;padding:6px 16px;border-radius:14px;border:2px solid var(--rc);border-bottom-width:5px;background:#fff;font:inherit;font-size:1.3rem;font-weight:800;color:var(--text);cursor:pointer}.lg-t.u{opacity:.18;pointer-events:none}.lg-t.bad{background:var(--red-l);border-color:var(--red)}.lg-t.good{background:var(--green-l);border-color:var(--green)}
.lg-end{font-size:1.9rem;font-weight:900}.lg-fb{max-width:760px;margin:16px auto 0;border-radius:18px;padding:14px 16px;line-height:1.65;display:flex;gap:12px;align-items:center;flex-wrap:wrap}.lg-fb>div{flex:1;min-width:210px}.lg-fb [data-next]{scroll-margin:130px}.lg-fb.ok{background:var(--green-l)}.lg-fb.no{background:var(--red-l)}.lg-fb .en{font-size:1.3rem;font-weight:900}
.lg-sp{border:0;background:var(--rc);color:#fff;border-radius:50%;width:56px;height:56px;font-size:1.5rem;cursor:pointer}.lg-sp.big{width:96px;height:96px;font-size:2.6rem;display:block;margin:4px auto 12px}
.lg-line{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-width:760px;margin:10px auto;position:relative}.lg-line:before{content:"";position:absolute;left:4%;right:4%;top:26px;height:6px;border-radius:5px;background:linear-gradient(90deg,#9a7bd0,#4fb6a5,#f0883e,#3b82d6)}
.lg-p{position:relative;border:3px solid #d9cfc0;background:#fff;border-radius:16px;padding:8px 2px;font:inherit;font-weight:800;color:var(--text);cursor:pointer;line-height:1.35;min-height:84px}.lg-p span{display:block;font-size:1.7rem}.lg-p small{display:block;color:var(--muted);font-size:.82rem}.lg-p.on,.lg-p.ok{background:var(--green-l);border-color:var(--green)}.lg-p.no{background:var(--red-l);border-color:var(--red)}
.lg-m{border:3px solid var(--rc);border-radius:22px;padding:14px;margin:12px 0;background:#fbfdff}.lg-col{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin:8px 0}.lg-col>b{min-width:58px;color:var(--rc)}.lg-c{min-height:46px;padding:5px 14px;border-radius:13px;border:2px solid #cfd8e3;background:#fff;font:inherit;font-weight:800;font-size:1.06rem;cursor:pointer;color:var(--text)}.lg-c.on{background:var(--rc);border-color:var(--rc);color:#fff}
.lg-big{text-align:center;font-size:1.9rem;font-weight:900;line-height:1.45;margin:4px 0}.lg-big i{font-style:normal;color:#e0372f;background:#fff0c2;border-radius:8px;padding:0 6px}.lg-zh{text-align:center;font-size:1.15rem;font-weight:700}
.lg-tip{text-align:center;color:#8a5a00;font-weight:800;min-height:1.7em;line-height:1.6}.lg-vs{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin:10px 0}.lg-vs p{margin:0;border-radius:14px;padding:10px 14px;line-height:1.6;font-weight:700}.lg-vs .n{background:var(--red-l)}.lg-vs .y{background:var(--green-l)}
.lg-k{line-height:1.8;font-size:1.06rem;margin:8px 0;padding-left:1.3em}@media(max-width:560px){.lg-wd{grid-template-columns:1fr 1fr!important}.lg-q .s{font-size:1.4rem}.lg-big{font-size:1.55rem}.lg-t{font-size:1.15rem;padding:6px 12px}.lg-pic{font-size:3.4rem}}
@media(prefers-reduced-motion:reduce){.lg-pic{animation:none}}`;
    document.head.appendChild(s);
  }
  const box = (h, c) => { pane.innerHTML = `<div class="card-box" style="--rc:${c || (room ? room.color : '#1c6fb8')}">${h}</div>`; };
  // v3.184.1：同一套程式給兩個大廳用：'en'＝🌍 外語教室、'art'＝🎪 綜合教室（閩南語）。各有自己的畫面和進度，點到哪一邊就換成哪一邊
  const H = {}; let at = 'en';
  function swap(h) { if (h === at || !H[h]) return; hush(); H[at] = { pane, api, room, run, view, lesson }; at = h; ({ pane, api, room, run, view, lesson } = H[h]); }
  const hostOf = h => (h === at ? { view, run } : H[h] || {}), playing = h => hostOf(h).view === 'quiz' && !!hostOf(h).run;
  const on = (q, f) => pane.querySelectorAll(q).forEach(b => b.addEventListener('click', () => f(b)));

  function load(f) {
    const me = document.querySelector('script[src*="lang.js"]'), ver = (me && me.src.match(/\?.*/)) || '';
    const one = n => new Promise((ok, no) => { const s = document.createElement('script'); s.src = './' + f + ver; s.onload = ok; s.onerror = () => { s.remove(); if (n) setTimeout(() => one(n - 1).then(ok, no), 1500); else no(); }; document.head.append(s); });
    return one(2);
  }

  if (/[?&]selftest=1/.test(location.search) && document.readyState === 'loading') ['lang_en2.js', 'lang_en.js', 'lang_asia.js', 'lang_tw.js', 'tw_audio.js', 'park_kr.js', 'park_num.js'].forEach(f => document.write('<scr' + 'ipt src="./' + f + '"></scr' + 'ipt>'));   // 自動檢查要先載入

  // ── 大廳 ──
  function home() {
    if (at === 'art') { view = 'home'; room = null; run = null; lesson = null; hush(); api.home(); return; }
    view = 'home'; room = null; run = null; lesson = null; hush(); css();
    const prog = k => { if (k.id === 'words') return api.wordsText(); const n = Object.keys(rec(k.id).done).length; return n ? `🏆 過關 ${n}／${k.n}` : '🆕 新教室'; };
    box(`${api.claw()}${CUR('') ? CUR('').langBanner() : ''}<div class="lg-top"><h2>🌍 外語教室</h2></div><p class="section-sub" style="margin:4px 0">想學哪一個？每過一關，益智遊戲時間就會增加！</p>
      <div class="lg-cards">${CARDS.filter(k => !k.art).map(k => `<button type="button" class="lg-card" data-room="${k.id}" style="--c:${k.c}"><span class="i" aria-hidden="true">${k.ico}</span><b>${k.name}</b><small>${k.sub}</small><em>${prog(k)}</em></button>`).join('')}</div>`);
    on('[data-room]', b => open(b.dataset.room));
    api.sync();
  }
  const got = {};
  async function open(id) {
    if (id === 'words') { view = 'words'; api.words(); return true; }
    const k = CARDS.find(x => x.id === id); if (!k || busy) return false;
    const h = at; if (!ROOMS[id]) { busy = true; try { for (const f of [].concat(k.file)) if (!got[f]) { await load(f); got[f] = 1; } } catch (e) { api.say('🌍 教室載不進來，請檢查網路再試一次。'); return false; } finally { busy = false; } }
    if (!ROOMS[id] || at !== h || !api.active()) return false;
    room = ROOMS[id]; hall(); return true;
  }

  // ── 一間教室 ──
  const CUR = id => (!['words', 'es'].includes(id) && window.PuppyCurl && window.PuppyCurl.lesson ? window.PuppyCurl : null);   // v3.185.0：英語以外的語言教室，完成 3 課送冰壺
  // v3.185.0（老師 2027-01-02 20:40）：閩南語第二站「我的家族」7 課都完成 → 大獎一次：夾娃娃機最多 10 次（夾到就停）＋冰壺 1 次＋禮物盒 3 次。紀錄 lang.tw.fam＝哪一天送的（以前就完成的，進教室就補送）
  const famL = () => room.lessons.filter(l => l.st === 1);
  const famN = () => { const o = rec('tw'); return famL().filter(l => o.done[l.id + 'a'] && o.done[l.id + 'b']).length; };
  function famGive() { if (room.id !== 'tw' || !api.family) return false; const o = rec('tw'); if (o.fam || famN() < famL().length) return false; const d = new Date(); o.fam = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); api.family(); api.save(); return true; }
  const famCard = now => now ? `<div class="lg-note" data-fam="1" style="font-size:1.1rem;text-align:center;border:3px solid #f0b429"><b style="font-size:1.3rem">🎊 「我的家族」全部完成！送你大獎！</b><br>🕹️ 夾娃娃機最多 10 次（夾到就停）<br>🥌 冰壺挑戰 1 次<br>🎁 禮物盒 3 次（等一下會自己跳出來）<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn btn-orange" data-claw-open style="min-height:54px">🕹️ 去夾娃娃</button><button type="button" class="btn btn-orange" data-curl-open style="min-height:54px">🥌 推冰壺</button></div><small>不用急，夾娃娃機和冰壺可以留 14 天，在閩南語教室最上面就找得到。</small></div>`
    : `<div class="lg-note">${rec('tw').fam ? '🏆 「我的家族」大獎已經得到了！' : `🏆 這一站 ${famL().length} 課都完成，送大獎：<b>🕹️ 夾娃娃機最多 10 次</b>（夾到就停）＋<b>🥌 冰壺 1 次</b>＋<b>🎁 禮物盒 3 次</b>！已經完成 ${famN()}／${famL().length} 課`}</div>`;
  function hall() {
    view = 'hall'; run = null; lesson = null; hush(); css(); const o = rec(room.id), w = weak(room.id).length, n = Object.keys(o.done).length, all = room.lessons.length * 2;
    const won = famGive(), cw = room.id === 'tw' && window.PuppyClaw ? window.PuppyClaw.bannerHtml() : '';
    const nx = room.lessons.find(l => !o.done[l.id + 'a'] || !o.done[l.id + 'b']);
    box(`${won ? famCard(1) : ''}${cw}${CUR(room.id) ? CUR(room.id).langBanner() : ''}<div class="lg-top"><button class="btn btn-soft" data-home>◀ ${at === 'art' ? '綜合教室' : '外語教室'}</button><h2>${room.ico} ${room.name}</h2><button class="btn btn-orange" data-rev ${n ? '' : 'disabled'}>💪 複習${w ? `（${w} 題要加強）` : ''}</button></div>
      <div class="lg-top" style="margin-top:10px"><div class="lg-bar"><i style="width:${n / all * 100}%"></i></div><b>過關 ${n}／${all}</b></div>
      ${noVoice(room.lang) ? `<div class="lg-note">🔇 這台平板沒有${room.voiceName}的發音，所以聽力題會改成看文字。想聽發音，可以請大人到平板的「設定」加裝${room.voiceName}語音。</div>` : ''}
      <p class="section-sub" style="margin:8px 0 0">每一課都可以直接學。先「學一學」，再闖兩關。<b>答對 7 成以上</b>就過關。</p>
      ${room.stages.length > 4 ? `<div class="lg-col" style="justify-content:center">${room.stages.map((st, i) => { const A = room.lessons.filter(l => l.st === i), d = A.filter(l => o.done[l.id + 'a'] && o.done[l.id + 'b']).length; return `<button type="button" class="lg-c" data-st="${i}">${st.split('：')[0]} ${d}／${A.length}</button>`; }).join('')}</div>` : ''}
      ${room.stages.map((st, i) => `<div class="lg-st" id="lgSt${i}" style="scroll-margin-top:160px">${st}</div>${room.id === 'tw' && i === 1 && !won ? famCard() : ''}<div class="lg-les">${room.lessons.filter(l => l.st === i).map(l => `<div class="lg-le"${l === nx ? ' style="border-color:var(--orange);box-shadow:0 0 0 3px #ffe7c7"' : ''}><b>${l.ico} ${l.name}</b><small>${l.sub}</small><div><button class="l" data-l="${l.id}">📖 學一學</button>${['a', 'b'].map((q, j) => `<button class="${o.done[l.id + q] ? 'ok' : ''}" data-q="${l.id}|${q}">${o.done[l.id + q] ? '✓ ' : ''}第 ${j + 1} 關</button>`).join('')}</div></div>`).join('')}</div>`).join('')}`);
    on('[data-home]', home); on('[data-st]', b => document.getElementById('lgSt' + b.dataset.st).scrollIntoView({ behavior: 'smooth', block: 'start' })); on('[data-rev]', () => review()); on('[data-l]', b => learn(b.dataset.l)); on('[data-q]', b => { const [l, q] = b.dataset.q.split('|'); start(l, q); });
    api.sync();
  }
  function learn(id) {
    lesson = room.lessons.find(l => l.id === id); view = 'learn'; run = null;
    box(`<div class="lg-top"><button class="btn btn-soft" data-back>◀ 回${room.name}</button><h2>📖 ${lesson.name}</h2></div><div id="lgLearn"></div><div style="text-align:center;margin-top:14px"><button class="btn btn-green" data-go style="min-height:56px;font-size:1.15rem">💪 我會了，去闖關！</button></div>`);
    on('[data-back]', hall); on('[data-go]', () => start(lesson.id, 'a'));
    room.learn(lesson, pane.querySelector('#lgLearn'), T); api.sync(); try { window.scrollTo(0, 0); } catch (e) { /* 忽略 */ }
  }

  // ── 闖關 ──
  function start(id, q) { lesson = room.lessons.find(l => l.id === id); go({ id, lv: q, list: room.quiz(lesson, q), name: `${lesson.name} 第 ${q === 'a' ? 1 : 2} 關` }); }
  function review() { const d = rec(room.id).done, L = room.lessons.filter(l => d[l.id + 'a'] || d[l.id + 'b']); if (L.length) go({ id: 'review', lv: '', list: room.review(shuffle(weak(room.id)), L), name: '複習' }); }
  function go(r) { run = Object.assign({ i: 0, right: 0, n: r.list.length, again: 0, done: false }, r); view = 'quiz'; paint(); api.sync(); }
  const cur = () => run.list[run.i];
  const spk = (txt, big) => (canSay(room.lang) ? `<button type="button" class="lg-sp${big ? ' big' : ''}" data-say="${esc(txt)}" aria-label="聽發音">🔊</button>` : '');
  function paint() {
    const q = cur(), L = canSay(room.lang); if (!q.order) { q.order = 1; if (q.t === 'pick' && !q.time) q.opts = shuffle(q.opts); if (q.t === 'order') { q.use = []; let k = 0; do { q.tiles = shuffle(q.tiles); } while (q.ans.some(a => a.join('|') === q.tiles.join('|')) && k++ < 9); } }
    const hearOnly = q.hear && L;
    let h = '';
    if (q.t === 'pick') {
      h = `${hearOnly ? spk(q.hear, true) : ''}<div class="lg-q">${hearOnly ? '<span class="k">按喇叭，聽聽看</span>' : ''}${q.hear && !L ? `<span class="s" lang="${room.lang}">${esc(q.read || q.hear)}</span>` : ''}${q.q}</div>` +
        (q.time ? `<div class="lg-line">${q.opts.map((o, i) => `<button type="button" class="lg-p" data-o="${i}">${o.h}</button>`).join('')}</div>` : `<div class="lg-opts${q.col ? ' c' : ''}">${q.opts.map((o, i) => `<button type="button" class="lg-o notranslate" translate="no" data-o="${i}">${o.h}</button>`).join('')}</div>`);
    } else if (q.t === 'order') h = `<div class="lg-q"><span class="k">${q.ask ? esc(q.ask) : '把字卡排成句子'}</span>${esc(q.zh)}</div><div class="lg-slot notranslate" lang="${room.lang}" translate="no"></div><div class="lg-tiles notranslate" lang="${room.lang}" translate="no"></div><div style="text-align:center;margin-top:14px"><button class="btn btn-green" data-ck disabled style="min-height:54px;min-width:150px">排好了</button></div>`;
    else if (q.t === 'spot') h = `<div class="lg-q"><span class="k">🔍 有一個地方寫錯了，按那張字卡</span>${esc(q.zh)}</div><div class="lg-tiles notranslate" translate="no">${q.toks.map((w, i) => `<button type="button" class="lg-t" data-s="${i}">${esc(w)}</button>`).join('')}<span class="lg-end">${q.end || ''}</span></div>`;
    box(`<div class="lg-top"><button class="btn btn-soft" data-quit>✕ 離開</button><div class="lg-bar"><i style="width:${run.i / run.list.length * 100}%"></i></div><b>${q.redo ? '🔁 再試一次' : `${run.i + 1}／${run.n}`}</b></div><div class="${at === 'art' ? 'ar2-top' : 'eq-top'}" data-bug="${esc(room.name + '：' + run.name)}"></div>
      ${q.pic ? `<div class="lg-pic" aria-hidden="true">${q.pic}</div>` : ''}${h}<div id="lgFb"></div>`);
    on('[data-quit]', () => { hush(); hall(); });
    on('[data-say]', b => say(b.dataset.say));
    on('[data-o]', b => { const o = q.opts[+b.dataset.o]; pane.querySelectorAll('[data-o]').forEach((x, i) => { x.disabled = true; if (q.opts[i].ok) x.classList.add('ok'); }); if (!o.ok) b.classList.add('no'); mark(!!o.ok); });
    on('[data-s]', b => { const ok = q.bad.includes(+b.dataset.s); pane.querySelectorAll('[data-s]').forEach((x, i) => { x.disabled = true; if (q.bad.includes(i)) x.classList.add(ok ? 'good' : 'bad'); }); mark(ok); });
    if (q.t === 'order') { tiles(); on('[data-ck]', () => { const a = q.use.map(i => q.tiles[i]).join('|'), ok = q.ans.some(x => x.join('|') === a); pane.querySelector('[data-ck]').parentNode.remove(); pane.querySelectorAll('.lg-slot .lg-t').forEach(x => { x.classList.add(ok ? 'good' : 'bad'); }); pane.querySelectorAll('.lg-t').forEach(x => { x.disabled = true; }); mark(ok); }); }
    if (hearOnly) setTimeout(() => { if (run && cur() === q && view === 'quiz') say(q.hear); }, 350);
  }
  const tl = (q, i) => esc(q.tiles[i]) + (q.lab && q.lab[q.tiles[i]] ? `<small lang="zh-Hant" style="display:block;font-size:.95rem;color:var(--rc)">${esc(q.lab[q.tiles[i]])}</small>` : '');   // lab：字卡下面的諧音（泰語）
  function tiles() {
    const q = cur(), A = pane.querySelector('.lg-slot'), B = pane.querySelector('.lg-tiles'); A.innerHTML = q.use.map((i, k) => `<button type="button" class="lg-t" data-u="${k}">${tl(q, i)}</button>`).join('') + (q.end ? `<span class="lg-end">${q.end}</span>` : '');
    B.innerHTML = q.tiles.map((w, i) => `<button type="button" class="lg-t${q.use.includes(i) ? ' u' : ''}" data-t="${i}"${q.use.includes(i) ? ' disabled' : ''}>${tl(q, i)}</button>`).join('');
    B.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.t; if (q.use.includes(i)) return; q.use.push(i); if (q.sayTile) say(q.tiles[i]); tiles(); })); A.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => { q.use.splice(+b.dataset.u, 1); tiles(); }));
    const c = pane.querySelector('[data-ck]'); if (c) c.disabled = q.use.length < Math.min(...q.ans.map(a => a.length));
  }
  function mark(ok) {
    const q = cur(); if (q.out) return; q.out = 1; const o = rec(room.id); ding(ok);
    if (!q.redo) { if (ok) run.right++; else { o.m[q.sid] = (o.m[q.sid] || 0) + 1; } }
    if (ok && o.m[q.sid] > (o.r[q.sid] || 0) && !q.redo) o.r[q.sid] = (o.r[q.sid] || 0) + 1;
    if (!ok && !q.redo) { const c = Object.assign({}, q, { redo: 1, out: 0, order: 0 }); if (c.t === 'order') c.use = []; run.list.push(c); }   // 答錯的最後再練一次（不算分）
    api.save(); const last = run.i + 1 >= run.list.length;
    pane.querySelector('#lgFb').innerHTML = `<div class="lg-fb ${ok ? 'ok' : 'no'}">${q.say ? spk(q.say) : ''}<div><b>${ok ? ['🎉 答對了！', '👍 好棒！', '✨ 沒錯！'][run.i % 3] : '💡 看一看，再記住它'}</b>${q.fix || q.say ? `<div class="en notranslate" lang="${room.lang}" translate="no">${esc(q.fix || q.say)}</div>` : ''}${q.zhA || q.zh ? `<div>${esc(q.zhA || q.zh)}</div>` : ''}${q.why ? `<div>👉 ${q.why}</div>` : ''}</div><button class="btn ${ok ? 'btn-green' : 'btn-orange'}" data-next style="min-height:54px">${last ? '看結果' : '下一題 ▶'}</button></div>`;
    on('#lgFb [data-say]', b => say(b.dataset.say)); const nb = pane.querySelector('[data-next]'); nb.addEventListener('click', next); if (q.say) say(q.say);
    if (!ok) { nb.disabled = true; setTimeout(() => { nb.disabled = false; }, api.test ? 0 : 1400); }   // 答錯先看一下說明，不能一直亂按
    try { nb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 忽略 */ }
  }
  function next() { if (!run || !cur().out) return; hush(); run.i++; if (run.i < run.list.length) paint(); else finish(); }
  function finish() {
    const r = run, pass = r.right * 10 >= r.n * PASS, rv = r.id === 'review', key = r.id + r.lv, o = rec(room.id), isNew = !rv && !o.done[key]; let g = { stars: 0, xp: 0, claw: 0, note: '' };
    run = null; view = 'result'; const CU = CUR(room.id), had = CU ? CU.langN() : 0;
    if (pass) { if (isNew) { const d = new Date(); o.done[key] = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); } g = api.finish({ room: room.id, roomName: room.name, key: room.id + ':' + (rv ? 'review' : key), name: r.name, gr: rv ? 3 : lesson.gr, perfect: r.right === r.n, isNew, rv }); if (CU && !rv) CU.lesson(room.id + ':' + r.id, r.lv, isNew, !!(o.done[r.id + 'a'] && o.done[r.id + 'b'])); }
    const won = pass && famGive();
    const i = rv ? -1 : room.lessons.indexOf(lesson), nx = rv ? null : !pass ? [lesson.id, r.lv, '再挑戰一次'] : r.lv === 'a' ? [lesson.id, 'b', '第 2 關 ▶'] : room.lessons[i + 1] ? [room.lessons[i + 1].id, '', `下一課：${room.lessons[i + 1].name} ▶`] : null;
    box(`<div style="text-align:center;line-height:1.8" data-pass="${pass ? 1 : 0}"><div style="font-size:3.6rem">${pass ? (r.right === r.n ? '🏆' : '🎉') : '💪'}</div><h2 style="margin:0">${pass ? (rv ? '複習完成！' : '過關了！') : '差一點點，再練一下就會了'}</h2><p style="font-size:1.15rem;margin:6px 0">${esc(r.name)}：答對 <b>${r.right}／${r.n}</b> 題</p>
      ${pass ? `<p style="margin:6px 0;font-weight:800">${g.stars ? `⭐ +${g.stars}　` : ''}✨ +${g.xp} 經驗值${g.claw ? `　🎁 夾娃娃機 +${g.claw} 次` : ''}${g.min ? `　⏰ 益智時間 +${g.min} 分鐘` : ''}</p>${g.note ? `<p class="section-sub">${g.note}</p>` : ''}` : `<p class="section-sub">答對 ${Math.ceil(r.n * PASS / 10)} 題以上就過關。可以先回去「學一學」看一看。</p>`}${won ? famCard(1) : CU && pass && !rv && (CU.langN() > had || CU.tickets().length) ? CU.langBanner() : ''}
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px">${nx ? `<button class="btn btn-green" data-nx style="min-height:54px">${nx[2]}</button>` : ''}${!pass && !rv ? '<button class="btn btn-orange" data-again>📖 學一學</button>' : ''}<button class="btn btn-soft" data-hall>回${room.name}</button></div></div>`);
    on('[data-nx]', () => (nx[1] ? start(nx[0], nx[1]) : learn(nx[0]))); on('[data-again]', () => learn(lesson.id)); on('[data-hall]', hall); api.sync();
  }

  const T = { esc, say, canSay, spk, shuffle, css, on: (el, q, f) => el.querySelectorAll(q).forEach(b => b.addEventListener('click', () => f(b))) };
  // v3.184.1：閩南語教室放在 🎪 綜合教室，由 artroom.js 打開
  (window.PuppyArtRooms = window.PuppyArtRooms || {}).tw = {
    async open(el, a) {
      if (!H.art && at !== 'art') { H.art = { pane: el, api: a, room: null, run: null, view: 'home', lesson: null }; el.addEventListener('click', () => { if (window.PuppyArt.view() === 'tw') swap('art'); }, true); }
      swap('art'); api = a; css(); box('<p style="text-align:center;font-size:1.2rem">🏮 教室準備中……</p>', '#b5391f');
      if (!await open('tw') && at === 'art' && view === 'home' && api.active() && window.PuppyArt.view() === 'tw') api.home();
    },
    show() { swap('art'); if (view === 'hall') hall(); else if (!room) this.open(pane, api); else api.sync(); },
    hide: hush, busy: () => playing('art'), close() { swap('art'); hush(); room = run = lesson = null; view = 'home'; },
    prog: s => { const n = Object.keys((((s || {}).lang || {}).tw || {}).done || {}).length; return n ? `🏆 過關 ${n}／50` : '🆕 新教室'; }
  };
  window.PuppyLang = {
    T, CARDS, ROOMS,
    mount(el, a) { pane = el; api = a; el.addEventListener('click', () => swap('en'), true); window.addEventListener('keydown', ev => { const h = ['en', 'art'].find(x => (x === at ? api : (H[x] || {}).api || { active() {} }).active()); if (!h) return; swap(h); if (view !== 'quiz' || !run || !api.active() || /INPUT|TEXTAREA|SELECT/.test((ev.target || {}).tagName || '')) return; const n = +ev.key; if (n >= 1 && n <= 4) { const b = pane.querySelector(`[data-o="${n - 1}"]:not(:disabled)`); if (b) b.click(); } else if (ev.key === 'Enter' && (ev.target || {}).tagName !== 'BUTTON') { const b = pane.querySelector('[data-next]:not(:disabled),[data-ck]:not(:disabled)'); if (b) b.click(); } }); },
    show() { swap('en'); if (view === 'words') api.words(); else if (view === 'home' || !room) home(); else if (view === 'hall') hall(); else api.sync(); },   // 學一學、闖關、結果：畫面還在，不用重畫,
    setView: v => { swap('en'); view = v; if (v !== 'quiz') { run = null; if (v === 'home' || v === 'words') room = null; } }, view: () => hostOf('en').view, home: () => { swap('en'); home(); }, open: id => { swap('en'); return open(id); },
    hide: hush, isPlaying: h => playing(h || 'en'),
    _t: { run: () => run, start, review, learn, hall, next, rec, weak, room: () => room, load, say, canSay }
  };
})();
