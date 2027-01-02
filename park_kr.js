// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》小狗樂園：한 韓語樂園（v3.178.0，老師 2027-01-02）
// 給還不認字的孩子：聽韓語、看圖、動手玩。12 個地方，每個地方＝認識 6 個詞＋3 個小遊戲＋一個禮物；禮物會放進「我的韓國小鎮」，按了也會說韓語。
// 原則和小狗樂園一樣：沒有倒數、沒有叉叉、不扣分；按錯會唸出按到的那個詞，再讓答案亮起來。只存在這台裝置（S.kr）。
// 說話：韓語用裝置的韓語語音，說明用中文。v3.181.0 起預設「中文帶路」（見 easy()）；S.kr.g='mix' 中文＋韓語、'ko' 全部說韓語。想加詞：改 W；想加遊戲：寫一個 G.xxx(done)，再放進 PL 的清單。
(function () {
  'use strict';
  window.PuppyParkKr = function (A) {
    const { app, pick, shuf, note, snd, later, tap, bits, flash } = A, K = () => A.S().kr, zhOn = () => K().g !== 'ko', rnd = n => Math.floor(Math.random() * n);

    // ════ 韓語小工具 ════
    const bat = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 > 0; };
    const ye = w => w + (bat(w) ? '이에요' : '예요'), eul = w => w + (bat(w) ? '을' : '를'), ha = w => w + '하고';
    const N1 = ['영', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], N2 = ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], N3 = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구', '십'], ZN = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'];
    const PRAISE = ['잘했어요!', '최고예요!', '와, 맞아요!', '멋져요!', '딩동댕!'];

    // ════ 中文帶路（v3.181.0，老師 2027-01-02：只聽得懂中文的幼兒，一進來全是韓語會直接放棄）════
    // 預設：說明、題目、稱讚都講中文，韓語只出現「那一個詞」。同一個地方：第 1 次先中文再韓語，第 2 次先韓語再中文，第 3 次起題目裡的詞只講韓語（按錯、等久了才講中文）。
    // 每句韓語先經過 easy()：FIX 是固定的句子（空的＝旁邊已經有中文，不用講），PAT 是句型。沒有對到的會記在 T.miss，自動遊玩測試要是空的。
    // S.kr.g：沒有或 'zh'＝中文帶路、'mix'＝中文＋韓語（原本的）、'ko'＝全韓語
    const ez = () => zhOn() && K().g !== 'mix', clean = z => String(z || '').replace(/（.*/, ''), miss = [];
    const FIX = { '잘했어요!': '好棒！', '최고예요!': '你最厲害！', '와, 맞아요!': '哇，答對了！', '멋져요!': '太帥了！', '딩동댕!': '叮咚！', '눌러 보세요!': '', '똑똑똑!': '叩叩叩！', '불이 켜졌어요!': '燈亮了！', '냠냠냠! 맛있어요!': '', '맛있겠다!': '看起來好好吃！', '짝꿍을 찾아요!': '', '짝꿍 찾기!': '', '누구예요?': '', '뭐예요?': '', '출발! 부릉부릉!': '', '모두 탔어요! 출발! 부릉부릉!': '', '순서대로 눌러요!': '', '로켓 출발 준비!': '', '참 잘했어요!': '', '발사! 슝!': '', '집을 만들어요!': '', '우리 집 완성!': '', '다음은 뭐예요?': '', '멋져요! 나가요!': '', '와, 멋져요! 나가요!': '', '뭐라고 해요?': '', '오늘도 왔네요!': '', '안녕! 오늘도 왔네요! 선물이에요!': '', '참 잘했어요! 선물이에요!': '', '우리 마을이에요!': '', '안녕하세요! 어디 갈까요?': '', '뭐 하고 놀까요?': '', '안녕! 어디 갈까요?': '' };
    const XD = [['김밥', '紫菜飯捲'], ['비빔밥', '韓式拌飯'], ['라면', '拉麵'], ['빙수', '韓式刨冰'], ['커요', '大'], ['작아요', '小'], ['많아요', '多'], ['적어요', '少'], ['길어요', '長'], ['짧아요', '短']];
    let DI = null;
    function zhOf(w) {   // 韓語詞 → 中文。同一個字有兩個意思（배＝船、肚子）時，先看現在在哪個地方
      const f = L => { const x = (L || []).find(a => a[1] === w); return x && clean(x[2]); }, p = R && R.p, here = (p === 'body' && (PT.find(a => a[0] === w) || [])[1]) || f(p && W[p]); if (here) return here; if (!p && MGZ(w)) return MGZ(w);
      if (!DI) { DI = {}; const put = (k, z) => { if (k && !DI[k]) DI[k] = clean(z); }; Object.values(W).forEach(L => L.forEach(x => put(x[1], x[2]))); DISH.forEach(d => d[3].forEach(x => put(x[1], x[2]))); ACT.forEach(x => put(x[1], x[2])); PT.forEach(x => put(x[0], x[1])); PIC.forEach(P => P[4].forEach(x => put(x[0], x[1]))); GF.forEach(x => put(x[1], x[2])); Object.values(PL).forEach(x => put(x[1], x[2])); Object.values(GN).forEach(x => put(x[1], x[2])); XD.forEach(x => put(x[0], x[1])); N3.forEach((x, i) => put(x, ZN[i].replace('兩', '二'))); }
      return DI[w] || '';
    }
    const isN = t => { const i = Math.max(N1.indexOf(t), N2.indexOf(t)); return i > 0 ? i : 0; }, U4 = '(?:개|마리|명|대)', SNDS = () => SND.map(x => x[1]);
    // 一句韓語拆成 [文字, 1 韓語／0 中文／2 要教的詞]；null＝沒見過的句子
    function parts(t) {
      t = t.trim(); if (t in FIX) return FIX[t] ? [[FIX[t], 0]] : []; const w = t.replace(/[!?.…]+$/, ''); if (w in FIX) return FIX[w] ? [[FIX[w], 0]] : []; if (zhOf(w)) return [[w, 2]]; let m; const X = s => parts(s) || [[s, 1]], num = s => [N1[isN(s)], 2];
      if (SNDS().includes(w) || /^코+$/.test(w) || SNDS().some(s => w === `${s}! ${s}`)) return [[t, 1]];
      for (const [p, z] of [['여기 있어요! ', '在這裡！'], ['찾았다! ', '找到了！'], ['똑같아요! ', '一樣的！'], ['아니요, ', '不是，'], ['짜잔! ', ''], ['순서대로 눌러요! ', ''], ['이게 더 ', ''], ['이건 ', ''], ['코코코코… ', '']]) if (t.startsWith(p)) return (z ? [[z, 0]] : p[0] === '코' ? [['코코코코', 1]] : []).concat(X(t.slice(p.length)));
      if ((m = t.match(/^(.+)\? 같이 세어 봐요\. (.+)$/))) return [['不是喔，我們一起數！', 0], [m[2], 1]];
      if (t.split(', ').every(x => isN(x.replace('!', '')))) return [[t, 1]];
      if ((m = t.match(new RegExp(`^(.+) (\\S+) ${U4}, 그리고 (\\S+) ${U4}\\. .*$`)))) return [[zhOf(m[1]) + '，', 0], num(m[2]), ['加上', 0], num(m[3])];
      if ((m = t.match(/^(\S+)하고 (\S+), 모두 몇 개예요\?$/))) return [num(m[1]), ['加', 0], num(m[2])];
      if (/^모두 몇 /.test(t) || /^몇 /.test(t) || /^어느 게 더 /.test(t) || / 만들어요!$/.test(t)) return [];
      if ((m = t.match(new RegExp(`^모두 (\\S+) ${U4}!`)))) return [num(m[1])];
      if ((m = t.match(new RegExp(`^(\\S+) ${U4}!$`))) && isN(m[1])) return [num(m[1])];
      if ((m = t.match(new RegExp(`^(\\S+) 개예요\\. .*$`)))) return [['現在是', 0], num(m[1])];
      if ((m = t.match(new RegExp(`^(.+), 몇 ${U4}예요\\?$`)))) return X(m[1]).concat([['有幾個？', 0]]);
      if ((m = t.match(/^(.+) (\S+) 개 주세요!$/)) && isN(m[2])) return [[`請給我${ZN[isN(m[2])]}個${zhOf(m[1])}！`, 0], [N1[isN(m[2])], 1]];
      if ((m = t.match(/^(.+) (\S+) 개! 고마워요!$/))) return [num(m[2])];
      if ((m = t.match(/^(\S+)[은는] (\S+)!$/)) && zhOf(m[2])) return [[`把${zhOf(m[1])}塗成`, 0], [m[2], 2]];
      if ((m = t.match(/^(.+)… 다음은 뭐예요\?$/))) return m[1].split(', ').map(x => [x, 1]);
      if (t.includes(', ')) { const a = t.replace(/!$/, '').split(', '); if (a.length === 2 && SNDS().includes(a[1])) return [[a[0], 2], ['的叫聲是', 0], [a[1], 1]]; if (a.length === 2 && isN(a[1])) return [[a[0], 2], [a[1], 1]]; if (a[1] === '고마워요') return [[a[0], 2]]; if (a.length > 3 && a.every(zhOf)) return a.map(x => [x, 1]); }
      if ((m = t.match(/^(.+) 어디 있어요\?$/))) return X(m[1]).concat([['在哪裡？', 0]]);
      if ((m = t.match(/^(.+) 주세요!$/))) return [['請給我', 0]].concat(X(m[1]));
      if ((m = t.match(/^(.+) 타세요!$/))) return X(m[1]).concat([['請上車！', 0]]);
      if ((m = t.match(/^(.+)[을를] (찾아요|넣어요)!$/)) && zhOf(m[1])) return [[m[2] === '찾아요' ? '找一找，' : '放進去，', 0], [m[1], 2]];
      if ((m = t.match(/^(.+?)(이에요|예요)[.!]*$/)) && zhOf(m[1])) return [['這是', 0], [m[1], 2]];
      if ((m = t.match(/^(.+) 네 번!$/)) || (m = t.match(/^(.+) 완성!/)) || (m = t.match(/^(.+)! (?:잡아요|톡톡)!$/))) return X(m[1]);
      if ((m = t.match(/^(\S+) (써요|해요|신어요|메요|껴요)!$/))) return [['幫牠穿戴', 0], [m[1], 2]];
      const s = t.match(/^(.+?!) (.+)$/); if (s) { const a = parts(s[1]), b = parts(s[2]); if (a && b) return a.concat(b); } return null;
    }
    function easy(list, keep) {
      const o = [], lv = R ? R.lv : 0, has = z => o.some(x => !x[1] && x[0].includes(z)); const zh = z => { const k = z.replace(/[！，。？]/g, ''); if (k && !has(k)) o.push([z, 0]); };
      list.forEach(([t, k]) => {
        if (!k) return zh(t); if (SCS().includes(t)) return; let P = parts(t); if (!P) { if (!miss.includes(t)) miss.push(t); P = list.some(x => !x[1]) ? [] : [[t, 1]]; }
        P.forEach(([x, c]) => { if (!c) return zh(x); if (c === 1) return o.push([x, 1]); const z = zhOf(x); if (lv >= 2 && !keep) return o.push([x, 1]); if (lv === 1) { o.push([x, 1]); return zh(z); } zh(z); o.push([x, 1]); });
      });
      return o.filter((x, i) => !(x[1] && i && o[i - 1][1] && o[i - 1][0] === x[0] && i > 1 && o[i - 2][0] === x[0]));
    }
    // 畫面上的字：大字是中文，小字是這一句裡的韓語詞
    function face(k, z) { const P = k ? parts(k) || [] : [], w = P.filter(x => x[1]).map(x => x[0]).join(' '), c = P.map(x => (x[1] === 2 ? (R && R.lv >= 2 ? '' : zhOf(x[0])) : x[1] ? '' : x[0])).join(''); return [P.some(x => x[1] === 2) && !/把.*塗|聽聽看，要放|哪一個比較|合起來/.test(z || '') && c.length > 1 ? c : z || c, w]; }
    const MGZ = w => { const m = MG.find(x => x[2] === w); return m ? m[3] : ''; };
    const SCS = () => Object.values(SC).flatMap(L => L.map(s => s[1]));

    // ════ 說話：一句一句排隊，[字, 1]＝韓語、[字, 0]＝中文 ════
    let last = [];
    const vs = p => { try { return window.speechSynthesis.getVoices().filter(v => p.test(v.lang)); } catch (e) { return []; } };
    const noKo = () => { try { return !('speechSynthesis' in window) || (window.speechSynthesis.getVoices().length > 0 && !vs(/^ko/i).length); } catch (e) { return true; } };
    function sp(list, keep, raw) {   // raw：已經排好中文、韓語，照唸（魔法小狗）
      list = list.filter(x => x && x[0] && (x[1] || zhOn())); if (!keep) last = list; if (ez() && !raw) list = easy(list, keep);
      list.forEach(x => A.said.push(x[0])); while (A.said.length > 50) A.said.shift();
      if (!A.S().set.voice || !('speechSynthesis' in window)) return;
      try {
        const sy = window.speechSynthesis; sy.cancel();
        list.forEach(([t, ko]) => { const u = new SpeechSynthesisUtterance(t), v = ko ? vs(/^ko/i) : vs(/^zh[-_]TW/i); u.lang = ko ? 'ko-KR' : 'zh-TW'; u.rate = ko ? 0.8 : 0.95; u.pitch = 1.1; if (v.length) u.voice = v.find(x => /Google|Natural|Premium|Enhanced|Yuna|SunHi/i.test(x.name)) || v[0]; sy.speak(u); });
      } catch (e) { /* 忽略 */ }
    }
    const ko = (t, keep) => sp([[t, 1]], keep), good = (w, ...more) => sp([[pick(PRAISE), 1], [w, 1], ...more], true);

    // ════ 詞：[圖, 韓語, 中文] ════
    const rows = s => s.trim().split('\n').map(x => x.split('|'));
    const COL = { 빨간색: '#e5382f', 노란색: '#ffd21f', 파란색: '#2b7de0', 초록색: '#3fa34d', 분홍색: '#f78fb5', 보라색: '#8a4fc8', 주황색: '#f5871f', 하얀색: '#ffffff', 까만색: '#2b2b2b', 갈색: '#8a5a32' };
    const SHP = { 동그라미: '<circle cx="50" cy="50" r="40"/>', 세모: '<path d="M50 10L92 86H8z"/>', 네모: '<path d="M14 14h72v72H14z"/>', 별: '<path d="M50 7l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 39l31-4z"/>', 하트: '<path d="M50 90C-6 50 16 10 40 14q8 2 10 12q2-10 10-12c24-4 46 36-10 76z"/>' };
    const shp = (k, c) => `<svg class="ks" viewBox="0 0 100 100" aria-hidden="true"><g fill="${c || '#ffb300'}" stroke="#4a3826" stroke-width="5" stroke-linejoin="round">${SHP[k]}</g></svg>`;
    const blob = k => `<b class="kbl" style="background:${COL[k]}"></b>`;
    const W = {
      hi: rows(`👋|안녕하세요|你好\n🚪|안녕히 가세요|再見（送客人）\n🎁|감사합니다|謝謝您\n🙇|미안해요|對不起\n👌|괜찮아요|沒關係\n💖|사랑해요|我愛你\n🍚|잘 먹겠습니다|我要開動了\n😋|잘 먹었습니다|我吃飽了\n🌙|안녕히 주무세요|晚安（對大人說）\n🙆|네|是、好\n🙅|아니요|不是、不要\n🎂|축하해요|恭喜`),
      fam: rows(`👩|엄마|媽媽\n👨|아빠|爸爸\n👵|할머니|奶奶、外婆\n👴|할아버지|爺爺、外公\n👦|형|哥哥（男生叫的）\n👧|누나|姊姊（男生叫的）\n👶|아기|寶寶\n🧔|삼촌|叔叔、舅舅\n👱‍♀️|이모|阿姨\n🧒|동생|弟弟妹妹`),
      food: rows(`🍚|밥|飯\n💧|물|水\n🥛|우유|牛奶\n🍞|빵|麵包\n🍎|사과|蘋果\n🍌|바나나|香蕉\n🍓|딸기|草莓\n🍇|포도|葡萄\n🍉|수박|西瓜\n🥚|계란|雞蛋\n🍖|고기|肉\n🍜|국수|麵\n🍦|아이스크림|冰淇淋\n🍪|과자|餅乾\n🥕|당근|紅蘿蔔\n🍊|귤|橘子`),
      ani: rows(`🐶|강아지|小狗\n🐱|고양이|貓\n🐰|토끼|兔子\n🐻|곰|熊\n🐯|호랑이|老虎\n🐘|코끼리|大象\n🦆|오리|鴨子\n🐟|물고기|魚\n🐦|새|小鳥\n🐷|돼지|豬\n🐵|원숭이|猴子\n🦁|사자|獅子\n🐸|개구리|青蛙\n🐧|펭귄|企鵝\n🐮|소|牛`),
      body: rows(`👀|눈|眼睛\n👃|코|鼻子\n👄|입|嘴巴\n👂|귀|耳朵\n✋|손|手\n🦶|발|腳\n🦵|다리|腿\n🦷|이|牙齒`),
      col: Object.entries({ 빨간색: '紅色', 노란색: '黃色', 파란색: '藍色', 초록색: '綠色', 분홍색: '粉紅色', 보라색: '紫色', 주황색: '橘色', 하얀색: '白色', 까만색: '黑色', 갈색: '咖啡色' }).map(x => [blob(x[0]), x[0], x[1]]),
      num: Array.from({ length: 10 }, (_, i) => [`<b class="kn">${i + 1}</b>`, N1[i + 1], ZN[i + 1].replace('兩', '二')]),
      shape: Object.entries({ 동그라미: '圓形', 세모: '三角形', 네모: '四方形', 별: '星星', 하트: '愛心' }).map((x, i) => [shp(x[0], ['#ff6b6b', '#4aa8ff', '#57c46a', '#ffcf3f', '#f78fb5'][i]), x[0], x[1]]),
      ride: rows(`🚗|자동차|汽車\n🚌|버스|公車\n🚂|기차|火車\n✈️|비행기|飛機\n🚢|배|船\n🚲|자전거|腳踏車\n🚕|택시|計程車\n🚒|소방차|消防車\n🚑|구급차|救護車\n🚓|경찰차|警車\n🚇|지하철|捷運\n🚀|로켓|火箭`),
      wear: rows(`🧢|모자|帽子\n👕|옷|衣服\n👖|바지|褲子\n👗|치마|裙子\n👟|신발|鞋子\n🧦|양말|襪子\n🧤|장갑|手套\n🧣|목도리|圍巾\n🎒|가방|書包\n👓|안경|眼鏡\n☂️|우산|雨傘`),
      need: rows(`🍽️|배고파요|我肚子餓\n🥤|목말라요|我口渴\n🚽|화장실 가고 싶어요|我想上廁所\n🆘|도와주세요|請幫我\n🥶|추워요|好冷\n🥵|더워요|好熱\n🤕|아파요|好痛\n🥱|졸려요|我想睡覺\n➕|더 주세요|請再給我一些\n✅|다 했어요|我做完了\n🛝|같이 놀아요|一起玩吧\n🤗|안아 주세요|抱抱我`),
      feel: rows(`😊|행복해요|我很幸福\n😄|기뻐요|我很高興\n😢|슬퍼요|我很難過\n😠|화났어요|我生氣了\n😨|무서워요|我好害怕\n😲|놀랐어요|嚇一跳\n🤣|재미있어요|好好玩\n😳|부끄러워요|好害羞\n😴|졸려요|想睡覺\n🤒|아파요|不舒服`)
    };
    // 12 個地方：代號 → [圖, 韓語, 中文, 顏色, 小遊戲（第一個一定會玩）]
    const PL = {
      hi: ['👋', '인사', '打招呼', '#ff8a5c', 'talk find pair flash'], fam: ['👵', '가족', '家人', '#f78fb5', 'peek bus find pair flash bubble'], food: ['🍎', '음식', '好吃的', '#e5382f', 'feed cook give count bubble pair'], ani: ['🐯', '동물', '動物', '#f5871f', 'sound peek flash bus count bubble race'],
      body: ['👃', '몸', '身體', '#57c46a', 'touch simon find pair'], col: ['🎨', '색깔', '顏色', '#8a4fc8', 'paint bubble patt find'], num: ['🔢', '숫자', '數字', '#2b7de0', 'rocket count give plus'], shape: ['🔺', '모양', '形狀、大小', '#ffb300', 'house cmp patt find bubble'],
      ride: ['🚌', '탈것', '車子', '#4aa8ff', 'race find flash count pair peek'], wear: ['🧢', '옷', '穿衣服', '#3fa34d', 'dress find pair flash cmp'], need: ['🙋', '도와주세요', '我想要', '#e0559a', 'talk find pair'], feel: ['😊', '기분', '心情', '#7a6ff0', 'peek find pair bubble']
    };
    const GN = { find: ['🔍', '찾기', '找一找'], bubble: ['🫧', '비눗방울', '點泡泡'], peek: ['🚪', '똑똑똑', '敲敲門'], flash: ['🔦', '손전등', '手電筒'], feed: ['🍴', '냠냠', '餵小狗'], cook: ['👩‍🍳', '요리', '做韓國菜'], pair: ['🃏', '짝꿍', '翻牌配對'], sound: ['📢', '누구 소리', '誰的叫聲'], bus: ['🚌', '버스 타요', '坐公車'], touch: ['🐶', '코코코', '摸鼻子'], simon: ['🕺', '따라 해요', '跟著動'], paint: ['🖌️', '색칠', '塗顏色'], count: ['🖐️', '세어요', '數一數'], give: ['🧺', '주세요', '放進籃子'], plus: ['➕', '더하기', '加起來'], rocket: ['🚀', '로켓', '火箭出發'], cmp: ['🐘', '커요 작아요', '比一比'], house: ['🏠', '집 만들기', '蓋房子'], patt: ['🔁', '다음은?', '接下來是誰'], dress: ['🧣', '옷 입기', '幫小狗穿'], talk: ['💬', '뭐라고 해요?', '要怎麼說'], race: ['🛣️', '잡아요', '抓車車'] };

    // ════ 畫面 ════
    const css = () => {
      if (document.getElementById('kkCss')) return; const s = document.createElement('style'); s.id = 'kkCss';
      s.textContent = `.kk{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.6vmin;padding:14vmin 3vmin 3vmin;font-family:"Microsoft JhengHei UI","PingFang TC","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic","Noto Sans TC",sans-serif}
.kk .kd{width:26vmin;display:block;transform-origin:50% 100%}.kk .kd .tail{transform-origin:152px 150px;animation:wag .5s ease-in-out infinite alternate}.kk .hop2{animation:hop .45s ease-in-out 2}
.kq{display:flex;align-items:center;gap:2vmin;background:#fff;border-radius:5vmin;padding:1vmin 5vmin 1vmin 2vmin;box-shadow:0 1vmin 0 rgba(90,60,30,.18);max-width:94vw}.kq .kd{width:15vmin}.kq div{display:flex;flex-direction:column;line-height:1.25}.kq b{font-size:7vmin}.kq small{font-size:4.2vmin;color:#8a7561}.kq i{font-style:normal;font-size:12vmin;line-height:1.1}
.kg{display:grid;gap:2vmin;width:100%;max-width:172vmin;grid-template-columns:repeat(6,1fr)}.kp{background:#fff;border-radius:5vmin;border-bottom:1.8vmin solid var(--c);box-shadow:0 1vmin 0 rgba(90,60,30,.2);padding:.8vmin .6vmin .4vmin;display:flex;flex-direction:column;align-items:center;min-width:0;line-height:1.2}.kp i{font-style:normal;font-size:min(11vmin,7.4vw);line-height:1.12}.kp b{font-size:min(5vmin,2.9vw);white-space:nowrap}.kp small{font-size:min(3.6vmin,2.2vw);color:#8a7561;white-space:nowrap}.kp u{text-decoration:none;font-size:3.2vmin;min-height:4vmin;line-height:1.25}
.kf{display:flex;gap:2.4vmin;flex-wrap:wrap;justify-content:center}.kf button{background:#fff;border-radius:4vmin;padding:1.2vmin 3.4vmin;font-size:5vmin;box-shadow:0 1vmin 0 rgba(90,60,30,.2);white-space:nowrap}
.hub{gap:1.8vmin!important;padding-top:12.5vmin!important;padding-bottom:2vmin!important}.kh{font-size:6vmin;display:flex;align-items:center;gap:2vmin}.kh .kd{width:12vmin}.kc b.l{font-size:4.6vmin;white-space:nowrap}.kc b.x{font-size:4vmin;white-space:nowrap}.kc.s b.l{font-size:3.7vmin}.kc.s b.x{font-size:3.1vmin;white-space:nowrap}
.ko{display:flex;gap:3.4vmin;justify-content:center;flex-wrap:wrap;max-width:96vw}.kc{width:min(36vmin,20.5vw);height:min(38vmin,25vw);background:#fff;border:1.2vmin solid #fff;border-radius:5vmin;box-shadow:0 1.2vmin 0 rgba(90,60,30,.22);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6vmin;padding:0 .6vmin;transition:opacity .3s,transform .3s;line-height:1.2}
.kc i{font-style:normal;font-size:19vmin;line-height:1.15;display:grid;place-items:center}.kc b{font-size:5.4vmin}.kc small{font-size:3.5vmin;color:#8a7561}.kc.s{width:28vmin;height:29vmin}.kc.s i{font-size:13.5vmin}.kc.s b{font-size:4.5vmin}.kc.hint,.kt.hint{border-color:#ffb300;animation:breathe 1s ease-in-out infinite}.kc.yes{border-color:#4caf50}.kc.dim{opacity:.35;transform:scale(.9)}.kc.on{background:#fff3c4}
.ks{width:1em;height:1em;display:block}.kbl{display:block;width:.95em;height:.95em;border-radius:48% 52% 55% 45%/52% 46% 54% 48%;border:.06em solid #4a3826}.kc.s i b,.kc i b,.kt b{font-size:1em}.kn{font-size:1em;line-height:1;color:#2b7de0}
.kpl{position:absolute;inset:0}.kbu{position:absolute;width:23vmin;height:23vmin;margin:-11.5vmin;border-radius:50%;display:grid;place-items:center;font-size:12.5vmin;background:radial-gradient(circle at 32% 28%,#fff 0 8%,rgba(255,255,255,.6) 20%,#9ad8ff 100%);border:.5vmin solid #fff;will-change:transform;line-height:1}.kbu.r{background:none;border:0;font-size:19vmin}
.kdr{display:flex;gap:4vmin}.kdo{position:relative;width:40vmin;height:54vmin;background:#fff8ea;border-radius:20vmin 20vmin 2vmin 2vmin;border:1.4vmin solid #4a3826;overflow:hidden;padding:0;display:grid;place-items:center;font-size:25vmin;line-height:1}.kdo u{position:absolute;inset:0;background:var(--c);transform-origin:0 50%;transition:transform .5s;text-decoration:none}.kdo u:after{content:"";position:absolute;right:3vmin;top:50%;width:4.4vmin;height:4.4vmin;border-radius:50%;background:#ffcf3f;border:.7vmin solid #4a3826}.kdo.o u{transform:perspective(90vmin) rotateY(-102deg)}
.kdk{position:absolute;inset:0;z-index:5;pointer-events:none;background:radial-gradient(circle 21vmin at var(--x,50%) var(--y,60%),transparent 0 70%,rgba(16,20,60,.95) 100%)}.kit{position:absolute;transform:translate(-50%,-50%);font-size:17vmin;line-height:1}
.kt{background:#fff;border:1vmin solid #fff;border-radius:4vmin;box-shadow:0 1vmin 0 rgba(90,60,30,.22);width:23vmin;height:23vmin;font-size:14vmin;line-height:1;display:grid;place-items:center;padding:0;touch-action:none}.kt.n{width:20vmin;height:20vmin;font-size:12vmin;color:#2b7de0}.kt.gone{visibility:hidden}.kt.dim{opacity:.4}
.kbt{position:relative;width:min(150vmin,92vw);height:42vmin;background:#4aa8ff;border:1.4vmin solid #4a3826;border-radius:6vmin 12vmin 3vmin 3vmin;display:flex;gap:2vmin;align-items:center;justify-content:center;padding-bottom:5vmin;transition:transform 2.4s cubic-bezier(.6,0,.9,.6)}.kbt u{width:21vmin;height:22vmin;background:#e8f6ff;border:1vmin solid #4a3826;border-radius:3vmin;text-decoration:none;font-size:14vmin;line-height:1;display:grid;place-items:center}.kbt:before,.kbt:after{content:"";position:absolute;bottom:-6vmin;width:12vmin;height:12vmin;border-radius:50%;background:#555;border:2.4vmin solid #2b2b2b;box-sizing:border-box}.kbt:before{left:16%}.kbt:after{right:16%}.kbt.go{transform:translateX(160vw)}
.kw{position:relative}.kw .kd{width:60vmin}.kw em{position:absolute;font-style:normal;line-height:1;transform:translate(-50%,-50%);pointer-events:none}.kbk{position:relative;background:#fff8ea;border:1.2vmin dashed #d8b98a;border-radius:6vmin;min-width:80vmin;min-height:25vmin;padding:2vmin 3vmin;display:flex;flex-wrap:wrap;gap:1.2vmin;align-items:center;justify-content:center;font-size:13vmin;line-height:1.1;max-width:94vw}
.kv{display:flex;gap:3vmin;align-items:center;justify-content:center;flex-wrap:wrap}.kv .kbk{min-width:36vmin;max-width:62vmin;min-height:20vmin;font-size:11vmin}.kv b{font-size:13vmin;color:#c2415a}.kl.m .kt{width:17vmin;height:17vmin;font-size:11vmin}.kl{display:flex;flex-wrap:wrap;gap:2vmin;justify-content:center;max-width:150vmin}.ksv{height:44vmin;max-width:94vw;display:block}.ksv .n{fill:#fffdf6}
.kgf{font-size:42vmin;line-height:1;background:none;padding:0}.kgf.sh{animation:shake .3s}.ktw{position:absolute;inset:0;overflow:hidden}.ktw svg.bg{position:absolute;inset:0;width:100%;height:100%}.kti{position:absolute;transform:translate(-50%,-50%);background:none;padding:0;line-height:1}.kti.nw{animation:breathe .8s ease-in-out infinite}.ktq{position:absolute;left:50%;bottom:2vmin;transform:translateX(-50%);z-index:9}
.kq b.ez{font-size:min(6vmin,5.4vw);line-height:1.3}.kq small.kw1:empty{display:none}.kw1{color:#2b6fc2!important;font-weight:800}.krs{position:absolute;inset:0;overflow:hidden;touch-action:none}.krs .bg{position:absolute;inset:0;width:100%;height:100%}.krs .sky{fill:#bfe8ff;transition:fill 1s}.krs .sky.nt{fill:#27306b}.krf{position:absolute;inset:0;pointer-events:none}
.krd{position:absolute;left:0;top:0;width:40vmin;height:40vmin;background:none;padding:0;z-index:4;touch-action:none;transform-origin:50% 90%;cursor:grab}.krd .kd{width:100%}.krd:before{content:"";position:absolute;left:50%;top:-34%;transform:translateX(-50%);font-size:20vmin;line-height:1;z-index:2}.krd.bal:before{content:"🎈";top:-46%}.krd.umb:before{content:"☂️"}.krd.slp:before{content:"💤";font-size:12vmin;left:80%;top:-14%}.krd.rok:before{content:"🚀";top:62%;transform:translateX(-50%) rotate(-45deg);font-size:26vmin}.krd.dan .kd{animation:swy .28s ease-in-out infinite alternate}.krd.hue .kd{animation:khu 1.4s linear infinite}@keyframes khu{to{filter:hue-rotate(360deg)}}
.krp{position:absolute;transform:translate(-50%,-50%);line-height:1}.krp.fall{animation:kfa 4s linear forwards}@keyframes kfa{to{top:105%}}.krp.up{animation:kup 1.5s ease-out forwards}@keyframes kup{to{margin-top:-22vmin;opacity:0}}.krp.hp,.krp.pal{animation:khp .5s cubic-bezier(.3,1.7,.5,1)}@keyframes khp{from{transform:translate(-50%,-50%) scale(0)}}.krp.no{animation:shake .3s}.krp.boom{animation:kbo 1.2s ease-out forwards}@keyframes kbo{from{transform:translate(-50%,-50%) scale(.1)}60%{opacity:1}to{transform:translate(-50%,-50%) scale(1.5);opacity:0}}.krp.bow{animation:kbw 9s forwards}@keyframes kbw{0%,100%{opacity:0}12%,80%{opacity:.9}}.krp.bow svg{display:block;width:100%}
.krp.bb{width:1em;height:1em;border-radius:50%;background:radial-gradient(circle at 32% 28%,#fff 0 9%,rgba(255,255,255,.45) 22%,rgba(140,210,255,.75) 100%);border:2px solid #fff;animation:kbb 9s linear forwards}@keyframes kbb{to{top:-15%}}.krp.tw{filter:drop-shadow(0 0 1vmin #fff)}
.krb{position:absolute;left:0;right:0;bottom:0;z-index:6;display:flex;gap:1.6vmin;justify-content:center;padding:1.4vmin;background:rgba(255,255,255,.72)}.km{flex:0 1 21vmin;min-width:0;height:22vmin;background:#fff;border-radius:4vmin;border:.9vmin solid #c9a2ff;box-shadow:0 1vmin 0 rgba(90,60,30,.22);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;line-height:1.2}.km i{font-style:normal;font-size:min(10vmin,8.4vw);line-height:1.1}.km b{font-size:min(4.6vmin,3.7vw);white-space:nowrap}.km small{font-size:min(3.3vmin,2.7vw);white-space:nowrap}.km.q{border-style:dashed;border-color:#ffb300;background:#fff8dc}.km.ar{flex-basis:14vmin;border-color:#dfe6ee}.km.nw{border-color:#ffb300;animation:breathe .8s ease-in-out infinite}
.krg{position:absolute;right:2.4vmin;top:16vmin;z-index:6;background:#ffcf3f;border-radius:4vmin;padding:2vmin 3vmin;font-size:5vmin;box-shadow:0 1vmin 0 rgba(90,60,30,.25)}@media(max-aspect-ratio:1/1){.krb{flex-wrap:wrap}.km{flex:0 0 29vmin;height:21vmin}.km.ar{flex-basis:90vmin;height:10vmin}.km b{font-size:4.6vmin}.km small{font-size:3.4vmin}}
.kno{background:#fff6dc;border-radius:3vmin;padding:1.2vmin 3vmin;font-size:max(13px,2.9vmin);line-height:1.5;font-weight:700;max-width:92vw}
.kact.clap .kd{animation:clp .4s ease-in-out infinite}@keyframes klz{to{transform:rotate(78deg)}}.kact.sleep .kd{animation:klz .6s forwards}.kact.jump .kd{animation:hop .5s ease-in-out infinite}.kact.spin .kd{animation:spn .8s linear infinite;transform-origin:50% 50%}.kact.wave .kd{animation:swy .35s ease-in-out infinite alternate}.kact.sit .kd{animation:sitd 1s ease-in-out infinite}.kact .kd{width:30vmin}
@media(max-aspect-ratio:1/1){.kg{grid-template-columns:repeat(3,1fr)}.kp b{font-size:5vmin}.kp small{font-size:3.5vmin}.kp i{font-size:13vmin}.kk{padding-top:16vmin}.kc{width:40vmin;height:40vmin}.kc.s{width:29vmin;height:31vmin}.kg.g22{grid-template-columns:repeat(4,1fr)}.kg.g22 .kp i{font-size:9.5vmin}.kdr{gap:2.4vmin}.kdo{width:29vmin;height:42vmin;font-size:18vmin}.ksv{height:auto;width:72vw}.kbt{height:36vmin}.kbt u{width:18vmin;height:19vmin;font-size:12vmin}}
@media(min-aspect-ratio:1/1){.kg.g22{grid-template-columns:repeat(8,1fr)}.kg.g22 .kp i{font-size:9vmin}.kg.g22 .kp b{font-size:min(3.9vmin,2.2vw)}.kg.g22 .kp small{font-size:min(3.2vmin,1.9vw)}}
@media(max-height:480px){.kk{padding-top:max(14vmin,58px);gap:1.6vmin}.ksv{height:36vmin}.kt{width:20vmin;height:20vmin}}`;
      document.head.appendChild(s);
    };
    // 穿韓服的小狗（用小狗樂園自己畫的小狗，加上短上衣和蝴蝶結）
    const HB = '<g stroke="#4a3826" stroke-width="3.5" stroke-linejoin="round"><path d="M60 128q40 20 80 0l10 34q-50 20 -100 0z" fill="#ff9ec1"/><path d="M84 134l16 16 16-16" fill="none" stroke="#fff" stroke-width="8"/><path d="M100 150l-10 30M100 150l12 26" stroke="#2b7de0" stroke-width="7" fill="none"/><path d="M100 150q-20-12-20 2t20-2q18-12 18 2t-18-2z" fill="#2b7de0"/></g>';
    const kd = (cls, face) => A.dog('', face || 'happy').replace('class="dog ', `class="kd ${cls || ''} `).replace('<ellipse cx="98" cy="82"', HB + '<ellipse cx="98" cy="82"');
    let R = null;   // 這一趟：{ p 地方, w 這次的詞, L 遊戲清單, i 第幾個, lv }
    function bar(back) {
      const b = document.createElement('div'); b.className = 'bar', b.innerHTML = `<button class="ib" id="kBack" aria-label="回去">${back === home ? '🗺️' : back === room ? '🐶' : '🏠'}</button><div class="dots">${R && back === home ? R.L.map((_, i) => `<b class="${i < R.i ? 'on' : ''}">${i < R.i ? '⭐' : ''}</b>`).join('') : ''}</div><button class="ib" id="kSay" aria-label="再聽一次" style="margin-right:70px">🔊</button>`;
      app.appendChild(b); tap(b.querySelector('#kBack'), () => { snd.tap(); R = null; back(); }); tap(b.querySelector('#kSay'), () => sp(last, true));
    }
    function scr(h, back) { css(); A.enter('kr'); bar(back || home); const d = document.createElement('div'); d.className = 'kk'; d.innerHTML = h; app.insertBefore(d, app.firstChild); A.replay(() => sp(last, true)); return d; }
    const ctr = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const q = (k, z, pic) => ez() ? (([a, b]) => `<div class="kq">${pic ? `<i>${pic}</i>` : kd()}<div><b id="kqk" class="ez">${a}</b><small id="kqz" class="kw1" lang="ko">${b}</small></div></div>`)(face(k, z)) : `<div class="kq">${pic ? `<i>${pic}</i>` : kd()}<div><b id="kqk" lang="ko">${k}</b>${zhOn() && z ? `<small id="kqz">${z}</small>` : ''}</div></div>`;
    const setQ = (k, z) => { if (ez()) [k, z] = face(k, z); const a = document.getElementById('kqk'), b = document.getElementById('kqz'); if (a) a.textContent = k; if (b) b.textContent = z || ''; };
    // 卡片上的字：中文帶路＝中文大、韓文小（第 3 次起只放韓文，靠耳朵找）
    const lb = w => { const z = clean(w[2]), h = R && R.lv >= 2; return h ? `<b lang="ko" class="${w[1].length > 7 ? 'l x' : w[1].length > 4 ? 'l' : ''}">${w[1]}</b>` : `<b class="${z.length > 5 ? 'l x' : z.length > 4 ? 'l' : ''}">${z}</b><small class="kw1" lang="ko"${w[1].length > 7 ? ' style="font-size:2.7vmin"' : ''}>${w[1]}</small>`; };
    const card = (w, c, at, z) => ez() ? `<button class="kc ${c || ''}" data-i="${at}"><i>${w[0]}</i>${lb(w)}</button>` : `<button class="kc ${c || ''}" data-i="${at}"><i>${w[0]}</i><b lang="ko" class="${w[1].length > 9 ? 'l x' : w[1].length > 4 ? 'l' : ''}">${w[1]}</b>${z && zhOn() ? `<small>${z}</small>` : ''}</button>`;
    const MS = () => [1600, 5000, 8000][Math.min(2, R.lv)], NO = () => Math.min(4, 2 + R.lv);
    const learn = (w, self) => { K().ok[w[1]] = (K().ok[w[1]] || 0) + (self ? 1 : 0.5); A.log('kr', self); };
    const rep = (fn, ms) => A.idle(fn, ms || 9000);
    const wordsOf = (p, n) => { const a = shuf(W[p]).sort((x, y) => Math.floor(K().ok[x[1]] || 0) - Math.floor(K().ok[y[1]] || 0)); return a.slice(0, n); };
    // 共用：選一個。o＝{ d 畫面, bs 按鈕（第幾個＝ops 第幾個）, ops, good 第幾個, ask 要說的話, tip, ok(自己做對) }
    function choose(o) {
      let helped = false, over = false, busy = false; const g = o.bs.find(b => +b.dataset.i === o.good), hint = () => { if (!over) { helped = true; g.classList.add('hint'); } };
      sp(o.ask); later(hint, MS());
      o.bs.forEach(b => tap(b, () => {
        if (over || busy) return; const x = o.ops[+b.dataset.i];
        if (b !== g) { busy = true; snd.tap(); b.classList.add('dim'); sp(o.no ? o.no(x) : [[ye(x[1]) + '.', 1], [x[2], 0]], true); hint(); later(() => { busy = false; b.classList.remove('dim'); sp(o.ask, true); }, 2300); return; }
        over = true; g.classList.remove('hint'); g.classList.add('yes'); snd.yes(); bits(...ctr(g), 14); o.ok(!helped, g);
      }));
      rep(() => { if (!over) { hint(); sp(o.ask, true); } }); T.cur = { good: g, get over() { return over; } };
    }
    const others = (w, n, pool) => shuf((pool || R.w).filter(x => x[1] !== w[1])).slice(0, n);
    // 拖或點都可以：放開時在 to 附近就算
    function dragTo(el, to, fn) {
      let on = null; const end = e => { if (!on) return; const [tx, ty] = ctr(to()), m = Math.hypot(e.clientX - on.x, e.clientY - on.y), near = Math.hypot(e.clientX - tx, e.clientY - ty) < Math.min(innerWidth, innerHeight) * 0.34; on = null; el.style.transform = ''; el.style.zIndex = ''; if (m < 12 || near) fn(el); };
      el.addEventListener('pointerdown', e => { e.preventDefault(); on = { x: e.clientX, y: e.clientY }; el.style.zIndex = 20; try { el.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } });
      el.addEventListener('pointermove', e => { if (on) el.style.transform = `translate(${e.clientX - on.x}px,${e.clientY - on.y}px) scale(1.1)`; }); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', () => { on = null; el.style.transform = ''; });
      el.addEventListener('click', e => { if (e.detail === 0) fn(el); });
    }
    const fly = (from, to, cb) => { const [a, b] = ctr(from), [c, d] = ctr(to); from.style.transition = 'transform .45s'; from.style.transform = `translate(${c - a}px,${d - b}px) scale(.6)`; later(cb, 460); };
    const loop = f => { let id = 0, t0 = performance.now(), on = true; const s = t => { if (!on) return; f(Math.min(0.06, (t - t0) / 1000) * (A.S().set.calm ? 0.5 : 1), t); t0 = t; id = requestAnimationFrame(s); }; id = requestAnimationFrame(s); A.onLeave(() => { on = false; cancelAnimationFrame(id); }); };

    // ════ 小遊戲 ════
    const G = {};
    // 認識新朋友：點每一張圖，聽韓語
    G.card = done => {
      const d = scr(`${q('뭐예요?', '點一點，聽韓語！')}<div class="ko" style="max-width:min(108vmin,96vw)">${R.w.map((w, i) => card(w, 's', i, w[2])).join('')}</div>`), seen = new Set(), bs = [...d.querySelectorAll('.kc')]; let over = false;
      sp([['눌러 보세요!', 1], ['點一點，聽聽看韓語怎麼說！', 0]]);
      bs.forEach((b, i) => tap(b, () => { if (over) return; note(523 + i * 60, 0, 0.2, 'triangle', 0.12); b.classList.add('on'); b.classList.remove('hint', 'hop2'); void b.offsetWidth; b.classList.add('hop2'); const w = R.w[i]; sp([[w[1], 1], [w[2].replace(/（.*/, ''), 0], [w[1], 1]], true); last = [[w[1], 1]]; seen.add(i); if (seen.size === bs.length) { over = true; later(() => { snd.yes(); ko(pick(PRAISE), true); later(done, 1500); }, 3600); } }));
      rep(() => { const k = bs.findIndex((_, i) => !seen.has(i)); if (k >= 0) { bs[k].classList.add('hint'); } }, 6000); T.cur = { all: bs, get over() { return over; } };
    };
    // 找一找
    G.find = (done, n = 0) => {
      const w = R.w[n % R.w.length], ops = [w, ...others(w, NO() - 1)], ph = ['hi', 'need', 'feel'].includes(R.p), k = ph ? w[1] : R.p === 'col' || R.p === 'shape' ? `${eul(w[1])} 찾아요!` : `${w[1]} 어디 있어요?`;
      const d = scr(`${q(k, '聽韓語，找找看是哪一個')}<div class="ko">${shuf(ops.map((x, i) => card(x, '', i))).join('')}</div>`);
      choose({ bs: [...d.querySelectorAll('.kc')], ops, good: 0, ask: [n ? null : ['聽韓語，找找看！', 0], [w[1], 1], [k, 1]], ok: s => { learn(w, s); good(ph ? w[1] : '여기 있어요! ' + w[1] + '!', [w[2].replace(/（.*/, ''), 0]); later(() => (n + 1 >= 4 ? done() : G.find(done, n + 1)), 3000); } });
    };
    // 點泡泡、抓車車：會動的圖裡，點韓語說的那一種
    const moving = (race) => done => {
      const w = R.w[rnd(R.w.length)], ot = others(w, 2 + Math.min(2, R.lv)), NEED = 4, d = scr(`<div style="position:absolute;top:13vmin;z-index:6">${q(`${w[1]}! ${race ? '잡아요!' : '톡톡!'}`, race ? '抓住它！點四次' : '點破一樣的泡泡！點四個')}</div><div class="kpl"></div>`), box = d.querySelector('.kpl'), B = []; d.style.padding = 0; d.style.justifyContent = 'flex-start'; let n = 0, over = false;
      if (race) box.innerHTML = '<svg style="position:absolute;left:0;bottom:0;width:100%;height:62%" preserveAspectRatio="none" viewBox="0 0 100 60"><path d="M0 0h100v60H0z" fill="#7b7f8a"/><path d="M0 20h100M0 40h100" stroke="#fff" stroke-width="1" stroke-dasharray="6 5"/></svg>';
      const reset = (b, first) => { const t = B.filter(x => x !== b && x.w === w).length < 2; b.w = t ? w : pick(ot); b.el.innerHTML = b.w[0]; b.s = 0.6 + Math.random() * 0.5; b.hit = 0; if (race) { b.y = 0.5 + b.k % 3 * 0.19; b.x = first ? b.k * 0.24 + 0.1 : -0.15 - Math.random() * 0.2; } else { b.x = 0.1 + (b.k % 7) / 7 * 0.85 + Math.random() * 0.06; b.y = first ? 0.35 + Math.random() * 0.6 : 1.12; } };
      for (let i = 0; i < (race ? 6 : 7); i++) { const el = document.createElement('div'); el.className = 'kbu' + (race ? ' r' : ''); box.appendChild(el); const b = { k: i, el }; B.push(b); reset(b, true); }
      loop((dt, t) => B.forEach(b => { if (race) { b.x += dt * 0.11 * b.s; if (b.x > 1.15) reset(b); } else { b.y -= dt * 0.075 * b.s; if (b.y < 0.16) reset(b); } b.el.style.transform = `translate(${b.x * innerWidth + (race ? 0 : Math.sin(t / 800 + b.k) * 12)}px,${b.y * innerHeight}px)${race ? ' scaleX(-1)' : ''}`; }));
      const ask = [[race ? '抓住它！' : '點破一樣的泡泡！', 0], [w[1], 1], [w[1] + '!', 1]]; sp(ask);
      const at = (x, y) => {
        if (over) return; const b = B.reduce((m, z) => (Math.hypot(z.x * innerWidth - x, z.y * innerHeight - y) < Math.hypot(m.x * innerWidth - x, m.y * innerHeight - y) ? z : m)), bx = b.x * innerWidth, by = b.y * innerHeight; if (Math.hypot(bx - x, by - y) > Math.min(innerWidth, innerHeight) * 0.2) return;
        if (b.w !== w) { snd.tap(); sp([[ye(b.w[1]) + '.', 1], [w[1] + '!', 1]], true); return; }
        n++; snd.pop(); bits(bx, by, 10); flash(bx, by, String(n)); ko(N1[n] + '!', true); reset(b); if (!race) b.y = 1.12;   // 順便數：하나、둘、셋、넷
        if (n >= NEED) { over = true; learn(w, true); later(() => { snd.yes(); good(w[1] + ' 네 번!', [w[2] + '，四次！', 0]); later(done, 2800); }, 900); }
      };
      tap(box, e => at(e.clientX, e.clientY)); rep(() => { if (!over) sp(ask, true); }); T.cur = { step: () => { const b = B.find(z => z.w === w); at(b.x * innerWidth, b.y * innerHeight); }, get over() { return over; } };
    };
    G.bubble = moving(false); G.race = moving(true);
    // 敲敲門
    G.peek = (done, n = 0) => {
      const w = R.w[n % R.w.length], ops = shuf([w, ...others(w, 2)]), C = shuf(['#e5382f', '#2b7de0', '#3fa34d', '#f5871f', '#8a4fc8']), ph = ['feel'].includes(R.p), ask = [n ? null : ['敲敲門，找到它！', 0], [ph ? w[1] : w[1] + ' 어디 있어요?', 1]], d = scr(`${q(ph ? w[1] : w[1] + ' 어디 있어요?', '躲在哪一扇門後面？敲敲門！', w[0])}<div class="kdr">${ops.map((x, i) => `<button class="kdo" data-i="${i}" style="--c:${C[i]}">${x[0]}<u></u></button>`).join('')}</div>`); let over = false, busy = false;
      sp(ask); d.querySelectorAll('.kdo').forEach(b => tap(b, () => { if (over || busy) return; busy = true; const x = ops[+b.dataset.i]; [0, 0.13, 0.26].forEach(t => note(180, t, 0.08, 'square', 0.12)); ko('똑똑똑!', true); later(() => { b.classList.add('o'); if (x === w) { over = true; snd.yes(); bits(...ctr(b), 16); good(ph ? w[1] : '찾았다! ' + w[1] + '!', [w[2], 0]); learn(w, true); later(() => (n + 1 >= 3 ? done() : G.peek(done, n + 1)), 3000); } else { sp([[ye(x[1]) + '!', 1], [x[2], 0]], true); later(() => { b.classList.remove('o'); busy = false; }, 1900); } }, 900); }));
      rep(() => { if (!over) sp(ask, true); }); T.cur = { good: d.querySelector(`[data-i="${ops.indexOf(w)}"]`), get over() { return over; } };
    };
    // 手電筒
    G.flash = done => {
      const I = shuf(R.w).slice(0, 5), P = shuf([[0.14, 0.42], [0.36, 0.78], [0.56, 0.45], [0.75, 0.8], [0.88, 0.42]]), d = scr(`<div style="position:absolute;top:13vmin;z-index:6">${q('', '房間好暗！用手指拿手電筒照照看')}</div>${I.map((w, i) => `<div class="kit" style="left:${P[i][0] * 100}%;top:${P[i][1] * 100}%">${w[0]}</div>`).join('')}<div class="kdk"></div>`), dk = d.querySelector('.kdk'), its = [...d.querySelectorAll('.kit')]; let n = 0, over = false, busy = false, sayT = 0; d.style.background = '#fff3d6'; d.style.padding = 0;
      const ask = () => [[I[n][1] + ' 어디 있어요?', 1]], show = () => { setQ(I[n][1] + ' 어디 있어요?', '房間好暗！用手指拿手電筒照照看'); sp(ask()); }; show(); sp([['房間好暗！用手指照照看！', 0], ...ask()]);
      const at = (x, y) => {
        dk.style.setProperty('--x', x + 'px'); dk.style.setProperty('--y', y + 'px'); if (over || busy) return; const k = P.findIndex(p => Math.hypot(p[0] * innerWidth - x, p[1] * innerHeight - y) < Math.min(innerWidth, innerHeight) * 0.11); if (k < 0) return;
        if (k !== n) { if (performance.now() - sayT > 1500 && k > n) { sayT = performance.now(); snd.tap(); ko(ye(I[k][1]) + '.', true); } return; }
        busy = true; snd.yes(); bits(P[k][0] * innerWidth, P[k][1] * innerHeight, 14); its[k].classList.add('hop2'); learn(I[k], true); good('찾았다! ' + I[k][1] + '!', [I[k][2].replace(/（.*/, ''), 0]); later(() => { n++; busy = false; if (n >= 3) { over = true; dk.style.opacity = 0; dk.style.transition = 'opacity .8s'; ko('불이 켜졌어요!', true); later(done, 2200); } else show(); }, 2900);
      };
      const mv = e => at(e.clientX, e.clientY); d.addEventListener('pointerdown', mv); d.addEventListener('pointermove', mv); rep(() => { if (!over) sp(ask(), true); }); T.cur = { step: () => at(P[n][0] * innerWidth, P[n][1] * innerHeight), get over() { return over; } };
    };
    // 餵小狗
    G.feed = (done, n = 0) => {
      const w = R.w[n % R.w.length], ops = [w, ...others(w, Math.min(3, 1 + R.lv + 1))], k = w[1] + ' 주세요!', ask = [n ? null : ['小狗肚子餓了，拿給牠吃！', 0], ['배고파요!', 1], [k, 1]], d = scr(`${q(k, '拿給小狗吃')}<div class="kw" id="km">${kd().replace('class="kd', 'style="width:36vmin" class="kd')}</div><div class="kl">${shuf(ops.map((x, i) => `<button class="kt" data-i="${i}">${x[0]}</button>`)).join('')}</div>`), m = d.querySelector('#km'); let over = false, busy = false, helped = false; const g = d.querySelector('[data-i="0"]'), hint = () => { if (!over) { helped = true; g.classList.add('hint'); } };
      sp(ask); later(hint, MS());
      d.querySelectorAll('.kt').forEach(b => dragTo(b, () => m, () => { if (over || busy) return; const x = ops[+b.dataset.i]; if (x !== w) { busy = true; snd.tap(); sp([['아니요, ' + ye(x[1]) + '.', 1], [`這是${x[2]}`, 0], [k, 1]], true); hint(); later(() => { busy = false; }, 1800); return; } over = true; fly(b, m, () => { b.classList.add('gone'); m.firstElementChild.classList.add('hop2'); [0, 0.2, 0.4].forEach(t => note(300 + t * 200, t, 0.1, 'square', 0.06)); sp([['냠냠냠! 맛있어요!', 1], [w[1] + ', 고마워요!', 1], ['好好吃，謝謝！', 0]], true); bits(...ctr(m), 14); learn(w, !helped); later(() => (n + 1 >= 4 ? done() : G.feed(done, n + 1)), 4200); }); }));
      rep(() => { if (!over) { hint(); ko(k, true); } }); T.cur = { good: g, get over() { return over; } };
    };
    // 做韓國菜
    const LAVER = '<svg viewBox="0 0 100 100" style="width:1em;height:1em"><path d="M12 12h76v76H12z" fill="#23402c" stroke="#4a3826" stroke-width="5"/><path d="M22 30h20M50 24h26M26 50h34M66 52h12M20 72h24M54 74h24" stroke="#3f6a4a" stroke-width="4"/></svg>';
    const KB = '<svg viewBox="0 0 220 100" style="width:2.2em;height:1em">' + [55, 112, 168].map(x => `<g transform="translate(${x} 50)"><circle r="40" fill="#23402c"/><circle r="33" fill="#fffdf6"/><circle cx="-10" cy="-8" r="9" fill="#ffd21f"/><circle cx="10" cy="-8" r="9" fill="#f5871f"/><circle cx="-8" cy="11" r="9" fill="#57c46a"/><circle cx="11" cy="11" r="9" fill="#f78fb5"/></g>`).join('') + '</svg>';
    const DISH = [['김밥', '紫菜飯捲', KB, rows(`${LAVER}|김|海苔\n🍚|밥|飯\n🥚|계란|雞蛋\n🥕|당근|紅蘿蔔\n🥒|오이|小黃瓜`)], ['비빔밥', '韓式拌飯', '🥘', rows('🍚|밥|飯\n🥬|시금치|菠菜\n🥕|당근|紅蘿蔔\n🍳|계란|雞蛋\n🌶️|고추장|辣椒醬')], ['라면', '拉麵', '🍜', rows('💧|물|水\n🍝|면|麵條\n🥚|계란|雞蛋\n🧅|양파|洋蔥')], ['빙수', '韓式刨冰', '🍧', rows('🧊|얼음|冰塊\n🥛|우유|牛奶\n🍓|딸기|草莓\n🍌|바나나|香蕉')]];
    G.cook = (done, at = 0, D) => {
      D = D || DISH[(K().dish = ((K().dish | 0) + 1) % DISH.length)]; const I = D[3], w = I[at], ops = [w, ...others(w, Math.min(2, 1 + R.lv), I.slice(at + 1).length > 1 ? I.slice(at) : I)], k = `${eul(w[1])} 넣어요!`, d = scr(`${q(k, `做${D[1]}：聽一聽，要放什麼？`)}<div class="kbk" id="kp">${I.slice(0, at).map(x => x[0]).join('') || '🍽️'}</div><div class="kl">${shuf(ops.map((x, i) => `<button class="kt" data-i="${i}">${x[0]}</button>`)).join('')}</div>`), pot = d.querySelector('#kp');
      let over = false, busy = false, helped = false; const g = d.querySelector('.kt[data-i="0"]'), hint = () => { if (!over) { helped = true; g.classList.add('hint'); } }, ask = [at ? null : [`我們來做${D[1]}！`, 0], at ? null : [`${eul(D[0])} 만들어요!`, 1], [k, 1]]; sp(ask); later(hint, MS() + (at ? 0 : 2500));
      d.querySelectorAll('.kt').forEach(b => dragTo(b, () => pot, () => { if (over || busy) return; const x = ops[+b.dataset.i]; if (x !== w) { busy = true; snd.tap(); sp([[ye(x[1]) + '.', 1], [k, 1]], true); hint(); later(() => { busy = false; }, 1600); return; } over = true; learn(w, !helped); fly(b, pot, () => { b.classList.add('gone'); snd.pop(); pot.innerHTML = I.slice(0, at + 1).map(z => z[0]).join(''); pot.classList.add('hop2'); sp([[w[1] + '!', 1], [w[2], 0]], true); later(() => { if (at + 1 < I.length) return G.cook(done, at + 1, D); d.querySelector('.kl').remove(); pot.innerHTML = `<span style="font-size:30vmin;line-height:1">${D[2]}</span>`; setQ(D[0] + ' 완성!', D[1] + '做好了！'); snd.win(); bits(...ctr(pot), 24); sp([[D[0] + ' 완성!', 1], [D[1] + '做好了！', 0], ['맛있겠다!', 1]], true); later(done, 4600); }, 1700); }); }));
      rep(() => { if (!over) { hint(); ko(k, true); } }); T.cur = { good: g, get over() { return over; } };
    };
    // 翻牌配對
    G.pair = done => {
      const n = R.lv ? 4 : 3, I = shuf(R.w).slice(0, n), C = shuf([...I, ...I]), d = scr(`${q('짝꿍 찾기!', '翻開兩張一樣的！')}<div class="ko" style="max-width:min(${n * 31 + 4}vmin,96vw)">${C.map((w, i) => `<button class="kc s" data-i="${i}" style="background:#ffcf3f"><i>🐾</i></button>`).join('')}</div>`), bs = [...d.querySelectorAll('.kc')]; let op = [], got = 0, busy = false;
      sp([['짝꿍을 찾아요!', 1], ['翻開兩張一樣的！', 0]]); const show = (i, v) => { bs[i].style.background = v ? '#fff' : '#ffcf3f'; bs[i].innerHTML = v ? `<i>${C[i][0]}</i>${ez() ? lb(C[i]) : `<b lang="ko">${C[i][1]}</b>`}` : '<i>🐾</i>'; };
      bs.forEach((b, i) => tap(b, () => { if (busy || op.includes(i) || b.classList.contains('yes')) return; snd.tap(); show(i, 1); op.push(i); ko(C[i][1], true); if (op.length < 2) return; busy = true; const [x, y] = op; op = []; later(() => { if (C[x] === C[y]) { bs[x].classList.add('yes'); bs[y].classList.add('yes'); snd.yes(); got++; learn(C[x], true); good('똑같아요! ' + C[x][1] + '!', [C[x][2].replace(/（.*/, ''), 0]); later(() => { busy = false; if (got >= n) done(); }, got >= n ? 3000 : 1500); } else { later(() => { show(x, 0); show(y, 0); busy = false; }, 700); } }, 1000); }));
      rep(() => sp([['翻開兩張一樣的！', 0]], true), 14000); T.cur = { pairs: () => I.map(w => bs.filter((_, i) => C[i] === w)), get over() { return got >= n; } };
    };
    // 誰的叫聲
    const SND = [['강아지', '멍멍'], ['고양이', '야옹'], ['돼지', '꿀꿀'], ['소', '음매'], ['오리', '꽥꽥'], ['호랑이', '어흥'], ['개구리', '개굴개굴'], ['새', '짹짹']];
    G.sound = (done, n = 0, L) => {
      L = L || shuf(SND); const s = L[n], F = x => W.ani.find(a => a[1] === x[0]), w = F(s), ops = [w, ...shuf(L.filter(x => x !== s)).slice(0, NO() - 1).map(F)], d = scr(`${q(s[1] + '!', '韓國的動物這樣叫喔！是誰？', '📢')}<div class="ko">${shuf(ops.map((x, i) => card(x, '', i))).join('')}</div>`);
      choose({ bs: [...d.querySelectorAll('.kc')], ops, good: 0, ask: [n ? null : ['聽聽看，這是誰的叫聲？', 0], [`${s[1]}! ${s[1]}!`, 1], ['누구예요?', 1]], no: x => { const z = SND.find(a => a[0] === x[1]); return [[`${x[1]}, ${z[1]}!`, 1]]; }, ok: z => { learn(w, z); good(`${w[1]}, ${s[1]}!`, [w[2], 0]); later(() => (n + 1 >= 4 ? done() : G.sound(done, n + 1, L)), 3000); } });
    };
    // 坐公車
    G.bus = done => {
      const I = shuf(R.w).slice(0, 4), d = scr(`${q('', '聽聽看，誰要上車？')}<div class="kbt">${'<u></u>'.repeat(4)}</div><div class="kl" style="margin-top:5vmin">${shuf(I.map((w, i) => `<button class="kt" data-i="${i}">${w[0]}</button>`)).join('')}</div>`), bus = d.querySelector('.kbt'), us = [...bus.querySelectorAll('u')]; let n = 0, over = false, busy = false, hm = 0, helped = false; const B = i => d.querySelector(`.kt[data-i="${i}"]`), k = () => I[n][1] + ' 타세요!';
      const hint = () => { if (!over && n < 4 && B(n)) { helped = true; B(n).classList.add('hint'); } }, show = first => { setQ(k(), '聽聽看，誰要上車？'); sp([first ? ['公車來了！聽聽看，誰要上車？', 0] : null, [k(), 1]]); helped = false; const my = ++hm; later(() => { if (my === hm) hint(); }, MS() + (first ? 2500 : 0)); }; show(true);
      I.forEach((w, i) => dragTo(B(i), () => bus, b => { if (over || busy) return; busy = true; if (i !== n) { snd.tap(); sp([[ye(w[1]) + '.', 1], [k(), 1]], true); hint(); later(() => { busy = false; }, 1700); return; } hm++; learn(w, !helped); fly(b, us[n], () => { us[n].innerHTML = w[0]; b.classList.add('gone'); note(523 + n * 90, 0, 0.3, 'triangle', 0.14); sp([[`${w[1]}, ${N1[n + 1]}!`, 1]], true); n++; later(() => { busy = false; if (n < 4) return show(); over = true; setQ('출발! 부릉부릉!', '出發！'); sp([['모두 탔어요! 출발! 부릉부릉!', 1], ['都上車了，出發！', 0]], true); snd.win(); later(() => bus.classList.add('go'), 900); later(done, 4200); }, 1400); }); }));
      rep(() => { if (!over && n < 4) { hint(); ko(k(), true); } }); T.cur = { get good() { return B(n); }, get over() { return over; } };
    };
    // 摸摸小狗的鼻子：韓國小朋友玩的「코코코」
    const PT = [['코', '鼻子', [[98, 92]]], ['눈', '眼睛', [[75, 76], [121, 76]]], ['입', '嘴巴', [[98, 110]]], ['귀', '耳朵', [[56, 34], [140, 34]]], ['발', '腳', [[76, 188], [122, 188]]], ['배', '肚子', [[98, 164]]], ['꼬리', '尾巴', [[172, 132]]], ['머리', '頭', [[98, 48]]]];
    G.touch = done => {
      const L = [PT[0], ...shuf(PT.slice(1))].slice(0, 5 + Math.min(2, R.lv)), d = scr(`${q('코코코코…', '摸摸小狗的……')}<div class="kw" id="kt">${A.dog('', 'happy').replace('class="dog ', 'class="kd ')}<em class="hd" style="display:none;font-size:13vmin">👆</em></div>`), box = d.querySelector('#kt'), hd = box.querySelector('.hd'), sv = box.querySelector('svg'); let n = 0, over = false, busy = false, hm = 0, helped = false;
      const P = p => { const r = sv.getBoundingClientRect(); return [r.left + p[0] / 200 * r.width, r.top + p[1] / 200 * r.height]; }, hint = () => { if (over) return; helped = true; const p = L[n][2][0]; hd.style.display = ''; hd.style.left = p[0] / 2 + '%'; hd.style.top = (p[1] + 16) / 2 + '%'; };
      const show = f => { setQ(`코코코코… ${L[n][0]}!`, '摸摸小狗的……'); helped = false; hd.style.display = 'none'; sp([f ? ['聽韓語，摸摸小狗！', 0] : null, ['코코코코', 1], [L[n][0] + '!', 1]]); const my = ++hm; later(() => { if (my === hm) hint(); }, MS() + 2200); }; show(true);
      const at = (x, y) => { if (over || busy) return; let best = null, bd = 1e9; PT.forEach(p => p[2].forEach(c => { const [a, b] = P(c), m = Math.hypot(a - x, b - y) * (p[0] === '배' || p[0] === '머리' ? 0.8 : 1); if (m < bd) { bd = m; best = p; } })); if (bd > sv.getBoundingClientRect().width * 0.3) return; busy = true;
        if (best !== L[n]) { snd.tap(); sp([[ye(best[0]) + '.', 1], [best[1], 0], [L[n][0] + '!', 1]], true); hint(); later(() => { busy = false; }, 2000); return; }
        hm++; hd.style.display = 'none'; snd.yes(); bits(x, y, 14); sv.classList.remove('hop2'); void sv.getBoundingClientRect(); sv.classList.add('hop2'); learn(['', L[n][0], L[n][1]], !helped); good(L[n][0] + '!', [L[n][1] + '！也摸摸你自己的' + L[n][1].replace('尾巴', '屁股'), 0]); later(() => { busy = false; n++; if (n >= L.length) { over = true; done(); } else show(); }, 3600); };
      tap(box, e => at(e.clientX, e.clientY)); rep(() => { if (!over) { hint(); ko(L[n][0] + '!', true); } }); T.cur = { step: () => at(...P(L[n][2][0])), get over() { return over; } };
    };
    // 跟著動
    const ACT = [['👏', '박수 쳐요', '拍拍手', 'clap'], ['🐰', '점프해요', '跳一跳', 'jump'], ['🌀', '돌아요', '轉圈圈', 'spin'], ['👋', '손 흔들어요', '揮揮手', 'wave'], ['😴', '자요', '睡覺', 'sleep'], ['🪑', '앉아요', '坐下', 'sit']];
    G.simon = (done, n = 0, L) => {
      L = L || shuf(ACT); const w = L[n], ops = [w, ...shuf(ACT.filter(x => x !== w)).slice(0, NO() - 1)], d = scr(`${q(w[1] + '!', '聽聽看，小狗要做什麼？')}<div class="kact">${kd()}</div><div class="ko">${shuf(ops.map((x, i) => card(x, 's', i))).join('')}</div>`), a = d.querySelector('.kact');
      choose({ bs: [...d.querySelectorAll('.kc')], ops, good: 0, ask: [n ? null : ['聽韓語，叫小狗做動作！', 0], [w[1] + '!', 1], [w[1] + '!', 1]], no: x => { a.className = 'kact ' + x[3]; later(() => { a.className = 'kact'; }, 1500); return [[x[1] + '!', 1], [x[2], 0]]; }, ok: s => { learn(w, s); a.className = 'kact ' + w[3]; sp([[w[1] + '!', 1], [`${w[2]}！你也一起做！`, 0], [w[1] + '! ' + w[1] + '!', 1]], true); later(() => (n + 1 >= 4 ? done() : G.simon(done, n + 1, L)), 5200); } });
    };
    // 塗顏色：聽到什麼顏色，就塗什麼顏色
    const PIC = [['집', '房子', 300, 200, [['지붕', '屋頂', '<path d="M50 90L150 18L250 90z"/>'], ['벽', '牆壁', '<path d="M70 90h160v96H70z"/>'], ['문', '門', '<path d="M128 126h44v60h-44z"/>'], ['해', '太陽', '<circle cx="268" cy="34" r="22"/>']]], ['물고기', '魚', 300, 200, [['몸', '身體', '<ellipse cx="140" cy="100" rx="96" ry="58"/>'], ['꼬리', '尾巴', '<path d="M224 100l56-46v92z"/>'], ['눈', '眼睛', '<circle cx="92" cy="86" r="14"/>'], ['지느러미', '魚鰭', '<path d="M130 50q30-44 62 6z"/>']]], ['자동차', '汽車', 300, 200, [['차', '車身', '<path d="M24 92h42l34-46h92l34 46h48v52H24z"/>'], ['창문', '窗戶', '<path d="M82 90l26-34h74l24 34z"/>'], ['바퀴', '輪子', '<circle cx="82" cy="148" r="26"/><circle cx="216" cy="148" r="26"/>'], ['불', '車燈', '<circle cx="264" cy="106" r="10"/>']]]];
    G.paint = (done, n = 0, P, F) => {
      P = P || pick(PIC); F = F || {}; const part = P[4][n], w = R.w[n % R.w.length], ops = [w, ...others(w, NO() - 1)], k = `${part[0]}${bat(part[0]) ? '은' : '는'} ${w[1]}!`, d = scr(`${q(k, `把${part[1]}塗上顏色`)}<svg class="ksv" viewBox="0 0 ${P[2]} ${P[3]}">${P[4].map((p, i) => `<g class="${F[i] ? '' : 'n'}" data-p="${i}" ${F[i] ? `fill="${F[i]}"` : ''} stroke="${i === n ? '#ff6d00' : '#4a3826'}" stroke-width="${i === n ? 7 : 4}" stroke-linejoin="round">${p[2]}</g>`).join('')}</svg><div class="kl">${shuf(ops.map((x, i) => `<button class="kt" data-i="${i}">${x[0]}</button>`)).join('')}</div>`);
      choose({ bs: [...d.querySelectorAll('.kt')], ops, good: 0, ask: [n ? null : ['聽韓語，塗上顏色！', 0], [k, 1], [w[1], 1]], ok: s => { learn(w, s); F[n] = COL[w[1]]; const g = d.querySelector(`[data-p="${n}"]`); g.classList.remove('n'); g.setAttribute('fill', F[n]); good(k, [w[2] + '！', 0]); later(() => { if (n + 1 < 4) return G.paint(done, n + 1, P, F); d.querySelector('.kl').remove(); setQ(P[0] + ' 완성!', P[1] + '畫好了！'); snd.win(); sp([[P[0] + ' 완성! 예뻐요!', 1], [P[1] + '畫好了，好漂亮！', 0]], true); bits(innerWidth / 2, innerHeight / 2, 24); later(done, 3800); }, 2700); } });
    };
    // ════ 用韓語學數學 ════
    const UNIT = { ani: '마리', fam: '명', ride: '대' }, unit = () => UNIT[R.p] || '개', NOC = ['💧', '🥛', '🍚', '🍖', '🍜', '🚢', '👖', '🧦', '👟', '🧤'], things = () => { const a = ['food', 'ani', 'ride', 'wear'].includes(R.p) ? R.w.filter(x => !NOC.includes(x[0])) : []; return a.length ? a : W.food.filter(x => ['🍎', '🍓', '🍪', '🍊'].includes(x[0])); };   // 不好數的（水、飯、船……）不拿來數
    const nOps = (v, n, max) => [v, ...shuf([v - 1, v + 1, v + 2, v - 2].filter(x => x > 0 && x <= max)).slice(0, n)].map(x => [`<b class="kn">${x}</b>`, N1[x], ZN[x], x]);
    // 數一數：點一個、數一個；熟了再選數字
    G.count = (done, n = 0) => {
      const max = [5, 7, 10][Math.min(2, R.lv)], v = (R.cv = R.cv || shuf(Array.from({ length: max - 1 }, (_, i) => i + 2)))[n], w = pick(things()), u = unit(), d = scr(`${q('몇 ' + u + '예요?', '點一點，一起數！')}<div class="kl${v > 5 ? ' m' : ''}">${Array.from({ length: v }, () => `<button class="kt">${w[0]}</button>`).join('')}</div><div class="ko" id="kn"></div>`), bs = [...d.querySelectorAll('.kt')]; let c = 0, over = false;
      sp([n ? null : ['一個一個點，一起用韓語數！', 0], [`${w[1]}, 몇 ${u}예요?`, 1]]);
      const end = s => { over = true; snd.yes(); setQ(`${N2[v]} ${u}!`, `${ZN[v]}個！`); A.log('kr', s); good(`모두 ${N2[v]} ${u}!`, [`一共${ZN[v]}個`, 0]); later(() => (n + 1 >= 3 ? done() : G.count(done, n + 1)), 3200); };
      bs.forEach(b => tap(b, () => { if (over || b.classList.contains('dim')) return; c++; b.classList.add('dim'); b.classList.remove('hint'); note(440 + c * 45, 0, 0.22, 'triangle', 0.14); const r = ctr(b); flash(r[0], r[1], String(c)); ko(N1[c], true); if (c < v) return; later(() => { if (!R.lv) return end(true); const ops = nOps(v, 2, 10); d.querySelector('#kn').innerHTML = shuf(ops.map((x, i) => `<button class="kt n" data-i="${i}">${x[3]}</button>`)).join(''); choose({ bs: [...d.querySelectorAll('#kn .kt')], ops, good: 0, ask: [[`모두 몇 ${u}예요?`, 1], ['一共幾個？', 0]], no: x => [[N1[x[3]] + '.', 1]], ok: end }); }, 1100); }));
      rep(() => { const b = bs.find(x => !x.classList.contains('dim')); if (b) b.classList.add('hint'); }, 6000); T.cur = { all: bs, get over() { return over; } };
    };
    // 放進籃子：幾個，給我
    G.give = (done, n = 0) => {
      const max = [4, 6, 9][Math.min(2, R.lv)], v = (R.gv = R.gv || shuf(Array.from({ length: max - 1 }, (_, i) => i + 2)))[n], w = pick(things()), k = `${w[1]} ${N2[v]} 개 주세요!`, d = scr(`${q(k, `聽聽看，要放幾個${w[2]}？`)}<div class="kbk" id="kb">🧺</div><div class="kf"><button class="kt" id="kw1" style="width:30vmin;font-size:16vmin">${w[0]}</button>${R.lv ? '<button id="kok" style="background:#57c46a;color:#fff;font-size:8vmin">✔</button><button id="kre" style="font-size:8vmin">↩</button>' : ''}</div>`), b = d.querySelector('#kw1'), box = d.querySelector('#kb'); let c = 0, over = false; const draw = () => { box.innerHTML = '🧺' + w[0].repeat(c); };
      sp([n ? null : ['聽聽看要幾個，點一點放進籃子！', 0], [k, 1], [`${N1[v]}!`, 1]]);
      const end = () => { over = true; snd.yes(); bits(...ctr(box), 14); A.log('kr', true); good(`${w[1]} ${N2[v]} 개! 고마워요!`, [`${ZN[v]}個，謝謝！`, 0]); later(() => (n + 1 >= 3 ? done() : G.give(done, n + 1)), 3600); };
      tap(b, () => { if (over || c >= 10) return; c++; draw(); note(440 + c * 45, 0, 0.22, 'triangle', 0.14); ko(N1[c], true); if (!R.lv && c === v) { over = true; later(end, 1000); } });
      if (R.lv) { tap(d.querySelector('#kok'), () => { if (over) return; if (c === v) return end(); snd.tap(); sp([[c ? `${N2[c]} 개예요. ${N2[v]} 개 주세요!` : k, 1], [c < v ? '再多放幾個！' : '太多了，按箭頭拿出來！', 0]], true); }); tap(d.querySelector('#kre'), () => { if (!over && c) { c--; draw(); snd.tap(); } }); }
      rep(() => { if (!over) ko(k, true); }); T.cur = { step: () => (c < v ? b : d.querySelector('#kok') || b), get over() { return over; } };
    };
    // 加起來
    G.plus = (done, n = 0) => {
      const max = [5, 7, 10][Math.min(2, R.lv)], v = 2 + rnd(max - 1), a = 1 + rnd(v - 1), b = v - a, w = pick(things()), ops = nOps(v, 2, 10), d = scr(`${q(`${ha(N1[a])} ${N1[b]}, 모두 몇 개예요?`, '合起來一共幾個？')}<div class="kv"><div class="kbk"${v > 6 ? ' style="font-size:8vmin"' : ''}>${w[0].repeat(a)}</div><b>＋</b><div class="kbk"${v > 6 ? ' style="font-size:8vmin"' : ''}>${w[0].repeat(b)}</div></div><div class="ko">${shuf(ops.map((x, i) => `<button class="kt n" data-i="${i}">${x[3]}</button>`)).join('')}</div>`);
      choose({ bs: [...d.querySelectorAll('.kt')], ops, good: 0, ask: [n ? null : ['合起來一共幾個？', 0], [`${w[1]} ${N2[a]} 개, 그리고 ${N2[b]} 개. 모두 몇 개예요?`, 1]], no: x => [[N1[x[3]] + '? 같이 세어 봐요. ' + N1.slice(1, v + 1).join(', ') + '!', 1]], ok: s => { A.log('kr', s); d.querySelector('.kv').innerHTML = `<div class="kbk hop2" style="max-width:94vw">${w[0].repeat(v)}</div><b>＝ ${v}</b>`; sp([[N1.slice(1, v + 1).join(', ') + '!', 1], [`모두 ${N2[v]} 개! ${pick(PRAISE)}`, 1], [`一共${ZN[v]}個！`, 0]], true); later(() => (n + 1 >= 4 ? done() : G.plus(done, n + 1)), 3200 + v * 450); } });
    };
    // 火箭出發：倒著數
    G.rocket = (done, n = 0) => {
      const top = R.lv > 1 ? 10 : R.lv && n ? 7 : 5, up = !n, S = Array.from({ length: top }, (_, i) => (up ? i + 1 : top - i)), nm = i => (up ? N1 : N3)[i], d = scr(`${q(up ? '순서대로 눌러요!' : '로켓 출발 준비!', up ? '從 1 開始，照順序按' : `火箭要出發了！從 ${top} 倒著按`)}<div style="font-size:24vmin;line-height:1;transform:rotate(-45deg);transition:transform 1.8s ease-in" id="kr">🚀</div><div class="kl">${shuf(S).map(v => `<button class="kt n" data-v="${v}">${v}</button>`).join('')}</div>`), rk = d.querySelector('#kr'); let at = 0, over = false, hm = 0;
      const B = () => d.querySelector(`[data-v="${S[at]}"]`), arm = ms => { const my = ++hm; later(() => { if (my === hm && !over) B().classList.add('hint'); }, ms || MS()); };
      sp([[up ? '照順序按！從一開始！' : `從${top === 10 ? '十' : top}開始，倒著數！`, 0], [up ? '순서대로 눌러요! 하나!' : `${nm(top)}!`, 1]]); arm(3200);
      d.querySelectorAll('.kt').forEach(b => tap(b, () => { if (over || b.classList.contains('dim')) return; if (b !== B()) { snd.tap(); B().classList.add('hint'); ko(nm(+b.dataset.v) + '. ' + nm(S[at]) + '?', true); return; } b.classList.remove('hint'); b.classList.add('dim'); ko(nm(S[at]) + '!', true); note(up ? 400 + at * 50 : 800 - at * 50, 0, 0.25, 'triangle', 0.14); at++; if (at < S.length) return arm(); over = true; A.log('kr', true); later(() => { if (!up) rk.style.transform = 'translateY(-130vh) rotate(-45deg)'; snd.win(); bits(...ctr(rk), 24); sp([[up ? '참 잘했어요!' : '발사! 슝!', 1], [up ? '都按對了！火箭要出發囉！' : '發射！', 0]], true); setQ(up ? '참 잘했어요!' : '발사! 슝!', up ? '都按對了！' : '發射！'); later(() => (up ? G.rocket(done, 1) : done()), 3400); }, 900); }));
      rep(() => { if (!over) { B().classList.add('hint'); ko(nm(S[at]) + '!', true); } }); T.cur = { get good() { return B(); }, get over() { return over; } };
    };
    // 比一比
    const CM = [['커요', '大', '작아요', '小', '큰', '작은'], ['많아요', '多', '적어요', '少'], ['길어요', '長', '짧아요', '短']];
    G.cmp = (done, n = 0) => {
      const c = CM[n % 3], up = Math.random() < 0.6 || !R.lv, w = pick(things()), pen = v => `<svg viewBox="0 0 200 60" style="width:30vmin;height:9vmin"><path d="M8 15h${v * 150}l26 15l-26 15h${-v * 150}z" fill="#ffcf3f" stroke="#4a3826" stroke-width="4" stroke-linejoin="round"/></svg>`, P = n % 3 === 0 ? v => `<span style="font-size:${v ? 24 : 9}vmin">${w[0]}</span>` : n % 3 === 1 ? v => `<span style="font-size:7vmin;line-height:1.1;display:block;max-width:32vmin">${w[0].repeat(v ? 7 : 2)}</span>` : v => pen(v ? 1 : 0.3), k = `어느 게 더 ${up ? c[0] : c[2]}?`, ops = [1, 0].map(v => [P(v), v ? c[0] : c[2], v ? c[1] : c[3]]), g = up ? 0 : 1, d = scr(`${q(k, `哪一個比較${up ? c[1] : c[3]}？`)}<div class="ko">${shuf(ops.map((x, i) => `<button class="kc" data-i="${i}" style="height:44vmin"><i style="flex:1">${x[0]}</i><b lang="ko" class="cp" style="min-height:1.3em"></b></button>`)).join('')}</div>`);
      choose({ bs: [...d.querySelectorAll('.kc')], ops, good: g, ask: [[k, 1], [`哪一個比較${up ? c[1] : c[3]}？`, 0]], no: x => [[`이건 ${x[1]}.`, 1], [`這個比較${x[2]}`, 0]], ok: s => { A.log('kr', s); d.querySelectorAll('.kc').forEach(b => { b.querySelector('.cp').textContent = ez() ? ops[+b.dataset.i][2] + '　' + ops[+b.dataset.i][1] : ops[+b.dataset.i][1]; }); good(`이게 더 ${ops[g][1]}!`, [ops[g][2] + '！', 0]); later(() => (n + 1 >= 4 ? done() : G.cmp(done, n + 1)), 3200); } });
    };
    // 蓋房子：聽形狀
    const HS = [['네모', 'M0', 'translate(60 92) scale(1.8 1.1)'], ['세모', 'M0', 'translate(45 2) scale(2.1 1)'], ['동그라미', '', 'translate(86 104) scale(.46)'], ['하트', '', 'translate(170 100) scale(.5)'], ['별', '', 'translate(122 -4) scale(.5)']], HC = ['#ffe08a', '#ff6b6b', '#8fd0ff', '#f78fb5', '#ffcf3f'];
    G.house = (done, n = 0) => {
      const s = HS[n], w = W.shape.find(x => x[1] === s[0]), ops = [w, ...others(w, NO() - 1, W.shape)], k = `${w[1]} 주세요!`, sv = m => `<svg class="ksv" viewBox="0 -10 300 215"><path d="M0 200h300" stroke="#3f9d3a" stroke-width="10"/>${HS.slice(0, m).map((h, i) => `<g transform="${h[2]}" fill="${HC[i]}" stroke="#4a3826" stroke-width="4" stroke-linejoin="round">${SHP[h[0]]}</g>`).join('')}${m < 5 && m === n ? `<g transform="${HS[m][2]}" fill="none" stroke="#ff6d00" stroke-width="5" stroke-dasharray="10 8">${SHP[HS[m][0]]}</g>` : ''}</svg>`, d = scr(`${q(k, '聽聽看，要哪一種形狀？一起蓋房子！')}<div id="kh">${sv(n)}</div><div class="kl">${shuf(ops.map((x, i) => `<button class="kt" data-i="${i}">${x[0]}</button>`)).join('')}</div>`);
      choose({ bs: [...d.querySelectorAll('.kt')], ops, good: 0, ask: [n ? null : ['我們來蓋房子！', 0], n ? null : ['집을 만들어요!', 1], [k, 1], [w[1] + '!', 1]], ok: z => { learn(w, z); d.querySelector('#kh').innerHTML = sv(n + 1); good(w[1] + '!', [w[2], 0]); later(() => { if (n + 1 < 5) return G.house(done, n + 1); d.querySelector('.kl').remove(); setQ('우리 집 완성!', '我們的家蓋好了！'); snd.win(); bits(innerWidth / 2, innerHeight / 2, 26); sp([['우리 집 완성!', 1], ['我們的家蓋好了！', 0]], true); later(done, 3600); }, 2500); } });
    };
    // 接下來是誰
    G.patt = (done, n = 0) => {
      const [a, b, c] = shuf(R.w), p = R.lv > 1 ? [a, b, c] : R.lv && n === 2 ? [a, a, b] : [a, b], Q = Array.from({ length: p.length === 2 ? 5 : 6 }, (_, i) => p[i % p.length]), L = Q.length - 1, w = Q[L], ops = [w, ...shuf([a, b, c].filter(x => x !== w)).slice(0, Math.min(2, 1 + R.lv))], d = scr(`${q('다음은 뭐예요?', '接下來是什麼？')}<div class="kbk" id="kq">${Q.map((x, i) => (i === L ? '<b style="color:#c2415a">？</b>' : x[0])).join('')}</div><div class="ko">${shuf(ops.map((x, i) => card(x, '', i))).join('')}</div>`);
      choose({ bs: [...d.querySelectorAll('.kc')], ops, good: 0, ask: [n ? null : ['接下來是什麼？', 0], [Q.slice(0, L).map(x => x[1]).join(', ') + '… 다음은 뭐예요?', 1]], ok: s => { learn(w, s); d.querySelector('#kq').innerHTML = Q.map(x => x[0]).join(''); good(Q.map(x => x[1]).join(', ') + '!'); later(() => (n + 1 >= 3 ? done() : G.patt(done, n + 1)), 5200); } });
    };
    // 幫小狗穿
    const DR = [['모자', '써요', '戴帽子', '🧢', 49, 9, 26], ['안경', '써요', '戴眼鏡', '👓', 49, 38, 24], ['목도리', '해요', '圍圍巾', '🧣', 50, 64, 22], ['신발', '신어요', '穿鞋子', '👟', 40, 95, 15], ['가방', '메요', '背書包', '🎒', 84, 70, 20], ['장갑', '껴요', '戴手套', '🧤', 22, 78, 15]];
    G.dress = (done, n = 0, L, on) => {
      L = L || shuf(DR).slice(0, 4); on = on || []; const s = L[n], w = W.wear.find(x => x[1] === s[0]), ops = [s, ...shuf(DR.filter(x => x !== s && !on.includes(x))).slice(0, Math.min(3, 1 + R.lv))], k = `${s[0]} ${s[1]}!`, em = x => `<em style="left:${x[4]}%;top:${x[5]}%;font-size:${x[6]}vmin">${x[3]}</em>`, d = scr(`${q(k, '天氣好冷，幫小狗穿！')}<div class="kw" id="kw">${kd().replace('class="kd', 'style="width:42vmin" class="kd')}${on.map(em).join('')}</div><div class="kl">${shuf(ops.map((x, i) => `<button class="kt" data-i="${i}">${x[3]}</button>`)).join('')}</div>`), box = d.querySelector('#kw'); let over = false, busy = false, helped = false; const g = d.querySelector('.kt[data-i="0"]'), hint = () => { if (!over) { helped = true; g.classList.add('hint'); } };
      sp([n ? null : ['小狗要出門了，幫牠穿！', 0], [k, 1], [k, 1]]); later(hint, MS() + 1000);
      d.querySelectorAll('.kt').forEach(b => dragTo(b, () => box, () => { if (over || busy) return; const x = ops[+b.dataset.i]; if (x !== s) { busy = true; snd.tap(); sp([[ye(x[0]) + '.', 1], [k, 1]], true); hint(); later(() => { busy = false; }, 1700); return; } over = true; b.classList.add('gone'); on.push(s); box.insertAdjacentHTML('beforeend', em(s)); box.firstElementChild.classList.add('hop2'); snd.yes(); bits(...ctr(box), 12); learn(w, !helped); good(k, [s[2], 0]); later(() => { if (n + 1 < 4) return G.dress(done, n + 1, L, on); d.querySelector('.kl').remove(); setQ('멋져요! 나가요!', '好帥！出門囉！'); snd.win(); sp([['와, 멋져요! 나가요!', 1], ['好帥！出門囉！', 0]], true); later(done, 3400); }, 2600); }));
      rep(() => { if (!over) { hint(); ko(k, true); } }); T.cur = { good: g, get over() { return over; } };
    };
    // 要怎麼說：生活情境。[圖, 韓語說明, 中文說明, 對的（W 裡的韓語）]
    const SC = {
      hi: rows(`👩‍🏫🌅|아침에 선생님을 만났어요.|早上看到老師|안녕하세요\n👵🚪|할머니가 집에 가세요.|奶奶要回家了|안녕히 가세요\n👴🧸|할아버지가 선물을 주셨어요.|爺爺送你禮物|감사합니다\n👟💥|친구 발을 밟았어요.|不小心踩到朋友的腳|미안해요\n🧒💬|친구가 "미안해요" 했어요.|朋友跟你說對不起|괜찮아요\n🥢🍲|이제 밥을 먹어요.|要開始吃飯了|잘 먹겠습니다\n🍽️✨|밥을 다 먹었어요.|飯吃完了|잘 먹었습니다\n🛏️🌙|잘 시간이에요.|要睡覺了，跟爸爸媽媽說|안녕히 주무세요\n👩🫂|엄마를 꼭 안아요.|抱抱媽媽，跟媽媽說|사랑해요\n🎂🕯️|친구 생일이에요.|朋友生日|축하해요`),
      need: rows(`🏃💦|많이 뛰었어요. 물이 마시고 싶어요.|跑了好久，想喝水|목말라요\n🕛🍱|꼬르륵! 배에서 소리가 나요.|肚子咕嚕咕嚕叫|배고파요\n😣🚻|쉬가 마려워요.|想尿尿了|화장실 가고 싶어요\n🫙😖|뚜껑이 안 열려요.|蓋子打不開|도와주세요\n❄️🌬️|밖에 눈이 와요.|外面下雪了|추워요\n☀️💦|땀이 나요.|流汗了|더워요\n🩹🦵|넘어졌어요.|跌倒了|아파요\n🌙🛏️|밤이 됐어요. 눈이 감겨요.|晚上了，眼睛快閉起來|졸려요\n🍓😋|딸기가 정말 맛있어요.|草莓好好吃，還想吃|더 주세요\n🖍️🖼️|그림을 다 그렸어요.|圖畫好了|다 했어요\n🧸👫|친구랑 놀고 싶어요.|想跟朋友玩|같이 놀아요`)
    };
    G.talk = (done, n = 0, L) => {
      const P = SC[R.p] ? R.p : pick(['hi', 'need']); L = L || shuf(SC[P]); const s = L[n], F = W[L === SC.need || SC.need.includes(s) ? 'need' : 'hi'], w = F.find(x => x[1] === s[3]), ops = [w, ...shuf(F.filter(x => x !== w && !(w[1] === '안녕하세요' && x[1] === '네'))).slice(0, Math.min(2, 1 + R.lv))], d = scr(`<div class="kbk" style="font-size:20vmin;min-height:0">${s[0]}</div>${q(s[1], s[2] + '，要怎麼說？')}<div class="ko">${shuf(ops.map((x, i) => card(x, 's', i, x[2].replace(/（.*/, '')).replace('class="kc s"', 'class="kc s" style="width:40vmin"'))).join('')}</div>`);
      choose({ bs: [...d.querySelectorAll('.kc')], ops, good: 0, ask: [[s[1], 1], [`${s[2]}，要怎麼說？`, 0], ['뭐라고 해요?', 1]], no: x => [[x[1], 1], [`這是「${x[2].replace(/（.*/, '')}」`, 0]], ok: z => { learn(w, z); sp([[w[1] + '!', 1], [w[2].replace(/（.*/, '') + '！你也說說看！', 0], [w[1] + '!', 1], [pick(PRAISE), 1]], true); later(() => (n + 1 >= 3 ? done() : G.talk(done, n + 1, L)), 5600); } });
    };

    // ════ 一趟旅行 ════
    function go(p) { R = { p, w: wordsOf(p, p === 'shape' ? 5 : 6), lv: Math.min(3, K().n[p] || 0), i: 0 }; const a = PL[p][4].split(' '); R.L = ['card', a[0], ...shuf(a.slice(1)).slice(0, 2)]; if (p === 'num') R.w = W.num.slice(0, 5 + Math.min(1, R.lv) * 5).slice(R.lv ? -6 : 0); run(); }
    function run() { const r = R, g = r.L[r.i]; G[g](() => { if (R !== r) return; r.i++; if (r.i < r.L.length) return run(); if (r.solo) { R = null; return gift(r); } K().n[r.p] = (K().n[r.p] || 0) + 1; A.save(); R = null; gift(r); }); }
    function solo(g) { const ok = Object.keys(PL).filter(p => PL[p][4].split(' ').includes(g)), p = pick(ok); R = { p, w: wordsOf(p, p === 'shape' ? 5 : 6), lv: Math.min(3, K().n[p] || 0), i: 0, L: [g], solo: 1 }; run(); }

    // ════ 禮物和韓國小鎮 ════
    const HAN = '<svg viewBox="0 0 200 130" style="width:1.55em;height:1em"><path d="M30 62h140v58H30z" fill="#fff3d6" stroke="#4a3826" stroke-width="4"/><path d="M6 66q24-8 34-34h120q10 26 34 34q-94-14-188 0z" fill="#4b5563" stroke="#4a3826" stroke-width="4" stroke-linejoin="round"/><path d="M78 74h44v46H78zM100 74v46M40 78h26v22H40zM134 78h26v22h-26z" fill="#e8c48f" stroke="#4a3826" stroke-width="4"/></svg>', TWR = '<svg viewBox="0 0 80 200" style="width:.6em;height:1.5em"><path d="M36 10h8v40h-8zM30 78h20v112H30z" fill="#dfe6ee" stroke="#4a3826" stroke-width="4"/><path d="M16 50h48l-6 30H22z" fill="#8fd0ff" stroke="#4a3826" stroke-width="4"/></svg>';
    // [圖, 韓語, 中文, 左%, 上%, 大小]
    const GF = [[HAN, '한옥', '韓國傳統的房子', 22, 56, 20], ['🌳', '나무', '樹', 40, 50, 15], ['🐯', '호랑이', '老虎', 50, 73, 12], ['🌸', '꽃', '花', 12, 80, 8], ['☀️', '해', '太陽', 88, 14, 14], [TWR, '서울 타워', '首爾塔', 70, 38, 19], ['🎈', '풍선', '氣球', 34, 24, 10], ['🐰', '토끼', '兔子', 26, 80, 10], ['🚌', '버스', '公車', 88, 93, 12], ['☁️', '구름', '雲', 58, 14, 13], ['🌈', '무지개', '彩虹', 14, 18, 17], ['🐟', '물고기', '魚', 90, 72, 8], ['🥁', '북', '鼓', 34, 66, 8], ['🦋', '나비', '蝴蝶', 50, 40, 8], ['🐦', '새', '小鳥', 74, 20, 8], ['🍉', '수박', '西瓜', 79, 78, 8], ['🏠', '집', '家', 86, 50, 14], ['🌻', '해바라기', '向日葵', 6, 62, 11], ['🦆', '오리', '鴨子', 95, 80, 8], ['🪁', '연', '風箏', 46, 18, 11], ['🚲', '자전거', '腳踏車', 20, 92, 9], ['⛄', '눈사람', '雪人', 54, 58, 10], ['🐢', '거북이', '烏龜', 66, 81, 8], ['🎂', '케이크', '蛋糕', 38, 81, 8], ['🦖', '공룡', '恐龍', 94, 34, 13], ['👑', '왕관', '皇冠', 62, 66, 6], ['🚀', '로켓', '火箭', 28, 10, 10], ['🍦', '아이스크림', '冰淇淋', 8, 92, 8], ['🎠', '회전목마', '旋轉木馬', 78, 64, 12], ['⭐', '별', '星星', 68, 8, 8]];
    function gift(r, hello) {
      const left = GF.map((_, i) => i).filter(i => !K().box.includes(i)), g = left.length ? left[0] : rnd(GF.length), d = scr(`${q(hello ? '오늘도 왔네요!' : '참 잘했어요!', hello ? '你今天也來了！送你禮物' : '做得真好！打開禮物')}<button class="kgf">🎁</button>`, home), b = d.querySelector('.kgf'); let n = 0;
      snd.win(); if (!hello) bits(innerWidth / 2, innerHeight / 2, 24); sp([[hello ? '안녕! 오늘도 왔네요! 선물이에요!' : '참 잘했어요! 선물이에요!', 1], [hello ? '你今天也來了！點三下，打開禮物！' : '做得真好！點三下，打開禮物！', 0]]);
      tap(b, () => { if (n >= 3) return; n++; b.classList.remove('sh'); void b.offsetWidth; b.classList.add('sh'); snd.pop(); ko(N1[n] + '!', true); if (n < 3) return; if (!K().box.includes(g)) K().box.push(g); A.save(); later(() => { b.outerHTML = `<div style="font-size:38vmin;line-height:1" class="hop2">${GF[g][0]}</div>`; setQ(GF[g][1] + '!', GF[g][2]); snd.yes(); bits(innerWidth / 2, innerHeight * 0.6, 26); const fm = r && open() < MG.length ? open() : -1; if (fm >= 0) { K().mg = (K().mg | 0) + 1; A.save(); } sp([['짜잔! ' + GF[g][1] + '!', 1], [GF[g][2] + '！', 0], [GF[g][1], 1]], true); later(() => town(g, fm), 3800); }, 800); });
      rep(() => { if (n < 3) b.classList.add('sh'); }, 6000); T.cur = { gift: b };
    }
    function town(nw, fm) {
      const d = scr(`<div class="ktw"><svg class="bg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0h100v100H0z" fill="#bfe8ff"/><path d="M0 52q18-26 36-6q16-22 34 0q14-14 30 2v60H0z" fill="#9fd3a8"/><path d="M0 62q50-10 100 0v40H0z" fill="#a6db7c"/><path d="M84 72q10-6 18 0v16q-16 4-20-6q-1-7 2-10z" fill="#8fd0ff"/><path d="M0 97h100" stroke="#8b8f9a" stroke-width="5"/></svg>${GF.map((g, i) => (K().box.includes(i) ? `<button class="kti${nw === i ? ' nw' : ''}" data-i="${i}" style="left:${g[3]}%;top:${g[4]}%;font-size:${g[5]}vmin;z-index:${Math.round(g[4])}">${g[0]}</button>` : '')).join('')}</div><div class="ktq kq" style="z-index:200;padding:1vmin 4vmin;gap:3vmin;white-space:nowrap"><b id="kqk" lang="ko" style="font-size:5.4vmin">우리 마을</b><small id="kqz">${zhOn() ? (K().box.length ? `我的小鎮 ${K().box.length}／${GF.length}` : '玩一玩，就會有禮物！') : ''}</small></div>`, home);
      d.style.padding = 0; sp([['우리 마을이에요!', 1], [nw === undefined ? '這是你的小鎮，點一點！' : '放進你的小鎮了！點一點，聽聽看！', 0]]);
      d.querySelectorAll('.kti').forEach(b => tap(b, () => { const g = GF[+b.dataset.i]; b.classList.remove('nw', 'hop2'); void b.offsetWidth; snd.pop(); bits(...ctr(b), 6); setQ(ye(g[1]), g[2]); sp([[g[1] + '!', 1], [g[2], 0], [ye(g[1]), 1]]); }));
      if (fm >= 0) later(() => room(fm), 6500); else if (nw !== undefined) later(room, 15000);
    }

    // ════ 🪄 魔法小狗（v3.181.0，老師 2027-01-02：「想讓孩子主動想進來玩」）════
    // 這裡是玩具，不是上課：沒有題目、沒有對錯、沒有完成。韓語＝魔法咒語，按了小狗真的會變；小狗可以抓起來丟、可以搔癢，天空和草地點了也有東西。
    // 想再來的理由：旅行一次多一個新魔法（按 ❓ 就出發）、每天多一位新朋友。用過 4 次的魔法就只講韓語（孩子已經知道是什麼了）。
    // [代號, 圖, 韓語, 中文]；前 6 個一開始就有，後面照順序打開
    const MG = [['big', '🔍', '커져라', '變大'], ['jump', '🦘', '점프', '跳高高'], ['snow', '❄️', '눈', '下雪'], ['dance', '💃', '춤춰라', '跳舞'], ['small', '🐜', '작아져라', '變小'], ['bow', '🌈', '무지개', '彩虹'],
      ['fly', '🎈', '날아라', '飛起來'], ['hide', '📦', '숨바꼭질', '躲貓貓'], ['bub', '🫧', '비눗방울', '吹泡泡'], ['ball', '⚽', '공', '球'], ['fire', '🎆', '불꽃놀이', '放煙火'], ['pal', '🐰', '친구', '朋友'], ['rain', '☔', '비', '下雨'], ['rocket', '🚀', '로켓', '火箭'], ['spin', '🌀', '돌아라', '轉圈圈'], ['night', '🌙', '밤', '晚上']];
    const open = () => Math.min(MG.length, 6 + (K().mg | 0));
    function room(nw) {
      const td = new Date().toDateString(); let fresh = null; if (!Array.isArray(K().fr)) K().fr = [];
      if (K().day !== td) { const L = W.ani.filter(a => a[1] !== '강아지' && !K().fr.includes(a[1])); K().day = td; if (L.length) { fresh = L[K().fr.length * 7 % L.length]; K().fr.push(fresh[1]); } A.save(); }
      R = null; const n = open(), V = MG.slice(0, n), show = nw === undefined ? 0 : Math.floor(nw / 6), d = scr(`<div class="krs"><svg class="bg" viewBox="0 0 100 100" preserveAspectRatio="none"><path class="sky" d="M0 0h100v100H0z"/><path d="M0 62q20-16 42-5q24-14 58 2v41H0z" fill="#9fd3a8"/><path d="M0 72q50-9 100 0v28H0z" fill="#a6db7c"/></svg><div class="krf"></div><button class="krd" aria-label="小狗">${kd()}</button></div><div class="krb"></div><button class="krg">🗺️ ${ez() ? '去旅行' : '여행'}</button>`, A.back);
      d.style.padding = 0; const box = d.querySelector('.krs'), fx = d.querySelector('.krf'), el = d.querySelector('.krd'), sky = d.querySelector('.sky'), mn = () => Math.min(innerWidth, innerHeight), S0 = () => mn() * .4, gy = { v: innerHeight * .7 }, GY = () => gy.v, kk = t => sp([[t, 1]], true, true);
      const s = { x: innerWidth / 2, y: 0, vx: 0, vy: 0, z: 1, t: 1, r: 0, vr: 0, fl: 0, g: null, ride: 0 }, say = (w, z, keep) => { const k = (K().ok[w] || 0) >= 4 && !keep; sp(k ? [[w + '!', 1]] : [[z + '！', 0], [w + '!', 1], [w + '!', 1]], true, true); last = [[w + '!', 1]]; };
      const put = (h, x, y, size, ms, cls) => { const e = document.createElement('div'); e.className = 'krp ' + (cls || ''); e.innerHTML = h; e.style.cssText = `left:${x}px;top:${y}px;font-size:${size}px`; fx.appendChild(e); if (ms) later(() => e.remove(), ms); while (fx.children.length > 70) fx.firstChild.remove(); return e; };
      const fall = (h, k, ms) => { for (let i = 0; i < (A.S().set.calm ? k / 2 : k); i++) later(() => put(h, Math.random() * innerWidth, -40, mn() * (.04 + Math.random() * .04), 4200, 'fall'), i * ms / k); }, tune = (a, g) => a.forEach((f, i) => f && note(f, i * g, g * .9, 'triangle', .1)), face = () => { el.classList.remove('hop2'); void el.offsetWidth; el.classList.add('hop2'); };
      const head = () => [s.x, GY() + s.y - S0() * s.z * .5];
      const pal = (w, x) => { const e = put(w[0], x, GY() - mn() * .02, mn() * .17, 0, 'pal'); e.style.pointerEvents = 'auto'; tap(e, () => { note(500 + rnd(300), 0, .2, 'triangle', .12); e.classList.remove('hp'); void e.offsetWidth; e.classList.add('hp'); const c = SND.find(a => a[0] === w[1]); sp(c ? [[w[2], 0], [w[1], 1], [c[1] + '!', 1]] : [[w[2], 0], [w[1], 1]], true, true); }); return e; };
      let hid = null, ball = null, nightOn = false;
      const M = {
        big() { if (s.t > 1.9) { s.t = .5; snd.pop(); bits(...head(), 26); } else s.t *= 1.4; tune([262, 330, 392, 523], .07); }, small() { if (s.t < .4) { s.t = 1.7; snd.pop(); bits(...head(), 26); } else s.t /= 1.5; tune([523, 392, 330, 262], .07); },
        jump() { s.vy = -innerHeight * 1.25; s.y -= 2; note(300, 0, .3, 'sine', .15); note(600, .1, .2, 'sine', .12); }, spin() { s.vr = 900; tune([392, 440, 494, 523, 587, 659], .08); },
        dance() { el.classList.add('dan'); tune([392, 392, 440, 392, 523, 494, 0, 392, 392, 440, 392, 587, 523, 0, 659, 587, 523, 587, 659, 523], .24); for (let i = 0; i < 10; i++) later(() => put(pick(['🎵', '🎶', '✨']), s.x + (Math.random() - .5) * S0() * 2, head()[1] - Math.random() * S0(), mn() * .08, 1600, 'up'), i * 450); later(() => el.classList.remove('dan'), 5000); },
        snow() { fall('❄️', 36, 4000); tune([880, 784, 659, 784, 880], .2); later(() => put('⛄', innerWidth * (.14 + Math.random() * .12), GY() - mn() * .03, mn() * .18, 14000, 'hp'), 2600); }, rain() { fall('💧', 40, 3600); el.classList.add('umb'); for (let i = 0; i < 12; i++) note(900 + rnd(500), i * .28, .05, 'sine', .05); later(() => { el.classList.remove('umb'); put('🌷', innerWidth * (.1 + Math.random() * .8), GY() + mn() * .07, mn() * .1, 20000, 'hp'); }, 5200); },
        bow() { const e = put('<svg viewBox="0 0 200 104"><g fill="none" stroke-width="9">' + ['#e5382f', '#f5871f', '#ffd21f', '#3fa34d', '#2b7de0', '#8a4fc8'].map((c, i) => `<path d="M${8 + i * 8} 102a${92 - i * 8} ${92 - i * 8} 0 0 1 ${184 - i * 16} 0" stroke="${c}"/>`).join('') + '</g></svg>', innerWidth / 2, innerHeight * .34, 10, 9000, 'bow'); e.style.width = Math.min(innerWidth * .8, innerHeight * 1.1) + 'px'; el.classList.add('hue'); tune([523, 587, 659, 698, 784, 880], .12); later(() => el.classList.remove('hue'), 8000); },
        fly() { s.fl = 6; s.vy = 0; el.classList.add('bal'); tune([392, 523, 659, 784], .16); later(() => el.classList.remove('bal'), 6000); }, rocket() { s.ride = 1; s.fl = 0; s.vy = -innerHeight * .9; el.classList.add('rok'); [0, .1, .2, .3, .4, .5].forEach((t, i) => note(120 + i * 60, t, .14, 'sawtooth', .07)); kk('삼, 이, 일, 발사!', true); },
        bub() { for (let i = 0; i < 12; i++) later(() => { const e = put('', Math.random() * innerWidth * .9 + innerWidth * .05, innerHeight * .8, mn() * (.12 + Math.random() * .08), 9000, 'bb'); e.style.pointerEvents = 'auto'; tap(e, () => { if (e.g) return; e.g = 1; const [x, y] = ctr(e); e.remove(); snd.pop(); bits(x, y, 8); bc++; flash(x, y, String(bc)); if (bc <= 10) kk(N1[bc] + '!', true); }); }, i * 330); let bc = 0; },
        ball() { if (ball) ball.e.remove(); const e = put('⚽', innerWidth * .2, 0, mn() * .15, 0, 'bal2'); e.style.pointerEvents = 'auto'; ball = { e, x: innerWidth * .2, y: -innerHeight * .5, vx: innerWidth * .2, vy: 0, r: 0 }; tap(e, () => { ball.vy = -innerHeight * (.9 + Math.random() * .5); ball.vx = (Math.random() - .5) * innerWidth * 1.2; note(240, 0, .12, 'square', .1); kk('슛!', true); }); },
        fire() { for (let i = 0; i < 7; i++) later(() => { const x = innerWidth * (.15 + Math.random() * .7), y = innerHeight * (.12 + Math.random() * .3); put(pick(['💥', '🌟', '✨']), x, y, mn() * .28, 1300, 'boom'); bits(x, y, 18); note(200, 0, .12, 'square', .08); note(900 + rnd(500), .08, .3, 'triangle', .06); }, i * 520); },
        pal() { const L = W.ani.filter(a => K().fr.includes(a[1])), w = pick(L.length > 2 && Math.random() < .5 ? L : W.ani.slice(1)); const ps = [...fx.querySelectorAll('.pal')]; if (ps.length > 3) ps[0].remove(); pal(w, innerWidth * pick([.14, .26, .74, .86])); tune([523, 659, 784], .09); later(() => sp([[w[2] + '來玩了！', 0], [w[1], 1]], true, true), 1900); },
        hide() { if (hid) return; const X = [.22, .5, .78].map(a => a * innerWidth), at = rnd(3); el.style.visibility = 'hidden'; hid = X.map((x, i) => { const e = put('📦', x, GY() - mn() * .04, mn() * .27, 0, 'hp'); e.style.pointerEvents = 'auto'; tap(e, () => { if (!hid) return; if (i !== at) { e.classList.add('no'); note(200, 0, .1, 'square', .08); e.innerHTML = pick(['🌸', '🐛', '🍪', '🦋']); later(() => e.remove(), 1200); return; } hid.forEach(z => z.remove()); hid = null; s.x = x; s.y = 0; el.style.visibility = ''; M.jump(); bits(...head(), 24); snd.yes(); sp([['找到了！', 0], ['까꿍!', 1]], true, true); }); return e; }); sp([['小狗躲起來了！在哪個箱子裡？', 0], ['어디 있어요?', 1]], true, true); },
        night() { if (nightOn) return; nightOn = true; sky.classList.add('nt'); el.classList.add('slp'); const st = Array.from({ length: 9 }, () => { const e = put('⭐', innerWidth * (.06 + Math.random() * .88), innerHeight * (.14 + Math.random() * .3), mn() * .09, 0, 'tw'); e.style.pointerEvents = 'auto'; tap(e, () => { note(pick([523, 587, 659, 784, 880, 1047]), 0, .5, 'sine', .12); kk('별!', true); e.classList.remove('hp'); void e.offsetWidth; e.classList.add('hp'); }); return e; }); tune([392, 0, 330, 392, 0, 330, 392, 440, 392, 349, 330], .35); later(() => { nightOn = false; sky.classList.remove('nt'); el.classList.remove('slp'); st.forEach(e => e.remove()); M.jump(); sp([['早安！', 0], ['좋은 아침!', 1]], true, true); }, 11000); }
      };
      const cast = m => { if (hid && m[0] !== 'hide') { hid.forEach(z => z.remove()); hid = null; el.style.visibility = ''; } K().ok[m[2]] = (K().ok[m[2]] || 0) + 1; A.save(); if (m[0] !== 'hide' && m[0] !== 'pal' && m[0] !== 'rocket') say(m[2], m[3]); else if (m[0] !== 'hide') sp([[m[3] + '！', 0], [m[2] + '!', 1]], true, true); M[m[0]](); const b = d.querySelector(`[data-m="${m[0]}"]`); if (b) { b.classList.remove('hop2', 'nw'); void b.offsetWidth; b.classList.add('hop2'); } };
      // 魔法按鈕：一頁 6 個，大顆好按；❓ 是還沒拿到的，按了就去旅行拿
      let pg = show; const pages = Math.ceil(Math.min(MG.length, n + 1) / 6), bar2 = d.querySelector('.krb'), draw = () => { const L = MG.slice(pg * 6, pg * 6 + 6).map((m, i) => (pg * 6 + i < n ? `<button class="km${nw === pg * 6 + i ? ' nw' : ''}" data-m="${m[0]}"><i>${m[1]}</i>${ez() ? `<b>${m[3]}</b><small class="kw1" lang="ko">${m[2]}</small>` : `<b lang="ko">${m[2]}</b>`}</button>` : pg * 6 + i === n ? `<button class="km q" data-q="1"><i>❓</i><b>${ez() ? '新魔法' : '새 마법'}</b></button>` : '')).join(''); gy.v = 0; bar2.innerHTML = L + (pages > 1 ? `<button class="km ar" data-pg="1" aria-label="其他魔法"><i>➡️</i></button>` : ''); bar2.querySelectorAll('[data-m]').forEach(b => tap(b, () => cast(MG.find(m => m[0] === b.dataset.m)))); const a = bar2.querySelector('[data-pg]'), qq = bar2.querySelector('[data-q]'); if (a) tap(a, () => { snd.tap(); pg = (pg + 1) % pages; draw(); }); gy.v = bar2.getBoundingClientRect().top - mn() * .07; if (qq) tap(qq, () => { snd.tap(); sp([['去旅行一次，就會得到新魔法！出發！', 0], ['출발!', 1]], true, true); later(() => go(pick(['ani', 'food', 'ride', 'col', 'body', 'wear'])), 2600); }); };
      draw(); tap(d.querySelector('.krg'), () => { snd.tap(); home(); });
      // 小狗：抓起來、丟出去、摸摸搔癢
      let poke = 0; const pv = []; el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch (x) { /* 忽略 */ } s.g = { dx: s.x - e.clientX, dy: s.y - e.clientY, x0: e.clientX, y0: e.clientY, m: 0 }; pv.length = 0; });
      el.addEventListener('pointermove', e => { if (!s.g) return; s.g.m = Math.max(s.g.m, Math.hypot(e.clientX - s.g.x0, e.clientY - s.g.y0)); if (s.g.m < 12) return; s.x = e.clientX + s.g.dx; s.y = Math.min(0, e.clientY + s.g.dy); pv.push([e.clientX, e.clientY, performance.now()]); if (pv.length > 6) pv.shift(); });
      const drop = () => { if (!s.g) return; const m = s.g.m; s.g = null; if (m < 12) { poke++; if (poke % 3 === 0) { sp([['搔搔癢，哈哈哈！', 0], ['간질간질!', 1]], true, true); el.classList.add('dan'); later(() => el.classList.remove('dan'), 1500); [0, .12, .24, .36].forEach((t, i) => note(700 + i % 2 * 200, t, .1, 'sine', .12)); } else { face(); note(400 + rnd(200), 0, .15, 'triangle', .14); kk(pick(['멍멍!', '안녕!', '좋아요!']), true); } put('💖', s.x + (Math.random() - .5) * S0() * .5, head()[1] - S0() * .3, mn() * .09, 1500, 'up'); return; } const a = pv[0], b = pv[pv.length - 1], dt = a && b ? Math.max(.02, (b[2] - a[2]) / 1000) : 1; s.vx = a ? (b[0] - a[0]) / dt * .8 : 0; s.vy = a ? Math.max(-innerHeight * 2, (b[1] - a[1]) / dt * .8) : 0; s.vr = s.vx * .35; if (Math.hypot(s.vx, s.vy) > innerWidth * .5) kk('슝!', true); };
      el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
      // 點天空、點草地，會有東西跑出來
      const SK = [['☁️', '구름', '雲'], ['🦋', '나비', '蝴蝶'], ['🐦', '새', '小鳥'], ['⭐', '별', '星星'], ['🎈', '풍선', '氣球']], GR = [['🌷', '꽃', '花'], ['🍄', '버섯', '香菇'], ['🐌', '달팽이', '蝸牛'], ['🌱', '새싹', '小芽'], ['🐞', '무당벌레', '瓢蟲']];
      tap(box, e => { if (e.target.closest('.krd,.krp')) return; const g = e.clientY > innerHeight * .6, w = pick(g ? GR : SK); put(w[0], e.clientX, e.clientY, mn() * .12, 9000, 'hp'); note(g ? 330 + rnd(200) : 700 + rnd(300), 0, .2, 'triangle', .12); sp([[w[2], 0], [w[1], 1]], true, true); });
      loop((dt, t) => {
        s.z += (s.t - s.z) * Math.min(1, dt * 6); const half = S0() * s.z * .4;
        if (!s.g) { if (s.fl > 0) { s.fl -= dt; s.y += (-innerHeight * .34 - s.y) * dt * 1.6; s.x += Math.sin(t / 700) * dt * innerWidth * .12; s.r = Math.sin(t / 400) * 8; s.vy = 0; } else if (s.ride) { s.vy -= innerHeight * dt; s.y += s.vy * dt; if (s.y < -innerHeight * 1.6) { s.ride = 0; s.vy = 0; el.classList.remove('rok'); s.x = innerWidth * (.3 + Math.random() * .4); s.y = -innerHeight * 1.1; } }
          else { s.vy += innerHeight * 2.6 * dt; s.y += s.vy * dt; s.x += s.vx * dt; if (s.y > 0) { s.y = 0; if (s.vy > innerHeight * .5) { s.vy *= -.5; note(160, 0, .1, 'sine', .2); if (s.vy < -innerHeight * .45) kk('콩!', true); } else s.vy = 0; s.vx *= .6; if (Math.abs(s.vx) < 20) s.vx = 0; if (Math.abs(s.vr) < 200) s.vr = 0; } s.r += s.vr * dt; s.vr *= 1 - dt * .9; if (!s.vr) { s.r = ((s.r + 180) % 360 + 360) % 360 - 180; s.r *= 1 - Math.min(1, dt * 7); } } }
        if (s.x < half) { s.x = half; s.vx = Math.abs(s.vx) * .7; } if (s.x > innerWidth - half) { s.x = innerWidth - half; s.vx = -Math.abs(s.vx) * .7; }
        el.style.transform = `translate(${s.x - S0() / 2}px,${GY() + s.y - S0() + mn() * .08}px) rotate(${s.r}deg) scale(${s.z})`;
        if (ball) { const b = ball, r = mn() * .07; b.vy += innerHeight * 2.2 * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.r += b.vx * dt * .5; if (b.y > 0) { b.y = 0; b.vy = b.vy > innerHeight * .3 ? b.vy * -.72 : 0; b.vx *= .9; } if (b.x < r || b.x > innerWidth - r) { b.x = Math.max(r, Math.min(innerWidth - r, b.x)); b.vx *= -.9; } if (Math.abs(b.x - s.x) < half * .8 && b.y > -S0() * .5 && Math.abs(b.vx) < innerWidth * .3 && !s.g) { b.vx = (b.x < s.x ? -1 : 1) * innerWidth * .6; b.vy = -innerHeight * .9; note(240, 0, .1, 'square', .08); face(); } b.e.style.transform = `translate(${b.x - innerWidth * .2}px,${GY() + b.y}px) translate(-50%,-50%) rotate(${b.r}deg)`; b.e.style.left = innerWidth * .2 + 'px'; b.e.style.top = 0; }
      });
      if (nw !== undefined) { const m = MG[nw]; snd.win(); sp([['新魔法！按按看！', 0], [m[2] + '!', 1], [ez() ? '也去教家人說說看！' : '', 0]], true, true); } else if (fresh && K().hey) { pal(fresh, innerWidth * .8); later(() => snd.win(), 300); sp([['안녕!', 1], [`今天有新朋友！是${fresh[2]}！`, 0], [fresh[1], 1], [K().fr.length < W.ani.length - 1 ? '明天還有別的朋友會來喔！' : '', 0]], true, true); } else sp([['안녕!', 1], [!K().hey ? '你好！我是會說韓語的魔法小狗！聽不懂沒關係，按按看下面的魔法！' : '你來了！想變什麼魔法？', 0]], true, true);
      if (!K().hey) { K().hey = 1; A.save(); if (fresh) later(() => { pal(fresh, innerWidth * .8); sp([[`${fresh[2]}也來玩了！`, 0], [fresh[1], 1]], true, true); }, 10000); } last = [[K().fr.length ? '안녕!' : '안녕!', 1], ['按按看下面的魔法！也可以把小狗抓起來丟喔！', 0]];
      K().fr.slice(-3).filter(x => !fresh || x !== fresh[1]).forEach((k, i) => { const w = W.ani.find(a => a[1] === k); if (w) pal(w, innerWidth * [.12, .88, .26][i]); });
      let ix = 0; rep(() => { const m = V[ix++ % V.length], b = d.querySelector(`[data-m="${m[0]}"]`); if (b) { b.classList.remove('hop2'); void b.offsetWidth; b.classList.add('hop2'); } if (ix < 4) sp(ix === 2 ? [['可以把我抓起來，丟高高喔！', 0]] : [[`要不要${m[3]}？`, 0], [m[2], 1]], true, true); }, 11000);
      T.cur = { cast, M, s, room: 1, get over() { return false; } };
    }

    // ════ 韓語樂園：旅行地圖 ════
    const nm2 = p => (ez() ? `<b>${p[2]}</b><small class="kw1" lang="ko">${p[1]}</small>` : `<b lang="ko">${p[1]}</b>${zhOn() ? `<small>${p[2]}</small>` : ''}`);
    function home() {
      R = null; const d = scr(`<div class="kh">${kd()}${ez() ? '<span>想去哪裡玩？</span>' : '<span lang="ko">안녕! 어디 갈까요?</span>'}</div><div class="kg">${Object.entries(PL).map(([k, p]) => `<button class="kp" data-p="${k}" style="--c:${p[3]}"><i>${p[0]}</i>${nm2(p)}<u>${'⭐'.repeat(Math.min(3, K().n[k] || 0))}</u></button>`).join('')}</div>
        <div class="kf"><button id="kGm">🎮 ${ez() ? '小遊戲' : `놀이${zhOn() ? ' 遊戲' : ''}`}</button><button id="kTw">🏘️ ${ez() ? '我的小鎮' : `우리 마을${zhOn() ? ' 小鎮' : ''}`} ${K().box.length}</button><button id="kLg">🗣️ ${ez() ? '中文帶路' : zhOn() ? '中文＋한국어' : '한국어만'}</button></div>${noKo() && !K().hid ? '<button class="kno" id="kNo">🔇 給大人：這台裝置沒有韓語發音，孩子會聽不到。請到「設定」加裝韓語語音（平板、手機：文字轉語音；Windows：語言→韓文→語音），或改用 Chrome、Edge 連上網路再開。點一下關掉</button>' : ''}`, room); d.classList.add('hub');
      sp([['안녕하세요! 어디 갈까요?', 1], ['想去哪裡玩？點一個！', 0]]);
      d.querySelectorAll('.kp').forEach(b => tap(b, () => { snd.tap(); go(b.dataset.p); })); tap(d.querySelector('#kGm'), () => { snd.tap(); games(); }); tap(d.querySelector('#kTw'), () => { snd.tap(); town(); });
      tap(d.querySelector('#kLg'), () => { K().g = ez() ? 'mix' : zhOn() ? 'ko' : 'zh'; A.save(); snd.tap(); home(); }); const no = d.querySelector('#kNo'); if (no) tap(no, () => { K().hid = 1; A.save(); no.remove(); });
      let k = 0; const ps = [...d.querySelectorAll('.kp')]; rep(() => { const b = ps[k++ % ps.length], p = PL[b.dataset.p]; b.classList.remove('hop2'); void b.offsetWidth; b.classList.add('hop2'); sp([[p[1] + '!', 1], [p[2], 0]], true); }, 9000);
    }
    function games() {
      const d = scr(`<div class="kh">${kd()}${ez() ? '<span>想玩哪一個？</span>' : '<span lang="ko">뭐 하고 놀까요?</span>'}</div><div class="kg g22">${Object.entries(GN).map(([k, g]) => `<button class="kp" data-g="${k}" style="--c:#ffb300"><i>${g[0]}</i>${nm2(g)}</button>`).join('')}</div>`, home); d.classList.add('hub'); sp([['뭐 하고 놀까요?', 1], ['想玩哪一個？', 0]]);
      d.querySelectorAll('.kp').forEach(b => tap(b, () => { snd.tap(); solo(b.dataset.g); }));
    }
    const T = { room, MG, miss, parts, easy, zhOf, face, cur: null, go, solo, home, town, gift, games, W, PL, GN, G, GF, SC, SND, DR, DISH, bat, ye, eul, sp, R: () => R, setR: r => { R = r; }, set: () => K() };
    return { home: room, T, count: Object.values(W).reduce((a, x) => a + x.length, 0) };
  };
})();
