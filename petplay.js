// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— v3.15.0「🐾 寵物互動」
// 照電腦版右鍵面板的「寵物互動」區：使用道具、指令把戲、餵飯、丟皮球、收玩具、變裝配件、洗澡、毛色、大小、寵物靜音。
// 放在左邊「百寶箱」的第一個分頁。花星星、親密度解鎖的規則都沿用 app.js（useItem、doTrick、DOG_ACC、PETS）。
(function () {
  'use strict';

  // 大小：和電腦版 SIZES 同比例（中＝網頁原本的 1.05）
  const SIZES = [['小', 0.8], ['中', 1.05], ['大', 1.4], ['特大', 1.75]];

  // v3.144.0（老師 12-29）：累積賺滿 FIT_STARS 顆星星，就可以自己調大小（最大 2 倍）和胖瘦。百分比，100＝原本
  //   存在 settings.pet_fit = { s: 大小, w: 胖瘦 }；s 沒有值＝用上面的小、中、大、特大
  const FIT_STARS = 500, BASE = 1.05;
  const FIT = { s: ['大小', 60, 200], w: ['胖瘦', 70, 140] };

  let api = null;
  let sub = '';   // '' 主畫面；props 道具；acc 配件；coat 毛色；size 大小

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const st = () => api.getState();
  const pi = () => window.PuppyInteractive;

  function sizeName() {
    const s = st().settings.pet_size;
    return SIZES.some(r => r[0] === s) ? s : '中';
  }
  // 累積賺到的星星（花掉的也算），和立牌解鎖一樣看 stars_earned；舊存檔沒有這個數字時看手上的
  const earned = () => Math.max((st().totals && st().totals.stars_earned) || 0, st().stars || 0);
  const fitOpen = () => !!(st().vip && st().vip.on) || earned() >= FIT_STARS;
  function fitOf(k) {
    const f = st().settings.pet_fit, v = fitOpen() && f && typeof f === 'object' ? Math.round(+f[k]) : 0;
    if (v) return Math.min(FIT[k][2], Math.max(FIT[k][1], v));
    return k === 's' ? Math.round(SIZES.find(r => r[0] === sizeName())[1] / BASE * 100) : 100;
  }
  const customSize = () => { const f = st().settings.pet_fit; return fitOpen() && !!(f && +f.s); };
  function setFit(k, v, save) {
    if (!fitOpen() || !FIT[k]) return;
    const s = st().settings;
    if (!s.pet_fit || typeof s.pet_fit !== 'object' || Array.isArray(s.pet_fit)) s.pet_fit = {};
    s.pet_fit[k] = Math.min(FIT[k][2], Math.max(FIT[k][1], Math.round(+v) || 100));
    if (save) api.save();
    apply();
    paintFit();
    aside();
  }
  function aside() {
    const b = document.querySelector('.pp-fit'), q = b && b.getBoundingClientRect();
    if (q && q.width && pi() && pi().stepAside) pi().stepAside(q.left, q.right);
  }
  // 只改數字和拉桿，不重畫整個百寶箱（拉到一半重畫會斷掉）
  function paintFit() {
    Object.keys(FIT).forEach(k => {
      const r = document.querySelector(`[data-ppfit="${k}"]`), n = document.querySelector(`[data-ppnum="${k}"]`), v = fitOf(k);
      if (r) r.value = v;
      if (n) n.textContent = v + '%';
    });
    document.querySelectorAll('[data-pp^="size:"]').forEach(b => {
      const on = !customSize() && b.dataset.pp === 'size:' + sizeName();
      b.classList.toggle('pp-on', on);
      if (on) b.setAttribute('aria-pressed', 'true'); else b.removeAttribute('aria-pressed');
      const sm = b.querySelector('small');
      if (sm && !on) sm.remove(); else if (!sm && on) b.insertAdjacentHTML('beforeend', '<small>✓ 目前</small>');
    });
  }
  function fitBox() {
    if (!fitOpen()) {
      const n = earned();
      return `<div class="pp-fit pp-fit-lock"><b>🔒 自己調大小和胖瘦</b><span>累積賺到 ${FIT_STARS} 顆星星就開放，花掉的也算。</span>
        <div class="pp-fit-bar"><i style="width:${Math.min(100, n / FIT_STARS * 100)}%"></i></div><span>現在 ${n} 顆，還差 ${FIT_STARS - n} 顆，加油！</span></div>`;
    }
    const row = (k, a, b) => `<div class="pp-fit-row"><label for="ppFit_${k}">${FIT[k][0]} <b data-ppnum="${k}">${fitOf(k)}%</b></label>
      <div class="pp-fit-ctl"><button type="button" class="chip-btn" data-pp="fit:${k}:-5" aria-label="${a}一點">－</button>
      <input type="range" id="ppFit_${k}" data-ppfit="${k}" min="${FIT[k][1]}" max="${FIT[k][2]}" step="5" value="${fitOf(k)}">
      <button type="button" class="chip-btn" data-pp="fit:${k}:5" aria-label="${b}一點">＋</button></div>
      <div class="pp-fit-ends"><span>${a}</span><span>${b}</span></div></div>`;
    return `<div class="pp-fit"><b>✨ 自己調</b>${row('s', '小', '大')}${row('w', '瘦', '胖')}
      <button type="button" class="chip-btn pp-fit-reset" data-pp="fit:reset">↺ 變回原本的樣子</button></div>`;
  }
  function muted() { return !!st().settings.pet_mute; }

  // 存檔裡的大小、靜音套用到狗狗身上（開網頁時、匯入紀錄後都要叫一次）
  function apply() {
    if (!api) return;
    window.PUPPY_SOUND_OFF = muted();
    const row = SIZES.find(r => r[0] === sizeName());
    if (pi() && pi().setScale) pi().setScale(customSize() ? BASE * fitOf('s') / 100 : row[1]);
    if (pi() && pi().setFat) pi().setFat(fitOf('w') / 100);
    if (api.redraw) api.redraw();   // 左邊那一隻也跟著變胖變瘦
  }

  function tile(id, icon, name, extra = '', on = false) {
    return `<button class="chip-btn pp-tile ${on ? 'pp-on' : ''}" data-pp="${id}" ${on ? 'aria-pressed="true"' : ''}>${icon} ${esc(name)}${extra ? `<small>${extra}</small>` : ''}</button>`;
  }
  function back() { return '<button class="chip-btn pp-back" data-pp="back">↩ 返回</button>'; }

  function grid() {
    const s = st();
    const stars = s.stars || 0;
    const I = api.ITEMS;
    const vip = !!(s.vip && s.vip.on), free = k => (vip ? 1 : window.PuppyGift ? window.PuppyGift.inv(k) : 0);   // v3.44.0：禮物盒的免費道具
    const price = k => (vip ? '👑 免費' : free(k) ? `🎁 免費×${free(k)}` : `⭐ ${I[k][2]}`);
    if (sub === 'props') {
      return back() + Object.keys(I).map(k => {
        const [icon, name, cost] = I[k];
        return `<button class="chip-btn ${!free(k) && stars < cost ? 'chip-poor' : ''}" data-pp="item:${k}">${icon} ${esc(name)}<small>${price(k)}</small></button>`;
      }).join('');
    }
    if (sub === 'acc') {
      // v3.22.0：衣櫃（頭上／臉上／脖子各一樣），按鈕和圖鑑共用 app.js 的 wearButtons
      if (api.wearButtons && window.PuppyWear) {
        return back() + window.PuppyWear.SLOTS.map(([slot, label]) =>
          `<div class="pp-wr-row"><b>${label}</b></div>` + api.wearButtons(slot, 'data-pp', 'pp-tile', 'acc:')).join('');
      }
      return back();
    }
    if (sub === 'coat') {
      const cur = s.pets.current;
      // v3.47.0：QQ龍也在這裡換（毛色＝換夥伴）；v3.50.0：虎斑喵、麻糬龍也是
      const c3d = api.C3D_PIDS || [api.QQ_PID];
      return back() + api.PETS.filter(p => p[0].startsWith('dog:') || c3d.includes(p[0])).map(p => {
        const name = p[0].slice(4);
        const col = c3d.includes(p[0]) ? ((api.c3dColor && api.c3dColor(p[0])) || (p[0] === api.QQ_PID && api.qqColor && api.qqColor()) || '#0F766E') : (api.DOG_COAT[name] || ['#ccc'])[0];
        const dot = `<span class="pp-dot" style="background:${col}"></span>`;
        return api.isPetUnlocked(p[0])
          ? `<button class="chip-btn pp-tile ${cur === p[0] ? 'pp-on' : ''}" data-pp="coat:${esc(p[0])}">${dot} ${esc(p[2])}${cur === p[0] ? '<small>✓ 目前</small>' : ''}</button>`
          : `<button class="chip-btn chip-locked" data-pp="coat:${esc(p[0])}">🔒 ${esc(p[2])}<small>還沒解鎖</small></button>`;
      }).join('');
    }
    if (sub === 'size') {
      const cur = customSize() ? '' : sizeName();
      return back() + SIZES.map(([n]) => tile('size:' + n, '🐕', n, cur === n ? '✓ 目前' : '', cur === n)).join('') + fitBox();
    }
    return [
      tile('props', '🎒', '使用道具'),
      tile('tricks', '🎪', '指令把戲'),
      tile('item:bowl', '🥣', '餵飯', price('bowl')),
      tile('item:ball', '⚽', '丟皮球', price('ball')),
      tile('tidy', '🧹', '收玩具'),
      tile('acc', '🎀', '變裝配件'),
      tile('item:bath', '🛁', '洗澡', price('bath')),
      tile('coat', '🎨', '毛色'),
      tile('size', '📏', fitOpen() ? '大小胖瘦' : '大小', customSize() ? fitOf('s') + '%' : sizeName()),
      tile('mute', '🔇', '寵物靜音', muted() ? '開著' : '', muted())
    ].join('');
  }

  function tip() {
    if (sub === 'props') return '用學習賺到的星星換道具。吃飽了才有力氣玩和表演。';
    if (sub === 'acc') return '頭上、臉上、脖子可以各戴一樣。原本 4 樣看親密度，其他用星星買一次永久擁有；聖誕、新年禮物節日期間學習就能免費領。';
    if (sub === 'coat') return '毛色就是換夥伴（狗狗、🐲 QQ龍、🐱 虎斑喵、🍡 麻糬龍），親密度都會保留。還沒解鎖的可以到「寵物圖鑑」看條件；3D 夥伴的顏色和造型在「寵物圖鑑」下面的造型室換。';
    if (sub === 'size') return '大小會改變在畫面上走動的夥伴；胖瘦連左邊這一隻也會變。按「角落守候」時最大只到原本的大小，不擋到畫面。';
    return '跟電腦版一樣的寵物互動。餵飯、丟皮球、洗澡要用星星；收玩具、毛色、大小、靜音都免費。';
  }

  function say(m, mood) { api.petSay(m, mood || 'normal'); }

  // 回傳 true＝要重畫百寶箱
  function click(id) {
    if (!api || !id) return false;
    const s = st();
    if (id === 'back') { sub = ''; return true; }
    if (id === 'props' || id === 'acc' || id === 'coat' || id === 'size') { sub = id; if (id === 'size') setTimeout(aside, 60); return true; }
    if (id === 'tricks') { sub = ''; api.setPlayTab('trick'); return false; }
    if (id.startsWith('item:')) { api.useItem(id.slice(5)); return true; }
    if (id === 'tidy') {
      const n = pi() && pi().clearToys ? pi().clearToys() : 0;
      say(n ? '🧹 玩具都收好了，地上乾乾淨淨！' : '🧹 地上沒有玩具，已經很整齊了！');
      return false;
    }
    if (id === 'mute') {
      s.settings.pet_mute = !muted();
      api.save();
      apply();
      say(muted() ? '🔇 我戴上口罩，安安靜靜陪你～' : '🔊 汪！我又可以出聲音了！');
      return true;
    }
    if (id.startsWith('size:')) {
      const n = id.slice(5);
      if (!SIZES.some(r => r[0] === n)) return false;
      s.settings.pet_size = n;
      if (s.settings.pet_fit) delete s.settings.pet_fit.s;   // 選了固定的大小，就不用自己調的（胖瘦留著）
      api.save();
      apply();
      say(`📏 我變成「${n}」號了！`, 'happy');
      return true;
    }
    if (id === 'fit:reset') {
      if (!fitOpen()) return false;
      delete s.settings.pet_fit;
      s.settings.pet_size = '中';
      api.save();
      apply();
      say('📏 我變回原本的樣子了！', 'happy');
      return true;
    }
    if (id.startsWith('fit:')) {
      const [, k, d] = id.split(':');
      if (FIT[k]) setFit(k, fitOf(k) + (+d || 0), true);
      return false;
    }
    if (id.startsWith('acc:')) {
      // v3.22.0：交給 app.js 的衣櫃處理（買、領、戴、拿下）
      if (!api.wearAction) return false;
      const changed = api.wearAction(id.slice(4), () => api.save());
      if (changed) api.save();
      return changed;
    }
    if (id.startsWith('coat:')) {
      const pid = id.slice(5);
      const row = api.PETS.find(p => p[0] === pid);
      if (!row) return false;
      if (!api.isPetUnlocked(pid)) {
        say(`🔒 ${row[2]}還沒解鎖。條件：${row[5]}`);
        return false;
      }
      s.pets.current = pid;
      api.save();
      say(`${row[1]} 我是${row[2]}！一起開心地學習吧！`, 'happy');
      if (pi() && pi().react) pi().react('pat');
      return true;
    }
    return false;
  }

  function addStyle() {
    if (document.getElementById('petplayStyle')) return;
    const el = document.createElement('style');
    el.id = 'petplayStyle';
    el.textContent = `
      .pp-on { border-color: #e5679a !important; box-shadow: 0 0 0 2px #fdeef4 inset; background: #fff5f9 !important; }
      .pp-back { background: #f1f2f6 !important; }
      .pp-wr-row { flex-basis: 100%; width: 100%; font-size: .85rem; color: #8a6d5a; margin-top: 4px; }
      .pp-fit { grid-column: 1 / -1; flex-basis: 100%; width: 100%; box-sizing: border-box; display: flex; flex-direction: column; gap: 6px; margin-top: 6px; padding: 10px; border: 2px solid #f0d9c4; border-radius: 14px; background: #fffdf8; font-size: .9rem; color: #4a3b32; }
      .pp-fit-row label { display: flex; justify-content: space-between; font-weight: 700; }
      .pp-fit-ctl { display: flex; align-items: center; gap: 6px; }
      .pp-fit-ctl .chip-btn { flex: 0 0 46px; width: 46px; padding: 0; font-size: 1.2rem; }
      .pp-fit-ctl input { flex: 1 1 0; min-width: 0; height: 46px; margin: 0; touch-action: none; -webkit-appearance: none; appearance: none; background: linear-gradient(#e6dbd0, #e6dbd0) center / 100% 8px no-repeat; }
      .pp-fit-ctl input::-webkit-slider-thumb { -webkit-appearance: none; width: 26px; height: 26px; border-radius: 50%; background: #e5679a; border: 3px solid #fff; box-shadow: 0 1px 4px rgba(0,0,0,.35); }
      .pp-fit-ctl input::-moz-range-thumb { width: 20px; height: 20px; border-radius: 50%; background: #e5679a; border: 3px solid #fff; }
      .pp-fit-ends { display: flex; justify-content: space-between; padding: 0 54px; font-size: .8rem; color: #8a6d5a; }
      .pp-fit-reset { width: 100%; }
      .pp-fit-lock { background: #f5efe8; border-style: dashed; }
      .pp-fit-bar { height: 10px; border-radius: 5px; background: #e6dbd0; overflow: hidden; }
      .pp-fit-bar i { display: block; height: 100%; background: #e5679a; }
      .pp-dot { display: inline-block; width: .9em; height: .9em; border-radius: 50%; border: 1px solid rgba(0,0,0,.25); vertical-align: -1px; }`;
    document.head.appendChild(el);
  }

  // 拉桿：拉的時候馬上變，放開才存檔
  function onRange(ev) {
    const k = ev.target && ev.target.dataset && ev.target.dataset.ppfit;
    if (api && k) setFit(k, ev.target.value, ev.type === 'change');
  }
  document.addEventListener('input', onRange);
  document.addEventListener('change', onRange);

  window.PuppyPetPlay = {
    mount(a) { api = a; addStyle(); apply(); },
    fat: () => (api ? fitOf('w') / 100 : 1),
    FIT_STARS,
    apply,
    grid,
    tip,
    click,
    reset() { sub = ''; },
    SIZES
  };
})();
