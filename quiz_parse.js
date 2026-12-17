// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》線上測驗 —— 把貼上的文字變成選擇題（v3.63.0）
// 老師 2026-12-17：「讓老師出題盡量輕鬆（例如結合現有的出題gem，然後直接貼上並解析）」
// 看得懂的格式：
//   1. 一般考卷：「1. 題目」＋「(A) … (B) …」（同一行或分行都可以）＋「答案：B」；考卷式「( B ) 1. 題目」；最後面才列「1.B 2.C」或「答案：BCAD」
//   2. 選項可以是 A B C D、甲乙丙丁、①②③④、(1)(2)(3)(4)；正確選項旁邊有 ✓ ✅ ★（正確）也可以
//   3. Gem／ChatGPT 的 Markdown（**粗體**、清單符號）、JSON、從試算表複製的表格（題目、選項…、答案）
//   4. 老師的「課堂桌遊題目生成器」（打地鼠、拖曳分類共用）：「任務：／正確：a, b／錯誤：c, d」→ 每個任務一題，抽 1 個正確、最多 3 個錯誤。
//      任務不到 5 個就多抽幾輪，湊到最多 10 題。沒有「錯誤：」的分類題，用別類的東西當錯誤選項，題目變成「下面哪一個是○○？」
// 回傳 { title, qs: [{ q, o: [選項], a: 正解第幾個（從 0 算，-1＝沒找到）, ex: 解析 }], note: [提醒] }
(function () {
  'use strict';
  const MAX_Q = 10, MAX_O = 4;
  const half = s => String(s).replace(/[Ａ-Ｚａ-ｚ０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
  const ALPHA = 'ABCDEFGH', ZH = '甲乙丙丁戊己', CIR = '①②③④⑤⑥';
  // 「B」「乙」「②」「2」→ 第幾個（從 0 算）；不是就 -1
  function letter(x) {
    const t = half(x || '').trim().toUpperCase();
    const m = t.match(/^[(（\[【「]?\s*([A-H]|[甲乙丙丁戊己]|[①-⑥]|[1-6])\s*[)）\]】」.、．:：]?(?=$|\s|[^A-Z0-9])/);
    if (!m) return -1;
    const c = m[1];
    return ALPHA.includes(c) ? ALPHA.indexOf(c) : ZH.includes(c) ? ZH.indexOf(c) : CIR.includes(c) ? CIR.indexOf(c) : +c - 1;
  }
  const clean = s => String(s == null ? '' : s).replace(/\*\*|__|`/g, '').replace(/<br\s*\/?>/gi, ' ').replace(/[ \t\u3000]+/g, ' ').trim();
  const same = (a, b) => clean(a).replace(/[\s。．.]/g, '') === clean(b).replace(/[\s。．.]/g, '');
  const MARK = /\s*(?:[✓✔✅☑★]|[(（]\s*(?:正確(?:答案)?|正解|答案|✓|✔)\s*[)）])\s*/;
  // 正解寫成文字時：和哪個選項一樣
  function findAns(ans, o) {
    if (ans == null || ans === '') return -1;
    const exact = o.findIndex(x => same(x, ans));
    if (exact >= 0) return exact;
    const k = letter(ans);
    if (k >= 0 && k < o.length) return k;
    const rest = String(ans).replace(/^[(（]?[A-Ha-h1-6][)）.、:：]\s*/, '');
    return o.findIndex(x => same(x, rest));
  }

  // ── JSON ──
  function fromJson(text) {
    const t = text.replace(/```(?:json)?/gi, '');
    const i = t.search(/[[{]/);
    if (i < 0) return null;
    const end = Math.max(t.lastIndexOf(']'), t.lastIndexOf('}'));
    let d; try { d = JSON.parse(t.slice(i, end + 1)); } catch (e) { return null; }
    const pick = (x, ks) => { for (const k of ks) if (x[k] !== undefined && x[k] !== null) return x[k]; };
    const title = !Array.isArray(d) ? pick(d, ['title', '標題', 'name', '主題']) : '';
    const arr = Array.isArray(d) ? d : pick(d, ['questions', 'quiz', 'items', '題目', 'data']);
    if (!Array.isArray(arr)) return null;
    const nums = [];
    const qs = arr.filter(x => x && typeof x === 'object').map(x => {
      let o = pick(x, ['options', 'choices', 'answers', '選項', 'o', 'answerOptions']) || [];
      if (!Array.isArray(o)) o = Object.keys(o).sort().map(k => o[k]);
      let a = -1;
      o = o.map((y, k) => { if (y && typeof y === 'object') { if (y.correct || y.isCorrect || y.is_correct) a = k; return clean(pick(y, ['text', 'option', 'label', 'content', '內容'])); } return clean(y).replace(/^[(（]?[A-Ha-h][)）.、:：]\s*/, ''); });
      const ix = pick(x, ['answerIndex', 'correctIndex', 'correct_index', 'answer_index', 'correctAnswerIndex']);
      const an = pick(x, ['answer', 'correct', 'correctAnswer', 'correct_answer', '答案', '正確答案', 'a']);
      if (a < 0 && ix !== undefined) a = +ix;
      else if (a < 0 && typeof an === 'number') { nums.push(an); a = { num: an, max: o.length }; }
      else if (a < 0) a = findAns(an, o);
      return { q: clean(pick(x, ['question', 'q', '題目', 'text', 'stem'])), o, a, ex: clean(pick(x, ['explanation', 'rationale', '解析', '說明', 'ex'])) };
    });
    const zero = nums.includes(0) || !qs.some(x => x.a.max && x.a.num === x.a.max);
    qs.forEach(x => { if (typeof x.a === 'object') x.a = zero ? x.a.num : x.a.num - 1; });
    return qs.length ? { title: clean(title), qs } : null;
  }

  // ── 任務：／正確：（分類 Gem）→ 「下面哪一個是○○？」 ──
  function fromSort(text, rnd) {
    const noZhu = s => clean(s).replace(/[(（][ㄅ-ㄩ˙ˊˇˋ\s]+[)）]/g, '').trim();
    const cats = []; let cur = null, title = '';
    text.split('\n').forEach(l => {
      let m;
      if ((m = l.match(/遊戲主題\s*[：:]\s*(.+)/)) && !title) title = noZhu(m[1]);
      else if ((m = l.match(/^\W*任務\s*[：:]\s*(.+)/))) { const name = noZhu(m[1]); cur = cats.find(c => c.name === name); if (!cur) cats.push(cur = { name, items: [], wrong: [] }); }
      else if ((m = l.match(/^\W*正確\s*[：:]\s*(.+)/)) && cur) m[1].split(/[,，、]/).map(noZhu).filter(Boolean).forEach(x => { if (!cur.items.includes(x)) cur.items.push(x); });
      else if ((m = l.match(/^\W*錯誤\s*[：:]\s*(.+)/)) && cur) m[1].split(/[,，、]/).map(noZhu).filter(Boolean).forEach(x => { if (!cur.wrong.includes(x)) cur.wrong.push(x); });
    });
    const good = cats.filter(c => c.items.length);
    const trap = good.some(c => c.wrong.length);
    if (!good.length || (good.length < 2 && !trap)) return null;
    const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const pools = good.map(c => mix(c.items)), qs = [];
    for (let r = 0; qs.length < MAX_Q && r < (trap && good.length >= 5 ? 1 : 10); r++) good.forEach((c, i) => {
      if (qs.length >= MAX_Q || !pools[i][r]) return;
      const wrong = mix(c.wrong.length ? c.wrong.filter(x => !c.items.includes(x)) : good.filter(x => x !== c).flatMap(x => x.items).filter(x => !c.items.includes(x))).slice(0, 3);
      if (!wrong.length) return;
      const o = mix([pools[i][r], ...wrong]);
      qs.push({ q: c.wrong.length ? `${c.name}（選出正確的一個）` : `下面哪一個是「${c.name.replace(/^[^\p{L}\p{N}]+/u, '')}」？`, o, a: o.indexOf(pools[i][r]), ex: '' });
    });
    return qs.length ? { title, qs, sort: true } : null;
  }

  // ── 表格：試算表複製（Tab）或 Markdown 表格（|） ──
  function fromTable(text) {
    const rows = text.split('\n').map(l => l.trim()).filter(Boolean).map(l => (l.includes('\t') ? l.split('\t') : /^\|.*\|$/.test(l) ? l.slice(1, -1).split('|') : null)).filter(r => r && !r.every(c => /^\s*:?-*:?\s*$/.test(c))).map(r => r.map(clean));
    if (!rows.length || rows.some(r => r.length < 4)) return null;
    const h = rows[0], isH = h.some(c => /^(題目|問題|question)/i.test(c));
    let qi = 0, ai = -1, ei = -1, oi = [];
    if (isH) {
      h.forEach((c, i) => {
        if (/^(題目|問題|question)/i.test(c)) qi = i;
        else if (/解析|說明|explan/i.test(c)) ei = i;
        else if (/答案|正解|正確|answer|correct/i.test(c) && !/^answer\s*[1-6]/i.test(c)) ai = i;
        else if (!/^(題號|編號|no\.?|#|time|時間|秒)/i.test(c)) oi.push(i);
      });
      rows.shift();
    } else {
      qi = rows.every((r, i) => /^\d+[.、]?$/.test(r[0])) ? 1 : 0;
      const w = Math.min(...rows.map(r => r.length));
      for (let i = w - 1; i > qi + 1 && ai < 0; i--) if (rows.every(r => letter(r[i]) >= 0 && clean(r[i]).length <= 3)) ai = i;
      if (ai < 0) ai = w - 1;
      for (let i = qi + 1; i < w; i++) if (i < ai) oi.push(i); else if (i > ai && ei < 0) ei = i;
    }
    const qs = rows.map(r => { const o = oi.map(i => r[i]).filter(x => x); return { q: r[qi] || '', o, a: findAns(r[ai], o), ex: ei >= 0 ? r[ei] || '' : '' }; }).filter(x => x.q && x.o.length >= 2);
    return qs.length ? { title: '', qs } : null;
  }

  // ── 一般文字 ──
  // 把一行切成選項：從 A（甲、①、(1)）開始、依序往下才算
  function splitOpts(line, want) {
    const sets = [
      [/(^|[\s\u3000;；,，。？?：:]|(?<=[^A-Za-z\s]))[(（\[【]\s*([A-Ha-h])\s*[)）\]】]\s*[.、:：]?\s*/g, c => ALPHA.indexOf(c.toUpperCase())],
      [/(^|[\s\u3000;；])([A-Ha-h])\s*[.．、:：)）]\s*/g, c => ALPHA.indexOf(c.toUpperCase())],
      [/(^|[\s\u3000;；])[(（]?\s*([甲乙丙丁])\s*[)）.．、:：]\s*/g, c => ZH.indexOf(c)],
      [/()([①②③④⑤⑥])\s*[.、:：]?\s*/g, c => CIR.indexOf(c)],
      [/(^|[\s\u3000;；]|(?<=\D))[(（]\s*([1-6])\s*[)）]\s*/g, c => +c - 1]
    ];
    for (const [re, idx] of sets) {
      const hit = []; let m, next = want; re.lastIndex = 0;
      while ((m = re.exec(line))) { if (idx(m[2]) === next) { hit.push([m.index + m[1].length, re.lastIndex]); next++; } if (m[0] === '') re.lastIndex++; }
      if (hit.length && (hit.length > 1 || hit[0][0] === 0 || want > 0)) {
        if (want > 0 && hit[0][0] !== 0) continue;
        return { head: line.slice(0, hit[0][0]).trim(), opts: hit.map((h, i) => line.slice(h[1], i + 1 < hit.length ? hit[i + 1][0] : undefined).replace(/[;；]\s*$/, '').trim()) };
      }
    }
    return null;
  }
  const ANS = /[(（【\[]?\s*(?:正確答案|正確選項|標準答案|參考答案|答案|正解|解答|answer|ans)\s*[】\])）]?\s*(?:是|為)?\s*[:：]\s*[(（「]?\s*([^)）】」\]]*)[)）】」\]]?/i;
  const EXP = /^[(（【\[]?\s*(?:答案解析|解析|詳解|說明|解釋|explanation|rationale)\s*[】\])）]?\s*[:：]\s*(.*)$/i;
  const NUM = /^(?:[(（【]\s*([A-Ha-h甲乙丙丁①-④1-4○×OXox✕]?)\s*[)）】]\s*)?(?:第\s*([0-9]{1,3}|[一二三四五六七八九十]+)\s*題\s*[.、:：．]?|(?:Q|題目|問題)\s*([0-9]{1,3})\s*[.、:：．)）]?|([0-9]{1,3})\s*[.、:：．)）](?![0-9]))\s*(.*)$/i;
  function fromText(text) {
    const lines = text.split('\n').map(l => half(clean(l)).replace(/^#{1,6}\s*/, '').replace(/^>\s*/, '').replace(/^[-•‧·]\s+/, '').replace(/^\*\s+/, '').trim()).filter(l => l && !/^[-=_*]{3,}$/.test(l));
    const numbered = lines.some(l => NUM.test(l));
    const qs = []; let cur = null, title = '', inKey = false, inEx = false;
    const key = {};
    const start = (q, pre) => { cur = { q, o: [], a: -1, ex: '', _a: pre || '', _m: -1 }; qs.push(cur); inEx = false; };
    const addOpts = list => list.forEach(x => { if (MARK.test(x) || /^\*/.test(x)) { cur._m = cur.o.length; x = x.replace(MARK, ' ').replace(/^\*\s*/, ''); } cur.o.push(clean(x)); });
    for (let l of lines) {
      // 最後面的答案表
      if (/^[【\[(（]?\s*(?:參考答案|正確答案|標準答案|答案|解答|答案卷|answer key|answers?)\s*[】\])）]?\s*[:：]?\s*$/i.test(l) && qs.length && (!cur || cur._a || numbered)) { if (cur && cur._a || qs.length > 1) { inKey = true; continue; } }
      const pairs = [...l.matchAll(/(\d{1,2})\s*[.、:：)）\-]?\s*[(（]?\s*([A-Ha-h甲乙丙丁①-④])(?![A-Za-z])/g)];
      if (qs.length && pairs.length && (inKey || (pairs.length >= 2 && l.replace(/(\d{1,2})\s*[.、:：)）\-]?\s*[(（]?\s*([A-Ha-h甲乙丙丁①-④])[)）]?/g, '').replace(/[\s,，、;；。:：]|參考|正確|標準|答案|解答|answers?|key/gi, '') === ''))) { pairs.forEach(m => { key[+m[1]] = m[2]; }); inKey = inKey || pairs.length >= 2; continue; }
      const run = l.match(/(?:答案|解答|answers?)\s*[:：]\s*([A-Da-d][\sA-Da-d,，、]*)$/i);
      if (run && qs.length > 1) { const s = run[1].replace(/[^A-Da-d]/g, ''); if (s.length === qs.length) { s.split('').forEach((c, i) => { key[i + 1] = c; }); continue; } }
      if (inKey && !NUM.test(l)) continue;

      let m = l.match(EXP);
      if (m && cur) { cur.ex = m[1]; inEx = true; continue; }
      // 這一行裡的「答案：B」
      m = l.match(ANS);
      if (m && cur && (m.index === 0 || /[(（【\[]/.test(m[0][0])) && !NUM.test(l)) {
        cur._a = m[1].trim(); l = (l.slice(0, m.index) + ' ' + l.slice(m.index + m[0].length)).trim();
        const e = l.match(EXP); if (e) { cur.ex = e[1]; inEx = true; continue; }
        if (!l) continue;
        if (m.index === 0) { cur.ex = cur.ex || l; continue; }
      }
      // 選項（有題目、而且編號接得上才算）
      if (cur) {
        const s = splitOpts(l, cur.o.length);
        if (s && (cur.o.length || cur.q) && !(numbered && NUM.test(l) && !/^[(（①]/.test(l))) {
          if (s.head) { if (cur.o.length) cur.o[cur.o.length - 1] += ' ' + s.head; else cur.q = clean(cur.q + ' ' + s.head); }
          addOpts(s.opts); inEx = false; continue;
        }
      }
      const nq = l.match(NUM);
      if (nq) {
        let q = nq[5], pre = nq[1] || '';
        inKey = false;
        const am = q.match(ANS); if (am) { pre = am[1].trim(); q = (q.slice(0, am.index) + q.slice(am.index + am[0].length)).trim(); }
        const s = splitOpts(q, 0);
        start(s ? s.head : q, pre);
        if (s) addOpts(s.opts);
        continue;
      }
      if (!cur) {
        const lm = l.match(/^(?:題目|問題|question)\s*[:：]\s*(.+)$/i);
        if (numbered && !lm) { if (!title && l.length <= 40) title = l.replace(/^(?:標題|主題|測驗名稱|title)\s*[:：]\s*/i, '').replace(/[:：]$/, ''); continue; }
        if (!numbered && !lm && /^(?:標題|主題|測驗名稱|title)\s*[:：]/i.test(l)) { title = l.replace(/^[^:：]+[:：]\s*/, ''); continue; }
        const s = splitOpts(lm ? lm[1] : l, 0);
        start(s ? s.head : (lm ? lm[1] : l)); if (s) addOpts(s.opts);
        continue;
      }
      if (inEx) { if (numbered) { cur.ex += ' ' + l; continue; } }
      if (cur.o.length >= 2 && !numbered) { const s = splitOpts(l, 0); start((s ? s.head : l).replace(/^(?:題目|問題)\s*[:：]\s*/, '')); if (s) addOpts(s.opts); }
      else if (!cur.o.length) cur.q = clean(cur.q + ' ' + l);
      // 選項後面多出來的字（例如「加油！」）不理它
    }
    qs.forEach((x, i) => {
      if (!x._a && key[i + 1]) x._a = key[i + 1];
      if (!x.o.length && /^[○×OXox✕對错錯是非]/.test(x._a)) { x.o = ['○ 對', '✕ 錯']; x.a = /^[○Oo對是]/.test(x._a) ? 0 : 1; }
      else { x.a = x._a ? findAns(x._a, x.o) : -1; if (x.a < 0) x.a = x._m; }
    });
    const good = qs.filter(x => x.q && x.o.length >= 2);
    return { title: clean(title), qs: good.map(x => ({ q: x.q, o: x.o, a: x.a, ex: clean(x.ex) })), bad: qs.length - good.length };
  }

  function parse(raw, rnd) {
    const text = String(raw || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').replace(/[\u200b\ufeff]/g, '');
    const note = [];
    if (!text.trim()) return { title: '', qs: [], note };
    const r = fromJson(text) || (/任務\s*[：:]/.test(text) && /正確\s*[：:]/.test(text) && fromSort(text, rnd || Math.random)) || fromTable(text) || fromText(text);
    let qs = r.qs.map(x => ({ q: clean(x.q), o: x.o.map(clean).filter(Boolean), a: Number.isInteger(x.a) ? x.a : -1, ex: x.ex || '' })).filter(x => x.q);
    if (r.sort) note.push('這是「任務／正確／錯誤」的格式，已經自動抽成選擇題，請看一下題目順不順。');
    if (r.bad) note.push(`有 ${r.bad} 題找不到選項，沒有放進來。`);
    if (qs.length > MAX_Q) { note.push(`貼上的有 ${qs.length} 題，一次最多 ${MAX_Q} 題，先放前 ${MAX_Q} 題。`); qs = qs.slice(0, MAX_Q); }
    qs.forEach((x, i) => {
      if (x.a >= x.o.length) x.a = -1;
      if (x.o.length > MAX_O) { const keep = x.o.map((_, k) => k).filter(k => k < MAX_O); if (x.a >= MAX_O) keep[MAX_O - 1] = x.a; const a = x.a; x.o = keep.map(k => x.o[k]); x.a = keep.indexOf(a); note.push(`第 ${i + 1} 題超過 ${MAX_O} 個選項，只留 ${MAX_O} 個。`); }
    });
    const no = qs.map((x, i) => (x.a < 0 ? i + 1 : 0)).filter(Boolean);
    if (no.length) note.push(`第 ${no.join('、')} 題沒找到正確答案，請點一下正確的選項。`);
    return { title: (r.title || '').slice(0, 40), qs, note };
  }
  window.PuppyQuizParse = { parse, MAX_Q, MAX_O };
})();
