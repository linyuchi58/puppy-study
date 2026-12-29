// 《汪汪小精靈 學習小伙伴》📚 國語教室・閱讀島：🎮 6 種挑戰遊戲（v3.132.0）
// 🕵️ 證據偵探、🧩 段落拼圖、📡 真假消息站、👾 魔王長文、📅 每日一篇、👫 雙人閱讀王。低、中、高年級各一套，內容在 zh_read_data.js 的 GAME。
// 共同的原則：不比誰讀得快；答錯不會失敗，會提醒回去看哪裡。
// 雙人閱讀王沒有星星（同一台電腦兩個人玩）；其他五種過關有星星和扭蛋能量。
// 這個檔案要放在 zh_read.js 前面載入，由 zh_read.js 呼叫 PUPPY_READ_GAMES(工具) 建立模組。
window.PUPPY_READ_GAMES = function (T) {
  'use strict';
  const { K, DATA, setup, play, plain } = T, { ART, LV, GAME } = DATA, { shuffle, starsBy, rng } = K;
  const MARK = { low: 'a', mid: 'd', high: 'g' }, NAME = { low: '低年級', mid: '中年級', high: '高年級' };

  const css = { id: 'rgCss', text: T.css.text + `
.rg-t{margin:0 0 14px;background:#f3f0ff;border:2px solid #d0bfff;border-radius:18px;padding:10px 14px 14px}
.rg-t h3{margin:0 0 8px;color:#5f3dc4;font-size:1.2rem}
.rg-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.rg-g button{font-family:inherit;text-align:left;border:2px solid #b197fc;border-radius:16px;background:#fff;color:#3b3229;padding:10px 12px;cursor:pointer;line-height:1.5;min-height:92px}
.rg-g button:hover{background:#faf8ff}.rg-g b{display:block;font-size:1.12rem;color:#5f3dc4}.rg-g small{display:block;font-weight:700;font-size:.92rem}
.rg-g .pg{color:#8a4b08}
.rg-claim{background:#fff9db;border:2px solid #ffe066;border-radius:14px;padding:10px 14px;margin:8px 0;font-size:1.15em}
.rg-pz{display:grid;gap:10px;max-width:860px;margin:0 auto;text-align:left}
.rg-pz .lk-c{text-align:left;font-weight:700;line-height:1.75;font-size:1.1rem}.rg-pz.low .lk-c{font-size:1.45rem}
.rg-pz .lk-c b{color:#2b7a30}
.rg-msg{background:#fff;border:2px solid #a5d8ff;border-radius:18px;padding:12px 16px;margin:8px 0}
.rg-msg small{display:block;color:#1864ab;font-weight:900;font-size:.95em;margin-bottom:4px}
.rg-two{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:10px 0}
.rg-two button{font-family:inherit;font-weight:900;font-size:1.25rem;border:0;border-radius:18px;color:#fff;min-height:84px;cursor:pointer;touch-action:manipulation;line-height:1.4}
.rg-two button:nth-child(1){background:#c92a2a}.rg-two button:nth-child(2){background:#1864ab}
.rg-two button[disabled]{opacity:.45;cursor:default}
.rg-sc{display:flex;justify-content:center;gap:24px;font-size:1.25rem;font-weight:900}.rg-sc b:nth-child(1){color:#c92a2a}.rg-sc b:nth-child(2){color:#1864ab}
@media (max-width:700px){.rg-g{grid-template-columns:repeat(2,minmax(0,1fr))}.rg-g button small:not(.pg){font-size:.88rem}}` };

  const nextBtn = (g, box, label, fn) => {
    const r = document.createElement('div'); r.className = 'lb-row'; r.innerHTML = `<button class="btn btn-orange" id="rgNext">${label}</button>`; box.appendChild(r);
    r.firstChild.addEventListener('click', () => { g.ctx.snd('tap'); fn(); });
    try { r.scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ }
  };
  const hintIn = (box, h, k) => { let e = box.querySelector('.rd-hint'); if (!e) { e = document.createElement('div'); e.setAttribute('role', 'status'); box.appendChild(e); } e.className = 'rd-hint' + (k ? ' ' + k : ''); e.innerHTML = h; };

  // ── 證據偵探：每個說法都要點出證據句，文章沒寫的就說「沒有證據」──
  function detective(d, low) {
    return g => {
      const S = setup(g, ART[d[0]], low), z = S.z, C = shuffle(d[2]); let i = 0;
      S.show(ART[d[0]].P.length); g.q('.rd').classList.add('qs');   // 手機上文章自己捲，說法才看得到
      const ask = () => {
        S.pickOn(null); S.look(0); S.art.querySelectorAll('.ok,.no').forEach(e => e.classList.remove('ok', 'no'));
        if (i >= C.length) { S.side.innerHTML = '<div class="rd-rep">🕵️ 破案了！每個說法你都查過證據。<br>以後聽到別人說的話，也可以想一想：<b>證據在哪裡？</b></div>'; g.finish(starsBy(g.misses, 1, 3)); return; }
        const [say, ev, why] = C[i]; let over = false, bad = false;
        S.side.innerHTML = `<div class="rd-q${low ? ' low' : ''}"><div class="rd-no">🕵️ 線索 ${i + 1}／${C.length}</div>有人這樣說：<div class="rg-claim">「${z(say)}」</div>👆 在文章裡點出能證明的句子。<div class="lb-row"><button class="btn btn-soft" id="rgNone">🚫 文章裡沒有證據</button></div></div>`;
        const box = S.side.querySelector('.rd-q'), slip = h => { if (!bad) { bad = true; g.misses++; } g.ctx.snd('bad'); hintIn(box, h); };
        const good = () => { over = true; S.on = () => {}; g.ctx.snd('hit'); g.q('#rgNone').disabled = true; hintIn(box, `✅ ${z(why)}`, 'ok'); i++; nextBtn(g, box, i < C.length ? '下一條線索 ▶' : '破案 ▶', ask); };
        S.pickOn((id, el) => {
          S.art.querySelectorAll('.no').forEach(e => e.classList.remove('no'));
          if (ev && ev.includes(id)) { el.classList.add('ok'); S.look(0); good(); }
          else { el.classList.add('no'); slip(ev ? '🔎 這一句還不能證明，再找找看。' : '🔎 這一句真的有說到嗎？一個字一個字看，不要自己猜。'); }
        });
        g.q('#rgNone').addEventListener('click', () => { if (over) return; if (!ev) good(); else { slip(`🔎 其實有證據喔！再讀一次第 ${ev[0].split('.')[0]} 段。`); S.look(+ev[0].split('.')[0]); } });
      };
      g.st.ans = () => C[i]; ask();
    };
  }

  // ── 段落拼圖：把打散的段落照順序點出來 ──
  const lastPz = {};
  function puzzle(id, pool, low) {
    return g => {
      const left = pool.filter(x => x[0] !== lastPz[id]), [k, why] = shuffle(left.length ? left : pool)[0], a = ART[k], z = s => T.zy(s, low); lastPz[id] = k;
      let ord = shuffle(a.P.map((_, i) => i)); if (ord.every((x, i) => x === i)) ord.reverse(); let n = 0, bad = false;
      g.st.n = a.P.length;
      g.body.innerHTML = `<div class="rd-q" style="max-width:860px;margin:0 auto 10px"><div class="rd-no">🧩 ${a.ico} ${z(a.t)}</div>先把每一段都讀過，再從<b>第一段</b>開始，照順序點。</div><div class="rg-pz${low ? ' low' : ''}">${ord.map(i => `<button class="lk-c" data-k="${i}">${a.P[i].map(z).join('')}</button>`).join('')}</div><div id="rgEnd" style="max-width:860px;margin:10px auto"></div>`;
      const el = g.q('.rg-pz'), end = g.q('#rgEnd');
      g.on(el, 'click', '[data-k]', b => {
        if (b.disabled) return;
        if (+b.dataset.k === n) {
          n++; bad = false; b.disabled = true; b.classList.add('right'); b.insertAdjacentHTML('afterbegin', `<b>第 ${n} 段　</b>`); g.ctx.snd('tap'); end.innerHTML = '';
          if (n === a.P.length) { Array.from(el.children).sort((x, y) => x.dataset.k - y.dataset.k).forEach(x => el.appendChild(x)); g.ctx.snd('hit'); hintIn(end, `✅ 文章接起來了！💡 ${z(why)}`, 'ok'); nextBtn(g, end, '完成 ▶', () => { end.querySelector('.lb-row').remove(); g.finish(starsBy(g.misses, 0, 2)); }); }
        } else {
          if (!bad) { bad = true; g.misses++; } g.ctx.snd('bad'); b.classList.add('lk-shake'); g.after(420, () => b.classList.remove('lk-shake'));
          hintIn(end, n ? `🔎 第 ${n} 段後面接的不是這一段。看看第 ${n} 段說到哪裡，再找「後來」、「所以」、「第二天」這類的詞。` : '🔎 開頭通常先介紹人物、時間，或先提出一個問題。');
          try { end.scrollIntoView({ block: 'nearest' }); } catch (e) { /* 忽略 */ }
        }
      });
    };
  }

  // ── 真假消息站：先判斷，再說理由 ──
  function news(bank, low) {
    return g => {
      const z = s => T.zy(s, low), Q = shuffle(shuffle(bank.filter(x => x.ok)).slice(0, 3).concat(shuffle(bank.filter(x => !x.ok)).slice(0, 3))); let i = 0;
      g.body.innerHTML = `<div class="rd solo"><div id="rgN"></div></div>`; const root = g.q('#rgN');
      const ask = () => {
        if (i >= Q.length) { root.innerHTML = '<div class="rd-rep">📡 今天的消息都檢查完了！記住三個問題：<br>1. <b>誰說的？</b>　2. <b>什麼時候說的？</b>　3. <b>有沒有證據？</b></div>'; g.finish(starsBy(g.misses, 1, 3)); return; }
        const q = Q[i]; let bad = false; g.st.q = q;
        const slip = (box, h) => { if (!bad) { bad = true; g.misses++; } g.ctx.snd('bad'); hintIn(box, h); };
        root.innerHTML = `<div class="rd-q${low ? ' low' : ''}"><div class="rd-no">📡 消息 ${i + 1}／${Q.length}</div><div class="rg-msg"><small>${z(q.f)}</small>${z(q.t)}</div><div id="rgA">看到這個消息，你會怎麼做？<div class="rd-ch"><button class="lk-c" data-j="1">✅ 可以相信</button><button class="lk-c" data-j="0">🔍 先查一查</button></div></div></div>`;
        const box = root.firstChild;
        box.querySelectorAll('[data-j]').forEach(b => b.addEventListener('click', () => {
          if (b.disabled) return;
          if (+b.dataset.j !== q.ok) { b.disabled = true; b.classList.add('wrong'); slip(box, q.ok ? '🔎 看看是誰說的，也想想能不能查得到。' : '🔎 先別急著相信！想想是誰說的，有沒有證據。'); return; }
          g.ctx.snd('tap'); const h = box.querySelector('.rd-hint'); if (h) h.remove();
          g.q('#rgA').innerHTML = `${q.ok ? '✅ 可以相信' : '🔍 先查一查'}。<b>為什麼？</b><div class="rd-ch${low ? ' low' : ''}">${shuffle(q.r.map((x, k) => [x, k])).map(x => `<button class="lk-c" data-r="${x[1]}">${z(x[0])}</button>`).join('')}</div>`;
          const rs = Array.from(box.querySelectorAll('[data-r]'));
          rs.forEach(r => r.addEventListener('click', () => {
            if (r.disabled) return; r.disabled = true;
            if (r.dataset.r !== '0') { r.classList.add('wrong'); slip(box, '🔎 這個理由和消息是真是假沒有關係，再想想看。'); return; }
            r.classList.add('right'); rs.forEach(x => { x.disabled = true; }); g.ctx.snd('hit'); hintIn(box, `✅ ${z(q.why)}`, 'ok'); i++; nextBtn(g, box, i < Q.length ? '下一則 ▶' : '完成 ▶', ask);
          }));
        }));
      };
      ask();
    };
  }

  // ── 每日一篇：同一天、同一個年級，全班都是同一篇；中斷不歸零，只累積天數 ──
  const cq = (b, k) => [].concat(...LV.filter(l => l.b === b && l.art === k).map(l => l.Q.filter(q => q.k === 'c')));
  const arts = b => Array.from(new Set(LV.filter(l => l.b === b && l.art).map(l => l.art)));
  const dayNo = d => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
  function daily(b, day) {
    const A = arts(b), n = A.length, turn = Math.floor(day / n), k = shuffle(A, rng(turn * 7 + 3))[day % n];
    return { b, art: k, Q: shuffle(cq(b, k), rng(day)).slice(0, 4), game: 1 };
  }
  const dayId = b => `rx${MARK[b]}t1`;
  const dailyPlay = b => g => {
    const lv = daily(b, dayNo(new Date())), had = !T.ctx().dayLeft({ id: dayId(b), per: 1 });
    lv.short = '每日一篇'; lv.end = (x, s) => {
      if (!had) { x.finish(s); return; }
      x.done = true; x.ctx.snd('win'); x.box.innerHTML = `<div class="lb-result"><div class="lb-big">📅 今天的已經讀過了</div><p>再讀一次，會記得更牢！明天會有另一篇。</p><div class="lb-row"><button class="btn btn-orange" id="lbMenu">回選單</button></div></div>`;
      x.box.querySelector('#lbMenu').addEventListener('click', () => { x.ctx.snd('tap'); x.ctx.back(); });
    };
    play(lv)(g);
  };

  // ── 雙人閱讀王：同一台電腦，兩個人都按「讀完了」才開始搶答 ──
  const duelArts = b => arts(b).filter(k => cq(b, k).length >= 4);
  const lastDuel = {};
  const duel = b => g => {
    const low = b === 'low', pool = duelArts(b).filter(k => k !== lastDuel[b]), k = shuffle(pool)[0], a = ART[k]; lastDuel[b] = k;
    const S = setup(g, a, low), z = S.z, Q = shuffle(cq(b, k)).slice(0, 5), sc = [0, 0], N = ['🔴 紅隊', '🔵 藍隊'], left = S.art.parentNode, root = g.q('.rd'); let i = 0, keys = null;
    g.st.Q = Q; g.st.sc = sc;
    const onKey = e => { if (!keys || e.repeat) return; const w = e.code === 'KeyA' ? 0 : e.code === 'KeyL' ? 1 : -1; if (w >= 0) { e.preventDefault(); keys(w); } };
    document.addEventListener('keydown', onKey); g.offs.push(() => document.removeEventListener('keydown', onKey));
    const two = (label, fn) => {   // 兩個大按鈕：用 pointerdown 才公平，鍵盤用 A 和 L
      const w = document.createElement('div'); w.className = 'rg-two'; w.innerHTML = N.map((n, j) => `<button data-w="${j}">${n}<br>${label}</button>`).join('');
      w.querySelectorAll('button').forEach(x => { const f = e => { if (x.disabled) return; if (e.type === 'pointerdown') e.preventDefault(); fn(+x.dataset.w, x); }; x.addEventListener('pointerdown', f); x.addEventListener('click', f); });
      keys = j => { const x = w.querySelector(`[data-w="${j}"]`); if (x && !x.disabled) fn(j, x); };
      return w;
    };
    const score = () => `<div class="rg-sc"><b>${N[0]} ${sc[0]}</b><b>${N[1]} ${sc[1]}</b></div>`;
    S.show(a.P.length);
    S.side.innerHTML = '<div class="rd-q"><div class="rd-no">👫 兩個人一起讀</div>讀完、讀懂了再按。<b>兩個人都按了才開始</b>，不用急。<br><span style="font-size:.95rem">鍵盤：紅隊按 A，藍隊按 L。</span></div>';
    const rd = [0, 0];
    S.side.firstChild.appendChild(two('讀完了', (w, x) => { rd[w] = 1; x.disabled = true; x.innerHTML = `${N[w]}<br>✔ 準備好了`; g.ctx.snd('tap'); if (rd[0] && rd[1]) { keys = null; g.after(500, ask); } }));
    function ask() {
      if (i >= Q.length) {
        const win = sc[0] === sc[1] ? '🤝 平手！兩個人都讀得很仔細' : `🏆 ${N[sc[0] > sc[1] ? 0 : 1]}是今天的閱讀王！`; left.hidden = false; root.classList.remove('solo', 'qs');
        S.side.innerHTML = `<div class="rd-q" style="text-align:center"><div class="lb-big">${win}</div>${score()}<div class="lb-row"><button class="btn btn-orange" id="rgAg">🔁 換一篇再比</button></div></div>`; g.ctx.snd('win'); g.done = true;
        g.q('#rgAg').addEventListener('click', () => { g.ctx.snd('tap'); mods[b]._t.startFree('duel'); }); return;
      }
      const q = Q[i], O = shuffle([[q.ok]].concat(q.bad)); let who = -1, tried = 0; left.hidden = true; root.classList.add('solo', 'qs'); S.look(0);
      S.side.innerHTML = `${score()}<div class="rd-q${low ? ' low' : ''}"><div class="rd-no">第 ${i + 1}／${Q.length} 題　先想好答案，再搶答</div><div>${z(q.q)}</div><div class="rd-ch${low ? ' low' : ''}">${O.map((o, j) => `<button class="lk-c" data-o="${j}" disabled>${z(o[0])}</button>`).join('')}</div></div>`;
      const box = S.side.querySelector('.rd-q'), bs = Array.from(box.querySelectorAll('[data-o]')), buzz = two('我知道！', w => turn(w)); box.appendChild(buzz);
      const turn = w => { who = w; keys = null; buzz.remove(); left.hidden = false; root.classList.remove('solo'); g.ctx.snd('tap'); bs.forEach(x => { x.disabled = x.classList.contains('wrong'); }); hintIn(box, `${N[w]}請作答。文章打開了，可以再確認一次。`, 'tip'); };
      const over = h => { keys = null; bs.forEach((x, j) => { x.disabled = true; if (O[j].length === 1) x.classList.add('right'); }); hintIn(box, h, 'ok'); i++; nextBtn(g, box, i < Q.length ? '下一題 ▶' : '看結果 ▶', ask); };
      bs.forEach((x, j) => x.addEventListener('click', () => {
        if (x.disabled || who < 0) return;
        if (O[j].length === 1) { sc[who]++; g.ctx.snd('hit'); S.side.querySelector('.rg-sc').outerHTML = score(); over(`✅ ${N[who]}得一分！${z(q.why)}`); return; }
        x.classList.add('wrong'); g.ctx.snd('bad'); tried++;
        if (tried > 1) { over(`💡 答案是「${z(q.ok)}」。${z(q.why)}`); return; }
        turn(1 - who); hintIn(box, `🔎 ${z(O[j][2])}<br>換${N[who]}回答。`);
      }));
    }
    g.st.ask = ask;
  };

  // ── 每個年級一個模組 ──
  const mods = {};
  const KIND = [['d', '🕵️', '證據偵探', '說的話有沒有證據？到文章裡找'], ['p', '🧩', '段落拼圖', '把打散的文章接回去'], ['n', '📡', '真假消息站', '這個消息可以相信嗎？'], ['b', '👾', '魔王長文', '讀懂一篇長文章，打敗魔王'], ['t', '📅', '每日一篇', '每天一篇，讀 4 題']];
  Object.keys(MARK).forEach(b => {
    const low = b === 'low', B = GAME.boss[b], id = (k, n) => `rx${MARK[b]}${k}${n}`;
    const bossLv = { b, isl: 'main', art: B.art, Q: B.Q, boss: B, game: 1, gist: true, short: '魔王長文' };
    const tasks = [].concat(
      GAME.det[b].map((d, i) => ({ id: id('d', i + 1), ico: '🕵️', short: d[1], desc: `證據偵探　《${ART[d[0]].t}》`, goal: '證據偵探　每個說法都要找到證據才能破案', learn: '讀懂文章，不是靠感覺。說得出「是哪一句告訴我的」，才算真的讀懂；文章沒有寫的，就不能說一定。', play: detective(d, low) })),
      GAME.puz[b].map((p, i) => ({ id: id('p', i + 1), ico: '🧩', short: p[0], desc: '段落拼圖　每次抽一篇', goal: '段落拼圖　把段落照順序接起來', learn: '時間的詞、「可是」、「所以」和前後提到的同一件事，都是把段落接起來的線索。', play: puzzle(id('p', i + 1), p[1], low) })),
      [{ id: id('n', 1), ico: '📡', short: '真假消息站', desc: '公告、廣告、留言，哪些可以相信？', goal: '真假消息站　先判斷，再說出理由', learn: '看到消息先問：誰說的？什麼時候說的？有沒有證據？查不到就先不要轉傳。', play: news(GAME.news[b], low) },
        { id: id('b', 1), ico: B.ico, short: `${B.name}的長文章`, desc: `魔王長文　《${ART[B.art].t}》`, goal: '魔王長文　把學過的方法都用上', learn: '文章變長也不用怕：一段一段讀，邊讀邊想這一段在說什麼，答題時再回頭找。', play: play(bossLv) },
        { id: dayId(b), ico: '📅', short: '每日一篇', desc: '每天換一篇，中斷也不會歸零', goal: '每日一篇　讀一篇，答 4 題', learn: '每天讀一點點，比一次讀很多更容易進步。', play: dailyPlay(b) }]
    ).map(t => Object.assign({ xp: 8 }, t));
    const m = mods[b] = K.make({ pre: `閱讀島・${NAME[b]}挑戰`, voice: true, css, intro: '', frees: [{ id: 'duel', name: '👫 雙人閱讀王', desc: '兩個人一起讀、一起搶答', tip: '兩個人用同一台電腦。先一起讀文章，兩個人都讀完才開始搶答。', play: duel(b) }], groups: [{ h: '🎮 挑戰遊戲', ids: tasks.map(t => t.id) }], tasks, check: e => check(b, bossLv, e) });
    // 選單上的 6 個遊戲按鈕：同一種有好幾關時，先開還沒過的那一關
    m.tiles = el => {
      const ctx = T.ctx(), won = t => ctx.wins(t.id) > 0;
      if (!document.getElementById(css.id)) { const s = document.createElement('style'); s.id = css.id; s.textContent = css.text; document.head.appendChild(s); }
      el.innerHTML = `<div class="rg-t"><h3>🎮 挑戰遊戲</h3><div class="rg-g">${KIND.map(([k, ico, nm, sub]) => {
        const L = tasks.filter(t => t.id[3] === k), n = L.filter(won).length;
        const pg = k === 't' ? (ctx.dayLeft({ id: dayId(b), per: 1 }) ? `今天還沒讀　累積 ${ctx.wins(dayId(b))} 天` : `✔ 今天讀過了　累積 ${ctx.wins(dayId(b))} 天`) : L.length > 1 ? `🏆 過關 ${n}／${L.length}` : n ? '🏆 過關了' : '還沒挑戰';
        return `<button data-rg="${k}"><b>${ico} ${nm}</b><small>${sub}</small><small class="pg">${pg}</small></button>`;
      }).join('')}<button data-rg="duel"><b>👫 雙人閱讀王</b><small>兩個人一起讀、一起搶答</small><small class="pg">同一台電腦玩</small></button></div></div>`;
      el.querySelectorAll('[data-rg]').forEach(x => x.addEventListener('click', () => {
        ctx.snd('tap'); const k = x.dataset.rg; if (k === 'duel') { m._t.startFree('duel'); return; }
        const L = tasks.filter(t => t.id[3] === k), t = L.find(y => !won(y)) || shuffle(L)[0]; m._t.startTask(tasks.indexOf(t));
      }));
    };
  });

  function check(b, bossLv, e) {
    const w = NAME[b] + '挑戰遊戲', ids = k => { const o = {}; ART[k].P.forEach((p, i) => p.forEach((_, j) => { o[`${i + 1}.${j + 1}`] = 1; })); return o; };
    const say = s => { if (b !== 'low') return; const t = plain(s), m = T.ZY[t]; if (!m || m.split(' ').length !== (t.match(/[\u4e00-\u9fff]/g) || []).length) e.push(`${w} 少注音：${t.slice(0, 8)}`); };
    T.check(e, [bossLv]);
    GAME.det[b].forEach(d => { const o = ids(d[0]); if (d[2].length !== 5 || !d[2].some(c => !c[1])) e.push(`${w}「${d[1]}」說法不對`); d[2].forEach(c => { (c[1] || []).forEach(x => { if (!o[x]) e.push(`${w}「${d[1]}」證據句 ${x} 不存在`); }); say(c[0]); say(c[2]); }); });
    GAME.puz[b].forEach(p => p[1].forEach(x => { if (!ART[x[0]] || ART[x[0]].P.length < 4) e.push(`${w}「${p[0]}」文章不對`); say(x[1]); }));
    GAME.news[b].forEach(n => { if (n.r.length !== 3 || new Set(n.r).size !== 3 || !n.why) e.push(`${w} 消息「${n.t.slice(0, 6)}」`); [n.f, n.t, n.why].concat(n.r).forEach(say); });
    if ([1, 0].some(k => GAME.news[b].filter(n => n.ok === k).length < 3)) e.push(`${w} 消息不夠`);
    // 每一天都要有文章和 4 題；同一輪不重複
    const A = arts(b), n = A.length, s0 = Math.ceil(20000 / n) * n, D = Array.from({ length: n }, (_, i) => daily(b, s0 + i));
    if (D.some(d => d.Q.length < 3) || new Set(D.map(d => d.art)).size !== n) e.push(`${w} 每日一篇排不好`);
    if (duelArts(b).length < 3) e.push(`${w} 雙人閱讀王文章不夠`);
  }
  mods._t = { daily, dayNo, duelArts };
  return mods;
};
