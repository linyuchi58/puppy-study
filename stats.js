// 《汪汪小精靈 學習小伙伴》📊 學習分析（老師專用，v3.76.0；老師 12-19 要求）
// ・網頁本身沒有任何學生資料：用「老師蓋章」存在這台的信箱＋金鑰（teacher.html 驗證過）向雲端要。
//   雲端只給「設定」工作表 B3 管理者、B4 列出的老師（Code.gs anAllowed_）。
// ・雲端每天 12:10、17:30、19:00、21:00 整理（Code.gs 第 21 版 AN_SLOTS；更舊的雲端是每小時）；這頁只是把整理好的結果畫出來，打開不會讓試算表重新讀全部存檔。
// ・關卡名稱來自 stats_catalog.js（tools/make_stats_catalog.py 產生）；不認得的代號放在「其他」。
// ・v3.110.2：剛部署新版雲端時，打開會自動重新整理一次（不然會看到舊版整理的結果）。
// ・v3.110.0：小畫家成績依序列出最近一次、前一次……的分數和日期時間、進步、🏆 多練習排行、鼓勵標章（雲端第 14 版）。
// ・v3.83.0：⑤ 🎨 小畫家成績（雲端第 10 版）＋下載 CSV＋開啟 Google 試算表。
// ・v3.134.0：⑧ 🔥 近七天熱衷排行（雲端第 17 版）：使用天數 40＋經驗值 40＋星星 20，只看七天內增加的。
// ・?apptest=1：用假資料自我測試，結果寫在 <body data-stats-selftest>。
(function () {
  'use strict';
  if (window.PuppyUpdate) window.PuppyUpdate.host({ busy: () => false, text: '按一下就更新，會重新讀取成績。' });   // v3.164.0
  const TEST = /[?&]apptest=1/.test(location.search);
  const CFG = window.PUPPY_CLOUD || {};
  const CAT = window.PUPPY_STATS_CATALOG || { puzzle: [], lab: [], mathkit: [], math: { groups: [], courses: [] }, typing: { en: [], zh: [], cn: [] }, eng: [] };
  const STAMP = 'puppyStudy.teacherStamp.v1';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SUBJ = { english: '🌍 外語教室', music: '🎼 樂理小教室', taigi: '🏮 閩南語教室', math: '🧮 數學教室', typing: '⌨️ 打字練習', puzzle: '🧩 益智挑戰／🔬 實驗室', homework: '✅ 好習慣打卡', calm: '🌈 心情小站', duel: '⚔️ 雙人對戰', arcade: '🎪 挑戰遊樂場' };
  const TY = { en: '🔤 英打', zh: 'ㄅ 注音鍵位', cn: '中 中文打字' };

  function cred() { try { const x = JSON.parse(localStorage.getItem(STAMP) || 'null') || {}; return x.email && x.key ? { email: x.email, key: x.key } : null; } catch (e) { return null; } }
  async function post(a, more) {
    const c = cred();
    const r = await fetch(CFG.scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ a, email: c.email, key: c.key }, more)), redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  // ── 代號 → 名稱 ──
  const IDX = {};          // 'pz:hn3' → { feat, grp, grpName, name, ord }
  const SEQ = [];          // 有順序的一組關卡（算卡關點）：{ feat, name, keys:[] }
  (function build() {
    const add = (key, feat, grp, grpName, name, ord) => { IDX[key] = { feat, grp, grpName, name, ord }; };
    CAT.puzzle.forEach(h => { h.levels.forEach((l, i) => add('pz:' + l[0], 'puzzle', h.id, h.ico + ' ' + h.name, l[1], i)); if (h.random) return;
      // v3.78.0：魔術方塊 3×3、2×2、4×4 是三組，不要拿「3×3 最後一關 → 2×2 暖身」來算卡關（誤報）
      const grp = {}; h.levels.forEach(l => { const g = h.id === 'cube' ? String(l[0]).slice(0, 2) : ''; (grp[g] = grp[g] || []).push('pz:' + l[0]); });
      Object.keys(grp).forEach(g => SEQ.push({ feat: '益智挑戰', name: h.ico + ' ' + h.name + (g ? `（${g.slice(1)}×${g.slice(1)}）` : ''), keys: grp[g] })); });
    CAT.lab.forEach(h => { h.levels.forEach((l, i) => add('pz:' + l[0], 'lab', h.id, h.ico + ' ' + h.name, l[1], i)); SEQ.push({ feat: '實驗室', name: h.ico + ' ' + h.name, keys: h.levels.map(l => 'pz:' + l[0]) }); });
    CAT.mathkit.forEach((l, i) => add('mk:' + l[0], 'mathkit', l[3], l[3], l[1] + (l[2] ? `（${l[2]}）` : ''), i));
    const gname = {}; CAT.math.groups.forEach(g => { gname[g[0]] = g[1]; });
    CAT.math.courses.forEach((c, i) => add('mc:' + c[0], 'math', c[1], gname[c[1]] || c[1], `${c[2]}（${c[3]} 年級）`, i));
    // v3.78.0：同一類的課分年級比（學生只上自己年級的課，跨年級人數變少不是卡關）
    CAT.math.groups.forEach(g => { const cs = CAT.math.courses.filter(c => c[1] === g[0]); [...new Set(cs.map(c => c[3]))].forEach(gr => SEQ.push({ feat: '數學教室', name: `${g[1]}（${gr} 年級）`, keys: cs.filter(c => c[3] === gr).map(c => 'mc:' + c[0]) })); });
    Object.keys(TY).forEach(md => { (CAT.typing[md] || []).forEach((l, i) => add('ty:' + md + ':' + l[0], 'typing', md, TY[md], l[1], i)); SEQ.push({ feat: '打字練習', name: TY[md], keys: (CAT.typing[md] || []).map(l => 'ty:' + md + ':' + l[0]) }); });
    CAT.eng.forEach(t => { for (let u = 0; u < t[3]; u++) add('en:' + t[0] + ':' + u, 'english', t[0], t[1] + ' ' + t[2], `第 ${u + 1} 關`, u); SEQ.push({ feat: '英語單字闖關', name: t[1] + ' ' + t[2], keys: Array.from({ length: t[3] }, (_, u) => 'en:' + t[0] + ':' + u) }); });
  })();
  const FEATS = [['puzzle', '🧩 益智挑戰'], ['lab', '🔬 實驗室'], ['math', '🧮 數學教室（課程）'], ['mathkit', '🧱 數學教具'], ['typing', '⌨️ 打字練習'], ['english', '🦉 英語單字闖關'], ['other', '❓ 其他（新代號）']];
  function info(key) {
    if (IDX[key]) return IDX[key];
    const p = key.split(':');
    return { feat: 'other', grp: p[0], grpName: { pz: '益智／實驗室（新關卡）', mk: '數學教具（新關卡）', mc: '數學課程（新課程）', ty: '打字（新關卡）', en: '英語' }[p[0]] || p[0], name: p.slice(1).join(':'), ord: 999 };
  }
  const task = (res, k) => (res.task && res.task[k]) || [0, 0];
  // v3.78.0：已經有 💡 提示按鈕的遊戲（建議清單用來分「加提示」或「加強提示」）；SUGGEST＝努力卡關幾位以上就建議（和 Code.gs AN_SUGGEST 一樣；v3.78.1 老師改成 5 位）
  const HINT_GAMES = new Set(['jigsaw', 'tangram', 'mines', 'sudoku', 'jam', 'flow', 'hanoi', 'nono', 'set', 'laser', 'pento', 'geo', 'marble', 'magnet', 'soma', 'bot', 'code', 'm24', 'xiangqi', 'chess', 'reversi']);
  const SUGGEST = 5;
  function sugText(res) {
    const list = Object.keys(res.tr || {}).filter(k => (res.tr[k][5] || 0) >= SUGGEST).sort((a, b) => res.tr[b][5] - res.tr[a][5]);
    return '請幫《汪汪小精靈 學習小伙伴》這些關卡加上或加強 💡 提示（學習分析 ' + String(res.at).slice(0, 10) + '：「努力卡關」＝不同的 3 天以上、每天都試 2 次以上還沒過）：\n' +
      list.map(k => { const i = info(k), t = res.tr[k]; return `・${i.grpName.replace(/^\S+\s/, '')}「${i.name}」（代號 ${k.replace(/^pz:/, '')}）：努力卡關 ${t[5]} 人、開始過 ${t[0]} 人，${HINT_GAMES.has(i.grp) ? '已經有提示，請加強' : '目前沒有提示'}`; }).join('\n') +
      '\n請照 AGENTS.md 的規則改版。';
  }

  // ── 畫面 ──
  let RES = null, tab = 'overview', stuSort = { k: 'd', desc: true }, stuQ = '';
  function bar(v, max, cls) { const w = max > 0 ? Math.max(2, Math.round(v / max * 100)) : 0; return `<div class="bar ${cls || ''}"><i style="width:${v ? w : 0}%"></i></div>`; }
  function show(html) { $('app').innerHTML = html; }
  function topMsg(html) { $('top').innerHTML = html; }

  const autoTxt = () => RES && RES.slots ? '每天 ' + RES.slots.join('、') + ' ' : '每小時';   // v3.167.0：雲端第 21 版起一天 4 次
  function header(res, hourly) {
    return `<div class="card noprint"><div class="row">
      <span>🕐 最後整理：<b>${esc(res.at)}</b>（台灣時間）</span>
      <span class="tag ${hourly ? 'green' : hourly === false ? 'orange' : 'gray'}">${hourly ? '✅ ' + autoTxt() + '自動更新' : hourly === false ? '⚠️ 還沒設定自動更新' : '自動更新：不確定'}</span>
      <button id="stRun">🔄 立刻更新</button><button id="stCsv">⬇️ 下載學生名單（Excel 可開）</button>${RES.url ? `<button id="stSheet">📊 開啟 Google 試算表</button>` : ''}<button onclick="print()">🖨️ 列印</button>
    </div>${hourly === false ? '<p class="note">要自動更新：在 Apps Script 編輯器上方選 <b>setupAnalysis</b>，按「執行」一次（第一次會要求授權）。沒設定也可以按「立刻更新」。</p>' : ''}
    ${res.left ? `<p class="note">這次還有 ${res.left} 位學生沒整理完，下一次更新會接著整理。</p>` : ''}
    <p class="note">資料只包含<b>有登入雲端（同步碼、信箱、Google）</b>的學生；只在自己平板玩、沒登入的學生雲端看不到（<b>檢定例外</b>：小畫家、Scratch 檢定、閱讀評量沒登入也收得到成績）。</p></div>
    <div class="tabs noprint">${[['day', '🕐 最近 24 小時'], ['overview', '① 總覽：受歡迎／待改善'], ['tasks', '② 各任務完成人次'], ['students', `③ 學生名單（${res.stu.length}）`], ['levels', '④ 遊樂場要加關卡嗎'], ['paint', '⑤ 🎨 小畫家成績'], ['scr', '⑥ 🧩 Scratch 成績'], ['restore', '⑦ 🕘 還原學生進度'], ['hot', '⑧ 🔥 近七天熱衷排行'], ['read', '⑨ 📖 閱讀評量']].map(t => `<button data-tab="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>`;
  }

  // ① 總覽
  function overview(res) {
    const subs = Object.keys(res.sub || {}).map(k => ({ k, n: res.sub[k][0], c: res.sub[k][1] })).sort((a, b) => b.c - a.c);
    const maxC = Math.max(1, ...subs.map(s => s.c));
    // 各功能合計
    const feat = {};
    Object.keys(res.task || {}).forEach(k => { const i = info(k), t = res.task[k], f = feat[i.feat] || (feat[i.feat] = { c: 0, tasks: 0 }); f.c += t[1]; f.tasks++; });
    // 最受歡迎：人次最多的任務（英語、打字每人只算一次，用人數排）
    const all = Object.keys(res.task || {}).map(k => ({ k, i: info(k), n: res.task[k][0], c: res.task[k][1] }));
    const hot = all.filter(x => x.c > 0 && !/^(en|ty):/.test(x.k)).sort((a, b) => b.c - a.c || b.n - a.n).slice(0, 12);
    const hotGames = gameStats(res).filter(g => g.players).sort((a, b) => b.players - a.players || b.c - a.c).slice(0, 10);
    // 待改善 1：卡關點（這一關完成的人數，比上一關少一半以上）
    const drops = [];
    SEQ.forEach(sq => {
      for (let i = 1; i < sq.keys.length; i++) {
        const a = task(res, sq.keys[i - 1])[0], b = task(res, sq.keys[i])[0];
        if (a >= 3 && b < a * 0.5) drops.push({ sq, from: sq.keys[i - 1], to: sq.keys[i], a, b, r: b / a });
      }
    });
    drops.sort((x, y) => (y.a - y.b) - (x.a - x.b));
    // v3.78.0：真正卡住的關卡（雲端第 9 版才有 res.tr）：開始 3 次以上還沒過的人
    const stuck = Object.keys(res.tr || {}).map(k => { const t = res.tr[k]; return { k, i: info(k), n: t[0], c: t[1], s: t[2], pn: t[3], pc: t[4] }; })
      .filter(x => x.s > 0).sort((a, b) => b.s - a.s || b.s / b.n - a.s / a.n);
    // 待改善 2：很少人玩的遊戲、實驗室
    const players = res.pzs ? res.pzs.length : 0;
    // v3.78.0（老師 12-20）：(1) 數字後面括號＝前一天最後的數字；(2) 3 天內最受歡迎；(3) 建議加提示的關卡
    const yk = k => res.y && res.y.k && res.y.k[k] !== undefined ? `<small class="kpi-y">（${res.y.k[k]}）</small>` : '';
    const s3 = Object.keys(res.sub3 || {}).map(k => ({ k, n: res.sub3[k][0], c: res.sub3[k][1] })).sort((a, b) => b.n - a.n || b.c - a.c);
    const g3m = {}; Object.keys(res.pz3 || {}).forEach(k => { const i = info(k); if (i.feat !== 'puzzle' && i.feat !== 'lab') return; const x = g3m[i.grpName] || (g3m[i.grpName] = { name: i.grpName, lab: i.feat === 'lab', c: 0, n: 0 }); x.c += res.pz3[k][1]; x.n = Math.max(x.n, res.pz3[k][0]); });
    const g3 = Object.values(g3m).sort((a, b) => b.n - a.n || b.c - a.c).slice(0, 8);
    const hot3Html = `<div class="card"><h2>🔥 這 3 天最受歡迎（今天、昨天、前天）</h2>${res.sub3 ? `<div class="two">
        <div><h3>功能</h3><ol class="rank">${s3.map(x => `<li><b>${esc(SUBJ[x.k] || x.k)}</b> — ${x.n} 人、做了 ${x.c} 次</li>`).join('') || '<li>這 3 天還沒有人使用</li>'}</ol></div>
        <div><h3>遊戲／實驗室</h3><ol class="rank">${g3.map(x => `<li><b>${esc(x.name)}</b> <span class="small">${x.lab ? '實驗室' : '益智挑戰'}</span> — 最多 ${x.n} 人、過關 ${x.c} 次</li>`).join('') || '<li>這 3 天還沒有人過關</li>'}</ol></div></div>
        <p class="note">「人」＝這 3 天有做的學生數，「次」＝拿到經驗值的次數。遊戲的人數取那款遊戲裡人最多的一關。</p>`
      : '<p class="note">⚠️ 雲端程式還是舊版（第 8 版），貼上第 9 版的 Code.gs 才看得到。</p>'}</div>`;
    const sug = Object.keys(res.tr || {}).map(k => { const t = res.tr[k], i = info(k); return { k, i, n: t[0], s: t[2], e: t[5] || 0, hint: HINT_GAMES.has(i.grp) }; }).filter(x => x.e > 0)
      .sort((a, b) => b.e - a.e || b.e / b.n - a.e / a.n);
    const sugY = sug.filter(x => x.e >= SUGGEST), sugW = sug.filter(x => x.e < SUGGEST);
    const sugHtml = `<div class="card"><h2>💡 建議加提示的關卡</h2>
      <p class="note">只看<b>努力卡關</b>的學生：在<b>不同的 3 天以上</b>都開始這一關、<b>每天都試 2 次以上</b>，到現在還沒過。同一天一直重來、或很少人玩的關卡不算。${SUGGEST} 位以上努力卡關 → 建議；1～${SUGGEST - 1} 位 → 觀察中（可以先個別幫他）。</p>
      ${!res.tr ? '<p class="note">⚠️ 雲端程式還是舊版（第 8 版），貼上第 9 版的 Code.gs 才看得到。</p>'
        : !sug.length ? '<p class="note">目前沒有努力卡關的學生（要累積好幾天的紀錄才會出現）。</p>'
        : `<div class="tablewrap" style="max-height:360px"><table><tr><th>建議</th><th>遊戲／實驗室</th><th>關卡</th><th class="n">努力卡關的人</th><th class="n">開始過的人</th><th>現在的提示</th><th>可以怎麼做</th></tr>
          ${sugY.concat(sugW).map(x => `<tr><td><span class="tag ${x.e >= SUGGEST ? 'red' : 'blue'}">${x.e >= SUGGEST ? '建議' : '觀察中'}</span></td><td>${esc(x.i.grpName)}</td><td><b>${esc(x.i.name)}</b></td><td class="n"><b class="warn">${x.e}</b></td><td class="n">${x.n}</td><td>${x.hint ? '有 💡 提示' : '<b>沒有提示</b>'}</td><td class="small">${x.hint ? '加強提示：多給一次、或提示講得更具體；也可以檢查題目說明' : '加上 💡 提示（例如幫忙放好一塊、給一句想法）'}</td></tr>`).join('')}</table></div>
          ${sugY.length ? `<div class="row noprint"><button id="stSug">📋 複製給 Claude（請它幫忙加提示）</button><span class="small">複製後，開一段新對話貼給 Claude 就可以了。雲端有新的關卡進到「建議」時，也會寄信提醒管理者信箱。</span></div>` : ''}`}
    </div>`;
    const cold = gameStats(res).filter(g => g.levels > 0 && players >= 5 && g.players < players * 0.1).sort((a, b) => a.players - b.players);
    // 待改善 3：開放了卻沒有人完成的關卡
    const zero = {};
    SEQ.filter(sq => /益智|實驗室/.test(sq.feat)).forEach(sq => { const z = sq.keys.filter(k => !task(res, k)[0]).length; if (z && sq.keys.length) zero[sq.name] = [z, sq.keys.length]; });
    const zeroList = Object.keys(zero).sort((a, b) => zero[b][0] / zero[b][1] - zero[a][0] / zero[a][1]).slice(0, 12);
    return `<div class="card"><h2>👥 使用人數</h2><div class="kpis">
        <div class="kpi"><b>${res.users}${yk('users')}</b><span>有雲端紀錄的學生</span></div>
        <div class="kpi"><b>${res.active7}${yk('active7')}</b><span>這 7 天有使用</span></div>
        <div class="kpi"><b>${res.active30}${yk('active30')}</b><span>這 30 天有使用</span></div>
        <div class="kpi"><b>${res.stu.length}${yk('stu')}</b><span>使用 3 天或登入 3 次以上</span></div>
        <div class="kpi"><b>${players}${yk('players')}</b><span>玩過益智挑戰／實驗室</span></div>
      </div>${res.y ? `<p class="note">括號裡是前一天（${esc(res.y.d)}）最後整理時的數字。</p>` : '<p class="note">括號裡的前一天數字：雲端換到第 9 版、隔天整理過以後就會出現。</p>'}</div>
      ${hot3Html}
      ${sugHtml}
      <div class="card"><h2>📚 各功能受歡迎程度</h2>
        <p class="note">「做了幾次」＝拿到經驗值的次數（全部日子加起來）。</p>
        <div class="tablewrap" style="max-height:none"><table><tr><th>功能</th><th class="n">幾位學生用過</th><th class="n">做了幾次</th><th style="width:40%"></th></tr>
        ${subs.map(s => `<tr><td>${esc(SUBJ[s.k] || s.k)}</td><td class="n">${s.n}</td><td class="n">${s.c}</td><td>${bar(s.c, maxC)}</td></tr>`).join('') || '<tr><td colspan="4">還沒有資料</td></tr>'}
        </table></div></div>
      <div class="two">
        <div class="card"><h2>🌟 最受歡迎的任務（完成人次最多）</h2><ol class="rank">${hot.map(x => `<li><b>${esc(x.i.name)}</b> <span class="small">${esc(x.i.grpName)}</span> — ${x.c} 人次（${x.n} 人）</li>`).join('') || '<li>還沒有資料</li>'}</ol></div>
        <div class="card"><h2>🎮 最多人玩的遊戲／實驗室</h2><ol class="rank">${hotGames.map(g => `<li><b>${esc(g.name)}</b> <span class="small">${g.lab ? '實驗室' : '益智挑戰'}</span> — ${g.players} 人玩過、共過關 ${g.c} 次</li>`).join('') || '<li>還沒有資料</li>'}</ol></div>
      </div>
      <div class="card"><h2>⚠️ 需要改善</h2>
        <h3>1. 真正卡住的關卡：開始 3 次以上、還沒過關的學生</h3>
        ${!res.tr ? '<p class="note">⚠️ 雲端程式還是舊版（第 8 版）。把新的 Code.gs（第 9 版）貼到 Apps Script 並部署新版本，學生更新到 v3.78.0 以後玩，這裡就會列出來。</p>'
          : stuck.length ? `<p class="note">從 v3.78.0 開始記「每一關開始幾次」（重來也算一次）。「卡住」＝開始 3 次以上還沒過。比例高的關卡可能太難或說明不清楚；學生名單的「卡住的關卡」可以看是誰卡住。</p><div class="tablewrap" style="max-height:340px"><table><tr><th>遊戲／實驗室</th><th>關卡</th><th class="n">開始過的人</th><th class="n">卡住的人</th><th style="width:14%">卡住比例</th><th class="n">過關的人平均開幾次</th></tr>${stuck.slice(0, 25).map(x => `<tr><td>${esc(x.i.grpName)}</td><td><b>${esc(x.i.name)}</b></td><td class="n">${x.n}</td><td class="n"><b class="warn">${x.s}</b></td><td>${bar(x.s, x.n, 'orange')}<span class="small">${Math.round(x.s / x.n * 100)}%</span></td><td class="n">${x.pn ? (x.pc / x.pn).toFixed(1) : '—'}</td></tr>`).join('')}</table></div>`
          : '<p class="note">目前沒有學生在同一關開始 3 次以上還過不了（或 v3.78.0 以後玩的人還不多）。</p>'}
        <h3>2. 可能的卡關點（參考）：這一關完成的人數，比上一關少一半以上</h3>
        <p class="note">只看過關人數，分不出是卡住還是沒去玩（關卡可以跳著玩），請跟上面的「真正卡住」一起看。</p>
        ${drops.length ? `<div class="tablewrap" style="max-height:340px"><table><tr><th>功能</th><th>哪裡</th><th>上一關 → 這一關</th><th class="n">完成人數</th></tr>${drops.slice(0, 20).map(d => `<tr><td>${esc(d.sq.feat)}</td><td>${esc(d.sq.name)}</td><td>${esc(info(d.from).name)} → <b>${esc(info(d.to).name)}</b></td><td class="n">${d.a} → <b class="warn">${d.b}</b></td></tr>`).join('')}</table></div>` : '<p class="note">目前沒有明顯的卡關點（或使用人數還太少，上一關至少要 3 個人完成才會算）。</p>'}
        <h3>3. 很少人玩（不到玩過益智挑戰的一成）：可能入口不明顯、不知道怎麼玩</h3>
        ${cold.length ? `<p>${cold.map(g => `<span class="tag orange">${esc(g.name)}：${g.players} 人</span>`).join(' ')}</p>` : '<p class="note">沒有（或玩過的人還不到 5 位）。</p>'}
        <h3>4. 還沒有人完成的關卡</h3>
        ${zeroList.length ? `<p>${zeroList.map(n => `<span class="tag gray">${esc(n)}：${zero[n][0]}／${zero[n][1]} 關沒人過</span>`).join(' ')}</p>` : '<p class="note">每一關都有人完成過。</p>'}
      </div>`;
  }

  // 每款遊戲：幾關、幾個人玩過、總過關次數、幾個人快破完
  function gameStats(res) {
    const lists = res.pzs || [];
    const games = CAT.puzzle.map(h => ({ id: h.id, name: h.ico + ' ' + h.name, random: h.random, keys: h.levels.map(l => l[0]), lab: false }))
      .concat(CAT.lab.map(h => ({ id: h.id, name: h.ico + ' ' + h.name, random: false, keys: h.levels.map(l => l[0]), lab: true })));
    return games.map(g => {
      const set = new Set(g.keys), per = [];
      lists.forEach(l => { const k = l.filter(x => set.has(x)).length; if (k) per.push(k); });
      const L = g.keys.length, c = g.keys.reduce((s, k) => s + task(res, 'pz:' + k)[1], 0);
      const near = per.filter(k => k >= Math.max(1, Math.ceil(L * 0.8))).length, all = per.filter(k => k >= L).length;
      const avg = per.length ? per.reduce((a, b) => a + b, 0) / per.length : 0;
      return { id: g.id, name: g.name, lab: g.lab, random: g.random, levels: L, players: per.length, c, near, all, avg };
    });
  }

  // ② 各任務完成人次
  function tasks(res) {
    const by = {};
    Object.keys(res.task || {}).forEach(k => { const i = info(k); (by[i.feat] = by[i.feat] || {}); (by[i.feat][i.grpName] = by[i.feat][i.grpName] || []).push({ k, i, n: res.task[k][0], c: res.task[k][1] }); });
    // 沒人做過的關卡也列出來（0 人）
    Object.keys(IDX).forEach(k => { if (res.task && res.task[k]) return; const i = IDX[k]; if (i.feat === 'english' && i.ord > 40) return; (by[i.feat] = by[i.feat] || {}); (by[i.feat][i.grpName] = by[i.feat][i.grpName] || []).push({ k, i, n: 0, c: 0 }); });
    const note = { english: '英語、打字：一關過了就算一人（每人只算一次），所以只看「完成人數」。英語只列到有人過的關卡附近。', typing: '英語、打字：一關過了就算一人（每人只算一次），所以只看「完成人數」。', math: '數學課程：「完成人數」＝拿到至少 1 顆星的人；「人次」＝最近 30 天練習的次數。', puzzle: '「人次」＝過關次數（重玩也算）；「人數」＝過關過的學生。', lab: '「人次」＝過關次數（重玩也算）；「人數」＝過關過的學生。' };
    const TR = res.tr || null;
    return FEATS.filter(f => by[f[0]]).map(f => {
      const groups = by[f[0]], withTr = !!TR && (f[0] === 'puzzle' || f[0] === 'lab');   // v3.78.0：益智、實驗室多兩欄（開始的人、卡住）
      return `<div class="card"><h2>${f[1]}</h2>${note[f[0]] ? `<p class="note">${note[f[0]]}</p>` : ''}
        ${Object.keys(groups).map(g => {
          let rows = groups[g].sort((a, b) => a.i.ord - b.i.ord);
          if (f[0] === 'english') { const last = Math.max(-1, ...rows.filter(r => r.n).map(r => r.i.ord)); rows = rows.filter(r => r.i.ord <= last + 3); }
          const sn = rows.reduce((s, r) => s + r.c, 0), mx = Math.max(1, ...rows.map(r => Math.max(r.n, r.c))), people = Math.max(0, ...rows.map(r => r.n));
          return `<details><summary>${esc(g)} <span class="small">— ${rows.length} 項・最多 ${people} 人完成${sn ? `・共 ${sn} 人次` : ''}</span></summary>
            <div class="tablewrap" style="max-height:420px"><table><tr><th>任務／關卡</th><th class="n">完成人數</th><th class="n">人次</th>${withTr ? '<th class="n">開始過的人</th><th class="n">卡住的人</th>' : ''}<th style="width:30%"></th></tr>
            ${rows.map(r => { const t = withTr ? (TR[r.k] || [0, 0, 0]) : null; return `<tr><td>${esc(r.i.name)}</td><td class="n">${r.n}</td><td class="n">${r.c || '—'}</td>${t ? `<td class="n">${t[0] || '—'}</td><td class="n">${t[2] ? `<b class="warn">${t[2]}</b>` : '—'}</td>` : ''}<td>${bar(r.c || r.n, mx, r.c ? '' : 'blue')}</td></tr>`; }).join('')}</table></div></details>`;
        }).join('')}</div>`;
    }).join('') || '<div class="card">還沒有資料。</div>';
  }

  // ③ 學生名單
  function stuRow(x) {
    const o = x.o || {};
    const subs = Object.keys(o.sub || {}).sort((a, b) => o.sub[b] - o.sub[a]).slice(0, 3).map(k => (SUBJ[k] || k).replace(/^\S+\s/, '') + ' ' + o.sub[k]);
    const g = {}; Object.keys(o.pz || {}).forEach(id => { const i = info('pz:' + id); if (i.feat === 'puzzle' || i.feat === 'lab') g[i.grpName] = (g[i.grpName] || 0) + o.pz[id]; });
    const games = Object.keys(g).sort((a, b) => g[b] - g[a]).slice(0, 2);
    const et = o.et || 'kid', etr = CAT.eng.find(t => t[0] === et);
    const enDone = (o.en && o.en[et]) ? o.en[et].length : 0;
    const enOther = Object.keys(o.en || {}).filter(k => k !== et).map(k => { const t = CAT.eng.find(z => z[0] === k); return (t ? t[2] : k) + ' ' + o.en[k].length; });
    const mp = o.mp || {}, three = Object.keys(mp).filter(k => mp[k] >= 3);
    let mg = 0; three.forEach(k => { const c = CAT.math.courses.find(z => z[0] === k); if (c) mg = Math.max(mg, c[3]); });
    const mn = o.mn || {}, mtop = Object.keys(mn).sort((a, b) => mn[b] - mn[a])[0];
    const ty = o.ty || {}, tc = md => Object.keys(ty[md] || {}).length;
    const tb = o.tb || {};
    const e2 = new Set(o.stk2 || []);
    const stk = (o.stk || []).concat((o.stk2 || []).filter(id => !(o.stk || []).includes(id))).map(id => { const i = info('pz:' + id); return (e2.has(id) ? '🔥' : '') + i.grpName.replace(/^\S+\s/, '') + '・' + i.name; });   // v3.78.0：卡住的關卡（🔥＝努力卡關）
    return {
      x, em: x.em, who: x.who, d: o.d || 0, ln: x.ln || 0, ld: x.ld || 0, last: o.dl || '', s: o.s || 0, xp: o.x || 0, b: o.b || 1, pu: o.pu || 0,
      fav: subs.join('、'), games: games.map(n => n + ' ' + g[n]).join('、'),
      en: `${etr ? etr[1] + ' ' + etr[2] : et}：${enDone}／${etr ? etr[3] : '?'} 關`, enOther: enOther.join('、'), ew: o.ew || 0, enN: enDone,
      math: `三星 ${three.length} 課・有星 ${Object.keys(mp).length} 課`, mg, mtop: mtop ? info('mc:' + mtop).name.replace(/（.*$/, '') + ' ' + mn[mtop] + ' 次' : '', mN: three.length,
      typ: `英打 ${tc('en')}／${(CAT.typing.en || []).length}・注音 ${tc('zh')}／${(CAT.typing.zh || []).length}・中文 ${tc('cn')}／${(CAT.typing.cn || []).length}`, tN: tc('en') + tc('zh') + tc('cn'),
      stk: stk.join('、'), stkN: stk.length,
      tbest: [tb.typing ? '英打 ' + tb.typing : '', tb.zhuyin ? '注音 ' + tb.zhuyin : '', tb.chinese ? '中文 ' + tb.chinese : ''].filter(Boolean).join('、')
    };
  }
  const STU_COLS = [
    ['em', '信箱'], ['who', '年班座號'], ['d', '使用天數', 1], ['ln', '登入次數', 1], ['last', '最後使用'], ['s', '星星', 1], ['xp', '經驗值', 1], ['b', '親密度', 1],
    ['fav', '喜歡的活動'], ['enN', '英語階段'], ['mN', '數學程度'], ['tN', '打字程度'], ['stkN', '卡住的關卡', 1]
  ];
  function students(res) {
    let rows = res.stu.map(stuRow);
    if (stuQ) rows = rows.filter(r => (r.em + ' ' + r.who).toLowerCase().includes(stuQ.toLowerCase()));
    const k = stuSort.k;
    rows.sort((a, b) => { const va = a[k], vb = b[k]; const c = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb), 'zh-Hant'); return stuSort.desc ? -c : c; });
    return `<div class="card"><h2>👦👧 使用 3 天或登入 3 次以上的學生（${res.stu.length} 位）</h2>
      <p class="note">「卡住的關卡」＝開始 3 次以上還沒過；前面有 🔥 的是<b>努力卡關</b>（不同的 3 天以上、每天都試好幾次），最值得個別幫忙。三種登入方式（同步碼、信箱、Google）用同一個信箱就是同一位學生。「使用天數」＝有在學習小伙伴留下紀錄的日子；「登入次數」從這一版開始記（以前的登入沒有紀錄）。年班座號是學生參加線上測驗時自己填的。<b>學生資料是個資，請不要截圖外流。</b></p>
      <div class="row noprint"><input id="stQ" placeholder="🔍 找信箱或年班座號" value="${esc(stuQ)}" style="flex:1;min-width:200px"><span class="small">點欄位標題可以排序</span></div>
      <div class="tablewrap"><table><tr>${STU_COLS.map(c => `<th class="sort${c[2] ? ' n' : ''}" data-sort="${c[0]}">${c[1]}${stuSort.k === c[0] ? (stuSort.desc ? ' ▼' : ' ▲') : ''}</th>`).join('')}</tr>
      ${rows.map(r => `<tr><td>${esc(r.em)}<div class="noprint"><button class="small" data-tb="${esc(r.em)}">🕘 還原進度</button></div></td><td>${esc(r.who)}</td><td class="n">${r.d}</td><td class="n">${r.ln}</td><td>${esc(r.last)}</td><td class="n">${r.s}</td><td class="n">${r.xp}</td><td class="n">Lv${r.b}</td>
        <td>${esc(r.fav)}${r.games ? `<div class="small">🎮 ${esc(r.games)}</div>` : ''}</td>
        <td>${esc(r.en)}${r.enOther ? `<div class="small">${esc(r.enOther)}</div>` : ''}<div class="small">學過 ${r.ew} 個單字</div></td>
        <td>${esc(r.math)}${r.mg ? `<div class="small">精熟到 ${r.mg} 年級</div>` : ''}${r.mtop ? `<div class="small">最近最常練：${esc(r.mtop)}</div>` : ''}</td>
        <td>${esc(r.typ)}${r.tbest ? `<div class="small">最高分：${esc(r.tbest)}</div>` : ''}</td>
        <td>${r.stkN ? `<b class="warn">${r.stkN} 關</b><div class="small">${esc(r.stk)}</div>` : '<span class="small">—</span>'}</td></tr>`).join('') || `<tr><td colspan="${STU_COLS.length}">${stuQ ? '找不到' : '還沒有使用 3 天以上的學生'}</td></tr>`}
      </table></div></div>`;
  }
  // 下載成 CSV（前面加 BOM，Excel 打開中文不會變亂碼）
  function saveCsv(name, head, rows) {
    const safe = v => (typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v);   // 學生打的字如果是 = 開頭，Excel 會當成公式
    const q = v => '"' + String(v == null ? '' : safe(v)).replace(/"/g, '""') + '"';
    const lines = [head.map(q).join(',')].concat(rows.map(r => r.map(q).join(',')));
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return lines;
  }

  // ⑤ 🎨 小畫家成績（v3.83.0，雲端第 10 版）：每位學生的檢定分數、每一題得分、題目分析、闖關進度
  const mmss = t => t === '' || t == null ? '' : `${Math.floor(t / 60)}:${String(Math.round(t) % 60).padStart(2, '0')}`;
  function paintCsv(res, kind) {
    const P = res.paint, day = String(res.at).slice(0, 10);
    if (kind === 'q') {
      const qa = P.qa.slice().sort((a, b) => (a.cnt ? a.rate : 101) - (b.cnt ? b.rate : 101) || a.i - b.i);
      return saveCsv('小畫家題目分析_' + day + '.csv', ['題號', '題目', '配分', '作答人數（最近一次）', '拿滿分人數', '拿滿分比例', '平均得分', '按跳過人數', '平均花幾秒', '沒拿到分的學生'],
        qa.map(a => ['第' + (a.i + 1) + '題', a.n, a.p, a.cnt, a.full, a.cnt ? a.rate + '%' : '', a.cnt ? a.avg : '', a.skip, a.cnt ? a.avgSec : '', a.zero.join('、')]));
    }
    // v3.111.0（老師 12-28）：每考一次一列，依班級座號、日期時間（近→遠）排，班級座號下一欄是註冊信箱；和試算表「小畫家檢定成績」一樣的欄位
    if (P.att) return saveCsv('小畫家檢定成績_' + day + '.csv',
      ATT_HEAD.concat(P.cats.map(c => c[1] + '（' + c[2] + '）')).concat(P.q.map((x, i) => '第' + (i + 1) + '題 ' + x[0] + '（' + x[1] + '分）')),
      P.att.map(a => [a.cs, a.em, a.nm, a.d, a.s, a.no, mmss(a.t), HOW[a.h] || a.h || '', a.k + '／' + a.n, a.q ? a.sk : '（舊版沒記）', voidTxt(a), a.st || '', a.b || '', a.ip || '', a.dv || '']
        .concat(P.cats.map(c => (a.c || {})[c[0]] || 0)).concat(P.q.map((x, i) => a.q ? (+a.q[i] || 0) : ''))));
    // v3.110.0（雲端第 14 版）：一位學生一列，最近一次、前一次……
    const rows = P.rows.filter(r => r.n > 0), N = 10, nth = k => k === 0 ? '最近一次' : k === 1 ? '前一次' : `前 ${k} 次`, recH = [];
    for (let k = 0; k < N; k++) recH.push(nth(k) + '分數', nth(k) + '日期時間');
    return saveCsv('小畫家檢定成績_' + day + '.csv',
      ['座號／姓名', '信箱'].concat(recH).concat(['更早的分數（新→舊）', '檢定次數', '最高分', '進步（最近一次－第一次）', '魔法學院完成幾關（共 ' + P.lessons.length + ' 關）', '魔法學院總共練習幾次', '最近 30 天練習天數', '下一關', '鼓勵標章'])
        .concat(P.cats.map(c => '最近一次・' + c[1] + '（' + c[2] + '）')).concat(P.q.map((x, i) => '第' + (i + 1) + '題 ' + x[0] + '（' + x[1] + '分）')),
      rows.map(r => {
        const pv = r.pv || [[r.ld, r.l]], rec = [];
        for (let k = 0; k < N; k++) rec.push(pv[k] ? pv[k][1] : '', pv[k] ? pv[k][0] : '');
        return [r.w, r.em].concat(rec).concat([prevTxt(pv.slice(N)), r.n, r.b, r.imp == null ? '' : r.imp, r.nd, r.tot == null ? '' : r.tot, r.pd == null ? '' : r.pd, r.nx, (r.bd || []).join('、')])
          .concat(P.cats.map(c => (r.c || {})[c[0]] || 0)).concat(P.q.map((x, i) => r.q ? (+r.q[i] || 0) : ''));
      }));
  }
  // ⑨ 📖 30 分鐘閱讀評量：選試卷、選班級，看哪一題最多人錯、錯在哪個選項、先教哪一組（題目文字在 zh_exam_data.js）
  let rdF = -1, rdCls = '';
  const RX = window.PUPPY_READ_EXAM, rdClsOf = a => (/^[1-6]年\d+班/.exec(a.cs) || ['沒填班級'])[0];
  function readData(res) {
    const P = res.read, att = (P.att || []).filter(a => a.a && P.papers[a.f]);
    const fs = [...new Set(att.map(a => a.f))].sort((a, b) => a - b); if (!fs.includes(rdF)) rdF = fs.length ? fs[0] : -1;
    const inF = att.filter(a => a.f === rdF), cls = [...new Set(inF.map(rdClsOf))].sort((a, b) => a.localeCompare(b, 'zh-Hant', { numeric: true })); if (rdCls && !cls.includes(rdCls)) rdCls = '';
    const list = inF.filter(a => !rdCls || rdClsOf(a) === rdCls), one = list.filter(a => a.f1 && !a.vd);
    const Q = RX && RX.KEYS[rdF] ? RX.qs(RX.KEYS[rdF]) : [];
    const qa = Q.map((q, i) => { const c = [0, 0, 0, 0]; let no = 0; one.forEach(a => { const x = a.a[i]; if (x >= 0 && x < 4) c[x]++; else no++; }); const w = [1, 2, 3].sort((m, n) => c[n] - c[m])[0]; return { i, k: q[0], t: q[1], ans: q[2], why: q[4], c, no, rate: one.length ? Math.round(c[0] / one.length * 100) : 0, wrong: c[w] ? [q[3][w - 1][0], c[w]] : null }; });
    const sk = RX ? Object.keys(RX.SKILL).map(k => { const it = qa.filter(x => x.k === k), n = it.length; const low = one.filter(a => it.filter(x => a.a[x.i] === 0).length < n * .6); return { k, name: RX.SKILL[k][0], rate: it.length ? Math.round(it.reduce((s, x) => s + x.rate, 0) / n) : 0, low }; }) : [];
    return { P, fs, cls, list, one, qa, sk };
  }
  const nameOf = a => `${rdCls ? a.cs.replace(rdCls, '') : a.cs} ${a.nm}`.trim() || a.em;
  function readCsv(res, kind) {
    const D = readData(res), nm = `${D.P.papers[rdF]}${rdCls ? '_' + rdCls : ''}_${String(res.at).slice(0, 10)}.csv`;
    if (kind === 'q') return saveCsv('閱讀評量題目分析_' + nm, ['題號', '能力', '題目', '對的答案', '答對人數', '作答人數', '答對比例', '最多人選的錯誤選項', '選的人數', '沒作答人數'], D.qa.map(q => [q.i + 1, RX.SKILL[q.k][0], q.t.replace(/<[^>]*>/g, ''), q.ans, q.c[0], D.one.length, q.rate + '%', q.wrong ? q.wrong[0] : '', q.wrong ? q.wrong[1] : '', q.no]));
    return saveCsv('閱讀評量成績_' + nm, ['班級座號', '姓名', '信箱', '日期時間', '分數', '答對題數', '用時（分:秒）', '怎麼結束', '每卷第一次', '⚠️ 請確認'].concat(D.sk.map(k => k.name + '（得分）'), D.qa.map(q => '第' + (q.i + 1) + '題')),
      D.list.map(a => [a.cs, a.nm, a.em, a.d, a.s, a.k, mmss(a.t), HOW[a.h] || a.h, a.f1 ? '是' : '', voidTxt(a)].concat(D.sk.map(k => (a.c || {})[k.k] || 0), a.a.map(x => x === 0 ? '○' : x < 0 ? '沒作答' : '×'))));
  }
  function readTab(res) {
    if (!res.read) return `<div class="card"><h2>📖 30 分鐘閱讀評量</h2><p class="msg info">雲端程式還是舊版，看不到閱讀評量的成績。把新的 <b>雲端同步/Code.gs</b> 貼到 Apps Script 並部署新版本，再按「🔄 立刻更新」，這裡就會出現。還沒更新以前，有登入的學生成績會先存在他自己的進度裡，更新後就看得到。</p></div>`;
    const D = readData(res);
    if (!D.fs.length || !RX) return `<div class="card"><h2>📖 30 分鐘閱讀評量</h2><p class="msg info">還沒有學生考過。學生從「國語教室 → 閱讀島」選中年級或高年級，就能看到評量。</p></div>`;
    const avg = D.one.length ? Math.round(D.one.reduce((s, a) => s + a.s, 0) / D.one.length) : 0, cell = x => `<td class="qc ${x === 0 ? 'qf' : x < 0 ? '' : 'q0'}">${x === 0 ? '○' : x < 0 ? '－' : '×'}</td>`;
    const grp = D.sk.filter(k => k.low.length).sort((a, b) => a.rate - b.rate);
    return `<div class="card"><h2>📖 30 分鐘閱讀評量</h2>
      <div class="row noprint">${D.fs.map(f => `<button data-rdf="${f}" class="${f === rdF ? 'main' : ''}">${esc(D.P.papers[f])}</button>`).join('')}　<label>班級 <select id="rdCls"><option value="">全部</option>${D.cls.map(c => `<option${c === rdCls ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label><button id="rdCsv1">⬇️ 下載成績（Excel 可開）</button><button id="rdCsv2">⬇️ 下載題目分析</button></div>
      <p>${esc(D.P.papers[rdF])}${rdCls ? '　' + esc(rdCls) : ''}：考過 <b>${D.one.length}</b> 人，第一次平均 <b>${avg}</b> 分。</p>
      <p class="note">分析只算每個人<b>第一次</b>考這一卷的結果，因為第二次已經看過題目。這是課堂用的教學評量，不是標準化測驗：每種能力只有 3 或 4 題，請和平常的觀察一起看，不要只用這個分數決定分班或鑑定。</p></div>
      <div class="card"><h2>🎯 五種閱讀能力</h2><div class="tablewrap"><table><tr><th>能力</th><th style="width:40%">全體答對比例</th><th class="n">比例</th></tr>${D.sk.map(k => `<tr><td><b>${esc(k.name)}</b></td><td>${bar(k.rate, 100, k.rate < 60 ? 'orange' : '')}</td><td class="n">${k.rate}%</td></tr>`).join('')}</table></div></div>
      <div class="card"><h2>👥 建議先教哪一組</h2><p class="note">這一種能力答對不到六成的學生。同一位學生可能出現在好幾組。閱讀島有對應的練習：詞語島和句子島、尋寶島、推理島、重點島和結構島、評論島和查證島。</p>${grp.length ? grp.map(k => `<p><b>${esc(k.name)}</b>（${k.low.length} 人）：${k.low.map(a => esc(nameOf(a))).join('、')}</p>`).join('') : '<p>每種能力大家都答對六成以上。</p>'}</div>
      <div class="card"><h2>🧗 每一題答對比例（最多人錯的在上面）</h2><div class="tablewrap"><table><tr><th>題目</th><th>能力</th><th style="width:14%">答對比例</th><th>對的答案</th><th>最多人選的錯誤選項</th><th class="n">沒作答</th></tr>
      ${D.qa.slice().sort((a, b) => a.rate - b.rate || a.i - b.i).map(q => `<tr><td><b>第 ${q.i + 1} 題</b> ${q.t}<div class="small">${esc(q.why)}</div></td><td class="small">${esc(RX.SKILL[q.k][0])}</td><td>${bar(q.c[0], D.one.length || 1, q.rate < 50 ? 'orange' : '')}<span class="small">${q.rate}%（${q.c[0]} 人）</span></td><td>${esc(q.ans)}</td><td>${q.wrong ? `${esc(q.wrong[0])}（${q.wrong[1]} 人）` : '—'}</td><td class="n">${q.no}</td></tr>`).join('')}</table></div></div>
      <div class="card"><h2>📋 每次評量成績</h2><div class="tablewrap"><table class="pt"><tr><th>班級座號</th><th>姓名</th><th>信箱</th><th>日期時間</th><th class="n">分數</th><th>用時</th><th>怎麼結束</th><th>⚠️ 請確認</th>${D.qa.map(q => `<th class="qc">${q.i + 1}</th>`).join('')}</tr>
      ${D.list.map(a => `<tr class="${a.vd ? 'void' : a.alt ? 'warn' : ''}"><td>${esc(a.cs || '—')}</td><td>${esc(a.nm)}</td><td class="small">${esc(a.em)}${voidBtn(a)}</td><td class="small">${seenTxt(a)}${a.f1 || a.vd ? '' : '（再考）'}</td><td class="n main"><b>${a.s}</b></td><td class="small">${mmss(a.t)}</td><td class="small">${esc(HOW[a.h] || a.h || '')}</td><td class="small">${esc(voidTxt(a))}</td>${a.a.map(cell).join('')}</tr>`).join('')}</table></div></div>`;
  }
  const HOW = { end: '做完', submit: '交卷', time: '時間到', early: '提早交卷', leave: '中途離開（自動交卷）' };
  const ATT_HEAD = ['班級座號（這次填的）', '註冊信箱', '姓名（這次填的）', '日期時間', '分數', '這個帳號第幾次檢定', '用時（分:秒）', '怎麼結束', '完成題數', '沒做的題數', '⚠️ 請確認（這個帳號也填過的座號、其他要注意的）', '這次給的星星', '開始時間', '電腦 IP', '裝置代碼'];
  const voidTxt = a => (a.vd && !/不算/.test(a.alt || '') ? '老師標記：不算' + (a.alt ? '；' : '') : '') + ((a.vd ? a.alt : String(a.alt || '').replace(/^老師標記：不算；?/, '')) || '');
  // v3.136.0：沒登入考的成績可以標「不算」（可以恢復）；電腦 IP、開始時間
  const voidBtn = a => (a.g ? `<button class="vb noprint" data-void="${esc(a.g)}" data-v="${a.vd ? 0 : 1}">${a.vd ? '↩️ 恢復' : '🚫 不算'}</button>` : '');
  const pcTxt = a => esc(a.ip || '') + (a.dv ? `<div class="small" title="裝置代碼：同一台電腦、同一個瀏覽器的代碼一樣">${esc(a.dv)}</div>` : '');
  const seenTxt = a => esc(a.d) + (a.b ? `<div class="small">${esc(a.b.slice(11, 16))} 開始，用了 ${mmss(a.t)}</div>` : '');
  async function setVoid(id, v) {
    const res = RES && RES.res; if (!res) return;
    try { const r = await post('exSet', { id, v }); if (!r.ok) { topMsg(`<div class="msg bad">${ERR[r.err] || '沒有改成功，請再按一次。'}</div>`); return; } } catch (e) { topMsg('<div class="msg bad">📶 連不上雲端，沒有改成功，請再按一次。</div>'); return; }
    ['paint', 'scr', 'read'].forEach(k => ((res[k] || {}).att || []).forEach(a => { if (a.g === id) { if (v) a.vd = 1; else { delete a.vd; a.alt = voidTxt(a); } } }));
    topMsg(`<div class="msg ok">${v ? '🚫 這一筆標成「不算」了，不會列入統計；按「↩️ 恢復」可以改回來。' : '↩️ 恢復了。'}試算表和題目分析下一次整理時會跟著更新。</div>`); render();
  }

  // ⑥ 🧩 Scratch 能力檢測（v3.136.0，雲端第 17 版）：一人一列的學習診斷、題目分析、每次成績；可以只看一個班
  let scrCls = '';
  const RATE = [['待加強', 'q0'], ['基礎', 'qp'], ['精熟', 'qf']], rate = (g, p) => (p && g / p >= 0.8 ? 2 : p && g / p >= 0.5 ? 1 : 0), one = v => Math.round(v * 10) / 10;
  const clsOf = cs => (String(cs || '').match(/^\d年\d+班/) || [''])[0];
  function scrData(res, cls) {
    const S = res.scr, att = S.att.filter(a => !cls || clsOf(a.cs) === cls), by = {};
    att.forEach(a => { if (a.vd || !a.q) return; const k = a.g ? a.cs + '|' + a.nm : a.em, x = by[k] || (by[k] = { last: a, all: [] }); x.all.push(a); if (a.d > x.last.d) x.last = a; });
    const seat = s => String(s || '').replace(/\d+/g, d => d.padStart(4, '0'));
    const ppl = Object.values(by).map(x => { const a = x.last, k = {}, c = {}; S.skills.forEach(s => { k[s[0]] = 0; }); S.cats.forEach(s => { c[s[0]] = 0; }); S.q.forEach((q, i) => { c[q[2]] += +a.q[i] || 0; k[q[3]] += +a.q[i] || 0; }); return { cs: a.cs, nm: a.nm, em: a.em, d: a.d, s: a.s, h: a.h, n: x.all.length, b: Math.max(...x.all.map(y => y.s)), k, c, a }; }).sort((x, y) => (seat(x.cs) < seat(y.cs) ? -1 : seat(x.cs) > seat(y.cs) ? 1 : 0));
    const skP = {}; S.q.forEach(q => { skP[q[3]] = (skP[q[3]] || 0) + q[1]; });
    const qa = S.q.map((q, i) => { const g = ppl.map(p => +p.a.q[i] || 0), m = {}; let none = 0; ppl.forEach((p, j) => { if (g[j] >= q[1]) return; const w = (p.a.a || [])[i]; if (w === -1) none++; else if (w > 0 && q[4][w - 1]) m[q[4][w - 1]] = (m[q[4][w - 1]] || 0) + 1; }); const full = g.filter(x => x >= q[1]).length; return { i, n: q[0], p: q[1], c: q[2], k: q[3], cnt: ppl.length, full, rate: ppl.length ? Math.round(full / ppl.length * 100) : 0, avg: ppl.length ? one(g.reduce((t, x) => t + x, 0) / ppl.length) : 0, none, mis: Object.entries(m).sort((x, y) => y[1] - x[1]), zero: ppl.filter((p, j) => g[j] <= 0).map(p => (p.cs + ' ' + p.nm).trim()) }; }).sort((x, y) => x.rate - y.rate || x.avg / x.p - y.avg / y.p || x.i - y.i);
    return { S, att, ppl, qa, skP };
  }
  const weak = (S, p) => S.cats.filter(c => rate(p.c[c[0]], c[2]) === 0).map(c => `${c[1]}（第 ${c[3]} 章）`).join('、');
  function scrCsv(res, kind) {
    const D = scrData(res, scrCls), S = D.S, nm = kind === 'd' ? 'Scratch學習診斷' : 'Scratch檢測成績', file = `${nm}_${scrCls ? scrCls + '_' : ''}${String(res.at).slice(0, 10)}.csv`;
    if (kind === 'd') return saveCsv(file, ['班級座號', '姓名', '註冊信箱', '最近一次', '分數', '考幾次', '最高分'].concat(S.skills.map(k => '能力：' + k[1]), S.cats.map(c => '主題：' + c[1]), ['建議先補強']), D.ppl.map(p => [p.cs, p.nm, p.em, p.d, p.s, p.n, p.b].concat(S.skills.map(k => RATE[rate(p.k[k[0]], D.skP[k[0]])][0]), S.cats.map(c => RATE[rate(p.c[c[0]], c[2])][0]), [weak(S, p)])));
    return saveCsv(file, ['班級座號', '姓名', '註冊信箱', '交卷時間', '分數', '第幾次', '開始時間', '用時（分:秒）', '怎麼結束', '卷別', '電腦 IP', '裝置代碼', '⚠️ 請確認'].concat(S.q.map((q, i) => `第${i + 1}題 ${q[0]}（${q[1]}分）`)), D.att.map(a => [a.cs, a.nm, a.em, a.d, a.s, a.no, a.b || '', mmss(a.t), HOW[a.h] || a.h, '甲乙丙'[a.f] || '', a.ip || '', a.dv || '', voidTxt(a)].concat(S.q.map((q, i) => (a.q ? +a.q[i] || 0 : '')))));
  }
  function scr(res) {
    if (!res.scr) return `<div class="card"><h2>🧩 Scratch 能力檢測成績</h2><p class="msg info">還沒有資料。如果剛部署好雲端程式，請按上面的「🔄 立刻更新」整理一次。<br>還沒部署的話，請把新的 <b>雲端同步/Code.gs（第 17 版）</b>貼到 Apps Script 並部署新版本。學生現在就可以先考，成績會先留在他們的進度（有登入）或那台電腦（沒登入），雲端更新後自動補上。</p></div>`;
    const all = [...new Set(res.scr.att.map(a => clsOf(a.cs)).filter(Boolean))]; if (scrCls && !all.includes(scrCls)) scrCls = '';
    const D = scrData(res, scrCls), S = D.S, n = D.ppl.length, avg = n ? Math.round(D.ppl.reduce((t, p) => t + p.s, 0) / n) : 0, cn = Object.fromEntries(S.cats.map(c => [c[0], c[1]])), kn = Object.fromEntries(S.skills.map(k => [k[0], k[1]]));
    const row = (name, sum, p) => { const v = n ? sum / n : 0, r = rate(v, p); return `<tr><td>${esc(name)}</td><td style="width:45%">${bar(v, p, r === 0 ? 'orange' : r === 1 ? 'blue' : '')}</td><td class="n">${one(v)}／${p}</td><td><span class="qc ${RATE[r][1]}">${RATE[r][0]}</span></td></tr>`; };
    const cell = (g, p) => { const r = rate(g, p); return `<td class="qc ${RATE[r][1]}" title="${one(g)}／${p} 分">${RATE[r][0]}</td>`; }, qcell = (g, p) => (g === '' ? '<td class="qc"></td>' : `<td class="qc ${g >= p ? 'qf' : g > 0 ? 'qp' : 'q0'}">${g}</td>`);
    return `<div class="card"><h2>🧩 Scratch 能力檢測成績</h2>
      <div class="row noprint"><label>看哪一班：<select id="scCls"><option value="">全部</option>${all.map(c => `<option${c === scrCls ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label><button id="scCsvD">⬇️ 下載學習診斷</button><button id="scCsvS">⬇️ 下載每次成績</button>${RES.url ? '<button id="stSheet2">📊 開啟 Google 試算表</button>' : ''}</div>
      ${n ? `<p>${scrCls ? esc(scrCls) + ' ' : ''}考過的學生 <b>${n}</b> 位，最近一次平均 <b>${avg}</b> 分。</p>` : '<p class="msg info">還沒有學生考過。</p>'}
      <p class="note">精熟＝拿到八成以上，基礎＝五成以上，待加強＝不到五成。每位學生用<b>最近一次</b>的成績；標「不算」的不列入。</p></div>
      ${n ? `<div class="card"><h2>📊 全班的強項和弱項</h2><div class="two"><div><h3>四種能力</h3><table>${S.skills.map(k => row(k[1], D.ppl.reduce((t, p) => t + p.k[k[0]], 0), D.skP[k[0]])).join('')}</table></div><div><h3>八個主題（數字是積木教室的章節）</h3><table>${S.cats.map(c => row(`${c[1]}（${c[3]}）`, D.ppl.reduce((t, p) => t + p.c[c[0]], 0), c[2])).join('')}</table></div></div></div>
      <div class="card"><h2>🩺 每位學生的學習診斷</h2><p class="note">把滑鼠移到格子上可以看得幾分。</p><div class="tablewrap"><table class="pt"><tr><th>班級座號</th><th>姓名</th><th class="n">分數</th><th class="n">次數</th>${S.skills.map(k => `<th class="qc">${esc(k[1])}</th>`).join('')}${S.cats.map(c => `<th class="qc">${esc(c[1])}</th>`).join('')}</tr>
      ${D.ppl.map(p => `<tr><td>${esc(p.cs || '—')}</td><td>${esc(p.nm)}</td><td class="n main"><b>${p.s}</b></td><td class="n">${p.n}</td>${S.skills.map(k => cell(p.k[k[0]], D.skP[k[0]])).join('')}${S.cats.map(c => cell(p.c[c[0]], c[2])).join('')}</tr>`).join('')}</table></div></div>
      <div class="card"><h2>🧗 哪一題最多人卡住、錯在哪裡</h2><div class="tablewrap"><table><tr><th>題目</th><th>主題／能力</th><th style="width:14%">拿滿分比例</th><th class="n">平均分</th><th>常見的錯</th><th>沒拿到分的學生</th></tr>
      ${D.qa.map(a => `<tr><td><b>第 ${a.i + 1} 題</b> ${esc(a.n)}</td><td class="small">${esc(cn[a.c])}<br>${esc(kn[a.k])}</td><td>${bar(a.full, a.cnt, a.rate < 50 ? 'orange' : '')}<span class="small">${a.rate}%（${a.full} 人）</span></td><td class="n">${a.avg}／${a.p}</td><td class="small">${a.mis.map(m => `${esc(m[0])}（${m[1]} 人）`).concat(a.none ? [`沒作答（${a.none} 人）`] : []).join('<br>') || '—'}</td><td class="small">${esc(a.zero.slice(0, 40).join('、')) || '—'}</td></tr>`).join('')}</table></div></div>` : ''}
      ${D.att.length ? `<div class="card"><h2>📋 每次檢測成績（每考一次一列）</h2>${EXNOTE}<div class="tablewrap"><table class="pt"><tr><th>班級座號</th><th>姓名</th><th>註冊信箱</th><th>交卷時間</th><th class="n">分數</th><th>怎麼結束</th><th>電腦</th><th>⚠️ 請確認</th>${S.q.map((q, i) => `<th class="qc" title="第${i + 1}題 ${esc(q[0])}（${q[1]}分）">${i + 1}</th>`).join('')}</tr>
      ${D.att.map(a => `<tr class="${a.vd ? 'void' : a.alt ? 'warn' : ''}"><td>${esc(a.cs || '—')}</td><td>${esc(a.nm)}</td><td class="small">${esc(a.em)}${voidBtn(a)}</td><td class="small">${seenTxt(a)}</td><td class="n main"><b>${a.s}</b></td><td class="small">${esc(HOW[a.h] || a.h || '')}</td><td class="small">${pcTxt(a)}</td><td class="small">${voidTxt(a) ? `<b class="down">${esc(voidTxt(a))}</b>` : ''}</td>${S.q.map((q, i) => qcell(a.q ? a.q[i] : '', q[1])).join('')}</tr>`).join('')}</table></div></div>` : ''}`;
  }
  const EXNOTE = '<p class="note">「（沒登入）」是沒有登入就考的學生，姓名、座號是他自己填的。同座號不同姓名、同時在考兩份會標「⚠️」。確定是亂填或重複的，按「🚫 不算」就不列入統計（隨時可以恢復）。座號填錯的，可以到試算表「檢定成績（沒登入）」直接改班級座號。<br>「電腦」是電腦教室的內部 IP（那台電腦有設定才會有）和裝置代碼。</p>';
  const prevTxt = pv => (pv || []).map(x => `${String(x[0]).slice(5, 16).replace('-', '/')} ${x[1]}分`).join('、');
  const practice = r => (+r.tot || 0) + (+r.n || 0) * 3;    // 多練習排行：魔法學院每練一次 1 分、每考一次檢定 3 分
  function paint(res) {
    const P = res.paint;
    if (!P) return `<div class="card"><h2>🎨 小畫家成績</h2><p class="msg info">雲端程式還是舊版。把新的 <b>雲端同步/Code.gs（第 10 版）</b>貼到 Apps Script 並部署新版本，按「🔄 立刻更新」後這裡就會出現小畫家成績；Google 試算表也會自動多 4 個分頁。</p></div>`;
    const tested = P.rows.filter(r => r.n > 0), withQ = tested.filter(r => r.q);
    const qa = P.qa.slice().sort((a, b) => (a.cnt ? a.rate : 101) - (b.cnt ? b.rate : 101) || a.i - b.i);
    const guests = new Set((P.att || []).filter(a => a.g && !a.vd).map(a => a.cs + '|' + a.nm)).size;
    const cell = (g, i) => g === '' || g == null ? '<td class="qc"></td>' : `<td class="qc ${g >= P.q[i][1] ? 'qf' : g > 0 ? 'qp' : 'q0'}">${g}</td>`;
    const nw = !!P.att;     // 雲端第 15 版才有「每次檢定一列」
    const avg = tested.length ? Math.round(tested.reduce((s, r) => s + (+r.l || 0), 0) / tested.length) : 0;
    const top = P.rows.filter(r => practice(r) > 0).sort((a, b) => practice(b) - practice(a) || (b.pd || 0) - (a.pd || 0)).slice(0, 10);
    const impTxt = v => v === '' || v == null ? '—' : v > 0 ? `<b class="up">+${v}</b>` : v < 0 ? `<span class="down">${v}</span>` : '0';
    return `<div class="card"><h2>🎨 小畫家能力檢定成績</h2>
      <div class="row noprint"><button id="stPcCsv">⬇️ 下載小畫家成績（Excel 可開）</button><button id="stPqCsv">⬇️ 下載題目分析</button>${RES.url ? '<button id="stSheet2">📊 開啟 Google 試算表</button>' : ''}</div>
      <p class="note">Google 試算表裡也有一樣的資料（自動更新）：「小畫家檢定成績」（<b>每考一次一列</b>，照班級座號、日期時間由近到遠排，班級座號下一欄是註冊信箱）「小畫家題目分析」「小畫家闖關進度」（練習量、進步、鼓勵標章）3 個分頁。老師對照上課時間，自己挑要記哪一次；同一個帳號填過別的班級座號會標「⚠️」。格子顏色：<span class="qf">　滿分　</span> <span class="qp">　部分分　</span> <span class="q0">　0 分　</span>。</p>
      ${!nw ? `<p class="msg info">這份成績是 ${esc(String(res.at || '').slice(5, 16))} 用舊版雲端程式整理的，還沒有「每考一次一列」和填錯座號的提醒。<br>請按上面的「🔄 立刻更新」重新整理一次（剛整理過要等 5 分鐘）。如果更新後還看到這段，代表 Apps Script 還沒部署 <b>雲端同步/Code.gs（第 15 版）</b>：打開部署網址要看到 <code>"v":15</code>。</p>` : ''}
      ${guests ? `<p>沒登入就考的學生 <b>${guests}</b> 位（列在下面的每次成績裡）。</p>` : ''}${tested.length ? `<p>${guests ? '有登入、' : ''}考過的學生 <b>${tested.length}</b> 位，最近一次平均 <b>${avg}</b> 分。${tested.length > withQ.length ? `<span class="small">（有 ${tested.length - withQ.length} 位最近一次是舊版紀錄，沒有每一題的分數）</span>` : ''}</p>` : guests ? '' : '<p class="msg info">還沒有學生考過小畫家能力檢定。</p>'}</div>
      ${withQ.length || guests ? `<div class="card"><h2>🧗 哪一題最多人卡住（最近一次）</h2><p class="note">拿滿分比例低的排在上面。「沒拿到分的學生」可以直接找來個別指導。</p>
      <div class="tablewrap"><table><tr><th>題目</th><th class="n">配分</th><th class="n">作答</th><th style="width:16%">拿滿分比例</th><th class="n">平均分</th><th class="n">按跳過</th><th class="n">平均秒數</th><th>沒拿到分的學生</th></tr>
      ${qa.filter(a => a.cnt).map(a => `<tr><td><b>第 ${a.i + 1} 題</b> ${esc(a.n)}</td><td class="n">${a.p}</td><td class="n">${a.cnt}</td><td>${bar(a.full, a.cnt, a.rate < 50 ? 'orange' : '')}<span class="small">${a.rate}%（${a.full} 人）</span></td><td class="n">${a.avg}</td><td class="n">${a.skip}</td><td class="n">${a.avgSec}</td><td class="small">${esc(a.zero.join('、')) || '—'}</td></tr>`).join('')}
      </table></div></div>` : ''}
      ${top.length ? `<div class="card"><h2>🏆 願意多練習的學生</h2><p class="note">照練習量排（魔法學院每練一關算 1、每考一次檢定算 3），可以在課堂上公開表揚。鼓勵標章：${(P.badges || []).map(b => esc(b[0] + ' ' + b[1])).join('、') || '（雲端第 14 版才有）'}。</p>
      <ol class="rank">${top.map(r => `<li><b>${esc(r.w || r.em)}</b>　魔法學院 ${r.nd}／${P.lessons.length} 關${r.tot != null ? `、練了 ${r.tot} 次` : ''}${r.pd ? `、最近 30 天 ${r.pd} 天` : ''}、檢定 ${r.n} 次${r.imp !== '' && r.imp != null && r.n >= 2 ? `（進步 ${impTxt(r.imp)}）` : ''}${(r.bd || []).length ? `　<span class="badge">${esc(r.bd.join(' '))}</span>` : ''}</li>`).join('')}</ol></div>` : ''}
      ${nw && P.att.length ? `<div class="card"><h2>📋 每次檢定成績（每考一次一列）</h2><p class="note">照<b>這次填的班級座號</b>、日期時間由近到遠排。班級座號下一欄是註冊信箱：同一個信箱出現在不同班級座號，就是有一次填錯了（「⚠️ 請確認」那欄會寫出來）。題目欄是這一次每一題的得分，把滑鼠移到題號上可以看題目名稱。</p>${EXNOTE}
      <div class="tablewrap"><table class="pt"><tr><th>班級座號</th><th>註冊信箱</th><th>姓名</th><th>日期時間</th><th class="n">分數</th><th class="n">第幾次</th><th>怎麼結束</th><th>電腦</th><th>⚠️ 請確認</th>${P.q.map((x, i) => `<th class="qc" title="第${i + 1}題 ${esc(x[0])}（${x[1]}分）">${i + 1}</th>`).join('')}</tr>
      ${P.att.map(a => `<tr${a.vd ? ' class="void"' : a.alt ? ' class="warn"' : ''}><td>${esc(a.cs || '—')}</td><td class="small">${esc(a.em)}${voidBtn(a)}</td><td>${esc(a.nm)}</td><td class="small">${seenTxt(a)}</td><td class="n main"><b>${a.s}</b></td><td class="n">${a.no}</td><td class="small">${esc(HOW[a.h] || a.h || '')}</td><td class="small">${pcTxt(a)}</td><td class="small">${voidTxt(a) ? `<b class="down">${esc(voidTxt(a))}</b>` : ''}</td>${P.q.map((x, i) => cell(a.q ? a.q[i] : '', i)).join('')}</tr>`).join('')}
      </table></div></div>` : ''}
      ${!nw && tested.length ? `<div class="card"><h2>📋 每位學生的成績</h2><p class="note">「最近一次」下面小字是日期時間；「之前每次」由近到遠排（日期 時間 分數），上課考的是哪一次，對照時間就找得到。題目欄是最近一次的得分，把滑鼠移到題號上可以看題目名稱。</p>
      <div class="tablewrap"><table class="pt"><tr><th>座號／姓名</th><th class="n">最近一次</th><th>之前每次（近→遠）</th><th class="n">次數</th><th class="n">進步</th><th class="n">魔法學院</th><th>標章</th>${P.q.map((x, i) => `<th class="qc" title="第${i + 1}題 ${esc(x[0])}（${x[1]}分）">${i + 1}</th>`).join('')}</tr>
      ${tested.map(r => `<tr><td>${esc(r.w || r.em)}${r.w ? `<div class="small">${esc(r.em)}</div>` : ''}</td><td class="n main"><b>${r.l}</b><div class="small">${esc(String(r.ld || '').slice(5, 16).replace('-', '/'))}</div></td><td class="small">${esc(prevTxt((r.pv || []).slice(1))) || '—'}</td><td class="n">${r.n}</td><td class="n">${impTxt(r.imp)}</td><td class="n">${r.nd}／${P.lessons.length}${r.tot != null ? `<div class="small">練 ${r.tot} 次</div>` : ''}</td><td class="small">${esc((r.bd || []).map(b => b.slice(0, 2)).join(''))}</td>${P.q.map((x, i) => cell(r.q ? r.q[i] : '', i)).join('')}</tr>`).join('')}
      </table></div></div>` : ''}`;
  }
  function csv(res) {
    const rows = res.stu.map(stuRow);
    const head = ['信箱', '年班座號', '使用天數', '登入次數', '上線天數', '最後使用', '星星', '經驗值', '親密度Lv', '解鎖夥伴', '喜歡的活動', '最常玩的遊戲', '英語（目前路線）', '英語（其他路線）', '學過單字', '數學', '數學精熟到幾年級', '最近最常練', '打字', '打字最高分', '卡住的關卡（開始3次以上還沒過）'];
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lines = [head.map(q).join(',')].concat(rows.map(r => [r.em, r.who, r.d, r.ln, r.ld, r.last, r.s, r.xp, r.b, r.pu, r.fav, r.games, r.en, r.enOther, r.ew, r.math, r.mg || '', r.mtop, r.typ, r.tbest, r.stk].map(q).join(',')));
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = '學生名單_' + String(res.at).slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ④ 遊樂場要加關卡嗎
  function verdict(g) {
    if (g.random) return ['gray', '題目每次不一樣，不用加關卡'];
    if (g.players < 3) return ['blue', '玩的人還太少，先不用加（可以先推廣）'];
    const rate = g.near / g.players;
    if (rate >= 0.3 || (g.all >= 3 && g.all / g.players >= 0.2)) return ['red', '急需加關卡：很多人快破完了'];
    if (rate >= 0.15 || g.levels <= 6) return ['orange', '可以考慮加關卡'];
    return ['green', '關卡還夠玩'];
  }
  function levels(res) {
    const gs = gameStats(res).map(g => Object.assign(g, { v: verdict(g) }));
    const order = { red: 0, orange: 1, green: 2, blue: 3, gray: 4 };
    gs.sort((a, b) => order[a.v[0]] - order[b.v[0]] || (b.players ? b.near / b.players : 0) - (a.players ? a.near / a.players : 0) || b.players - a.players);
    const red = gs.filter(g => g.v[0] === 'red'), orange = gs.filter(g => g.v[0] === 'orange');
    return `<div class="card"><h2>🎮 遊樂場（益智挑戰＋實驗室）哪些要加關卡</h2>
      <p class="note">「快破完」＝過了 8 成以上的關卡。快破完的人越多，越需要加新關卡。題目每次都不一樣的遊戲（數獨、24 點、五子棋…）不用加關卡。</p>
      <div class="msg ${red.length ? 'bad' : 'ok'}">${red.length ? `🔴 建議先加關卡：${red.map(g => esc(g.name)).join('、')}` : '🟢 目前沒有「急需加關卡」的遊戲。'}${orange.length ? `<br>🟠 可以考慮：${orange.map(g => esc(g.name)).join('、')}` : ''}</div>
      <div class="tablewrap"><table><tr><th>遊戲</th><th class="n">關卡數</th><th class="n">玩過的人</th><th class="n">平均過幾關</th><th class="n">快破完</th><th class="n">全破</th><th style="width:16%">快破完的比例</th><th>建議</th></tr>
      ${gs.map(g => `<tr><td>${esc(g.name)} <span class="small">${g.lab ? '實驗室' : ''}</span></td><td class="n">${g.levels}</td><td class="n">${g.players}</td><td class="n">${g.players ? g.avg.toFixed(1) : '—'}</td><td class="n">${g.random ? '—' : g.near}</td><td class="n">${g.random ? '—' : g.all}</td><td>${g.random ? '' : bar(g.near, g.players || 1, 'orange')}</td><td><span class="tag ${g.v[0]}">${esc(g.v[1])}</span></td></tr>`).join('')}
      </table></div></div>`;
  }

  // ⑦ 🕘 還原學生進度（v3.90.0，雲端第 11 版）：雲端每天自動備份，老師找到學生、選一天換回去
  let tbQ = '', tbRes = null, tbMsg = '', tbAllMsg = '', tbBusy = false;
  function restore() {
    const L = tbRes && tbRes.list;
    return `<div class="card"><h2>🕘 還原學生進度</h2>
      <p class="note">雲端每天自動備份每位學生的進度，留最近 7 份（有玩的日子才會多一份），也可以按下面的「立刻備份全部」。找到學生，選要換回哪一天就好。<br>還原前請學生<b>先關掉網頁</b>，換好後再打開。</p>
      <div class="row"><input id="tbQ" placeholder="🔍 學生的帳號或信箱（至少 2 個字）" value="${esc(tbQ)}" autocomplete="off" style="flex:1;min-width:220px"><button class="main" id="tbGo"${tbBusy ? ' disabled' : ''}>找學生</button></div>
      ${tbMsg}</div>
      <div class="card"><h3>💾 立刻備份全部學生</h3>
        <p class="note">把每位學生<b>現在</b>雲端上的進度都留一份（標示「手動」）。手動備份另外留最近 3 份，不會擠掉每天的自動備份。學生可以照常使用。</p>
        <div class="row"><button class="main" id="tbAll"${tbBusy ? ' disabled' : ''}>💾 立刻備份全部</button></div>${tbAllMsg}</div>
      ${!L ? '' : !L.length ? '<div class="card"><p>找不到這位學生。只有登入過雲端的學生才有備份。</p></div>' : L.map((s, i) => `<div class="card"><h3>${esc(s.email)}</h3>
        <p>現在的進度：⭐ <b>${+s.stars}</b>　經驗值 <b>${+s.xp}</b>　<span class="small">最後存檔 ${esc(s.updated || '還沒存過')}</span></p>
        ${s.bk.length ? `<div class="tablewrap"><table><tr><th>哪一天的進度</th><th class="n">星星</th><th class="n">經驗值</th><th></th></tr>
          ${s.bk.map((b, j) => `<tr><td><b>${esc(b.t)}</b>${b.man ? ' <span class="tag blue">手動</span>' : ''}</td><td class="n">${+b.stars}</td><td class="n">${+b.xp}</td><td><button data-tbr="${i},${j}"${tbBusy ? ' disabled' : ''}>換回這一天</button></td></tr>`).join('')}</table></div>`
          : '<p class="note">還沒有備份（要在備份功能開始後，不同天玩過才會有）。</p>'}</div>`).join('') + (tbRes.more ? '<p class="note">還有其他符合的學生，請打完整一點的帳號。</p>' : '')}`;
  }
  async function tbFind(keepMsg) {
    if (tbBusy) return;
    if (tbQ.trim().length < 2) { tbMsg = '<div class="msg bad">請至少輸入 2 個字。</div>'; render(); return; }
    tbBusy = true; if (!keepMsg) { tbMsg = '<div class="msg info">尋找中…</div>'; tbRes = null; } render();
    try {
      const r = await post('tbFind', { q: tbQ.trim() });
      if (r.ok) { tbRes = r; if (!keepMsg) tbMsg = ''; } else { tbRes = null; tbMsg = `<div class="msg bad">${ERR[r.err] || '雲端暫時不能用，請再按一次。'}</div>`; }
    } catch (e) { tbMsg = '<div class="msg bad">📶 連不上雲端，請確認網路後再按一次。</div>'; }
    tbBusy = false; render();
  }
  async function tbRestore(s, b) {
    if (tbBusy || !window.confirm(`要把 ${s.email} 換回 ${b.t} 的進度嗎？\n\n現在：⭐ ${s.stars}、經驗值 ${s.xp}\n換回：⭐ ${b.stars}、經驗值 ${b.xp}\n\n現在的進度也會留一份，選錯了可以再換回來。`)) return;
    tbBusy = true; tbMsg = '<div class="msg info">還原中…</div>'; render();
    let good = false;
    try {
      const r = await post('tbRestore', { id: s.id, rev: b.rev });
      good = r.ok;
      tbMsg = r.ok ? `<div class="msg ok">✅ ${esc(s.email)} 已經換回 ${esc(b.t)} 的進度。請學生重新打開網頁。</div>` : `<div class="msg bad">${ERR[r.err] || '沒有換成功，請再按一次。'}</div>`;
    } catch (e) { tbMsg = '<div class="msg bad">📶 連不上雲端，不確定有沒有換成功。請再找一次這位學生，看看現在的進度。</div>'; }
    tbBusy = false;
    if (good) tbFind(true); else render();
  }
  // 一批一批備份，直到雲端說做完；中間斷線會自動再試，還是不行就從那裡接著做
  let tbAfter = '', tbSum = null;
  async function tbAll() {
    if (tbBusy) return;
    tbBusy = true;
    if (!tbSum) { tbSum = { saved: 0, same: 0, bad: 0 }; tbAfter = ''; }
    let fails = 0, done = false, err = '', total = 0;
    tbAllMsg = '<div class="msg info">備份中，請不要關掉這一頁…</div>'; render();
    while (!done && !err) {
      let r = null;
      try { r = await post('tbAll', { after: tbAfter }); } catch (e) { r = null; }
      if (r && r.ok) {
        fails = 0; total = r.total; ['saved', 'same', 'bad'].forEach(k => { tbSum[k] += r[k]; });
        if (r.next) { tbAfter = r.next; tbAllMsg = `<div class="msg info">備份中，請不要關掉這一頁… ${r.pos}／${total} 位</div>`; render(); } else done = true;
      } else if (r && ERR[r.err]) err = ERR[r.err];
      else if (++fails >= 3) err = '📶 連不上雲端，還沒備份完。請再按一次，會從剛才的地方接著做。';
      else await new Promise(res => setTimeout(res, 3000));
    }
    if (done) {
      const t = tbSum; tbSum = null;
      tbAllMsg = !total ? '<div class="msg info">雲端還沒有學生的進度可以備份。</div>'
        : `<div class="msg ${t.bad ? 'bad' : 'ok'}">${t.bad ? '⚠️' : '✅'} 備份完成：新備份 ${t.saved} 位${t.same ? `，${t.same} 位的進度沒有變，之前已經備份過` : ''}${t.bad ? `。有 ${t.bad} 位沒有備份成功，請再按一次` : ''}。</div>`;
    } else tbAllMsg = `<div class="msg bad">${err}</div>`;
    tbBusy = false;
    if (done && tbRes) tbFind(true); else render();
  }
  function bindRestore() {
    document.querySelectorAll('[data-tb]').forEach(b => b.onclick = () => { tbQ = b.dataset.tb; tab = 'restore'; tbFind(); });
    const i = $('tbQ'); if (!i) return;
    i.oninput = () => { tbQ = i.value; };
    i.onkeydown = ev => { if (ev.key === 'Enter' && !ev.isComposing) tbFind(); };
    $('tbGo').onclick = () => tbFind();
    $('tbAll').onclick = tbAll;
    document.querySelectorAll('[data-tbr]').forEach(b => b.onclick = () => { const [x, y] = b.dataset.tbr.split(',').map(Number), s = tbRes.list[x]; tbRestore(s, s.bk[y]); });
  }

  // ⑧ 🔥 近七天熱衷排行（v3.134.0，老師 12-29；雲端第 17 版 hotRank_ 算好的 res.hot）
  const favTxt = x => (x.fav || []).map(k => (SUBJ[k] || k).replace(/^\S+\s/, '')).join('、');
  function hot(res) {
    const H = res.hot;
    if (!H || !H.list) return `<div class="card"><h2>🔥 近七天最熱衷的前 30 名</h2><p class="note">⚠️ 還沒有排行資料。請先按上面的「🔄 立刻更新」。${H && H.err ? '雲端這次沒有算成功：' + esc(H.err) : '還是沒有的話，表示雲端程式是舊版，要把第 17 版的 Code.gs 貼到 Apps Script 並部署新版本。'}</p></div>`;
    const md = d => esc(String(d).slice(5).replace('-', '/')), approx = H.list.some(x => x.ap);
    return `<div class="card"><h2>🔥 近七天最熱衷的前 30 名（${md(H.from)}～${md(H.to)}）</h2>
      <p class="note">這七天有使用的學生一共 <b>${H.n}</b> 位。只算<b>這七天內增加的</b>，不看累積總數，所以新學生和老學生一樣公平。<b>名單是學生個資，請不要截圖外流。</b></p>
      <div class="row noprint"><button id="hotCsv" ${H.list.length ? '' : 'disabled'}>⬇️ 下載排行（Excel 可開）</button><button id="hotMail" ${H.list.length ? '' : 'disabled'}>📋 複製這些信箱</button></div>
      ${H.left ? `<p class="note">⚠️ 還有 ${H.left} 位學生的星星沒算完，下一次更新會接著算，名次可能會變。</p>` : ''}
      <div class="tablewrap"><table><tr><th class="n">名次</th><th>信箱</th><th>年班座號</th><th class="n">熱衷分數</th><th class="n">用了幾天</th><th class="n">經驗值</th><th class="n">星星</th><th class="n">登入次數（參考）</th><th>最常做的</th></tr>
      ${H.list.map(x => `<tr><td class="n"><b>${x.no}</b></td><td>${esc(x.em)}</td><td>${esc(x.who)}</td><td class="n main"><b>${x.sc.toFixed(1)}</b><div class="small">${x.p[0]}＋${x.p[1]}＋${x.p[2]}</div></td><td class="n">${x.d} 天</td><td class="n">+${x.xp}</td><td class="n">+${x.st}${x.ap ? `<div class="small">※ 從 ${md(x.ap)} 起</div>` : ''}</td><td class="n">${x.lg}</td><td>${esc(favTxt(x))}</td></tr>`).join('') || '<tr><td colspan="9">這七天還沒有人使用</td></tr>'}</table></div>
      ${approx ? '<p class="note">※ 這位學生沒有七天以前的備份，星星只能從那一天開始算，實際可能更多。每天有備份以後就會準。</p>' : ''}
      <h3>分數怎麼算（滿分 100，表格裡的小字依序是三項得分）</h3>
      <ul class="note"><li><b>使用天數 40 分</b>：七天裡有幾天在用，7 天都用拿滿分。</li><li><b>經驗值 40 分</b>：看這七天增加的經驗值，贏過越多同學分數越高。經驗值最能反映練習了多少。</li><li><b>星星 20 分</b>：看這七天賺到的星星，花掉的不扣。有些星星是禮物盒或扭蛋抽到的，有運氣成分，所以比重較低。</li>
        <li><b>登入次數不計分</b>：學生登入過就會一直保持登入，天天用的學生可能只登入 1 次，用公用電腦的學生卻每次都要登入。所以改用「使用天數」，登入次數只列出來參考${H.lf ? `（從 ${md(H.lf)} 開始記錄）` : '（還沒有紀錄）'}。</li></ul>
      ${(H.ex || []).length ? `<details class="noprint"><summary>沒有排進去的帳號（${H.ex.length} 個）</summary><p class="small">${H.ex.map(e => esc(e[0]) + '（' + esc(e[1]) + '）').join('、')}</p></details>` : ''}</div>`;
  }
  function hotCsv(res) {
    const H = res.hot;
    return saveCsv(`近七天熱衷排行_${H.from}_${H.to}.csv`, ['名次', '信箱', '年班座號', '熱衷分數', '七天用了幾天', '七天增加的經驗值', '七天賺到的星星', '七天登入次數（參考）', '天數得分（40）', '經驗值得分（40）', '星星得分（20）', '最後使用日', '最常做的', '備註'],
      H.list.map(x => [x.no, x.em, x.who, x.sc, x.d, x.xp, x.st, x.lg, x.p[0], x.p[1], x.p[2], x.last, favTxt(x), x.ap ? '星星從 ' + x.ap + ' 起算' : '']));
  }

  // 🕐 最近 24 小時（v3.167.0，老師 2027-01-01；雲端第 21 版 dayRank_ 算好的 res.day）
  let dayIt = -1;            // 只看玩過哪個項目的學生（-1＝全部）
  const dayT = m => { const d = new Date((m + 480) * 60000), z = x => String(x).padStart(2, '0'); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`; };   // 臺灣時間
  const dayName = (D, i) => D.items[i].replace('／', ' › ');
  function day(res) {
    const D = res.day;
    if (!D || !D.list) return `<div class="card"><h2>🕐 最近 24 小時</h2><p class="note">⚠️ 還沒有資料。請先按上面的「🔄 立刻更新」。${D && D.err ? '雲端這次沒有算成功：' + esc(D.err) : '還是沒有的話，表示雲端程式是舊版，要把第 21 版的 Code.gs 貼到 Apps Script 並部署新版本。'}</p></div>`;
    if (!D.items[dayIt]) dayIt = -1;
    const pop = D.sum.map((x, i) => ({ i, n: x[0], c: x[1], s: x[2] })).sort((a, b) => b.n - a.n || b.c - a.c || b.s - a.s), max = pop.length ? pop[0].n : 0;
    const who = dayIt < 0 ? D.list : D.list.filter(x => x.it.some(q => q[0] === dayIt)), free = D.list.filter(x => x.f > 0).length;
    const sum = k => D.list.reduce((a, x) => a + x[k], 0);
    return `<div class="card"><h2>🕐 最近 24 小時拿到星星的學生</h2>
      <p class="note">${dayT(D.t - 1440)}～${dayT(D.t)}（臺灣時間）。${autoTxt()}更新，想看最新的請按「🔄 立刻更新」（更新時學生存進度會變慢，上課中請少按）。<b>名單是學生個資，請不要截圖外流。</b></p>
      <div class="kpis"><div class="kpi"><b>${D.n}</b><span>位學生拿到星星</span></div><div class="kpi"><b>${free}</b><span>位在課外時間自己來</span></div><div class="kpi"><b>${D.items.length}</b><span>種項目有人玩</span></div><div class="kpi"><b>${sum('st')}</b><span>顆星星</span></div></div></div>
    <div class="card"><h2>🔥 最受歡迎的項目</h2><p class="note">照人數排，人數一樣再看次數。按「看是誰」，下面只列玩過這一項的學生。</p>
      <div class="tablewrap" style="max-height:420px"><table><tr><th class="n">名次</th><th>項目</th><th class="n">幾位學生</th><th style="width:22%"></th><th class="n">拿星星幾次</th><th class="n">星星</th><th class="noprint"></th></tr>
      ${pop.map((x, k) => `<tr><td class="n">${k + 1}</td><td><b>${esc(dayName(D, x.i))}</b></td><td class="n">${x.n}</td><td>${bar(x.n, max)}</td><td class="n">${x.c}</td><td class="n">${x.s}</td><td class="noprint"><button class="vb" style="margin:0" data-dayit="${x.i}">${dayIt === x.i ? '✕ 取消' : '看是誰'}</button></td></tr>`).join('') || '<tr><td colspan="7">這 24 小時還沒有人拿到星星</td></tr>'}</table></div></div>
    <div class="card" id="dayWho" style="scroll-margin-top:150px"><h2>👦👧 ${dayIt < 0 ? '哪些學生來玩' : `玩過「${esc(dayName(D, dayIt))}」的學生`}（${who.length} 位）</h2>
      <p class="note">越主動的排越前面：先看「課外自己來」幾次，再看一共進來幾次、拿星星幾次。</p>
      <div class="row noprint"><button id="dayCsv" ${D.list.length ? '' : 'disabled'}>⬇️ 下載名單（Excel 可開）</button>${dayIt < 0 ? '' : '<button id="dayAll">看全部學生</button>'}</div>
      <div class="tablewrap"><table><tr><th>信箱</th><th>年班座號</th><th class="n">課外自己來</th><th class="n">一共進來</th><th class="n">星星</th><th>玩了哪些（拿星星幾次）</th><th>最後一次</th><th class="n">這 7 天用了</th></tr>
      ${who.map(x => `<tr><td>${esc(x.em)}</td><td>${esc(x.who)}</td><td class="n main"><b>${x.f}</b> 次</td><td class="n">${x.v} 次</td><td class="n">${x.st}</td><td>${x.it.map(q => `${q[0] === dayIt ? '<b>' : ''}${esc(dayName(D, q[0]))} ×${q[1]}${q[0] === dayIt ? '</b>' : ''}`).join('、')}</td><td style="white-space:nowrap">${dayT(x.t1)}</td><td class="n">${x.d7} 天${x.d7 >= 5 ? '<div><span class="tag green">常客</span></div>' : ''}</td></tr>`).join('') || '<tr><td colspan="8">這 24 小時還沒有人拿到星星</td></tr>'}</table></div>
      ${D.n > D.list.length ? `<p class="note">只列出前 ${D.list.length} 位。</p>` : ''}
      <h3>這些數字怎麼來的</h3>
      <ul class="note"><li><b>進來幾次</b>：拿星星的時間隔 30 分鐘以上，就算另外一次。進來了但沒拿到星星，看不到。</li>
        <li><b>課外自己來</b>：平日早上 8 點以前、下午 4 點以後，或星期六、日。系統不知道國定假日和補課日，那幾天請自己判斷；也分不出是不是回家作業。</li>
        <li><b>常客</b>：這 7 天裡有 5 天以上在用。想看一整週的排名，請看「⑧ 近七天熱衷排行」。</li>
        <li>沒有登入的學生、還沒同步到雲端的進度看不到；用星星買東西、陪夥伴玩不算。${D.ex ? `另有 ${D.ex} 個老師或展示帳號沒有列進來。` : ''}</li></ul></div>`;
  }
  function dayCsv(res) {
    const D = res.day;
    return saveCsv(`最近24小時_${dayT(D.t).replace(/[/:]/g, '').replace(' ', '_')}.csv`, ['信箱', '年班座號', '課外自己來幾次', '一共進來幾次', '星星', '拿星星幾次', '玩了哪些', '第一次', '最後一次', '這7天用了幾天'],
      D.list.map(x => [x.em, x.who, x.f, x.v, x.st, x.c, x.it.map(q => D.items[q[0]] + '×' + q[1]).join('、'), dayT(x.t0), dayT(x.t1), x.d7]));
  }

  function render() {
    if (!RES) return;
    const res = RES.res;
    const body = tab === 'tasks' ? tasks(res) : tab === 'students' ? students(res) : tab === 'levels' ? levels(res) : tab === 'read' ? readTab(res) : tab === 'paint' ? paint(res) : tab === 'scr' ? scr(res) : tab === 'restore' ? restore() : tab === 'hot' ? hot(res) : tab === 'day' ? day(res) : overview(res);
    show(header(res, RES.hourly) + `<div class="pane">${body}</div>`);
    document.querySelectorAll('[data-rdf]').forEach(b => b.onclick = () => { rdF = +b.dataset.rdf; render(); });
    if ($('rdCls')) { $('rdCls').onchange = () => { rdCls = $('rdCls').value; render(); }; $('rdCsv1').onclick = () => readCsv(res); $('rdCsv2').onclick = () => readCsv(res, 'q'); }
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
    document.querySelectorAll('[data-sort]').forEach(th => th.onclick = () => { const k = th.dataset.sort; stuSort = { k, desc: stuSort.k === k ? !stuSort.desc : true }; render(); });
    bindRestore();
    const q = $('stQ'); if (q) q.oninput = () => { stuQ = q.value; const pos = q.selectionStart; render(); const q2 = $('stQ'); q2.focus(); q2.setSelectionRange(pos, pos); };
    $('stCsv').onclick = () => csv(res);
    ['stSheet', 'stSheet2'].forEach(id => { const b = $(id); if (b) b.onclick = () => window.open(RES.url, '_blank', 'noopener'); });
    document.querySelectorAll('[data-void]').forEach(b => b.onclick = () => { b.disabled = true; setVoid(b.dataset.void, +b.dataset.v); });
    const sc = $('scCls'); if (sc) { sc.onchange = () => { scrCls = sc.value; render(); }; $('scCsvD').onclick = () => scrCsv(res, 'd'); $('scCsvS').onclick = () => scrCsv(res, 's'); }
    const pc = $('stPcCsv'); if (pc) pc.onclick = () => paintCsv(res, 's');
    const pq = $('stPqCsv'); if (pq) pq.onclick = () => paintCsv(res, 'q');
    document.querySelectorAll('[data-dayit]').forEach(b => b.onclick = () => { dayIt = dayIt === +b.dataset.dayit ? -1 : +b.dataset.dayit; render(); const w = $('dayWho'); if (w && dayIt >= 0) w.scrollIntoView({ block: 'start' }); });
    const da = $('dayAll'); if (da) da.onclick = () => { dayIt = -1; render(); };
    const dc = $('dayCsv'); if (dc) dc.onclick = () => dayCsv(res);
    const hc = $('hotCsv'); if (hc) hc.onclick = () => hotCsv(res);
    const hm = $('hotMail'); if (hm) hm.onclick = async () => { const t = res.hot.list.map(x => x.em).join('\n'); try { await navigator.clipboard.writeText(t); hm.textContent = '✅ 複製好了'; } catch (e) { window.prompt('請按 Ctrl＋C 複製：', t.replace(/\n/g, ', ')); } };
    const sb = $('stSug'); if (sb) sb.onclick = async () => { const t = sugText(res); try { await navigator.clipboard.writeText(t); sb.textContent = '✅ 複製好了，貼給 Claude 吧'; } catch (e) { window.prompt('請按 Ctrl＋C 複製：', t); } };
    $('stRun').onclick = runNow;
  }

  const ERR = {
    auth: '這台的老師資料過期或還沒設定：請先到 <a href="./teacher.html">教師頁</a> 的「③ 👍 老師蓋章」用信箱驗證，再回來這一頁。',
    not_admin: '這個信箱還不能看學習分析（學生資料是個資）。請管理者在試算表「設定」工作表 <b>B4</b> 填上這個信箱（多個用逗號分開）；管理者信箱（B3）本來就可以看。',
    bad_action: '雲端程式還是舊版：請把新的 <b>雲端同步/Code.gs</b> 貼到 Apps Script，部署 → 管理部署作業 → 編輯 → 版本選「新版本」→ 部署。',
    no_bk: '找不到這份備份，請再找一次學生。',
    wait: '剛剛才更新過，請過幾分鐘再按（避免試算表太忙）。'
  };
  // v3.110.2：剛換新版雲端時，存著的還是舊程式整理的結果 → 打開這頁就自動重新整理一次（只試一次）。v3.111.0 起看 res.paint.att（第 15 版才有）
  let autoTried = false;
  // （雲端第 17 版起另有 res.hot：自動整理時會算，或按「立刻更新」）
  function needsRefresh(res) { return !!(res && res.paint && !res.paint.att); }
  async function runNow() {
    const b = $('stRun'); if (b) { b.disabled = true; b.textContent = '整理中…（可能要 1 分鐘）'; }
    try {
      const r = await post('anRun');
      if (r.ok) { RES = { res: r.res, hourly: r.hourly, slots: r.slots, url: r.url || '' }; topMsg(`<div class="msg ok">✅ 更新好了：這次整理了 ${r.res.done} 位有變動的學生。</div>`); render(); }
      else { topMsg(`<div class="msg bad">${ERR[r.err] || '雲端暫時不能用，請再按一次。'}${r.wait ? `（約 ${Math.ceil(r.wait / 60)} 分鐘後）` : ''}</div>`); if (b) { b.disabled = false; b.textContent = '🔄 立刻更新'; } }
    } catch (e) { topMsg('<div class="msg bad">📶 連不上雲端，請確認網路後再按一次。</div>'); if (b) { b.disabled = false; b.textContent = '🔄 立刻更新'; } }
  }
  async function load() {
    if (!CFG.scriptUrl) { topMsg('<div class="msg bad">還沒有設定雲端（cloud_config.js 的 scriptUrl）。</div>'); return; }
    if (!cred()) { topMsg(`<div class="msg info">${ERR.auth}</div>`); return; }
    topMsg('<div class="msg info">讀取中…</div>');
    try {
      const r = await post('anGet');
      if (!r.ok) { topMsg(`<div class="msg bad">${ERR[r.err] || '雲端暫時不能用，請重新整理這一頁。'}</div>`); return; }
      if (r.empty) {
        topMsg('<div class="msg info">雲端還沒整理過。按下面的按鈕整理第一次（學生多的話要等 1 分鐘左右）；之後在 Apps Script 執行一次 <b>setupAnalysis</b>，就會自動更新。</div>');
        show('<div class="card"><button class="main" id="stRun">📊 整理第一次</button></div>'); $('stRun').onclick = runNow; return;
      }
      topMsg('');
      RES = { res: r.res, hourly: r.hourly, slots: r.slots, url: r.url || '' };
      render();
      if (needsRefresh(r.res) && !autoTried) { autoTried = true; topMsg('<div class="msg info">雲端程式更新過了，正在用新版重新整理成績…（可能要 1 分鐘）</div>'); runNow(); }
    } catch (e) { topMsg('<div class="msg bad">📶 連不上雲端，請確認網路後重新整理這一頁。</div>'); }
  }

  // ── 自我測試（假資料，不連雲端）──
  function selfTest() {
    const out = [], ok = (c, m) => out.push([!!c, m]);
    const pz0 = CAT.puzzle.find(h => !h.random && h.levels.length >= 3), lab0 = CAT.lab[0];
    const L = pz0.levels.map(l => l[0]);
    const fake = {
      ok: true, at: '2026-12-19 12:00:00', users: 6, accounts: 7, active7: 4, active30: 6, done: 6, left: 0,
      task: { ['pz:' + L[0]]: [6, 20], ['pz:' + L[1]]: [5, 9], ['pz:' + L[2]]: [1, 1], ['pz:' + lab0.levels[0][0]]: [2, 2], 'mc:a1': [3, 12], 'en:kid:0': [4, 4], ['ty:en:' + CAT.typing.en[0][0]]: [2, 2], 'pz:zz_new': [1, 3] },
      sub: { math: [3, 30], puzzle: [6, 40], english: [4, 8] },
      tr: { ['pz:' + L[0]]: [6, 30, 4, 2, 10, 4], ['pz:' + L[1]]: [5, 18, 1, 4, 8, 1], ['pz:' + L[2]]: [10, 40, 8, 1, 5, 5] },
      sub3: { puzzle: [4, 12], english: [2, 3] }, pz3: { ['pz:' + L[0]]: [3, 5], ['pz:' + lab0.levels[0][0]]: [1, 1] },
      y: { d: '2026-12-18', k: { users: 5, active7: 3, active30: 5, stu: 1, players: 4 } },
      pzs: [L.slice(), L.slice(0, Math.ceil(L.length * 0.8)), L.slice(0, Math.ceil(L.length * 0.8)), L.slice(0, 2), L.slice(0, 2), L.slice(0, 1)],
      stu: [
        { id: 'u1', em: 'kid1@x.tw', who: '4-3-12', ln: 1, ld: 5, o: { s: 50, x: 300, b: 3, d: 6, dl: '2026-12-19', sub: { puzzle: 9, math: 3 }, pz: { [L[0]]: 5 }, pt: { [L[0]]: 6, [L[2]]: 4 }, stk: [L[2]], stk2: [L[2]], en: { kid: [0, 1, 2] }, et: 'kid', ew: 30, mp: { a1: 3, a2: 1 }, mn: { a1: 7 }, ty: { en: { [CAT.typing.en[0][0]]: 3 } }, tb: { typing: 21 } } },
        { id: 'u2', em: 'kid2@x.tw', who: '', ln: 4, ld: 2, o: { s: 5, x: 20, b: 1, d: 2, dl: '2026-12-18', sub: { english: 2 } } }
      ]
    };
    RES = { res: fake, hourly: false };
    tab = 'overview'; render();
    const h1 = $('app').innerHTML;
    ok(/有雲端紀錄的學生/.test(h1) && h1.includes('>6<'), '總覽：使用人數');
    ok(h1.includes(esc(pz0.levels[2][1])) && /卡關點/.test(h1), '總覽：找出卡關點（第 2 關 5 人 → 第 3 關 1 人）');
    ok(/真正卡住的關卡/.test(h1) && new RegExp(esc(pz0.levels[2][1]) + '[\\s\\S]*?>8<').test(h1) && h1.includes('80%'), '總覽：真正卡住的關卡（第 3 關 10 人開始、8 人卡住＝80%）');
    ok(!SEQ.some(sq => sq.keys.includes('pz:c3') && sq.keys.includes('pz:c2a')) && !SEQ.some(sq => sq.feat === '數學教室' && new Set(sq.keys.map(k => IDX[k].name.replace(/^.*（(\d) 年級）$/, '$1'))).size > 1), '卡關點不再拿魔術方塊不同大小、數學不同年級來比（誤報）');
    ok(/6<small class="kpi-y">（5）<\/small>/.test(h1) && /前一天（2026-12-18）/.test(h1), '總覽：數字後面括號顯示前一天最後的數字');
    ok(/這 3 天最受歡迎/.test(h1) && h1.indexOf('益智挑戰／') < h1.indexOf('外語教室</b> — 2 人') && h1.includes(esc(pz0.name)), '總覽：3 天內最受歡迎的功能、遊戲');
    ok(/建議加提示的關卡/.test(h1) && new RegExp('建議</span></td><td>[^<]*</td><td><b>' + esc(pz0.levels[2][1])).test(h1) && new RegExp('觀察中</span></td><td>[^<]*</td><td><b>' + esc(pz0.levels[0][1])).test(h1) && new RegExp('觀察中</span></td><td>[^<]*</td><td><b>' + esc(pz0.levels[1][1])).test(h1) && $('stSug'), '總覽：建議加提示（5 人努力卡關→建議；4 人、1 人→觀察中），有複製給 Claude 的按鈕');
    ok(/努力卡關 5 人/.test(sugText(fake)) && !sugText(fake).includes(pz0.levels[1][1] + '」') && !sugText(fake).includes(pz0.levels[0][1] + '」'), '複製給 Claude 的文字：只列建議的關卡');
    ok(/還沒設定自動更新/.test(h1) && /setupAnalysis/.test(h1), '沒設定觸發器：提醒老師執行 setupAnalysis');
    tab = 'tasks'; render();
    const h2 = $('app').innerHTML;
    ok(h2.includes(esc(pz0.name)) && h2.includes('20') && /其他（新代號）/.test(h2), '各任務：用名稱顯示，新代號放「其他」');
    ok(/開始過的人/.test(h2) && /卡住的人/.test(h2), '各任務：益智、實驗室多「開始過的人」「卡住的人」兩欄');
    tab = 'students'; render();
    const h3 = $('app').innerHTML;
    ok(h3.includes('kid1@x.tw') && h3.includes('4-3-12') && /精熟到 1 年級/.test(h3) && /學過 30 個單字/.test(h3) && /英打 1／/.test(h3), '學生名單：信箱、年班座號、英語、數學、打字');
    ok(/卡住的關卡/.test(h3) && h3.includes('🔥') && h3.includes(esc(pz0.levels[2][1])) && /1 關/.test(h3), '學生名單：卡住的關卡（誰卡在哪一關，🔥＝努力卡關）');
    delete fake.tr; tab = 'overview'; render();
    ok(/雲端程式還是舊版（第 8 版）/.test($('app').innerHTML), '雲端還是第 8 版：提醒老師貼新的 Code.gs');
    fake.tr = { ['pz:' + L[1]]: [5, 18, 1, 4, 8, 1], ['pz:' + L[2]]: [5, 21, 4, 1, 5, 3] }; tab = 'students'; render();
    stuQ = 'kid2'; render();
    ok(!$('app').innerHTML.includes('kid1@x.tw') && $('app').innerHTML.includes('kid2@x.tw'), '學生名單：搜尋');
    stuQ = ''; stuSort = { k: 'd', desc: false }; render();
    ok($('app').innerHTML.indexOf('kid2@x.tw') < $('app').innerHTML.indexOf('kid1@x.tw'), '學生名單：排序');
    tab = 'levels'; render();
    const h4 = $('app').innerHTML;
    ok(new RegExp(esc(pz0.name) + '[\\s\\S]*?急需加關卡').test(h4) || /建議先加關卡/.test(h4), '遊樂場：大家都快破完的遊戲 → 建議加關卡');
    ok(/題目每次不一樣，不用加關卡/.test(h4), '遊樂場：隨機題目的遊戲不用加關卡');
    ok(Object.keys(IDX).length > 400 && CAT.made, '關卡名稱對照表有載入');
    { // v3.83.0：小畫家成績
      tab = 'paint'; render();
      ok(/雲端程式還是舊版/.test($('app').innerHTML) && /第 10 版/.test($('app').innerHTML) && !$('stSheet'), '小畫家成績：雲端還沒第 10 版 → 提醒貼新的 Code.gs；沒有網址就不顯示「開啟試算表」');
      const Q = Array.from({ length: 24 }, (_, i) => ['題' + i, i === 23 ? 12 : 4]), full = Q.map(q => q[1]), q1 = full.slice(); q1[12] = 0; q1[3] = 2;
      fake.paint = { v: 2, q: Q, cats: [['basic', '基本工具', 15]], lessons: Array.from({ length: 45 }, (_, i) => ['c' + i, '關' + i]),
        rows: [{ w: '5年3班12號 王小明', em: 'a@x.tw', f: 62, fd: '2026-12-20 10:00', b: 100, l: 93, ld: '2026-12-21 08:00', n: 3, lt: 600, c: { basic: 15 }, q: q1, qk: [12], nd: 3, nx: '關3', ls: {},
            pv: [['2026-12-21 08:00', 93], ['2026-12-20 11:00', 100], ['2026-12-20 10:00', 62]], imp: 31, tot: 4, pd: 2, lh: 'end', bd: ['💪檢定練習 3 次以上', '📈檢定進步 10 分以上'] },
          { w: '5年3班2號', em: 'b@x.tw', f: '', b: '', l: '', n: 0, nd: 20, nx: '關20', q: null, ls: {}, tot: 70, pd: 6, bd: ['🔥魔法學院練習 60 次以上', '📅最近 30 天練習 5 天以上'] }],
        main: 'recent', badges: [['🏅', '45 關全部完成'], ['🔥', '魔法學院練習 60 次以上']],
        qa: Q.map((x, i) => ({ i, n: x[0], p: x[1], cnt: 1, full: i === 12 ? 0 : 1, rate: i === 12 ? 0 : 100, avg: i === 12 ? 0 : x[1], skip: i === 12 ? 1 : 0, avgSec: 20, zero: i === 12 ? ['5年3班12號 王小明'] : [] })) };
      RES.url = 'https://docs.google.com/spreadsheets/d/X/edit'; render();
      const h5 = $('app').innerHTML;
      ok(/考過的學生 <b>1<\/b> 位/.test(h5) && /最近一次平均 <b>93<\/b>/.test(h5) && !$('stPd') && h5.indexOf('第 13 題') < h5.indexOf('第 1 題') && /王小明/.test(h5) && !/雲端程式還是舊版/.test(h5), '小畫家成績：最近一次平均 93；最多人卡住的第 13 題排最上面');
      const tbl = h5.slice(h5.indexOf('每位學生的成績'));
      ok(/class="n main"><b>93<\/b><div class="small">12\/21 08:00/.test(tbl) && tbl.includes('12/20 11:00 100分、12/20 10:00 62分') && tbl.includes('+31') && /練 4 次/.test(tbl) && !tbl.includes('b@x.tw'), 'v3.110.0 每位學生：最近一次 93（12/21 08:00），之前每次由近到遠附日期時間、進步 +31、練 4 次；沒考過的不列');
      const rk = h5.slice(h5.indexOf('願意多練習的學生'), h5.indexOf('每位學生的成績'));
      ok(rk.indexOf('5年3班2號') > 0 && rk.indexOf('5年3班2號') < rk.indexOf('王小明') && rk.includes('🔥'), 'v3.110.0 多練習排行：沒考檢定但練很多的 2 號排第一，有標章');
      ok(h5.includes('class="qc q0">0<') && h5.includes('class="qc qp">2<') && h5.includes('class="qc qf">4<') && $('stSheet') && $('stSheet2') && $('stPcCsv') && $('stPqCsv'), '小畫家成績：滿分／部分分／0 分不同顏色；有下載、開啟試算表的按鈕');
      const c1 = paintCsv(fake, 's'), c2 = paintCsv(fake, 'q');
      ok(c1.length === 2 && /^"座號／姓名","信箱","最近一次分數","最近一次日期時間","前一次分數","前一次日期時間","前 2 次分數"/.test(c1[0]) && /^"5年3班12號 王小明","a@x.tw","93","2026-12-21 08:00","100","2026-12-20 11:00","62","2026-12-20 10:00",""/.test(c1[1]) && /"更早的分數（新→舊）","檢定次數"/.test(c1[0]) && /第13題 題12（4分）/.test(c1[0]) && c2[1].startsWith('"第13題"'), '小畫家成績：下載的 CSV 依序是最近一次、前一次、前 2 次……的分數和日期時間；題目分析最難的在第一列');
      ok(/第 15 版/.test($('app').innerHTML) && /立刻更新/.test($('app').innerHTML) && /class="n main"><b>93<\/b>/.test($('app').innerHTML) && needsRefresh(fake) && !needsRefresh({ paint: { att: [] } }) && !needsRefresh({}), '舊程式（第 14 版以前）整理的結果：提示按「立刻更新」，還不行才是沒部署第 15 版；打開時會自動重新整理（只限沒有 att 的結果）');
      { // v3.111.0：每考一次一列，班級座號→信箱；同一帳號填過別的座號標⚠️
        const q0 = full.slice(); q0[12] = 0;
        fake.paint.att = [{ cs: '5年3班12號', em: 'a@x.tw', nm: '王小明', d: '2026-12-21 08:00', s: 93, no: 3, t: 600, h: 'end', k: 23, n: 24, sk: 1, alt: '6年1班1號', st: 0, c: { basic: 15 }, q: q0 },
          { cs: '5年3班12號', em: 'a@x.tw', nm: '王小明', d: '2026-12-20 10:00', s: 62, no: 1, t: 1800, h: 'time', k: 15, n: 24, sk: 2, alt: '6年1班1號', st: 6, c: {}, q: full },
          { cs: '6年1班1號', em: 'a@x.tw', nm: '王小明', d: '2026-12-20 11:00', s: 20, no: 2, t: 300, h: 'leave', k: 5, n: 24, sk: 0, alt: '5年3班12號', st: 0, c: {}, q: null }];
        fake.paint.main = 'att'; render();
        const h6 = $('app').innerHTML, t6 = h6.slice(h6.indexOf('每次檢定成績'));
        const c3 = paintCsv(fake, 's');
        ok(!needsRefresh(fake) && !/用舊版雲端程式整理/.test(h6) && !h6.includes('每位學生的成績') && t6.indexOf('6年1班1號</td>') > t6.indexOf('5年3班12號</td>') && (t6.match(/class="warn"/g) || []).length === 3 && t6.includes('中途離開（自動交卷）') && t6.includes('<b class="down">6年1班1號</b>') && t6.includes('class="qc q0">0<'),
          'v3.111.0 網頁：每考一次一列（照雲端排好的順序）、填過別的座號整列淡紅並寫出來、中途離開看得到');
        ok(c3.length === 4 && /^"班級座號（這次填的）","註冊信箱","姓名（這次填的）","日期時間","分數","這個帳號第幾次檢定"/.test(c3[0]) && /^"5年3班12號","a@x.tw","王小明","2026-12-21 08:00","93","3","10:00","做完","23／24","1","6年1班1號",""/.test(c3[1]) && /"中途離開（自動交卷）","5／24","（舊版沒記）","5年3班12號"/.test(c3[3]),
          'v3.111.0 下載：和試算表一樣每次一列，班級座號下一欄是註冊信箱');
      }
      { // v3.136.0：沒登入的成績、Scratch 檢測
        fake.paint.att.push({ cs: '5年3班9號', em: '（沒登入）', nm: '林小美', d: '2026-12-29 10:30', b: '2026-12-29 10:00', s: 70, no: 1, t: 1800, h: 'submit', k: 20, n: 24, sk: 0, alt: '', st: 0, c: {}, q: full, g: 'f'.repeat(32), ip: '192.168.1.9', dv: 'abcd' });
        render(); const h7 = $('app').innerHTML; ok(/沒登入就考的學生 <b>1<\/b> 位/.test(h7) && h7.includes('192.168.1.9') && document.querySelectorAll('[data-void]').length === 1, '小畫家：沒登入的成績列得出來、有電腦 IP、可以標「不算」');
        tab = 'scr'; render(); ok(/第 17 版/.test($('app').innerHTML), 'Scratch：雲端還沒更新 → 提醒');
        const q2 = [['座標', 4, 'stage', 'read', ['把 x 和 y 弄反']], ['寫程式', 6, 'cond', 'write', ['沒有動']]], A = (cs, nm, s, q, a, o) => Object.assign({ cs, nm, em: '（沒登入）', d: '2026-12-29 10:30', b: '2026-12-29 10:00', s, no: 1, t: 1800, h: 'submit', k: 1, n: 2, sk: 0, alt: '', q, a, f: 1, c: {}, g: nm }, o);
        fake.scr = { v: 1, q: q2, cats: [['stage', '舞台', 4, '1'], ['cond', '判斷', 6, '3']], skills: [['read', '看懂程式'], ['write', '動手寫']], rows: [], qa: [], att: [A('5年3班2號', '甲', 100, [4, 6], [0, 0]), A('5年3班10號', '乙', 60, [0, 6], [1, 0], { ip: '192.168.1.10' }), A('5年3班10號', '丙', 0, [0, 0], [-1, -1], { vd: 1 }), A('6年1班1號', '=丁', 40, [4, 0], [0, 1], { alt: '同座號有兩份同時在考' })] };
        scrCls = ''; render(); const s1 = $('app').innerHTML; ok(/考過的學生 <b>3<\/b> 位，最近一次平均 <b>67<\/b>/.test(s1) && /把 x 和 y 弄反（1 人）/.test(s1) && /class="void"/.test(s1) && /class="warn"/.test(s1), 'Scratch：人數、平均、常見的錯；標「不算」的不列入');
        scrCls = '5年3班'; render(); const s2 = $('app').innerHTML; ok(/5年3班 考過的學生 <b>2<\/b> 位/.test(s2) && !s2.includes('=丁'), 'Scratch：可以只看一個班');
        const c4 = scrCsv(fake, 'd'); scrCls = ''; const c5 = scrCsv(fake, 's'); ok(c4.length === 3 && /"待加強","精熟","待加強","精熟","舞台（第 1 章）"/.test(c4[2]) && c5.length === 5 && /192\.168\.1\.10/.test(c5[2]), 'Scratch：下載學習診斷、每次成績'); delete fake.scr;
      }
      delete fake.paint; RES.url = '';
    }
    { // 最近 24 小時（v3.167.0）
      tab = 'day'; render();
      ok(/第 21 版/.test($('app').innerHTML) && !$('dayCsv'), '最近 24 小時：雲端還沒第 21 版 → 說明要怎麼做');
      ok(/每小時/.test(autoTxt()), '舊版雲端：寫每小時'); RES.slots = ['12:10', '21:00']; ok(autoTxt() === '每天 12:10、21:00 ', '第 21 版雲端：寫更新的時間'); delete RES.slots;
      const t = Date.UTC(2027, 0, 1, 2, 30) / 60000;   // 臺灣 1/1 10:30
      fake.day = { v: 1, t, n: 2, ex: 1, items: ['益智挑戰／數獨', '國語教室／<i>成語'], sum: [[1, 9, 9], [2, 3, 5]],
        list: [{ em: 'a@x.tw', who: '4-3-12', st: 12, c: 11, v: 3, f: 2, t0: t - 900, t1: t - 30, d7: 6, it: [[0, 9, 9], [1, 2, 3]] }, { em: '<b>@x.tw', who: '', st: 2, c: 1, v: 1, f: 0, t0: t - 60, t1: t - 60, d7: 1, it: [[1, 1, 2]] }] };
      render();
      const h = $('app').innerHTML, c = dayCsv(fake);
      ok(h.includes('12/31 10:30～1/1 10:30') && h.indexOf('國語教室 › &lt;i&gt;成語') < h.indexOf('益智挑戰 › 數獨') && h.includes('&lt;b&gt;@x.tw') && (h.match(/常客<\/span>/g) || []).length === 1, '最近 24 小時：時間範圍、項目照人數排、學生、常客');
      document.querySelector('[data-dayit="0"]').click();
      const a = $('dayWho').innerHTML; $('dayAll').click();
      ok(a.includes('a@x.tw') && !a.includes('&lt;b&gt;@x.tw') && $('dayWho').innerHTML.includes('&lt;b&gt;@x.tw'), '最近 24 小時：看是誰玩過這一項、回到全部');
      ok(c.length === 3 && c[1].startsWith('"a@x.tw","4-3-12","2","3","12","11","益智挑戰／數獨×9、國語教室／<i>成語×2"'), '最近 24 小時：下載');
      fake.day = { v: 1, t, n: 0, ex: 0, items: [], sum: [], list: [] }; render();
      ok(/還沒有人拿到星星/.test($('app').innerHTML) && $('dayCsv').disabled, '最近 24 小時：沒有人也不會壞');
      delete fake.day;
    }
    { // 近七天熱衷排行
      tab = 'hot'; render();
      ok(/第 17 版/.test($('app').innerHTML) && !$('hotCsv'), '熱衷排行：雲端還沒第 17 版 → 說明要怎麼做');
      fake.hot = { v: 1, from: '2026-12-13', to: '2026-12-19', n: 45, left: 0, lf: '2026-12-18', ex: [['vip@x.tw', '超級 VIP 展示帳號']], b: {},
        list: [{ no: 1, em: 'a@x.tw', who: '4-3-12', sc: 100, d: 7, xp: 700, st: 80, lg: 1, last: '2026-12-19', ap: '', p: [40, 40, 20], fav: ['math', 'puzzle'] }, { no: 2, em: '<b>@x.tw', who: '', sc: 50.5, d: 3, xp: 90, st: 9, lg: 4, last: '2026-12-18', ap: '2026-12-16', p: [17.1, 23.4, 10], fav: [] }] };
      render();
      const h7 = $('app').innerHTML, c7 = hotCsv(fake);
      ok(h7.includes('12/13～12/19') && h7.indexOf('a@x.tw') < h7.indexOf('&lt;b&gt;@x.tw') && h7.includes('從 12/16 起') && h7.includes('<b>45</b>') && h7.includes('數學教室、益智挑戰') && h7.includes('vip@x.tw（超級 VIP') && $('hotMail'), '熱衷排行：名次、日期範圍、從哪天起算、沒排進去的帳號');
      ok(c7.length === 3 && /^"1","a@x.tw","4-3-12","100","7","700","80","1","40","40","20"/.test(c7[1]) && /星星從 2026-12-16 起算/.test(c7[2]), '熱衷排行：下載');
      delete fake.hot;
    }
    // 30 分鐘閱讀評量
    tab = 'read'; const rk = RES.res.read; delete RES.res.read; render(); const rOld = /雲端程式還是舊版/.test($('app').textContent);
    const ra = (cs, nm, f, a, f1, o) => Object.assign({ cs, nm, em: 'x', d: '2026-12-29 10:30', s: 50, k: 9, n: 18, t: 900, h: 'submit', alt: '', c: { w: 8 }, a, f, f1 }, o), zr = RX.LAY.map(() => 0), w2 = zr.slice(); w2[4] = 2; w2[11] = -1;
    RES.res.read = { v: 1, papers: RX.KEYS.map(k => RX.PAPERS[k].name), cats: [], qa: [], att: [ra('4年2班7號', '<b>甲</b>', 0, w2, 1), ra('4年2班8號', '乙', 0, w2, 1), ra('4年3班1號', '丙', 0, zr, 1), ra('4年3班1號', '丙', 0, zr, 0), ra('4年3班2號', '丁', 0, w2, 1, { vd: 1 }), ra('4年2班7號', '甲', 1, zr, 1)] };
    rdF = -1; rdCls = ''; render(); let rd = readData(RES.res);
    ok(rOld && rd.one.length === 3 && rd.list.length === 5 && rd.qa[4].rate === 33 && rd.qa[4].wrong[0] === RX.qs('midA')[4][3][1][0] && rd.qa[4].wrong[1] === 2 && rd.qa[11].no === 2 && rd.sk.find(x => x.k === 'f').low.length === 2 && !$('app').querySelector('.pane td b b') && /最多人選的錯誤選項/.test($('app').textContent), '閱讀評量：舊版雲端有說明；只算每人第一次、不算的不列入；答對比例、最多人選的錯誤選項、建議分組');
    $('rdCls').value = '4年3班'; $('rdCls').onchange(); rd = readData(RES.res); ok(rd.one.length === 1 && rd.qa[4].rate === 100 && $('app').querySelectorAll('tr.void').length === 1, '閱讀評量：可以只看一個班'); rdCls = ''; if (rk) RES.res.read = rk; else delete RES.res.read;
    tab = 'overview'; stuSort = { k: 'd', desc: true }; RES = null; show(''); topMsg('');
    const bad = out.filter(x => !x[0]);
    document.body.dataset.statsSelftest = bad.length ? 'FAIL ' + bad.map(x => x[1]).join('｜') : 'PASS ' + out.length;
    return out;
  }

  window.PuppyStats = { _t: { info, gameStats, verdict, stuRow, selfTest, sugText, paintCsv, view(res, t) { RES = { res, hourly: true, url: '' }; tab = t; render(); } } };
  if (TEST) selfTest(); else load();
})();
