// 《汪汪小精靈 學習小伙伴》📊 學習分析（老師專用，v3.76.0；老師 12-19 要求）
// ・網頁本身沒有任何學生資料：用「老師蓋章」存在這台的信箱＋金鑰（teacher.html 驗證過）向雲端要。
//   雲端只給「設定」工作表 B3 管理者、B4 列出的老師（Code.gs anAllowed_）。
// ・雲端每小時整理一次（Code.gs anHourly）；這頁只是把整理好的結果畫出來，打開不會讓試算表重新讀全部存檔。
// ・關卡名稱來自 stats_catalog.js（tools/make_stats_catalog.py 產生）；不認得的代號放在「其他」。
// ・?apptest=1：用假資料自我測試，結果寫在 <body data-stats-selftest>。
(function () {
  'use strict';
  const TEST = /[?&]apptest=1/.test(location.search);
  const CFG = window.PUPPY_CLOUD || {};
  const CAT = window.PUPPY_STATS_CATALOG || { puzzle: [], lab: [], mathkit: [], math: { groups: [], courses: [] }, typing: { en: [], zh: [], cn: [] }, eng: [] };
  const STAMP = 'puppyStudy.teacherStamp.v1';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SUBJ = { english: '🦉 英語闖關', math: '🧮 數學教室', typing: '⌨️ 打字練習', puzzle: '🧩 益智挑戰／🔬 實驗室', homework: '✅ 好習慣打卡', calm: '🌈 心情小站', duel: '⚔️ 雙人對戰' };
  const TY = { en: '🔤 英打', zh: 'ㄅ 注音鍵位', cn: '中 中文打字' };

  function cred() { try { const x = JSON.parse(localStorage.getItem(STAMP) || 'null') || {}; return x.email && x.key ? { email: x.email, key: x.key } : null; } catch (e) { return null; } }
  async function post(a) {
    const c = cred();
    const r = await fetch(CFG.scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ a, email: c.email, key: c.key }), redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  // ── 代號 → 名稱 ──
  const IDX = {};          // 'pz:hn3' → { feat, grp, grpName, name, ord }
  const SEQ = [];          // 有順序的一組關卡（算卡關點）：{ feat, name, keys:[] }
  (function build() {
    const add = (key, feat, grp, grpName, name, ord) => { IDX[key] = { feat, grp, grpName, name, ord }; };
    CAT.puzzle.forEach(h => { h.levels.forEach((l, i) => add('pz:' + l[0], 'puzzle', h.id, h.ico + ' ' + h.name, l[1], i)); if (!h.random) SEQ.push({ feat: '益智挑戰', name: h.ico + ' ' + h.name, keys: h.levels.map(l => 'pz:' + l[0]) }); });
    CAT.lab.forEach(h => { h.levels.forEach((l, i) => add('pz:' + l[0], 'lab', h.id, h.ico + ' ' + h.name, l[1], i)); SEQ.push({ feat: '實驗室', name: h.ico + ' ' + h.name, keys: h.levels.map(l => 'pz:' + l[0]) }); });
    CAT.mathkit.forEach((l, i) => add('mk:' + l[0], 'mathkit', l[3], l[3], l[1] + (l[2] ? `（${l[2]}）` : ''), i));
    const gname = {}; CAT.math.groups.forEach(g => { gname[g[0]] = g[1]; });
    CAT.math.courses.forEach((c, i) => add('mc:' + c[0], 'math', c[1], gname[c[1]] || c[1], `${c[2]}（${c[3]} 年級）`, i));
    CAT.math.groups.forEach(g => SEQ.push({ feat: '數學教室', name: g[1], keys: CAT.math.courses.filter(c => c[1] === g[0]).map(c => 'mc:' + c[0]) }));
    Object.keys(TY).forEach(md => { (CAT.typing[md] || []).forEach((l, i) => add('ty:' + md + ':' + l[0], 'typing', md, TY[md], l[1], i)); SEQ.push({ feat: '打字練習', name: TY[md], keys: (CAT.typing[md] || []).map(l => 'ty:' + md + ':' + l[0]) }); });
    CAT.eng.forEach(t => { for (let u = 0; u < t[3]; u++) add('en:' + t[0] + ':' + u, 'english', t[0], t[1] + ' ' + t[2], `第 ${u + 1} 關`, u); SEQ.push({ feat: '英語闖關', name: t[1] + ' ' + t[2], keys: Array.from({ length: t[3] }, (_, u) => 'en:' + t[0] + ':' + u) }); });
  })();
  const FEATS = [['puzzle', '🧩 益智挑戰'], ['lab', '🔬 實驗室'], ['math', '🧮 數學教室（課程）'], ['mathkit', '🧱 數學教具'], ['typing', '⌨️ 打字練習'], ['english', '🦉 英語闖關'], ['other', '❓ 其他（新代號）']];
  function info(key) {
    if (IDX[key]) return IDX[key];
    const p = key.split(':');
    return { feat: 'other', grp: p[0], grpName: { pz: '益智／實驗室（新關卡）', mk: '數學教具（新關卡）', mc: '數學課程（新課程）', ty: '打字（新關卡）', en: '英語' }[p[0]] || p[0], name: p.slice(1).join(':'), ord: 999 };
  }
  const task = (res, k) => (res.task && res.task[k]) || [0, 0];

  // ── 畫面 ──
  let RES = null, tab = 'overview', stuSort = { k: 'd', desc: true }, stuQ = '';
  function bar(v, max, cls) { const w = max > 0 ? Math.max(2, Math.round(v / max * 100)) : 0; return `<div class="bar ${cls || ''}"><i style="width:${v ? w : 0}%"></i></div>`; }
  function show(html) { $('app').innerHTML = html; }
  function topMsg(html) { $('top').innerHTML = html; }

  function header(res, hourly) {
    return `<div class="card noprint"><div class="row">
      <span>🕐 最後整理：<b>${esc(res.at)}</b>（台灣時間）</span>
      <span class="tag ${hourly ? 'green' : hourly === false ? 'orange' : 'gray'}">${hourly ? '✅ 每小時自動更新中' : hourly === false ? '⚠️ 還沒設定每小時自動更新' : '每小時自動更新：不確定'}</span>
      <button id="stRun">🔄 立刻更新</button><button id="stCsv">⬇️ 下載學生名單（Excel 可開）</button><button onclick="print()">🖨️ 列印</button>
    </div>${hourly === false ? '<p class="note">要每小時自動更新：在 Apps Script 編輯器上方選 <b>setupAnalysis</b>，按「執行」一次（第一次會要求授權）。沒設定也可以按「立刻更新」。</p>' : ''}
    ${res.left ? `<p class="note">這次還有 ${res.left} 位學生沒整理完（一次最多 150 位），下一小時會接著整理。</p>` : ''}
    <p class="note">資料只包含<b>有登入雲端（同步碼、信箱、Google）</b>的學生；只在自己平板玩、沒登入的學生雲端看不到。</p></div>
    <div class="tabs noprint">${[['overview', '① 總覽：受歡迎／待改善'], ['tasks', '② 各任務完成人次'], ['students', `③ 學生名單（${res.stu.length}）`], ['levels', '④ 遊樂場要加關卡嗎']].map(t => `<button data-tab="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>`;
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
    // 待改善 2：很少人玩的遊戲、實驗室
    const players = res.pzs ? res.pzs.length : 0;
    const cold = gameStats(res).filter(g => g.levels > 0 && players >= 5 && g.players < players * 0.1).sort((a, b) => a.players - b.players);
    // 待改善 3：開放了卻沒有人完成的關卡
    const zero = {};
    SEQ.filter(sq => /益智|實驗室/.test(sq.feat)).forEach(sq => { const z = sq.keys.filter(k => !task(res, k)[0]).length; if (z && sq.keys.length) zero[sq.name] = [z, sq.keys.length]; });
    const zeroList = Object.keys(zero).sort((a, b) => zero[b][0] / zero[b][1] - zero[a][0] / zero[a][1]).slice(0, 12);
    return `<div class="card"><h2>👥 使用人數</h2><div class="kpis">
        <div class="kpi"><b>${res.users}</b><span>有雲端紀錄的學生</span></div>
        <div class="kpi"><b>${res.active7}</b><span>這 7 天有使用</span></div>
        <div class="kpi"><b>${res.active30}</b><span>這 30 天有使用</span></div>
        <div class="kpi"><b>${res.stu.length}</b><span>使用 3 天或登入 3 次以上</span></div>
        <div class="kpi"><b>${players}</b><span>玩過益智挑戰／實驗室</span></div>
      </div></div>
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
        <h3>1. 卡關點：這一關完成的人數，比上一關少一半以上（可能太難、說明不清楚）</h3>
        ${drops.length ? `<div class="tablewrap" style="max-height:340px"><table><tr><th>功能</th><th>哪裡</th><th>上一關 → 這一關</th><th class="n">完成人數</th></tr>${drops.slice(0, 20).map(d => `<tr><td>${esc(d.sq.feat)}</td><td>${esc(d.sq.name)}</td><td>${esc(info(d.from).name)} → <b>${esc(info(d.to).name)}</b></td><td class="n">${d.a} → <b class="warn">${d.b}</b></td></tr>`).join('')}</table></div>` : '<p class="note">目前沒有明顯的卡關點（或使用人數還太少，上一關至少要 3 個人完成才會算）。</p>'}
        <h3>2. 很少人玩（不到玩過益智挑戰的一成）：可能入口不明顯、不知道怎麼玩</h3>
        ${cold.length ? `<p>${cold.map(g => `<span class="tag orange">${esc(g.name)}：${g.players} 人</span>`).join(' ')}</p>` : '<p class="note">沒有（或玩過的人還不到 5 位）。</p>'}
        <h3>3. 還沒有人完成的關卡</h3>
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
    return FEATS.filter(f => by[f[0]]).map(f => {
      const groups = by[f[0]];
      return `<div class="card"><h2>${f[1]}</h2>${note[f[0]] ? `<p class="note">${note[f[0]]}</p>` : ''}
        ${Object.keys(groups).map(g => {
          let rows = groups[g].sort((a, b) => a.i.ord - b.i.ord);
          if (f[0] === 'english') { const last = Math.max(-1, ...rows.filter(r => r.n).map(r => r.i.ord)); rows = rows.filter(r => r.i.ord <= last + 3); }
          const sn = rows.reduce((s, r) => s + r.c, 0), mx = Math.max(1, ...rows.map(r => Math.max(r.n, r.c))), people = Math.max(0, ...rows.map(r => r.n));
          return `<details><summary>${esc(g)} <span class="small">— ${rows.length} 項・最多 ${people} 人完成${sn ? `・共 ${sn} 人次` : ''}</span></summary>
            <div class="tablewrap" style="max-height:420px"><table><tr><th>任務／關卡</th><th class="n">完成人數</th><th class="n">人次</th><th style="width:30%"></th></tr>
            ${rows.map(r => `<tr><td>${esc(r.i.name)}</td><td class="n">${r.n}</td><td class="n">${r.c || '—'}</td><td>${bar(r.c || r.n, mx, r.c ? '' : 'blue')}</td></tr>`).join('')}</table></div></details>`;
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
    return {
      x, em: x.em, who: x.who, d: o.d || 0, ln: x.ln || 0, ld: x.ld || 0, last: o.dl || '', s: o.s || 0, xp: o.x || 0, b: o.b || 1, pu: o.pu || 0,
      fav: subs.join('、'), games: games.map(n => n + ' ' + g[n]).join('、'),
      en: `${etr ? etr[1] + ' ' + etr[2] : et}：${enDone}／${etr ? etr[3] : '?'} 關`, enOther: enOther.join('、'), ew: o.ew || 0, enN: enDone,
      math: `三星 ${three.length} 課・有星 ${Object.keys(mp).length} 課`, mg, mtop: mtop ? info('mc:' + mtop).name.replace(/（.*$/, '') + ' ' + mn[mtop] + ' 次' : '', mN: three.length,
      typ: `英打 ${tc('en')}／${(CAT.typing.en || []).length}・注音 ${tc('zh')}／${(CAT.typing.zh || []).length}・中文 ${tc('cn')}／${(CAT.typing.cn || []).length}`, tN: tc('en') + tc('zh') + tc('cn'),
      tbest: [tb.typing ? '英打 ' + tb.typing : '', tb.zhuyin ? '注音 ' + tb.zhuyin : '', tb.chinese ? '中文 ' + tb.chinese : ''].filter(Boolean).join('、')
    };
  }
  const STU_COLS = [
    ['em', '信箱'], ['who', '年班座號'], ['d', '使用天數', 1], ['ln', '登入次數', 1], ['last', '最後使用'], ['s', '星星', 1], ['xp', '經驗值', 1], ['b', '親密度', 1],
    ['fav', '喜歡的活動'], ['enN', '英語階段'], ['mN', '數學程度'], ['tN', '打字程度']
  ];
  function students(res) {
    let rows = res.stu.map(stuRow);
    if (stuQ) rows = rows.filter(r => (r.em + ' ' + r.who).toLowerCase().includes(stuQ.toLowerCase()));
    const k = stuSort.k;
    rows.sort((a, b) => { const va = a[k], vb = b[k]; const c = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb), 'zh-Hant'); return stuSort.desc ? -c : c; });
    return `<div class="card"><h2>👦👧 使用 3 天或登入 3 次以上的學生（${res.stu.length} 位）</h2>
      <p class="note">三種登入方式（同步碼、信箱、Google）用同一個信箱就是同一位學生。「使用天數」＝有在學習小伙伴留下紀錄的日子；「登入次數」從這一版開始記（以前的登入沒有紀錄）。年班座號是學生參加線上測驗時自己填的。<b>學生資料是個資，請不要截圖外流。</b></p>
      <div class="row noprint"><input id="stQ" placeholder="🔍 找信箱或年班座號" value="${esc(stuQ)}" style="flex:1;min-width:200px"><span class="small">點欄位標題可以排序</span></div>
      <div class="tablewrap"><table><tr>${STU_COLS.map(c => `<th class="sort${c[2] ? ' n' : ''}" data-sort="${c[0]}">${c[1]}${stuSort.k === c[0] ? (stuSort.desc ? ' ▼' : ' ▲') : ''}</th>`).join('')}</tr>
      ${rows.map(r => `<tr><td>${esc(r.em)}</td><td>${esc(r.who)}</td><td class="n">${r.d}</td><td class="n">${r.ln}</td><td>${esc(r.last)}</td><td class="n">${r.s}</td><td class="n">${r.xp}</td><td class="n">Lv${r.b}</td>
        <td>${esc(r.fav)}${r.games ? `<div class="small">🎮 ${esc(r.games)}</div>` : ''}</td>
        <td>${esc(r.en)}${r.enOther ? `<div class="small">${esc(r.enOther)}</div>` : ''}<div class="small">學過 ${r.ew} 個單字</div></td>
        <td>${esc(r.math)}${r.mg ? `<div class="small">精熟到 ${r.mg} 年級</div>` : ''}${r.mtop ? `<div class="small">最近最常練：${esc(r.mtop)}</div>` : ''}</td>
        <td>${esc(r.typ)}${r.tbest ? `<div class="small">最高分：${esc(r.tbest)}</div>` : ''}</td></tr>`).join('') || `<tr><td colspan="${STU_COLS.length}">${stuQ ? '找不到' : '還沒有使用 3 天以上的學生'}</td></tr>`}
      </table></div></div>`;
  }
  function csv(res) {
    const rows = res.stu.map(stuRow);
    const head = ['信箱', '年班座號', '使用天數', '登入次數', '上線天數', '最後使用', '星星', '經驗值', '親密度Lv', '解鎖夥伴', '喜歡的活動', '最常玩的遊戲', '英語（目前路線）', '英語（其他路線）', '學過單字', '數學', '數學精熟到幾年級', '最近最常練', '打字', '打字最高分'];
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lines = [head.map(q).join(',')].concat(rows.map(r => [r.em, r.who, r.d, r.ln, r.ld, r.last, r.s, r.xp, r.b, r.pu, r.fav, r.games, r.en, r.enOther, r.ew, r.math, r.mg || '', r.mtop, r.typ, r.tbest].map(q).join(',')));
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

  function render() {
    if (!RES) return;
    const res = RES.res;
    const body = tab === 'tasks' ? tasks(res) : tab === 'students' ? students(res) : tab === 'levels' ? levels(res) : overview(res);
    show(header(res, RES.hourly) + `<div class="pane">${body}</div>`);
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
    document.querySelectorAll('[data-sort]').forEach(th => th.onclick = () => { const k = th.dataset.sort; stuSort = { k, desc: stuSort.k === k ? !stuSort.desc : true }; render(); });
    const q = $('stQ'); if (q) q.oninput = () => { stuQ = q.value; const pos = q.selectionStart; render(); const q2 = $('stQ'); q2.focus(); q2.setSelectionRange(pos, pos); };
    $('stCsv').onclick = () => csv(res);
    $('stRun').onclick = runNow;
  }

  const ERR = {
    auth: '這台的老師資料過期或還沒設定：請先到 <a href="./teacher.html">教師頁</a> 的「③ 👍 老師蓋章」用信箱驗證，再回來這一頁。',
    not_admin: '這個信箱還不能看學習分析（學生資料是個資）。請管理者在試算表「設定」工作表 <b>B4</b> 填上這個信箱（多個用逗號分開）；管理者信箱（B3）本來就可以看。',
    bad_action: '雲端程式還是舊版：請把新的 <b>雲端同步/Code.gs</b> 貼到 Apps Script，部署 → 管理部署作業 → 編輯 → 版本選「新版本」→ 部署。',
    wait: '剛剛才更新過，請過幾分鐘再按（避免試算表太忙）。'
  };
  async function runNow() {
    const b = $('stRun'); if (b) { b.disabled = true; b.textContent = '整理中…（可能要 1 分鐘）'; }
    try {
      const r = await post('anRun');
      if (r.ok) { RES = { res: r.res, hourly: r.hourly }; topMsg(`<div class="msg ok">✅ 更新好了：這次整理了 ${r.res.done} 位有變動的學生。</div>`); render(); }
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
        topMsg('<div class="msg info">雲端還沒整理過。按下面的按鈕整理第一次（學生多的話要等 1 分鐘左右）；之後在 Apps Script 執行一次 <b>setupAnalysis</b>，就會每小時自動更新。</div>');
        show('<div class="card"><button class="main" id="stRun">📊 整理第一次</button></div>'); $('stRun').onclick = runNow; return;
      }
      topMsg('');
      RES = { res: r.res, hourly: r.hourly };
      render();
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
      pzs: [L.slice(), L.slice(0, Math.ceil(L.length * 0.8)), L.slice(0, Math.ceil(L.length * 0.8)), L.slice(0, 2), L.slice(0, 2), L.slice(0, 1)],
      stu: [
        { id: 'u1', em: 'kid1@x.tw', who: '4-3-12', ln: 1, ld: 5, o: { s: 50, x: 300, b: 3, d: 6, dl: '2026-12-19', sub: { puzzle: 9, math: 3 }, pz: { [L[0]]: 5 }, en: { kid: [0, 1, 2] }, et: 'kid', ew: 30, mp: { a1: 3, a2: 1 }, mn: { a1: 7 }, ty: { en: { [CAT.typing.en[0][0]]: 3 } }, tb: { typing: 21 } } },
        { id: 'u2', em: 'kid2@x.tw', who: '', ln: 4, ld: 2, o: { s: 5, x: 20, b: 1, d: 2, dl: '2026-12-18', sub: { english: 2 } } }
      ]
    };
    RES = { res: fake, hourly: false };
    tab = 'overview'; render();
    const h1 = $('app').innerHTML;
    ok(/有雲端紀錄的學生/.test(h1) && h1.includes('>6<'), '總覽：使用人數');
    ok(h1.includes(esc(pz0.levels[2][1])) && /卡關點/.test(h1), '總覽：找出卡關點（第 2 關 5 人 → 第 3 關 1 人）');
    ok(/還沒設定每小時自動更新/.test(h1) && /setupAnalysis/.test(h1), '沒設定觸發器：提醒老師執行 setupAnalysis');
    tab = 'tasks'; render();
    const h2 = $('app').innerHTML;
    ok(h2.includes(esc(pz0.name)) && h2.includes('20') && /其他（新代號）/.test(h2), '各任務：用名稱顯示，新代號放「其他」');
    tab = 'students'; render();
    const h3 = $('app').innerHTML;
    ok(h3.includes('kid1@x.tw') && h3.includes('4-3-12') && /精熟到 1 年級/.test(h3) && /學過 30 個單字/.test(h3) && /英打 1／/.test(h3), '學生名單：信箱、年班座號、英語、數學、打字');
    stuQ = 'kid2'; render();
    ok(!$('app').innerHTML.includes('kid1@x.tw') && $('app').innerHTML.includes('kid2@x.tw'), '學生名單：搜尋');
    stuQ = ''; stuSort = { k: 'd', desc: false }; render();
    ok($('app').innerHTML.indexOf('kid2@x.tw') < $('app').innerHTML.indexOf('kid1@x.tw'), '學生名單：排序');
    tab = 'levels'; render();
    const h4 = $('app').innerHTML;
    ok(new RegExp(esc(pz0.name) + '[\\s\\S]*?急需加關卡').test(h4) || /建議先加關卡/.test(h4), '遊樂場：大家都快破完的遊戲 → 建議加關卡');
    ok(/題目每次不一樣，不用加關卡/.test(h4), '遊樂場：隨機題目的遊戲不用加關卡');
    ok(Object.keys(IDX).length > 400 && CAT.made, '關卡名稱對照表有載入');
    tab = 'overview'; stuSort = { k: 'd', desc: true }; RES = null; show(''); topMsg('');
    const bad = out.filter(x => !x[0]);
    document.body.dataset.statsSelftest = bad.length ? 'FAIL ' + bad.map(x => x[1]).join('｜') : 'PASS ' + out.length;
    return out;
  }

  window.PuppyStats = { _t: { info, gameStats, verdict, stuRow, selfTest } };
  if (TEST) selfTest(); else load();
})();
