// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 🎓 Scratch 能力檢測：題目和評分（老師 12-29）
// 30 分鐘、21 題、100 分；第 9 章清單不考。畫面在 scratch_exam_ui.js，積木和舞台用 scratch_kit.js。
// 每一題有兩個標籤：cat＝主題（對應課程章節）、sk＝能力（認識積木／看懂程式／找錯修正／動手寫）→ 成績單和老師的分析可以交叉看。
// 題型 type：match 配對、spot 點舞台、order 排順序、pick 選答案、tap 點出錯的積木、code 真的寫程式（修好、從頭寫、小創作）
// 每一題有甲、乙、丙三卷（make(0～2)）：考的一樣，數字和角色不同，隔壁同學、重考時不會是同一題。
// 評分 score(k, f, ans) → { g: 得幾分, a: -1 沒作答、0 全對、1 以上＝mis 的第幾個（常見的錯） }。程式題看「執行結果」，不比對積木排法。
// 題目名稱、配分、主題、能力、mis 要和 雲端同步/Code.gs 的 SCR_* 一樣（scr_test.js 會比對）；換題目時 ver 加 1。
(function () {
  'use strict';
  const K = window.PuppyScratch; if (!K || !K.LESSONS) return;
  const { b, prog, sim } = K;
  const FLAG = () => b('event_whenflagclicked'), KEY = k => b('event_whenkeypressed', k), CLICK = () => b('event_whenthisspriteclicked');
  const RECV = m => b('event_whenbroadcastreceived', m), CAST = m => b('event_broadcast', m);
  const mv = n => b('motion_movesteps', n), tr = n => b('motion_turnright', n), face = n => b('motion_pointindirection', n), xy = (x, y) => b('motion_gotoxy', x, y), to = t => b('motion_goto', t);
  const glide = (s, x, y) => b('motion_glidesecstoxy', s, x, y), dx = n => b('motion_changexby', n), dy = n => b('motion_changeyby', n), setx = n => b('motion_setx', n), edge = () => b('motion_ifonedgebounce');
  const say = (t, s) => b('looks_sayforsecs', t, s), cos = () => b('looks_nextcostume'), show = () => b('looks_show'), hide = () => b('looks_hide'), dsize = n => b('looks_changesizeby', n);
  const wait = n => b('control_wait', n), rep = (n, ...x) => b('control_repeat', n, x), ever = (...x) => b('control_forever', x), iff = (c, ...x) => b('control_if', c, x), ifel = (c, x, y) => b('control_if_else', c, x, y), until = (c, ...x) => b('control_repeat_until', c, x), stop = () => b('control_stop', 'all');
  const clone = () => b('control_create_clone_of'), BORN = () => b('control_start_as_clone'), del = () => b('control_delete_this_clone');
  const touch = t => b('sensing_touchingobject', t), keyOn = k => b('sensing_keypressed', k), X = () => b('motion_xposition');
  const rnd = (p, q) => b('operator_random', p, q), gt = (p, q) => b('operator_gt', p, q), lt = (p, q) => b('operator_lt', p, q), eq = (p, q) => b('operator_equals', p, q);
  const V = v => b('data_variable', v), setv = (v, n) => b('data_setvariableto', v, n), addv = (v, n) => b('data_changevariableby', v, n);
  const clear = () => b('pen_clear'), stamp = () => b('pen_stamp'), down = () => b('pen_penDown'), play = n => b('sound_play', n), playEnd = n => b('sound_playuntildone', n);
  const HOLE = () => ({ type: 'exam_hole' }), M = '_mouse_', R = '_random_', RT = 'right arrow', LF = 'left arrow', SP = 'space';

  const ACT = (id, name, art, x, y, o) => ({ id, name, art, x, y, rot: 'left-right', ...o });
  const DOG = o => ACT('dog', '汪汪', 'dog', -150, -70, o), DINO = o => ACT('dino', '小恐龍', 'dino', 110, -66, { dir: -90, ...o });
  const one = a => a[0];

  // ── 主題（配分）和能力 ──
  const CATS = [['stage', '舞台與動作', 12, '1、2'], ['flow', '順序、事件與廣播', 14, '1、5'], ['loop', '重複與畫圖', 14, '2、4'], ['cond', '判斷與偵測', 14, '3'],
    ['var', '變數與運算', 14, '6'], ['proc', '自訂積木與分身', 12, '7、8'], ['anim', '動畫、聲音與遊戲技巧', 8, '10、11'], ['make', '綜合創作', 12, '12']];
  const CATI = { stage: '🎬', flow: '📢', loop: '🔁', cond: '🔀', var: '🔢', proc: '👥', anim: '🎞️', make: '🏆' };
  const SKILLS = [['know', '認識積木', '知道每個積木會做什麼'], ['read', '看懂程式', '不執行也能想出結果'], ['debug', '找錯修正', '找出哪裡錯、改到對'], ['write', '動手寫', '自己把程式組出來']];
  const TYPES = { match: '🔗 配對', spot: '📍 點舞台', order: '↕️ 排順序', pick: '👉 選答案', tap: '🔎 找積木', code: '🧩 寫程式' };

  // ── 圖形選項（畫圖題）：SVG 字串 ──
  const svg = s => `<svg viewBox="0 0 120 90" aria-hidden="true">${s}</svg>`, PEN = 'fill="none" stroke="#2f6fed" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const ngon = n => svg(`<polygon ${PEN} points="${Array.from({ length: n }, (_, i) => { const t = Math.PI * 2 * i / n + Math.PI / 2 + Math.PI / n; return `${(60 + 38 * Math.cos(t)).toFixed(1)},${((n === 3 ? 52 : 45) + 38 * Math.sin(t)).toFixed(1)}`; }).join(' ')}"/>`);
  const NAME = { 3: '三角形', 4: '正方形', 5: '五角形', 6: '六角形' };
  const nest = (n, sizes) => svg(sizes.map(s => (n === 4 ? `<rect ${PEN} x="22" y="8" width="${s}" height="${s}"/>` : `<path ${PEN} d="M22 8H${22 + s}L${22 + s / 2} ${(8 + s * 0.866).toFixed(1)}Z"/>`)).join(''));

  // ── 檢查用 ──
  const near = (p, q, t) => Math.abs(p - q) <= (t == null ? 3 : t);
  const segs = w => w.lines.filter(l => !l.dot && Math.hypot(l.x2 - l.x1, l.y2 - l.y1) > 2);
  function poly(s) {
    if (!s.length) return { shut: false, n: 0, even: false };
    const e = s[s.length - 1], v = [], len = s.map(l => Math.hypot(l.x2 - l.x1, l.y2 - l.y1));
    s.forEach(l => { if (!v.some(p => near(p[0], l.x1) && near(p[1], l.y1))) v.push([l.x1, l.y1]); });
    return { shut: near(e.x2, s[0].x1) && near(e.y2, s[0].y1), n: v.length, even: len.every(q => near(q, len[0], 1.5)) };
  }
  // 角色第一次移動是第幾秒（沒有動＝null）
  const movedAt = (w, id) => { const p = w.path(id).filter(Boolean); const i = p.findIndex(q => Math.hypot(q.x - p[0].x, q.y - p[0].y) > 3); return i < 0 ? null : i / K.FPS; };
  // 真的會執行的積木：接在帽子積木下面。[{ x 積木, ups 外面包著誰, id 角色, hat }]
  function live(code) {
    const out = [];
    Object.keys(code).filter(k => Array.isArray(code[k])).forEach(id => code[id].forEach(t => {
      if (!/^event_when|^control_start_as_clone$/.test(t.type) || !t.next) return;
      K.walk([t.next.block], (x, ups) => out.push({ x, ups, id, hat: t }));
    }));
    return out;
  }
  const body = x => !!(x.inputs && ((x.inputs.SUBSTACK && x.inputs.SUBSTACK.block) || (x.inputs.SUBSTACK2 && x.inputs.SUBSTACK2.block)));
  const condOf = x => x.inputs && x.inputs.CONDITION && x.inputs.CONDITION.block;
  // 按住按鍵：有的學生用「…鍵被按下？」，有的用「當…鍵被按下」（鍵盤按住會一直重複送），兩種寫法都要算對
  const holdKey = (k, p, q) => ({ hold: [[p, q, k]], keys: Array.from({ length: Math.floor((q - p) / 0.1) }, (_, i) => [p + i * 0.1, k]).filter((_, i) => i === 0 || i >= 5) });
  const run = (L, code, o) => sim(L, code, { secs: 8, ...o });

  // ══════════════ 21 題 ══════════════
  const T = [];
  const q = (id, cat, sk, pts, type, n, go, mis, make) => T.push({ id, cat, sk, pts, type, n, go, mis, make });

  // ── 🎬 舞台與動作 12 ──
  q('t1', 'stage', 'know', 4, 'match', '動作積木配對', 's2b', ['有積木配錯'], f => ({ say: '每個積木會讓角色怎麼動？<b>先點左邊的積木，再點右邊的說明</b>，配成一對。（有一個說明是多的）', ...one([
    { pairs: [[mv(10), '往面對的方向前進'], [tr(90), '身體轉方向，位置不變'], [xy(0, 0), '馬上出現在舞台正中央'], [glide(1, 0, 0), '慢慢移到舞台正中央']], extra: '往上移動一點點' },
    { pairs: [[dx(10), '往右邊移動一點點'], [dy(10), '往上面移動一點點'], [b('motion_pointtowards', M), '轉過去面對鼠標，位置不變'], [edge(), '走到舞台邊邊就轉回來']], extra: '馬上跳到鼠標的位置' },
    { pairs: [[dx(-10), '往左邊移動一點點'], [dy(-10), '往下面移動一點點'], [face(0), '臉朝向正上方'], [to(R), '跳到一個猜不到的地方']], extra: '往右邊移動一點點' }
  ].slice(f)) }));
  const spot = (say, back, actor, code, at) => ({ say, back, actor, code: prog(code), at });
  q('t2', 'stage', 'read', 4, 'spot', '座標在哪裡', 's1e', ['把 x 和 y 弄反', '正負方向弄反', '位置差太多'], f => { const [x, y] = [[150, -100], [-100, 50], [-150, -100]][f];
    return spot('按下綠旗以後，汪汪會跑到哪裡？<b>在舞台上點出那個位置。</b>', 'white', null, [FLAG(), xy(x, y)], [x, y]); });
  q('t3', 'stage', 'read', 4, 'spot', 'x、y 改變後的位置', 's2b', ['把 x 和 y 弄反', '正負方向弄反', '位置差太多'], f => { const [x, y, p, r] = [[-100, -100, 200, 150], [100, 50, -150, -150], [50, 100, -200, -50]][f];
    return spot('汪汪現在站在圖上的位置。執行這段程式以後，牠會在哪裡？<b>在舞台上點出來。</b>', 'white', DOG({ x, y, size: 60 }), [FLAG(), dx(p), dy(r)], [x + p, y + r]); });

  // ── 📢 順序、事件與廣播 14 ──
  q('t4', 'flow', 'write', 5, 'order', '照故事排順序', 's1b', ['開頭的事件選錯', '先後順序不對'], f => ({ ...one([
    { say: '故事：<b>綠旗一按</b>，汪汪先說「出發！」，再走到小恐龍旁邊，然後說「找到你了！」，最後<b>消失</b>。', list: [FLAG(), say('出發！', 1), glide(2, 60, -70), say('找到你了！', 1), hide()], extra: [CLICK()] },
    { say: '故事：<b>點一下小魚</b>，牠先跳到左邊的起點，等 1 秒，再慢慢游到右邊，最後說「到了！」。', list: [CLICK(), xy(-180, 0), wait(1), glide(2, 180, 0), say('到了！', 2)], extra: [FLAG()] },
    { say: '故事：<b>按下空白鍵</b>，火箭先說「3、2、1」，播放音效，再慢慢飛到最上面，最後<b>消失</b>。', list: [KEY(SP), say('3、2、1', 3), play('跳躍'), glide(2, 0, 150), hide()], extra: [FLAG()] }
  ].slice(f)) }));
  const twoL = { back: 'grass', actors: [DOG({ x: -110 }), DINO()] };
  q('t5', 'flow', 'read', 4, 'pick', '兩個角色同時執行', 's1c', ['沒注意到兩個角色是同時開始', '等待的秒數算錯', '以為都已經說完了'], f => {
    const [d, n, t] = [[[say('你好', 2), say('再見', 1)], [wait(2), say('嗨！', 2)], 2.5], [[say('你好', 1)], [wait(1), say('嗨！', 2)], 2], [[say('我在跑步', 4)], [wait(1), say('加油！', 1)], 3]][f];
    const D = '只有汪汪在說話', N = '只有小恐龍在說話', B = '兩個同時在說話', Z = '沒有人在說話', code = { dog: prog([FLAG(), ...d]), dino: prog([FLAG(), ...n]) };
    return { say: `按下綠旗以後，<b>第 ${t} 秒</b>的時候，舞台上是什麼樣子？`, codes: twoL.actors.map(a => ({ name: a.name, art: a.art, code: code[a.id] })), opts: [[B, D, N, Z], [N, D, B, Z], [D, N, B, Z]][f].map(t2 => ({ t: t2 })),
      ok: () => { const s = run(twoL, code).shots[Math.round(t * K.FPS)], a = !!s[0].say, c = !!s[1].say; return (a && c ? B : a ? D : c ? N : Z) === [B, N, D][f]; } };
  });
  q('t6', 'flow', 'debug', 5, 'code', '修好廣播', 's5a', ['還有角色沒收到廣播', '沒有等說完話就開始'], f => {
    const c = [['fishR', '紅魚', 'fishB', '藍魚', '出發', '開始', 'sea', 90], ['bird', '小鳥', 'rocket', '火箭', '起飛', '準備', 'night', 90], ['crab', '螃蟹', 'fishG', '綠魚', '比賽', '加油', 'sea', 90]][f];
    const L = { back: c[6], first: f === 1 ? 'dog' : 'p2', msgs: [c[4], c[5]], actors: [DOG({ x: -190, y: 125, size: 75 }), ACT('p1', c[1], c[0], -180, 20), ACT('p2', c[3], c[2], -180, -90)], tools: () => [CAST(c[4]), RECV(c[4]), wait(1), glide(2, 180, 0)] };
    const build = (sent, p1, p2) => ({ dog: prog([FLAG(), say('預備…', 1), CAST(sent)]), p1: prog([RECV(p1), glide(2, 180, 20)]), p2: prog([RECV(p2), glide(2, 180, -90)]) });
    return { L, say: `汪汪說完「預備…」就廣播，<b>${c[1]}和${c[3]}要一起衝到右邊</b>。可是${f === 1 ? '兩個都不動' : `只有${c[1]}會動`}！請把程式修好。`,
      code: () => (f === 1 ? build(c[5], c[4], c[4]) : build(c[4], c[4], c[5])), sol: () => build(c[4], c[4], c[4]),
      items: [[`${c[1]}和${c[3]}都會動`, 3, S => S.go.every(t => t != null)], ['汪汪說完才一起出發', 2, S => S.go.every(t => t != null && t >= 0.9) && near(S.go[0], S.go[1], 0.2)]],
      test: code => { const w = run(L, code); return { go: ['p1', 'p2'].map(i => movedAt(w, i)) }; } };
  });

  // ── 🔁 重複與畫圖 14 ──
  q('t7', 'loop', 'read', 4, 'pick', '重複畫出什麼圖形', 's4b', ['重複幾次、幾個邊看錯', '沒注意到有轉彎', '以為只會做一次'], f => { const n = [4, 3, 6][f];
    return { say: '火箭會畫出哪一個圖形？', codes: [{ name: '火箭', art: 'rocket', code: prog([FLAG(), down(), rep(n, mv(80), tr(360 / n))]) }],
      opts: [{ pic: ngon(n), t: NAME[n] }, { pic: ngon(f === 1 ? 6 : f === 0 ? 3 : 4), t: NAME[f === 1 ? 6 : f === 0 ? 3 : 4] }, { pic: svg(`<path ${PEN} d="M14 45H106"/>`), t: '一條直線' }, { pic: svg(`<path ${PEN} d="M30 70L60 25L90 70"/>`), t: '一個角' }],
      ok: () => { const p = poly(segs(run({ actors: [ACT('r', '火箭', 'rocket', 0, 0, { rot: 'all around' })] }, { r: prog([FLAG(), down(), rep(n, mv(80), tr(360 / n))]) }))); return p.shut && p.n === n; } };
  });
  q('t8', 'loop', 'read', 4, 'pick', '重複裡還有重複', 's4d', ['把次數相加，沒有相乘', '只算裡面的重複', '只算外面的重複'], f => { const [p, r] = [[3, 4], [2, 5], [4, 6]][f], code = prog([FLAG(), rep(p, rep(r, stamp(), dx(12)), dy(-30))]);
    return { say: '程式執行完，舞台上一共蓋了<b>幾個章</b>？', codes: [{ name: '星星', art: 'star', code }], opts: [p * r, p + r, r, p].map(n => ({ t: `${n} 個` })),
      ok: () => run({ actors: [ACT('s', '星星', 'star', -100, 60)] }, { s: code }).stamps.length === p * r };
  });
  q('t9', 'loop', 'debug', 6, 'code', '修好正多邊形', 's4c', ['圖形沒有畫對（角度或次數）', '多畫了，或邊不一樣長'], f => { const [n, bad, len] = [[3, 60, 120], [5, 108, 80], [6, 120, 70]][f];
    const L = { back: 'white', dirs: true, actors: [ACT('r', '火箭', 'rocket', -60, 80, { rot: 'all around', size: 60 })], tools: () => [mv(50), tr(90), b('motion_turnleft', 90), rep(4)] }, build = d => ({ r: prog([FLAG(), clear(), face(90), xy(-40, 80), down(), rep(n, mv(len), tr(d))]) });
    return { L, say: `小明想畫一個<b>每邊一樣長的${NAME[n]}</b>，可是畫出來不對。請幫他修好。`, code: () => build(bad), sol: () => build(360 / n),
      items: [[`畫出${NAME[n]}，頭尾有接起來`, 4, S => S.shut && S.n === n], ['每邊一樣長，沒有多畫', 2, S => S.shut && S.n === n && S.even && S.lines === n]],
      test: code => { const s = segs(run(L, code, { secs: 12 })); return { ...poly(s), lines: s.length }; } };
  });

  // ── 🔀 判斷與偵測 14 ──
  q('t10', 'cond', 'read', 4, 'pick', '如果…否則…', 's3b', ['條件成不成立判斷錯', '以為兩邊都會做', '以為判斷以後就停了'], f => {
    const [x, c, yes] = [[50, () => gt(X(), 50), 0], [30, () => lt(X(), 50), 1], [80, () => lt(X(), 80), 0]][f], P = '過關！', N = '再試一次', E = '結束';
    const code = prog([FLAG(), xy(x, -70), ifel(c(), [say(P, 1)], [say(N, 1)]), say(E, 1)]), hit = yes ? P : N, miss = yes ? N : P;
    return { say: '按下綠旗，汪汪會說什麼？', codes: [{ name: '汪汪', art: 'dog', code }], opts: [`${hit} ➜ ${E}`, `${miss} ➜ ${E}`, `${P} ➜ ${N} ➜ ${E}`, `只有「${hit}」`].map(t => ({ t })),
      ok: () => run({ actors: [DOG()] }, { dog: code }).said().map(e => e.v).join() === [hit, E].join() };
  });
  q('t11', 'cond', 'debug', 4, 'tap', '找出該換掉的積木', 's3a', ['點到「如果」那一塊', '點到別的積木'], f => ({ ...one([
    { say: '按住 ➡ 鍵，汪汪應該<b>隨時</b>都可以往右走。可是剛開始可以，過一下子就按了沒反應。<b>點出應該換掉的那一個積木。</b>', name: '汪汪', art: 'dog', code: prog([FLAG(), xy(-150, -70), rep(20, iff(keyOn(RT), dx(10)))]) },
    { say: '小魚只要碰到鼠標，就應該<b>一直</b>變大。可是剛開始會，過一下子就不會了。<b>點出應該換掉的那一個積木。</b>', name: '小魚', art: 'fish', code: prog([FLAG(), xy(0, 0), rep(30, iff(touch(M), dsize(2)))]) },
    { say: '螃蟹碰到邊緣應該<b>每一次</b>都說「哎呀」。可是過一下子，牠碰到邊緣也不說話了。<b>點出應該換掉的那一個積木。</b>', name: '螃蟹', art: 'crab', code: prog([FLAG(), xy(0, -100), rep(10, iff(touch('_edge_'), say('哎呀', 1)))]) }
  ].slice(f)), ans: 'control_repeat' }));
  q('t12', 'cond', 'write', 6, 'code', '用方向鍵控制角色', 's3d', ['按 ➡ 沒有往右', '按 ⬅ 沒有往左', '沒按鍵也會動', '按住不會一直走'], f => {
    const a = [DOG({ x: 0 }), ACT('crab', '螃蟹', 'crab', 0, -130), ACT('dino', '小恐龍', 'dino', 0, -66)][f];
    const L = { back: f === 1 ? 'sea' : 'grass', keys: [LF, RT], actors: [a], tools: () => [FLAG(), KEY(SP), ever(), iff(null), keyOn(SP), dx(10), mv(10), face(90), wait(1)] };
    return { L, say: `從頭寫程式：<b>按住 ➡ ${a.name}往右走，按住 ⬅ 往左走</b>，放開就停下來。`, code: () => ({ [a.id]: [] }), sol: () => ({ [a.id]: prog([FLAG(), ever(iff(keyOn(RT), dx(10)), iff(keyOn(LF), dx(-10)))]) }),
      items: [['按 ➡ 往右', 2, S => S.r > 3], ['按 ⬅ 往左', 2, S => S.l < -3], ['沒按鍵時不會動', 1, S => S.still && (S.r > 3 || S.l < -3)], ['按住會一直走', 1, S => S.r > 60 || S.l < -60]],
      test: code => { const go = k => { const p = run(L, code, { secs: 4, play: k ? holdKey(k, 1, 2.5) : { hold: [[3, 3.5, 'x']] } }).path(a.id).map(s => s.x), at = t => p[Math.min(p.length - 1, Math.round(t * K.FPS))]; return k ? at(2.5) - at(0.9) : Math.max(...p) - Math.min(...p); };
        return { r: go(RT), l: go(LF), still: go(null) < 3 }; } };
  });

  // ── 🔢 變數與運算 14 ──
  q('t13', 'var', 'read', 4, 'pick', '變數最後是多少', 's6a', ['重複裡面的只算一次', '漏掉重複外面的積木', '把「改變」當成「設為」'], f => { const [s, n, p, e] = [[0, 3, 2, 1], [5, 2, 3, -1], [10, 4, -2, 1]][f], code = prog([FLAG(), setv('分數', s), rep(n, addv('分數', p)), addv('分數', e)]), ans = s + n * p + e;
    return { say: '程式執行完，變數「分數」是多少？', codes: [{ name: '汪汪', art: 'dog', code }], vars: ['分數'], opts: [ans, s + p + e, s + n * p, e].map(t => ({ t: String(t) })),
      ok: () => run({ actors: [DOG()], vars: { 分數: 99 } }, { dog: code }).vars.分數 === ans };
  });
  q('t14', 'var', 'debug', 5, 'code', '修好計分', 's6b', ['點了沒有每次都加分', '重新開始沒有歸零'], f => {
    const [name, art, n, back] = [['星星', 'star', 1, 'space'], ['蘋果', 'apple', 2, 'grass'], ['瓢蟲', 'bug', 5, 'grass']][f], a = ACT('t', name, art, 0, 0);
    const L = { back, vars: { 分數: 0 }, click: true, actors: [a], tools: () => [setv('分數', 0), addv('分數', 1), wait(1), hide()] };
    return { L, say: `這個遊戲有兩個錯：①每點一次${name}應該<b>加 ${n} 分</b>，可是分數停在 ${n} 就不動了。②重新按綠旗，分數應該<b>回到 0</b>。請修好。`,
      code: () => ({ t: prog([FLAG(), to(R)], [CLICK(), setv('分數', n), to(R)]) }), sol: () => ({ t: prog([FLAG(), setv('分數', 0), to(R)], [CLICK(), addv('分數', n), to(R)]) }),
      items: [[`每點一次加 ${n} 分`, 3, S => S.add], ['重新開始會歸零', 2, S => S.zero]],
      test: code => ({ add: run(L, code, { secs: 3, vars: { 分數: 0 }, play: { clicks: [[0.5, 't'], [1, 't'], [1.5, 't']] } }).vars.分數 === n * 3, zero: run(L, code, { secs: 2, vars: { 分數: 8 } }).vars.分數 === 0 }) };
  });
  q('t15', 'var', 'write', 5, 'code', '寫一個倒數計時', 's6d', ['沒有從指定的數字開始', '沒有每秒少 1', '沒有停在 0', '倒數完沒有說話'], f => { const n = [5, 4, 6][f], a = [DOG({ x: 0 }), ACT('dino', '小恐龍', 'dino', 0, -66), ACT('owl', '貓頭鷹', 'owl', 0, -60, { cos: 1 })][f];
    const L = { back: ['grass', 'grass', 'night'][f], vars: { 時間: 0 }, actors: [a], tools: () => [FLAG(), setv('時間', 10), addv('時間', 1), wait(1), rep(10), until(eq(V('時間'), 0)), ever(), say('時間到！', 2)] };
    return { L, say: `從頭寫一個倒數計時：變數「時間」<b>從 ${n} 開始，每 1 秒少 1</b>，到 0 停住，然後${a.name}說「時間到！」。`, code: () => ({ [a.id]: [] }), sol: () => ({ [a.id]: prog([FLAG(), setv('時間', n), until(eq(V('時間'), 0), wait(1), addv('時間', -1)), say('時間到！', 2)]) }),
      items: [[`從 ${n} 開始`, 1, S => S.first === n], ['每 1 秒少 1', 2, S => S.first > 0 && S.steps], ['停在 0', 1, S => S.first > 0 && S.down && S.last === 0], ['到 0 以後才說話', 1, S => S.first > 0 && S.down && S.said]],
      test: code => { const w = run(L, code, { secs: n + 6, vars: { 時間: 33 } }), e = w.log.filter(x => /^data_(set|change)/.test(x.op)), h = w.hist.時間.slice(1), i0 = h.findIndex(v => v > 0), z = e[h.indexOf(0)], ch = e.map((x, i) => [x, h[i]]).slice(i0);
        const steps = i0 >= 0 && ch.length > 1 && ch.every(([x, v], i) => !i || (v === ch[i - 1][1] - 1 && (i === 1 || near(x.t - ch[i - 1][0].t, 1, 0.2))));
        return { first: i0 < 0 ? -1 : h[i0], steps: steps && ch.length >= Math.min(n, 3), down: h.length > 2, last: +w.vars.時間, said: !!z && w.said().some(s => s.t >= z.t - 0.05) }; } };
  });

  // ── 👥 自訂積木與分身 12 ──
  q('t16', 'proc', 'read', 4, 'pick', '自訂積木的參數', 's7c', ['以為每次交進去的數字都一樣', '以為自訂積木只會做一次', '以為自訂積木不會執行'], f => { const [n, sz] = [[4, [35, 70]], [3, [40, 80]], [4, [70, 45, 20]]][f], P = { name: `畫${NAME[n]}`, args: ['邊長'] };
    const code = prog([b('procedures_definition'), rep(n, mv(b('argument_0')), tr(360 / n))], [FLAG(), down(), ...sz.map(s => b('procedures_call', s))]);
    return { say: '按下綠旗，火箭會畫出什麼？', codes: [{ name: '火箭', art: 'rocket', code }], proc: P, opts: [{ pic: nest(n, sz), t: '大小不同' }, { pic: sz.map((s, i) => i).slice(0, 2).map(i => nest(n, [sz[0]]).replace('<svg', `<svg style="width:48%"`)).join(''), t: '好幾個一樣大' }, { pic: nest(n, [sz[0]]), t: '只有一個' }, { pic: svg(''), t: '什麼都沒畫' }],
      ok: () => { const s = segs(run({ actors: [ACT('r', '火箭', 'rocket', -100, 60, { rot: 'all around' })], proc: P }, { r: code })); return s.length === n * sz.length && new Set(s.map(l => Math.round(Math.hypot(l.x2 - l.x1, l.y2 - l.y1)))).size === sz.length; } };
  });
  q('t17', 'proc', 'read', 4, 'pick', '分身有幾個', 's8a', ['本尊有沒有出現弄錯', '以為分身只有一個', '不清楚分身怎麼產生'], f => { const [n, hid, name, art] = [[4, 0, '瓢蟲', 'bug'], [5, 1, '小魚', 'fish'], [3, 0, '小鳥', 'bird']][f], code = prog([FLAG(), ...(hid ? [hide()] : []), rep(n, clone())], [BORN(), ...(hid ? [show()] : []), to(R)]);
    const ans = n + (hid ? 0 : 1);
    return { say: `按下綠旗以後，舞台上一共看得到<b>幾隻${name}</b>？`, codes: [{ name, art, code }], opts: [ans, hid ? n + 1 : n, 1, hid ? 0 : n * 2].map(t => ({ t: `${t} 隻` })),
      ok: () => run({ actors: [ACT('a', name, art, 0, 0)] }, { a: code }).actors.filter(x => !x.hidden).length === ans };
  });
  q('t18', 'proc', 'debug', 4, 'pick', '分身用完要刪除', 's8c', ['只是看不見，分身還在', '整個程式都停掉', '又多變出一個分身'], f => { const [name, art, y] = [['流星', 'star', -170], ['蘋果', 'apple', -170], ['星星', 'disc', -170]][f];
    return { say: `${name}一直從上面掉下來。可是分身<b>越來越多，電腦越跑越慢</b>。灰色的「？」要放哪一個積木，才能真的解決？`, codes: [{ name, art, code: prog([FLAG(), hide(), ever(clone(), wait(1))], [BORN(), xy(rnd(-200, 200), 170), show(), glide(2, 0, y), HOLE()]) }], opts: [del(), hide(), stop(), clone()].map(x => ({ block: x })) };
  });

  // ── 🎞️ 動畫、聲音與遊戲技巧 8 ──
  const FX = (k, n) => b('looks_seteffectto', k, n), LAY = k => b('looks_gotofrontback', k);
  q('t19', 'anim', 'know', 4, 'match', '外觀和聲音積木配對', 's10f', ['有積木配錯'], f => ({ say: '每個積木會有什麼效果？<b>先點左邊的積木，再點右邊的說明</b>，配成一對。（有一個說明是多的）', cos: ['造型1', '造型2'], ...one([
    { pairs: [[cos(), '換一張圖，看起來會動'], [FX('GHOST', 100), '變透明，看不見'], [LAY('front'), '跑到其他角色的前面'], [playEnd('小樂曲'), '音效播完，才做下一個積木']], extra: '一播放音效，就馬上做下一個積木' },
    { pairs: [[b('looks_setsizeto', 50), '變成原來的一半大'], [play('小樂曲'), '一播放音效，就馬上做下一個積木'], [b('looks_switchbackdropto', 'night'), '換成別的場景'], [b('looks_cleargraphiceffects'), '把變過的顏色、透明恢復原狀']], extra: '音效播完，才做下一個積木' },
    { pairs: [[dsize(10), '變大一點點'], [LAY('back'), '躲到其他角色的後面'], [FX('BRIGHTNESS', 50), '看起來比較亮'], [b('music_playNoteForBeats', 60, 1), '發出一個音，1 拍以後才做下一個']], extra: '變透明，看不見' }
  ].slice(f)), backs: ['night', 'grass'] }));
  q('t20', 'anim', 'debug', 4, 'pick', '遊戲技巧：少了什麼', 's11c', ['方向相反，越來越糟', '每次都設成一樣，不會變化', '停在那裡不動了'], f => ({ ...one([
    { say: '按空白鍵，汪汪會往上跳。可是牠<b>一直往上飛，不會掉下來</b>。「？」要放哪一個積木？', codes: [{ name: '汪汪', art: 'dog', code: prog([FLAG(), setv('速度', 0), ever(dy(V('速度')), HOLE())], [KEY(SP), setv('速度', 12)]) }], vars: ['速度'], opts: [addv('速度', -1), addv('速度', 1), setv('速度', 12), setv('速度', 0)] },
    { say: '雲一直往左飄，飄出舞台以後<b>就不見了</b>。要讓它從右邊再出來，「？」要放哪一個積木？', codes: [{ name: '雲', art: 'cloud', code: prog([FLAG(), ever(dx(-5), iff(lt(X(), -230), HOLE()))]) }], opts: [setx(230), dx(-5), setx(-230), dx(5)] },
    { say: '汪汪碰到蝙蝠應該只扣 1 條命。可是<b>碰一下，命就一下子全部扣光</b>。「？」要放哪一個積木？', codes: [{ name: '汪汪', art: 'dog', code: prog([FLAG(), setv('命', 3), ever(iff(touch('bat'), addv('命', -1), HOLE()))]) }], others: [['蝙蝠', 'bat']], vars: ['命'], opts: [wait(2), addv('命', -1), setv('命', 1), stop()] }
  ].slice(f)) })); 

  // ── 🏆 綜合創作 12 ──
  const USED = /^(motion_|looks_|sound_|music_|pen_)/;
  q('t21', 'make', 'write', 12, 'code', '小創作', 's12a', ['沒有按綠旗就會動的角色', '沒有兩個角色都寫程式', '沒有用到「重複」', '沒有用到「如果」', '玩家不能操作', '沒有用到變數、廣播或分身'], f => {
    const [back, A] = [['grass', [DOG(), ACT('p2', '餅乾', 'cookie', 80, 60), ACT('p3', '螃蟹', 'crab', 120, -130)]], ['sea', [ACT('dog', '小魚', 'fish', -120, 0), ACT('p2', '海星', 'star', 80, 60), ACT('p3', '螃蟹', 'crab', 100, -130)]], ['space', [ACT('dog', '火箭', 'rocket', -120, 0), ACT('p2', '星星', 'star', 80, 60), ACT('p3', '蝙蝠', 'bat', 120, -60)]]][f], id = A.map(a => a.id);
    const L = { back, vars: { 分數: 0 }, msgs: ['開始', '結束'], keys: [LF, RT, SP], click: true, actors: A,
      tools: me => [FLAG(), KEY(SP), CLICK(), ever(), rep(10), iff(null), ifel(null, [], []), touch(id.find(i => i !== me)), keyOn(RT), mv(10), dx(10), dy(10), xy(0, 0), to(M), face(90), edge(), cos(), dsize(10), show(), hide(), say('你好！', 2), play('叮咚'), wait(1), rnd(1, 10), setv('分數', 0), addv('分數', 1), CAST('開始'), RECV('開始'), clone(), BORN(), del()] };
    return { free: true, L, say: '🎨 <b>小創作：做一個小遊戲或小動畫</b>，題目自由。這一題看你<b>會不會用這些技巧</b>（要接在開頭積木下面、真的會執行才算），每一項 2 分：', code: () => Object.fromEntries(id.map(i => [i, []])),
      sol: () => ({ dog: prog([FLAG(), setv('分數', 0), ever(to(M))]), p2: prog([FLAG(), ever(iff(touch('dog'), addv('分數', 1), to(R)))]), p3: prog([FLAG(), ever(mv(5), edge())]) }),
      items: [['按綠旗，有角色會動或有變化', 2, S => S.act], ['兩個角色都有程式', 2, S => S.two], ['用到「重複」', 2, S => S.loop], ['用到「如果」', 2, S => S.cond], ['玩家可以操作', 2, S => S.play], ['用到變數、廣播或分身', 2, S => S.adv]],
      test: code => {
        const all = live(code), ty = t => all.filter(e => e.x.type === t), w = run(L, code, { secs: 6 }), hats = all.map(e => e.hat.type);
        const loops = all.filter(e => /^control_(repeat|forever|repeat_until)$/.test(e.x.type) && body(e.x)), said = m => ty('event_broadcast').some(e => e.x.fields.BROADCAST_INPUT === m);
        return { act: all.some(e => e.hat.type === 'event_whenflagclicked') && w.log.some(e => USED.test(e.op)), two: new Set(all.filter(e => USED.test(e.x.type) || /^(data|event)_/.test(e.x.type)).map(e => e.id)).size >= 2, loop: loops.length > 0,
          cond: all.some(e => /^control_if(_else)?$/.test(e.x.type) && condOf(e.x) && body(e.x)),
          play: hats.some(h => h === 'event_whenkeypressed' || h === 'event_whenthisspriteclicked') || ty('sensing_keypressed').length > 0 || ty('motion_goto').some(e => e.x.fields.TO === M) || ty('sensing_touchingobject').some(e => e.x.fields.TOUCHINGOBJECTMENU === M),
          adv: ty('data_changevariableby').length > 0 || all.some(e => e.hat.type === 'event_whenbroadcastreceived' && said(e.hat.fields.BROADCAST_OPTION)) || (ty('control_create_clone_of').length > 0 && hats.includes('control_start_as_clone')) };
      } };
  });

  // ══════════════ 評分 ══════════════
  const memo = {}, item = (k, f) => memo[`${k}|${f}`] || (memo[`${k}|${f}`] = T[k].make(f));
  // 程式跟一開始的有沒有不一樣（只看積木，不看位置和編號）
  const plain = code => JSON.stringify(code, (k, v) => (['id', 'x', 'y', '_set', 'icons', 'data', 'extraState'].includes(k) ? undefined : v));
  // ans：match [第幾個積木配到第幾個說明…]（-1 沒配）、spot [x, y]、order [積木編號…]、pick 選項編號、tap 積木種類、code 程式
  function score(k, f, ans) {
    const t = T[k], Q = item(k, f), P = t.pts, none = { g: 0, a: -1 }; if (ans == null) return none;
    if (t.type === 'pick') return +ans === 0 ? { g: P, a: 0 } : { g: 0, a: +ans };
    if (t.type === 'tap') return ans === Q.ans ? { g: P, a: 0 } : { g: 0, a: ans === 'control_if' ? 1 : 2 };
    if (t.type === 'match') { const n = Q.pairs.filter((_, i) => ans[i] === i).length; return ans.every(v => v < 0) ? none : { g: P * n / Q.pairs.length, a: n === Q.pairs.length ? 0 : 1 }; }
    if (t.type === 'spot') {        // x 和 y 分開算，各一半
      const [x, y] = Q.at, near2 = (p, q) => Math.abs(p - q) <= 25, ox = near2(ans[0], x), oy = near2(ans[1], y);
      return { g: (ox ? P / 2 : 0) + (oy ? P / 2 : 0), a: ox && oy ? 0 : near2(ans[0], y) && near2(ans[1], x) ? 1 : near2(Math.abs(ans[0]), Math.abs(x)) && near2(Math.abs(ans[1]), Math.abs(y)) ? 2 : 3 };
    }
    if (t.type === 'order') {       // 開頭對 1 分，每一個「接對的地方」1 分
      if (!ans.length) return none;
      let g = ans[0] === 0 ? 1 : 0; for (let i = 1; i < ans.length; i++) if (ans[i] === ans[i - 1] + 1 && ans[i] < Q.list.length) g++;
      return { g, a: g === P ? 0 : ans[0] !== 0 ? 1 : 2 };
    }
    const code = {}; Q.L.actors.forEach(a => { code[a.id] = Array.isArray(ans[a.id]) ? ans[a.id] : []; });
    if (plain(code) === plain(Q.code())) return none;
    let S; try { S = Q.test(code); } catch (e) { console.error(e); return { g: 0, a: 1 }; }
    const got = Q.items.map(([, p, fn]) => (fn(S) ? p : 0)), i = got.findIndex((v, j) => v < Q.items[j][1]);
    return { g: got.reduce((s, v) => s + v, 0), a: i + 1, items: got.map(v => v > 0) };
  }
  // 標準答案（自動測試用）
  function best(k, f) { const t = T[k], Q = item(k, f); return t.type === 'pick' ? 0 : t.type === 'tap' ? Q.ans : t.type === 'match' ? Q.pairs.map((_, i) => i) : t.type === 'spot' ? Q.at : t.type === 'order' ? Q.list.map((_, i) => i) : Q.sol(); }
  // 自我檢查：回傳有問題的地方（空陣列＝沒問題）
  function check() {
    const bad = [], sum = (a, fn) => a.reduce((s, x) => s + fn(x), 0);
    if (sum(T, t => t.pts) !== 100) bad.push('配分不是 100');
    CATS.forEach(c => { if (sum(T.filter(t => t.cat === c[0]), t => t.pts) !== c[2]) bad.push(`主題 ${c[1]} 配分不對`); });
    T.forEach((t, k) => {
      const g = K.LESSONS.find(l => l.id === t.go); if (!g || g.ch === 9) bad.push(`${t.id} 建議練習的關卡不對`);
      [0, 1, 2].forEach(f => {
        const Q = item(k, f), at = `${t.id} 卷${f}`, r = score(k, f, best(k, f));
        if (r.g !== t.pts || r.a !== 0) bad.push(`${at} 標準答案沒有滿分（${r.g}）`);
        if (Q.ok && !Q.ok()) bad.push(`${at} 答案和實際執行不一樣`);
        if (t.type === 'pick') { if (Q.opts.length !== 4 || t.mis.length !== 3) bad.push(`${at} 選項數不對`); if (Q.opts.every(o => o.t) && new Set(Q.opts.map(o => o.t)).size !== 4) bad.push(`${at} 有重複的選項`); }
        if (t.type === 'code') { if (score(k, f, Q.code()).g) bad.push(`${at} 原本的程式就有分數`); const S = Q.test(Q.code()); if (Q.items.some(i => i[2](S))) bad.push(`${at} 原本的程式已經做到某一項`); if (Q.items.length !== t.mis.length || sum(Q.items, i => i[1]) !== t.pts) bad.push(`${at} 評分項目不對`); }
        if (/data_(add|delete|item|length)/.test(JSON.stringify([Q.code && typeof Q.code === 'function' ? Q.code() : Q.code, Q.codes]))) bad.push(`${at} 用到清單`);
        if (t.type === 'spot' && !(Q.at[0] % 50 === 0 && Q.at[1] % 50 === 0 && Math.abs(Q.at[0]) <= 200 && Math.abs(Q.at[1]) <= 150)) bad.push(`${at} 答案不在格線的交叉點上`);
      });
    });
    return bad;
  }
  const FORM = ['甲', '乙', '丙'];
  const rate = r => (r >= 0.8 ? 2 : r >= 0.5 ? 1 : 0), RATE = [['待加強', 'low'], ['基礎', 'mid'], ['精熟', 'top']];
  const LEVEL = [[90, '🏆', 'Scratch 大師！'], [75, '🥇', '非常熟練！'], [60, '🥈', '大部分都會了！'], [40, '🥉', '再多練習幾關！'], [0, '🌱', '回積木教室多練習吧！']];
  K.EXAM = { ver: 1, minutes: 30, tasks: T, cats: CATS, icons: CATI, skills: SKILLS, types: TYPES, forms: FORM, item, score, best, check, plain, rate, RATE, level: s => LEVEL.find(l => s >= l[0]) };
})();
