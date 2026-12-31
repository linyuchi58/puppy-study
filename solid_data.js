// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 📦 柱體、錐體和球：題目（v3.154.0，約 5 年級）
// 題目文字、數字、圖都是自己做的，沒有用課本的句子和圖；數字每次重新出，會避開課本用過的數字。
// 每一課的 steps() 每次打開都重新出題。步驟的種類（k）：
//   do 動手做、pick 選一個、num 填數字、table 填表格、tap 點 3D 的面、count 點一點數一數、sort 分兩類、match 連連看、
//   fold 判斷能不能摺成盒子、spot 補一面、cut 自己剪開、slide 拉到對的位置。sc＝3D 場景（solid.js 的 stage 會擺好）。
(function () {
  'use strict';
  const S = window.PuppySolid3D, PI = Math.PI;
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const some = (a, n) => shuf(a).slice(0, n), N = S.NUM, GZ = ['甲', '乙', '丙', '丁', '戊', '己'];
  const BASE = '#ffd166', SIDE = '#8ecae6', HOT = '#ff8a5c', C2 = { base: BASE, side: SIDE };
  const nm = k => S.make(k).name, kP = n => 'prism' + n, kC = n => 'pyr' + n;
  const isC = k => /^(pyr|cone)/.test(k), isR = k => k === 'cyl' || k === 'cone', nOf = k => +k.replace(/\D/g, '');

  // ── 出題小幫手 ──  選擇題：第一個選項是正確答案，畫面上會打散
  const P = (q, opts, o) => Object.assign({ k: 'pick', q, opts, a: [0] }, o || {});
  const YN = (q, yes, o) => Object.assign({ k: 'pick', q, opts: ['對', '不對'], a: [yes ? 0 : 1], keep: 1 }, o || {});
  const NU = (q, f, o) => Object.assign({ k: 'num', q, f }, o || {});
  const DO = (q, o) => Object.assign({ k: 'do', q }, o || {});
  const TAP = (q, want, o) => Object.assign({ k: 'tap', q, want }, o || {});
  const fig = (k, o) => S.solidSvg(S.make(k), Object.assign({ baseFill: '#ffe3a0', fill: '#cfe6f7' }, o));
  const netFig = (k, w, o) => S.netSvg(S.defNet(S.make(k), w || 'row'), Object.assign({}, o));
  const sc = (k, o) => Object.assign({ s: k, colors: C2 }, o || {});

  // 正方體展開圖：隨機一種，方向也隨機
  function cubeCells(list) { let C = pick(list); if (C.cells) C = C.cells; const r = rnd(0, 3), f = rnd(0, 1); return C.map(([x, y]) => { let p = f ? [-x, y] : [x, y]; for (let i = 0; i < r; i++) p = [p[1], -p[0]]; return p; }); }
  const labelMap = net => { const o = {}, L = shuf(GZ); net.faces.forEach((f, i) => { o[f.id] = L[i]; }); return o; };
  const bb = f => { const x = f.poly.map(p => p[0]), y = f.poly.map(p => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  // 攤平時沒有疊在一起
  function flatOk(net) { const B = net.faces.map(bb); for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (Math.min(B[i][2], B[j][2]) - Math.max(B[i][0], B[j][0]) > 1e-3 && Math.min(B[i][3], B[j][3]) - Math.max(B[i][1], B[j][1]) > 1e-3) return false; return true; }
  // 長方體的隨機展開圖：從真的長方體剪，一定摺得回去
  function boxNet(dims) {
    const sol = S.box(...dims), ids = ['D', 'F', 'R', 'B', 'L', 'U'], opp = { D: 'U', U: 'D', F: 'B', B: 'F', L: 'R', R: 'L' };
    for (let t = 0; t < 200; t++) {
      const root = pick(ids), par = {}, seen = [root];
      while (seen.length < 6) { const id = pick(ids.filter(i => !seen.includes(i))), c = seen.filter(i => i !== opp[id]); if (!c.length) continue; par[id] = pick(c); seen.push(id); }
      const net = S.makeNet(sol, par, root); if (flatOk(net)) return net;
    }
    return S.defNet(sol, 'row');
  }
  // 摺不成長方體的圖：把好的展開圖搬走一面
  function badBox(dims) {
    for (let t = 0; t < 400; t++) {
      const R = boxNet(dims).faces.map(f => { const [a, b, c, d] = bb(f); return [a, b, c - a, d - b]; });
      const i = rnd(0, 5), r = R[i], b = R[pick([0, 1, 2, 3, 4, 5].filter(k => k !== i))], sw = rnd(0, 1), w = sw ? r[3] : r[2], h = sw ? r[2] : r[3], d = rnd(0, 3);
      if (d < 2 ? Math.abs(h - b[3]) > 1e-6 : Math.abs(w - b[2]) > 1e-6) continue;   // 接的那條邊要一樣長，看起來才像
      const Q = R.slice(); Q[i] = d === 0 ? [b[0] + b[2], b[1], w, h] : d === 1 ? [b[0] - w, b[1], w, h] : d === 2 ? [b[0], b[1] + b[3], w, h] : [b[0], b[1] - h, w, h];
      try { const m = S.rectNet(Q); if (flatOk(m) && !S.closes(m)) return m; } catch (e) { /* 再找 */ }
    }
    throw new Error('出不了題');
  }
  const DIMS = [[2.4, 1.6, 1], [2, 1.4, 0.8], [2.6, 1.2, 1.6], [1.8, 1.8, 0.9]];
  const relIds = (net, a, t) => net.faces.map(f => f.id).filter(b => { if (b === a) return false; const r = S.rel(net, a, b); return t === 'perp' ? r.perp : t === 'par' ? r.par : r.adj; });
  // 看起來「有點像」的錯圖：排除一長條這種一看就知道的
  const near2 = C => { const x = Math.max(...C.map(c => c[0])), y = Math.max(...C.map(c => c[1])); return x + y <= 5 && x + y >= 4; };
  const cnt = (k, w) => { const n = nOf(k), c = isC(k); return { V: c ? n + 1 : 2 * n, F: c ? n + 1 : n + 2, E: c ? 2 * n : 3 * n }[w]; };

  const SEC = [['s1', '一、分類和名字', '柱體、錐體怎麼分？怎麼取名字？'], ['s2', '二、數一數', '頂點、面、邊各有幾個？有什麼規律？'], ['s3', '三、面和面的關係', '哪些面互相垂直？哪些面互相平行？'], ['s4', '四、展開圖', '剪開、攤平、摺回去，找對面和相鄰的面'], ['s5', '五、球', '切開看看，認識球心、直徑和半徑'], ['s6', '六、綜合練習', '全部學完，來試試看！']];
  const LES = [], les = (id, sec, icon, name, pg, steps) => LES.push({ id, sec, icon, name, pg, steps });
  const LIFE = [['飲料罐', 'cyl'], ['冰淇淋脆皮', 'cone'], ['帳篷', 'pyr4'], ['餅乾盒', 'box:2x1.3x1.6'], ['六角形的筆筒', 'prism6'], ['城堡的尖屋頂', 'pyr6'], ['蠟燭', 'cyl'], ['交通錐的尖帽子', 'cone'], ['三角形的蛋糕盒', 'prism3'], ['五角形的禮物盒', 'prism5'], ['金字塔模型', 'pyr4'], ['骰子', 'cube']];

  // ══════════ 一、分類和名字 ══════════
  const ORG = { colors: { all: '#ffd9a0' } }, PLAIN = { colors: { all: '#cfe6f7' } }, SIDEON = { colors: { base: '#eef2f5', side: BASE } };
  les('w1', 's1', '🧊', '暖身：正方體有什麼', 'p138～139', () => [
    DO('用滑鼠（或手指）<b>拖一拖</b>這個正方體，每一邊都看一看。滾輪或兩根手指可以拉近、拉遠。', { sc: sc('cube', ORG), need: V => V.moved > 220, todo: '把正方體轉一大圈' }),
    { k: 'count', q: '數一數正方體的<b>頂點</b>（尖尖的角）。在頂點上點一下，數過的會變紅色。', part: 'V', sc: sc('cube', Object.assign({ glass: 1 }, ORG)), hint: '躲在後面的頂點，把正方體轉過來就點得到。' },
    { k: 'count', q: '再數一數<b>邊</b>（直直的線），一條一條點。', part: 'E', sc: sc('cube', Object.assign({ glass: 1 }, ORG)), hint: '上面一圈、下面一圈、中間直直的，分三次數才不會漏。' },
    { k: 'count', q: '最後數一數有幾個<b>面</b>，要轉到後面和下面喔！', part: 'F', sc: sc('cube', ORG), hint: '按「底下看」，下面也有一個面。' },
    P('三隻小狗說的話，哪一隻說對了？', ['正方體有 6 個面、8 個頂點、12 條邊', '正方體有 8 個面、6 個頂點、12 條邊', '正方體有 6 個面、12 個頂點、8 條邊'], { hint: '你剛剛點過：頂點 8 個、邊 12 條、面 6 個。' }),
    P('長方體的面、頂點、邊的個數，和正方體比起來怎麼樣？', ['完全一樣多', '長方體的面比較多', '長方體的邊比較多'], { sc: sc('box:2.4x1.5x1.3', { glass: 1 }), hint: '長方體只是拉長了，角和邊沒有變多。' })
  ]);
  les('a1', 's1', '🗂️', '生活裡的形體分兩類', 'p140～141', () => {
    const A = [...some(LIFE.filter(x => !isC(x[1])), 3), ...some(LIFE.filter(x => isC(x[1])), 3)], B = some(['prism3', 'prism5', 'prism6', 'box:2x1.3x1.6'], 3).concat('cyl'), D = some(['pyr3', 'pyr4', 'pyr5', 'pyr6'], 3).concat('cone');
    const it = (a, f) => shuf(a).map(([t, k]) => ({ t, h: fig(k, { solid: !!t, w: 120, h: 100 }), a: f(k) ? 1 : 0 }));
    return [
      DO('這兩個形體都有<b>平平的底</b>，站得很穩。轉轉看，它們的<b>上面</b>有什麼不一樣？', { sc: { two: ['prism5', 'pyr5'] }, need: V => V.moved > 150, todo: '轉一轉，看看上面', after: '左邊像一根柱子，上下一樣大；右邊越往上越小，變成尖尖的一點。' }),
      { k: 'sort', q: '把東西分成兩類：<b>像柱子</b>的（上下一樣大），還是<b>有尖尖頂</b>的？', bins: ['像柱子', '尖尖頂'], items: it(A, isC), hint: '看上面：是平平的一個面，還是尖尖的一點？' },
      P('在數學上，<b>像柱子</b>、上下兩個面一樣大的，叫做什麼？', ['柱體', '錐體', '球'], { hint: '像「柱」子的形「體」。', after: '像柱子的叫<b>柱體</b>；有一個尖尖頂的叫<b>錐體</b>。' }),
      { k: 'sort', q: '柱體還可以再分：底面是<b>多邊形</b>的叫<b>角柱</b>，底面是<b>圓形</b>的叫<b>圓柱</b>。', bins: ['角柱', '圓柱'], items: it(B.map(k => ['', k]), isR), hint: '看底面有沒有角。' },
      { k: 'sort', q: '錐體也一樣：底面是<b>多邊形</b>的叫<b>角錐</b>，底面是<b>圓形</b>的叫<b>圓錐</b>。', bins: ['角錐', '圓錐'], items: it(D.map(k => ['', k]), isR), hint: '看底面有沒有角。' }
    ];
  });
  const others = (n, w) => [N[n === 3 ? 5 : n - 1] + w, N[n + 1] + w];
  const nameQ = (k, lie) => { const n = nOf(k), c = isC(k), w = c ? '角錐' : '角柱'; return P('這個形體<b>躺下來</b>了，它叫做什麼？（可以轉轉看）', [N[n] + w, others(n, w)[0], N[n] + (c ? '角柱' : '角錐')], { sc: sc(k, { lie, glass: 1 }), hint: c ? '有一個尖尖頂的是角錐；再看底面有幾條邊。' : '先找到兩個一模一樣、互相平行的面，那才是底面；再數底面有幾條邊。' }); };
  les('a2', 's1', '🏛️', '認識角柱', 'p142', () => {
    const n = pick([5, 6]), m = some([3, 4, 5, 6, 7, 8], 3), l = pick([3, 5, 6]);
    return [
      DO('這是一個角柱。拉滑桿，把<b>上面的面拿下來</b>，和下面的面比一比。', { sc: { base2: kP(n) }, need: (V, c) => c.sl > 0.95, todo: '把上面的面拉到最下面', after: '剛剛好疊在一起！上下兩個面<b>大小一樣、形狀也一樣</b>（全等），叫做<b>底面</b>。' }),
      TAP('請點出這個角柱的<b>兩個底面</b>，再按「確定」。', 'base', { sc: sc(kP(n), PLAIN), hint: '底面有兩個，一個在上面、一個在下面。下面那個要轉到底下才看得到。' }),
      P('底面旁邊圍一圈的面叫做<b>側面</b>。角柱的側面是什麼形狀？', ['長方形', '三角形', '圓形'], { sc: sc(kP(n), SIDEON), hint: '按「前面看」，看看其中一個側面，它有四個直角。' }),
      ...m.map(k => P('數一數底面有幾條邊，就知道名字！這是什麼角柱？', [N[k] + '角柱'].concat(others(k, '角柱')), { sc: sc(kP(k), { glass: 1 }), hint: '按「上面看」，數一數底面有幾條邊：底面是幾邊形，就叫幾角柱。' })),
      nameQ(kP(l), 0.7),
      DO(`說說看：你怎麼知道剛剛那個是${N[l]}角柱？講給旁邊的人（或汪汪）聽。`, { after: `因為它有<b>兩個全等的${N[l]}邊形底面</b>，旁邊都是長方形。放倒了也還是${N[l]}角柱！` })
    ];
  });
  les('a3', 's1', '⛺', '認識角錐', 'p143', () => {
    const n = pick([5, 6]), m = some([3, 4, 5, 6, 7, 8], 3), l = pick([4, 6]);
    return [
      DO('這是一個角錐。轉到<b>底下</b>看一看，再轉到<b>上面</b>看一看。', { sc: sc(kC(n)), need: V => (V.lo = Math.min(V.lo || 0, V.pitch)) < -25 && (V.hi = Math.max(V.hi || 0, V.pitch)) > 60, todo: '看過底下和上面（可以按「底下看」「上面看」）', after: '底下是一個多邊形，上面是尖尖的一點。' }),
      TAP('請點出這個角錐的<b>底面</b>。', 'base', { sc: sc(kC(n), PLAIN), hint: '角錐只有一個底面，在尖尖頂的對面。' }),
      P('角錐的<b>側面</b>是什麼形狀？', ['三角形', '長方形', '圓形'], { sc: sc(kC(n), SIDEON), hint: '每個側面都往上縮成一個點。' }),
      P('角錐有幾個底面？', ['1 個', '2 個', '沒有底面'], { hint: '上面是尖尖的一點，不是面。' }),
      ...m.map(k => P('這是什麼角錐？', [N[k] + '角錐'].concat(others(k, '角錐')), { sc: sc(kC(k), { glass: 1 }), hint: '按「底下看」，數一數底面有幾條邊。' })),
      nameQ(kC(l), 0.5)
    ];
  });
  les('a4', 's1', '🥫', '圓柱和圓錐', 'p144', () => [
    TAP('請點出圓柱的<b>底面</b>（全部都要點到）。', 'base', { sc: sc('cyl', PLAIN), hint: '圓柱有兩個底面，一個在上、一個在下。' }),
    P('圓柱的兩個底面怎麼樣？', ['是一樣大的圓形', '是不一樣大的圓形', '是一樣大的正方形'], { sc: { base2: 'cyl' }, hint: '拉一拉滑桿，把上面的圓拿下來比一比。' }),
    P('看一看圓柱的旁邊（側面），它是平平的還是彎彎的？', ['彎彎的，叫做曲面', '平平的，是長方形', '有很多個小平面'], { sc: sc('cyl', SIDEON), hint: '轉一轉，旁邊沒有任何角。' }),
    P('圓錐有幾個底面、幾個尖尖的頂點？', ['1 個底面、1 個頂點', '2 個底面、1 個頂點', '1 個底面、沒有頂點'], { sc: sc('cone', { glass: 1 }), hint: '尖尖的那一點就是頂點，底面在另外一邊。' }),
    P('圓錐的側面是什麼面？', ['曲面（彎彎的）', '三角形的平面', '長方形的平面'], { sc: sc('cone', { lie: 0.6 }), hint: '用手順著旁邊摸一圈，會是彎彎的。' }),
    YN('「圓柱和圓錐的側面都是曲面。」這句話對嗎？', true, { hint: '兩個的旁邊都彎彎的。' })
  ]);
  les('a5', 's1', '🏷️', '名字連連看、部位名稱', 'p144、p157', () => {
    const K = shuf([kP(pick([3, 4])), kP(pick([5, 7])), kC(pick([3, 5])), kC(pick([4, 6])), 'cyl', 'cone']);
    const part = (k, w) => { const T = { base: ['底面', { f: 'D' }], side: ['側面', { f: isR(k) ? 's3' : 's1' }], apex: ['頂點', { v: 'top' }], edge: ['邊', { e: 1 }], vert: ['頂點', { v: 0 }] }[w]; return P(`看紅色問號指的地方。這是${nm(k)}的哪一部分？`, [T[0]].concat(['底面', '側面', '頂點', '邊'].filter(x => x !== T[0] && (!isR(k) || x !== '邊'))), { sc: sc(k, { glass: 1, mark: T[1] }), hint: { base: '平平的底，角錐和圓錐只有一個。', side: '圍在旁邊一圈的面。', apex: '尖尖的那一點。', vert: '邊和邊碰在一起的地方。', edge: '兩個面碰在一起的那條線。' }[w] }); };
    return [
      { k: 'match', q: '把形體和名字連起來：先點一個圖，再點它的名字。', L: K.map(k => fig(k, { w: 110, h: 100 })), R: K.map(nm), hint: '先看有沒有尖尖頂（錐），再看底面有幾條邊。' },
      part('cone', pick(['base', 'side', 'apex'])), part(kP(6), 'side'), part(kP(6), pick(['edge', 'vert'])), part(kC(5), 'apex'), part(kC(5), pick(['base', 'side', 'edge']))
    ];
  });

  // ══════════ 二、數一數 ══════════
  const ROW = [['底面形狀', 'S'], ['頂點（個）', 'V'], ['面（個）', 'F'], ['邊（條）', 'E']];
  const tab = (Ks, q, hint) => ({ k: 'table', q, head: Ks.map(k => ({ h: fig(k, { w: 90, h: 80 }), t: nm(k) })), rows: ROW.map(([t, w]) => ({ t, a: Ks.map(k => w === 'S' ? nOf(k) : cnt(k, w)), sh: w === 'S' })), hint });
  function countLesson(c) {
    const K = c ? kC : kP, a = pick([3, 5]), T = c ? [4, 5, 7, 8] : [3, 5, 7, 8], g = () => sc(K(a), { glass: 1 });
    return [
      { k: 'count', q: `這是${nm(K(a))}。點一點，數出全部的<b>頂點</b>。`, part: 'V', sc: g(), hint: c ? '別忘了最上面尖尖的那一個！' : '上面一圈、下面一圈。' },
      { k: 'count', q: '再點一點，數出全部的<b>邊</b>。', part: 'E', sc: g(), hint: c ? '底面一圈，再加上往尖尖頂的那幾條。' : '上面一圈、下面一圈、旁邊直直的。' },
      { k: 'count', q: '最後數出全部的<b>面</b>（底面也要算）。', part: 'F', sc: sc(K(a)), hint: '轉到底下看看，有沒有漏掉？' },
      tab(T.map(K), '換你把表格填完。先看底面有幾條邊，再想頂點、面、邊。', c ? '頂點＝底面一圈＋上面 1 個；面＝側面＋底面 1 個；邊＝底面一圈＋往上的邊。' : '頂點＝上面一圈＋下面一圈；面＝側面＋2 個底面；邊＝上一圈＋下一圈＋直直的。')
    ];
  }
  function ruleLesson(c) {
    const K = c ? kC : kP, w = c ? '角錐' : '角柱', S1 = some(c ? [5, 7, 8, 9] : [4, 5, 7, 8, 9], 2), r = c ? rnd(6, 9) : pick([7, 8, 9]), r2 = pick(c ? [8, 10, 11] : [4, 10, 11]);
    const rule = c ? { V: ['底面的頂點數 ＋ 1', '底面的頂點數 × 2', '底面的頂點數 ＋ 2'], F: ['底面的邊數 ＋ 1', '底面的邊數 ＋ 2', '底面的邊數 × 2'], E: ['底面的邊數 × 2', '底面的邊數 × 3', '底面的邊數 ＋ 1'] } : { V: ['底面的頂點數 × 2', '底面的頂點數 ＋ 2', '底面的頂點數 × 3'], F: ['底面的邊數 ＋ 2', '底面的邊數 × 2', '底面的邊數 ＋ 1'], E: ['底面的邊數 × 3', '底面的邊數 × 2', '底面的邊數 ＋ 3'] };
    const why = c ? { V: '頂點：底面一圈，再加上面尖尖的 1 個。', F: '面：底面每一條邊都接一個側面，再加 1 個底面。', E: '邊：底面一圈，再加一樣多條往尖頂的邊。' } : { V: '頂點：上面一圈、下面一圈，所以是 2 倍。', F: '面：底面每一條邊都接一個側面，再加上下 2 個底面。', E: '邊：上面一圈、下面一圈、直直的一圈，所以是 3 倍。' };
    const f3 = n => [{ l: '面', a: cnt(K(n), 'F'), u: '個' }, { l: '頂點', a: cnt(K(n), 'V'), u: '個' }, { l: '邊', a: cnt(K(n), 'E'), u: '條' }], all = `${why.F}<br>${why.V}<br>${why.E}`;
    return [
      DO('拉滑桿，讓底面從三邊形變到八邊形，看看<b>頂點、面、邊</b>的個數怎麼變。', { sc: { grow: c ? 'pyr' : 'prism' }, need: (V, x) => x.seen && x.seen.size >= 5, todo: '至少看 5 種不同的形體', after: '有發現規律嗎？下面考考你！' }),
      P(`${w}的<b>頂點</b>個數怎麼算最快？`, rule.V, { hint: why.V }), P(`${w}的<b>面</b>有幾個，怎麼算？`, rule.F, { hint: why.F }), P(`${w}的<b>邊</b>有幾條，怎麼算？`, rule.E, { hint: why.E }),
      NU(`有一個${w}，底面是<b>${N[S1[0]]}邊形</b>。它有：`, f3(S1[0]), { noV: 1, hint: all }),
      NU(`有一個<b>${N[S1[1]]}${w}</b>。它有：`, [{ l: '底面的邊', a: S1[1], u: '條' }].concat(f3(S1[1])), { noV: 1, hint: all }),
      c ? NU(`倒過來想：有一個角錐，全部有 <b>${2 * r}</b> 條邊。`, [{ l: '底面是', a: r, u: '邊形（就是幾角錐）' }, { l: '頂點', a: r + 1, u: '個' }, { l: '面', a: r + 1, u: '個' }], { noV: 1, hint: `邊＝底面的邊 × 2，所以 ${2 * r} ÷ 2＝底面有幾條邊。` }) : NU(`倒過來想：有一個角柱，全部有 <b>${2 * r}</b> 個頂點。`, [{ l: '底面是', a: r, u: '邊形（就是幾角柱）' }, { l: '面', a: r + 2, u: '個' }, { l: '邊', a: 3 * r, u: '條' }], { noV: 1, hint: `頂點＝底面的頂點 × 2，所以 ${2 * r} ÷ 2＝底面有幾個頂點。` }),
      NU(`再一題：有一個${w}，全部有 <b>${cnt(K(r2), 'F')}</b> 個面。底面是幾邊形？`, [{ l: '底面是', a: r2, u: '邊形' }], { noV: 1, hint: why.F })
    ];
  }
  les('b1', 's2', '🔢', '點一點，數角柱', 'p145', () => countLesson(false));
  les('b2', 's2', '📏', '角柱的規律', 'p145', () => ruleLesson(false));
  les('b3', 's2', '🔢', '點一點，數角錐', 'p146', () => countLesson(true));
  les('b4', 's2', '📏', '角錐的規律', 'p146', () => ruleLesson(true));

  // ══════════ 三、面和面的關係 ══════════
  // 長方體頂點用 K L M N（上）、P Q R S（下），和課本的字母不同
  const VN = { K: [-1, -1, 1], L: [1, -1, 1], M: [1, 1, 1], N: [-1, 1, 1], P: [-1, -1, 0], Q: [1, -1, 0], R: [1, 1, 0], S: [-1, 1, 0] }, FN = { F: 'KLQP', B: 'NMRS', L: 'KNSP', R: 'LMRQ', U: 'KLMN', D: 'PQRS' };
  const OP = { F: 'B', B: 'F', L: 'R', R: 'L', U: 'D', D: 'U' }, PALE = '#e3edf5', Fs = Object.keys(FN);
  const named = b => sc('box:2.6x1.6x1.2', { glass: 1, names: 1, w: 'star', colors: { all: PALE, [b]: BASE } });
  les('c1', 's3', '📐', '相鄰的面互相垂直', 'p147', () => {
    const a = pick(['F', 'R', 'U']), b = pick(['U', 'R', 'F']), cu = S.defNet(S.make('cube'), 'star');
    return [
      P('在正方形裡，<b>碰在一起</b>的兩條邊（紅色和藍色）有什麼關係？', ['互相垂直（夾直角）', '互相平行', '沒有關係'], { pic: '<svg class="so-svg" viewBox="0 0 150 120" role="img" aria-label="正方形，下面的邊是紅色，右邊的邊是藍色"><path d="M35 15H115M35 15V105" stroke="#adb5bd" stroke-width="3"/><path d="M35 105H115" stroke="#e03131" stroke-width="6"/><path d="M115 15V105" stroke="#1971c2" stroke-width="6"/></svg>', hint: '正方形的四個角都是直角。' }),
      DO('正方體的兩個面如果<b>共用一條邊</b>，就叫<b>相鄰</b>的面。點任何一個面，和它相鄰的面會變成藍色。', { sc: sc('cube', { colors: { all: PALE }, explore: 'adj' }), need: (V, c) => (c.n || 0) >= 3, todo: '點 3 個不同的面看看', after: '不管點哪一面，相鄰的面都有 <b>4 個</b>，而且都互相<b>垂直</b>。' }),
      TAP('黃色的是<b>甲面</b>。把所有和甲面<b>互相垂直</b>的面都點出來。', relIds(cu, a, 'perp'), { sc: sc('cube', { colors: { all: PALE, [a]: BASE }, labels: { [a]: '甲' }, w: 'star' }), hint: '和甲面共用一條邊的面，都和甲面垂直，一共有 4 個。' }),
      P('長方體的面可以用頂點的字母來叫名字。黃色的面是哪一個面？', ['面 ' + FN[b], '面 ' + FN[OP[b]], '面 ' + FN[b === 'F' || b === 'B' ? 'R' : 'F']], { sc: named(b), hint: '看黃色的面有哪四個角，把四個字母照順序唸出來。' }),
      P(`哪一個面和面 ${FN[b]}（黃色）<b>不是</b>互相垂直？`, ['面 ' + FN[OP[b]]].concat(some(Fs.filter(x => x !== b && x !== OP[b]), 3).map(x => '面 ' + FN[x])), { sc: named(b), hint: '相鄰的面都垂直。找那個沒有和它碰在一起的面。' }),
      YN('「長方體裡，相鄰的兩個面都互相垂直。」對嗎？', true, { sc: named(b), hint: '共用一條邊的兩個面，像牆壁和地板一樣。' })
    ];
  });
  les('c2', 's3', '🧱', '用正方體檢查垂直', 'p147', () => [
    DO('正方體相鄰的面一定垂直，所以可以拿來當<b>檢查工具</b>。拉滑桿讓紫色板子慢慢倒，看看板子和正方體中間有沒有<b>空隙</b>。', { sc: { wall: 75 }, need: (V, c) => c.lo && c.hi && c.mid, todo: '往內倒、往外倒、剛好貼緊，三種都試試看', after: '只有剛好貼緊的時候，板子和地面才是互相垂直。' }),
    { k: 'slide', q: '把板子調到和地面<b>互相垂直</b>（正方體要剛好貼緊，沒有空隙），再按確定。', sc: { wall: pick([68, 116]) }, ok: v => Math.abs(v - 90) <= 1, hint: '慢慢拉，看到「剛好貼緊」就對了。' },
    P('這塊板子和地面互相垂直嗎？', ['沒有垂直，因為有空隙', '有垂直，因為碰到正方體了', '有垂直，因為板子站得起來'], { sc: { wall: pick([66, 72, 110, 116]), fix: 1 }, hint: '按「前面看」，板子和正方體中間是不是有空空的地方？' }),
    P('想檢查教室的牆壁和地板有沒有垂直，可以怎麼做？', ['把一個方方的盒子推到牆邊，看有沒有貼緊', '用手推推看牆壁', '量一量牆壁有多高'], { hint: '用一定會「互相垂直」的東西去比一比。' })
  ]);
  les('c3', 's3', '🪜', '相對的面互相平行', 'p148', () => {
    const a = pick(['F', 'R', 'U']), b = pick(['F', 'R', 'U']);
    const J = shuf([['L', 'R', 1], ['F', 'D', 0], ['U', 'D', 1], ['L', 'F', 0], ['B', 'F', 1], ['R', 'U', 0]]).slice(0, 4);
    return [
      DO('正方體裡，<b>沒有碰在一起</b>、面對面的兩個面，叫<b>相對</b>的面。點任何一面，它的對面會一起變黃色。', { sc: sc('cube', { colors: { all: PALE }, explore: 'opp', glass: 1 }), need: (V, c) => (c.n || 0) >= 3, todo: '點 3 個不同的面看看', after: '相對的兩個面，每個地方都一樣遠，不會碰在一起，所以互相<b>平行</b>。' }),
      TAP('黃色的是甲面。點出和甲面<b>互相平行</b>的面。', [OP[a]], { sc: sc('cube', { w: 'star', colors: { all: PALE, [a]: BASE }, labels: { [a]: '甲' } }), hint: '轉到甲面的另外一邊看看。' }),
      P(`長方體裡，和面 ${FN[b]}（黃色）互相平行的是哪一面？`, ['面 ' + FN[OP[b]]].concat(some(Fs.filter(x => x !== b && x !== OP[b]), 2).map(x => '面 ' + FN[x])), { sc: named(b), hint: '找四個字母都和它不一樣的面。' }),
      P('長方體裡，互相平行的面一共有幾組？', ['3 組', '6 組', '2 組'], { sc: named(b), hint: '上下一組、前後一組、左右一組。' }),
      { k: 'pick', q: '這是一個書櫃。<b>甲</b>和<b>乙</b>兩片隔板有什麼關係？', opts: ['互相平行', '互相垂直'], a: [0], keep: 1, sc: { shelf: ['h0', 'h1'] }, hint: '兩片都平平的，一片在上、一片在下，像長方體相對的面。' },
      { k: 'pick', q: '換一組：<b>甲</b>和<b>乙</b>兩片板子有什麼關係？', opts: ['互相平行', '互相垂直'], a: [1], keep: 1, sc: { shelf: ['h1', 'v0'] }, hint: '一片平平的、一片直直的，碰在一起夾直角。' },
      ...J.map(([x, y, p]) => ({ k: 'pick', q: '兩個橘色的面有什麼關係？', opts: ['互相平行', '互相垂直'], a: [p ? 0 : 1], keep: 1, rel: [x, y], sc: sc(pick(['box:2.4x1.5x1.4', 'cube', 'box:1.4x2.4x1.4']), { glass: 1, w: 'star', colors: { all: PALE, [x]: HOT, [y]: HOT } }), hint: '有共用一條邊就是相鄰（垂直）；沒有碰在一起就是相對（平行）。' }))
    ];
  });
  les('c4', 's3', '🔍', '柱體、錐體的底面和側面', 'p149', () => {
    const n = pick([5, 6]), m = pick([5, 6]);
    return [
      DO(`把綠色的盒子推過去，貼著${nm(kP(n))}的側面。兩個都放在桌上，<b>貼得緊嗎</b>？`, { sc: { push: kP(n) }, need: (V, c) => c.sl > 0.98, todo: '把盒子推到底，從旁邊看', after: '完全貼緊，沒有空隙，所以角柱的<b>側面和底面互相垂直</b>。' }),
      P('角柱的兩個底面有什麼關係？', ['互相平行', '互相垂直', '沒有平行也沒有垂直'], { sc: sc(kP(n), { glass: 1 }), hint: '上面的底面和下面的底面，每個地方都一樣高。' }),
      DO(`換成${nm(kC(m))}。把盒子推過去，貼得緊嗎？`, { sc: { push: kC(m) }, need: (V, c) => c.sl > 0.98, todo: '把盒子推到底，從旁邊看', after: '上面有空隙！角錐的側面是<b>斜斜的</b>，和底面<b>沒有垂直</b>。' }),
      { k: 'sort', q: '哪些形體的<b>底面和側面互相垂直</b>？', bins: ['有垂直', '沒有垂直'], items: shuf(['prism3', 'prism6', 'cyl', 'pyr4', 'pyr6', 'cone']).map(k => ({ t: nm(k), h: fig(k, { w: 120, h: 100 }), a: isC(k) ? 1 : 0 })), hint: '側面是直直站起來的，還是斜斜的？' },
      P('哪一句話是對的？', ['柱體的底面和側面互相垂直，兩個底面互相平行', '錐體的底面和側面互相垂直', '柱體的兩個底面互相垂直'], { hint: '想想剛剛推盒子的結果。' })
    ];
  });

  // ══════════ 四、展開圖 ══════════
  const FCOL = { D: '#ffd166', U: '#ffd166', F: '#8ecae6', B: '#8ecae6', L: '#f4a6b7', R: '#f4a6b7' };
  const opened = (V, c) => c.wasOpen, quizNet = (net, L, a, all) => ({ net, labels: L, fold: 1, open: 1, top: 1, lock: 1, colors: Object.assign({ all: all || PALE }, a ? { [a]: BASE } : {}) });
  les('d1', 's4', '✂️', '把正方體剪開', 'p150', () => [
    DO('按「<b>慢慢展開</b>」，看盒子怎麼打開、平放在桌上。展開的時候也可以一邊轉著看。', { sc: sc('cube', Object.assign({ fold: 1 }, ORG)), need: opened, todo: '把盒子完全展開', after: '攤平以後的圖，叫做正方體的<b>展開圖</b>。' }),
    DO('現在自己拉滑桿，把它<b>摺回去</b>變成盒子，再打開一次。', { sc: sc('cube', Object.assign({ fold: 1, open: 1 }, ORG)), need: (V, c) => c.wasShut && c.reopen, todo: '摺回盒子，再展開' }),
    { k: 'cut', q: '換你當剪刀手！點盒子的邊<b>把它剪開</b>，剪到可以攤平，但 6 個面要<b>連在一起</b>。', sc: { cut: 1 }, hint: '剪開的邊會變紅色。轉一轉，後面和下面的邊也可以剪。剪錯了再點一次就黏回去。' },
    P('正方體有 12 條邊。你剛剛要剪開幾條，才能攤平又不會散掉？', ['7 條', '6 條', '12 條'], { hint: '6 個面要連在一起，中間要留 5 條邊沒有剪。12 − 5＝？' }),
    P('同一個正方體，換不同的剪法，攤平的圖會一樣嗎？', ['不一定，有很多種樣子', '一定都一樣'], { hint: '剪不同的邊，連在一起的樣子就不同。' })
  ]);
  les('d2', 's4', '🧩', '哪些可以摺成正方體', 'p150', () => {
    const H = S.hexominoes(), used = new Set(), Q = [];
    shuf([1, 1, 1, 0, 0, 0]).forEach(y => { let c, k; do { c = cubeCells(y ? H.yes : H.no.filter(x => near2(x.cells))); k = H.key(c); } while (used.has(k)); used.add(k); Q.push({ k: 'fold', q: '先想一想：這張圖<b>可以摺成正方體</b>嗎？選好以後會摺給你看。', cells: c, a: y, hint: '選一面當底，想像旁邊的面立起來。有沒有兩面會跑到同一個地方？' }); });
    return [
      DO('正方體的展開圖一共有 <b>11 種</b>。點下面的小圖，看它們怎麼摺成盒子。', { sc: { eleven: 1 }, need: (V, c) => c.seen && c.seen.size >= 4, todo: '至少摺 4 種不同的展開圖' }), ...Q,
      P('一張圖有 6 個連在一起的正方形，就一定可以摺成正方體嗎？', ['不一定，有的會重疊、會缺一面', '一定可以'], { hint: '想想剛剛摺不起來的那幾張。' })
    ];
  });
  les('d3', 's4', '🎯', '找對面、找相鄰的面', 'p150～151', () => {
    const q = t => { const net = S.cellNet(cubeCells(S.CUBE11), 1), L = labelMap(net), a = pick(net.faces).id, w = t === 'opp' ? [S.opposite(net, a)] : relIds(net, a, 'adj'); return TAP(t === 'opp' ? `摺成正方體以後，<b>「${L[a]}」的對面</b>是哪一面？先想，再點。` : `摺成正方體以後，把和<b>「${L[a]}」相鄰</b>的面都點出來。`, w, { sc: quizNet(net, L, a), hint: t === 'opp' ? '小祕訣：在同一排，中間<b>隔一個</b>的就是對面。轉彎的圖要想像摺起來。' : '六個面裡，扣掉自己和對面，剩下 4 個都相鄰。先找出對面就快了！' }); };
    return [
      DO('一樣顏色的兩面，就是<b>相對</b>的面。慢慢展開再摺回去，看它們在圖上是怎麼排的。', { sc: sc('cube', { fold: 1, w: 'row', colors: FCOL }), need: opened, todo: '展開到底，看看同顏色的面' }),
      P('在展開圖上，同一排的時候，相對的兩面中間隔著幾個面？', ['隔 1 個面', '緊緊連在一起', '隔 3 個面'], { sc: sc('cube', { fold: 1, w: 'row', open: 1, top: 1, colors: FCOL }), hint: '看同顏色的兩面：中間夾著一個別的顏色。' }),
      q('opp'), q('opp'), q('opp'), q('adj'), q('adj')
    ];
  });
  les('d4', 's4', '📦', '長方體的展開圖', 'p151', () => {
    const d = pick(DIMS.slice(0, 3)), k = 'box:' + d.join('x'), PU = '#d9c8f0';
    return [
      DO('長方體的盒子也可以剪開。按「慢慢展開」看看，再試試「<b>一面一面</b>」的展開方式。', { sc: sc(k, { fold: 1, w: 'row', colors: { all: PU } }), need: opened, todo: '完全展開一次' }),
      DO('在展開圖上點一面，它的<b>對面</b>會變成一樣的顏色。三組對面都找出來。', { sc: sc(k, { fold: 1, open: 1, top: 1, w: 'row', colors: { all: PALE }, explore: 'opp', keep: 1 }), need: (V, c) => c.pairs && c.pairs.size >= 3, todo: '找出 3 組對面', after: '長方體相對的兩面<b>一樣大</b>，而且在展開圖上不會連在一起。' }),
      P('長方體相對的兩個面，大小怎麼樣？', ['一樣大', '不一樣大', '一個是另一個的兩倍'], { sc: sc(k, { fold: 1, w: 'row', colors: FCOL }), hint: '把盒子展開、摺回去，看看同顏色的兩面。' }),
      DO('同一個盒子，<b>剪法不同</b>，展開圖也不同。按「換一種剪法」看看。', { sc: sc(k, { fold: 1, open: 1, top: 1, reshuf: d, colors: { all: PU } }), need: (V, c) => (c.n || 0) >= 3, todo: '換 3 種剪法', after: '樣子不同，摺回去都是同一個盒子！' })
    ];
  });
  les('d5', 's4', '🔎', '長方體展開圖：判斷和找對面', 'p151', () => {
    const J = shuf([1, 1, 0, 0]).map(y => { const d = pick(DIMS); return { k: 'fold', q: '這張圖<b>可以摺成長方體</b>嗎？先想再選，選好會摺給你看。', net: y ? boxNet(d) : badBox(d), a: y, box: 1, hint: '一樣大的面要有兩個，而且不能連在一起。再想想邊的長度接不接得起來。' }; });
    const q = () => { const net = boxNet(pick(DIMS)), L = labelMap(net), a = pick(net.faces).id; return TAP(`摺回長方體以後，<b>「${L[a]}」的對面</b>是哪一面？`, [S.opposite(net, a)], { sc: quizNet(net, L, a), hint: '對面一定一樣大，而且不會連在一起。' }); };
    return [...J, q(), q(), q()];
  });
  les('d6', 's4', '🎪', '角柱、角錐的展開圖', 'p152', () => {
    const a = pick([5, 6]), b = pick([5, 6]), Q = shuf(some(['prism3', 'prism4', 'prism5', 'prism7'], 2).concat(some(['pyr3', 'pyr4', 'pyr5', 'pyr7'], 2)));
    const nq = (k, w) => { const n = nOf(k), W = isC(k) ? '角錐' : '角柱'; return P('這是什麼形體的展開圖？先想再選，答完可以摺摺看。', [nm(k), N[n] + (isC(k) ? '角柱' : '角錐')].concat(others(n, W)[0]), { sc: sc(k, { fold: 1, open: 1, top: 1, w, lock: 1, colors: { all: '#cdeac0' } }), hint: '有兩個一樣的多邊形，旁邊都是長方形 → 角柱；旁邊都是三角形 → 角錐。再數底面有幾條邊。' }); };
    return [
      DO(`把${nm(kP(a))}慢慢展開。黃色是底面，藍色是側面。`, { sc: sc(kP(a), { fold: 1 }), need: opened, todo: '完全展開一次' }),
      NU(`${nm(kP(a))}的展開圖裡有：`, [{ l: '底面（黃色）', a: 2, u: '個' }, { l: '側面（藍色長方形）', a, u: '個' }], { sc: sc(kP(a), { fold: 1, open: 1, top: 1 }), hint: '數一數兩種顏色各有幾個。' }),
      DO(`換成${nm(kC(b))}。展開以後，再按「<b>換一種剪法</b>」，看看像花的展開圖。`, { sc: sc(kC(b), { fold: 1, ways: 1 }), need: (V, c) => c.wasOpen && (c.n || 0) >= 1, todo: '展開到底，再換一種剪法' }),
      NU(`${nm(kC(b))}的展開圖裡有：`, [{ l: '底面（黃色）', a: 1, u: '個' }, { l: '側面（藍色三角形）', a: b, u: '個' }], { sc: sc(kC(b), { fold: 1, open: 1, top: 1, w: 'star' }), hint: '底面只有一個。' }),
      ...Q.map((k, i) => nq(k, i % 2 ? 'star' : 'row'))
    ];
  });
  les('d7', 's4', '🥫', '圓柱的展開圖', 'p153', () => {
    const L = rnd(5, 9) * 5 + 2, h = rnd(11, 19);
    return [
      P('猜猜看：把圓柱的側面沿著一條直線剪開、攤平，會是什麼形狀？', ['長方形', '圓形', '三角形'], { sc: sc('cyl', { fold: 1, lock: 1 }), hint: '想想衛生紙中間的紙筒，剪開以後的樣子。' }),
      DO('按「慢慢展開」，看看你猜對了嗎？', { sc: sc('cyl', { fold: 1 }), need: opened, todo: '完全展開一次', after: '圓柱的展開圖：<b>1 個長方形＋2 個一樣大的圓</b>。' }),
      DO('紅色的線是底面的<b>圓周</b>。慢慢展開，盯著側面上紅色的線：它變成什麼了？', { sc: sc('cyl', { fold: 1, rim: 1 }), need: opened, todo: '看著紅線展開到底' }),
      P('圓柱底面的圓周，和展開後長方形的哪裡<b>一樣長</b>？', ['長方形的長（紅色那條邊）', '長方形的寬（圓柱的高）', '長方形的對角線'], { sc: sc('cyl', { fold: 1, rim: 1, open: 1 }), hint: '摺回去的時候，紅色的邊剛好繞圓形一圈。' }),
      P('那長方形的另一條邊（寬），和圓柱的哪裡一樣長？', ['圓柱的高', '圓柱底面的直徑', '圓柱底面的半徑'], { sc: sc('cyl', { fold: 1, open: 1 }), hint: '把圓柱摺回來，看那條邊站在哪裡。' }),
      NU(`有一個圓柱，底面的圓周是 <b>${L}</b> 公分，高是 <b>${h}</b> 公分。側面剪開攤平後的長方形：`, [{ l: '長', a: L, u: '公分' }, { l: '寬', a: h, u: '公分' }], { noV: 1, hint: '長＝圓周，寬＝高。' })
    ];
  });
  les('d8', 's4', '🍦', '圓錐的展開圖', 'p153', () => {
    const K = shuf(['cyl', 'cone', 'prism6', 'pyr6']);
    return [
      P('猜猜看：把圓錐的側面從頂點剪一刀、攤平，會是什麼形狀？', ['扇形', '三角形', '長方形'], { sc: sc('cone', { fold: 1, lock: 1 }), hint: '從頂點到底面的邊邊，每個地方都一樣長，像扇子。' }),
      DO('按「慢慢展開」看看。', { sc: sc('cone', { fold: 1 }), need: opened, todo: '完全展開一次', after: '圓錐的展開圖：<b>1 個扇形＋1 個圓</b>。' }),
      DO('紅色的線是底面的<b>圓周</b>。展開後，側面上的紅線變成扇形的哪裡？', { sc: sc('cone', { fold: 1, rim: 1 }), need: opened, todo: '看著紅線展開到底' }),
      P('圓錐底面的圓周，和扇形的哪裡<b>一樣長</b>？', ['扇形彎彎的那條弧', '扇形直直的邊（半徑）', '扇形的圓心角'], { sc: sc('cone', { fold: 1, rim: 1, open: 1 }), hint: '摺回去的時候，彎彎的弧剛好繞底面一圈。' }),
      { k: 'match', q: '哪一張是誰的展開圖？連連看。', L: K.map(k => netFig(k, k === 'pyr6' ? 'star' : 'row')), R: K.map(nm), hint: '有扇形的是圓錐；長方形配兩個圓的是圓柱。' },
      NU('圓柱和圓錐的展開圖，各有幾個圓？', [{ l: '圓柱', a: 2, u: '個' }, { l: '圓錐', a: 1, u: '個' }], { noV: 1, hint: '底面有幾個，就有幾個圓。' })
    ];
  });

  // ══════════ 五、球 ══════════
  les('e1', 's5', '⚽', '球：怎麼看、怎麼切都是圓', 'p154', () => [
    DO('轉轉看這三個東西：圓柱、圓錐、球。從<b>前面</b>、<b>上面</b>、<b>斜斜的</b>看。', { sc: { trio: 1 }, need: V => V.moved > 260, todo: '上下左右都轉轉看' }),
    P('哪一個<b>不管從哪個方向看</b>都是圓形？', ['球', '圓柱', '圓錐'], { sc: { trio: 1 }, hint: '圓柱從前面看像長方形；圓錐從前面看像三角形。' }),
    DO('把球切開！拉第一條滑桿<b>換切的位置</b>，第二條滑桿把切開的球<b>打開</b>。看看切面是什麼形狀。', { sc: { ball: { gap: 1 } }, need: (V, c) => c.cuts && c.cuts.size >= 4 && c.opened, todo: '切 4 個不同的位置，而且要打開看', after: '每一刀的切面都是<b>圓形</b>，只是大小不一樣。' }),
    { k: 'slide', q: '把刀子移到<b>切面最大</b>的位置，再按確定。', sc: { ball: { at: pick([0.6, -0.6, 0.7]), g: 0.7 } }, ok: v => Math.abs(v) < 0.02, hint: '看右下角的小圓：越靠近球的正中間，圓越大。' },
    P('切在哪裡，切面的圓會最大？', ['切過球的正中間', '切在最上面', '切在靠近邊邊的地方'], { hint: '回想剛剛最大的位置。' }),
    DO('如果<b>斜斜的</b>切呢？拉「刀子斜斜的」滑桿試試看。', { sc: { ball: { tilt: 1, g: 0.7, at: 0.35 } }, need: (V, c) => c.tl > 25, todo: '把刀子斜超過 25 度' }),
    P('把球斜斜的切開，切面是什麼形狀？', ['還是圓形', '變成橢圓形', '變成半圓形'], { sc: { ball: { tilt: 1, g: 0.7, at: 0.2 } }, hint: '不管刀子怎麼斜，把切面轉正來看就知道了。' })
  ]);
  les('e2', 's5', '🎯', '球心、直徑和半徑', 'p155', () => {
    const r = rnd(4, 12), d = rnd(7, 15) * 2, cut = { ball: { at: 0, gap: 1, lock: 1, lines: 1 } };
    return [
      DO('把球從正中間切成兩半。切面的圓心就是<b>球心</b>；<b style="color:#e03131">紅線是直徑</b>，<b style="color:#2b8a3e">綠線是半徑</b>。打開來看看。', { sc: cut, need: (V, c) => c.opened, todo: '拉滑桿把球打開' }),
      P('球的正中央那一點叫做什麼？', ['球心', '頂點', '底面'], { sc: { rays: 1 }, hint: '圓的中心叫圓心，球的中心叫……' }),
      P('從球心到球的表面，<b>每個方向</b>都一樣長嗎？', ['都一樣長，就是半徑', '往上比較長', '往旁邊比較長'], { sc: { rays: 1 }, hint: '轉一轉，看看每一條綠線。' }),
      NU(`一顆球的半徑是 <b>${r}</b> 公分，直徑是幾公分？`, [{ l: '直徑', a: 2 * r, u: '公分' }], { noV: 1, hint: '直徑＝半徑 × 2。' }),
      NU(`一顆球的直徑是 <b>${d}</b> 公分，從球心到球面是幾公分？`, [{ l: '半徑', a: d / 2, u: '公分' }], { noV: 1, hint: '從球心到球面就是半徑，半徑＝直徑 ÷ 2。' }),
      YN('「把球剛好切成一樣大的兩半，切面一定會通過球心。」對嗎？', true, { hint: '切過正中間，兩邊才會一樣大。' })
    ];
  });
  les('e3', 's5', '🎾', '裝球的盒子', 'p155、p157', () => {
    const d = pick([4, 5, 7.5, 8]), n = pick([4, 5]), d2 = pick([3, 6, 7, 5.5]), m = pick([5, 6]), k = pick([4, 5]), d3 = pick([4, 6, 7]), rows = pick([2, 3, 6]), b = pick(['乒乓球', '彈珠', '壘球', '木球', '橡皮球']), f = v => Math.round(v * 10) / 10;
    return [
      DO(`圓筒剛好裝滿 <b>${n}</b> 顆一樣的${b}。拉滑桿，把球一顆一顆放進去，看看是不是剛剛好。`, { sc: { tube: n }, need: (V, c) => c.sl >= n, todo: '把球裝滿', after: '圓筒的<b>底面直徑</b>剛好是一顆球的直徑；<b>高</b>剛好是全部的球疊起來。' }),
      NU(`一顆${b}的直徑是 <b>${d}</b> 公分。剛好裝滿 ${n} 顆的這個圓筒：`, [{ l: '底面的直徑', a: d, u: '公分' }, { l: '高', a: f(d * n), u: '公分' }], { sc: { tube: n, full: 1 }, hint: `高＝一顆球的直徑 × ${n} 顆。` }),
      NU(`換成長方體的盒子，排成一排剛好裝滿 <b>${m}</b> 顆直徑 <b>${d2}</b> 公分的球，球和盒子一樣高。盒子的長、寬、高是：`, [{ l: '長', a: f(d2 * m), u: '公分' }, { l: '寬', a: d2, u: '公分' }, { l: '高', a: d2, u: '公分' }], { sc: { row: [m, 1] }, hint: '長＝一排有幾顆 × 直徑；寬和高都只放得下一顆球。' }),
      NU(`有一個盒子，底面的兩條邊是 <b>${d3 * k}</b> 公分和 <b>${d3 * rows}</b> 公分。沿著 ${d3 * k} 公分的那一邊，一排剛好放 <b>${k}</b> 顆球。只放一層：`, [{ l: '一顆球的直徑', a: d3, u: '公分' }, { l: '全部可以放', a: rows * k, u: '顆' }], { sc: { row: [k, rows] }, hint: `直徑＝${d3 * k} ÷ ${k}；再算另一邊可以放幾排：${d3 * rows} ÷ 直徑。` })
    ];
  });

  // ══════════ 六、綜合練習 ══════════
  const TF = [['角柱的側面都是長方形。', 1], ['角錐的側面都是三角形。', 1], ['角錐有兩個一樣大的底面。', 0], ['圓柱的側面是平平的。', 0], ['圓錐只有一個底面。', 1], ['長方體相對的面互相垂直。', 0], ['正方體相鄰的面互相平行。', 0], ['角柱的兩個底面全等，而且互相平行。', 1], ['圓錐展開後，側面是三角形。', 0], ['球不管怎麼切，切面都是圓形。', 1], ['六角錐有 7 個頂點。', 1], ['五角柱有 5 個面。', 0]];
  les('f1', 's6', '🎓', '綜合練習', 'p156～157', () => {
    const T = shuf([kC(pick([6, 9])), kP(pick([5, 7])), kC(8), kP(9)]), a = pick(['prism4', 'prism7']), b = pick(['pyr5', 'pyr7', 'pyr8']);
    const nq = k => P('這是什麼形體的展開圖？', [nm(k), nm(isC(k) ? k.replace('pyr', 'prism') : k.replace('prism', 'pyr')), nm(k.replace(/\d+/, x => +x - 1))], { pic: netFig(k, 'star', { w: 220, h: 180 }), hint: '一個底面還是兩個底面？側面是三角形還是長方形？' });
    return [...some(TF, 5).map(([t, y]) => YN(`「${t}」對嗎？`, !!y, { hint: '不確定的話，想一想前面轉過、展開過的形體。' })), tab(T, '把表格填完。', '角柱：頂點 ×2、面 ＋2、邊 ×3；角錐：頂點 ＋1、面 ＋1、邊 ×2。'), nq(a), nq(b)];
  });

  // ══════════════════════ 闖關挑戰 ══════════════════════
  const conn = C => { const q = [C[0]], s = new Set([C[0].join()]); while (q.length) { const [x, y] = q.pop(); C.forEach(c => { if (!s.has(c.join()) && Math.abs(c[0] - x) + Math.abs(c[1] - y) === 1) { s.add(c.join()); q.push(c); } }); } return s.size === C.length; };
  const dice = ([l, r, u]) => `<svg class="so-svg so-dice" viewBox="0 0 110 116" role="img" aria-label="骰子，看得到${u}、${l}、${r}"><g stroke="#22303c" stroke-width="2" stroke-linejoin="round"><path d="M55 6L102 30L55 54L8 30Z" fill="#fff6dc"/><path d="M8 30L55 54V110L8 84Z" fill="#d8ebf8"/><path d="M102 30L55 54V110L102 84Z" fill="#b9d8ec"/></g><text x="55" y="31" class="so-st">${u}</text><text x="31" y="70" class="so-st">${l}</text><text x="79" y="70" class="so-st">${r}</text></svg>`;
  const GQ = {
    // 1 展開圖判官
    g1: () => { const H = S.hexominoes(), y = rnd(0, 1); return { k: 'fold', q: '這張圖可以摺成正方體嗎？', cells: cubeCells(y ? H.yes : H.no.filter(x => near2(x.cells))), a: y, hint: '選一面當底，想像其他面立起來。' }; },
    // 2 對面偵探
    g2: () => { const bx = rnd(0, 1), net = bx ? boxNet(pick(DIMS)) : S.cellNet(cubeCells(S.CUBE11), 1), L = labelMap(net), a = pick(net.faces).id, o = S.opposite(net, a); return P(`摺起來以後，<b>「${L[a]}」的對面</b>是哪一面？`, [L[o]].concat(some(net.faces.filter(f => f.id !== a && f.id !== o), 3).map(f => L[f.id])), { opp: [a, o], sc: quizNet(net, L, a), hint: '同一排隔一個就是對面；轉彎的要想像摺起來。' }); },
    // 3 補上最後一面：少一面的紙盒，接在哪一格才能摺成正方體
    g3: () => {
      const full = cubeCells(S.CUBE11); let five; do { const i = rnd(0, 5); five = full.filter((_, j) => j !== i); } while (!conn(five));
      const has = (C, p) => C.some(c => c[0] === p[0] && c[1] === p[1]), cand = []; five.forEach(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const p = [x + a, y + b]; if (!has(five, p) && !has(cand, p)) cand.push(p); }));
      const ok = p => S.closes(S.cellNet(five.concat([p]))), spots = shuf([shuf(cand.filter(ok))[0]].concat(shuf(cand.filter(p => !ok(p))).slice(0, 3)));
      return { k: 'spot', q: '汪汪的紙盒<b>少了一面</b>！最後一個正方形要接在哪裡，才能摺成正方體？點一個虛線格子。', five, spots, ok: spots.map(ok), hint: '先找找看：哪一面還沒有對面？缺的就是它的對面。' };
    },
    // 4 骰子工坊：對面加起來一樣
    g4: () => {
      const net = S.cellNet(cubeCells(S.CUBE11), 1), sum = pick([9, 10, 11, 12, 13]), L = {}, v = some([1, 2, 3, 4], 3); net.faces.forEach(f => { if (L[f.id]) return; const o = S.opposite(net, f.id), x = v.pop(); L[f.id] = String(x); L[o] = String(sum - x); });
      const a = pick(net.faces).id; return NU(`汪汪做了一顆特別的骰子：<b>相對的兩面</b>加起來都是 <b>${sum}</b>。問號那一面是多少？`, [{ l: '？＝', a: +L[a], u: '' }], { sc: quizNet(net, Object.assign({}, L, { [a]: '？' }), a), hint: `先找問號的對面是哪個數字，再用 ${sum} 去減。` });
    },
    // 5 不可能的骰子：錯的那一顆同時看到相對的兩面
    g5: () => {
      const net = S.cellNet(cubeCells(S.CUBE11), 1), L = labelMap(net), G = S.folded(net), ids = net.faces.map(f => f.id), c0 = S.mean(ids.map(i => G[i].c)), dir = {}; ids.forEach(i => { dir[i] = G[i].c.map((v, k) => Math.round((v - c0[k]) * 2) + 0).join(); });
      const neg = d => d.map(x => (x ? -x : 0)), at = d => ids.find(i => dir[i] === d.join());
      // 三個面的左右順序要照真的骰子（從外面看：左、右、上）
      const corner = () => { let [x, y, z] = shuf([[1, 0, 0], [0, 1, 0], [0, 0, 1]]).map(d => rnd(0, 1) ? d : neg(d)); const det = x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0]); if (det < 0) [x, y] = [y, x]; return [x, y, z]; };
      const O = [], seen = new Set(); while (O.length < 2) { const c = corner(), k = c.map(d => d.join()).sort().join('|'); if (seen.has(k)) continue; seen.add(k); O.push(c.map(d => L[at(d)])); }
      const [x, y] = corner(), bad = shuf([L[at(x)], L[at(neg(x))], L[at(y)]]);
      return P('這張圖摺成正方體以後，<b>哪一個不可能出現</b>？（字的方向不用管）', [dice(bad)].concat(O.map(dice)), { sc: quizNet(net, L), wide: 1, hint: '相對的兩面永遠不會同時看到。先找出三組對面。' });
    },
    // 6 我是誰
    g6: () => {
      if (!rnd(0, 4)) { const y = rnd(0, 1); return P(y ? '我可以在桌上滾，也可以站好；我有兩個一樣大的底面。我是誰？' : '我站著像一座尖尖的塔，躺下來會繞著圈圈滾；我只有一個底面。我是誰？', [y ? '圓柱' : '圓錐', y ? '圓錐' : '圓柱', '球', '四角柱'], { hint: '會滾表示有曲面。' }); }
      const c = rnd(0, 1), n = pick([4, 5, 6, 7, 8, 9, 10]), a = c ? kC : kP, b = c ? kP : kC, k = a(n), L = some([`我有 ${cnt(k, 'V')} 個頂點`, `我有 ${cnt(k, 'E')} 條邊`, `我有 ${cnt(k, 'F')} 個面`], 2).concat(c ? '我只有一個底面' : '我有兩個互相平行的底面');
      return P(`猜猜我是誰？<br>${L.map(x => `・${x}`).join('<br>')}`, [k, b(n), a(n + 1), a(n - 1)].map(nm), { hint: c ? '一個底面就是錐體。角錐：頂點＝底面 ＋ 1，邊＝底面 × 2。' : '兩個底面就是柱體。角柱：頂點＝底面 × 2，邊＝底面 × 3。' });
    },
    // 7 形體密碼鎖
    g7: () => {
      const kp = kP(pick([4, 5, 6, 7])), kc = kC(pick([4, 6, 7, 8])), w = pick([['V', '頂點'], ['E', '邊'], ['F', '面']]), items = [['ball', '球', '怎麼切，切面都是圓形'], ['cyl', '圓柱', '有兩個圓形的底面，側面攤平是長方形'], [kp, nm(kp), '兩個底面平行，每一個側面都是長方形的平面'], [kc, nm(kc), '有一個尖頂，側面都是三角形']], O = shuf(items), T = pick([kp, kc]), i = O.findIndex(x => x[0] === T);
      return NU(`四個箱子裡放著：${shuf(items).map(x => x[1]).join('、')}。每個箱子只有一條線索：${O.map((x, j) => `<br>第 ${j + 1} 箱：${x[2]}`).join('')}<br>密碼是<b>第 ${i + 1} 箱</b>那個形體的<b>${w[1]}</b>有幾${w[0] === 'E' ? '條' : '個'}！`, [{ l: '密碼', a: cnt(T, w[0]), u: '' }], { hint: `先看線索，想想第 ${i + 1} 箱是哪一個形體，再數一數它的${w[1]}。` });
    }
  };
  const CH = [['g1', '⚖️', '展開圖判官', '6 個正方形，摺得成正方體嗎？'], ['g2', '🕵️', '對面偵探', '展開圖摺起來，對面是誰？'], ['g3', '🧩', '補上最後一面', '紙盒少一面，要接在哪裡？'], ['g4', '🎲', '骰子工坊', '對面加起來一樣，問號是多少？'], ['g5', '🚫', '不可能的骰子', '哪一顆骰子不可能出現？'], ['g6', '❓', '我是誰', '看線索，猜出形體。'], ['g7', '🔐', '形體密碼鎖', '四個箱子、四條線索，解開密碼。']];

  // ══════════════════════ 自我檢查：題目和答案都重新算一次 ══════════════════════
  function checkStep(s, id) {
    const e = []; if (!s.q || /undefined|NaN/.test(s.q)) e.push('題目文字壞掉');
    if (s.k === 'pick') { if (new Set(s.opts).size !== s.opts.length) e.push('選項重複：' + s.opts.join('／').slice(0, 80)); if (s.opts.some(o => !o || /undefined|NaN/.test(o))) e.push('選項壞掉'); if (!s.a.every(i => i >= 0 && i < s.opts.length)) e.push('答案超出範圍'); }
    if (s.rel) { const r = S.rel(S.defNet(S.make(s.sc.s), 'star'), ...s.rel); if (r.par !== (s.a[0] === 0) || r.perp !== (s.a[0] === 1)) e.push('平行、垂直答錯'); }
    if (s.opp && !(r => r.par && !r.adj && !r.same)(S.rel(s.sc.net, ...s.opp))) e.push('對面答錯');
    if (s.k === 'num' && !s.f.every(f => typeof f.a === 'number' && f.a > 0 && Math.abs(f.a * 10 - Math.round(f.a * 10)) < 1e-9)) e.push('數字答案怪怪的');
    if (s.k === 'table' && !s.rows.every(r => r.a.every(v => v >= 3 && Number.isInteger(v)))) e.push('表格答案怪怪的');
    if (s.k === 'fold' && S.closes(s.net || S.cellNet(s.cells)) !== !!s.a) e.push('摺起來的結果和答案不同');
    if (s.k === 'spot' && s.ok.filter(Boolean).length !== 1) e.push('補一面：答案不是剛好一個');
    if (s.k === 'tap' && Array.isArray(s.want) && (!s.want.length || s.want.some(x => !x))) e.push('沒有答案');
    if (s.k === 'match' && new Set(s.R).size !== s.R.length) e.push('連連看有重複的名字');
    return e.map(x => id + '：' + x);
  }
  // 頂點、面、邊的公式：用真的形體去數
  function checkCnt() { const e = []; for (let n = 3; n <= 11; n++) [kP(n), kC(n)].forEach(k => { const net = S.defNet(S.make(k), 'row'), p = S.parts(net); if (p.V.length !== cnt(k, 'V') || p.E.length !== cnt(k, 'E') || net.faces.length !== cnt(k, 'F')) e.push(nm(k) + '個數不對'); if (!S.closes(net) || !S.closes(S.defNet(S.make(k), 'star'))) e.push(nm(k) + '展開圖摺不回去'); }); return e; }
  function checkAll(n) { let e = checkCnt(); for (let i = 0; i < (n || 10); i++) { LES.forEach(l => l.steps().forEach((s, j) => { e = e.concat(checkStep(s, l.id + '-' + (j + 1))); })); CH.forEach(c => { e = e.concat(checkStep(GQ[c[0]](), c[0])); }); } return [...new Set(e)]; }

  window.PuppySolidData = { SEC, LES, CH, GQ, GZ, VN, BASE, SIDE, HOT, C2, nm, isC, isR, cnt, sc, relIds, boxNet, badBox, rnd, pick, shuf, checkAll, checkStep, PI };
})();
