// 《汪汪小精靈 學習小伙伴》🔬 互動實驗室（v3.34.0）
// 科學實驗室大廳：植物實驗室（v3.87.0）、槓桿平衡工坊、滑輪齒輪工坊（v3.58.0）、電磁鐵實驗室（v3.59.0）、小小電路實驗室、光線魔法師、透鏡放大鏡工坊，加上從益智挑戰搬過來的對稱魔法工坊。
// 每個實驗室是一個子模組（寫法跟益智挑戰的子遊戲一樣）：attach(ctx)、home(el)、render()、isPlaying()、hide()。
//   ・home(el)：在「實驗室選單」裡畫自己的選單（自由實驗室＋任務挑戰）
//   ・進入實驗／任務時呼叫 ctx.enter(模組)，之後畫面由模組自己畫在 ctx.pane；離開時呼叫 ctx.back() 回到這個實驗室的選單
// 星星和經驗值：借用益智挑戰的紀錄（state.puzzle，關卡代號不重複），每關每天領一次，經驗值和益智挑戰共用每天上限。
(function () {
  'use strict';

  // 大廳的實驗室（mod＝子模組在 window 上的名字；還沒做好的會顯示「即將開放」）
  const LABS = [
    { id: 'plant', mod: 'PuppyLabPlant', ico: '🌱', name: '植物實驗室', grade: '三～五年級・植物的身體與生長', gr: 3, sub: '根莖葉花果實種子、種子發芽、葉子做養分、水往上爬、植物的一生，還有種菜、分類、圖鑑遊戲', color: '#43a047' },   // v3.87.0
    { id: 'sl', mod: 'PuppyLabSL', ico: '🔊', name: '聲光探險館', grade: '四年級・聲音與光', gr: 4, sub: '振動、大小聲、聲音怎麼傳、光源、影子、反射、萬花筒，還有紙杯電話和真實的聲音', color: '#8e24aa', short: '聲光' },   // v3.163.0
    { id: 'rock', mod: 'PuppyLabRock', ico: '🪨', name: '岩石礦物實驗室', grade: '高年級・岩石、礦物與土壤', gr: 5, sub: '岩石標本、三大岩類、刻劃比硬度、岩礦的用途、風化和土壤，還有挖化石', color: '#8d6e63', short: '岩礦' },   // v3.92.0
    { id: 'quake', mod: 'PuppyLabQuake', ico: '🌏', name: '地震防災實驗室', grade: '高年級・地震與防災、地景保育', gr: 5, sub: '震央震源、規模和震度、趴下掩護穩住、避難包、逃生路線、抗震大樓、地層年代', color: '#d84315', short: '地震' },   // v3.93.0
    { id: 'lever', mod: 'PuppyLabLever', ico: '⚖️', name: '槓桿平衡工坊', grade: '六年級・簡單機械', gr: 6, sub: '支點、施力臂、抗力臂，砝碼數 × 格數', color: '#e07a2e' },
    { id: 'pulley', mod: 'PuppyLabPulley', ico: '⚙️', name: '滑輪齒輪工坊', grade: '六年級・簡單機械', gr: 6, sub: '定滑輪、動滑輪、滑輪組；齒輪的快慢和方向、腳踏車鏈條', color: '#6d4c41' },   // v3.58.0
    { id: 'circuit', mod: 'PuppyLabCircuit', ico: '💡', name: '小小電路實驗室', grade: '四年級・奇妙的電路', gr: 4, sub: '通路、斷路、串聯、並聯、短路', color: '#f2b705' },
    { id: 'emag', mod: 'PuppyLabEmag', ico: '🧲', name: '電磁鐵實驗室', grade: '六年級・電磁作用', gr: 6, sub: '通電的電線讓指北針轉動、電磁鐵的磁力和 N S 極', color: '#c62828' },   // v3.59.0
    { id: 'optics', mod: 'PuppyLabOptics', ico: '🔦', name: '光線魔法師', grade: '中高年級・光的反射與折射', gr: 5, sub: '平面鏡反射、光進入水和玻璃會偏折', color: '#e0533a' },
    { id: 'lens', mod: 'PuppyLabLens', ico: '🔍', name: '透鏡放大鏡工坊', grade: '國小～國中・凸透鏡與凹透鏡', gr: 6, sub: '聚光點火、放大鏡、倒立的像', color: '#3d8fd6' },
    // v3.45.0：對稱魔法工坊搬到「🧮 數學教室」（home: 'math'），大廳不再顯示；畫面借用實驗室的框架，畫在數學教室分頁裡
    { id: 'sym', mod: 'PuppySym', ico: '🪞', name: '對稱魔法工坊', grade: '五年級・線對稱與點對稱', gr: 5, sub: '剪紙、對摺、轉 180°', color: '#7e57c2', short: '對稱', home: 'math' },
    // v3.95.0：📚 國語教室（home: 'zh'），借用實驗室的框架，畫在國語教室分頁裡（不算實驗室）
    { id: 'bpmf', mod: 'PuppyZhBpmf', ico: 'ㄅ', name: '注音王國', grade: '一～二年級・補救教學也適合', gr: 1, sub: '37 個符號、筆順、二拼三拼、結合韻、聲調、分辨易混淆的音', color: '#d6336c', short: '注音王國', home: 'zh' },
    { id: 'idiom', mod: 'PuppyZhIdiom', ico: '🐉', name: '成語學堂', grade: '三～六年級', gr: 3, sub: '成語圖鑑、故事劇場、看圖猜成語、接龍、消消樂、填字', color: '#c2700a', short: '成語學堂', home: 'zh' },
    { id: 'zi', mod: 'PuppyZi', ico: '🔍', name: '生字小偵探', grade: '一到六年級（跟著課本）', gr: 4, sub: '選出版社和課次，分清楚長得很像的字，還可以寫寫看', color: '#0b7285', short: '生字小偵探', home: 'zh' },   // v3.147.0
    { id: 'bi', mod: 'PuppyStroke', ico: '✍️', name: '筆順小教練', grade: '一到六年級（跟著課本）', gr: 4, sub: '一筆一筆教你寫，看注音寫國字，連續寫對 6 個字得 1 顆星', color: '#d9480f', short: '筆順小教練', home: 'zh' },   // v3.150.0
    { id: 'rhet', mod: 'PuppyZhRhetoric', ico: '🎨', name: '修辭學堂', grade: '三～六年級', gr: 3, sub: '譬喻、擬人、排比、誇飾……13 種修辭，看圖鑑、玩變身、練造句', color: '#7048e8', short: '修辭學堂', home: 'zh' },   // v3.126.0
    { id: 'read', mod: 'PuppyZhRead', ico: '📖', name: '閱讀島', grade: '低、中、高年級都有', gr: 3, sub: '選年級讀文章，再到文章裡找證據：找訊息、推理、抓重點、評論、查證', color: '#1c7ed6', short: '閱讀島', home: 'zh' },   // v3.127.0
    { id: 'lib', mod: 'PuppyZhLib', ico: '🏛️', name: '圖書館探險隊', grade: '低、中、高年級都有', gr: 3, sub: '33 堂自學課，先看教材再動手玩：認識圖書館、找書、讀書、查證消息、做研究', color: '#a04a12', short: '圖書館探險隊', home: 'zh' }   // v3.139.0
  ];
  // v3.69.2：大廳最後一張卡片連到老師做的「月亮與太陽實驗室」（另一個網站，新分頁打開，不給星星）
  const EXT = [{ url: 'https://linyuchi58.github.io/moon-lab/', ico: '🌙', name: '月亮與太陽實驗室', grade: '🔗 另開新分頁', sub: '連到另一個網站，自由操作看看（這裡沒有星星）', color: '#5c6bc0' }];
  const BY = {};
  LABS.forEach(l => { BY[l.id] = l; });
  const modOf = id => (BY[id] && window[BY[id].mod]) || null;
  const shortOf = l => l.short || l.name.replace(/(工坊|實驗室)$/, '');

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    return sec >= 60 ? `${Math.floor(sec / 60)} 分 ${sec % 60} 秒` : `${sec} 秒`;
  }

  let api = null, pane = null;
  let labPane = null, host = null;   // v3.45.0：host＝{ el, back }，借別的分頁（數學教室）畫某個實驗室
  const inHall = l => !l.home;
  let view = 'hall';        // hall（大廳）｜menu（某個實驗室的選單）｜sub（實驗中，由模組自己畫）
  let sel = null;           // 目前的實驗室代號
  let sub = null;           // view === 'sub' 時的模組
  let mute = false;
  try { mute = localStorage.getItem('puppy_lab_mute') === '1'; } catch (e) { /* 忽略 */ }

  // ── 共用樣式（class 都是 lb- 開頭） ──
  function injectCss() {
    if (document.getElementById('lbCss')) return;
    const st = document.createElement('style');
    st.id = 'lbCss';
    st.textContent = `
.nav-tab[data-tab="lab"]{--c:#0f9d8a;--cl:#dff6f2}
.lb-hall-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.lb-hall-head h2{margin:0;font-size:1.5rem;color:#0b6e61}
.lb-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px;margin:14px 0 6px}
.lb-card{position:relative;text-align:left;border:3px solid var(--lc);border-radius:22px;background:linear-gradient(160deg,#fff 55%,var(--lcl));padding:14px 16px 16px;cursor:pointer;font-family:inherit;color:#3b3229;display:flex;flex-direction:column;gap:4px;box-shadow:0 6px 0 var(--lc);transition:transform .12s,box-shadow .12s;min-height:150px}
.lb-card:hover{transform:translateY(-3px);box-shadow:0 9px 0 var(--lc)}
.lb-card:active{transform:translateY(3px);box-shadow:0 2px 0 var(--lc)}
.lb-card .lb-ico{font-size:2.6rem;line-height:1.1}
.lb-card b{font-size:1.25rem;color:var(--lc)}
.lb-card .lb-grade{display:inline-block;align-self:flex-start;background:var(--lc);color:#fff;border-radius:999px;padding:2px 10px;font-size:.8rem;font-weight:800}
.lb-card small{font-size:.9rem;color:#6d5c50;line-height:1.4}
.lb-card .lb-prog{font-size:.85rem;font-weight:800;color:#5a4a3c}
.lb-card.lb-ext{text-decoration:none}
.lb-card.soon{filter:grayscale(.85);opacity:.6;cursor:default;box-shadow:0 6px 0 #bbb}
.lb-card.soon:hover{transform:none}
.lb-card .lb-soon{position:absolute;top:10px;right:12px;background:#757575;color:#fff;border-radius:999px;padding:2px 10px;font-size:.8rem;font-weight:800}
.lb-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;margin-bottom:8px}
.lb-bar .lb-title{font-size:1.15rem;font-weight:900;color:#0b6e61;flex:1 1 180px;text-align:center}
.lb-bar .btn{min-height:44px}
.lb-bar select{min-height:44px;border-radius:12px;border:2px solid #b9e3dc;padding:4px 8px;font-family:inherit;font-weight:800;background:#fff;color:#0b6e61;max-width:200px}
.lb-wrap{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:12px;align-items:start}
@media (max-width:820px){.lb-wrap{grid-template-columns:1fr}}
.lb-stage{background:#fff;border:2px solid #d5ece8;border-radius:18px;overflow:hidden;position:relative}
.lb-stage svg{display:block;width:100%;height:auto;touch-action:none;user-select:none;-webkit-user-select:none}
.lb-side{background:#f4fbfa;border:2px solid #d5ece8;border-radius:18px;padding:10px 12px;text-align:left}
.lb-side h4{margin:4px 0 6px;color:#0b6e61;font-size:1rem}
.lb-chk{display:flex;align-items:center;gap:8px;padding:7px 4px;font-weight:800;color:#3b3229;cursor:pointer;border-radius:10px;min-height:40px}
.lb-chk:hover{background:#e3f5f2}
.lb-chk input{width:22px;height:22px;accent-color:#0f9d8a;flex:0 0 auto}
.lb-info{background:#fff;border-radius:12px;padding:8px 10px;margin-top:8px;line-height:1.6;font-weight:700;font-size:.95rem}
.lb-msg{min-height:1.6em;font-weight:900;margin:8px 0;font-size:1.08rem;text-align:center;color:#3b3229}
.lb-msg.good{color:#2e7d32}.lb-msg.bad{color:#c62828}.lb-msg.warn{color:#e65100}
.lb-task{background:#fff8e1;border:2px solid #ffe082;border-radius:14px;padding:8px 12px;margin:0 auto 8px;max-width:900px;text-align:left;font-weight:800;line-height:1.6}
.lb-task .lb-tno{display:inline-block;background:#ff8f00;color:#fff;border-radius:999px;padding:1px 10px;margin-right:6px}
.lb-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:8px 0}
.lb-row .btn{min-height:48px;font-size:1.02rem}
.lb-seg{display:inline-flex;border:2px solid #b9e3dc;border-radius:999px;overflow:hidden;background:#fff}
.lb-seg button{border:0;background:#fff;padding:8px 14px;font-family:inherit;font-weight:900;color:#0b6e61;cursor:pointer;min-height:42px}
.lb-seg button.on{background:#0f9d8a;color:#fff}
.lb-result{text-align:center;padding:12px}
.lb-result .lb-stars{font-size:2.4rem;letter-spacing:4px;margin:6px 0}
.lb-result .lb-big{font-size:1.35rem;font-weight:900;color:#0b6e61}
.lb-learn{background:#e8f5e9;border:2px solid #a5d6a7;border-radius:14px;padding:8px 12px;margin:8px auto;max-width:640px;text-align:left;font-weight:700;line-height:1.7}
.lb-fs{background:#fffdf8;overflow:auto;padding:14px}
.lb-fs .lb-stage svg{max-height:calc(100vh - 200px)}
.lb-menu h4{margin:12px 0 4px;color:#0b6e61}
`;
    document.head.appendChild(st);
  }

  // ════════════════════════════════════════════════════════════════════
  //  星星（借用益智挑戰的紀錄）
  // ════════════════════════════════════════════════════════════════════
  // v3.157.0：以前在這台裝置的最好成績（打開網頁時記一次），補差額用；沒有紀錄就當作已經拿滿
  let oldBest = {}; try { oldBest = JSON.parse(localStorage.getItem('puppy_lab_best') || '{}') || {}; } catch (e) { /* 忽略 */ }
  const PZ = () => (window.PuppyPuzzle && window.PuppyPuzzle._t) || null;
  function grant(lv, sec, moves) {
    const P = PZ();
    if (!P) return { stars: 0, xp: 0, note: '', newBest: false };
    const zh = LABS.find(x => x.id === sel && x.home === 'zh'), first = !wins(lv.id);   // v3.99.0：國語教室過關＝扭蛋能量
    const r = P.reward(lv, sec, moves, 'best', oldBest[lv.id]);   // v3.57.0：題目固定，只有第一次過關給星星；v3.157.0：之後拿更多顆可以補差額
    api.save();
    if (r.stars > 0 || r.xp > 0) {
      const L = LABS.find(x => x.id === sel);   // v3.52.0：今天紀錄用的完整路徑
      api.award(r.xp, r.stars, 'puzzle', `${host ? host.label : '互動實驗室'}：${lv.name}`, `${host ? host.label : '互動實驗室'}／${L ? L.name : '實驗室'}／${lv.name}`);
    }
    else if (api.petSay) api.petSay(`🎉 ${lv.name}過關！`);
    if (r.note) r.note = r.note.replace('益智挑戰的經驗值', '益智挑戰＋實驗室的經驗值');
    try { if (window.PuppyCurl && host && host.label === '數學教室') window.PuppyCurl.learn('lab:' + lv.id); } catch (e) { /* 忽略 */ }   // v3.148.0：🥌 冰壺大師
    try { if (window.PuppyPlaytime) { const L2 = LABS.find(x => x.id === sel); window.PuppyPlaytime.earn('lab:' + lv.id, `${host ? host.label : '實驗室'}：${lv.name}`, { gr: L2 && L2.gr }); } } catch (e) { /* 忽略 */ }   // v3.39.0：⏰ 益智遊戲時間；v3.55.0：gr＝這個實驗室約幾年級
    if (zh && window.PuppyGacha) { try { r.gacha = window.PuppyGacha.onPass(lv.id, first, lv.stars); } catch (e) { /* 扭蛋出錯不影響過關 */ } }
    return r;
  }
  function dayLeft(lv) {
    const P = PZ(); if (!P) return 0;
    const d = P.today();
    const sb = P.data().sb[lv.id];
    return Math.max(sb > 0 && sb < 3 ? 1 : 0, lv.per - ((d.wins && d.wins[lv.id]) || 0));
  }
  function wins(id) { const P = PZ(); return P ? (P.data().wins[id] || 0) : 0; }
  function best(id) { const P = PZ(); return P ? (P.data().best[id] || 0) : 0; }

  // ════════════════════════════════════════════════════════════════════
  //  共用工具列（回選單、實驗室切換、重置、音效、全螢幕）
  // ════════════════════════════════════════════════════════════════════
  // v3.105.0：整個網頁平常就是全螢幕，這裡只看「這一塊有沒有自己放到最大」，離開時才不會連整頁的全螢幕一起關掉
  const isFs = () => { const f = document.fullscreenElement || document.webkitFullscreenElement; return !!f && f === pane; };
  function toggleFs() {
    try {
      if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (pane.requestFullscreen || pane.webkitRequestFullscreen).call(pane);
    } catch (e) { /* 忽略 */ }
  }
  function onFsChange() {
    if (!pane) return;
    pane.classList.toggle('lb-fs', isFs());
    const b = pane.querySelector('#lbFs'); if (b) b.textContent = isFs() ? '↙ 縮回來' : '⛶ 放到最大';
  }
  function snd(k) { if (!mute && window.PuppyFx) window.PuppyFx.tone(k); }
  function switcherHtml() {
    if (host) return '';
    const list = LABS.filter(l => modOf(l.id) && inHall(l));
    return `<select id="lbSwitch" title="切換實驗室" aria-label="切換實驗室">${list.map(l => `<option value="${l.id}"${l.id === sel ? ' selected' : ''}>${l.ico} ${esc(l.name)}</option>`).join('')}</select>`;
  }
  // opts.reset：有「重置」按鈕
  function bar(title, opts) {
    opts = opts || {};
    const fsOk = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
    return `<div class="lb-bar"><button class="btn btn-soft pz-quit" id="lbBack">${esc(backLabel())}</button>
      <b class="lb-title">${title}</b>
      ${switcherHtml()}
      ${opts.reset ? '<button class="btn btn-soft" id="lbReset" title="全部重來">🔄 重置</button>' : ''}
      <button class="btn btn-soft" id="lbSnd" title="音效開關">${mute ? '🔇 音效關' : '🔊 音效開'}</button>
      ${fsOk ? `<button class="btn btn-soft" id="lbFs">${isFs() ? '↙ 縮回來' : '⛶ 放到最大'}</button>` : ''}</div>`;
  }
  // h.back：按回選單；h.reset：按重置
  function bindBar(h) {
    h = h || {};
    const $ = s => pane.querySelector(s);
    const b = $('#lbBack'); if (b) b.addEventListener('click', () => { snd('tap'); if (h.back) h.back(); else leaveSub(); });
    const r = $('#lbReset'); if (r && h.reset) r.addEventListener('click', () => { snd('undo'); h.reset(); });
    const s = $('#lbSnd'); if (s) s.addEventListener('click', () => { mute = !mute; try { localStorage.setItem('puppy_lab_mute', mute ? '1' : '0'); } catch (e) { /* 忽略 */ } s.textContent = mute ? '🔇 音效關' : '🔊 音效開'; snd('tap'); });
    const f = $('#lbFs'); if (f) f.addEventListener('click', toggleFs);
    const w = $('#lbSwitch'); if (w) w.addEventListener('change', () => switchLab(w.value));
  }
  function backLabel() { const l = BY[sel]; return l ? `🏠 回${shortOf(l)}選單` : '🏠 回實驗室大廳'; }
  // 螢幕座標 → SVG 座標
  function svgPt(svg, ev) {
    const p = svg.createSVGPoint();
    const t = ev.touches && ev.touches[0] ? ev.touches[0] : (ev.changedTouches && ev.changedTouches[0]) || ev;
    p.x = t.clientX; p.y = t.clientY;
    const m = svg.getScreenCTM();
    return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  }
  // 勾選框
  function chk(id, label, on) { return `<label class="lb-chk"><input type="checkbox" data-opt="${id}"${on ? ' checked' : ''}><span>${label}</span></label>`; }
  // 星星：試幾次
  const triesStars = n => n <= 1 ? 3 : n === 2 ? 2 : 1;
  function resultHtml(o) {
    // o：{ title, stars, r（grant 結果）, learn（學到什麼）, next（下一關名稱或空） }
    const r = o.r || {};
    return `<div class="lb-result">
      <div class="lb-big">🎉 ${esc(o.title)} 過關！</div>
      <div class="lb-stars">${'⭐'.repeat(o.stars)}${'☆'.repeat(3 - o.stars)}</div>
      <div>${r.stars ? `獲得 ⭐ ${r.stars}　✨ ${r.xp} XP` : esc(r.note || '今天的獎勵已經拿過了，明天再來！')}</div>
      ${r.stars && r.note ? `<div class="section-sub">${esc(r.note)}</div>` : ''}
      ${o.learn ? `<div class="lb-learn">📘 ${o.learn}</div>` : ''}${r.gacha ? window.PuppyGacha.passHtml(r.gacha) : ''}
      <div class="pz-result-btns lb-row"><button class="btn btn-soft" id="lbAgain">🔁 再玩一次</button><button class="btn btn-soft pz-quit" id="lbMenu">${esc(backLabel())}</button>${o.next ? `<button class="btn btn-orange" id="lbNext">下一關：${esc(o.next)} ▶</button>` : ''}</div></div>`;
  }

  // ════════════════════════════════════════════════════════════════════
  //  畫面
  // ════════════════════════════════════════════════════════════════════
  function labProgress(l) {
    const m = modOf(l.id);
    if (!m || !m.LEVELS) return '';
    const done = m.LEVELS.filter(lv => wins(lv.id) > 0).length;
    return `🏆 任務 ${done}／${m.LEVELS.length} 完成`;
  }
  function hallHtml() {
    return `<div class="card-box">
      <div class="lb-hall-head"><h2>🔬 科學實驗室大廳</h2><span class="section-sub" style="margin:0">動手拖一拖、轉一轉，看看會發生什麼事！</span></div>
      <p class="section-sub">每個實驗室都有<b>🧪 自由實驗</b>（沒有時間和分數壓力，老師上課示範也好用）和<b>🏆 任務挑戰</b>（過關拿星星，每關每天可以領一次）。右邊的勾選框可以打開「科學小提示」。</p>
      <div class="lb-cards">${LABS.filter(inHall).map(l => {
        const ready = !!modOf(l.id);
        return `<button class="lb-card${ready ? '' : ' soon'}" data-lab="${l.id}" style="--lc:${l.color};--lcl:${l.color}22"${ready ? '' : ' disabled'}>
          ${ready ? '' : '<span class="lb-soon">🚧 即將開放</span>'}
          <span class="lb-ico">${l.ico}</span><b>${esc(l.name)}</b><span class="lb-grade">${esc(l.grade)}</span>
          <small>${esc(l.sub)}</small>${ready ? `<span class="lb-prog">${labProgress(l)}</span>` : ''}</button>`;
      }).join('')}${EXT.map(x => `<a class="lb-card lb-ext" href="${x.url}" target="_blank" rel="noopener" data-ext="1" style="--lc:${x.color};--lcl:${x.color}22">
          <span class="lb-ico">${x.ico}</span><b>${esc(x.name)}</b><span class="lb-grade">${esc(x.grade)}</span><small>${esc(x.sub)}</small></a>`).join('')}</div></div>`;
  }
  function menuHtml() {
    const l = BY[sel];
    return `<div class="card-box lb-menu">
      <div class="lb-bar"><button class="btn btn-soft pz-quit" id="lbHall">${host ? '🏠 回' + host.label : '🏠 回實驗室大廳'}</button><b class="lb-title">${l.ico} ${esc(l.name)}</b>${switcherHtml()}</div>
      <div id="lbSubHome"></div></div>`;
  }
  function render() {
    if (!pane) return;
    injectCss();
    document.body.classList.toggle('pz-playing', view === 'sub' && !!sub);
    if (view === 'sub' && sub) { sub.render(); focus(); return; }
    if (view === 'menu' && sel && modOf(sel)) {
      pane.innerHTML = menuHtml();
      pane.querySelector('#lbHall').addEventListener('click', () => { snd('tap'); if (host) { leaveHost(true); return; } view = 'hall'; sel = null; render(); });
      const w = pane.querySelector('#lbSwitch'); if (w) w.addEventListener('change', () => switchLab(w.value));
      modOf(sel).home(pane.querySelector('#lbSubHome'));
    } else {
      view = 'hall'; sel = null;
      pane.innerHTML = hallHtml();
      pane.querySelectorAll('[data-lab]').forEach(b => b.addEventListener('click', () => {
        if (!modOf(b.dataset.lab)) return;
        snd('tap'); openLab(b.dataset.lab);
      }));
    }
    focus();
  }
  function openLab(id) {
    sel = id; view = 'menu'; sub = null;
    try { localStorage.setItem('puppy_lab_sel', id); } catch (e) { /* 忽略 */ }
    render();
    try { if (pane.getBoundingClientRect().top < 0) pane.scrollIntoView({ block: 'start' }); } catch (e) { /* 忽略 */ }
  }
  function switchLab(id) {
    if (sub && sub.hide) { try { sub.hide(); } catch (e) { /* 忽略 */ } }
    if (sub && sub.leave) { try { sub.leave(); } catch (e) { /* 忽略 */ } }
    openLab(id);
  }
  function leaveSub() {
    if (isFs()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* 忽略 */ } }
    ctx.back();
  }
  // v3.45.0：在別的分頁（例如數學教室）打開某個實驗室；back：按「回數學教室」時呼叫
  function openIn(el, id, back, label) {
    if (!el || !modOf(id)) return false;
    if (sub && sub.leave) { try { sub.leave(); } catch (e) { /* 忽略 */ } }
    host = { el, back, label: label || '數學教室' };
    pane = el; sel = id; view = 'menu'; sub = null;
    render();
    return true;
  }
  function leaveHost(goBack) {
    if (!host) return;
    const h = host;
    if (sub && sub.hide) { try { sub.hide(); } catch (e) { /* 忽略 */ } }
    if (sub && sub.leave) { try { sub.leave(); } catch (e) { /* 忽略 */ } }
    host = null; pane = labPane; sub = null; view = 'hall'; sel = null;
    document.body.classList.remove('pz-playing');
    if (goBack && h.back) h.back();
  }
  function focus() { try { if (api && api.focus) api.focus(); } catch (e) { /* 忽略 */ } }

  const ctx = {
    get pane() { return pane; },
    get backLabel() { return backLabel(); },
    host: () => api,   // 要自己存紀錄的模組（例如閱讀評量）用：getState、save、award
    esc, fmtTime, grant, dayLeft, wins, best, bar, bindBar, snd, svgPt, chk, triesStars, resultHtml, isFs,
    get mute() { return mute; },
    enter(mod, id) {
      if (id) { const P = PZ(); if (P && P.tryLv) P.tryLv(id); }   // v3.78.0：記這個任務開始幾次（算卡關）
      sub = mod; view = 'sub';
      document.body.classList.add('pz-playing');
      try { if (pane.getBoundingClientRect().top < 0) pane.scrollIntoView({ block: 'start' }); } catch (e) { /* 忽略 */ }
    },
    back() {
      if (sub && sub.leave) { try { sub.leave(); } catch (e) { /* 忽略 */ } }
      sub = null; view = sel ? 'menu' : 'hall'; render();
    },
    focus,
    petSay(msg) { try { if (api && api.petSay) api.petSay(msg); } catch (e) { /* 忽略 */ } },
    confetti(el) { try { if (window.PuppyFx) window.PuppyFx.confetti(el || pane); } catch (e) { /* 忽略 */ } }
  };

  window.PuppyLab = {
    LABS,
    ctx,
    isPlaying() { return view === 'sub' && !!sub && !!sub.isPlaying && !!sub.isPlaying(); },
    mount(el, hooks) {
      pane = el; labPane = el; api = hooks;
      injectCss();
      LABS.forEach(l => { const m = modOf(l.id); if (m && m.attach) m.attach(ctx); });
      document.addEventListener('fullscreenchange', onFsChange);
      document.addEventListener('webkitfullscreenchange', onFsChange);
    },
    show() { if (host) leaveHost(false); render(); },
    openIn, leaveHost, resume: render,
    hostedIn: el => !!host && host.el === el,
    hide() { if (sub && sub.hide) sub.hide(); document.body.classList.remove('pz-playing'); },
    EXT,
    _t: { open: openLab, view: () => view, sel: () => sel, sub: () => sub, hall: () => { if (sub && sub.leave) sub.leave(); sub = null; view = 'hall'; sel = null; render(); } }
  };
})();
