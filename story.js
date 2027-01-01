// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 📖 狗狗冒險故事（v3.43.0）
// 老師 2026-12-01：「每天解鎖一章的狗狗冒險故事」
// 規則：
//   ‧ 今天完成任何一項學習（有拿到經驗值），就能打開下一章；一天最多一章（不能一口氣看完）。
//   ‧ 漏掉的日子不會累積，隔天一樣接著下一章。看過的章節隨時可以重看。
//   ‧ 每章約 1 分鐘：5～6 頁大圖（表情符號）＋一兩句話，最後留一個「明天會怎樣」。有些章節有按鈕直接去練相關的功能。
// 紀錄：state.story = { got: { 章號: 解鎖日期 }, told: 今天提醒過的日期 }（雲端合併：日期取晚的、章節聯集）
// 故事是 Claude 原創，主角是「汪汪」和你。
(function () {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function todayStr() { const d = new Date(); const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }

  // [標題, [[畫面, 文字], …], 明天的預告, 去練習按鈕（可省略）{ label, go }]
  // go：分頁名稱（english、typing、math、puzzle、lab、checkin），或 kit:pv／kit:ck／kit:fr（數學教具箱）、mood（心情小站）
  const CHAPTERS = [
    ['神秘的破地圖', [
      ['🏡🐶⛏️', '一個晴朗的早上，汪汪在院子裡挖呀挖，想把最愛的骨頭藏起來。'],
      ['📜❓🐶', '咚！爪子碰到一個硬硬的東西。挖出來一看，是一張捲起來的舊地圖，邊邊都破了。'],
      ['🗺️✨✨✨', '地圖上畫著 7 個灰灰的星星記號。汪汪一碰，第一顆星星竟然「叮」一聲亮了起來！'],
      ['🦉📖', '樹上的貓頭鷹博士推推眼鏡：「這是『星光地圖』！把 7 塊星光碎片找回來，就能看見地圖最後的寶藏。」'],
      ['🐶🤝🧒', '汪汪轉頭看著你：「汪！我們一起去冒險好不好？你學到的本領，一定能幫上忙！」']
    ], '亮起來的第一顆星星，指向村子中間那座「會唱歌的鐘塔」……可是，鐘塔怎麼安安靜靜的？'],

    ['不會唱歌的鐘塔', [
      ['🏛️🕰️😴', '鐘塔每到整點都會「噹～噹～」地唱歌，可是今天，兩根指針都歪倒在一邊，一動也不動。'],
      ['🐔🐷🐑💦', '村民們急得團團轉：「麵包店不知道幾點開門，小羊上學也遲到了！」'],
      ['🦉📏', '貓頭鷹博士說：「長長的是分針，轉一圈是 60 分鐘；短短的是時針，告訴我們是幾點。」'],
      ['🐶🕒', '汪汪用鼻子把長針推到 6，再把短針推到 3 和 4 的中間。「現在是 3 點半！」'],
      ['🔔🎶✨', '噹～噹～！鐘塔開心地唱起歌來，鐘擺裡掉出一塊亮晶晶的「星光碎片」！']
    ], '碎片的光照向街角的麵包店，飄出好香好香的味道……店裡好像有人在吵架？', { label: '🕒 去玩會轉的時鐘', go: 'kit:ck' }],

    ['麵包店的披薩吵架事件', [
      ['🍕🐱🐭', '麵包店的小貓和小老鼠在吵架：「你的比較多！」「才沒有，你的才多！」'],
      ['🍕✂️', '原來小貓的披薩切成 4 塊，拿了 1 塊；小老鼠的披薩切成 8 塊，拿了 2 塊。'],
      ['🐶🤔', '汪汪把兩塊披薩疊在一起比一比……咦，一樣大耶！'],
      ['🦉💡', '貓頭鷹博士說：「1/4 和 2/8 一樣大！切得越細，就要拿越多塊，才會一樣多。」'],
      ['🐱🐭🤗', '兩個好朋友笑了，一起分享披薩。烤箱裡「叮！」跳出了第二塊星光碎片！']
    ], '地圖上第三顆星星，在山坡上一座用積木蓋成的城堡旁邊閃呀閃。', { label: '🍫 去玩分數條', go: 'kit:fr' }],

    ['積木城堡的密碼門', [
      ['🏰🧱🔒', '積木城堡的大門鎖住了。門上寫著：「放進 245 個積木，門就會打開。」'],
      ['🧱🧱🧱😵', '可是 245 個小積木，要數到天黑啦！汪汪急得直轉圈。'],
      ['🟦🟩🟧', '守門的機器人說：「10 個小方塊可以換 1 條，10 條可以換 1 片！」'],
      ['🐶🧱', '汪汪放進 2 片、4 條、5 個小方塊——2 個百、4 個十、5 個一，就是 245！'],
      ['🚪✨🎉', '喀啦～大門打開了！城堡最高的塔上，第三塊星光碎片在發光。']
    ], '城堡窗外飛來一隻五顏六色的鸚鵡，牠嘴裡說的話，汪汪一句也聽不懂……', { label: '🧱 去玩位值積木', go: 'kit:pv' }],

    ['只會說英文的鸚鵡', [
      ['🦜💬', '「Hello! Apple! Banana!」彩色鸚鵡在汪汪頭上飛來飛去。'],
      ['🐶❓', '汪汪歪著頭：「牠在說什麼呀？」'],
      ['🍎🍌', '你指著蘋果說「Apple」，指著香蕉說「Banana」。鸚鵡開心地拍拍翅膀！'],
      ['🦜😊', '鸚鵡說：「Thank you! 我叫可可，我迷路了，回不了家。」原來牠只是想交朋友。'],
      ['🪶✨', '可可送給你們一根羽毛，羽毛裡藏著第四塊星光碎片！']
    ], '可可說，牠的家在一座「石頭會發出聲音」的森林裡……', { label: '🦉 去英語單字闖關', go: 'english' }],

    ['會唱歌的石頭森林', [
      ['🌲🪨🌲', '森林裡排著一顆顆方方的石頭，上面刻著 A、S、D、F……好像一個大大的鍵盤！'],
      ['🐶🎹', '汪汪一腳踩上去：「Do～」石頭唱出聲音了！'],
      ['📜🔤', '樹上的牌子寫著：「按照順序踩出 F、J，森林之門就會打開。」'],
      ['🐾🐾', '汪汪和你把手指放在 F 和 J 上，一步一步，又快又準地踩過去。'],
      ['🌳✨🏠', '森林之門打開了，可可回到家了！大樹送給你們第五塊星光碎片。']
    ], '下一顆星星在一座「怎麼走都會回到原點」的迷宮裡……', { label: '⌨️ 去打字練習', go: 'typing' }],

    ['七塊板子做的橋', [
      ['🌀🧩', '迷宮的出口前面是一條小河，橋斷了，只剩下 7 塊形狀奇怪的板子。'],
      ['🔺🔷🔺', '有大三角形、小三角形、正方形，還有一塊斜斜的平行四邊形。'],
      ['🐶🤔', '汪汪試了好多次：轉一轉、翻一翻……「不要放棄，慢慢想！」你在旁邊幫忙加油。'],
      ['🌉', '拼好了！七塊板子變成一座漂亮的小橋。'],
      ['🌉✨', '走到橋中間，橋墩裡亮起了第六塊星光碎片！']
    ], '只差最後一塊了！可是天黑了，月亮怎麼只剩下細細的一條？', { label: '🧩 去益智挑戰', go: 'puzzle' }],

    ['照亮山洞的鏡子', [
      ['🌙🦉', '晚上，貓頭鷹博士說：「月亮不會發光，是太陽照到它才亮的。今天它只露出一點點亮亮的地方。」'],
      ['🕳️🌑', '最後一顆星星指著一個黑漆漆的山洞，什麼都看不見。'],
      ['🐶🪞', '汪汪找到一面小鏡子：「如果把月光反射進去呢？」'],
      ['🪞➡️🕳️✨', '你們慢慢轉動鏡子，光線「咻」地彎進洞裡，照亮了洞底！'],
      ['💎✨✨✨✨✨✨✨', '第七塊星光碎片找到了！七顆星星在地圖上一起閃閃發亮。']
    ], '地圖突然「啪」地展開，背面出現一條彩虹……可是彩虹橋上，坐著一朵在哭的小烏雲。', { label: '🔬 去實驗室玩光線', go: 'lab' }],

    ['哭泣的小烏雲', [
      ['🌈☁️😢', '彩虹橋斷了一半，一朵小烏雲坐在旁邊，一直下著小雨。'],
      ['🐶☔', '汪汪本來想大叫「走開啦！」，但牠停下來，輕輕地問：「你怎麼了？」'],
      ['☁️💧', '小烏雲說：「大家都討厭下雨，沒有人想跟我玩……」'],
      ['🐶🤗☁️', '汪汪說：「難過的時候說出來，會好一點喔。而且，沒有雨，彩虹也不會出現呀！」'],
      ['☁️🌈😊', '小烏雲破涕為笑，彩虹橋慢慢地接起來了。']
    ], '小烏雲決定跟著汪汪一起去冒險。彩虹橋的另一頭，是一個熱鬧的市集！', { label: '🌈 去心情小站', go: 'mood' }],

    ['熱鬧的星星市集', [
      ['🏪🎪🍡', '市集裡好熱鬧：糖葫蘆、氣球、會轉的風車……'],
      ['🐶🪙', '汪汪口袋裡有 50 元，想買一支 35 元的風車送給小烏雲。'],
      ['🧮🐶', '老闆問：「給我 50 元，要找你多少錢呀？」汪汪在心裡算：35 加 15 等於 50！'],
      ['💰👍', '「找我 15 元！」老闆豎起大拇指：「算得好快！」'],
      ['🎐☁️💨', '小烏雲輕輕一吹，風車轉呀轉，轉出了一陣香香的風。']
    ], '風車吹出的風，把一張紙條吹到汪汪臉上：「今晚有大風雨，記得早點回家！」', { label: '🧮 去數學教室', go: 'math' }],

    ['大風雨的晚上', [
      ['🌧️⚡🏠', '晚上，窗外颳起大風、打起大雷。汪汪縮在被子裡，耳朵都垂下來了。'],
      ['☁️🛌', '小烏雲說：「別怕，我很懂雨。打雷只是天空在大聲說話而已。」'],
      ['🪥📚🛏️', '他們一起刷牙、整理好明天的書包，喝一杯溫溫的牛奶，準時上床睡覺。'],
      ['🐶😴☁️', '有好朋友陪在旁邊，汪汪慢慢睡著了。'],
      ['🌅🐦', '第二天早上，雨停了，天空乾淨得像剛洗過一樣。']
    ], '可是，通往山上的路被一顆好大好大的石頭擋住了……', { label: '✅ 去自我打卡', go: 'checkin' }],

    ['擋路的大石頭', [
      ['🪨🐶😣', '大石頭比汪汪大十倍，汪汪用力推、用力推，石頭一動也不動。'],
      ['🦉🪵', '貓頭鷹博士丟下一根長長的木棒和一塊小石頭：「試試槓桿吧！」'],
      ['🪵⛰️', '把木棒放在小石頭上，一頭塞到大石頭下面，汪汪跳到另一頭的最遠處……'],
      ['🪨⬆️✨', '大石頭竟然被撬起來了！「支點離大石頭越近，就越省力！」'],
      ['🛤️🐶☁️', '路通了！他們繼續往山頂前進。']
    ], '山頂附近有一個好深好黑的洞穴，裡面傳來「嗡嗡嗡」的聲音……', { label: '⚖️ 去實驗室玩槓桿', go: 'lab' }],

    ['黑漆漆的電燈洞', [
      ['🕳️💡❓', '洞穴裡有一顆大燈泡，旁邊散落著電線和電池，可是燈泡不亮。'],
      ['🐶🔋', '汪汪把電線接到電池的一頭、再接到燈泡……還是不亮。'],
      ['🦉🔁', '貓頭鷹博士說：「電要走一整圈回到電池，才會亮喔，這叫做『通路』！」'],
      ['🔋➡️💡➡️🔋', '你把最後一條電線接回電池的另一頭——'],
      ['💡✨🦇', '燈亮了！洞穴裡的小蝙蝠們開心地飛出來，幫他們指出通往山頂的路。']
    ], '山頂上有一棵光禿禿的大樹，樹幹上有七個小小的洞，形狀就像……星星？', { label: '💡 去實驗室玩電路', go: 'lab' }],

    ['星光樹開花了', [
      ['🌳⭐', '汪汪把七塊星光碎片，一塊一塊放進樹幹上的星星洞裡。'],
      ['🌳✨✨✨', '大樹發出溫暖的光，長出綠葉，開出了滿滿的花！'],
      ['🌸🦉🦜🐱🐭☁️', '一路上認識的朋友都來了：貓頭鷹博士、鸚鵡可可、小貓、小老鼠、小烏雲……'],
      ['🐶💬', '汪汪說：「我知道寶藏是什麼了！是我們一路學到的本領，還有一起冒險的好朋友！」'],
      ['🐶❤️🧒', '汪汪靠著你：「謝謝你每天陪我學習。明天，我們還要一起變得更厲害喔！」']
    ], '這時候，地圖背面又悄悄亮起一顆新的星星……（第一部完，新的冒險準備中！）']
  ];

  let H = null, ov = null, cur = 0, page = 0;

  function data() {
    const st = H.getState();
    if (!st.story || typeof st.story !== 'object' || Array.isArray(st.story)) st.story = {};
    if (!st.story.got || typeof st.story.got !== 'object' || Array.isArray(st.story.got)) st.story.got = {};
    return st.story;
  }
  // 已經解鎖幾章（照章號連續算）
  function gotN() { const g = data().got; let n = 0; while (g[n + 1]) n++; return n; }
  function gotToday() { const td = todayStr(); return Object.values(data().got).some(d => d === td); }
  // 下一章現在能不能打開：回傳 'ok'、'learn'（今天還沒學習）、'tomorrow'（今天已經開過一章）、'end'（全部看完）
  function nextStatus() {
    if (gotN() >= CHAPTERS.length) return 'end';
    if (gotToday()) return 'tomorrow';
    if (!H.learnedToday()) return 'learn';
    return 'ok';
  }
  function unlockNext() {
    if (nextStatus() !== 'ok') return 0;
    const n = gotN() + 1;
    data().got[n] = todayStr();
    H.save();
    return n;
  }

  // ── 讀故事的全畫面視窗 ──
  function open(n) {
    if (!H || n < 1 || n > gotN()) return false;
    cur = n; page = 0;
    if (!ov) {
      ov = document.createElement('div');
      ov.className = 'sy-ov';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      document.body.appendChild(ov);
      ov.addEventListener('click', ev => { if (ev.target === ov) close(); });
    }
    paint();
    return true;
  }
  function close() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ }
    if (ov) { ov.remove(); ov = null; }
    if (H && H.refresh) H.refresh();
  }
  function speak(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[^一-鿿　-〿＀-￯A-Za-z0-9，。！？、「」：…\s]/g, ''));
      u.lang = 'zh-TW'; u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) { /* 忽略 */ }
  }
  function paint() {
    if (!ov) return;
    const [title, pages, teaser, tryIt] = CHAPTERS[cur - 1];
    const last = page >= pages.length;
    const [scene, text] = last ? ['🐾⏳', teaser] : pages[page];
    const dots = pages.map((_, i) => `<span class="sy-dot${i === page ? ' on' : i < page ? ' done' : ''}"></span>`).join('') + `<span class="sy-dot${last ? ' on' : ''}">…</span>`;
    ov.innerHTML = `<div class="sy-panel">
      <div class="sy-top"><b>📖 第 ${cur} 章　${esc(title)}</b><button class="btn btn-soft sy-x" data-sy="close" aria-label="關閉">✕</button></div>
      <div class="sy-scene${last ? ' teaser' : ''}">${esc(scene)}</div>
      <div class="sy-text">${last ? `<span class="sy-next">明天會怎樣呢？</span><br>` : ''}${esc(text)}</div>
      <div class="sy-dots">${dots}</div>
      <div class="sy-btns">
        <button class="btn btn-soft" data-sy="prev" ${page === 0 ? 'disabled' : ''}>◀ 上一頁</button>
        <button class="btn btn-soft" data-sy="read">🔊 唸給我聽</button>
        ${last ? `${tryIt ? `<button class="btn btn-green" data-sy="try">${esc(tryIt.label)}</button>` : ''}<button class="btn btn-orange" data-sy="close">看完了 👍</button>`
              : `<button class="btn btn-orange" data-sy="next">下一頁 ▶</button>`}
      </div>
      ${last ? `<p class="sy-foot">${cur < CHAPTERS.length ? '明天完成一項學習，就能打開下一章！' : '謝謝你陪汪汪走完第一部冒險！'}</p>` : ''}
    </div>`;
    ov.querySelectorAll('[data-sy]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.sy;
      if (k === 'close') close();
      else if (k === 'prev') { if (page > 0) { page--; paint(); } }
      else if (k === 'next') { page++; paint(); if (window.PuppyFx) window.PuppyFx.tone('tap'); }
      else if (k === 'read') speak(text);
      else if (k === 'try') { const go = tryIt.go; close(); if (H.go) H.go(go); }
    }));
  }

  // ── 「🌟 今天」分頁上的卡片 ──
  function cardHtml() {
    if (!H) return '';
    const n = gotN(), st = nextStatus();
    const next = CHAPTERS[n];
    let main;
    if (st === 'ok') main = `<div class="sy-new"><span class="sy-gift">📖✨</span><div><b>第 ${n + 1} 章「${esc(next[0])}」可以打開了！</b><br><span class="section-sub" style="margin:0;">今天已經學習過，獎勵是一章新故事。</span></div><button class="btn btn-orange" id="syOpen">打開第 ${n + 1} 章</button></div>`;
    else if (st === 'learn') main = `<div class="sy-lock">🔒 <b>第 ${n + 1} 章</b>還鎖著：今天先完成一項學習（英語、打字、心算、教具箱、益智、實驗室或打卡都可以），就能打開！</div>`;
    else if (st === 'tomorrow') main = `<div class="sy-lock">🌙 今天的故事看過了，<b>第 ${n + 1} 章明天見</b>！（一天一章，留一點期待）</div>`;
    else main = `<div class="sy-lock">🏆 第一部 ${CHAPTERS.length} 章全部看完了！新的冒險準備中。</div>`;
    const list = n ? `<div class="sy-list">${CHAPTERS.slice(0, n).map((c, i) => `<button class="chip-btn sy-ch" data-syc="${i + 1}">第 ${i + 1} 章・${esc(c[0])}</button>`).join('')}</div>` : '';
    return `<div class="card-box sy-card">
      <div class="section-title"><span>📖 汪汪冒險故事</span><span class="td-pill">${n}／${CHAPTERS.length} 章</span></div>
      <p class="section-sub">汪汪撿到一張「星光地圖」！每天完成一項學習，就能解鎖一章（一天一章，約 1 分鐘看完）。看過的可以隨時重看。</p>
      ${main}${list}
    </div>`;
  }
  function bindCard(root, rerender) {
    const b = root.querySelector('#syOpen');
    if (b) b.addEventListener('click', () => { const n = unlockNext(); if (n) { open(n); if (rerender) rerender(); } });
    root.querySelectorAll('[data-syc]').forEach(x => x.addEventListener('click', () => open(+x.dataset.syc)));
  }
  // 今天第一次學習之後，狗狗提醒一次「故事可以看了」
  function onLearn() {
    if (!H || nextStatus() !== 'ok') return;
    const s = data(), td = todayStr();
    if (s.told === td) return;
    s.told = td;
    H.save();
    setTimeout(() => { try { H.petSay(`📖 今天學習完成！汪汪冒險故事第 ${gotN() + 1} 章可以看了，到「🌟 今天」打開吧！`); } catch (e) { /* 忽略 */ } }, 2600);
  }

  function addStyle() {
    if (document.getElementById('storyStyle')) return;
    const st = document.createElement('style');
    st.id = 'storyStyle';
    st.textContent = `
.sy-new{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:linear-gradient(90deg,#fff3e0,#fce4ec);border:2px solid #ffb74d;border-radius:16px;padding:10px 14px}
.sy-new>div{flex:1 1 200px;line-height:1.6}.sy-gift{font-size:2rem;animation:syBob 1.4s ease-in-out infinite}
@keyframes syBob{50%{transform:translateY(-5px) rotate(-6deg)}}
.sy-lock{background:#f5f5f5;border-radius:14px;padding:10px 14px;font-weight:700;line-height:1.6}
.sy-list{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.sy-ch{font-size:.88rem}
.sy-ov{position:fixed;inset:0;z-index:9000;background:rgba(40,30,20,.55);display:flex;align-items:center;justify-content:center;padding:12px}
.sy-panel{background:#fffdf6;border-radius:24px;max-width:640px;width:100%;max-height:96vh;overflow:auto;padding:14px 16px 16px;box-shadow:0 12px 40px rgba(0,0,0,.3);text-align:center}
.sy-top{display:flex;align-items:center;justify-content:space-between;gap:8px;color:#5d4037;font-size:1.05rem}
.sy-x{min-height:38px;padding:4px 12px}
.sy-scene{font-size:clamp(3rem,13vw,5.5rem);line-height:1.25;margin:14px 0 6px;min-height:1.3em;word-break:break-all;animation:syIn .35s ease-out}
.sy-scene.teaser{filter:grayscale(.2);opacity:.85}
@keyframes syIn{from{opacity:0;transform:scale(.85)}}
.sy-text{font-size:1.25rem;font-weight:700;line-height:1.75;color:#3b3229;min-height:4.2em;padding:0 4px}
.sy-next{color:#e65100;font-weight:900}
.sy-dots{display:flex;gap:6px;justify-content:center;margin:10px 0;align-items:center;color:#bbb}
.sy-dot{width:10px;height:10px;border-radius:50%;background:#e0d6c8;display:inline-block;font-size:0}.sy-dot.done{background:#ffb74d}.sy-dot.on{background:#e65100;transform:scale(1.3)}
.sy-btns{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.sy-btns .btn{min-height:48px;font-size:1.05rem}
.sy-btns .btn:disabled{opacity:.4}
.sy-foot{color:#8a6d5a;font-weight:700;margin:10px 0 0}
`;
    document.head.appendChild(st);
  }

  window.PuppyStory = {
    mount(hooks) { H = hooks; addStyle(); },
    cardHtml, bindCard, onLearn, open, close,
    isOpen: () => !!ov,
    readyCount: () => { try { return H && nextStatus() === 'ok' ? 1 : 0; } catch (e) { return 0; } },
    CHAPTERS,
    _t: { data, gotN, gotToday, nextStatus, unlockNext, page: () => page, next: () => { page++; paint(); } }
  };
})();
