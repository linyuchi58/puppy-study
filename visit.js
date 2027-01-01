// 《汪汪小精靈 學習小伙伴》🎒 寵物作客（v3.119.0）
// 學生甲秀出 QR Code（或 5 碼數字）→ 學生乙掃了，甲的寵物就到乙的平板玩 → 時間到，寵物自己回家，兩邊都不用再做什麼。
//   ・QR 不用網路：要用的資料都在裡面。乙那邊發生的事（玩了什麼）不會傳回甲的平板。
//   ・QR 只有寵物代號、顏色、造型、裝飾、會哪些互動和隨機號碼；沒有姓名、座號、同步碼、照片。收到的內容一律用名單核對。
//   ・沒有鏡頭的電腦（老師 12-29）：QR 旁邊有 5 碼數字，對方用輸入的也可以。
//     v3.125.0（老師 12-29：「不可以都通用嗎？」「都是隨時都有網路沒錯」）：有網路時，把 QR 的內容放上雲端（Code.gs 第 16 版 vzPut／vzGet，只在快取，最多 1 小時），
//     打 5 碼就拿到和 QR 一樣的內容，帽子、配件、客人會的才藝都會跟著去。連不上雲端時改用「不連網的 5 碼」：只有十萬種，所以只放哪一隻和顏色、玩多久、有沒有帶星星、是不是自己選比較短的。
//   ・門檻（老師 12-29）：累積經驗值超過 NEED_XP 才能用。
//   ・互動越努力越多：Scratch 積木教室每完成 1 章多 1 種（9 種），另外 10 種創意各有自己的條件（SKILLS）。
//   ・時間（v3.122.0）：每次 BASE_SEC 秒，每學會 STEP_N 種創意 +STEP_SEC 秒，最長 DAY_SEC 秒。去作客、招待同學每天各自合計最多 DAY_SEC 秒。
//   ・出門以後過「玩的時間 + HOME_SEC 秒」自動回家（畫面關掉也一樣）；這段時間網站其他地方的寵物變灰、不能動（app.js 看 awayLeft()）。
//   ・⭐ 送星星：每人每天最多送出 1 顆、收下 1 顆，QR 只有當天有效。沒有伺服器，擋不住「同一個 QR 給好幾個人掃」，但每個人一天還是只收得到 1 顆。
//   ・🎁 紀念品（老師 12-29）：每次回家隨機帶一樣。每天第一次回家才會抽到 1～3 顆星星或夾娃娃機代幣（LUCK），之後只有小東西，所以一直短時間作客也刷不到。
//   ・🖱️ 滑鼠和手指（v3.124.0）：自己的和來作客的都可以點、拖、點地板叫過去；正在表演會先停，停手 5 秒再接著玩，時間照算。
//   ・🔊 對話聲音：預設關閉，每次打開都從關閉開始；兩隻的聲音高低不同。
// 紀錄 state.visit = { vid: 隨機號碼（認出是不是自己的寵物）, days: { 日期: { out, inn: 秒數, sent, got, luck: 次數（luck＝今天抽過大獎了）, trips: { 號碼: 1 出門、2 出門（帶星星）、3 回家 }, last, until: 回到家的時間, codes: { 今天自己開過的代碼: 1 } } } }
(function () {
  'use strict';
  const W = 640, H = 340, FLOOR = 306, S = 1.35, DOOR = W - 104, MARK = 'PUPV4';
  const BASE_SEC = 60, STEP_SEC = 30, STEP_N = 2, DAY_SEC = 180, HOME_SEC = 10, NEED_XP = 200, KEEP_DAYS = 14;
  const LUCK = [[0.45, 'thing'], [0.2, 1], [0.1, 2], [0.05, 3], [0.2, 'claw']];   // 每天第一次回家：45% 小東西、35% 星星（1 顆 20%、2 顆 10%、3 顆 5%）、20% 夾娃娃機代幣
  const TAU = Math.PI * 2, SIN = Math.sin, COS = Math.cos;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1);
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const tone = k => window.PuppyStage.tone(k);
  const mins = n => (n % 60 === 30 ? `${(n - 30) / 60} 分半` : `${n / 60} 分鐘`).replace(/^0 分半$/, '30 秒');   // 90 → 1 分半
  const clock = n => (n >= 60 ? `${Math.floor(n / 60)} 分 ${String(n % 60).padStart(2, '0')} 秒` : `${n} 秒`);
  let dayShift = 0;   // 測試用：假裝到了明天
  const today = () => { const d = new Date(Date.now() + dayShift * 864e5); return String(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()); };

  // ════════════════════════════════════════════════════════════════════
  //  互動：c 代號（寫在 QR 裡，用了就不要改）、play(P, s, h, g) 演出並回傳秒數
  //  P＝Party，s＝舞台，h＝主人，g＝客人。s.tick(秒)＝每一格要做的事，s.back／s.front＝畫在寵物後面／前面的東西
  // ════════════════════════════════════════════════════════════════════
  const at = (p, x, y, rot, sc) => { p.fx = { x, y, rot: rot || 0, sc: sc == null ? 1 : sc }; };                       // 腳底的位置
  const mid = (p, x, y, rot, sc) => { const r = rot || 0, k = 62 * (sc == null ? 1 : sc); at(p, x - SIN(r) * k, y + COS(r) * k, r, sc); };   // 身體中間的位置
  const jump = (p, x, k, high) => at(p, x, FLOOR - Math.max(0, SIN(clamp(k, 0, 1) * Math.PI)) * high);
  const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji","PuppyEmoji",sans-serif';
  const TEXT = '"Microsoft JhengHei UI","PingFang TC","Noto Sans TC",sans-serif';
  const em = (c, ch, x, y, sz, a) => { c.save(); c.globalAlpha = clamp(a == null ? 1 : a, 0, 1); c.font = `${sz}px ${EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4a3b32'; c.fillText(ch, x, y); c.restore(); };
  const word = (c, t, x, y, sz, col) => { c.save(); c.font = `bold ${sz}px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.strokeText(t, x, y); c.fillStyle = col || '#4a3b32'; c.fillText(t, x, y); c.restore(); };
  const veil = (c, col, a) => { c.save(); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore(); };
  const fade = (T, dur) => Math.min(1, T * 2.5, (dur - T) * 2.5);   // 場景慢慢出現、慢慢不見
  const starsBg = (c, T, a) => { for (let i = 0; i < 46; i++) { c.globalAlpha = a * (0.45 + 0.55 * Math.abs(SIN(T * 1.6 + i * 1.7))); c.fillStyle = i % 5 ? '#fff' : '#ffe48a'; c.beginPath(); c.arc((i * 97) % W, (i * 53) % 236, 1.2 + (i % 3) * 0.7, 0, TAU); c.fill(); } c.globalAlpha = 1; };

  // ── 💬 兩隻寵物聊天（老師 12-29）：內容都先寫好，學生不能自己打字。客人先說，一句一句輪流；「|」＝從這裡換行 ──
  // j 笑話、m 心情、k 在網站學到的妙招。k 的第一格是要先完成的 Scratch 章（0～8），'' ＝誰都可以說
  const riddle = (q, a) => [q, '不知道耶，答案是？', a];
  const TALK = {
    j: [
      ['什麼門永遠關不上？', '球門！'], ['什麼布剪不斷？', '瀑布！'], ['哪一種水果最忙？', '芒果，因為牠「忙」！'], ['什麼狗不會叫？', '熱狗！'],
      ['什麼東西越洗越髒？', '洗東西的水！'], ['一年裡，哪幾個月有 28 天？', '每個月都有 28 天呀！'], ['鉛筆姓什麼？', '姓蕭，因為要「削」鉛筆！'], ['麒麟到了北極會變成什麼？', '冰淇淋（冰麒麟）！'],
      ['什麼河沒有水？', '銀河！'], ['什麼帽不能戴在頭上？', '螺絲帽！'], ['小白加小白等於什麼？', '小白兔！因為是小白 two！'], ['什麼時候 4 減 1 會等於 5？', '四個角的紙，剪掉一個角！'],
      ['哪個英文字母可以喝？', 'T，因為聽起來像 tea（茶）！'], ['哪個英文字母裡有很多水？', 'C，因為聽起來像 sea（海）！'], ['哪個英文字母會飛？', 'B，因為聽起來像 bee（蜜蜂）！'], ['什麼動物最常被貼在牆上？', '海豹（海報）！'],
      ['什麼動物最容易走錯路？', '麋鹿（迷路）！'], ['1 和 2，哪一個比較勤勞？', '2！因為「一不做，二不休」！'], ['什麼車不用輪子也會轉？', '風車！'], ['什麼蛋打不破，也不能吃？', '考卷上的鴨蛋！'],
      ['小明家有三兄弟，大毛、二毛，還有誰？', '還有小明呀！'], ['什麼東西你打破了，大家會拍手？', '打破紀錄！']
    ].map(q => riddle(q[0], q[1])),
    m: [
      ['我今天有一點緊張。', '要不要一起深呼吸？吸……吐……', '呼……好多了，謝謝你！'],
      ['我考試粗心寫錯，有點難過。', '把錯的地方弄懂，就賺到了！', '對，下次我會再檢查一遍。'],
      ['我今天幫了同學的忙！', '哇，你好棒！', '幫別人，自己也會開心耶。'],
      ['有一題一直不會，好想放棄。', '先休息一下，再看一次提示。', '好，我再試一次！'],
      ['我跟朋友吵架了，心裡悶悶的。', '可以跟他說：「我剛剛有點難過。」', '好，我會好好說。'],
      ['我今天有點累。', '那我們坐下來休息一下。', '有你陪著真好。'],
      ['謝謝你請我來玩。', '你來，我也好開心！', '下次換你來我家玩！'],
      ['要上台說話，我會害怕。', '先說給我聽，我當觀眾！', '好，練習過就不怕了。'],
      ['有人說我畫得不好。', '我覺得你的畫很特別。', '謝謝，我還是很喜歡畫畫。'],
      ['我生氣的時候會想大叫。', '可以先慢慢數到 10，再說話。', '1、2、3……真的比較不氣了。'],
      ['新同學好像沒有伴。', '我們去問他要不要一起玩！', '好，說聲「嗨」就可以開始。'],
      ['我今天比昨天多學會一點點。', '每天一點點，就會變很多！', '那明天也要加油！']
    ],
    k: [
      ['', '乘法表裡 9 的答案，兩個數字加起來都是 9！', '真的！9×7＝63，6＋3＝9！', '這樣就不怕背錯了。'],
      ['', '算 98＋47，|先拿 2 給 98 湊成 100。', '變成 100＋45，答案是 145！', '湊成 100 最好算！'],
      ['', '一個數乘 5，可以先乘 10 再除以 2。', '18×5 就是 180÷2＝90！', '心算變快了！'],
      ['', '三角形的三個角|加起來是 180 度。', '大的、小的三角形都一樣嗎？', '都一樣！把三個角撕下來拼拼看。'],
      ['', '三角形面積為什麼要除以 2？', '因為兩個一樣的，可以拼成平行四邊形！', '沒錯，一個就是一半！'],
      ['', '英文字尾加 er，常常是做這件事的人。', 'teach 變 teacher，是老師！', 'sing 變 singer，是歌手！'],
      ['', '英文的星期和月份，第一個字母要大寫。', '所以是 Monday，不是 monday！', '答對了！'],
      ['', '英文字前面加 un，常常是相反的意思。', 'happy 變 unhappy，是不開心！', '這樣一次可以記兩個字。'],
      ['', '打字時，|兩根食指放在 F 和 J 上。', '那兩個鍵上面有小凸點！', '不用低頭看也摸得到。'],
      ['', '按錯了不用怕，按 Ctrl＋Z 就能復原。', '複製是 Ctrl＋C，貼上是 Ctrl＋V！', '電腦課很好用喔。'],
      ['', '用槓桿搬東西，支點離重物越近越省力。', '所以蹺蹺板可以把大象抬起來？', '木板夠長、夠硬就可以！'],
      ['', '電路要接成一圈，燈泡才會亮。', '中間斷掉就不亮了，對嗎？', '對，開關就是這樣用的！'],
      ['', '光射到鏡子的角度，和反射出來的一樣大。', '難怪雷射迷宮要轉鏡子！', '先想好角度再轉。'],
      ['', '動滑輪可以省大約一半的力。', '這麼好？有什麼代價？', '繩子要拉兩倍長！'],
      ['', '放大鏡可以|把太陽光聚在一起。', '所以不可以拿來看太陽！', '對，眼睛會受傷。'],
      ['', '磁鐵同一極會推開，不同極會吸住。', 'N 極和 S 極就會黏在一起！', '好像在跳舞。'],
      ['', '地震來了，先趴下、掩護、穩住。', '躲在堅固的桌子下面！', '等停了再走，不要用跑的。'],
      ['', '「畫蛇添足」|是多做了不需要的事。', '蛇又沒有腳！', '所以剛剛好最好。'],
      ['', '「守株待兔」|是只想靠運氣，不努力。', '還是自己跑去追比較快！', '我們是努力派的！'],
      ['', '象棋的馬走「日」，象走「田」。', '旁邊有棋子擋住，馬就走不過去！', '這叫做「絆馬腳」。'],
      ['0', 'Scratch 的程式會從上往下，一個一個做。', '所以順序錯了，結果就不一樣！', '先想好誰先誰後。'],
      ['1', 'Scratch 的「重複」|可以少放很多積木。', '走 10 步放 4 次，變成重複 4 次！', '程式短，比較好懂。'],
      ['2', '「如果……那麼」|會先看條件。', '條件成立才會去做！', '就像下雨才要撐傘。'],
      ['3', '重複 4 次「走、右轉 90 度」|會畫出什麼？', '是正方形！', '改成 3 次、120 度|就是三角形！'],
      ['4', '「廣播」就像大喊一聲。', '有在聽的角色，就會動起來！', '這樣大家可以一起表演。'],
      ['5', '「變數」|像一個會記數字的盒子。', '可以拿來記分數！', '吃到星星就改變 1。'],
      ['6', '「自訂積木」|可以幫一串動作取名字。', '下次叫名字，就會全部做一遍！', '就像幫舞步取名字。'],
      ['7', '「分身」|可以變出好多個自己。', '用完要記得刪除分身！', '不然會越來越多。'],
      ['8', '「清單」像排隊，每個人有自己的號碼。', '我要第 3 項！', '一問就知道是誰。']
    ]
  };
  function chat(P, s, h, g, kind) {
    const L = P.o.talk ? P.o.talk(kind) : TALK[kind][0].slice(-3);
    s.act(h, 'sit', 9.6); s.act(g, 'sit', 9.6);
    L.forEach((x, i) => s.after(0.15 + i * 3.1, () => { const p = i % 2 ? h : g; s.say(p, x, 3); tone(i % 2 ? 'pop' : 'yip'); }));
    s.after(kind === 'j' ? 7.4 : 6.6, () => { [h, g].forEach(p => s.act(p, 'happy', 2.4)); P.look(); s.pop({ j: '😆', m: '❤️', k: '💡' }[kind], (P.A + P.B) / 2, 130, 3); });
    return 9.8;
  }

  const PLAY = {
    // v3.120.0：客人走過去看主人的收藏，兩隻聊一聊
    v(P, s, h, g) {
      const L = P.o.tour ? P.o.tour() : [];
      if (!L.length) { s.say(g, '你家好乾淨喔！', 2.6); s.after(3, () => s.say(h, '剛搬來，|一起慢慢收集吧！', 3)); s.after(6.4, () => { [h, g].forEach(p => s.act(p, 'happy', 2.4)); s.pop('🏠', 282, 130, 2); }); return 9; }
      s.back = (c, T) => { const q = L[Math.min(L.length - 1, Math.floor(T / 5))]; if (!q || T >= L.length * 5) return; const [x, y, w, k] = q.at; c.strokeStyle = '#ffb300'; c.lineWidth = 4; c.globalAlpha = 0.55 + 0.45 * SIN(T * 6); c.beginPath(); c.roundRect(x - 3, y - 3, w + 6, k + 6, 9); c.stroke(); };
      L.forEach((q, i) => {
        const off = q.at[2] / 2 + 45, side = q.x < 282 ? -1 : 1, ok = x => x >= 75 && x <= 565;   // 站在東西的兩邊，不擋住；靠牆的就都站同一邊
        const gx = ok(q.x + side * off) && ok(q.x - side * off) ? q.x + side * off : q.x - side * off, hx = ok(q.x + side * off) ? q.x - side * off : gx - side * 150;
        s.after(i * 5, () => { s.go(g, gx, true); s.go(h, hx, true); });
        s.after(i * 5 + 1.1, () => { s.act(g, 'idle', 99); s.act(h, 'idle', 99); s.face(g, q.x); s.face(h, gx); s.say(g, q.say[0], 1.9); tone('yip'); s.pop('✨', q.x, q.at[1] + 20, 3); });
        s.after(i * 5 + 3, () => { s.face(g, hx); s.say(h, q.say[1], 1.9); s.act(h, 'happy', 1.6); tone('pop'); });
      });
      return L.length * 5 + 0.2;
    },
    j: (P, s, h, g) => chat(P, s, h, g, 'j'), m: (P, s, h, g) => chat(P, s, h, g, 'm'), k: (P, s, h, g) => chat(P, s, h, g, 'k'),
    // ── 一開始就會的（加上聊天 3 種）──
    b(P, s, h, g) {
      s.go(h, 120, true); s.go(g, 440, true); s.say(h, '接住喔！', 1.4);
      const toss = n => {
        P.look();
        const right = n % 2 === 0, from = right ? h : g, to = right ? g : h, off = right ? 46 : -46;
        s.act(from, 'play_paws', 0.6); tone('boing');
        const tx = to.w.dog.x;
        s.ball = { a: from.w.dog.x + off, b: tx - off, t: 0, dur: 0.9, done: () => { s.act(to, 'happy', 0.5); tone('pop'); if (n < 3) s.after(0.12, () => toss(n + 1)); else { s.pop('✨', tx, 190, 3); s.say(to, '接到了！', 1.2); } } };
      };
      s.after(0.9, () => toss(0));
      return 5.6;
    },
    s(P, s, h, g) {
      const m = (P.A + P.B) / 2;
      s.bowl = { x: m }; tone('pop'); s.say(h, '請你吃點心！', 1.6);
      s.go(h, m - 92, false); s.go(g, m + 92, false);
      s.after(0.7, () => { [h, g].forEach(p => { p.w.bowl = { kind: 'bowl', x: m, food: 1 }; }); P.look(); s.act(h, 'eat', 9); s.act(g, 'eat', 9); });
      s.after(3.4, () => s.say(g, '好好吃！', 1.4));
      return 5.2;
    },
    d(P, s, h, g) {
      s.glow = 1; s.act(h, 'dance', 4.6); s.act(g, 'dance', 4.6); s.say(g, '一起跳舞！', 1.6);
      for (let i = 0; i < 8; i++) s.after(0.3 + i * 0.5, () => { s.pop('🎵', i % 2 ? P.A : P.B, 150); tone(i % 2 ? 'pop' : 'yip'); });
      return 4.8;
    },
    f(P, s, h, g) {
      const m = (P.A + P.B) / 2, k = 68;
      s.go(h, m - k, false); s.go(g, m + k, false);
      [1.0, 2.0, 3.0].forEach((t, i) => s.after(t, () => { P.look(); s.act(h, 'paw', 0.8); s.act(g, 'paw', 0.8); s.after(0.35, () => { s.pop('💥', m, 200); s.pop('✨', m, 190, 3); tone('pop'); }); s.say(i % 2 ? g : h, ['一！', '二！', '三！啪！'][i], 0.8); }));
      return 4.2;
    },
    r(P, s, h, g) {
      s.say(g, '來追我呀！', 1.4);
      s.go(g, 520, true); s.after(0.3, () => s.go(h, 400, true));
      s.after(1.4, () => { s.go(g, 100, true); s.after(0.35, () => s.go(h, 220, true)); });
      s.after(3.0, () => { P.look(); s.say(h, '換你追我！', 1.2); s.go(h, 510, true); s.after(0.3, () => s.go(g, 380, true)); });
      return 4.6;
    },
    // ── Scratch 積木教室：每完成 1 章多 1 種，玩的內容和那一章學的有關 ──
    1(P, s, h, g) {   // 認識舞台：小小舞台劇
      const D = 6.8;
      s.back = (c, T) => { const k = ease(T * 1.2) * ease((D - T) * 2), a = 150 * k; c.fillStyle = '#b3202c'; c.fillRect(0, 0, W, 30 * k); for (const [x, w] of [[0, a], [W - a, a]]) { c.fillStyle = '#d5303e'; c.fillRect(x, 0, w, 262); c.fillStyle = '#a81c28'; for (let i = 0; i < 4; i++) c.fillRect(x + w * (i * 0.25 + 0.14), 0, w * 0.08, 262); } c.fillStyle = 'rgba(255,246,196,.5)'; c.beginPath(); c.moveTo(300, 0); c.lineTo(60, FLOOR + 14); c.lineTo(510, FLOOR + 14); c.fill(); };
      s.say(h, '從前從前，有一隻……', 1.7);
      s.after(1.8, () => { s.act(g, 'bark', 1.5); tone('growl'); s.say(g, '大恐龍！吼！', 1.5); });
      s.after(3.2, () => { s.act(h, 'roll', 1.5); s.say(h, '哇！救命呀！', 1.4); });
      s.after(4.8, () => { P.look(); s.act(h, 'happy', 1.8); s.act(g, 'happy', 1.8); s.say(g, '謝謝大家觀賞！', 1.8); s.pop('👏', 280, 150, 3); tone('yip'); });
      return D;
    },
    2(P, s, h, g) {   // 動起來：海底潛水
      const D = 6.8;
      s.back = (c, T) => { const a = fade(T, D), q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#4cc4ee'); q.addColorStop(1, '#12608f'); c.save(); c.globalAlpha = a; c.fillStyle = q; c.fillRect(0, 0, W, H); c.fillStyle = '#e9cf93'; c.beginPath(); c.ellipse(W / 2, H + 22, 420, 60, 0, 0, TAU); c.fill(); c.strokeStyle = '#2f9e62'; c.lineWidth = 7; c.lineCap = 'round'; [50, 74, 590, 566].forEach((x, i) => { c.beginPath(); c.moveTo(x, H); c.quadraticCurveTo(x + 24 * SIN(T * 2 + i), 270, x + 14 * SIN(T * 2 + i + 1), 210 + i * 10); c.stroke(); }); c.restore(); for (let i = 0; i < 5; i++) em(c, i % 2 ? '🐟' : '🐠', W + 40 - ((T * (60 + i * 16) + i * 150) % (W + 80)), 50 + i * 44, 28, a); c.save(); c.strokeStyle = '#fff'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { c.globalAlpha = a * 0.7; c.beginPath(); c.arc((i * 61) % W, H - ((T * 70 + i * 47) % H), 4 + i % 4 * 2, 0, TAU); c.stroke(); } c.restore(); };
      s.float([h, g]); s.say(h, '咕嚕咕嚕……', 1.8);
      s.tick = T => { const a = ease(T) * ease((D - T) * 1.6), t = T * 1.5; [h, g].forEach((p, i) => { const v = t + i * Math.PI, x = 320 + 180 * SIN(v); p.w.dog.dir = COS(v) >= 0 ? 1 : -1; mid(p, mix(i ? P.B : P.A, x, a), mix(FLOOR - 62, 165 + 44 * SIN(v * 2), a), a * 0.32 * SIN(v * 2 + 1)); }); };
      s.after(3.2, () => s.say(g, '有魚！', 1.6));
      return D;
    },
    3(P, s, h, g) {   // 會判斷：紅綠燈
      const D = 6.6; let red = false;
      s.front = (c, T) => { const y = mix(-90, 14, ease(T * 2) * ease((D - T) * 2)); c.fillStyle = '#39424e'; c.beginPath(); c.roundRect(252, y, 136, 66, 18); c.fill(); [['#ff4d4d', red, 288], ['#3ddc6b', !red, 352]].forEach(([col, on, x]) => { c.globalAlpha = on ? 1 : 0.22; c.fillStyle = col; c.beginPath(); c.arc(x, y + 33, 23, 0, TAU); c.fill(); c.globalAlpha = 1; }); };
      s.say(h, '如果綠燈就跑！', 1.4);
      const go = (a, b) => { red = false; tone('yip'); s.go(h, a, true); s.go(g, b, true); }, stop = () => { red = true; tone('pop'); [h, g].forEach(p => s.act(p, 'sit', 4)); s.say(g, '紅燈，停！', 1); };
      go(330, 530); s.after(1.0, stop); s.after(2.1, () => go(120, 300)); s.after(3.1, stop); s.after(4.2, () => go(400, 540)); s.after(4.9, stop); s.after(5.7, () => { red = false; s.say(h, '都沒有闖紅燈！', 1.1); s.act(h, 'happy', 1); s.act(g, 'happy', 1); });
      return D;
    },
    4(P, s, h, g) {   // 用筆畫圖：一起畫彩虹
      const D = 6.4;
      s.back = (c, T) => { const k = clamp((T - 0.5) / 3.2, 0, 1), a = Math.min(1, (D - T) * 2); c.save(); c.globalAlpha = Math.max(0, a); c.lineWidth = 11; ['#f0524f', '#ff9a3c', '#ffd84d', '#52c56b', '#4aa3ea', '#8a6be0'].forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.arc(300, 250, 214 - i * 11, Math.PI, Math.PI * (1 + k)); c.stroke(); }); if (k >= 1) [[300, 118], [220, 170], [380, 170]].forEach(([x, y], j) => { const z = ease((T - 3.8 - j * 0.3) * 3); for (let i = 0; i < 6; i++) { c.fillStyle = ['#ff8fb8', '#ffb35c', '#9d8bf0'][j]; c.beginPath(); c.arc(x + COS(i * TAU / 6) * 17 * z, y + SIN(i * TAU / 6) * 17 * z, 11 * z, 0, TAU); c.fill(); } c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(x, y, 10 * z, 0, TAU); c.fill(); }); c.restore(); if (k > 0 && k < 1) em(c, '✏️', 300 + COS(Math.PI * (1 + k)) * 192, 250 + SIN(Math.PI * (1 + k)) * 192 - 16, 34); };
      s.say(h, '下筆！', 1.2); s.go(h, 90, true); s.go(g, 200, false);
      s.after(0.6, () => { s.go(g, 510, false); s.go(h, 300, false); });
      s.after(3.9, () => { P.look(); s.act(h, 'happy', 2.4); s.act(g, 'happy', 2.4); s.say(g, '是彩虹和小花！', 1.8); tone('yip'); });
      return D;
    },
    5(P, s, h, g) {   // 廣播：波浪舞
      const D = 6.6, rings = []; let hop = [];
      s.back = (c, T) => { rings.forEach(r => { const k = (T - r.t) / 0.8; if (k < 0 || k > 1) return; c.save(); c.globalAlpha = 1 - k; c.strokeStyle = '#f5b301'; c.lineWidth = 6; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(r.x, 210, 26 + k * 150 + i * 16, r.d > 0 ? -0.6 : Math.PI - 0.6, r.d > 0 ? 0.6 : Math.PI + 0.6); c.stroke(); } c.restore(); }); };
      s.float([h, g]); s.say(h, '收到就跳！', 1.1);
      s.tick = T => { [h, g].forEach((p, i) => { const j = hop.find(q => q.p === p && T >= q.t && T < q.t + 0.62); jump(p, i ? P.B : P.A, j ? (T - j.t) / 0.62 : 0, 92); }); };
      [1.2, 2.1, 3.0, 3.8].forEach((t, i) => s.after(t, () => { const p = i % 2 ? g : h, q = i % 2 ? h : g; rings.push({ t, x: i % 2 ? P.B : P.A, d: i % 2 ? -1 : 1 }); s.act(p, 'bark', 0.7); s.say(p, '跳！', 0.7); tone('yip'); hop.push({ p: q, t: t + 0.4 }); }));
      s.after(4.8, () => { s.say(g, '大家一起跳！', 1.2); [5.0, 5.7].forEach(t => [h, g].forEach(p => hop.push({ p, t }))); s.after(0.2, () => tone('boing')); });
      return D;
    },
    6(P, s, h, g) {   // 變數：跳高比賽
      const D = 7, best = [0, 0], J = [[0.8, 0, 60], [1.7, 1, 75], [2.7, 0, 100], [3.7, 1, 130], [4.8, 0, 160], [4.8, 1, 160]];
      s.float([h, g]); s.say(h, '比誰跳得高！', 1);
      s.tick = T => { [h, g].forEach((p, i) => { const x = i ? P.B : P.A, j = J.find(q => q[1] === i && T >= q[0] && T < q[0] + 0.85); if (j) { const k = (T - j[0]) / 0.85; jump(p, x, k, j[2]); best[i] = Math.max(best[i], Math.round(SIN(Math.min(0.5, k) * Math.PI) * j[2])); } else at(p, x, FLOOR); }); };
      s.front = (c, T) => { const a = fade(T, D); if (a <= 0) return; c.save(); c.globalAlpha = a; [P.A, P.B].forEach((x, i) => { c.fillStyle = '#ff8c1a'; c.beginPath(); c.roundRect(x - 62, 10, 124, 34, 10); c.fill(); c.fillStyle = '#fff'; c.font = `bold 17px ${TEXT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`跳高 ${best[i]}`, x, 28); }); c.restore(); };
      J.forEach(q => s.after(q[0], () => tone('boing')));
      s.after(5.8, () => { s.act(h, 'happy', 1.2); s.act(g, 'happy', 1.2); s.say(g, '一樣高，平手！', 1.1); s.pop('✨', 280, 160, 3); });
      return D;
    },
    7(P, s, h, g) {   // 自訂積木：疊蛋糕
      const D = 7, m = 284, L = [['#8a5a3c', 118], ['#ffb3c9', 98], ['#fff3d6', 78], ['#ffb3c9', 58]];
      s.go(h, 140, true); s.go(g, 430, true); s.say(h, '我疊一層，你疊一層！', 1.4);
      s.front = (c, T) => { const a = clamp((D - T) * 3, 0, 1); c.save(); c.globalAlpha = a; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(m, FLOOR + 4, 78, 9, 0, 0, TAU); c.fill(); L.forEach(([col, w], i) => { const k = (T - 0.9 - i * 0.9) / 0.4; if (k < 0) return; const y = mix(-40, FLOOR - 24 - i * 27, k * k); c.fillStyle = col; c.beginPath(); c.roundRect(m - w / 2, y, w, 27, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; for (let j = 0; j < w / 16 - 1; j++) { c.beginPath(); c.arc(m - w / 2 + 12 + j * 16, y + 3, 7, 0, Math.PI); c.fill(); } }); c.restore(); if (T > 4.7) em(c, '🍓', m, FLOOR - 118, 30, a); };
      [0, 1, 2, 3].forEach(i => s.after(0.9 + i * 0.9, () => { P.look(); s.act(i % 2 ? g : h, 'play_paws', 0.8); s.after(0.4, () => tone('pop')); }));
      s.after(4.8, () => { P.look(); s.act(h, 'happy', 2); s.act(g, 'happy', 2); s.say(g, '好大的蛋糕！', 1.8); s.pop('✨', m, 150, 4); tone('yip'); });
      return D;
    },
    8(P, s, h, g) {   // 分身：分身術
      const D = 6.6;
      s.say(h, '分身術！', 1.2); s.go(h, 150, false); s.go(g, 420, false);
      s.after(0.9, () => { P.look(); s.act(h, 'dance', 5); s.act(g, 'dance', 5); });
      s.tick = T => { const n = T < 1.3 ? 0 : T > D - 0.9 ? Math.max(0, Math.ceil((D - T) * 4) - 1) : Math.min(3, Math.floor((T - 1.3) / 0.7) + 1); if (n !== s.nc && T > 1 && n) { tone('pop'); s.pop('☁️', 150, 210, 2); s.pop('☁️', 420, 210, 2); } s.nc = n; h.clones = [[-88, -14], [88, -14], [0, -112]].slice(0, n); g.clones = [[88, -14], [-88, -14], [0, -112]].slice(0, n); };
      s.after(3.6, () => s.say(g, '哪一個才是我？', 1.6));
      return D;
    },
    9(P, s, h, g) {   // 清單：抽籤驚喜
      const D = 6.4, items = ['🎈', '🏀', '🎁', '🌟', '🎩'], pick = Math.floor(rnd(0, 5)), stopAt = 3.4;
      s.say(h, '第幾項會中獎？', 1.4);
      s.front = (c, T) => { const y = mix(-80, 14, ease(T * 2) * ease((D - T) * 2)), k = Math.min(1, T / stopAt), n = Math.floor((1 - (1 - k) * (1 - k)) * (20 + pick)) % 5; c.fillStyle = '#ff661a'; c.beginPath(); c.roundRect(126, y, 316, 66, 12); c.fill(); items.forEach((e, i) => { const on = i === n; c.fillStyle = on ? '#fff' : '#ffd2b8'; c.beginPath(); c.roundRect(134 + i * 61, y + 8, 55, 50, 9); c.fill(); em(c, e, 161 + i * 61, y + 34, on ? 36 : 27, on ? 1 : 0.65); }); };
      s.act(h, 'sit', 3.3); s.act(g, 'sit', 3.3);
      s.after(stopAt, () => { P.look(); s.act(h, 'happy', 2.6); s.act(g, 'happy', 2.6); s.say(g, `抽到第 ${pick + 1} 項！`, 1.8); s.pop(items[pick], 160 + pick * 61, 130, 4); tone('yip'); });
      return D;
    },
    // ── 10 種創意 ──
    A(P, s, h, g) {   // 飛簷走壁：沿著牆壁和天花板跑一圈
      const D = 7, x0 = 36, x1 = 604, top = 8, up = FLOOR - top, side = x1 - x0, all = 2 * (side + up);
      s.float([h, g]); s.dash([h, g]); s.say(h, '跟我來！', 1); tone('yip');
      const path = d => { d = ((d % all) + all) % all; if (d < side) return [x0 + d, FLOOR, 0]; d -= side; if (d < up) return [x1, FLOOR - d, -Math.PI / 2]; d -= up; if (d < side) return [x1 - d, top, -Math.PI]; return [x0, top + d - side, -Math.PI * 1.5]; };
      const place = (p, d) => { const q = path(d); const c = [[0, -Math.PI * 1.5, -TAU], [side, 0, -Math.PI / 2], [side + up, -Math.PI / 2, -Math.PI], [2 * side + up, -Math.PI, -Math.PI * 1.5], [all, -Math.PI * 1.5, -TAU]].find(e => Math.abs(((d % all) + all) % all - e[0]) < 30); let r = q[2]; if (c) r = mix(c[1], c[2], ((((d % all) + all) % all) - c[0] + 30) / 60); at(p, q[0], q[1], r, 0.8); };
      s.tick = T => { const k = ease(T / (D - 0.2)); place(h, P.A - x0 + k * all); place(g, P.B - x0 + k * all); };
      s.after(3.2, () => s.say(g, '天花板好好玩！', 1.6));
      return D;
    },
    B(P, s, h, g) {   // 氣球飛行
      const D = 6.8, cols = ['#ff6b6b', '#ffd84d', '#4aa3ea'];
      s.float([h, g]); s.say(g, '抓緊囉！', 1.2);
      const pos = (T, i) => [(i ? P.B : P.A) + 34 * SIN(T * 1.4 + i * 2), FLOOR - ease((T - 0.6) / 2) * ease((D - 0.3 - T) / 1.6) * (128 + 14 * SIN(T * 2 + i * 2))];
      s.tick = T => [h, g].forEach((p, i) => { const q = pos(T, i); at(p, q[0], q[1], 0.12 * SIN(T * 1.4 + i * 2 + 1)); });
      s.back = (c, T) => { const a = fade(T, D); c.save(); c.globalAlpha = a; [0, 1].forEach(i => { const q = pos(T, i), y = q[1] - 108; cols.forEach((col, j) => { const x = q[0] + (j - 1) * 32 + 6 * SIN(T * 3 + j), yy = y - 74 - (j === 1 ? 18 : 0); c.strokeStyle = '#8a7a6a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(q[0], y + 20); c.lineTo(x, yy + 24); c.stroke(); c.fillStyle = col; c.beginPath(); c.ellipse(x, yy, 20, 25, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(x - 7, yy - 9, 4, 7, 0.5, 0, TAU); c.fill(); }); }); c.restore(); };
      s.after(2.8, () => s.say(h, '飛起來了！', 1.6));
      s.after(D - 0.5, () => tone('pop'));
      return D;
    },
    C(P, s, h, g) {   // 滑板特技
      const D = 6.8;
      s.float([h, g]); s.say(h, '看我的！', 1.1);
      const pos = (T, i) => { const t = Math.max(0, T - 0.5), v = t * 1.35 + (i ? Math.PI : 0), a = ease(T / 1.2) * ease((D - T) / 1), x = mix(i ? P.B : P.A, 306 - COS(v) * 200, a), jp = (t + (i ? 0.9 : 0)) % 1.8, k = T > 1.2 && T < D - 1 && jp < 0.8 ? jp / 0.8 : 0; return [x, FLOOR - 13 - SIN(k * Math.PI) * 105, k ? ease(k) * TAU : 0, SIN(v) >= 0 ? 1 : -1]; };
      s.tick = T => [h, g].forEach((p, i) => { const q = pos(T, i); p.w.dog.dir = q[3]; at(p, q[0], q[1], q[2] * q[3]); });
      s.back = (c, T) => [0, 1].forEach(i => { const q = pos(T, i); c.save(); c.translate(q[0], q[1]); c.rotate(q[2] * q[3]); c.fillStyle = i ? '#7a6bd1' : '#f0524f'; c.beginPath(); c.roundRect(-44, -2, 88, 8, 4); c.fill(); c.fillStyle = '#39424e'; [-28, 28].forEach(x => { c.beginPath(); c.arc(x, 9, 6, 0, TAU); c.fill(); }); c.restore(); });
      [1.3, 2.2, 3.1, 4.0].forEach(t => s.after(t, () => tone('boing')));
      s.after(3, () => s.say(g, '轉一圈！', 1.3));
      return D;
    },
    D(P, s, h, g) {   // 太空漫步
      const D = 7;
      s.back = (c, T) => { const a = fade(T, D); veil(c, '#141a44', a); starsBg(c, T, a); c.save(); c.globalAlpha = a; c.fillStyle = '#ff9f5a'; c.beginPath(); c.arc(520, 74, 34, 0, TAU); c.fill(); c.strokeStyle = '#ffe0b0'; c.lineWidth = 6; c.beginPath(); c.ellipse(520, 74, 58, 13, -0.3, 0, TAU); c.stroke(); c.fillStyle = '#d9dcec'; c.beginPath(); c.ellipse(W / 2, H + 80, 460, 120, 0, 0, TAU); c.fill(); c.fillStyle = '#bfc3da'; [[150, 296, 26], [330, 316, 40], [500, 298, 22]].forEach(([x, y, r]) => { c.beginPath(); c.ellipse(x, y, r, r * 0.3, 0, 0, TAU); c.fill(); }); c.restore(); em(c, '🚀', 60 + T * 26, 90 - T * 7, 38, a); };
      s.float([h, g]); s.say(h, '這裡沒有重力！', 1.6);
      s.tick = T => { const a = ease((T - 0.3) / 1.2) * ease((D - T) / 1.2); [h, g].forEach((p, i) => { const v = T * 1.1 + i * 2.4; mid(p, mix(i ? P.B : P.A, (i ? 400 : 200) + 50 * SIN(v), a), mix(FLOOR - 62, 152 + 40 * COS(v * 1.3), a), a * (i ? -1 : 1) * ease((T - 1) / 5) * TAU); }); };
      s.after(3.4, () => s.say(g, '輕飄飄……', 1.6));
      return D;
    },
    E(P, s, h, g) {   // 魔法：變大變小
      const D = 6.6, K = [[0, 1, 1], [1, 1.45, 0.5], [2.6, 0.5, 1.45], [4.2, 1.3, 1.3], [5.6, 1, 1]];
      s.float([h, g]); s.say(h, '變大！變小！', 1.4);
      s.tick = T => { let i = K.length - 1; while (i && K[i][0] > T) i--; const a = K[Math.max(0, i - 1)], b = K[i], k = clamp((T - b[0]) / 0.45, 0, 1), w = 1 + 0.18 * SIN(k * Math.PI * 3) * (1 - k); at(h, P.A, FLOOR, 0, mix(a[1], b[1], ease(k)) * (i ? w : 1)); at(g, P.B, FLOOR, 0, mix(a[2], b[2], ease(k)) * (i ? w : 1)); };
      s.back = (c, T) => { const v = T * 1.8; for (let i = 0; i < 9; i++) { c.globalAlpha = 0.7 * fade(T, D); c.fillStyle = ['#b18bf0', '#ffd84d', '#ff8fb8'][i % 3]; c.beginPath(); c.arc(282 + COS(v + i * TAU / 9) * 230, 180 + SIN(v + i * TAU / 9) * 96, 5, 0, TAU); c.fill(); } c.globalAlpha = 1; };
      K.slice(1).forEach(q => s.after(q[0], () => { s.pop('✨', P.A, 180, 3); s.pop('✨', P.B, 180, 3); tone('boing'); }));
      s.after(2.7, () => s.say(g, '換我變大！', 1.4));
      return D;
    },
    F(P, s, h, g) {   // 疊羅漢
      const D = 6.8, m = 282;
      s.float([h, g]); s.say(g, '我要上去囉！', 1.3);
      s.tick = T => {
        const hx = mix(P.A, m, ease(T / 0.9)), tall = 104, w = T > 1.8 && T < 5.4 ? 0.13 * SIN(T * 3.4) : 0;
        at(h, hx, FLOOR, w * 0.5, 0.92);
        const k = clamp((T - 0.9) / 0.8, 0, 1), d = clamp((T - 5.4) / 0.8, 0, 1);
        const tx = hx + SIN(w * 0.5) * tall + w * 60, ty = FLOOR - tall;
        if (d > 0) at(g, mix(tx, P.B, d), mix(ty, FLOOR, d * d) - SIN(d * Math.PI) * 40, d * TAU, 0.85);
        else at(g, mix(P.B, tx, ease(k)), mix(FLOOR, ty, ease(k)) - SIN(k * Math.PI) * 60, w * 1.4, mix(1, 0.85, k));
      };
      s.after(0.9, () => tone('boing')); s.after(1.9, () => s.say(g, '站穩……站穩……', 1.8)); s.after(3.9, () => { s.act(g, 'happy', 1.4); s.say(g, '好高喔！', 1.3); }); s.after(5.4, () => tone('boing')); s.after(6.1, () => s.pop('✨', P.B, 250, 3));
      return D;
    },
    G(P, s, h, g) {   // 打雪仗
      const D = 6.8, balls = [];
      s.back = (c, T) => { const a = fade(T, D); veil(c, '#dff0ff', a * 0.55); c.save(); c.globalAlpha = a; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 40) c.lineTo(x, 282 + 7 * SIN(x / 60)); c.lineTo(W, H); c.fill(); c.restore(); em(c, '⛄', 590, 244, 78, a); };
      s.front = (c, T) => { const a = fade(T, D); c.save(); c.fillStyle = '#fff'; c.globalAlpha = a * 0.95; for (let i = 0; i < 44; i++) { c.beginPath(); c.arc((i * 71 + 24 * SIN(T * 1.5 + i)) % W, (T * (44 + i % 5 * 12) + i * 41) % H, 2 + i % 3, 0, TAU); c.fill(); } c.strokeStyle = '#a9cdea'; c.lineWidth = 2; balls.forEach(q => { const k = (T - q.t) / 0.7; if (k < 0 || k > 1) return; c.beginPath(); c.arc(mix(q.a, q.b, k), 215 - SIN(k * Math.PI) * 70, 13, 0, TAU); c.fill(); c.stroke(); }); c.restore(); };
      s.say(h, '下雪了！打雪仗！', 1.4); s.go(h, 130, true); s.go(g, 440, true);
      [1.2, 2.2, 3.1, 4.0, 4.6].forEach((t, i) => s.after(t, () => { P.look(); const f = i % 2 ? g : h, o = i % 2 ? h : g; s.act(f, 'play_paws', 0.6); balls.push({ t, a: f.w.dog.x, b: o.w.dog.x }); tone('boing'); s.after(0.68, () => { s.act(o, i < 4 ? 'shake' : 'roll', 1); s.pop('❄️', o.w.dog.x, 200, 4); tone('pop'); if (i === 1) s.say(o, '好冰！', 1); }); }));
      return D;
    },
    H(P, s, h, g) {   // 瞬間移動
      const D = 6.8, X = [[P.A, 470, 120, 300, P.A], [P.B, 130, 500, 420, P.B]], Y = [0, 0, -110, 0, 0], Z = [0, -90, 0, -120, 0];
      s.float([h, g]); s.say(h, '咻！不見了！', 1.3);
      const leg = T => clamp((T - 0.8) / 1.35, 0, 3.999);
      s.tick = T => { const L = leg(T), n = Math.floor(L), k = L - n, a = k < 0.3 ? 1 - k / 0.3 : k < 0.45 ? 0 : Math.min(1, (k - 0.45) / 0.3), q = k < 0.4 ? n : n + 1; [h, g].forEach((p, i) => mid(p, X[i][q], FLOOR + (i ? Z : Y)[q] - 62, (1 - a) * TAU * (i ? -1 : 1), T < 0.8 ? 1 : Math.max(0.02, a))); };
      s.back = (c, T) => { const L = leg(T), n = Math.floor(L), k = L - n; if (T < 0.8 || L >= 3.99) return; [0, 1].forEach(i => [n, n + 1].forEach((q, j) => { const a = j ? clamp((k - 0.3) * 5, 0, 1) * clamp((1 - k) * 6, 0, 1) : clamp(1.6 - k * 3, 0, 1); c.save(); c.translate(X[i][q], FLOOR + (i ? Z : Y)[q] - 58); c.rotate(T * 5); c.globalAlpha = a; ['#8a6be0', '#c9b8ff', '#4b2fae'].forEach((col, z) => { c.strokeStyle = col; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 60 - z * 15, z, z + 4.4); c.stroke(); }); c.restore(); })); };
      [0.8, 2.15, 3.5, 4.85].forEach(t => s.after(t, () => tone('copter')));
      s.after(3.7, () => s.say(g, '我在這裡！', 1.2));
      return D;
    },
    I(P, s, h, g) {   // 搖滾演唱會
      const D = 7;
      s.back = (c, T) => { const a = fade(T, D); veil(c, '#2a1450', a * 0.88); c.save(); ['#ff5fa2', '#ffd84d', '#5fd3ff', '#8dff9a'].forEach((col, i) => { c.globalAlpha = a * 0.3; c.fillStyle = col; const x = 80 + i * 160, e = x + 130 * SIN(T * 1.7 + i * 1.5); c.beginPath(); c.moveTo(x, 0); c.lineTo(e - 50, FLOOR + 12); c.lineTo(e + 50, FLOOR + 12); c.fill(); }); c.restore(); em(c, '🥁', 284, 262, 62, a); em(c, '🎸', P.A - 74, 250 + 6 * SIN(T * 9), 56, a); em(c, '🎹', P.B + 80, 262, 56, a); };
      s.front = (c, T) => { const a = fade(T, D); c.save(); c.globalAlpha = a; c.fillStyle = '#180a30'; for (let i = 0; i < 15; i++) { const x = 20 + i * 43, y = H - 8 + 5 * SIN(T * 7 + i); c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fill(); c.fillRect(x - 21, y - 26 + 6 * SIN(T * 7 + i * 2), 6, 28); } c.restore(); };
      s.say(h, '大家準備好了嗎？', 1.5); s.act(h, 'dance', 6.4); s.act(g, 'dance', 6.4);
      for (let i = 0; i < 12; i++) s.after(0.9 + i * 0.45, () => { s.pop('🎵', i % 2 ? P.A : P.B, 140); tone(['yip', 'pop', 'boing', 'pop'][i % 4]); });
      s.after(4.4, () => s.say(g, '安可！安可！', 1.6));
      return D;
    },
    J(P, s, h, g) {   // 煙火晚會
      const D = 7.2, F = [];
      s.back = (c, T) => { const a = fade(T, D); veil(c, '#10163c', a * 0.94); starsBg(c, T, a * 0.7); F.forEach(f => { const k = (T - f.t) / 1.5; if (k < 0 || k > 1) return; c.save(); c.globalAlpha = a * (1 - k * k); c.fillStyle = f.c; for (let i = 0; i < 30; i++) { const r = f.r * (1 - (1 - k) * (1 - k)) * (i % 2 ? 1 : 0.62), v = i * TAU / 30; c.beginPath(); c.arc(f.x + COS(v) * r, f.y + SIN(v) * r + k * k * 26, 3.6 * (1 - k * 0.6), 0, TAU); c.fill(); } c.restore(); }); };
      s.say(h, '抬頭看！', 1.3); s.act(h, 'sit', 5.4); s.act(g, 'sit', 5.4);
      for (let i = 0; i < 9; i++) s.after(0.7 + i * 0.6, () => { F.push({ t: 0.7 + i * 0.6, x: [150, 440, 300, 540, 90, 380, 220, 500, 300][i], y: 60 + (i * 37) % 70, r: 70 + (i % 3) * 16, c: ['#ff6b8b', '#ffd84d', '#6fd3ff', '#9dff9a', '#d59bff'][i % 5] }); tone(i % 2 ? 'pop' : 'boing'); });
      s.after(2.6, () => s.say(g, '哇！好漂亮！', 1.8));
      s.after(5.6, () => { P.look(); s.act(h, 'happy', 1.4); s.act(g, 'happy', 1.4); });
      return D;
    }
  };
  // [代號, 圖示, 名字, 帶回來的紀念品, 看哪個數字, 要多少, 怎麼學會]
  const DUR = { v: 10.4, j: 9.8, m: 9.8, k: 9.8, b: 5.6, s: 5.2, d: 4.8, f: 4.2, r: 4.6, 1: 6.8, 2: 6.8, 3: 6.6, 4: 6.4, 5: 6.6, 6: 7, 7: 7, 8: 6.6, 9: 6.4, A: 7, B: 6.8, C: 6.8, D: 7, E: 6.6, F: 6.8, G: 6.8, H: 6.8, I: 7, J: 7.2 };   // 每一種演幾秒（和 PLAY 回傳的一樣，自動測試會核對）
  const T0 = [['b', '⚽', '傳皮球', '小皮球'], ['s', '🥣', '吃點心', '一片餅乾'], ['d', '🎵', '跳舞', '舞會彩帶'], ['f', '🙌', '擊掌', '掌印卡'], ['r', '💨', '追追跑', '一片葉子'],
    ['j', '😆', '說笑話', '一個笑話'], ['m', '😊', '聊心情', '一張加油卡'], ['k', '💡', '分享妙招', '一張妙招卡']];
  const T3 = [['v', '🏠', '參觀收藏', '一張參觀券']];   // v3.120.0
  const T1 = [['🎭', '小舞台劇', '劇場門票'], ['🐠', '海底潛水', '漂亮貝殼'], ['✋', '紅綠燈', '守規矩獎章'], ['🌈', '畫彩虹', '彩虹色鉛筆'], ['📢', '波浪舞', '小喇叭'], ['🔢', '跳高比賽', '跳高紀錄卡'], ['🎂', '疊蛋糕', '一塊蛋糕'], ['👥', '分身術', '分身卷軸'], ['📋', '抽籤驚喜', '幸運籤']];
  const T2 = [
    ['A', '🧗', '飛簷走壁', '功夫頭帶', 'eng', 10, '英語單字闖關完成 10 課'],
    ['B', '🎈', '氣球飛行', '一顆氣球', 'hw', 20, '自我打卡累積 20 項'],
    ['C', '🛹', '滑板特技', '滑板貼紙', 'math', 10, '數學教室的關卡完成 10 次'],
    ['D', '🚀', '太空漫步', '月球石頭', 'lab', 2, '2 個互動實驗室各完成 3 個任務'],
    ['E', '🪄', '變大變小', '魔法棒', 'type', 15, '打字練習完成 15 回'],
    ['F', '🎪', '疊羅漢', '馬戲團徽章', 'days', 15, '累積學習 15 天'],
    ['G', '⛄', '打雪仗', '小雪人', 'streak', 7, '連續學習 7 天'],
    ['H', '🌀', '瞬間移動', '傳送門鑰匙', 'paint', 20, '小畫家魔法學院拿到 20 關的星星'],
    ['I', '🎸', '搖滾演唱會', '搖滾撥片', 'figs', 5, '國語扭蛋機收集 5 種公仔'],
    ['J', '🎆', '煙火晚會', '仙女棒', 'xp', 3000, '累積 3000 經驗值']
  ];
  const ACTS = T0.map(a => ({ c: a[0], ico: a[1], name: a[2], gift: a[3], kind: 'base' }))
    .concat(T1.map((a, i) => ({ c: String(i + 1), ico: a[0], name: a[1], gift: a[2], kind: 'scr', bit: i })))
    .concat(T2.map((a, i) => ({ c: a[0], ico: a[1], name: a[2], gift: a[3], kind: 'idea', bit: 9 + i, key: a[4], need: a[5], how: a[6] })))
    .concat(T3.map(a => ({ c: a[0], ico: a[1], name: a[2], gift: a[3], kind: 'base' })));
  const ACT = Object.fromEntries(ACTS.map(a => [a.c, a]));
  const IDEAS = T2.length;
  // 學會哪些：stats() 由 app.js 給 { xp, stars, eng, hw, math, lab, type, days, streak, paint, figs, ch: [[得到星星的關數, 全部關數] ×9] }
  // all：超級 VIP（老師展示），全部都會
  function skills(st, all) {
    return ACTS.map(a => {
      const [got, need] = a.kind === 'base' ? [1, 1] : a.kind === 'scr' ? ((st.ch || [])[a.bit] || [0, 1]) : [+st[a.key] || 0, a.need];
      return Object.assign({}, a, { got: all ? need : Math.min(got, need), need, ok: !!all || got >= need, how: a.kind === 'scr' ? `Scratch 積木教室第 ${a.bit + 1} 章，每一關都拿到星星` : a.how || '' });
    });
  }
  const maskOf = list => list.reduce((m, a) => (a.ok && a.bit != null ? m + 2 ** a.bit : m), 0);
  const hasBit = (m, b) => Math.floor(m / 2 ** b) % 2 === 1;
  const staySec = list => Math.min(DAY_SEC, BASE_SEC + STEP_SEC * Math.floor(list.filter(a => a.kind === 'idea' && a.ok).length / STEP_N));

  // ── 今天的紀錄 ──
  // o：{ getState, save, addStars(n, 說明), stats }
  function makeStore(o) {
    const rest = n => Math.max(0, Math.floor((DAY_SEC - n) / STEP_SEC) * STEP_SEC);   // 今天剩下的時間（半分鐘為單位）
    const root = () => { const st = o.getState(); if (!st.visit || typeof st.visit !== 'object' || Array.isArray(st.visit)) st.visit = {}; const v = st.visit; if (!v.days || typeof v.days !== 'object' || Array.isArray(v.days)) v.days = {}; if (!/^[a-z0-9]{6}$/.test(v.vid || '')) v.vid = newId(); return v; };
    const day = () => { const v = root(), t = today(), d = v.days[t] || (v.days[t] = {}); ['out', 'inn', 'sent', 'got', 'luck', 'until'].forEach(k => { if (typeof d[k] !== 'number' || !isFinite(d[k]) || d[k] < 0) d[k] = 0; }); ['trips', 'codes'].forEach(k => { if (!d[k] || typeof d[k] !== 'object') d[k] = {}; }); Object.keys(v.days).sort().slice(0, -KEEP_DAYS).forEach(k => { delete v.days[k]; }); return d; };
    const vip = () => !!(o.vip && o.vip());   // v3.121.0：超級 VIP＝老師展示用，不看經驗值、不算每天的時間
    const st = {
      vip, day, vid: () => root().vid, save: () => o.save(), stars: () => o.getState().stars || 0,
      list: () => skills(o.stats(), vip()), open: () => vip() || (+o.stats().xp || 0) > NEED_XP,
      outLeft: () => (vip() ? DAY_SEC : rest(day().out)), inLeft: () => (vip() ? DAY_SEC : rest(day().inn)),
      // 寵物還要幾秒才回家（0＝在家）。只看不寫，網站每秒會問一次；時鐘被調過、差太多就當作在家
      awayLeft() { const v = o.getState().visit, d = v && v.days && v.days[today()], k = d && d.trips && d.trips[d.last], n = k === 1 || k === 2 ? (d.until - Date.now()) / 1000 : 0; return n > 0 && n <= DAY_SEC + HOME_SEC + 5 ? Math.ceil(n) : 0; },
      // 時間到了就回家、抽紀念品。沒有寵物在外面（或還沒到）就回傳 null
      // 回傳 { kind: 'thing'｜'star'｜'claw', n, ico, text, sent（有沒有送星星） }；老師展示每次都抽，星星不加進紀錄
      settle() {
        const v = o.getState().visit, q = v && v.days && v.days[today()], k = q && q.trips && q.trips[q.last];
        if ((k !== 1 && k !== 2) || st.awayLeft()) return null;
        const d = day(), key = today().replace(/(....)(..)(..)/, '$1-$2-$3') + '@v', mask = maskOf(st.list()), any = ACTS.filter(a => a.kind === 'base' || (a.bit != null && hasBit(mask, a.bit))), g = any[Math.floor(Math.random() * any.length)];
        let r = Math.random(), w = 'thing';
        if (vip() || d.luck < 1) { d.luck = 1; w = (LUCK.find(x => (r -= x[0]) < 0) || LUCK[0])[1]; }
        d.trips[d.last] = 3;
        if (w === 'claw' && !(o.clawGive && o.clawGive(key))) w = 1;   // 今天已經有代幣了，改成 1 顆星星
        if (typeof w === 'number' && !vip()) o.addStars(w, '帶回來的紀念品');
        o.save();
        return Object.assign({ sent: k === 2 }, w === 'claw' ? { kind: 'claw', n: 1, ico: '🕹️', text: '1 枚夾娃娃機代幣' } : w === 'thing' ? { kind: 'thing', n: 0, ico: g.ico, text: g.gift } : { kind: 'star', n: w, ico: '⭐', text: `${w} 顆星星` });
      },
      // 下一則聊天：照順序輪流，每個人從不同的地方開始，全部說過一遍才會重複。mask＝兩個人會的（Scratch 妙招要有人學完那一章）
      talk(kind, mask) {
        const v = root(), all = TALK[kind];
        if (!v.talk || typeof v.talk !== 'object') v.talk = {};
        for (let i = 0; i < all.length; i++) {
          const n = v.talk[kind] = (+v.talk[kind] || 0) + 1, q = all[(n + parseInt(v.vid.slice(0, 3), 36)) % all.length];
          if (kind !== 'k') return q;
          if (q[0] === '' || hasBit(mask, +q[0])) return q.slice(1);
        }
        return all[0].slice(-3);
      },
      next: () => { const v = root(); if (!v.talk || typeof v.talk !== 'object') v.talk = {}; const n = v.talk.v = (+v.talk.v || 0) + 1; o.save(); return n; },   // 第幾次參觀
      add: (n, why) => o.addStars(n, why)
    };
    return st;
  }

  // ── QR 內容（全部用英文和數字：中文會讓 QR 變密，有的讀取程式還會變亂碼）──
  // list：認得的寵物 { pid: { code, name, variants:[], outfits:{代號:位置} } }；wears：裝飾代號→位置；skins：立牌造型
  // 寵物用 code、顏色用「第幾個」，兩者用了就不要改
  function makeCodec(list, wears, skins) {
    // 代碼用的編號：每一種寵物＋顏色（立牌＝造型）一個號碼。兩邊版本不一樣（種類數不同）時檢查碼會對不上，不會變成別隻
    const pids = Object.keys(list), looks = [];
    pids.forEach(k => (k === 'standee' ? skins : list[k].variants.length ? list[k].variants : ['']).forEach(v => looks.push([k, v])));
    const naked = () => ({ head: 'none', face: 'none', neck: 'none' });
    // 代碼：5 碼數字＝十萬種。先把內容排成一個數字 v，乘上 span 再加檢查碼（日期一起算，只有當天能用），最後打散，看起來才不會每次都差不多
    const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return h >>> 0; };
    const SECS = (DAY_SEC - BASE_SEC) / STEP_SEC + 1, ALL = looks.length * SECS * 4, FULL = 10 ** GO_LEN, SPAN = Math.floor(FULL / ALL), MUL = 48271;   // MUL 和 10 互質，才還原得回來
    const UNMUL = (() => { let r = 1, b = MUL, e = 39999; while (e) { if (e & 1) r = r * b % FULL; b = b * b % FULL; e >>= 1; } return r; })();   // φ(100000)＝40000
    const check = v => hash(v + '/' + looks.length + '/' + today()) % SPAN, shift = () => hash('go' + today()) % FULL;
    const flags = x => (x.star ? 1 : 0) + (x.short ? 2 : 0) + (x.fair ? 4 : 0);   // 4＝遊樂場的代碼（v3.169.0）
    const byCode = {};
    Object.keys(list).forEach(k => { byCode[list[k].code] = k; });
    const pet = p => [list[p.pid].code, Math.max(0, list[p.pid].variants.indexOf(p.variant)), Object.values(p.outfits || {}).join(','),
      ['head', 'face', 'neck'].map(k => (p.wear && p.wear[k] && p.wear[k] !== 'none' ? p.wear[k] : '')).join(','), p.pid === 'standee' ? p.skin || '' : ''];
    function readPet(a) {
      const [code, vi, outs, wr, skin] = a, pid = has(byCode, code) ? byCode[code] : '', d = pid && list[pid];
      if (!d) return null;
      const outfits = {}, wear = { head: 'none', face: 'none', neck: 'none' };
      (outs || '').split(',').forEach(id => { if (has(d.outfits, id)) outfits[d.outfits[id]] = id; });
      (wr || '').split(',').forEach(id => { if (has(wears, id)) wear[wears[id]] = id; });
      return { pid, variant: d.variants[+vi] || d.variants[0] || '', outfits, wear, skin: skins.includes(skin) ? skin : (skins[0] || ''), guest: true };
    }
    return {
      goCode(p, x) {
        const i = Math.max(0, looks.findIndex(l => l[0] === p.pid && l[1] === (p.pid === 'standee' ? p.skin : list[p.pid].variants.length ? p.variant : '')));
        const v = (i * SECS + (x.sec - BASE_SEC) / STEP_SEC) * 4 + flags(x);
        return String(((v * SPAN + check(v)) * MUL + shift()) % FULL).padStart(GO_LEN, '0');
      },
      readCode(text) {
        const s = String(text || '');
        if (!/^\d+$/.test(s) || s.length !== GO_LEN) return null;
        const n = (+s - shift() + FULL) % FULL * UNMUL % FULL, v = Math.floor(n / SPAN);
        if (v >= ALL || n % SPAN !== check(v)) return null;
        const f = v % 4, q = Math.floor(v / 4), l = looks[Math.floor(q / SECS)], st = l[0] === 'standee';
        return { kind: 'go', code: s, sec: BASE_SEC + q % SECS * STEP_SEC, mask: 0, star: (f & 1) > 0, short: (f & 2) > 0, pet: { pid: l[0], variant: st ? '' : l[1], outfits: {}, wear: naked(), skin: st ? l[1] : skins[0] || '', guest: true } };
      },
      // x：{ vid, sec, mask, star, short（自己選比較短的，不是絕招不夠） }
      go: (id, p, x) => [MARK, 'G', id, today(), x.vid, x.sec, x.mask.toString(36), flags(x)].concat(pet(p)).join('|'),
      read(text) {
        const a = String(text || '').split('|');
        if (String(text).length > 400 || a[0] !== MARK || !/^[a-z0-9]{2}$/.test(a[2] || '')) return null;
        const old = a[3] !== today();
        if (a[1] === 'G' && a.length === 13) {
          const p = readPet(a.slice(8)), sec = parseInt(a[5], 10), mask = parseInt(a[6], 36), f = +a[7] || 0;
          return p && sec >= BASE_SEC && sec <= DAY_SEC && sec % STEP_SEC === 0 && mask >= 0 && mask < 2 ** 19 ? { kind: f & 4 ? 'fair' : 'go', id: a[2], old, vid: a[4], sec, mask, star: f % 2 === 1, short: (f & 2) > 0, pet: p } : null;
        }
        return null;
      }
    };
  }
  const GO_LEN = 5;   // 代碼：5 碼數字
  // ── ☁️ 5 碼通用（v3.125.0）：放上去 put、拿回來 get。連不上會丟出錯誤；雲端有回答就回傳它的答案 ──
  const cloud = {
    async post(body, ms) {
      const url = (window.PUPPY_CLOUD || {}).scriptUrl, ctl = typeof AbortController === 'function' ? new AbortController() : null, t = ctl && setTimeout(() => ctl.abort(), ms);
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctl ? ctl.signal : undefined });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return await r.json();
      } finally { clearTimeout(t); }
    },
    put: (c, k, d) => cloud.post({ a: 'vzPut', c, k, d }, 9000),
    get: code => cloud.post({ a: 'vzGet', code }, 12000)
  };
  let noCloud = false;   // 老師的雲端還沒更新：這次打開網頁就不再試，馬上用不連網的 5 碼
  const TEST = /[?&](selftest|apptest)=1/.test(location.search);   // 自動測試不連真的雲端
  const net = () => (TEST || noCloud || !(window.PUPPY_CLOUD || {}).scriptUrl ? null : cloud);
  const tripId = n => n.toString(36).padStart(2, '0');                       // 出門的號碼：0～127
  const newTrip = used => { let id; do id = tripId(Math.floor(Math.random() * 128)); while (has(used, id)); return id; };
  function newId() {
    const b = new Uint8Array(6);
    crypto.getRandomValues(b);
    return [...b].map(x => (x % 36).toString(36)).join('');
  }
  function qrSvg(text) {
    const q = window.qrcode(0, 'M');   // M：螢幕反光、有點模糊也讀得到
    q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 6, margin: 24, scalable: true });
  }

  // ── 房間（背景只畫一次）──
  const ROOMS = {
    green: { wall: '#cfeedd', wall2: '#bfe5d0', floor: '#e9c79a', line: '#d3ab78', rug: '#f59a5b', rug2: '#ffd1a6', door: '#b8703a' },
    blue: { wall: '#cfe6fa', wall2: '#bedaf3', floor: '#e6cfa8', line: '#ceb185', rug: '#7a6bd1', rug2: '#cfc7f4', door: '#3d8fd6' }
  };
  // home：主人的收藏（app.js 給，v3.120.0）。有的話牆上、地上擺主人自己的東西，沒有就是原本的房間
  function room(c, k, home) {
    const r = ROOMS[k];
    c.fillStyle = r.wall; c.fillRect(0, 0, W, H);
    c.fillStyle = r.wall2; for (let x = 0; x < W; x += 64) c.fillRect(x, 0, 32, 238);
    c.fillStyle = r.floor; c.fillRect(0, 238, W, H - 238);
    c.strokeStyle = r.line; c.lineWidth = 2;
    [262, 292, 324].forEach(y => { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); });
    c.fillStyle = '#fff'; c.fillRect(0, 230, W, 9);
    // 窗戶
    c.save(); if (home) { c.translate(-27, 5); c.scale(0.6, 0.72); }
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(64, 34, 150, 116, 10); c.fill();
    const g = c.createLinearGradient(0, 42, 0, 142); g.addColorStop(0, '#7cc6f5'); g.addColorStop(1, '#dff3ff');
    c.fillStyle = g; c.fillRect(73, 43, 132, 98);
    c.fillStyle = '#7ccf8f'; c.beginPath(); c.ellipse(110, 146, 60, 26, 0, Math.PI, TAU); c.ellipse(180, 146, 42, 34, 0, Math.PI, TAU); c.save(); c.clip(); c.fillRect(73, 43, 132, 98); c.restore();
    c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(178, 66, 12, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.fillRect(136, 43, 6, 98); c.fillRect(73, 89, 132, 6);
    c.restore();
    if (!home) {   // 畫
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(292, 52, 92, 72, 6); c.fill();
    c.fillStyle = r.rug2; c.fillRect(300, 60, 76, 56);
    c.fillStyle = r.rug; c.beginPath(); c.arc(338, 94, 13, 0, TAU); [[-16, -12], [-6, -20], [6, -20], [16, -12]].forEach(([x, y]) => { c.moveTo(344 + x, 94 + y); c.arc(338 + x, 94 + y, 6, 0, TAU); }); c.fill();
    }
    // 地毯
    c.fillStyle = r.rug; c.beginPath(); c.ellipse(268, 300, 218, 28, 0, 0, TAU); c.fill();
    c.fillStyle = r.rug2; c.beginPath(); c.ellipse(268, 300, 192, 21, 0, 0, TAU); c.fill();
    if (home) window.PuppyHome.draw(c, home);
  }
  function door(c, k, open) {
    const r = ROOMS[k], x = DOOR - 50, y = 66, w = 100, h = 172;
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - 9, y - 9, w + 18, h + 9, [12, 12, 0, 0]); c.fill();
    c.fillStyle = '#ffe9a8'; c.fillRect(x, y, w, h);
    c.fillStyle = '#9ed7a5'; c.fillRect(x, y + 120, w, h - 120);
    const dw = w * (1 - 0.8 * open);
    c.fillStyle = r.door; c.beginPath(); c.moveTo(x, y); c.lineTo(x + dw, y - 6 * open); c.lineTo(x + dw, y + h + 8 * open); c.lineTo(x, y + h); c.fill();
    if (open < 0.5) {
      c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.roundRect(x + 16, y + 18, dw - 32, 54, 6); c.roundRect(x + 16, y + 88, dw - 32, 62, 6); c.fill();
      c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(x + dw - 12, y + 92, 6, 0, TAU); c.fill();
    }
  }

  // ── 舞台：房間裡的 1～2 隻寵物 ──
  // 🔊 對話聲音：主人高一點、快一點，客人低一點、慢一點；裝置有兩種臺灣國語的聲音就一隻一種
  const hush = () => { try { window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ } };
  function speak(text, isHost) {
    try {
      const sy = window.speechSynthesis, u = new SpeechSynthesisUtterance(String(text).replace(/\|/g, '')), L = sy.getVoices().filter(v => /^zh[-_](TW|Hant)/i.test(v.lang)), v = isHost ? L[0] : L[1] || L[0];
      if (sy.pending) sy.cancel();   // 前面的還沒輪到就先不說，才不會越說越慢
      u.lang = 'zh-TW'; if (v) u.voice = v;
      u.pitch = isHost ? 1.6 : 0.7; u.rate = isHost ? 1.25 : 1.1;
      sy.speak(u);
    } catch (e) { /* 這台不會說話就算了 */ }
  }
  class Stage {
    constructor(cv, roomKey, home) {
      this.cv = cv; this.k = roomKey; this.home = window.PuppyHome && home ? home : null; this.ctx = cv.getContext('2d');
      const d = clamp(window.devicePixelRatio || 1, 1, 2);
      cv.width = W * d; cv.height = H * d; this.d = d;
      const make = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; return c; };
      this.bg = make(); this.tmp = make();
      this.paint();
      this.open = 0; this.wantOpen = 0; this.host = null; this.guest = null; this.fx = []; this.timers = []; this.t = 0; this.t0 = 0;
      this.clear();
    }
    // 背景畫一次就好；圖示字型、夥伴的圖晚一點才下載好，所以會再補畫一次
    paint() { const b = this.bg.getContext('2d'); b.setTransform(this.d, 0, 0, this.d, 0, 0); room(b, this.k, this.home); }
    get T() { return this.t - this.t0; }
    pet(look, x, dir) {
      const p = { look, w: window.PuppyStage.newPet(W, H, FLOOR, S, x), alpha: 1, want: 1, say: '', sayT: 0, fx: null, clones: null };
      p.w.dog.dir = dir;
      return p;
    }
    after(sec, fn) { this.timers.push([this.t + sec, fn]); }
    // 收拾乾淨：互動用的東西都拿掉，飛起來的寵物放回地上
    clear() {
      this.timers = []; this.ball = null; this.bowl = null; this.glow = 0; this.back = null; this.front = null; this.tick = null; this.nc = 0;
      [this.host, this.guest].forEach(p => {
        if (!p) return;
        p.w.bowl = null; p.clones = null;
        const d = p.w.dog; p.held = null;
        if (d.state === 'held' || d.state === 'fall') { d.x = clamp(d.state === 'held' ? d.hx : d.fx, 70, W - 70); d.th = 0; d.setState('idle', 99); }   // 正被拎著：先放回地上
        if (p.fx) { p.w.W = W; p.w.dog.x = clamp(p.fx.x, 70, W - 70); p.w.dog.setState('idle', 99); p.fx = null; }
      });
    }
    act(p, name, dur) { if (p) window.PuppyStage.act(p.w, name, dur); }
    go(p, x, run) { if (!p) return; this.act(p, run ? 'run' : 'walk', 8); p.w.dog.target = x; }
    // 這幾隻的位置由互動自己決定（飛、跳、轉）；dash＝腳一直跑
    float(list) { list.forEach(p => { this.act(p, 'idle', 99); p.fx = { x: p.w.dog.x, y: FLOOR, rot: 0, sc: 1 }; }); }
    dash(list) { list.forEach(p => { p.w.W = 1e6; this.act(p, 'run', 99); p.w.dog.target = 9e5; p.w.dog.dir = 1; }); }
    face(p, x) { if (p) p.w.dog.dir = x >= p.w.dog.x ? 1 : -1; }
    say(p, text, sec = 2.6) { if (p) { p.say = text; p.sayT = sec; if (this.voice) speak(text, p !== this.guest); } }
    // 點到哪一隻（客人畫在前面，先看客人）
    pick(x, y) { return [this.guest, this.host].find(p => p && p.want === 1 && p.alpha > 0.9 && (p.fx ? Math.hypot(x - p.fx.x, y - p.fx.y + 62) < 72 * p.fx.sc : window.PuppyStage.hit(p.w, x, y))) || null; }
    pop(ch, x, y, n = 1) { for (let i = 0; i < n; i++) this.fx.push({ ch, x: x + (Math.random() - 0.5) * 40 * (n > 1), y, vx: (Math.random() - 0.5) * 50, vy: -60 - Math.random() * 50, life: 1.3 }); }
    // 寵物身上的一點 → 畫面上的位置
    spot(p, x, y) { const f = p.fx; if (!f) return [x, y]; const a = (x - p.w.dog.x) * f.sc, b = (y - FLOOR) * f.sc; return [f.x + a * COS(f.rot) - b * SIN(f.rot), f.y + a * SIN(f.rot) + b * COS(f.rot)]; }
    top(p) { const d = p.w.dog, q = d.qqTop || [d.rendered.head[0], d.rendered.head[1] - 30 * S]; return this.spot(p, q[0], q[1]); }
    step(dt) {
      this.t += dt;
      const due = this.timers.filter(x => x[0] <= this.t);
      this.timers = this.timers.filter(x => x[0] > this.t);
      due.forEach(x => x[1]());
      if (this.tick) this.tick(this.T);
      this.open += (this.wantOpen - this.open) * Math.min(1, dt * 7);
      [this.host, this.guest].forEach((p, i) => {
        if (!p) return;
        const o = i ? this.host : this.guest;
        p.w.mouse = p.held ? p.held : o && !p.fx ? { x: o.w.dog.x, y: FLOOR - 60 * S } : { x: p.w.dog.x + p.w.dog.dir * 200, y: FLOOR - 60 };   // 兩隻互相看
        window.PuppyStage.step(p.w, dt);
        p.alpha += clamp(p.want - p.alpha, -dt * 2.5, dt * 2.5);
        p.sayT = Math.max(0, p.sayT - dt);
        p.w.particles.forEach(q => { q.x += q.vx * dt * 60; q.y += q.vy * dt * 60; q.life -= dt; });
        p.w.particles = p.w.particles.filter(q => q.life > 0);
      });
      this.fx.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; });
      this.fx = this.fx.filter(q => q.life > 0);
      const b = this.ball;
      if (b && b.t < b.dur) { b.t = Math.min(b.dur, b.t + dt); if (b.t >= b.dur) b.done(); }
    }
    draw() {
      const c = this.ctx, d = this.d;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
      c.drawImage(this.bg, 0, 0);
      c.setTransform(d, 0, 0, d, 0, 0);
      door(c, this.k, this.open);
      if (this.glow > 0) {
        ['#ff7eb6', '#ffd84d', '#6fd3ff'].forEach((col, i) => { c.fillStyle = col; c.globalAlpha = 0.2; const x = 270 + SIN(this.t * 2 + i * 2.1) * 130; c.beginPath(); c.moveTo(150 + i * 120, 0); c.lineTo(x - 70, FLOOR + 12); c.lineTo(x + 70, FLOOR + 12); c.fill(); });
        c.globalAlpha = 1;
      }
      if (this.back) { c.save(); this.back(c, this.T); c.restore(); }
      [this.host, this.guest].forEach(p => {
        if (!p || p.alpha <= 0.01) return;
        if (p.alpha >= 0.99 && !p.clones) { this.one(c, p); return; }
        const t = this.tmp.getContext('2d');
        t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, this.tmp.width, this.tmp.height); t.setTransform(d, 0, 0, d, 0, 0);
        this.one(t, p);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = p.alpha;
        (p.clones || []).concat([[0, 0]]).forEach(q => c.drawImage(this.tmp, q[0] * d, q[1] * d)); c.restore();
      });
      if (this.bowl) {
        const x = this.bowl.x, f = Math.max(0, ...[this.host, this.guest].map(p => (p && p.w.bowl ? p.w.bowl.food : 0)));
        c.fillStyle = '#b5793f'; c.beginPath(); c.ellipse(x, FLOOR - 15, 27, 13 * f + 0.1, 0, Math.PI, TAU); c.fill();
        c.fillStyle = '#ff6b6b'; c.beginPath(); c.moveTo(x - 36, FLOOR - 17); c.lineTo(x + 36, FLOOR - 17); c.lineTo(x + 27, FLOOR + 5); c.lineTo(x - 27, FLOOR + 5); c.fill();
      }
      const b = this.ball;
      if (b) {
        const k = b.t / b.dur, x = b.a + (b.b - b.a) * k, y = FLOOR - 50 - SIN(k * Math.PI) * 105;
        c.fillStyle = 'rgba(40,30,20,.16)'; c.beginPath(); c.ellipse(x, FLOOR + 2, 13, 4, 0, 0, TAU); c.fill();
        c.save(); c.translate(x, y); c.rotate(this.t * 7);
        c.fillStyle = '#ff5252'; c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 16, -0.35, 0.35); c.arc(0, 0, 16, Math.PI - 0.35, Math.PI + 0.35); c.fill(); c.restore();
      }
      if (this.front) { c.save(); this.front(c, this.T); c.restore(); }
      [this.host, this.guest].forEach(p => p && p.w.particles.forEach(q => { const [x, y] = this.spot(p, q.x, q.y); em(c, { heart: '❤️', note: '🎵', zzz: '💤' }[q.kind] || '✨', x, y, 22, q.life / q.maxLife); }));
      // 對話框：兩隻都在說話時一高一低，不會疊在一起
      const talk = [this.host, this.guest].filter(p => p && p.sayT > 0 && p.alpha > 0.5);
      talk.forEach((p, i) => {
        const [x0, y0] = this.top(p);
        c.font = `bold 20px ${TEXT}`;
        const all = c.measureText(p.say).width, rows = [];
        if (p.say.includes('|')) rows.push(...p.say.split('|'));
        else if (all <= 260) rows.push(p.say);
        else {   // 太長就分兩行：在中間附近找標點，不要把英文字和數字切開
          const m = p.say.length / 2, ok = k => !/[A-Za-z0-9＋×÷＝]/.test(p.say[k - 1]) || !/[A-Za-z0-9＋×÷＝]/.test(p.say[k]);
          let cut = 0, best = 99;
          for (let k = 3; k < p.say.length - 2; k++) { if (!ok(k) || /[，。！？、」）：…]/.test(p.say[k]) || /[「（]/.test(p.say[k - 1])) continue; const d = Math.abs(k - m) - (/[，。！？：]/.test(p.say[k - 1]) ? 3.5 : 0); if (d < best) { best = d; cut = k; } }
          rows.push(p.say.slice(0, cut).trim(), p.say.slice(cut).trim());
        }
        const w = Math.max(...rows.map(q => c.measureText(q).width)) + 30, half = 6 + rows.length * 13, x = clamp(x0, w / 2 + 8, W - w / 2 - 8), y = clamp(y0 - 13 - half, 9 + half + (talk.length > 1 && i ? 44 : 0), 250);
        c.fillStyle = '#fffdf8'; c.strokeStyle = p === this.host ? '#2fa86b' : '#f0883e'; c.lineWidth = 3;
        c.beginPath(); c.roundRect(x - w / 2, y - half, w, half * 2, 16); c.fill(); c.stroke();
        c.fillStyle = '#4a3b32'; c.textAlign = 'center'; c.textBaseline = 'middle'; rows.forEach((q, k) => c.fillText(q, x, y + 1 + (k - (rows.length - 1) / 2) * 26));
      });
      this.fx.forEach(q => em(c, q.ch, q.x, q.y, 28, q.life / 1.3));
    }
    // 同一套 3D、立牌程式畫兩隻：畫之前換上這一隻的顏色、造型，畫完換回來。客人的立牌只畫笑臉，不會貼上這台平板的照片
    one(c, p) {
      const old = window.PUPPY_3D, l = p.look, f = p.fx, run = () => window.PuppyStage.draw(p.w, c, l.pid, l.wear);
      p.w.noShadow = !!f;
      c.save();
      if (f) {
        const k = Math.max(0.3, 1 - (FLOOR - f.y) / 320) * f.sc;
        c.fillStyle = 'rgba(40,30,20,.16)'; c.beginPath(); c.ellipse(f.x, FLOOR + 3, 56 * k, 7 * k, 0, 0, TAU); c.fill();
        c.translate(f.x, f.y); c.rotate(f.rot); c.scale(f.sc, f.sc); c.translate(-p.w.dog.x, -FLOOR);
      }
      if (old) window.PUPPY_3D = Object.assign({}, old, { look: () => ({ variant: l.variant, outfits: l.outfits || {} }) });
      try { if (l.pid === 'standee' && window.PuppyStandee) window.PuppyStandee.dress(l.skin, !!l.guest, run); else run(); } finally { window.PUPPY_3D = old; c.restore(); }
    }
  }

  // ── 作客的流程 ──
  // o：{ sec 玩幾秒, acts 可以玩的代號[], nameOf, bye 客人離開前說的話, gift：'' 沒有／'ok' 收下星星／'full' 今天收過了, onEnd(玩了哪些) }
  const BYE_SEC = 7.4;   // 說再見要幾秒
  class Party {
    constructor(st, look, o) {
      Object.assign(this, { st, o, left: o.sec, done: [], queue: [], busy: true, over: false, now: '', ready: false, free: 0 });
      const g = st.guest = st.pet(look, DOOR, -1), h = st.host;
      this.A = 180; this.B = 384;   // 兩隻平常站的位置
      g.alpha = 0; g.want = 0;
      st.clear(); st.wantOpen = 1;
      tone('pop');
      st.act(h, 'idle', 99); st.face(h, W); st.say(h, '叮咚！有客人！', 1.8);
      st.after(0.7, () => { g.want = 1; });
      st.after(1.2, () => { st.go(g, this.B, false); st.say(g, `我是${o.nameOf(look.pid)}，來玩囉！`, 2.6); });
      st.after(1.9, () => { st.go(h, this.A, true); });
      st.after(3.6, () => { st.wantOpen = 0; this.look(); st.act(h, 'happy', 1.6); st.act(g, 'happy', 1.6); st.pop('❤️', 280, 170, 3); tone('yip'); });
      if (o.gift) {
        st.after(4.8, () => { st.say(g, '這顆星星送給你！', 1.9); st.pop('⭐', 280, 190, o.gift === 'ok' ? 3 : 1); tone('pop'); });
        st.after(6.6, () => { st.say(h, o.gift === 'ok' ? '謝謝你！' : '今天收過了，心意收到！', 1.8); st.act(h, 'happy', 1.6); });
      }
      st.after(o.gift ? 8.2 : 5.0, () => { this.busy = false; this.ready = true; });
    }
    // 交給學生玩：正在表演的先停下來
    hold(sec) {
      if (!this.ready || this.bye || this.over) return false;
      if (!this.free) { const s = this.st; s.clear(); this.now = ''; this.busy = true; [s.host, s.guest].forEach(p => { s.act(p, 'idle', 99); p.sayT = 0; }); }
      this.free = sec; return true;
    }
    look() { const s = this.st; s.host.w.dog.dir = 1; s.guest.w.dog.dir = -1; }
    fits(c) { return this.left >= DUR[c] + BYE_SEC + 0.8; }        // 玩得完，還留時間說再見
    want(c) { if (!this.over && !this.bye && this.o.acts.includes(c) && this.queue.length < 2) { this.queue.push(c); if (this.free > 0) this.free = 0.01; return true; } return false; }
    step(dt) {
      if (this.over) return;
      this.left = Math.max(0, this.left - dt);
      if (!this.bye && this.left <= BYE_SEC) { this.leave(); return; }
      if (this.left <= 0) { this.over = true; this.st.clear(); this.st.guest = null; this.st.wantOpen = 0; this.o.onEnd(this.done.join('')); return; }
      if (this.bye) return;
      if (this.free > 0) {   // 學生正在用滑鼠、手指玩：先不表演，停手幾秒再接著玩
        if (!this.st.host.held && !this.st.guest.held) this.free -= dt;
        if (this.free <= 0) { this.free = 0; this.reset(); }
        return;
      }
      if (this.busy) return;
      this.queue = this.queue.filter(c => this.fits(c));
      // 沒有按按鈕就自己挑：先挑還沒玩過的
      const ok = this.o.acts.filter(c => this.fits(c)), fresh = ok.filter(c => !this.done.includes(c)), pool = fresh.length ? fresh : ok;
      const chats = pool.filter(c => 'jmk'.includes(c)), quiet = this.done.length && !this.done.some(c => 'jmk'.includes(c)) && chats.length && Math.random() < 0.6;   // 每次來多半會聊到一次天
      const code = this.queue.shift() || (quiet ? chats[Math.floor(Math.random() * chats.length)] : '') || pool[Math.floor(Math.random() * pool.length)];
      if (code) this.play(code);
      else if (!this.chat) { this.chat = true; this.look(); this.st.say(this.st.host, '今天好開心！', 2.2); this.st.act(this.st.host, 'happy', 2.4); this.st.act(this.st.guest, 'happy', 2.4); }
    }
    play(code) {
      const s = this.st;
      this.busy = true; this.now = code; this.look(); s.t0 = s.t;
      s.after(PLAY[code](this, s, s.host, s.guest), () => { if (!this.done.includes(code)) this.done.push(code); this.now = ''; this.reset(); });
    }
    reset() { const s = this.st; s.clear(); s.go(s.host, this.A, true); s.go(s.guest, this.B, true); s.after(0.55, () => { this.look(); this.busy = false; }); }
    leave() {
      const s = this.st;
      this.bye = true; this.now = ''; this.free = 0; s.clear(); s.wantOpen = 1; s.act(s.host, 'idle', 99);
      s.go(s.host, 330, false); s.go(s.guest, DOOR, false); s.say(s.guest, this.o.bye || '我要回家了，謝謝你！', 4.4);
      s.after(4.5, () => { s.face(s.host, W); s.face(s.guest, 0); s.act(s.host, 'paw', 2); s.act(s.guest, 'paw', 1.2); s.say(s.host, '再見！下次再來！', 1.9); s.pop('👋', 420, 180, 2); });
      s.after(6.6, () => { if (s.guest) s.guest.want = 0; });
    }
  }

  // 回家的紀念品卡片：作客畫面和網站左邊都用這一張。拿到代幣就問要不要馬上去玩
  function giftHtml(name, g, demo) {
    return `<b>${esc(name)}回家了</b><span>帶回來的紀念品：<b>${g.ico} ${esc(g.text)}</b>${g.kind === 'star' ? (demo ? '（老師展示，不加進紀錄）' : '，已經加上去了！') : ''}</span>${g.sent ? '<span>⭐ 你送的星星也送出去了。</span>' : ''}${g.kind === 'claw' ? '<span>可以夾 1 次娃娃機，要現在去玩嗎？</span><div class="vz-row"><button type="button" class="vz-b go" data-v="claw">🕹️ 現在去玩</button><button type="button" class="vz-b soft" data-v="keep">先留著</button></div>' : ''}`;
  }
  const SOLO = 170;   // 自己在家站的位置：站旁邊一點，才看得到書櫃和娃娃
  // ── 一台平板的畫面 ──
  // o：{ codec, store, room, pet, nameOf(pid), scan()→Promise<文字｜null 沒讀到｜undefined 取消>, onChange }
  class App {
    constructor(el, o) {
      this.el = el; this.o = o; this.store = o.store;
      el.classList.add('vz');
      el.innerHTML = `<div class="vz-top"><b class="vz-title"></b><button type="button" class="vz-voice" aria-pressed="false" title="對話要不要唸出來"></button><span class="vz-clock" hidden></span><span class="vz-star"></span></div>
        <div class="vz-stage"><canvas role="img" aria-label="寵物的房間"></canvas><div class="vz-note" hidden></div></div>
        <div class="vz-panel" aria-live="polite"></div>`;
      this.$ = q => el.querySelector(q);
      this.st = new Stage(this.$('canvas'), o.room || 'green', o.home);
      if (this.st.home) {
        const again = () => { if (el.isConnected) this.st.paint(); };
        if (document.fonts && document.fonts.load) document.fonts.load('20px PuppyEmoji', '🏆🧸🐰').then(again, () => {});
        setTimeout(again, 900);
      }
      this.hands();
      this.panel = this.$('.vz-panel');
      this.panel.addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (b && !b.disabled) this.click(b.dataset.v); });
      const vb = this.$('.vz-voice'), face = () => { vb.innerHTML = this.st.voice ? '🔊<span> 聲音開</span>' : '🔇<span> 聲音關</span>'; vb.setAttribute('aria-label', this.st.voice ? '對話聲音：開' : '對話聲音：關'); vb.setAttribute('aria-pressed', !!this.st.voice); };
      vb.hidden = !('speechSynthesis' in window); face();
      vb.addEventListener('click', () => { this.st.voice = !this.st.voice; face(); if (this.st.voice) speak('好，我會說話了！', true); else hush(); });
      this.setPet(o.pet);
    }
    // ── 🖱️ 用滑鼠、手指和寵物玩（老師 12-29）：點一下、拖著走、點地板叫牠過去；自己的和來作客的都可以 ──
    hands() {
      const cv = this.$('canvas'), st = this.st, at = ev => { const q = cv.getBoundingClientRect(); return [(ev.clientX - q.left) / q.width * W, (ev.clientY - q.top) / q.height * H]; };
      let G = null, last = null, lastT = 0;   // last＝剛剛摸過的那一隻，點地板就叫牠
      const take = () => { if (this.party) return this.party.hold(5); if (!['home', 'send'].includes(this.mode)) return false; st.clear(); st.wantOpen = 0; return true; };
      const touch = p => { last = p; lastT = st.t; };
      cv.addEventListener('touchstart', ev => { const c = ev.changedTouches[0]; if (c && st.pick(...at(c))) ev.preventDefault(); }, { passive: false });   // 按到寵物就不要捲動畫面
      cv.addEventListener('pointerdown', ev => {
        if (G || ev.button > 0) return;
        const [x, y] = at(ev); G = { id: ev.pointerId, p: st.pick(x, y), x, y, lx: x, vx: 0, held: false };
        try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
      });
      cv.addEventListener('pointermove', ev => {
        const [x, y] = at(ev);
        if (!G) { cv.style.cursor = st.pick(x, y) ? 'grab' : ''; return; }
        if (G.id !== ev.pointerId || !G.p) return;
        if (!G.held) { if (Math.hypot(x - G.x, y - G.y) < 12) return; if (G.p !== st.guest && G.p !== st.host || !take()) { G.p = null; return; } G.held = true; touch(G.p); cv.style.cursor = 'grabbing'; } else if (!G.p.held) { G.p = null; return; }   // 時間到要回家了，就放手
        G.vx = x - G.lx; G.lx = x;
        G.p.held = { x: clamp(x, 45, W - 45), y: clamp(y, 40, FLOOR - 10), down: true };
        window.PuppyStage.hold(G.p.w, G.p.held.x, G.p.held.y);
      });
      const up = ev => {
        if (!G || G.id !== ev.pointerId) return;
        const g = G, p = g.p; G = null; cv.style.cursor = '';
        if (g.held) {
          if (!p || !p.held) return;
          p.held = null; window.PuppyStage.drop(p.w, g.vx * 0.35);
          if (this.party) this.party.hold(5);
          const o = p === st.host ? st.guest : st.host;
          st.after(1.1, () => {
            if (p.held || !o || o.held || Math.abs(o.w.dog.x - p.w.dog.x) > 150) { if (!p.held) st.act(p, 'happy', 1.4); return; }
            const side = p.w.dog.x < o.w.dog.x ? -1 : 1, x = o.w.dog.x + side * 105;   // 放在另一隻旁邊：兩隻開心打招呼
            if (Math.abs(o.w.dog.x - p.w.dog.x) < 90 && x > 65 && x < W - 65) st.go(p, x, false);
            st.after(0.7, () => { if (p.held || o.held) return; st.face(p, o.w.dog.x); st.face(o, p.w.dog.x); st.act(p, 'happy', 2); st.act(o, 'happy', 2); st.pop('❤️', (p.w.dog.x + o.w.dog.x) / 2, 160, 3); tone('yip'); });
          });
          return;
        }
        if (ev.type === 'pointercancel') return;
        if (p) { touch(p); this.poke(p); return; }
        const id = st.home && window.PuppyHome.hit(g.x, g.y);
        if (id) { this.see(id); return; }
        if (g.y < 250) { this.see(null); return; }
        const near = [st.host, st.guest].filter(q => q && q.want === 1 && q.alpha > 0.9).sort((a, b) => Math.abs(a.w.dog.x - g.x) - Math.abs(b.w.dog.x - g.x))[0], w = last && st.t - lastT < 12 && (last === st.host || last === st.guest) && last.want === 1 ? last : near;
        if (!w || !take()) return;
        touch(w); st.pop('🐾', g.x, FLOOR - 6); st.go(w, clamp(g.x, 65, W - 65), Math.abs(g.x - w.w.dog.x) > 170); tone('pop');
      };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    }
    poke(p) {   // 點一下：愛心；沒在表演就開心一下、說句話
      const st = this.st, [x, y] = st.top(p), any = a => a[Math.floor(Math.random() * a.length)], P = this.party;
      st.pop('❤️', x, Math.max(40, y), 2); tone('yip');
      if (P ? P.now || !P.hold(3) : !['home', 'send'].includes(this.mode)) return;
      st.act(p, any(['happy', 'happy', 'paw', 'roll']), 2);
      st.say(p, any(p === st.guest ? ['你好呀！', '謝謝你摸摸我！', '你家好好玩！', '我們一起玩！'] : ['嘿嘿，好癢！', '再摸一下！', '我最喜歡你了！', '汪！']), 1.8);
    }
    changed() { this.$('.vz-star').textContent = '⭐ ' + this.store.stars(); if (this.o.onChange) this.o.onChange(); }
    canGive() { return this.store.day().sent < 1; }
    setPet(p) {
      this.my = p; this.st.guest = null; this.st.host = null; this.st.clear(); this.st.fx = []; this.party = null; this.trip = null; this.st.host = this.st.pet(p, SOLO, 1);
      const d = this.store.day(), was = d.last && d.trips[d.last];
      if (was === 1 || was === 2) { this.trip = { id: d.last, star: was === 2, until: d.until }; this.st.host.alpha = this.st.host.want = 0; if (this.store.awayLeft()) { this.away(); this.awayNote(); } else this.back(); } else this.home('想去同學家玩嗎？');   // 還在同學家（中途關掉畫面、重新整理也一樣，時間到就回家）
      this.changed();
    }
    other(pid) { return pid === 'standee' ? '同學的立牌' : this.o.nameOf(pid); }
    name() { return this.o.nameOf(this.my.pid); }
    head(title) { this.$('.vz-title').textContent = title; }
    // 點房間裡的東西：看是什麼、有多少、怎麼變多
    see(id) {
      const c = id && this.st.home && window.PuppyHome.card(this.st.home, id);
      if (!c || !['home', 'party'].includes(this.mode)) { if (this.mode === 'home') this.note(''); return; }
      if (this.party) { if (!this.party.bye) this.msg(`${c.title}：${c.count}`); return; }
      tone('pop');
      this.note(`<b>${c.title}：${c.count}</b>${c.show.length ? `<span class="vz-show">${c.show.join(' ')}</span>` : ''}<span>${c.how}</span>`);
      clearTimeout(this.seeT); const n = this.seeN = (this.seeN || 0) + 1; this.seeT = setTimeout(() => { if (this.mode === 'home' && this.seeN === n) this.note(''); }, 7000);
    }
    note(html) { const n = this.$('.vz-note'); n.hidden = !html; n.innerHTML = html || ''; }
    // 要看 QR、打代碼的時候房間縮小，一個畫面就放得下；其他時候回到最上面看寵物
    small(on) { this.el.classList.toggle('small', on); const f = this.el.closest('.vz-full'); if (!on && f) f.scrollTop = 0; }
    msg(t) { const m = this.$('.vz-msg'); if (m) m.textContent = t; }
    show() { const r = this.panel.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) this.panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    home(line) {
      const s = this.store, out = s.outLeft(), inn = s.inLeft();
      this.mode = 'home'; this.small(false); this.head(`${this.name()}的家`); this.note(''); this.qr = '';
      this.$('.vz-clock').hidden = true;
      this.st.wantOpen = 0;
      if (line) this.st.say(this.st.host, line, 4);
      this.panel.innerHTML = `<div class="vz-row"><button type="button" class="vz-b go" data-v="send"${out < BASE_SEC ? ' disabled' : ''}>👋 送牠去作客</button><button type="button" class="vz-b in" data-v="scan">📷 掃同學的 QR Code</button><button type="button" class="vz-b soft" data-v="type">⌨️ 輸入同學的代碼</button></div>
        <p class="vz-msg"></p>${this.st.home ? `<p class="vz-day">🏠 現在是「<b>${window.PuppyHome.level(this.st.home)}</b>」。點房間裡的東西，看看怎麼變多！也可以拖著牠走、點地板叫牠過去。</p>` : ''}${s.vip() ? `<p class="vz-day">老師展示：不限次數，每次最長 <b>${mins(DAY_SEC)}</b>。</p>` : `<p class="vz-day">今天還可以去作客 <b>${out ? mins(out) : '0 分鐘'}</b>、招待同學 <b>${inn ? mins(inn) : '0 分鐘'}</b>${out < BASE_SEC || inn < BASE_SEC ? '，明天會重新算' : ''}。</p>`}`;
      if (s.vip() && this.o.list) this.panel.insertAdjacentHTML('beforeend', this.demoHtml());
    }
    // ── 👑 超級 VIP：老師展示用。換夥伴、換裝飾、換家的樣子都只是畫面，不會改到紀錄 ──
    demoHtml() { return `<div class="vz-demo"><b>👑 老師展示（只換畫面，不會改到紀錄）</b><div class="vz-row">${[['party', '🎬 示範同學來作客'], ['pet', '🔄 換夥伴'], ['wear', '👗 換裝飾配件']].concat(this.st.home ? [['home', '🏠 換家的樣子']] : []).map(b => `<button type="button" class="vz-b soft" data-v="d:${b[0]}">${b[1]}</button>`).join('')}</div></div>`; }
    dressUp(pid) {   // 隨便挑一套：有自己的造型就穿造型，沒有就戴裝飾
      const L = this.o.list[pid], any = a => a[Math.floor(Math.random() * a.length)], wear = { head: 'none', face: 'none', neck: 'none' }, outfits = {}, ids = Object.keys(L.outfits);
      if (ids.length) { [any(ids), any(ids)].forEach(id => { if (!outfits[L.outfits[id]]) outfits[L.outfits[id]] = id; }); } else {
        const W2 = window.PuppyWear ? window.PuppyWear.CATALOG : [];
        [any(W2), any(W2)].forEach(r => { if (r && wear[r[3]] === 'none') wear[r[3]] = r[0]; });
      }
      return { pid, variant: L.variants.length ? any(L.variants) : '', outfits, wear, skin: '' };
    }
    demo(k) {
      if (this.mode !== 'home' || !this.store.vip() || !this.o.list) return;
      const pids = Object.keys(this.o.list).filter(p => p !== 'standee');   // 立牌有照片，不用
      if (k === 'party') { const p = pids.filter(q => q !== this.my.pid); this.welcome({ demo: true, sec: DAY_SEC, mask: 2 ** (9 + IDEAS) - 1, star: true, vid: '', pet: Object.assign(this.dressUp(p[Math.floor(Math.random() * p.length)]), { guest: true }) }); return; }
      if (k === 'home') {
        const L = [1, 0, 0.5], n = this.homeN = ((this.homeN || 0) + 1) % 3;
        this.st.home = window.PuppyHome.demo(this.st.home, L[n]); this.st.paint(); if (this.o.onHome) this.o.onHome(this.st.home);
        this.home(['東西全部擺滿囉！', '剛搬來，家裡空空的。', '努力一陣子，東西變多了！'][n]); return;
      }
      const pid = k === 'pet' ? pids[(pids.indexOf(this.my.pid) + 1) % pids.length] : pids.includes(this.my.pid) ? this.my.pid : pids[0];
      this.my = k === 'pet' ? { pid, variant: this.o.list[pid].variants[0] || '', outfits: {}, wear: { head: 'none', face: 'none', neck: 'none' }, skin: '' } : this.dressUp(pid);
      this.st.clear(); this.st.host = this.st.pet(this.my, SOLO, 1); this.st.act(this.st.host, 'happy', 2); this.home(k === 'pet' ? `我是${this.name()}！` : '好看嗎？');
    }
    async click(v) {
      if (v.startsWith('d:')) this.demo(v.slice(2));
      else if (v === 'send') this.send();
      else if (v === 'cancel') { this.trip = null; this.home('那下次再去！'); } else if (v === 'left') this.depart();
      else if (v === 'gift' || v.startsWith('s:')) this.pack(v);
      else if (v === 'scan') {
        if (this.scanning) return;
        this.scanning = true; this.msg('');
        let t = null;
        try { t = await this.o.scan(this); } catch (e) { t = null; }
        this.scanning = false;
        if (t !== undefined) this.got(t);
      } else if (v === 'type') this.typing();
      else if (v === 'claw') { if (this.o.claw) this.o.claw(); }
      else if (v === 'keep') { const e = this.panel.querySelector('.vz-diary'); if (e) e.innerHTML = '<b>🕹️ 代幣幫你留著</b><span>14 天內，在「今天」那一頁都可以去夾。</span>'; }
      else if (v === 'untype') this.untype();
      else if (v.startsWith('k:')) this.key(v.slice(2));
      else if (!this.party) return;
      else if (v === 'stop') { this.party.left = Math.min(this.party.left, BYE_SEC); this.party.o.bye = '示範到這裡，|我要回去了！'; } else if (v.startsWith('a:')) { this.party.want(v.slice(2)); this.buttons(); }
    }
    codeHtml() { return '<p class="vz-code" aria-live="polite">代碼 <b></b><small></small></p>'; }
    // ── 輸入代碼：畫面上有按鍵，用滑鼠、手指都可以；電腦鍵盤直接打也行（不管是不是中文輸入法）──
    typing() {
      this.typed = ''; this.need = GO_LEN; this.small(true);
      this.panel.innerHTML = `<p class="vz-msg">輸入同學畫面上的代碼（${GO_LEN} 個數字）</p><div class="vz-typed" aria-live="polite"></div>
        <div class="vz-keys">${[...'1234567890'].map(c => `<button type="button" class="vz-b key" data-v="k:${c}">${c}</button>`).join('')}</div>
        <div class="vz-row"><button type="button" class="vz-b soft" data-v="k:<">退一格</button><button type="button" class="vz-b soft" data-v="untype">不輸入了</button></div>`;
      this.typedShow(); this.show();
    }
    typedShow() { const e = this.$('.vz-typed'); if (e) e.innerHTML = Array.from({ length: this.need }, (_, i) => `<i>${this.typed[i] || ''}</i>`).join(''); }
    key(c) {   // 打滿就自己送出；打錯可以退格改
      if (!this.need || !this.$('.vz-typed')) return false;
      if (this.asking) return true;   // 正在問雲端，等一下
      if (c === '<') this.typed = this.typed.slice(0, -1);
      else if (/^\d$/.test(c) && this.typed.length < this.need) this.typed += c; else return false;
      this.typedShow();
      if (this.typed.length === this.need && c !== '<') {
        const r = this.o.codec.readCode(this.typed);
        if (r) this.accept(r); else this.ask(this.typed);
      }
      return true;
    }
    untype() { this.home(''); }
    async ask(code) {   // 不是不連網的 5 碼 → 問雲端
      const N = this.o.net, el = this.$('.vz-typed'), wrong = '代碼不對，或是以前的代碼。檢查一下，按「退一格」改。';
      if (!N) { this.msg(wrong); return; }
      this.asking = true; this.msg('正在找同學的寵物……');
      let a = null; try { a = await N.get(code); } catch (e) { a = null; }
      this.asking = false;
      if (!this.el.isConnected || this.mode !== 'home' || this.$('.vz-typed') !== el) return;   // 已經按了「不輸入了」或關掉畫面
      const r = a && a.ok ? this.o.codec.read(a.d) : null;
      if (r) this.accept(r); else this.msg(a ? wrong : '現在連不上網路。請按「退一格」再打一次，或是掃同學的 QR Code。');
    }
    // ── 甲：打包行李 → QR ──
    send() {
      const max = Math.min(staySec(this.store.list()), this.store.outLeft());
      if (max < BASE_SEC || this.mode !== 'home') return;
      if (this.store.vip()) { const d = this.store.day(); if (Object.keys(d.trips).length > 90) { d.trips = {}; d.codes = {}; } }   // 一天可以去很多次，號碼用完重來
      const pick = []; for (let n = BASE_SEC; n <= max; n += STEP_SEC) pick.push(n);   // 最多 5 種：1 分鐘到 3 分鐘
      this.mode = 'send'; this.small(true); this.trip = { id: newTrip(this.store.day().trips), star: false, sec: Math.min(BASE_SEC, max), net: !!this.o.net, k: newId() + newId() };
      this.head('請同學掃 QR Code，或輸入代碼'); this.st.act(this.st.host, 'happy', 3); this.st.say(this.st.host, '行李收好了，出發！', 3);
      this.panel.innerHTML = `<div class="vz-qrbox"><div class="vz-qrs"><div class="vz-qr"></div>${this.codeHtml()}</div><div class="vz-side">
        ${pick.length > 1 ? `<div class="vz-secs" role="group" aria-label="去玩多久"><span>去玩多久</span>${pick.map(n => `<button type="button" class="vz-b sec" data-v="s:${n}">${mins(n)}</button>`).join('')}</div>` : `<p>這次去玩 <b>${mins(max)}</b>。</p>`}
        <button type="button" class="vz-b gift" data-v="gift"${this.canGive() ? '' : ' disabled'}></button>
        <p>同學的畫面出現「${esc(this.name())}」以後，按這裡：</p><button type="button" class="vz-b go" data-v="left">牠過去了！</button><button type="button" class="vz-b soft" data-v="cancel">先不去</button></div></div>`;
      this.pack(''); this.show();
    }
    pack(v) {   // 去多久、要不要帶星星：QR 跟著換
      if (this.mode !== 'send') return;
      const T = this.trip, d = this.store.day();
      if (v === 'gift' && this.canGive()) T.star = !T.star;
      if (v.startsWith('s:')) T.sec = +v.slice(2);
      const x = { vid: this.store.vid(), sec: T.sec, mask: maskOf(this.store.list()), star: T.star, short: T.sec < staySec(this.store.list()) };
      this.qr = this.o.codec.go(T.id, this.my, x); T.weak = this.o.codec.goCode(this.my, x);
      if (T.net) this.upload(T); else this.showCode(T.weak);
      this.$('.vz-qr').innerHTML = qrSvg(this.qr);
      const b = this.panel.querySelector('[data-v=gift]');
      b.setAttribute('aria-pressed', T.star); b.textContent = !this.canGive() ? '⭐ 今天已經送過了' : T.star ? '⭐ 帶著一顆星星' : '⭐ 順便送一顆星星';
      this.panel.querySelectorAll('.sec').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === 's:' + T.sec));
    }
    showCode(code, full) {   // full＝和 QR 一樣，帽子和才藝都會跟著去
      this.code = code;
      if (code && !full) { this.store.day().codes[code] = 1; this.store.save(); }   // 記住自己開的，不能打在自己的電腦上
      this.$('.vz-code b').textContent = code || '·····';
      this.$('.vz-code small').textContent = !code ? '號碼準備中……' : full ? '' : '帽子、配件和才藝要掃 QR Code 才會跟著去';
    }
    async upload(T) {   // 把 QR 的內容放上雲端；放好了才秀號碼，改時間、改星星時號碼不變
      this.showCode('');
      T.dirty = true; if (T.busy) return;
      T.busy = true;
      const here = () => this.mode === 'send' && this.trip === T;
      while (T.dirty && T.net && here()) {
        T.dirty = false;
        const c = T.code ? [T.code] : []; while (c.length < 6) { const s = String(Math.floor(Math.random() * 1e5)).padStart(GO_LEN, '0'); if (!this.o.codec.readCode(s)) c.push(s); }   // 避開不連網的 5 碼
        let a = null; try { a = await this.o.net.put(c, T.k, this.qr); } catch (e) { a = null; }
        if (a && a.ok && c.includes(a.code)) T.code = a.code; else { T.net = false; if (a && a.err === 'bad_action') noCloud = true; }
      }
      T.busy = false;
      if (here()) this.showCode(T.net ? T.code : T.weak, T.net);
    }
    depart() {   // 甲：寵物出門
      if (this.mode !== 'send') return;
      const s = this.st, T = this.trip, d = this.store.day(), p = s.host;
      T.until = Date.now() + (T.sec + HOME_SEC) * 1000;   // 多留幾秒，等牠在同學那邊說完再見
      d.out = Math.min(DAY_SEC, d.out + T.sec); d.trips[T.id] = T.star ? 2 : 1; d.last = T.id; d.until = T.until;
      if (T.star) d.sent = 1;   // 出門就算送了
      this.store.save(); this.changed();
      s.wantOpen = 1; s.clear();
      s.go(p, DOOR, true); s.say(p, '我出門囉！', 1.6);
      s.after(1.8, () => { p.want = 0; }); s.after(2.5, () => { s.wantOpen = 0; if (this.mode === 'away') this.awayNote(); });
      this.away();
    }
    away() {
      this.mode = 'away'; this.small(false); this.qr = ''; this.head(`${this.name()}去作客了`);
      this.panel.innerHTML = `<p class="vz-msg">時間到，${esc(this.name())}就會自己回家。</p><p class="vz-day">可以去看同學的畫面，也可以先關掉，做別的事。</p>`;
    }
    awayNote() { this.note(`<b>${esc(this.name())}不在家</b><span>去朋友家玩了</span>`); }
    // ── 掃到 QR ──
    got(text) {
      const r = text && this.o.codec.read(text);
      if (!text) return this.msg('沒有讀到 QR Code，靠近一點、拿穩再試一次。');
      return r ? this.accept(r) : this.msg('這不是寵物作客的 QR Code。');
    }
    accept(r) {
      if (this.mode !== 'home') return undefined;
      if (r.kind === 'fair') return this.msg('這是「汪汪遊樂場」的代碼，要到遊樂場的購票處輸入喔。');
      if (r.old) return this.msg('這是以前的 QR Code，請同學重新開一個。');
      // 代碼很短，別人也可能剛好和自己的一樣：沒帶星星就照玩，帶星星的不收，才不會自己送給自己
      const same = !!r.code && has(this.store.day().codes, r.code);
      if (r.vid === this.store.vid()) return this.msg('這是你自己的寵物，要到同學的電腦或平板才能作客喔。');
      if (same && r.star) return this.msg('這個代碼和你自己的一樣。請掃同學的 QR Code，或請同學先不帶星星。');
      if (this.store.inLeft() < BASE_SEC) return this.msg('今天招待同學的時間用完了，明天再請牠來玩。');
      return this.welcome(r);
    }
    welcome(r) {   // 乙：客人來了
      const S0 = this.store, d = S0.day(), sec = Math.min(r.sec, S0.inLeft()), gn = this.other(r.pet.pid);
      this.mode = 'party'; this.small(false); this.note(''); this.head(`${gn}來玩了！`); this.$('.vz-clock').hidden = false;
      const gift = !r.star ? '' : d.got >= 1 && !r.demo ? 'full' : 'ok';
      if (!r.demo) d.inn = Math.min(DAY_SEC, d.inn + sec);
      if (!r.demo && this.o.metPal) this.o.metPal(r.pet);   // v3.166.0：今天來作客過的，也可以約去遊樂場
      if (gift === 'ok' && !r.demo) { d.got = 1; S0.add(1, '同學送的星星'); }
      S0.save(); this.changed();
      // 兩個人會的加在一起，都可以玩
      const mine = maskOf(S0.list()), both = mine | r.mask, acts = ACTS.filter(a => a.bit == null || hasBit(mine, a.bit) || hasBit(r.mask, a.bit)).map(a => a.c);
      const cut = n => mins(n).replace(' ', '');
      this.btnKey = ''; this.demoing = !!r.demo;
      this.party = new Party(this.st, r.pet, {
        sec, acts, nameOf: pid => (pid === 'standee' ? '立牌小夥伴' : this.o.nameOf(pid)), gift,
        bye: sec < r.sec ? '不好意思，今天的時間用完了，|我要回去了！' : r.short ? `說好只玩${cut(sec)}，|時間到了，我要回去了！` : sec < DAY_SEC ? `不好意思，我會的絕招還不夠多，|只能待${cut(sec)}，要回去了！` : `玩滿${cut(sec)}了，好開心！|我要回去了！`,
        tour: () => { const v = S0.next(); return this.st.home ? window.PuppyHome.tour(this.st.home, v) : []; },
        talk: kind => { const q = S0.talk(kind, both); S0.save(); return q; },
        onEnd: () => {
          this.party = null;
          if (r.demo) { this.head(''); this.demoing = false; this.home('示範完了，換你們玩！'); return; }
          this.home(`${gn}自己回家了，下次換我去！`);
        }
      });
      this.acts = acts; this.actsPanel();
    }
    actsPanel() {
      this.btnKey = '';
      this.panel.innerHTML = `<p class="vz-msg"></p><div class="vz-acts">${this.acts.map(c => `<button type="button" class="vz-b act" data-v="a:${c}"><span aria-hidden="true">${ACT[c].ico}</span>${ACT[c].name}</button>`).join('')}</div>${this.demoing ? '<div class="vz-demo"><button type="button" class="vz-b soft" data-v="stop">結束示範</button></div>' : ''}`;
    }
    buttons() {
      const p = this.party; if (!p) return;
      const none = p.bye || !this.acts.some(c => p.fits(c)), key = [p.now, p.free > 0, p.queue.join(''), p.done.join(''), none, this.acts.filter(c => p.fits(c)).length].join('/');
      if (key === this.btnKey) return;
      this.btnKey = key;
      this.panel.querySelectorAll('.act').forEach(b => {
        const c = b.dataset.v.slice(2);
        b.classList.toggle('now', p.now === c); b.classList.toggle('next', p.queue.includes(c)); b.classList.toggle('did', p.done.includes(c));
        b.disabled = !!p.bye || !p.fits(c);
      });
      const next = p.queue.map(c => ACT[c].name);
      this.msg(none ? '時間快到了，要說再見囉！' : next.length ? `接下來：${next.join('、')}` : p.free > 0 ? '換你帶牠們玩！停手幾秒，牠們會接著表演。' : '按下面的按鈕選表演，也可以拖牠們走、點地板叫牠過去。');
    }
    back() {   // 甲：時間到，寵物自己回家
      const s = this.st, p = s.host, g = this.store.settle(); if (!g) { this.trip = null; this.home(''); p.alpha = p.want = 1; return; }
      s.clear(); this.changed();
      p.w.dog.x = DOOR; p.w.dog.dir = -1; p.alpha = 0; p.want = 1;
      s.after(0.5, () => { s.go(p, SOLO, true); s.say(p, '我回來了！', 1.8); tone('yip'); });
      s.after(2.4, () => { s.wantOpen = 0; s.act(p, 'happy', 3); s.pop('❤️', p.w.dog.x, 170, 4); s.say(p, `送你${g.n ? ' ' : ''}${g.text}！`, 3.5); s.pop(g.ico, p.w.dog.x, 150, Math.max(2, g.n)); });
      this.home(''); this.trip = null; s.wantOpen = 1;
      const el = document.createElement('div');
      el.className = 'vz-diary'; el.innerHTML = giftHtml(this.name(), g, this.store.vip());
      this.panel.prepend(el);
    }
    tick(dt) {
      if (this.party) {
        this.party.step(dt);
        if (this.party) { this.$('.vz-clock').textContent = `還有 ${clock(Math.ceil(this.party.left))}`; this.buttons(); }
      }
      if (this.mode === 'away') {
        const left = this.store.awayLeft();
        this.$('.vz-clock').hidden = !left; this.$('.vz-clock').textContent = `再 ${clock(left)}回家`;
        if (!left) this.back();
      }
      this.st.step(dt); this.st.draw();
    }
  }

  // ── 📖 能力簿：學會了哪些、還差多少 ──
  function bookHtml(store, home) {
    const list = store.list(), st = staySec(list), row = a => `<li class="${a.ok ? 'ok' : ''}"><span class="ic" aria-hidden="true">${a.ico}</span><div><b>${a.name}</b>${a.ok ? '<small>學會了</small>' : `<small>${a.how}</small><span class="bar"><i style="width:${Math.round(a.got / a.need * 100)}%"></i></span><small>${a.got} / ${a.need}</small>`}</div></li>`;
    const part = (k, t, sub) => { const L = list.filter(a => a.kind === k); return `<h4>${t} <span>${L.filter(a => a.ok).length} / ${L.length}</span></h4>${sub ? `<p>${sub}</p>` : ''}<ul>${L.map(row).join('')}</ul>`; };
    return `<h3>📖 能力簿</h3><p>每次最長可以玩 <b>${mins(st)}</b>${st < DAY_SEC ? `，再學會 ${STEP_N - list.filter(a => a.kind === 'idea' && a.ok).length % STEP_N} 種創意絕招就多 ${STEP_SEC} 秒` : ''}。</p>
      ${part('idea', '創意絕招', `每學會 ${STEP_N} 種，作客時間多 ${STEP_SEC} 秒，最長 ${mins(DAY_SEC)}。`)}${part('scr', 'Scratch 才藝', '積木教室第 1 到 9 章，每完成 1 章，多 1 種。')}${part('base', '一開始就會的', '參觀收藏會介紹主人家裡的東西。笑話、心情、妙招每次都不一樣。學完 Scratch 的章節，會多出新的妙招。')}
      <h4>🎁 紀念品</h4><p>每次回家隨機帶一樣，看運氣！每天第一次回家，有機會帶回 1 到 3 顆星星，或 1 枚夾娃娃機代幣。</p>${home && window.PuppyHome ? window.PuppyHome.html(home) : ''}`;
  }

  // ── 📷 開鏡頭掃 QR ──
  const ver = (() => { const s = document.querySelector('script[src*="visit.js"]'), q = s && s.getAttribute('src').split('?')[1]; return q ? '?' + q : ''; })();
  const loadJs = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = './' + f + ver; s.onload = ok; s.onerror = no; document.head.append(s); });
  let zxing = null, camSide = 'environment';
  function engine() {   // 認 QR 用教師頁同一套 zxing，要掃的時候才下載；載不進來改用 jsQR
    if (!zxing) {
      zxing = (async () => {
        try {
          if (!window.ZXingWASM) await loadJs('zxing_reader.js');
          await window.ZXingWASM.prepareZXingModule({ overrides: { locateFile: (p, pre) => (p.endsWith('.wasm') ? './zxing_reader.wasm' + ver : pre + p) }, fireImmediately: true });
          return async d => (await window.ZXingWASM.readBarcodes(d, { formats: ['QRCode'], maxNumberOfSymbols: 4, tryHarder: true })).map(x => x.text).filter(Boolean);
        } catch (e) {
          if (!window.jsQR) await loadJs('jsqr.js');
          return async d => { const q = window.jsQR(d.data, d.width, d.height); return q && q.data ? [q.data] : []; };
        }
      })();
      zxing.catch(() => { zxing = null; });
    }
    return zxing;
  }
  const best = (list, codec) => list.find(t => codec.read(t)) || list[0] || null;
  async function readPhoto(file, codec) {
    const read = await engine(), im = await createImageBitmap(file);
    let other = null;
    for (const side of [1600, 1000, 600]) {
      for (const crop of [1, 0.6]) {
        const w = im.width * crop, h = im.height * crop, k = Math.min(1, side / Math.max(w, h)), c = document.createElement('canvas');
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        const x = c.getContext('2d', { willReadFrequently: true });
        x.imageSmoothingQuality = 'high'; x.drawImage(im, (im.width - w) / 2, (im.height - h) / 2, w, h, 0, 0, c.width, c.height);
        const t = best(await read(x.getImageData(0, 0, c.width, c.height)), codec);
        if (t && codec.read(t)) return t;
        other = other || t;
      }
    }
    return other;
  }
  function scan(codec) {
    return new Promise(done => {
      const el = document.createElement('div');
      let stream = null, over = false, alive = 0;
      el.className = 'vz-cam'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '掃 QR Code');
      el.innerHTML = `<div class="vz-cam-v"><video playsinline muted autoplay></video><i aria-hidden="true"></i></div><p role="status">正在打開鏡頭……</p><div class="vz-row"><button type="button" class="vz-b soft" data-c="flip">🔄 換鏡頭</button><button type="button" class="vz-b soft" data-c="photo">📷 改用拍照</button><button type="button" class="vz-b in" data-c="no">不掃了</button></div><input type="file" accept="image/*" capture="environment" hidden aria-label="拍 QR Code">`;
      document.body.append(el);
      const v = el.querySelector('video'), say = t => { el.querySelector('p').textContent = t; }, f = el.querySelector('input');
      const stop = () => { alive++; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };
      const end = t => { if (over) return; over = true; stop(); document.removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', hide); el.remove(); done(t); };
      const key = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); end(undefined); } };
      const hide = () => { if (document.hidden) stop(); else if (!over) start(); };   // 切到別的畫面就關鏡頭，回來再開
      document.addEventListener('keydown', key, true); document.addEventListener('visibilitychange', hide);
      async function start() {
        stop();
        const me = alive;
        try {
          const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: camSide, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
          if (over || me !== alive) { s.getTracks().forEach(t => t.stop()); return; }
          stream = s; v.srcObject = s; v.style.transform = camSide === 'user' ? 'scaleX(-1)' : '';
          await v.play();
        } catch (e) { if (me === alive) say('鏡頭打不開。可以按「改用拍照」，或按「不掃了」改用輸入代碼。'); return; }
        say('把同學的 QR Code 放進框框裡');
        let read;
        try { read = await engine(); } catch (e) { say('掃描程式下載失敗，請檢查網路後再試一次。'); return; }
        const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
        for (let n = 0; !over && me === alive; n++) {
          if (v.videoWidth) {
            const crop = n % 2 ? 0.6 : 1, w = v.videoWidth * crop, h = v.videoHeight * crop, k = Math.min(1, 900 / Math.max(w, h));   // 整個畫面、放大中間輪流看
            c.width = Math.round(w * k); c.height = Math.round(h * k);
            x.drawImage(v, (v.videoWidth - w) / 2, (v.videoHeight - h) / 2, w, h, 0, 0, c.width, c.height);
            let t = null;
            try { t = best(await read(x.getImageData(0, 0, c.width, c.height)), codec); } catch (e) { /* 下一格再試 */ }
            if (over || me !== alive) return;
            if (t && codec.read(t)) { tone('pop'); end(t); return; }
            if (t) say('這不是寵物作客的 QR Code，換一個試試。');
          }
          await new Promise(r => setTimeout(r, 120));
        }
      }
      f.addEventListener('change', async () => { if (!f.files[0]) return; say('讀取中……'); let t = null; try { t = await readPhoto(f.files[0], codec); } catch (e) { /* 下面會說 */ } if (t) end(t); else { say('沒有讀到 QR Code，靠近一點、拿穩再拍一次。'); start(); } });
      el.addEventListener('click', ev => { const b = ev.target.closest('[data-c]'); if (!b) return; const k = b.dataset.c; if (k === 'no') end(undefined); else if (k === 'photo') { stop(); say('拍一張 QR Code 的照片。'); f.value = ''; f.click(); } else { camSide = camSide === 'user' ? 'environment' : 'user'; start(); } });
      start();
    });
  }

  // ── 接上網站：益智挑戰的第二個按鈕、全螢幕的作客畫面 ──
  // o（app.js 給）：{ getState, save, addStars(n, 說明), stats, list, look()→現在這隻, nameOf, guest()→還沒輸入同步碼, petSay }
  let site = null, box = null;
  function mount(o) {
    site = o;
    o.store = makeStore(o);
    const PW = window.PuppyWear, SK = window.PuppyStandee;
    o.codec = makeCodec(o.list, PW ? Object.fromEntries(Object.values(PW.BY_ID).map(r => [r[0], r[3]])) : {}, SK ? SK.skins.map(s => s.id) : []);
    document.addEventListener('click', ev => {
      const f = ev.target.closest && ev.target.closest('[data-fair]'); if (f) { openFair(f); return; }
      const b = ev.target.closest && ev.target.closest('[data-visit]'); if (!b) return;
      const no = locked(); if (no) o.petSay(`🐾 寵物作客：${no}！`); else open();
    });
  }
  function locked() { return !site ? '還沒準備好' : site.store.vip() ? '' : site.guest() ? '輸入同步碼才能玩' : site.store.open() ? '' : `再賺 ${Math.ceil(NEED_XP + 1 - (+site.stats().xp || 0))} 經驗值就能玩`; }
  function tile() {
    if (!site) return '';
    css();
    const no = locked();
    return `<button type="button" class="pz-hub-btn ${no ? 'pz-hub-lock' : 'pz-visit'}" data-visit="1"><span class="pz-hub-ico">${no ? '🔒' : '🐾'}</span><b>寵物作客</b><small>${no || '帶寵物去同學家玩'}</small></button>`;
  }
  // ── 🎡 汪汪遊樂場（v3.169.0，老師 2027-01-01：和寵物作客分開，是益智挑戰的第一個按鈕）──
  //   登入就能玩，不用經驗值；時間用益智挑戰的每日時間。大門口、購票處、設施都在 funfair.js，按了才下載。
  //   邀請和作客一樣用 QR、5 碼（QR 裡旗標 4＝遊樂場，雲端不用改）。同學的寵物是「分身」：他自己的平板不變灰、不扣作客時間，可以互相邀請、同時玩。
  const MASCOT = 'dog:威爾斯柯基', plain = (pid, more) => Object.assign({ pid, variant: '', outfits: {}, wear: { head: 'none', face: 'none', neck: 'none' }, skin: '' }, more);
  function metPal(look) {   // 今天一起玩過的同學寵物（來作客的、在遊樂場邀請的），最多記 3 隻
    const st = site.getState(); if (!st.fair || typeof st.fair !== 'object' || Array.isArray(st.fair)) st.fair = {};
    st.fair.pals = [{ d: today(), look }].concat((Array.isArray(st.fair.pals) ? st.fair.pals : []).filter(q => q && q.d === today() && q.look && q.look.pid !== look.pid)).slice(0, 3); site.save();
  }
  const mate = (look, i) => ({ key: 'g' + i, kind: 'g', name: '同學的' + (look.pid === 'standee' ? '立牌' : site.nameOf(look.pid)), look: Object.assign(plain(look.pid), look, { guest: true }) });
  function fairPals(me) {
    const H0 = site.home ? site.home() : null, own = ((H0 && H0.pals) || []).filter(p => p !== me.pid && p !== MASCOT && has(site.list, p)).slice(0, 4), L = [];
    L.push({ key: 'w', kind: 'w', name: '汪汪', look: plain(me.pid === MASCOT ? 'c3d:汪汪_新.json' : MASCOT) });   // 自己帶的就是汪汪時，換另一隻汪汪
    const f = site.getState().fair;
    (f && Array.isArray(f.pals) ? f.pals : []).forEach((q, i) => { if (q && q.d === today() && q.look && has(site.list, q.look.pid)) L.push(mate(q.look, i)); });
    own.filter(p => p !== L[0].look.pid).forEach(p => L.push({ key: 'o' + p, kind: 'o', name: site.nameOf(p), look: plain(p) }));
    return L;
  }
  // 邀請：share(樣子, 顯示(svg, 代碼, 和 QR 一樣嗎)) 放上雲端；code(5 碼)、scan() → { pal } 或 { err }；stop() 不用再放了
  const fairInvite = {
    now: null, weak: '',
    stop() { this.now = null; },
    share(look, show) {
      const T = this.now = { k: newId() + newId() }, text = site.codec.go('00', look, { vid: site.store.vid(), sec: BASE_SEC, mask: 0, fair: true }), svg = qrSvg(text), N = net();
      const weak = this.weak = site.codec.goCode(look, { sec: BASE_SEC });
      if (!N) { show(svg, weak, false); return; }
      show(svg, '', false);
      const c = []; while (c.length < 6) { const s = String(Math.floor(Math.random() * 1e5)).padStart(GO_LEN, '0'); if (!site.codec.readCode(s)) c.push(s); }
      N.put(c, T.k, text).then(a => { if (a && a.err === 'bad_action') noCloud = true; return a && a.ok && c.includes(a.code) ? a.code : ''; }, () => '').then(code => { if (this.now === T) show(svg, code || weak, !!code); });
    },
    take(r) {
      if (!r) return null;
      if (r.old) return { err: '這是以前的代碼，請同學重新開一個。' };
      if (r.vid === site.store.vid()) return { err: '這是你自己的代碼，要輸入同學的喔。' };
      if (r.kind !== 'fair' && !r.code) return { err: '這是「寵物作客」的代碼。請同學到遊樂場的購票處，按「我的代碼」。' };
      metPal(r.pet); return { pal: mate(r.pet, 0) };
    },
    async code(s) {
      const wrong = { err: '代碼不對，或是以前的代碼。檢查一下，按「退一格」改。' }, w = site.codec.readCode(s), N = net();
      if (w) return s === this.weak ? { err: '這是你自己的代碼，要輸入同學的喔。' } : this.take(w);
      if (!N) return wrong;
      let a = null; try { a = await N.get(s); } catch (e) { return { err: '現在連不上網路。請按「退一格」再打一次，或是掃同學的 QR Code。' }; }
      return this.take(a && a.ok ? site.codec.read(a.d) : null) || wrong;
    },
    async scan() {
      let t; try { t = await scan(site.codec); } catch (e) { t = null; }
      if (t === undefined) return null;   // 不掃了
      return this.take(t && site.codec.read(t)) || { err: t ? '這不是遊樂場的 QR Code。' : '沒有讀到 QR Code，靠近一點、拿穩再試一次。' };
    }
  };
  function fairLocked() { return !site ? '還沒準備好' : site.store.vip() ? '' : site.guest() ? '輸入同步碼才能玩' : ''; }
  function fairTile() {
    if (!site) return '';
    css(); const no = fairLocked();
    return `<button type="button" class="pz-hub-btn ${no ? 'pz-hub-lock' : 'pz-fair'}" data-fair="1"><span class="pz-hub-ico">${no ? '🔒' : '🎡'}</span><b>汪汪遊樂場</b><small>${no || '13 種設施，自己玩、約同學都可以'}</small></button>`;
  }
  let fairBusy = false;
  async function openFair(btn) {
    const no = fairLocked(), away = site && site.store.awayLeft(), PT = window.PuppyPlaytime;
    if (no) { site.petSay(`🎡 汪汪遊樂場：${no}！`); return false; }
    if (away) { site.petSay(`🎡 ${site.nameOf(site.look().pid)}去同學家作客了，再 ${clock(away)}回來，再一起去遊樂場！`); return false; }
    if (fairBusy || box || (window.PuppyFair && window.PuppyFair.isOpen())) return false;
    fairBusy = true;
    try { if (!window.PuppyFair) await loadJs('funfair.js'); } catch (e) { site.petSay('🎡 遊樂場載不進來，請檢查網路再試一次。'); return false; } finally { fairBusy = false; }
    const me = site.look();
    window.PuppyFair.open({ me, name: site.nameOf(me.pid), clerk: plain(me.pid === 'c3d:QQ龍.json' ? 'c3d:虎斑喵.json' : 'c3d:QQ龍.json'), pals: () => fairPals(me), inv: fairInvite,
      time: { left: () => (PT ? PT.info().left : 0), spend: n => { if (PT) PT.spend(n); }, flush: () => { if (PT) PT.flush(); } },
      vip: () => site.store.vip(), state: () => site.getState(), save: () => site.save(),
      onClose: () => { const b = btn && btn.isConnected ? btn : document.querySelector('[data-fair]'); if (b) b.focus({ preventScroll: true }); } });
    return true;
  }
  function open() {
    if (box || !site || locked()) return;
    css();
    const el = document.createElement('div'), was = document.activeElement;
    el.className = 'vz-full'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '寵物作客');
    el.innerHTML = `<div class="vz-bar"><b>🐾 寵物作客</b><button type="button" class="vz-b soft" data-close>關閉</button></div><div class="vz-body"><div class="vz-app"></div><aside class="vz-book"></aside></div>`;
    document.body.append(el);
    const home = site.home ? site.home() : null, app = new App(el.querySelector('.vz-app'), { home, codec: site.codec, store: site.store, list: site.list, onHome: h => { el.querySelector('.vz-book').innerHTML = bookHtml(site.store, h); }, room: 'green', net: net(), claw: () => { close(); site.clawOpen(); }, metPal, pet: site.look(), nameOf: site.nameOf, scan: () => scan(site.codec) });
    el.querySelector('.vz-book').innerHTML = bookHtml(site.store, home);
    const b = box = { el, app, was, raf: 0, last: performance.now(), key: ev => {
      if (document.querySelector('.vz-cam')) return;
      if (ev.key === 'Escape') { close(); return; }
      const m = /^(?:Key([A-Z])|(?:Digit|Numpad)([0-9]))$/.exec(ev.code || '');
      if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && app.key(ev.code === 'Backspace' ? '<' : m ? m[1] || m[2] : '')) ev.preventDefault();
    } };
    const loop = now => { if (box !== b) return; const dt = clamp((now - b.last) / 1000, 0, 0.1); b.last = now; app.tick(dt); b.raf = requestAnimationFrame(loop); };
    b.raf = requestAnimationFrame(loop);
    el.querySelector('[data-close]').addEventListener('click', close);
    document.addEventListener('keydown', b.key);
    el.querySelector('[data-close]').focus({ preventScroll: true });
    engine().catch(() => {});   // 先把掃描程式準備好
  }
  function close() {
    if (!box) return;
    hush(); cancelAnimationFrame(box.raf); document.removeEventListener('keydown', box.key); box.el.remove();
    try { box.was && box.was.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
    box = null;
  }

  function css() {
    if (document.getElementById('vzCss')) return;
    const st = document.createElement('style');
    st.id = 'vzCss';
    st.textContent = `
.vz,.vz-full,.vz-cam{--ink:#4a3b32;--green:#23855a;--orange:#c95f14;--line:#f0d9c4;color:var(--ink);font:16px/1.55 "Microsoft JhengHei UI","PingFang TC","Noto Sans TC","PuppyEmoji",sans-serif}
.pz-hub-btn.pz-visit{background:linear-gradient(135deg,#ffb23e,#ff7a2f);border-color:#ff8a1f;color:#3d1c00;box-shadow:0 0 0 4px rgba(255,178,62,.35),0 6px 14px rgba(200,90,0,.25)}.pz-hub-btn.pz-visit small{color:#3d1c00}
.vz-full{position:fixed;inset:0;z-index:9000;background:#fff3df;display:flex;flex-direction:column;overflow:auto;overscroll-behavior:contain}
.vz-bar{display:flex;align-items:center;gap:12px;padding:8px 16px;padding-top:max(8px,env(safe-area-inset-top));background:#fff;border-bottom:2px solid var(--line);position:sticky;top:0;z-index:2}.vz-bar b{flex:1;font-size:20px}.vz-bar .vz-b{min-height:44px}
.vz-body{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px;max-width:1180px;width:100%;margin:0 auto;padding:14px 16px 24px;box-sizing:border-box;align-items:start}
.vz{background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 6px 20px rgba(120,80,40,.12)}
.vz-book{background:#fff;border-radius:22px;padding:14px 16px;box-shadow:0 6px 20px rgba(120,80,40,.12)}
.vz-book h3{margin:0 0 4px;font-size:19px}.vz-book h4{margin:14px 0 4px;font-size:16px;display:flex;justify-content:space-between}.vz-book h4 span{font-weight:400}.vz-book p{margin:0 0 6px;font-size:14.5px}
.vz-book ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}.vz-book li{display:flex;gap:10px;align-items:center;background:#f7f2ec;border-radius:12px;padding:7px 10px}.vz-book li.ok{background:#e3f6ea}
.vz-book li .ic{font-size:26px;width:34px;text-align:center;filter:grayscale(1);opacity:.55}.vz-book li.ok .ic{filter:none;opacity:1}.vz-book li div{flex:1;min-width:0}.vz-book li small{display:block;font-size:13.5px;line-height:1.35;color:#6a5648}.vz-book li.ok small{color:#1c6b48}
.vz-book .bar{display:block;height:7px;border-radius:9px;background:#e4d6c8;margin:4px 0 2px;overflow:hidden}.vz-book .bar i{display:block;height:100%;background:#f0883e}
.vz-top{display:flex;gap:10px;align-items:center;padding:8px 14px;min-height:46px}.vz-title{flex:1;font-size:18px;line-height:1.3}
.vz-clock{background:#fde8e6;color:#a92c25;border-radius:999px;padding:2px 12px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}.vz-star{font-weight:700;white-space:nowrap}
.vz-stage{position:relative;background:#cfeedd}.vz-stage canvas{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;display:block;max-width:100%;width:calc(52vh*640/340);aspect-ratio:640/340;margin:0 auto}.vz.small .vz-stage canvas{width:calc(27vh*640/340)}
.vz-note{pointer-events:none;position:absolute;left:0;right:0;bottom:12%;width:max-content;max-width:90%;margin:auto;background:#fffdf8;border:3px solid #2fa86b;border-radius:16px;padding:8px 18px;text-align:center}.vz-demo{margin-top:14px;padding:10px 12px;border-radius:14px;background:#fff6d6}.vz-demo>b{display:block;margin-bottom:8px;font-size:15px}.vz-demo .vz-b{min-height:46px;font-size:16px}.vz-note .vz-show{font-size:22px;line-height:1.35}.vz-note[hidden]{display:none}.vz-note b,.vz-note span{display:block}
.vz-voice{border:0;border-radius:999px;min-height:44px;padding:4px 14px;background:#fff;color:var(--ink);box-shadow:inset 0 0 0 2px var(--line);font:700 15px/1.3 inherit;font-family:inherit;white-space:nowrap;cursor:pointer}.vz-voice[hidden]{display:none}.vz-voice[aria-pressed=true]{background:#e3f6ea;box-shadow:inset 0 0 0 2px var(--green)}.vz-voice:focus-visible{outline:3px solid #2f6fd6;outline-offset:2px}
.vz-panel{padding:12px 14px 16px}
.vz-row{display:flex;flex-wrap:wrap;gap:10px}.vz-row .vz-b{flex:1 1 180px}
.vz-b{border:0;border-radius:14px;min-height:52px;padding:8px 16px;font-family:inherit;font-weight:700;font-size:17px;line-height:1.3;color:#fff;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}
.vz-b.go{background:var(--green)}.vz-b.in{background:var(--orange)}.vz-b.soft{background:#fff;color:var(--ink);box-shadow:inset 0 0 0 2px var(--line)}
.vz-b.gift,.vz-b.sec{background:#fff6d6;color:#6b4c00;box-shadow:inset 0 0 0 2px #f5b301}.vz-b.gift[aria-pressed=true],.vz-b.sec[aria-pressed=true]{background:#ffd84d}
.pz-hub-btn.pz-fair{background:linear-gradient(135deg,#8a35c9,#d12f78);border-color:#b32f8f;color:#fff;box-shadow:0 0 0 4px rgba(209,47,120,.25),0 6px 14px rgba(120,20,90,.3)}.pz-hub-btn.pz-fair small{color:#fff}
.vz-b:disabled{opacity:.5;cursor:default}.vz-b:focus-visible{outline:3px solid #2f6fd6;outline-offset:2px}
.vz-msg{margin:8px 2px;min-height:1.6em;font-weight:700}.vz-day{margin:4px 2px 0;font-size:15px}
.vz-qrbox{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:16px;align-items:center}
.vz-qr{max-width:min(330px,36vh);width:100%;box-sizing:border-box;margin:0 auto;background:#fff;border:6px solid #2fa86b;border-radius:16px;overflow:hidden}.vz-qr svg{display:block;width:100%;height:auto}
.vz-qrs{min-width:0}.vz-code{margin:8px 0 0;text-align:center}.vz-code small{display:block;color:#7a6250;font-size:15px;line-height:1.4}.vz-code b{display:block;font:700 44px/1.2 Consolas,Menlo,"Roboto Mono",monospace;letter-spacing:.14em;white-space:nowrap}
.vz-typed{display:flex;gap:5px;justify-content:center;margin:4px 0 12px}.vz-typed i{font:700 26px/46px Consolas,Menlo,"Roboto Mono",monospace;flex:0 1 40px;min-width:0;height:46px;text-align:center;border-radius:10px;background:#fff6d6;box-shadow:inset 0 0 0 2px #f5b301}
.vz-keys{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:0 auto 12px;max-width:520px}.vz-b.key{background:#fff;color:var(--ink);box-shadow:inset 0 0 0 2px var(--line);min-height:54px;padding:2px;font-size:24px}
.vz-side{display:grid;gap:10px}.vz-side p{margin:0}.vz-secs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.vz-secs span{grid-column:1/-1;font-weight:700}.vz-secs .vz-b{min-height:48px;padding:4px 0;font-size:15.5px}
.vz-acts{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}
.vz-b.act{background:#fff;color:var(--ink);box-shadow:inset 0 0 0 2px var(--line);padding:6px 2px;font-size:14.5px}.vz-b.act span{display:block;font-size:26px;line-height:1.25}
.vz-b.act.did{background:#e3f6ea}.vz-b.next{box-shadow:inset 0 0 0 4px #f5b301}.vz-b.act.now{background:#ffe3c8;box-shadow:inset 0 0 0 4px #f0883e;opacity:1}
.vz-diary{background:#fff6d6;border-radius:14px;padding:12px 16px;margin-bottom:12px}.vz-diary>*{display:block}.vz-diary span b{display:inline}.vz-diary .vz-row{display:flex;margin-top:10px}
.vz-cam{position:fixed;inset:0;z-index:9100;background:#241a14;color:#fff;display:flex;flex-direction:column;gap:12px;padding:16px;align-items:center;justify-content:center;box-sizing:border-box}
.vz-cam-v{position:relative;flex:0 1 auto;min-height:0;width:min(100%,900px);max-height:72vh;aspect-ratio:4/3;border-radius:18px;overflow:hidden;background:#000}.vz-cam video{width:100%;height:100%;object-fit:cover;display:block}
.vz-cam-v i{position:absolute;left:50%;top:50%;height:62%;aspect-ratio:1;transform:translate(-50%,-50%);border:5px solid #ffd84d;border-radius:22px;box-shadow:0 0 0 999px rgba(20,12,6,.35)}
.vz-cam p{margin:0;font-size:18px;font-weight:700;text-align:center}.vz-cam .vz-row{width:min(100%,640px)}.vz-cam .vz-row .vz-b{flex:1 1 130px;padding:8px}
@media(max-width:900px){.vz-body{grid-template-columns:minmax(0,1fr)}.vz-book ul{grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}}
@media(max-width:480px){.vz-voice{font-size:20px;padding:4px 10px}.vz-voice span{display:none}.vz-title{font-size:16.5px}.vz-body{padding:10px 8px 20px}.vz-qrbox{grid-template-columns:minmax(0,1fr)}.vz-qr{max-width:260px}.vz-b{font-size:16px}.vz-acts{grid-template-columns:repeat(4,minmax(0,1fr))}.vz-b.act{font-size:13px}}`;
    document.head.append(st);
  }

  window.PuppyVisit = {
    mount, open, close, tile, locked, fairTile, openFair, fairLocked, awayLeft: () => (site ? site.store.awayLeft() : 0), isOpen: () => !!box,
    App, Stage, Party, makeStore, makeCodec, qrSvg, bookHtml, css, skills, maskOf, staySec, ACTS, PLAY, DUR, TALK, today, cloud, giftHtml, settle: () => (site && !box ? site.store.settle() : null),
    K: { BASE_SEC, STEP_SEC, DAY_SEC, HOME_SEC, NEED_XP, LUCK, IDEAS },
    _t: { fairInvite, fairPals, metPal, app: () => box && box.app, scan, readPhoto, engine, site: () => site, shift: n => { dayShift = n; } }
  };
})();
