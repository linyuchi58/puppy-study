// 《汪汪小精靈 學習小伙伴》📚 國語教室：🐉 成語學堂（v3.95.0）
// 📖 學一學 3 個：成語圖鑑（注音、意思、例句、每日一成語）、故事劇場（10 個故事＋這個故事告訴我們）、我的弱點複習
// 🏆 闖關 13 關：看圖猜成語、讀注音找成語、填空、意思配對、故事排排看、接龍、錯別字偵探、情境小幫手、稱讚還是提醒、消消樂、填字方塊、意思一樣嗎、成語大會考
// 意思、例句、故事都是自己寫的（給國小三～六年級看）；「一」「不」照辭典標本音。畫面框架在 lab_kit.js。
(function () {
  'use strict';
  const K = window.PuppyLabKit; if (!K) return;
  const { rint, shuffle, starsBy } = K;
  const CAT = { a: ['🐾 動物', '#e8590c'], n: ['🔢 數字', '#1c7ed6'], s: ['📚 學習', '#7048e8'], v: ['💛 品德', '#d6336c'], w: ['🌤️ 自然', '#2f9e44'], h: ['😊 心情動作', '#f08c00'], k: ['🧩 其他', '#495057'] };
  // [成語＋注音, 圖, 分類, 稱讚 +／提醒 -／都不是 空, 意思, 例句（＿＿＝成語）]
  const D = [
    [['守株待兔', 'ㄕㄡˇ ㄓㄨ ㄉㄞˋ ㄊㄨˋ'], '🌳🐰', 'a', '-', '不肯努力，只想等好運自己送上門。', '想要進步就要多練習，不能＿＿等好成績掉下來。'],
    [['畫蛇添足', 'ㄏㄨㄚˋ ㄕㄜˊ ㄊㄧㄢ ㄗㄨˊ'], '🐍👣', 'a', '-', '多做了不必要的事，反而弄糟了。', '這張海報已經很完整了，再加東西就是＿＿。'],
    [['井底之蛙', 'ㄐㄧㄥˇ ㄉㄧˇ ㄓ ㄨㄚ'], '🕳️🐸', 'a', '-', '看過的東西很少，卻以為自己什麼都懂。', '多讀書、多看看世界，才不會變成＿＿。'],
    [['亡羊補牢', 'ㄨㄤˊ ㄧㄤˊ ㄅㄨˇ ㄌㄠˊ'], '🐑🔨', 'a', '+', '出了錯以後趕快改正，還來得及。', '這次考不好沒關係，趕快把不懂的弄懂，＿＿還不晚。'],
    [['掩耳盜鈴', 'ㄧㄢˇ ㄦˇ ㄉㄠˋ ㄌㄧㄥˊ'], '🙉🔔', 'a', '-', '自己騙自己，以為別人都不知道。', '把考卷藏起來就以為媽媽不知道，真是＿＿。'],
    [['刻舟求劍', 'ㄎㄜˋ ㄓㄡ ㄑㄧㄡˊ ㄐㄧㄢˋ'], '⛵🗡️', 'k', '-', '情況已經變了，還死守著老方法。', '路已經改了，你還照舊地圖走，真是＿＿。'],
    [['愚公移山', 'ㄩˊ ㄍㄨㄥ ㄧˊ ㄕㄢ'], '👴⛰️', 'v', '+', '有決心、不放棄，再難的事也能完成。', '全班發揮＿＿的精神，花了一學期把菜園整理好了。'],
    [['狐假虎威', 'ㄏㄨˊ ㄐㄧㄚˇ ㄏㄨˇ ㄨㄟ'], '🦊🐯', 'a', '-', '借別人的勢力來嚇唬人。', '他仗著哥哥很高大就欺負同學，根本是＿＿。'],
    [['揠苗助長', 'ㄧㄚˋ ㄇㄧㄠˊ ㄓㄨˋ ㄓㄤˇ'], '🌱⬆️', 'k', '-', '太心急，反而把事情弄壞了。', '一天逼小孩背一百個單字，只會＿＿。'],
    [['對牛彈琴', 'ㄉㄨㄟˋ ㄋㄧㄡˊ ㄊㄢˊ ㄑㄧㄣˊ'], '🐮🎹', 'a', '-', '說話不看對象，對方根本聽不懂。', '跟三歲的弟弟講分數，簡直是＿＿。'],
    [['一箭雙鵰', 'ㄧ ㄐㄧㄢˋ ㄕㄨㄤ ㄉㄧㄠ'], '🏹🦅🦅', 'n', '+', '做一件事，同時得到兩種好處。', '走路上學可以運動又環保，真是＿＿。'],
    [['如魚得水', 'ㄖㄨˊ ㄩˊ ㄉㄜˊ ㄕㄨㄟˇ'], '🐟💧', 'a', '+', '遇到很適合自己的環境或伙伴。', '喜歡畫畫的他進了美術社，＿＿，每天都很開心。'],
    [['虎頭蛇尾', 'ㄏㄨˇ ㄊㄡˊ ㄕㄜˊ ㄨㄟˇ'], '🐯🐍', 'a', '-', '開始很認真，後來就隨隨便便。', '寫日記不能＿＿，只寫三天就不寫了。'],
    [['馬到成功', 'ㄇㄚˇ ㄉㄠˋ ㄔㄥˊ ㄍㄨㄥ'], '🐴🏆', 'a', '+', '事情很快就順利成功。', '祝你比賽＿＿，拿到第一名！'],
    [['雞飛狗跳', 'ㄐㄧ ㄈㄟ ㄍㄡˇ ㄊㄧㄠˋ'], '🐔🐶💥', 'a', '-', '吵吵鬧鬧，亂成一團。', '一隻蟑螂飛進教室，全班被嚇得＿＿。'],
    [['九牛一毛', 'ㄐㄧㄡˇ ㄋㄧㄡˊ ㄧ ㄇㄠˊ'], '9️⃣🐮', 'n', '', '在很多很多裡面，只是一點點。', '這點錢對大富翁來說，只是＿＿。'],
    [['三心二意', 'ㄙㄢ ㄒㄧㄣ ㄦˋ ㄧˋ'], '3️⃣❤️2️⃣', 'n', '-', '不專心，拿不定主意。', '寫功課的時候＿＿，一下子玩玩具，一下子看電視，當然寫不完。'],
    [['五顏六色', 'ㄨˇ ㄧㄢˊ ㄌㄧㄡˋ ㄙㄜˋ'], '🎨🌈', 'n', '', '顏色很多，很漂亮。', '花園裡開滿了＿＿的花。'],
    [['七上八下', 'ㄑㄧ ㄕㄤˋ ㄅㄚ ㄒㄧㄚˋ'], '7️⃣⬆️8️⃣⬇️', 'n', '', '心裡很緊張、很不安。', '等老師公布成績的時候，我的心裡＿＿。'],
    [['十全十美', 'ㄕˊ ㄑㄩㄢˊ ㄕˊ ㄇㄟˇ'], '🔟💯', 'n', '+', '非常完美，一點缺點都沒有。', '沒有人是＿＿的，只要願意改進就很棒。'],
    [['四面八方', 'ㄙˋ ㄇㄧㄢˋ ㄅㄚ ㄈㄤ'], '4️⃣8️⃣🧭', 'n', '', '每一個方向，到處。', '煙火一放，人們從＿＿跑過來看。'],
    [['百發百中', 'ㄅㄞˇ ㄈㄚ ㄅㄞˇ ㄓㄨㄥˋ'], '💯🎯', 'n', '+', '每一次都射中，也指做事很有把握。', '他投籃＿＿，是我們班的得分王。'],
    [['一鳴驚人', 'ㄧ ㄇㄧㄥˊ ㄐㄧㄥ ㄖㄣˊ'], '🐦😲', 'n', '+', '平常不顯眼，突然有非常棒的表現。', '平常安靜的小美在歌唱比賽＿＿，大家都嚇了一跳。'],
    [['一心一意', 'ㄧ ㄒㄧㄣ ㄧ ㄧˋ'], '1️⃣❤️', 'n', '+', '很專心，只想著一件事。', '他＿＿練習跳繩，終於學會了二迴旋。'],
    [['半途而廢', 'ㄅㄢˋ ㄊㄨˊ ㄦˊ ㄈㄟˋ'], '🚶🛑', 's', '-', '事情還沒做完就放棄。', '學游泳不能＿＿，再練幾次就會了。'],
    [['聚精會神', 'ㄐㄩˋ ㄐㄧㄥ ㄏㄨㄟˋ ㄕㄣˊ'], '👀📖✨', 's', '+', '把注意力全部集中起來。', '老師說故事時，大家都＿＿地聽。'],
    [['磨杵成針', 'ㄇㄛˊ ㄔㄨˇ ㄔㄥˊ ㄓㄣ'], '🔩➡️📍', 's', '+', '只要有耐心、肯努力，一定會成功。', '書法不是一天就能學好，要有＿＿的耐心。'],
    [['聞雞起舞', 'ㄨㄣˊ ㄐㄧ ㄑㄧˇ ㄨˇ'], '🐔🌅🤸', 's', '+', '把握時間，很早就起來努力鍛鍊。', '哥哥為了參加路跑，每天＿＿，天剛亮就去跑步。'],
    [['鑿壁借光', 'ㄗㄠˊ ㄅㄧˋ ㄐㄧㄝˋ ㄍㄨㄤ'], '🧱🕯️📖', 's', '+', '環境不好，還是想辦法努力讀書。', '古人能＿＿，我們有明亮的教室，更要好好讀書。'],
    [['熟能生巧', 'ㄕㄨˊ ㄋㄥˊ ㄕㄥ ㄑㄧㄠˇ'], '🔁👍', 's', '+', '練習多了，自然就會做得又快又好。', '注音每天練一點，＿＿，很快就會了。'],
    [['溫故知新', 'ㄨㄣ ㄍㄨˋ ㄓ ㄒㄧㄣ'], '📖🔁💡', 's', '+', '複習學過的東西，還能有新的體會。', '把上學期的課本拿出來看，＿＿，我又懂了更多。'],
    [['自告奮勇', 'ㄗˋ ㄍㄠˋ ㄈㄣˋ ㄩㄥˇ'], '🙋💪', 'v', '+', '自己主動說要去做。', '老師問誰要當小隊長，小華＿＿舉手。'],
    [['同心協力', 'ㄊㄨㄥˊ ㄒㄧㄣ ㄒㄧㄝˊ ㄌㄧˋ'], '🤝💪', 'v', '+', '大家一條心，一起努力。', '全班＿＿，拔河比賽得了冠軍。'],
    [['雪中送炭', 'ㄒㄩㄝˇ ㄓㄨㄥ ㄙㄨㄥˋ ㄊㄢˋ'], '❄️🔥🎁', 'v', '+', '在別人最需要的時候幫忙。', '我忘了帶便當，同學分我一半，真是＿＿。'],
    [['拾金不昧', 'ㄕˊ ㄐㄧㄣ ㄅㄨˋ ㄇㄟˋ'], '💰🙅', 'v', '+', '撿到錢或東西，不會占為己有。', '小明撿到錢包送到警察局，＿＿的行為讓人稱讚。'],
    [['粗心大意', 'ㄘㄨ ㄒㄧㄣ ㄉㄚˋ ㄧˋ'], '📝❌', 'v', '-', '做事不仔細、不小心。', '他＿＿，把加號看成減號。'],
    [['東張西望', 'ㄉㄨㄥ ㄓㄤ ㄒㄧ ㄨㄤˋ'], '👈👀👉', 'h', '-', '到處看來看去，不專心。', '過馬路要看車，但是上課不要＿＿。'],
    [['手忙腳亂', 'ㄕㄡˇ ㄇㄤˊ ㄐㄧㄠˇ ㄌㄨㄢˋ'], '✋👣💦', 'h', '', '做事慌慌張張，沒有順序。', '第一次煮飯，我＿＿，把鹽巴當成糖。'],
    [['迫不及待', 'ㄆㄛˋ ㄅㄨˋ ㄐㄧˊ ㄉㄞˋ'], '⏰🏃', 'h', '', '急得沒辦法再等下去。', '禮物一送來，弟弟就＿＿地拆開。'],
    [['心花怒放', 'ㄒㄧㄣ ㄏㄨㄚ ㄋㄨˋ ㄈㄤˋ'], '❤️🌸', 'h', '', '心裡高興得不得了。', '聽到要去校外教學，大家都＿＿。'],
    [['垂頭喪氣', 'ㄔㄨㄟˊ ㄊㄡˊ ㄙㄤˋ ㄑㄧˋ'], '😞⬇️', 'h', '', '失望、沒有精神的樣子。', '輸了比賽不要＿＿，下次再加油。'],
    [['興高采烈', 'ㄒㄧㄥˋ ㄍㄠ ㄘㄞˇ ㄌㄧㄝˋ'], '🥳🎉', 'h', '', '非常高興，很有精神。', '同學們＿＿地參加園遊會。'],
    [['大吃一驚', 'ㄉㄚˋ ㄔ ㄧ ㄐㄧㄥ'], '😱', 'h', '', '非常驚訝。', '看到教室裡有一隻小狗，我＿＿。'],
    [['依依不捨', 'ㄧ ㄧ ㄅㄨˋ ㄕㄜˇ'], '👋😢', 'h', '', '捨不得分開。', '畢業那天，大家＿＿地說再見。'],
    [['風和日麗', 'ㄈㄥ ㄏㄜˊ ㄖˋ ㄌㄧˋ'], '🍃☀️', 'w', '', '微風輕輕吹，陽光很溫暖，天氣很好。', '在＿＿的星期天，我們去公園野餐。'],
    [['傾盆大雨', 'ㄑㄧㄥ ㄆㄣˊ ㄉㄚˋ ㄩˇ'], '🌧️🌧️🛁', 'w', '', '雨下得非常大，像用盆子倒水。', '突然下起＿＿，大家都跑去躲雨。'],
    [['鳥語花香', 'ㄋㄧㄠˇ ㄩˇ ㄏㄨㄚ ㄒㄧㄤ'], '🐦🌸', 'w', '', '鳥在叫，花很香，形容春天美麗的景色。', '春天的公園＿＿，真舒服。'],
    [['人山人海', 'ㄖㄣˊ ㄕㄢ ㄖㄣˊ ㄏㄞˇ'], '👥⛰️👥🌊', 'k', '', '人非常非常多。', '跨年晚會上＿＿，擠得走不動。'],
    [['山明水秀', 'ㄕㄢ ㄇㄧㄥˊ ㄕㄨㄟˇ ㄒㄧㄡˋ'], '⛰️💧✨', 'w', '', '山和水都很美麗。', '花蓮＿＿，每年都有很多遊客。'],
    [['春暖花開', 'ㄔㄨㄣ ㄋㄨㄢˇ ㄏㄨㄚ ㄎㄞ'], '🌷🌼☀️', 'w', '', '春天天氣暖和，花都開了。', '＿＿的三月，最適合去賞花。'],
    [['海闊天空', 'ㄏㄞˇ ㄎㄨㄛˋ ㄊㄧㄢ ㄎㄨㄥ'], '🌊☁️', 'w', '', '像大海和天空一樣寬廣，沒有拘束。', '下課後我們＿＿地聊，什麼都能聊。'],
    [['空前絕後', 'ㄎㄨㄥ ㄑㄧㄢˊ ㄐㄩㄝˊ ㄏㄡˋ'], '', 'k', '', '以前沒有，以後也不會再有。', '這場＿＿的表演，讓觀眾一輩子都忘不了。'],
    [['後來居上', 'ㄏㄡˋ ㄌㄞˊ ㄐㄩ ㄕㄤˋ'], '🏃💨🥇', 'k', '+', '本來落後，後來超過前面的人。', '他一開始跑最後，最後＿＿，拿到第一名。'],
    [['上下一心', 'ㄕㄤˋ ㄒㄧㄚˋ ㄧ ㄒㄧㄣ'], '', 'v', '+', '不管地位高低，大家一條心。', '全校＿＿，把校慶辦得很成功。'],
    [['意氣風發', 'ㄧˋ ㄑㄧˋ ㄈㄥ ㄈㄚ'], '', 'h', '', '很有精神、很有自信的樣子。', '選手們＿＿地走進會場。'],
    [['發揚光大', 'ㄈㄚ ㄧㄤˊ ㄍㄨㄤ ㄉㄚˋ'], '', 'k', '+', '把好的事情繼續做下去，做得更好。', '我們要把布袋戲這項傳統藝術＿＿。'],
    [['大同小異', 'ㄉㄚˋ ㄊㄨㄥˊ ㄒㄧㄠˇ ㄧˋ'], '', 'k', '', '大部分相同，只有一點點不一樣。', '這兩件衣服＿＿，只有鈕扣不同。'],
    [['異口同聲', 'ㄧˋ ㄎㄡˇ ㄊㄨㄥˊ ㄕㄥ'], '🗣️🗣️🗣️', 'k', '', '大家同時說出一樣的話。', '老師問誰想出去玩，全班＿＿地說：「我！」'],
    [['聲東擊西', 'ㄕㄥ ㄉㄨㄥ ㄐㄧˊ ㄒㄧ'], '👉👊👈', 'k', '', '假裝要攻擊這邊，其實攻擊那邊，讓對方上當。', '他打躲避球會＿＿，看著左邊卻丟向右邊。'],
    [['開門見山', 'ㄎㄞ ㄇㄣˊ ㄐㄧㄢˋ ㄕㄢ'], '🚪⛰️', 'k', '', '說話或寫文章，一開始就說重點。', '他＿＿地說：「我想請你幫忙。」']
  ].map(a => ({ t: a[0][0], z: a[0][1].split(' '), p: a[1], c: a[2], pn: a[3], m: a[4], e: a[5] }));
  const BY = {}; D.forEach(x => { BY[x.t] = x; });

  // ── 故事劇場 ──：每個故事四幕 [背景, 演員（圖:左%:上%:大小:動作）, 旁白]
  const STY = [
    { t: '守株待兔', from: '韓非子', S: [['field', '👨‍🌾:22:62:3:bob 🌳:74:44:5 🐰:46:72:2:run', '從前有一個農夫，每天在田裡認真工作。有一天，一隻兔子跑得太快，衝了過來。'], ['field', '👨‍🌾:22:62:3:hop 🌳:74:44:5 🐰:64:78:2 💫:64:62:1.6:bob', '「砰！」兔子撞上大樹，昏倒了。農夫沒出力就得到一隻兔子，高興極了。'], ['field', '👨‍🌾:58:70:3:nod 🌳:74:44:5 💤:62:46:1.6:bob', '從那天起，他放下鋤頭，天天坐在樹下，等著下一隻兔子來撞樹。'], ['field', '👨‍🌾:58:70:3 🌳:74:44:5 🌾:20:78:2 🌿:32:80:2 🌿:10:80:2', '兔子再也沒有來，田裡卻長滿雜草，什麼收成都沒有了。']], mo: '好運不會天天來，靠自己努力才最可靠。', q: ['農夫為什麼沒有收成？', '他不種田，只等兔子來', '兔子把菜吃光了', '田裡沒有下雨'] },
    { t: '畫蛇添足', from: '戰國策', S: [['room', '👨:20:62:3 👨‍🦱:44:62:3 👴:68:62:3 🍶:88:70:2.4', '幾個人得到一壺酒，可是只夠一個人喝。他們決定比賽畫蛇，先畫好的人就能喝酒。'], ['room', '👨:26:60:3.4:hop 🐍:58:74:3 🍶:84:66:2.4', '有一個人畫得最快，他拿起酒壺，看看別人都還沒畫完，非常得意。'], ['room', '👨:26:60:3.4:bob 🐍:58:72:3 👣:58:84:2', '他說：「我還有時間幫蛇畫腳呢！」於是在蛇的身上加了四隻腳。'], ['room', '👨:20:62:3 👴:66:60:3.2:bob 🍶:80:62:2.4 🐍:42:78:2.4', '另一個人畫好了，拿走酒說：「蛇本來就沒有腳，你畫的不是蛇！」']], mo: '事情做好就好，多此一舉反而會壞了事。', q: ['最快畫完的人，為什麼沒有喝到酒？', '他多畫了腳，那就不是蛇了', '他畫得太醜', '他把酒打翻了'] },
    { t: '井底之蛙', from: '莊子', S: [['well', '🐸:50:74:3.4:hop', '一隻青蛙住在井底。牠每天跳來跳去，覺得自己的家是全世界最棒的地方。'], ['well', '🐸:50:78:3 🐢:50:16:3:bob', '有一天，一隻海龜來到井邊。青蛙說：「快下來參觀吧！天空就跟井口一樣大喔！」'], ['sea', '🐢:30:66:3.4:bob 🐳:72:60:4:bob', '海龜說：「你看過大海嗎？大海又寬又深，怎麼看都看不到邊。」'], ['well', '🐸:50:74:3.2 ❗:62:56:2:bob', '青蛙聽了，張大嘴巴說不出話來。原來，世界比牠想的大太多了！']], mo: '世界很大，要多看、多學，不要太自滿。', q: ['青蛙為什麼覺得天空很小？', '牠只從井口看天空', '牠的眼睛很小', '那天是陰天'] },
    { t: '亡羊補牢', from: '戰國策', S: [['field', '👨‍🌾:18:62:3 🐑:52:70:2.4:bob 🐑:68:70:2.4 🐑:84:70:2.4:bob', '有個人養了一群羊。一天早上，他發現羊圈破了一個洞，少了一隻羊。'], ['field', '👩:20:62:3:bob 👨‍🌾:40:62:3 🕳️:72:74:3', '鄰居勸他：「快把洞補好吧！」他卻說：「羊都丟了，補洞有什麼用？」'], ['field', '🐺:30:68:3.2:run 🐑:74:70:2.4 🌙:84:18:2.6', '那天晚上，狼又從破洞鑽進來，再叼走了一隻羊。'], ['field', '👨‍🌾:26:62:3:bob 🔨:42:60:2.2:bob 🐑:66:70:2.4 🐑:82:70:2.4:hop', '他很後悔，趕快把羊圈修好。從此，羊再也沒有少過。']], mo: '做錯了不要緊，趕快改正就來得及。', q: ['後來羊為什麼不再變少？', '他把羊圈的洞補好了', '狼搬家了', '他把羊都賣了'] },
    { t: '掩耳盜鈴', from: '呂氏春秋', S: [['room', '🧔:22:62:3:bob 🔔:72:46:4', '有個人看見別人家門口掛著一個漂亮的鈴，很想把它偷走。'], ['room', '🧔:54:62:3 🔔:72:46:4:bob 🎵:86:30:2:bob', '可是一碰到鈴，就會「叮噹叮噹」響，一定會被發現，怎麼辦呢？'], ['room', '🙉:50:58:3.6 🔔:72:46:4:bob', '他想到一個「好辦法」：把自己的耳朵塞起來，這樣就聽不到了！'], ['room', '🧔:34:64:3 🔔:48:50:3:bob 👮:78:60:3.2:hop', '他伸手去拿，鈴聲還是大聲響起。大家都跑出來，把他抓住了。']], mo: '騙得了自己，騙不了別人，做人要誠實。', q: ['他為什麼會被抓到？', '別人還是聽得到鈴聲', '他跑得太慢', '他忘了關門'] },
    { t: '刻舟求劍', from: '呂氏春秋', S: [['river', '⛵:40:52:5:bob 👨:40:38:2.4', '有個人坐船過江。船走到江中間，他一不小心，寶劍掉進水裡了。'], ['river', '⛵:46:52:5:bob 👨:46:38:2.4 🗡️:26:82:2', '他趕快在船邊刻了一個記號，說：「我的劍就是從這裡掉下去的。」'], ['river', '⛵:70:52:5:bob 👨:70:38:2.4 🗡️:26:82:2', '船繼續往前走，走了好久，終於靠岸了。'], ['river', '⛵:76:52:5 🏊:76:78:3:bob 🗡️:22:84:2', '他從記號的地方跳下水找劍，當然怎麼找也找不到！']], mo: '情況變了，做法也要跟著改變。', q: ['他為什麼找不到劍？', '船已經走了，劍還在原來的地方', '劍被魚吃掉了', '記號刻得太小'] },
    { t: '愚公移山', from: '列子', S: [['hill', '👴:24:70:3:bob 🏠:12:58:3', '愚公家門前有兩座大山，出門都要繞很遠的路。他決定帶著家人把山移走。'], ['hill', '👴:30:70:3:bob 👨:44:70:3:bob 👦:58:74:2.2:bob ⛏️:38:54:2', '有人笑他：「你這麼老了，怎麼可能移走大山？」'], ['hill', '👴:30:70:3 👨:48:70:2.8 👦:62:74:2.2 👶:74:78:1.8', '愚公說：「我有兒子，兒子又有孫子，一代接一代；山不會再長高，怎麼會移不走呢？」'], ['field', '👴:30:66:3:hop 👨:46:66:3:hop 🌈:66:26:5', '他們天天挖、天天搬。天神被感動了，派人把兩座山搬走了。']], mo: '只要有恆心，再難的事也能做到。', q: ['愚公相信能把山移走，因為他有什麼？', '一代接一代、不放棄的決心', '很多很多錢', '一台大卡車'] },
    { t: '狐假虎威', from: '戰國策', S: [['forest', '🐯:30:62:4:bob 🦊:68:70:2.8', '老虎抓到一隻狐狸，正準備把牠吃掉。'], ['forest', '🐯:28:62:4 🦊:64:66:3:hop', '狐狸說：「你敢吃我？我是天帝派來管百獸的！不信你跟在我後面走走看。」'], ['forest', '🦊:44:70:3:bob 🐯:66:60:4:bob 🐰:14:76:2:run 🦌:26:66:2.6:run', '老虎跟在狐狸後面。動物們一看到，全都嚇得逃跑了。'], ['forest', '🐯:60:60:4 🦊:36:68:3:hop', '老虎以為大家怕狐狸，卻不知道，大家怕的其實是牠自己！']], mo: '靠別人的力量欺負人，不是真正的厲害。', q: ['動物們真正害怕的是誰？', '跟在後面的老虎', '走在前面的狐狸', '天帝'] },
    { t: '揠苗助長', from: '孟子', S: [['field', '👨‍🌾:24:62:3:bob 🌱:50:78:1.8 🌱:64:78:1.8 🌱:78:78:1.8', '有個農夫嫌田裡的小苗長得太慢，每天看，每天急。'], ['field', '👨‍🌾:44:64:3:bob ⬆️:62:58:2:bob 🌱:62:74:2.2 🌱:78:78:1.8', '他想到一個方法：把小苗一棵一棵往上拉高。'], ['room', '👨‍🌾:26:62:3:hop 👦:64:66:2.8', '他累了一整天，回家得意的說：「我今天幫小苗長高了！」'], ['field', '👦:26:66:2.8 🍂:50:80:2 🍂:64:80:2 🍂:78:80:2', '兒子跑到田裡一看，小苗全部枯死了。']], mo: '學習和成長都要一步一步來，太急反而會失敗。', q: ['小苗為什麼會枯死？', '被農夫硬拉高，傷了根', '被蟲吃掉了', '澆太多水'] },
    { t: '磨杵成針', from: '李白的傳說', S: [['forest', '👦:30:66:3:run 📚:16:76:2', '傳說李白小時候不愛讀書，有一天他丟下書本，跑出去玩。'], ['river', '👵:62:38:3.2:bob 🔩:74:44:2.4', '他在小溪邊看見一位老婆婆，正拿著一根粗粗的鐵棒，在石頭上磨呀磨。'], ['river', '👦:34:38:2.8 👵:62:38:3.2:bob 📍:76:42:2', '「您在做什麼？」「我要把它磨成一根針。」「怎麼可能！」「只要天天磨，總有一天會成功。」'], ['room', '👦:36:64:3.2:bob 📖:54:72:2.8 💡:52:40:2.4:bob', '李白聽了很慚愧，回去努力讀書，後來成為有名的大詩人。']], mo: '只要有耐心、天天努力，再難的事也會成功。', q: ['老婆婆的話，讓李白學到什麼？', '有耐心、天天努力就會成功', '鐵棒很值錢', '溪邊很好玩'] }
  ];
  const CHAIN = [['人山人海', '海闊天空', '空前絕後', '後來居上', '上下一心', '心花怒放'], ['三心二意', '意氣風發', '發揚光大', '大同小異', '異口同聲', '聲東擊西'], ['春暖花開', '開門見山', '山明水秀']];
  // 常見錯別字：[成語, 第幾個字, 錯的字, 為什麼]
  const TYPO = [['迫不及待', 2, '急', '「及」是「來得及」的及。'], ['興高采烈', 2, '彩', '「采」是神采、精神。'], ['專心', -1], ['同心協力', 2, '脅', '「協」是互相幫忙。'], ['一鳴驚人', 1, '嗚', '「鳴」是鳥叫，右邊是「鳥」。'], ['垂頭喪氣', 2, '傷', '「喪氣」是失去精神。'], ['拾金不昧', 0, '捨', '「拾」是撿起來。'], ['拾金不昧', 3, '味', '「昧」是藏起來、不讓人知道。'], ['依依不捨', 3, '拾', '「捨」是放下、丟開。'], ['亡羊補牢', 0, '忘', '「亡」是丟掉、不見了。'], ['粗心大意', 3, '義', '「大意」是不小心。'], ['半途而廢', 1, '徒', '「途」是路，半路的意思。'], ['手忙腳亂', 2, '角', '「腳」是手腳的腳。'], ['五顏六色', 1, '言', '「顏」是顏色。'], ['守株待兔', 1, '珠', '「株」是樹，所以是木字旁。'], ['刻舟求劍', 0, '克', '「刻」是用刀雕刻。'], ['井底之蛙', 3, '娃', '青蛙的「蛙」是虫字旁。'], ['掩耳盜鈴', 3, '玲', '鈴鐺是金屬做的，所以是金字旁。'], ['傾盆大雨', 1, '噴', '「盆」是臉盆，像用盆子倒水。'], ['聚精會神', 1, '睛', '「精神」的精。'], ['雪中送炭', 3, '碳', '「炭」是燒來取暖的木炭。'], ['溫故知新', 1, '古', '「故」是以前學過的。'], ['熟能生巧', 0, '孰', '「熟」是熟練。']].filter(x => x[1] >= 0);
  // 近義、反義：[題目成語, 關係, 答案, 三個錯的]
  const REL = [['一心一意', '相反', '三心二意', ['聚精會神', '同心協力', '十全十美']], ['聚精會神', '相反', '東張西望', ['一心一意', '百發百中', '如魚得水']], ['興高采烈', '相反', '垂頭喪氣', ['心花怒放', '意氣風發', '馬到成功']], ['心花怒放', '差不多', '興高采烈', ['垂頭喪氣', '七上八下', '依依不捨']], ['同心協力', '差不多', '上下一心', ['三心二意', '大同小異', '聲東擊西']], ['虎頭蛇尾', '差不多', '半途而廢', ['後來居上', '一鳴驚人', '溫故知新']], ['半途而廢', '相反', '磨杵成針', ['虎頭蛇尾', '粗心大意', '守株待兔']], ['風和日麗', '相反', '傾盆大雨', ['春暖花開', '鳥語花香', '山明水秀']], ['愚公移山', '差不多', '磨杵成針', ['守株待兔', '半途而廢', '畫蛇添足']], ['一心一意', '差不多', '聚精會神', ['三心二意', '東張西望', '手忙腳亂']], ['春暖花開', '差不多', '鳥語花香', ['傾盆大雨', '雪中送炭', '人山人海']]];

  // ════════ 小工具 ════════
  const esc = s => String(s).replace(/"/g, '&quot;');
  const zv = z => { const t = (z.match(/[ˊˇˋ˙]/) || [''])[0]; return `<span class="zv"><span class="zc">${t === '˙' ? '<i class="zl">˙</i>' : ''}${z.replace(/[ˊˇˋ˙]/, '').split('').map(c => `<b>${c}</b>`).join('')}</span><i class="zt">${t === '˙' ? '' : t}</i></span>`; };
  const zw = (x, no) => `<span class="zwd">${x.z.map((z, k) => `<span class="zw">${no ? '' : `<span class="zh">${x.t[k]}</span>`}${zv(z)}</span>`).join('')}</span>`;
  const sayB = (t, lab) => `<button class="lk-b zb-say" data-say="${esc(t)}">${lab || '🔊 唸給我聽'}</button>`;
  const fill = (x, s) => x.e.replace('＿＿', s == null ? `<b style="color:#c2255c">${x.t}</b>` : s);
  function know() { try { return JSON.parse(localStorage.getItem('puppy_id_know') || '{}') || {}; } catch (e) { return {}; } }
  function mark(t, ok) { try { const d = know(), a = d[t] = d[t] || [0, 0]; a[ok ? 0 : 1]++; if (ok && a[1] && a[0] % 2 === 0) a[1]--; localStorage.setItem('puppy_id_know', JSON.stringify(d)); } catch (e) { /* 忽略 */ } }
  function init(g, h) { g.body.innerHTML = h || '<div id="idQ"></div>'; g.on(g.body.parentNode, 'click', '[data-say]', t => { g.talk(t.dataset.say.split('|'), .85); }); }
  function run(g, list, done, o) { let i = 0, r = 0; const el = g.q('#idQ'), nx = () => { if (i >= list.length) { done(r); return; } const it = list[i]; g.ask(it, ok => { if (it.t) mark(it.t, ok); if (ok) r++; i++; nx(); }, Object.assign({ el, head: `第 ${i + 1}／${list.length} 題` }, o)); }; nx(); }
  const pickD = (n, f) => shuffle(D.filter(f || (() => 1))).slice(0, n);
  const near = (x, n) => shuffle(D.filter(y => y !== x && y.m !== x.m && !REL.some(r => r[1] === '差不多' && ((r[0] === x.t && r[2] === y.t) || (r[2] === x.t && r[0] === y.t))))).sort((a, b) => (b.c === x.c) - (a.c === x.c)).slice(0, n + 3);
  const wrong = (x, n) => shuffle(near(x, n)).slice(0, n);

  // ════════ 出題 ════════
  const qMean = x => ({ k: 1, t: x.t, q: `「${x.m}」是哪一個成語？`, ch: [x.t].concat(wrong(x, 3).map(y => y.t)), why: `「${x.t}」：${x.m}` });
  const qUse = x => ({ k: 2, t: x.t, q: fill(x, '（　　　　）'), ch: [x.t].concat(wrong(x, 3).map(y => y.t)), why: `「${x.t}」：${x.m}` });
  const qGap = x => { const k = rint(0, 3), c = x.t[k], bad = []; const ty = TYPO.find(t => t[0] === x.t && t[1] === k); if (ty) bad.push(ty[2]); shuffle(D).forEach(y => { const q = y.t[k]; if (bad.length < 3 && q !== c && !bad.includes(q)) bad.push(q); }); return { k: 3, t: x.t, q: `<span class="id-4">${x.t.split('').map((q, i) => `<i class="${i === k ? 'e' : ''}">${i === k ? '？' : q}</i>`).join('')}</span><div>${x.m}</div>`, ch: [c].concat(bad).map(q => `<span style="font-size:2rem">${q}</span>`), why: `「${x.t}」：${x.m}` }; };
  const qZy = x => ({ t: x.t, q: '唸唸看，這是哪一個成語？', pic: `<div style="font-size:2rem">${zw(x, true)}</div>`, ch: [x.t].concat(wrong(x, 3).map(y => y.t)), why: `「${x.t}」：${x.m}` });
  const qSt = s => ({ k: 4, t: s.t, q: `《${s.t}》${s.q[0]}`, ch: s.q.slice(1), why: `這個故事告訴我們：${s.mo}` });
  const qRel = r => ({ k: 5, t: r[0], q: `哪一個成語和「<b>${r[0]}</b>」的意思<b style="color:${r[1] === '相反' ? '#e03131' : '#2f9e44'}">${r[1]}</b>？`, ch: [r[2]].concat(r[3]), why: `${r[0]}：${BY[r[0]].m}<br>${r[2]}：${BY[r[2]].m}` });

  // ════════ 📖 學一學 ════════
  function fBook(g) {
    let cat = '', cur = D[Math.floor(Date.now() / 864e5) % D.length]; const today = cur;
    init(g, `<div class="lk-btns" id="idC">${[['', '全部']].concat(Object.keys(CAT).map(k => [k, CAT[k][0]])).map(c => `<button class="lk-b" style="flex:0 1 auto" data-c="${c[0]}">${c[1]}</button>`).join('')}</div><div class="lb-wrap"><div class="lb-stage"><div class="id-list" id="idL"></div></div><div class="lb-side" id="lkSide"></div></div><p class="lk-note">「一」和「不」照字典標本來的音，唸的時候會自然變調（例如「一心一意」會唸成 ㄧˋ ㄒㄧㄣ ㄧˊ ㄧˋ）。</p>`);
    const list = () => { const d = know(); g.qa('[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === cat)); g.q('#idL').innerHTML = D.filter(x => !cat || x.c === cat).map(x => `<button class="id-t${x === cur ? ' on' : ''}" style="--kc:${CAT[x.c][1]}" data-t="${x.t}">${x.t}${d[x.t] && d[x.t][0] >= 3 && !d[x.t][1] ? '<small>🟢</small>' : ''}</button>`).join(''); };
    const card = () => { const s = STY.find(q => q.t === cur.t); g.side(`${cur === today ? '<div class="id-day">📅 今天的每日一成語</div>' : ''}<div style="text-align:center;font-size:2.4rem;line-height:1.2">${cur.p}</div><div style="text-align:center;font-size:1rem;margin:6px 0">${zw(cur)}</div><div class="lk-btns">${sayB(cur.t)}${s ? '<button class="lk-b" id="idGo">🎭 看故事</button>' : ''}</div><p style="font-weight:800;line-height:1.6">📘 意思：${cur.m}</p><p style="font-weight:700;line-height:1.6">✏️ 例句：${fill(cur)}</p>${cur.pn ? `<p class="lk-note">${cur.pn === '+' ? '👍 這是好的意思，可以用來稱讚或鼓勵。' : '⚠️ 這是不太好的意思，用來提醒自己，不要拿來笑別人喔！'}</p>` : ''}`); const b = document.getElementById('idGo'); if (b) b.onclick = () => theater(g, STY.indexOf(s)); };
    g.on(g.body, 'click', '[data-c]', t => { cat = t.dataset.c; list(); }); g.on(g.body, 'click', '[data-t]', t => { cur = BY[t.dataset.t]; list(); card(); g.talk(cur.t, .85); });
    list(); card();
  }
  const BG = { field: 'linear-gradient(#bfe6ff 0 52%,#a9d977 52% 74%,#8d6e4a 74%)', room: 'linear-gradient(#fff3d6 0 66%,#c9995f 66%)', river: 'linear-gradient(#c9ecff 0 50%,#4dabf7 50% 70%,#1971c2)', sea: 'linear-gradient(#bfe6ff 0 34%,#339af0 34%,#0b5394)', forest: 'linear-gradient(#d3f9d8 0 50%,#69a84f 50%,#3f7a34)', hill: 'linear-gradient(135deg,transparent 0 60%,#7cb36a 60%),linear-gradient(215deg,transparent 0 0%,#bfe6ff 0)', well: 'radial-gradient(ellipse at 50% 12%,#bfe6ff 0 22%,transparent 23%),repeating-linear-gradient(0deg,#6b705c 0 26px,#585c4b 26px 30px)' };
  const scene = s => `<div class="id-sc" style="background:${BG[s[0]]}">${s[0] === 'hill' ? '<span style="left:78%;top:44%;font-size:9rem">⛰️</span>' : ''}${s[1].split(' ').map(a => { const [e, x, y, z, m] = a.split(':'); return `<span class="${m ? 'm-' + m : ''}" style="left:${x}%;top:${y}%;font-size:${z}em">${e}</span>`; }).join('')}</div>`;
  function theater(g, start) {
    let k = start || 0, i = 0;
    init(g, `<div class="lk-btns" id="idC">${STY.map((s, n) => `<button class="lk-b" style="flex:0 1 auto" data-n="${n}">${s.t}</button>`).join('')}</div><div id="idS"></div>`);
    const draw = say => {
      const s = STY[k]; g.qa('[data-n]').forEach((b, n) => b.classList.toggle('on', n === k)); g.say('');
      if (i < 4) g.q('#idS').innerHTML = `<div class="lk-prog">🎭 ${s.t}　第 ${i + 1}／4 幕　<small>（出自：${s.from}）</small></div>${scene(s.S[i])}<div class="id-cap">${s.S[i][2]}</div><div class="lb-row"><button class="btn btn-soft" data-g="-1"${i ? '' : ' disabled'}>◀ 上一幕</button>${sayB(s.S[i][2])}<button class="btn btn-orange" data-g="1">${i < 3 ? '下一幕 ▶' : '這個故事告訴我們 ▶'}</button></div>`;
      else { g.q('#idS').innerHTML = `<div class="id-mo"><div style="font-size:1.2rem">${zw(BY[s.t])}</div><h3>💡 這個故事告訴我們</h3><p>${s.mo}</p><p style="font-size:1.05rem">📘 意思：${BY[s.t].m}<br>✏️ 例句：${fill(BY[s.t])}</p>${sayB('這個故事告訴我們，' + s.mo)}</div><div id="idQ"></div><div class="lb-row"><button class="btn btn-soft" data-g="-4">🔁 再看一次</button><button class="btn btn-orange" data-g="n">下一個故事 ▶</button></div>`; g.ask(qSt(s), ok => { mark(s.t, ok); g.q('#idQ').innerHTML = '<div class="lk-prog">👏 你看懂這個故事了！</div>'; }, { el: g.q('#idQ'), head: '🤔 想一想', last: '好！' }); }
      if (say) g.talk(i < 4 ? s.S[i][2] : '這個故事告訴我們，' + s.mo, .85);
    };
    g.on(g.q('#idS'), 'click', '[data-g]', t => { const d = t.dataset.g; if (d === 'n') { k = (k + 1) % STY.length; i = 0; } else i = Math.max(0, i + +d); draw(true); }); g.on(g.q('#idC'), 'click', '[data-n]', t => { k = +t.dataset.n; i = 0; draw(true); });
    draw();
  }
  function fWeak(g) {
    const d = know(), bad = D.filter(x => d[x.t] && d[x.t][1] > 0).sort((a, b) => d[b.t][1] - d[a.t][1]), L = bad.concat(shuffle(D.filter(x => !d[x.t])), shuffle(D)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 8);
    init(g, `<div class="lk-ask">${bad.length ? '🔴 常弄錯的成語：' + bad.slice(0, 8).map(x => x.t).join('、') : '目前沒有弄錯的成語，來認識幾個新的吧！'}</div><div id="idQ"></div>`);
    run(g, L.map((x, i) => [qMean, qUse, qGap][i % 3](x)), r => { g.q('#idQ').innerHTML = `<div class="lb-result"><div class="lb-big">練完 8 題，答對 ${r} 題！</div></div>`; g.snd('win'); });
  }

  // ════════ 🏆 闖關 ════════
  function tPic(g) {
    const L = pickD(8, x => x.p); let k = 0; init(g);
    const go = () => {
      if (k >= L.length) { g.finish(starsBy(g.misses, 2, 6)); return; }
      const x = L[k], C = x.t.split(''), ex = []; shuffle(D).forEach(y => { const c = y.t[rint(0, 3)]; if (ex.length < 4 && !C.includes(c) && !ex.includes(c)) ex.push(c); }); const tiles = shuffle(C.concat(ex)); let n = 0, clean = true, h = 0;
      g.q('#idQ').innerHTML = `<div class="lk-ask"><div class="lk-prog">第 ${k + 1}／${L.length} 題</div><div style="font-size:3.6rem;line-height:1.3">${x.p}</div><div class="id-4">${C.map((_, i) => `<i data-c="${i}" class="e">？</i>`).join('')}</div><div class="id-tl">${tiles.map(c => `<button data-t="${c}">${c}</button>`).join('')}</div><button class="lk-b" id="idH" style="flex:none">💡 看意思</button><div id="idHt" class="lk-note"></div></div>`;
      g.q('#idH').onclick = () => { h = 1; g.q('#idHt').textContent = x.m; };
      g.qa('[data-t]').forEach(b => b.addEventListener('click', () => { if (n > 3) return; if (b.dataset.t === C[n]) { const e = g.q(`[data-c="${n}"]`); e.textContent = C[n]; e.className = 'ok'; b.disabled = true; g.snd('hit'); n++; if (n > 3) { mark(x.t, clean); g.say(`✅ 「${x.t}」：${x.m}`, 'good'); g.talk(x.t, .85); k++; g.next(k < L.length ? '下一題 ▶' : '看成績 ▶', go); } } else { clean = false; g.miss(`第 ${n + 1} 個字不是「${b.dataset.t}」，再看看圖的順序。`); b.classList.add('lk-shake'); setTimeout(() => b.classList.remove('lk-shake'), 420); } }));
    }; go();
  }
  function tPair(g) { init(g); const L = pickD(10); let r = 0; const go = () => { g.q('#idQ').innerHTML = `<div class="lk-prog">第 ${r + 1}／2 回合</div><div id="idP"></div>`; g.pairs(g.q('#idP'), L.slice(r * 5, r * 5 + 5).map(x => ({ id: x.t, a: `<span style="font-size:1.25rem">${x.t}</span>`, b: x.m, why: fill(x), hint: '再唸一次成語，想想每個字的意思。' })), () => { r++; if (r < 2) g.next('第 2 回合 ▶', go); else g.finish(starsBy(g.misses, 1, 4)); }); }; go(); }
  function tStory(g) {
    const L = shuffle(STY).slice(0, 3); let k = 0; init(g);
    const go = () => {
      if (k >= L.length) { g.finish(starsBy(g.misses, 1, 3)); return; }
      const s = L[k]; let n = 0;
      g.q('#idQ').innerHTML = `<div class="lk-prog">第 ${k + 1}／3 個故事：《${s.t}》　照順序點四張圖</div><div class="id-ord">${shuffle([0, 1, 2, 3]).map(i => `<button data-o="${i}">${scene(s.S[i])}<span>${s.S[i][2]}</span><em></em></button>`).join('')}</div><div id="idM"></div>`;
      g.qa('[data-o]').forEach(b => b.addEventListener('click', () => { if (b.disabled) return; if (+b.dataset.o === n) { n++; b.disabled = true; b.classList.add('ok'); b.querySelector('em').textContent = n; g.good(`第 ${n} 幕，對了！`); if (n > 3) { mark(s.t, true); k++; g.ask({ q: '這個故事告訴我們什麼？', ch: [s.mo].concat(shuffle(STY.filter(x => x !== s && !(['愚公移山', '磨杵成針'].includes(x.t) && ['愚公移山', '磨杵成針', '守株待兔'].includes(s.t)) && !(s.t === '磨杵成針' && x.t === '揠苗助長'))).slice(0, 2).map(x => x.mo)), why: `「${s.t}」：${BY[s.t].m}` }, () => go(), { el: g.q('#idM') }); try { g.q('#idM').scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ } } } else g.miss('還沒輪到這一幕，想想看先發生什麼事？'); }));
    }; go();
  }
  function tChain(g) {
    let r = 0; const R = shuffle(CHAIN.slice(0, 2)).concat([CHAIN[2]]); init(g);
    const round = () => {
      if (r >= R.length) { g.finish(starsBy(g.misses, 1, 4)); return; }
      const L = R[r]; let n = 1;
      const go = () => {
        const last = L[n - 1][3], snake = `<div class="id-snake">🐉${L.slice(0, n).map(t => `<span>${t.slice(0, 3)}<b>${t[3]}</b></span>`).join('')}<span class="q">？</span></div>`;
        if (n >= L.length) { g.q('#idQ').innerHTML = `<div class="lk-ask">${snake.replace('<span class="q">？</span>', '')}🎉 這條龍接了 ${L.length} 個成語！</div>`; r++; g.next(r < R.length ? '接下一條龍 ▶' : '看成績 ▶', round); return; }
        const a = BY[L[n]], bad = shuffle(D.filter(x => x.t[0] !== last && !L.includes(x.t))).sort((x, y) => y.t.includes(last) - x.t.includes(last)).slice(0, 3).map(x => x.t);
        g.ask({ q: `${snake}<div>最後一個字是「<b style="color:#c2255c;font-size:1.5rem">${last}</b>」，下一個成語要用「${last}」開頭！</div>`, ch: [a.t].concat(bad), why: `「${a.t}」：${a.m}` }, ok => { mark(a.t, ok); n++; go(); }, { el: g.q('#idQ'), head: `第 ${r + 1}／3 條龍` });
      }; go();
    }; round();
  }
  function tTypo(g) {
    const L = shuffle(TYPO).filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i).slice(0, 8); let k = 0; init(g);
    const go = () => {
      if (k >= L.length) { g.finish(starsBy(g.misses, 2, 6)); return; }
      const [t, j, w, why] = L[k]; let first = true;
      g.q('#idQ').innerHTML = `<div class="lk-ask"><div class="lk-prog">🕵️ 第 ${k + 1}／${L.length} 案</div><div>「${BY[t].m}」<br>這個成語有一個字寫錯了，把它抓出來！</div><div class="id-4">${t.split('').map((c, i) => `<i role="button" tabindex="0" data-c="${i}">${i === j ? w : c}</i>`).join('')}</div><div id="idF"></div></div>`;
      g.qa('[data-c]').forEach(e => e.addEventListener('click', () => {
        if (g.q('#idF').innerHTML) return;
        if (+e.dataset.c !== j) { first = false; g.miss('這個字沒有寫錯喔，再看看別的字。'); return; }
        e.className = 'bad'; g.good(`抓到了！「${w}」是錯的，應該寫哪一個字？`); const op = [t[j]]; shuffle(TYPO).forEach(y => { [y[2], y[0][y[1]]].forEach(c => { if (op.length < 3 && !op.includes(c) && c !== w) op.push(c); }); });
        g.q('#idF').innerHTML = `<div class="id-tl">${shuffle(op).map(c => `<button data-f="${c}">${c}</button>`).join('')}</div>`;
        g.qa('[data-f]').forEach(b => b.addEventListener('click', () => { if (b.disabled) return; if (b.dataset.f === t[j]) { g.qa('[data-f]').forEach(q => { q.disabled = true; }); e.textContent = t[j]; e.className = 'ok'; mark(t, first); g.good(`「${t}」。${why}`); k++; g.next(k < L.length ? '下一案 ▶' : '看成績 ▶', go); } else { first = false; b.disabled = true; g.miss('不是這個字，想想成語的意思。'); } }));
      }));
    }; go();
  }
  function tSort(g) {
    init(g); const L = pickD(6, x => x.pn === '+').concat(pickD(6, x => x.pn === '-'));
    g.sorter(g.q('#idQ'), L.map(x => ({ id: x.t, name: x.t, bin: x.pn === '+' ? 'y' : 'n', why: `「${x.t}」：${x.m}`, hint: `想一想：「${x.t}」是${x.m}` })), [{ id: 'y', name: '👍 稱讚、鼓勵', sub: '好的行為或好的結果', color: '#2f9e44' }, { id: 'n', name: '⚠️ 提醒、警告', sub: '不要這樣做比較好', color: '#e8590c' }], () => g.finish(starsBy(g.misses, 1, 4)));
  }
  function tMatch(g) {
    let r = 0; init(g);
    const go = () => {
      if (r >= 3) { g.finish(starsBy(g.misses, 3, 8)); return; }
      const L = []; shuffle(D).forEach(x => { if (L.length < 4 && new Set(x.t).size === 4 && !L.some(y => y.t.split('').some(c => x.t.includes(c)))) L.push(x); });
      const cells = shuffle([].concat(...L.map(x => x.t.split('')))); let sel = [], left = 4;
      const hint = () => { g.q('#idHt').innerHTML = L.filter(x => !x.ok).map(x => `<li>${x.m}</li>`).join(''); }; L.forEach(x => { x.ok = 0; });
      g.q('#idQ').innerHTML = `<div class="lk-ask"><div class="lk-prog">第 ${r + 1}／3 回合　照順序點四個字，拼成一個成語就會消掉</div><div class="id-mt">${cells.map((c, i) => `<button data-m="${i}">${c}</button>`).join('')}</div><div style="text-align:left;font-size:1rem">🔎 藏著這些意思的成語：<ul id="idHt" style="margin:4px 0"></ul></div></div>`; hint();
      g.qa('[data-m]').forEach(b => b.addEventListener('click', () => {
        if (b.classList.contains('gone')) return; if (b.classList.contains('on')) { sel.forEach(q => q.classList.remove('on')); sel = []; return; }
        b.classList.add('on'); sel.push(b); g.snd('tap'); if (sel.length < 4) return;
        const w = sel.map(q => q.textContent).join(''), x = L.find(q => q.t === w), s = sel; sel = [];
        if (x) { x.ok = 1; s.forEach(q => { q.className = 'gone'; }); left--; mark(x.t, true); g.good(`「${x.t}」消掉了！${x.m}`); g.talk(x.t, .85); hint(); if (!left) { r++; g.next(r < 3 ? '下一回合 ▶' : '看成績 ▶', go); } }
        else { g.miss(`「${w}」不是成語，順序也要對喔！`); s.forEach(q => { q.classList.remove('on'); q.classList.add('lk-shake'); }); setTimeout(() => s.forEach(q => q.classList.remove('lk-shake')), 420); }
      }));
    }; go();
  }
  // 填字：兩個成語共用一個字
  function crosses() { const o = []; D.forEach((a, i) => D.forEach((b, j) => { if (j <= i || a.t.split('').filter(c => b.t.includes(c)).length !== 1 || new Set(a.t).size < 4 || new Set(b.t).size < 4) return; const c = a.t.split('').find(q => b.t.includes(q)); o.push({ a, b, c, x: a.t.indexOf(c), y: b.t.indexOf(c) }); })); return o; }
  function tCross(g) {
    const L = [], u = {}; shuffle(crosses()).forEach(q => { if (L.length < 5 && !u[q.a.t] && !u[q.b.t] && !u['c' + q.c]) { u[q.a.t] = u[q.b.t] = u['c' + q.c] = 1; L.push(q); } }); let k = 0; init(g);
    const go = () => {
      if (k >= L.length) { g.finish(starsBy(g.misses, 2, 6)); return; }
      const { a, b, c, x, y } = L[k], cell = {}, key = (p, q) => p + ',' + q; a.t.split('').forEach((s, i) => { cell[key(i, y)] = s; }); b.t.split('').forEach((s, i) => { cell[key(x, i)] = s; });
      const ha = shuffle([0, 1, 2, 3].filter(i => i !== x))[0], hb = shuffle([0, 1, 2, 3].filter(i => i !== y))[0], hide = [key(x, y), key(ha, y), key(x, hb)]; let cur = hide[0], clean = true;
      const ex = []; shuffle(D).forEach(q => { const s = q.t[1]; if (ex.length < 3 && !(a.t + b.t).includes(s) && !ex.includes(s)) ex.push(s); }); const tiles = shuffle(hide.map(h => cell[h]).concat(ex)), got = {};
      const draw = () => {
        let h = ''; for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) { const m = key(p, q), s = cell[m]; h += s ? hide.includes(m) && !got[m] ? `<button class="e${cur === m ? ' on' : ''}" data-h="${m}" aria-label="空格">？</button>` : `<b class="${got[m] ? 'ok' : ''}">${s}</b>` : '<i></i>'; }
        g.q('#idQ').innerHTML = `<div class="lk-ask"><div class="lk-prog">第 ${k + 1}／${L.length} 題</div><div class="id-cr">${h}</div><div style="text-align:left;line-height:1.7">➡️ 橫的：${a.m}<br>⬇️ 直的：${b.m}</div><div class="id-tl">${tiles.map(s => `<button data-f="${s}"${Object.values(got).includes(s) ? ' disabled' : ''}>${s}</button>`).join('')}</div></div>`;
      };
      g.crF = t => { if (!cur) return; const s = t.dataset.f; if (s === cell[cur]) { got[cur] = s; g.snd('hit'); cur = hide.find(m => !got[m]); draw(); if (!cur) { mark(a.t, clean); mark(b.t, clean); g.say(`✅ 「${a.t}」和「${b.t}」都有「${c}」！`, 'good'); k++; g.next(k < L.length ? '下一題 ▶' : '看成績 ▶', go); } } else { clean = false; g.miss(`這一格不是「${s}」，看看橫的和直的提示。`); } };
      g.crH = t => { cur = t.dataset.h; draw(); }; draw();
    };
    g.on(g.body, 'click', '[data-f]', t => { if (!t.disabled) g.crF(t); }); g.on(g.body, 'click', '[data-h]', t => g.crH(t)); go();
  }
  const T = (id, ico, short, desc, learn, play, xp) => ({ id, ico, short, desc, learn, play, xp: xp || 8 });
  const asks = (mk, a, b, o) => g => { init(g); run(g, mk(), () => g.finish(starsBy(g.misses, a, b)), o); };
  const TASKS = [
    T('idPc', '🖼️', '看圖猜成語', '看圖，把四個字照順序點出來', '把成語想成一張圖，就不容易忘記。', tPic),
    T('idZy', 'ㄅ', '讀注音找成語', '只看注音，認出是哪個成語', '會唸注音，就能讀懂沒學過的成語。', asks(() => pickD(8).map(qZy), 1, 4)),
    T('idMn', '🤝', '意思配對', '把成語和意思連起來', '先想每個字的意思，再合起來想。', tPair),
    T('idSy', '🎭', '故事排排看', '把故事的四幕排好，說出道理', '很多成語都是從古代的故事來的。', tStory, 10),
    T('idSo', '⚖️', '稱讚還是提醒', '分一分：好的意思、要小心的意思', '用成語之前要先想：這是稱讚人，還是提醒人？用錯會鬧笑話喔！', tSort),
    T('idGp', '✏️', '成語填空', '缺了一個字，選回來', '成語的字是固定的，不能隨便換。', asks(() => pickD(10).map(qGap), 1, 4)),
    T('idTy', '🕵️', '錯別字偵探', '抓出寫錯的字，換成正確的', '懂了字的意思，就不會寫錯字。', tTypo, 10),
    T('idUs', '💬', '情境小幫手', '這個句子要用哪個成語？', '會用在句子裡，才是真的學會。', asks(() => pickD(10).map(qUse), 1, 4), 10),
    T('idRl', '🔁', '意思一樣嗎', '找出意思差不多、或是相反的成語', '把意思差不多和相反的成語放在一起記，一次學兩個。', asks(() => shuffle(REL).slice(0, 8).map(qRel), 1, 3), 10),
    T('idCh', '🐉', '成語接龍', '用最後一個字，接下一個成語', '接龍可以把很多成語串在一起記。', tChain, 10),
    T('idMt', '💥', '成語消消樂', '16 個字裡，找出 4 個成語消掉', '看意思、想成語、注意順序。', tMatch, 10),
    T('idCr', '🧩', '成語填字', '橫的、直的成語，共用同一個字', '同一個字可以出現在好多成語裡。', tCross, 10),
    T('idQz', '🏅', '成語大會考', '10 題答對 8 題就過關', '恭喜你成為成語小博士！在作文和日記裡用用看吧。', g => { const L = shuffle(D); g.quiz(L.slice(0, 8).map(qMean).concat(L.slice(8, 16).map(qUse), STY.map(qSt), REL.map(qRel)), 10, 8); }, 15)
  ];
  const api = K.make({
    pre: '成語學堂', voice: true, freeH: '📖 學一學（沒有分數，老師上課示範也好用）', tasks: TASKS,
    groups: [{ h: '🌱 第一站：認識成語', ids: ['idPc', 'idZy', 'idMn', 'idSy', 'idSo'] }, { h: '✏️ 第二站：寫對、用對', ids: ['idGp', 'idTy', 'idUs', 'idRl'] }, { h: '🎮 第三站：成語遊樂場', ids: ['idCh', 'idMt', 'idCr', 'idQz'] }],
    intro: `先看<b>圖鑑</b>和<b>故事</b>，再去闖關。一共有 <b>${D.length} 個成語、${STY.length} 個故事</b>。`,
    frees: [
      { id: 'book', name: '📖 成語圖鑑', desc: `${D.length} 個成語：注音、意思、例句，還有每日一成語`, tip: '點一個成語，看意思和例句。每天會自動換一個「每日一成語」。', play: fBook },
      { id: 'play', name: '🎭 故事劇場', desc: '10 個成語故事，一幕一幕演給你看，最後說出道理', tip: '按「下一幕」看故事，看完想一想：這個故事告訴我們什麼？', play: g => theater(g, 0) },
      { id: 'weak', name: '💪 我的弱點複習', desc: '自動挑出常弄錯的成語，練 8 題', tip: '這裡會先出你最常弄錯的成語。', play: fWeak }
    ],
    css: { id: 'idCss', text: `
.zv{display:inline-flex;align-items:center;font-style:normal;line-height:1;vertical-align:middle;font-weight:900}.zv .zc{display:flex;flex-direction:column;align-items:center;line-height:1.05}.zv b{font-size:1em;display:block;width:1.1em;text-align:center}.zv i{font-style:normal}.zv .zl{height:.45em;line-height:.6em;font-size:1.1em}.zv .zt{align-self:flex-end;width:.5em;margin-bottom:.45em;font-size:1em}
.zwd{display:inline-flex;flex-wrap:wrap;gap:.35em;align-items:center;justify-content:center}.zw{display:inline-flex;align-items:center;gap:.08em}.zw .zh{font-size:1.9em;line-height:1.1;font-weight:900}.zw .zv{font-size:.8em}.zb-say{flex:0 1 auto;padding:8px 16px}
.id-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px;max-height:560px;overflow:auto;padding:4px}.id-t{font-family:inherit;font-weight:900;font-size:1.1rem;min-height:50px;border-radius:12px;border:3px solid var(--kc);background:#fff;color:var(--kc);cursor:pointer}.id-t.on{background:var(--kc);color:#fff}
.id-day{background:#fff3bf;border-radius:12px;padding:6px;text-align:center;font-weight:900;color:#8a5a00;margin-bottom:6px}
.id-sc{position:relative;height:300px;border-radius:18px;overflow:hidden;max-width:820px;margin:0 auto;border:4px solid #7a4b2a;font-size:1.5rem}.id-sc span{position:absolute;transform:translate(-50%,-50%);line-height:1;filter:drop-shadow(0 3px 2px #0003)}
.m-bob{animation:idB 1.6s ease-in-out infinite}.m-hop{animation:idH .8s ease-in-out infinite}.m-run{animation:idR 2.4s ease-in-out infinite}.m-nod{animation:idN 2s ease-in-out infinite}@keyframes idB{50%{margin-top:-8px}}@keyframes idH{50%{margin-top:-24px}}@keyframes idR{0%,100%{margin-left:-26px}50%{margin-left:26px}}@keyframes idN{50%{rotate:9deg}}
.id-cap{max-width:820px;margin:8px auto;background:#fffdf5;border:3px solid #ffe8a3;border-radius:16px;padding:12px 16px;font-size:1.25rem;font-weight:800;line-height:1.7}
.id-mo{max-width:820px;margin:0 auto;text-align:center;background:#fff9db;border:4px solid #fcc419;border-radius:20px;padding:14px;font-weight:800;line-height:1.6}.id-mo h3{margin:8px 0 0;color:#c2700a}.id-mo p{font-size:1.4rem;margin:6px 0}
.id-4{display:flex;justify-content:center;gap:8px;margin:10px 0}.id-4 i{font-style:normal;font-weight:900;font-size:2.4rem;width:74px;height:74px;display:grid;place-items:center;border:3px solid #d9a066;border-radius:14px;background:#fffdf5}.id-4 i[role]{cursor:pointer}.id-4 .e{border-style:dashed;color:#adb5bd}.id-4 .ok{background:#d3f9d8;border-color:#2f9e44}.id-4 .bad{background:#ffc9c9;border-color:#e03131;text-decoration:line-through}
.id-tl{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:10px 0}.id-tl button{font-family:inherit;font-weight:900;font-size:1.8rem;width:66px;height:62px;border-radius:14px;border:3px solid #c2700a;background:#fff4e6;color:#7a4100;cursor:pointer}.id-tl button:disabled{opacity:.3;cursor:default}
.id-ord{display:grid;grid-template-columns:1fr 1fr;gap:10px}.id-ord button{position:relative;font-family:inherit;text-align:left;border:4px solid #ced4da;border-radius:18px;background:#fff;padding:6px;cursor:pointer;color:#3b3229}.id-ord .id-sc{height:150px;font-size:.95rem;border-width:2px;pointer-events:none}.id-ord button>span{display:block;font-size:1rem;font-weight:700;line-height:1.5;margin-top:4px}.id-ord .ok{border-color:#2f9e44;background:#ebfbee}.id-ord em{position:absolute;left:10px;top:10px;font-style:normal;font-weight:900;font-size:1.5rem;background:#2f9e44;color:#fff;border-radius:50%;width:42px;height:42px;display:grid;place-items:center}.id-ord em:empty{display:none}
.id-snake{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;align-items:center;font-size:2.2rem;margin-bottom:6px}.id-snake span{font-size:1.15rem;background:#d3f9d8;border:3px solid #2f9e44;border-radius:99px;padding:5px 12px}.id-snake b{color:#c2255c}.id-snake .q{background:#fff;border-style:dashed}
.id-mt{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-width:400px;margin:8px auto}.id-mt button{font-family:inherit;font-weight:900;font-size:1.9rem;height:70px;border-radius:14px;border:3px solid #7048e8;background:#f3f0ff;color:#3b2a7a;cursor:pointer}.id-mt .on{background:#ffd43b;border-color:#f08c00}.id-mt .gone{visibility:hidden}
.id-cr{display:grid;grid-template-columns:repeat(4,64px);gap:6px;justify-content:center;margin:8px 0}.id-cr>*{height:64px;display:grid;place-items:center;font-size:1.9rem;font-weight:900;border-radius:12px;font-style:normal;font-family:inherit}.id-cr b{background:#fff4e6;border:3px solid #d9a066}.id-cr .ok{background:#d3f9d8;border-color:#2f9e44}.id-cr .e{background:#fff;border:3px dashed #adb5bd;color:#adb5bd;cursor:pointer}.id-cr .on{border:4px solid #e03131;color:#e03131}
@media (max-width:560px){.id-ord{grid-template-columns:1fr}.id-sc{height:220px;font-size:1.1rem}.id-4 i{width:58px;height:58px;font-size:1.9rem}.id-cap{font-size:1.08rem}}
@media (prefers-reduced-motion:reduce){.id-sc span{animation:none!important}}` },
    check(e) {
      const C = (window.PUPPY_ZY && window.PUPPY_ZY.C) || {};
      if (new Set(D.map(x => x.t)).size !== D.length) e.push('成語重複');
      D.forEach(x => { if (x.t.length !== 4 || x.z.length !== 4 || !CAT[x.c] || !x.m || x.e.split('＿＿').length !== 2 || x.e.includes(x.t)) e.push('資料 ' + x.t); x.z.forEach(z => { if (!C[z]) e.push('音 ' + x.t + z); }); if (/[+-]/.test(x.pn) === false && x.pn !== '') e.push('分類 ' + x.t); });
      STY.forEach(s => { if (!BY[s.t] || s.S.length !== 4 || !s.mo || s.q.length !== 4 || s.S.some(q => !BG[q[0]])) e.push('故事 ' + s.t); });
      CHAIN.forEach(c => c.forEach((t, i) => { if (!BY[t] || (i && c[i - 1][3] !== t[0])) e.push('接龍 ' + t); }));
      TYPO.forEach(t => { if (!BY[t[0]] || t[0][t[1]] === t[2]) e.push('錯字 ' + t[0]); });
      REL.forEach(r => { [r[0], r[2]].concat(r[3]).forEach(t => { if (!BY[t]) e.push('近反義 ' + t); }); });
      if (crosses().length < 12) e.push('填字題太少');
      for (let i = 0; i < 10; i++) D.forEach(x => [qMean, qUse, qGap, qZy].forEach(f => { const q = f(x); if (q.ch.length !== 4 || new Set(q.ch).size !== 4) e.push('出題 ' + x.t); }));
    }
  });
  Object.assign(api._t, { D, STY, CHAIN, TYPO, REL, crosses });
  window.PuppyZhIdiom = api;
})();
