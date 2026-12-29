// -*- coding: utf-8 -*-
// 《汪汪小精靈 學習小伙伴》網頁版 —— 🧩 Scratch 積木教室的「積木練習場」本體（v3.118.0；v3.129.0 加造型、圖像效果、圖層、背景、音效、音階）
// 內容：積木（文字照 Scratch 官方繁體中文）、角色圖（自己畫的 SVG，不用 Scratch 官方角色）、執行積木的 World、不顯示畫面的試跑 sim()。
// 積木的代號直接用 Scratch 的 opcode（例如 motion_movesteps），以後要匯出 .sb3 或檢查作品都對得起來。
// 拖拉積木用 Google Blockly 13.5.1（Apache-2.0，blockly.min.js），檔案大，所以打開課程時才載入（load()）。
// 關卡在 scratch_lessons.js，地圖、闖關畫面在 scratch_course.js。
(function () {
  'use strict';
  const K = window.PuppyScratch = window.PuppyScratch || {};
  const FPS = 30;                       // 跟 Scratch 一樣，一秒 30 格
  const W2 = 240, H2 = 180;             // 舞台：x -240～240、y -180～180

  // ── 載入 Blockly（只載入一次；失敗可以再按一次） ──
  const ver = ((document.currentScript && document.currentScript.src.split('?')[1]) || '');
  const loadJs = src => new Promise((ok, bad) => {
    const s = document.createElement('script'); s.src = `./${src}${ver ? '?' + ver : ''}`;
    s.onload = ok; s.onerror = () => { s.remove(); bad(new Error('載入失敗：' + src)); };
    document.head.appendChild(s);
  });
  K.loadJs = loadJs;
  let loading = null;
  K.load = () => loading || (loading = (window.Blockly ? Promise.resolve() : loadJs('blockly.min.js')).then(() => loadJs('blockly_zh.js')).then(defineBlocks).catch(e => { loading = null; throw e; }));

  // ── 積木 ──
  const COL = { mo: '#4C97FF', so: '#B8479F', mu: '#0B8E69', lo: '#9966FF', ev: '#D99E00', co: '#E08E00', op: '#3E9B3E', se: '#2E8EB8', pe: '#0B8E69', va: '#DB6E00', li: '#E0520F', my: '#E64D68', ho: '#6b7280' };
  K.COL = COL;
  const KEYS = [['空白', 'space'], ['向上', 'up arrow'], ['向下', 'down arrow'], ['向右', 'right arrow'], ['向左', 'left arrow']];
  // 這一關會用到的名字（訊息、變數、清單、自訂積木、其他角色），換關卡時由 setNames() 換掉
  const NM0 = () => ({ others: [], msgs: [], vars: [], lists: [], cos: [], backs: [], proc: { name: '新積木', args: [] } });
  let NM = NM0();
  const pairs = a => (a.length ? a : ['（沒有）']).map(x => [x, x]);
  const LISTS = {
    KEY: () => KEYS, STYLE: () => [['左-右', 'left-right'], ['不旋轉', "don't rotate"], ['不設限', 'all around']],
    STOP: () => [['全部', 'all'], ['這個程式', 'this script']],
    SPOT: () => [['隨機', '_random_'], ['鼠標', '_mouse_'], ...NM.others], WAY: () => [['鼠標', '_mouse_'], ...NM.others],
    TOUCH: () => [['鼠標', '_mouse_'], ['邊緣', '_edge_'], ...NM.others],
    MSG: () => pairs(NM.msgs), VAR: () => pairs(NM.vars), LIST: () => pairs(NM.lists),
    COS: () => pairs(NM.cos), BACK: () => (NM.backs.length ? NM.backs : ['white']).map(k => [BACKN[k], k]), FX: () => [['顏色', 'COLOR'], ['亮度', 'BRIGHTNESS'], ['幻影', 'GHOST']], LAYER: () => [['最上', 'front'], ['最下', 'back']], SND: () => pairs(Object.keys(SOUNDS))
  };
  // [代號, 文字, 顏色, 參數, 形狀]
  // 參數：N:名稱＝數字格、T:名稱＝文字格、B:名稱＝六角形條件格、其他（KEY:名稱…）＝下拉選單
  // 形狀：沒寫＝一般、hat＝開頭、end＝下面不能接、o＝橢圓（值）、b＝六角形（條件）、c＝包住別的積木、cend＝包住而且下面不能接、ce＝如果…否則
  const DEFS = [
    ['event_whenflagclicked', '當 ⚑ 被點擊', 'ev', [], 'hat'],
    ['event_whenkeypressed', '當 %1 鍵被按下', 'ev', ['KEY:KEY_OPTION'], 'hat'],
    ['event_whenthisspriteclicked', '當角色被點擊', 'ev', [], 'hat'],
    ['event_whenbroadcastreceived', '當收到訊息 %1', 'ev', ['MSG:BROADCAST_OPTION'], 'hat'],
    ['event_whenbackdropswitchesto', '當背景換成 %1', 'ev', ['BACK:BACKDROP'], 'hat'],
    ['event_broadcast', '廣播訊息 %1', 'ev', ['MSG:BROADCAST_INPUT']],
    ['event_broadcastandwait', '廣播訊息 %1 並等待', 'ev', ['MSG:BROADCAST_INPUT']],
    ['motion_movesteps', '移動 %1 點', 'mo', ['N:STEPS']],
    ['motion_turnright', '右轉 ↻ %1 度', 'mo', ['N:DEGREES']],
    ['motion_turnleft', '左轉 ↺ %1 度', 'mo', ['N:DEGREES']],
    ['motion_pointindirection', '面朝 %1 度', 'mo', ['N:DIRECTION']],
    ['motion_pointtowards', '面朝 %1 向', 'mo', ['WAY:TOWARDS']],
    ['motion_gotoxy', '定位到 x: %1 y: %2', 'mo', ['N:X', 'N:Y']],
    ['motion_goto', '定位到 %1 位置', 'mo', ['SPOT:TO']],
    ['motion_glidesecstoxy', '滑行 %1 秒到 x: %2 y: %3', 'mo', ['N:SECS', 'N:X', 'N:Y']],
    ['motion_changexby', 'x 改變 %1', 'mo', ['N:DX']],
    ['motion_setx', 'x 設為 %1', 'mo', ['N:X']],
    ['motion_changeyby', 'y 改變 %1', 'mo', ['N:DY']],
    ['motion_sety', 'y 設為 %1', 'mo', ['N:Y']],
    ['motion_ifonedgebounce', '碰到邊緣就反彈', 'mo', []],
    ['motion_setrotationstyle', '迴轉方式設為 %1', 'mo', ['STYLE:STYLE']],
    ['motion_xposition', 'x 座標', 'mo', [], 'o'],
    ['motion_yposition', 'y 座標', 'mo', [], 'o'],
    ['looks_sayforsecs', '說出 %1 持續 %2 秒', 'lo', ['T:MESSAGE', 'N:SECS']],
    ['looks_switchcostumeto', '造型換成 %1', 'lo', ['COS:COSTUME']],
    ['looks_nextcostume', '造型換成下一個', 'lo', []],
    ['looks_changesizeby', '尺寸改變 %1', 'lo', ['N:CHANGE']],
    ['looks_setsizeto', '尺寸設為 %1 %', 'lo', ['N:SIZE']],
    ['looks_switchbackdropto', '背景換成 %1', 'lo', ['BACK:BACKDROP']],
    ['looks_changeeffectby', '圖像效果 %1 改變 %2', 'lo', ['FX:EFFECT', 'N:CHANGE']],
    ['looks_seteffectto', '圖像效果 %1 設為 %2', 'lo', ['FX:EFFECT', 'N:VALUE']],
    ['looks_cleargraphiceffects', '圖像效果清除', 'lo', []],
    ['looks_gotofrontback', '圖層移到 %1 層', 'lo', ['LAYER:FRONT_BACK']],
    ['sound_play', '播放音效 %1', 'so', ['SND:SOUND_MENU']],
    ['sound_playuntildone', '播放音效 %1 直到結束', 'so', ['SND:SOUND_MENU']],
    ['music_playNoteForBeats', '演奏音階 %1 %2 拍', 'mu', ['N:NOTE', 'N:BEATS']],
    ['looks_show', '顯示', 'lo', []],
    ['looks_hide', '隱藏', 'lo', []],
    ['control_wait', '等待 %1 秒', 'co', ['N:DURATION']],
    ['control_repeat', '重複 %1 次', 'co', ['N:TIMES'], 'c'],
    ['control_forever', '重複無限次', 'co', [], 'cend'],
    ['control_if', '如果 %1 那麼', 'co', ['B:CONDITION'], 'c'],
    ['control_if_else', '如果 %1 那麼', 'co', ['B:CONDITION'], 'ce'],
    ['control_wait_until', '等待直到 %1', 'co', ['B:CONDITION']],
    ['control_repeat_until', '重複直到 %1', 'co', ['B:CONDITION'], 'c'],
    ['control_stop', '停止 %1', 'co', ['STOP:STOP_OPTION'], 'end'],
    ['control_create_clone_of', '建立自己的分身', 'co', []],
    ['control_start_as_clone', '當分身產生', 'co', [], 'hat'],
    ['control_delete_this_clone', '分身刪除', 'co', [], 'end'],
    ['sensing_touchingobject', '碰到 %1 ？', 'se', ['TOUCH:TOUCHINGOBJECTMENU'], 'b'],
    ['sensing_keypressed', '%1 鍵被按下？', 'se', ['KEY:KEY_OPTION'], 'b'],
    ['sensing_mousedown', '滑鼠鍵被按下？', 'se', [], 'b'],
    ['sensing_mousex', '鼠標的 x', 'se', [], 'o'],
    ['operator_add', '%1 + %2', 'op', ['N:NUM1', 'N:NUM2'], 'o'],
    ['operator_subtract', '%1 - %2', 'op', ['N:NUM1', 'N:NUM2'], 'o'],
    ['operator_multiply', '%1 * %2', 'op', ['N:NUM1', 'N:NUM2'], 'o'],
    ['operator_divide', '%1 / %2', 'op', ['N:NUM1', 'N:NUM2'], 'o'],
    ['operator_random', '隨機取數 %1 到 %2', 'op', ['N:FROM', 'N:TO'], 'o'],
    ['operator_gt', '%1 > %2', 'op', ['N:OPERAND1', 'N:OPERAND2'], 'b'],
    ['operator_lt', '%1 < %2', 'op', ['N:OPERAND1', 'N:OPERAND2'], 'b'],
    ['operator_equals', '%1 = %2', 'op', ['N:OPERAND1', 'N:OPERAND2'], 'b'],
    ['operator_and', '%1 且 %2', 'op', ['B:OPERAND1', 'B:OPERAND2'], 'b'],
    ['operator_or', '%1 或 %2', 'op', ['B:OPERAND1', 'B:OPERAND2'], 'b'],
    ['operator_not', '%1 不成立', 'op', ['B:OPERAND'], 'b'],
    ['operator_join', '字串組合 %1 %2', 'op', ['T:STRING1', 'T:STRING2'], 'o'],
    ['pen_clear', '筆跡全部清除', 'pe', []],
    ['pen_stamp', '蓋章', 'pe', []],
    ['pen_penDown', '下筆', 'pe', []],
    ['pen_penUp', '停筆', 'pe', []],
    ['pen_changePenColorParamBy', '筆跡顏色改變 %1', 'pe', ['N:VALUE']],
    ['pen_setPenSizeTo', '筆跡寬度設為 %1', 'pe', ['N:SIZE']],
    ['data_variable', '%1', 'va', ['VAR:VARIABLE'], 'o'],
    ['data_setvariableto', '變數 %1 設為 %2', 'va', ['VAR:VARIABLE', 'T:VALUE']],
    ['data_changevariableby', '變數 %1 改變 %2', 'va', ['VAR:VARIABLE', 'N:VALUE']],
    ['data_addtolist', '添加 %1 到 %2', 'li', ['T:ITEM', 'LIST:LIST']],
    ['data_deleteoflist', '刪除 %2 的第 %1 項', 'li', ['N:INDEX', 'LIST:LIST']],
    ['data_deletealloflist', '刪除 %1 的所有項目', 'li', ['LIST:LIST']],
    ['data_itemoflist', '%2 的第 %1 項', 'li', ['N:INDEX', 'LIST:LIST'], 'o'],
    ['data_lengthoflist', '清單 %1 的長度', 'li', ['LIST:LIST'], 'o'],
    // 自訂積木：名稱和參數由關卡決定（proc: { name, args }）
    ['procedures_definition', '定義', 'my', [], 'hat'],
    ['procedures_call', '', 'my', ['N:A0', 'N:A1']],
    ['argument_0', '', 'my', [], 'o'],
    ['argument_1', '', 'my', [], 'o'],
    ['exam_hole', '　　？　　', 'ho', []]          // 能力檢測題目裡的空格（不會真的執行）
  ];
  const DEF = {}; DEFS.forEach(d => { DEF[d[0]] = d; });
  K.DEFS = DEFS;
  K.setNames = n => { NM = Object.assign(NM0(), n); };
  const label = type => {               // 自訂積木的文字
    const p = NM.proc;
    if (type === 'procedures_definition') return `定義 ${p.name}${p.args.map(a => `（${a}）`).join('')}`;
    if (type === 'procedures_call') return p.name + p.args.map((a, i) => ` ${a} %${i + 1}`).join('');
    if (/^argument_/.test(type)) return p.args[+type.slice(-1)] || '（沒有）';
    return DEF[type][1];
  };

  function defineBlocks() {
    const B = window.Blockly;
    if (B.Blocks.event_whenflagclicked) return;
    DEFS.forEach(([type, , c, args, k]) => {
      B.Blocks[type] = { init() {
        let wait = [];                    // 還沒放進格子的文字、下拉選單
        const put = inp => { wait.forEach(f => (Array.isArray(f) ? inp.appendField(f[0], f[1]) : inp.appendField(f))); wait = []; return inp; };
        label(type).split(/(%\d)/).forEach(p => {
          if (!/^%\d$/.test(p)) { if (p.trim()) wait.push(p.trim()); return; }
          const [kind, name] = args[+p[1] - 1].split(':');
          if (LISTS[kind]) wait.push([new B.FieldDropdown(() => LISTS[kind]()), name]);
          else { const inp = put(this.appendValueInput(name)); if (kind === 'B') inp.setCheck('Boolean'); }
        });
        if (wait.length) put(this.appendDummyInput());
        if (/^c/.test(k || '')) this.appendStatementInput('SUBSTACK');
        if (k === 'ce') { this.appendDummyInput().appendField('否則'); this.appendStatementInput('SUBSTACK2'); }
        this.setInputsInline(true); this.setColour(COL[c]);
        if (k === 'o') this.setOutput(true, null); else if (k === 'b') this.setOutput(true, 'Boolean');
        else { if (k !== 'hat') this.setPreviousStatement(true); if (k !== 'end' && k !== 'cend') this.setNextStatement(true); }
      } };
    });
    B.defineBlocksWithJsonArray([
      { type: 'math_number', message0: '%1', args0: [{ type: 'field_number', name: 'NUM', value: 10 }], output: null, colour: '#ffffff' },
      { type: 'text', message0: '%1', args0: [{ type: 'field_input', name: 'TEXT', text: '' }], output: null, colour: '#ffffff' }
    ]);
    // 平板：瀏覽器內建的輸入視窗又小又會跳出全螢幕，改用自己畫的，有大數字鍵
    B.dialog.setPrompt((msg, def, cb) => K.askValue(def, cb));
  }

  K.askValue = function (def, cb) {
    const isNum = /^-?\d*\.?\d*$/.test(String(def)) && String(def) !== '';
    const d = document.createElement('div'); d.className = 'pc-ask'; d.id = 'skAsk';
    d.innerHTML = `<div class="pc-askbox"><input class="sk-in" ${isNum ? 'inputmode="none"' : 'maxlength="30"'} aria-label="輸入${isNum ? '數字' : '文字'}">
      ${isNum ? `<div class="sk-pad">${['7', '8', '9', '4', '5', '6', '1', '2', '3', '-', '0', '.'].map(k => `<button type="button" data-n="${k}">${k === '-' ? '−' : k}</button>`).join('')}<button type="button" data-n="x">清除</button></div>` : ''}
      <div class="pc-askbtns"><button class="btn btn-soft" data-a="n">取消</button><button class="btn btn-orange" data-a="y">確定</button></div></div>`;
    const box = d.querySelector('input'); box.value = def;
    let fresh = true;                    // 第一次按數字鍵＝蓋掉原來的數字
    const close = v => { d.remove(); cb(v); };
    let armed = false;                   // 平板：打開視窗的那一下，放開手指時會多送一個 click 到視窗的按鈕上，不能算
    d.addEventListener('pointerdown', () => { armed = true; });
    d.addEventListener('click', ev => {
      if (!armed && ev.detail) return;
      const n = ev.target.closest('[data-n]'), a = ev.target.closest('[data-a]');
      if (n) {
        const k = n.dataset.n;
        if (k === 'x') box.value = '';
        else if (k === '-') box.value = box.value.startsWith('-') ? box.value.slice(1) : '-' + (fresh ? '' : box.value);
        else box.value = (fresh ? '' : box.value) + k;
        fresh = false;
      }
      if (a) close(a.dataset.a === 'y' ? box.value : null);
    });
    d.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') close(box.value); if (ev.key === 'Escape') close(null); });
    document.body.appendChild(d); box.focus(); box.select();
  };

  // ── 用很短的寫法組出程式（關卡用） ──
  const num = v => ({ shadow: { type: 'math_number', fields: { NUM: v } } });
  const txt = v => ({ shadow: { type: 'text', fields: { TEXT: v } } });
  // b('motion_movesteps', 10)：依照 DEFS 的順序填參數；參數可以是數字、文字或另一個積木。
  // 會包住別的積木的，最後放一個陣列；「如果…否則」最後放兩個陣列
  function b(type, ...vals) {
    const def = DEF[type]; if (!def) throw new Error('沒有這個積木：' + type);
    const x = { type }, k = def[4] || '', put = (n, v) => { (x.inputs = x.inputs || {})[n] = v; };
    const some = v => (v || []).filter(Boolean), else_ = k === 'ce' ? some(vals.pop()) : null, body = /^c/.test(k) ? some(vals.pop()) : null;
    def[3].forEach((a, i) => {
      const [kind, name] = a.split(':'), v = vals[i];
      if (type === 'procedures_call' && v === undefined) return;
      if (LISTS[kind]) { (x.fields = x.fields || {})[name] = v; return; }
      if (kind === 'B') { if (v) put(name, { block: v }); return; }
      const sh = kind === 'T' ? txt : num;
      put(name, v && v.type ? { ...sh(kind === 'T' ? '' : 0), block: v } : sh(v));
    });
    if (body && body.length) put('SUBSTACK', { block: seq(body) });
    if (else_ && else_.length) put('SUBSTACK2', { block: seq(else_) });
    return x;
  }
  const seq = list => list.reduceRight((nx, x) => nx ? { ...x, next: { block: nx } } : { ...x }, null);
  // prog([積木…], [另一段…])：每一段從上往下排開
  const prog = (...stacks) => { let y = 24; return stacks.map(s => { const o = { ...seq(s), x: 24, y }; y += 70 + 62 * countList(s); return o; }); };
  const inner = x => ['SUBSTACK', 'SUBSTACK2'].reduce((n, k) => n + (x.inputs && x.inputs[k] ? countIn(x.inputs[k].block) + 1 : 0), 0);
  const countList = s => s.reduce((n, x) => n + 1 + inner(x), 0);
  const countIn = x => { let n = 0; for (; x; x = x.next && x.next.block) n += 1 + inner(x); return n; };
  K.b = b; K.prog = prog;
  // 走過一個角色的每一個積木（檢查用）：fn(積木, 上層的重複積木們)
  K.walk = function walk(tops, fn, up) {
    (tops || []).forEach(t => { for (let x = t; x; x = x.next && x.next.block) {
      fn(x, up || []);
      Object.values(x.inputs || {}).forEach(i => { const c = i.block || i.shadow; if (c) walk([c], fn, (up || []).concat(x)); });
    } });
  };

  // ── 角色圖：全部自己畫，面向右邊（90 度） ──
  const svg = (w, h, s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 3}" height="${h * 3}" viewBox="${-w / 2} ${-h / 2} ${w} ${h}">${s}</svg>`;
  const L = 'stroke="#5a3a1e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  const dogLegs = a => a ? '<path d="M-20 18l-9 17M-11 20l7 16M10 20l-7 16M18 18l10 16" stroke="#c98a3a" stroke-width="8" stroke-linecap="round"/>'
    : '<path d="M-18 18v17M-9 20v16M9 20v16M18 18v17" stroke="#c98a3a" stroke-width="8" stroke-linecap="round"/>';
  const dog = a => svg(90, 84, `<path d="M-27 6q-16 -4 -13 ${a ? -22 : -16}" fill="none" stroke="#c98a3a" stroke-width="7" stroke-linecap="round"/>${dogLegs(a)}<rect x="-30" y="-6" width="58" height="29" rx="14" fill="#f0b45c" ${L}/><path d="M-14 -6q8 12 20 0" fill="#fff4dc"/><circle cx="22" cy="-16" r="19" fill="#f0b45c" ${L}/><path d="M9 -30q-12 4 -7 24q9 1 11 -14z" fill="#8a5a2b"/><ellipse cx="33" cy="-9" rx="10" ry="7.5" fill="#fff4dc" ${L}/><circle cx="40" cy="-12" r="3.6" fill="#2a2140"/><circle cx="25" cy="-19" r="3" fill="#2a2140"/><path d="M8 -1h22" stroke="#e5383b" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="3" r="4" fill="#ffd043"/>`);
  const dino = a => svg(96, 92, `<path d="M-6 22L-44 30L-22 0z" fill="#5cb85c" stroke="#2f6b34" stroke-width="2" stroke-linejoin="round"/><path d="${a ? 'M-9 26l-6 15h9M9 26l8 13h9' : 'M-8 26v15h9M8 26v15h9'}" fill="none" stroke="#3f9447" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M-22 -26l-9 8l8 3M-27 -10l-9 8l9 3M-28 6l-9 6l9 5" fill="#ffb03a"/><rect x="-27" y="-32" width="46" height="62" rx="21" fill="#5cb85c" stroke="#2f6b34" stroke-width="2"/><ellipse cx="4" cy="10" rx="13" ry="17" fill="#d9f2c4"/><rect x="-8" y="-42" width="50" height="32" rx="14" fill="#5cb85c" stroke="#2f6b34" stroke-width="2"/><circle cx="14" cy="-31" r="6" fill="#fff"/><circle cx="16" cy="-31" r="3" fill="#2a2140"/><circle cx="37" cy="-31" r="1.8" fill="#2f6b34"/><path d="M22 -17q9 3 16 -3" fill="none" stroke="#2f6b34" stroke-width="2.5" stroke-linecap="round"/><path d="M17 2l10 4" stroke="#3f9447" stroke-width="6" stroke-linecap="round"/>`);
  const crab = a => svg(92, 60, `<g fill="none" stroke="#c63a22" stroke-width="5" stroke-linecap="round"><path d="${a ? 'M-20 14l-14 12M-12 18l-8 11M12 18l12 10M20 14l18 10' : 'M-20 14l-18 10M-12 18l-12 10M12 18l8 11M20 14l14 12'}"/><path d="M-22 2l-12 ${a ? -10 : -4}M22 2l12 ${a ? -4 : -10}"/></g><path d="M-44 ${a ? -14 : -8}a10 10 0 1 1 16 -6l-9 3z" fill="#f0563a" stroke="#a82b16" stroke-width="2"/><path d="M44 ${a ? -8 : -14}a10 10 0 1 0 -16 -6l9 3z" fill="#f0563a" stroke="#a82b16" stroke-width="2"/><ellipse cx="0" cy="7" rx="27" ry="17" fill="#f0563a" stroke="#a82b16" stroke-width="2"/><path d="M-8 -8v-9M8 -8v-9" stroke="#a82b16" stroke-width="3"/><circle cx="-8" cy="-19" r="5.5" fill="#fff" stroke="#a82b16" stroke-width="1.5"/><circle cx="8" cy="-19" r="5.5" fill="#fff" stroke="#a82b16" stroke-width="1.5"/><circle cx="-7" cy="-19" r="2.6" fill="#2a2140"/><circle cx="9" cy="-19" r="2.6" fill="#2a2140"/><path d="M-8 10q8 7 16 0" fill="none" stroke="#7c1c0b" stroke-width="2.5" stroke-linecap="round"/>`);
  const fish = a => svg(84, 52, `<path d="M-20 0L-40 ${a ? -18 : -12}Q-32 0 -40 ${a ? 12 : 18}z" fill="#ff8a1f" stroke="#a8520a" stroke-width="2" stroke-linejoin="round"/><path d="M-6 -17q10 -10 18 1z" fill="#ff8a1f" stroke="#a8520a" stroke-width="2"/><ellipse cx="6" cy="0" rx="31" ry="18" fill="#ffb13d" stroke="#a8520a" stroke-width="2"/><path d="M-6 -17q-7 17 0 34M8 -18q-6 18 0 36" fill="none" stroke="#fff3d6" stroke-width="5"/><circle cx="23" cy="-5" r="5.5" fill="#fff"/><circle cx="25" cy="-5" r="3" fill="#2a2140"/><path d="M36 5q-6 4 -10 1" fill="none" stroke="#a8520a" stroke-width="2" stroke-linecap="round"/>`);
  const ARTS = {
    dog: { w: 90, h: 84, img: [dog(0), dog(1)] }, dino: { w: 96, h: 92, img: [dino(0), dino(1)] },
    crab: { w: 92, h: 60, img: [crab(0), crab(1)] }, fish: { w: 84, h: 52, img: [fish(0), fish(1)] },
    cookie: { w: 50, h: 44, img: [svg(50, 44, '<path d="M-22 4a22 20 0 0 1 44 0q-2 14 -13 13q-7 -1 -9 -8q-2 8 -10 8q-11 0 -12 -13z" fill="#e8b45a" stroke="#93611a" stroke-width="2" stroke-linejoin="round"/><path d="M-14 -5a16 13 0 0 1 16 -8" fill="none" stroke="#fbe0a4" stroke-width="4" stroke-linecap="round"/><rect x="2" y="3" width="19" height="7" rx="1" transform="rotate(14 2 3)" fill="#fff" stroke="#c9b48c"/>')] },
    ball: { w: 60, h: 40, img: [svg(60, 40, '<path d="M29 0L15 -8v16z" fill="#e5383b"/><path d="M-6 0H18" stroke="#e5383b" stroke-width="5"/><circle r="15" cx="-6" fill="#ffd043" stroke="#a87b00" stroke-width="2"/><path d="M-20 -3q14 9 28 0M-20 5q14 7 27 0" fill="none" stroke="#e08e00" stroke-width="2.5"/>')] },
    rocket: { w: 80, h: 48, img: [svg(80, 48, '<path d="M-22 -7l-16 7l16 7z" fill="#ffb03a"/><path d="M-20 -12l-8 -11h16l10 11zM-20 12l-8 11h16l10 -11z" fill="#e5383b" stroke="#8e1a1c" stroke-width="2" stroke-linejoin="round"/><path d="M-24 -12H12Q32 -8 38 0Q32 8 12 12H-24z" fill="#f4f7ff" stroke="#4a5a80" stroke-width="2" stroke-linejoin="round"/><path d="M20 -10.500Q33 -7 38 0Q33 7 20 10.500z" fill="#e5383b"/><circle cx="4" r="6" fill="#7cc4ff" stroke="#4a5a80" stroke-width="2"/>')] },
    star: { w: 44, h: 44, img: [svg(44, 44, '<path d="M0 -19L5.500 -6.500L19 -5.500L8.500 3.500L12 17L0 9.500L-12 17L-8.500 3.500L-19 -5.500L-5.500 -6.500z" fill="#ffd043" stroke="#b97800" stroke-width="2.5" stroke-linejoin="round"/>')] },
    planet: { w: 76, h: 60, img: [svg(76, 60, '<circle r="20" fill="#b48cff" stroke="#5a3aa0" stroke-width="2"/><circle cx="-7" cy="-6" r="4" fill="#9566ec"/><circle cx="6" cy="8" r="5" fill="#9566ec"/><ellipse rx="34" ry="8" transform="rotate(-14)" fill="none" stroke="#ffd98a" stroke-width="4"/><path d="M-19 -4a20 20 0 0 1 37 -5q-20 9 -37 5z" fill="#b48cff"/>')] }
  };
  Object.assign(ARTS, {
    apple: { w: 40, h: 44, img: [svg(40, 44, '<path d="M0 -10Q-18 -16 -17 3Q-15 20 -5 19Q0 17 5 19Q15 20 17 3Q18 -16 0 -10z" fill="#e8403a" stroke="#8e1a1c" stroke-width="2"/><path d="M0 -10V-19" stroke="#6b431c" stroke-width="3" stroke-linecap="round"/><path d="M2 -14q10 -9 14 0q-9 5 -14 0z" fill="#5cb85c"/><path d="M-11 -2q1 -5 5 -5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>')] },
    basket: { w: 84, h: 50, img: [svg(84, 50, '<path d="M-34 -8Q0 -44 34 -8" fill="none" stroke="#93611a" stroke-width="5"/><path d="M-40 -8H40L30 23H-30z" fill="#d99a45" stroke="#93611a" stroke-width="2" stroke-linejoin="round"/><path d="M-36 2H36M-33 12H33M-18 -8l4 30M0 -8v30M18 -8l-4 30" stroke="#93611a" stroke-width="2"/>')] },
    paddle: { w: 96, h: 18, img: [svg(96, 18, '<rect x="-47" y="-8" width="94" height="16" rx="8" fill="#2f6fed" stroke="#173a86" stroke-width="2"/>')] },
    disc: { w: 30, h: 30, img: [svg(30, 30, '<circle r="13" fill="#ffd043" stroke="#a87b00" stroke-width="2"/><circle cx="-4" cy="-4" r="3" fill="#fff"/>')] },
    bat: { w: 96, h: 52, img: [svg(96, 52, '<path d="M0 -4Q-20 -30 -46 -14Q-34 -8 -34 8Q-24 0 -18 12Q-8 4 0 18Q8 4 18 12Q24 0 34 8Q34 -8 46 -14Q20 -30 0 -4z" fill="#4a3a78" stroke="#251a4a" stroke-width="2" stroke-linejoin="round"/><path d="M-9 -10l-2 -12l8 6h6l8 -6l-2 12z" fill="#4a3a78" stroke="#251a4a" stroke-width="2"/><circle cx="-4" cy="-6" r="2.500" fill="#ffd043"/><circle cx="4" cy="-6" r="2.500" fill="#ffd043"/>')] },
    petal: { w: 170, h: 40, img: [svg(170, 40, '<path d="M4 0Q34 -26 80 0Q34 26 4 0z" fill="#ff8fb6" stroke="#b8487a" stroke-width="2"/><path d="M12 0H60" stroke="#b8487a" stroke-width="2"/>')] },
    fishR: { w: 84, h: 52, img: [0, 1].map(a => fish(a).replace(/#ffb13d/g, '#ff6b61').replace(/#ff8a1f/g, '#e5383b').replace(/#a8520a/g, '#8e1a1c')) },
    fishB: { w: 84, h: 52, img: [0, 1].map(a => fish(a).replace(/#ffb13d/g, '#6ba6ff').replace(/#ff8a1f/g, '#2f6fed').replace(/#a8520a/g, '#173a86')) },
    fishG: { w: 84, h: 52, img: [0, 1].map(a => fish(a).replace(/#ffb13d/g, '#62cf86').replace(/#ff8a1f/g, '#1f9d55').replace(/#a8520a/g, '#0f5c31')) }
  });
  const owl = open => svg(76, 84, `<path d="M-22 -30l-4 -10l14 5M22 -30l4 -10l-14 5" fill="#8a5a2b" stroke="#4d2f12" stroke-width="2" stroke-linejoin="round"/><ellipse cx="0" cy="4" rx="27" ry="36" fill="#a9713a" stroke="#4d2f12" stroke-width="2"/><ellipse cx="0" cy="14" rx="17" ry="22" fill="#f3dcb4"/><path d="M-8 8q4 5 8 0q4 5 8 0M-8 18q4 5 8 0q4 5 8 0" fill="none" stroke="#c99a5c" stroke-width="2"/><path d="M-26 0q-10 14 2 28M26 0q10 14 -2 28" fill="#8a5a2b" stroke="#4d2f12" stroke-width="2"/>${open ? '<circle cx="-11" cy="-14" r="11" fill="#fff" stroke="#4d2f12" stroke-width="2"/><circle cx="11" cy="-14" r="11" fill="#fff" stroke="#4d2f12" stroke-width="2"/><circle cx="-10" cy="-14" r="5" fill="#2a2140"/><circle cx="10" cy="-14" r="5" fill="#2a2140"/>' : '<circle cx="-11" cy="-14" r="11" fill="#c98f52" stroke="#4d2f12" stroke-width="2"/><circle cx="11" cy="-14" r="11" fill="#c98f52" stroke="#4d2f12" stroke-width="2"/><path d="M-19 -13q8 7 16 0M3 -13q8 7 16 0" fill="none" stroke="#4d2f12" stroke-width="3" stroke-linecap="round"/>'}<path d="M-4 -7h8l-4 8z" fill="#ffb03a" stroke="#a86a00" stroke-width="1.5"/>`);
  const bird = a => svg(84, 60, `<path d="M-20 4L-40 -6L-38 14z" fill="#1f9d55" stroke="#0f5c31" stroke-width="2" stroke-linejoin="round"/><ellipse cx="0" cy="4" rx="24" ry="16" fill="#3cc978" stroke="#0f5c31" stroke-width="2"/><circle cx="22" cy="-7" r="13" fill="#3cc978" stroke="#0f5c31" stroke-width="2"/><path d="M33 -10l9 5l-10 4z" fill="#ffb03a" stroke="#a86a00" stroke-width="1.5"/><circle cx="25" cy="-10" r="3" fill="#2a2140"/><path d="${a ? 'M-10 6Q-18 28 4 26Q10 14 8 6z' : 'M-10 0Q-20 -28 2 -28Q12 -14 8 0z'}" fill="#ffd043" stroke="#a87b00" stroke-width="2" stroke-linejoin="round"/>`);
  const pkey = (c, t) => svg(66, 150, `<rect x="-31" y="-73" width="62" height="146" rx="10" fill="${c}" stroke="#3b2f55" stroke-width="3"/><circle cy="44" r="18" fill="#fff"/><text y="51" text-anchor="middle" font-family="sans-serif" font-size="17" font-weight="bold" fill="#2a2140">${t}</text>`);
  Object.assign(ARTS, {
    owl: { w: 76, h: 84, names: ['閉眼', '張眼'], img: [owl(0), owl(1)] }, bird: { w: 84, h: 60, img: [bird(0), bird(1)] },
    boo: { w: 70, h: 78, img: [svg(70, 78, '<path d="M-28 34V-6a28 28 0 0 1 56 0V34q-7 -9 -14 0q-7 9 -14 0q-7 -9 -14 0q-7 9 -14 0z" fill="#f4f1ff" stroke="#6b5aa8" stroke-width="3" stroke-linejoin="round"/><circle cx="-10" cy="-8" r="5" fill="#2a2140"/><circle cx="10" cy="-8" r="5" fill="#2a2140"/><ellipse cy="6" rx="6" ry="8" fill="#e5669a"/><circle cx="-19" cy="3" r="4" fill="#ffc4d8"/><circle cx="19" cy="3" r="4" fill="#ffc4d8"/>')] },
    bug: { w: 70, h: 64, img: [svg(70, 64, '<path d="M-26 -6l-7 -5M-28 6h-7M-25 17l-7 6M26 -6l7 -5M28 6h7M25 17l7 6M-7 -24l-6 -6M7 -24l6 -6" stroke="#2a2140" stroke-width="3" stroke-linecap="round"/><circle cy="-15" r="12" fill="#2a2140"/><ellipse cy="6" rx="27" ry="23" fill="#e8403a" stroke="#7a1214" stroke-width="2"/><path d="M0 -17V29" stroke="#2a2140" stroke-width="3"/><g fill="#2a2140"><circle cx="-13" cy="-2" r="5"/><circle cx="13" cy="-2" r="5"/><circle cx="-14" cy="14" r="5"/><circle cx="14" cy="14" r="5"/></g>')] },
    tree: { w: 120, h: 170, img: [svg(120, 170, '<path d="M-12 20h24l5 62h-34z" fill="#93611a" stroke="#5a3a1e" stroke-width="2"/><g fill="#4fae5a" stroke="#256b32" stroke-width="2"><circle cx="-28" cy="0" r="28"/><circle cx="28" cy="0" r="28"/><circle cy="-40" r="38"/></g><path d="M-30 4q30 24 60 0" fill="#4fae5a"/><circle cx="-14" cy="-46" r="8" fill="#7ccf80"/><circle cx="20" cy="-14" r="7" fill="#7ccf80"/>')] },
    cloud: { w: 110, h: 56, img: [svg(110, 56, '<path d="M-44 22a16 16 0 0 1 4 -31a22 22 0 0 1 40 -8a20 20 0 0 1 34 12a14 14 0 0 1 8 27z" fill="#fff" stroke="#b9c9dd" stroke-width="2" stroke-linejoin="round"/>')] },
    wall: { w: 40, h: 130, img: [svg(40, 130, '<rect x="-19" y="-64" width="38" height="128" fill="#d0704a" stroke="#7c3517" stroke-width="2"/><path d="M-19 -43H19M-19 -22H19M-19 0H19M-19 22H19M-19 43H19M0 -64v21M-9 -43v21M9 -22V0M-6 0v22M6 22v21M-4 43v21" stroke="#7c3517" stroke-width="2"/>')] },
    start: { w: 150, h: 60, img: [svg(150, 60, '<rect x="-73" y="-28" width="146" height="56" rx="26" fill="#ff8f3c" stroke="#a84a00" stroke-width="3"/><path d="M-48 -13v26l22 -13z" fill="#fff"/><text x="16" y="9" text-anchor="middle" font-family="sans-serif" font-size="26" font-weight="bold" fill="#fff">開始</text>')] },
    key1: { w: 66, h: 150, img: [pkey('#ff7b74', 'Do')] }, key2: { w: 66, h: 150, img: [pkey('#ffab4a', 'Re')] }, key3: { w: 66, h: 150, img: [pkey('#ffe05a', 'Mi')] }, key4: { w: 66, h: 150, img: [pkey('#63cf87', 'Fa')] }, key5: { w: 66, h: 150, img: [pkey('#69adf5', 'So')] }
  });
  Object.values(ARTS).forEach(a => { if (!a.names) a.names = a.img.map((_, i) => `造型${i + 1}`); });
  K.ARTS = ARTS;
  const bg = s => `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="0 0 480 360">${s}</svg>`;
  const BACKS = {
    white: bg('<rect width="480" height="360" fill="#fff"/>'),
    grass: bg('<rect width="480" height="360" fill="#cfeeff"/><circle cx="410" cy="52" r="26" fill="#ffe27a"/><path d="M40 70q8 -22 28 -14q14 -18 32 0q22 -4 22 14z M250 52q8 -18 24 -10q12 -14 26 0q18 -2 18 10z" fill="#fff"/><path d="M0 220Q120 170 250 214T480 196V360H0z" fill="#a9dd8c"/><path d="M0 262Q150 236 480 262V360H0z" fill="#86c96a"/><g fill="#8c9a9c"><path d="M22 296q14 -26 36 -6q16 0 18 16h-54zM404 316q10 -20 28 -6q14 0 16 14h-44z"/></g><g fill="#ff8fb6"><circle cx="130" cy="318" r="5"/><circle cx="320" cy="334" r="5"/><circle cx="226" cy="300" r="5"/></g>'),
    space: bg(`<rect width="480" height="360" fill="#1c1f4a"/><g fill="#fff">${Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 97 + 31) % 480}" cy="${(i * 61 + 17) % 360}" r="${i % 5 ? 1 : 2}"/>`).join('')}</g>`),
    sea: bg('<rect width="480" height="360" fill="#8fdcf2"/><path d="M0 0H480V120Q240 170 0 120z" fill="#b9ecf9"/><path d="M0 306Q120 288 260 304T480 296V360H0z" fill="#f3dca0"/><g fill="none" stroke-width="9" stroke-linecap="round"><path d="M52 312q-14 -24 0 -46t0 -46M72 314q12 -20 0 -40t2 -34" stroke="#3fae78"/><path d="M430 306v-46M430 282l-20 -20M430 274l18 -18" stroke="#ff8f7a"/></g><g fill="none" stroke="#fff" stroke-width="2"><circle cx="120" cy="90" r="7"/><circle cx="134" cy="66" r="4"/><circle cx="356" cy="130" r="8"/><circle cx="344" cy="104" r="4"/></g>'),
    night: bg(`<rect width="480" height="360" fill="#232a5c"/><circle cx="404" cy="62" r="30" fill="#fff3bf"/><circle cx="392" cy="54" r="27" fill="#232a5c"/><g fill="#fff">${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 83 + 19) % 480}" cy="${(i * 37 + 11) % 190}" r="${i % 4 ? 1 : 2}"/>`).join('')}</g><path d="M0 220Q120 170 250 214T480 196V360H0z" fill="#33586a"/><path d="M0 262Q150 236 480 262V360H0z" fill="#27465a"/>`),
    road: bg('<rect width="480" height="360" fill="#cfeeff"/><circle cx="70" cy="56" r="24" fill="#ffe27a"/><path d="M0 140Q90 96 190 138T480 132V360H0z" fill="#a9dd8c"/><path d="M226 138h28L390 360H90z" fill="#e9cf9c" stroke="#b9975a" stroke-width="3"/><path d="M240 150v16M240 186v24M240 234v34M240 296v44" stroke="#fff" stroke-width="5"/>'),
    stage: bg('<rect width="480" height="360" fill="#5b2a4e"/><path d="M0 0H480V44Q440 74 400 44Q360 74 320 44Q280 74 240 44Q200 74 160 44Q120 74 80 44Q40 74 0 44z" fill="#d5303e"/><path d="M0 0H56Q70 170 30 300H0zM480 0H424Q410 170 450 300H480z" fill="#b3202c"/><path d="M150 0L90 280H250zM330 0L230 280H390z" fill="#fff" opacity=".12"/><path d="M0 280H480V360H0z" fill="#c98f52"/><path d="M0 306H480M0 334H480" stroke="#93611a" stroke-width="2"/>')
  };
  const BACKN = { white: '白色', grass: '草地', space: '太空', sea: '海底', night: '夜晚', road: '馬路', stage: '舞台' };
  K.BACKN = BACKN;
  K.backUrl = k => 'data:image/svg+xml,' + encodeURIComponent(BACKS[k]);
  const cache = {};
  function pic(src) { let im = cache[src]; if (!im) { im = cache[src] = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(src); } return im; }
  K.artUrl = name => 'data:image/svg+xml,' + encodeURIComponent(ARTS[name].img[0]);

  // 圖像效果「顏色、亮度」：逐點換顏色（iPad 的瀏覽器沒有 canvas 濾鏡，所以自己算），算過的存起來
  const tints = new Map();
  function tint(src, A, fc, fb) {
    fc = Math.round((((fc % 200) + 200) % 200) / 5) * 5; fb = Math.round(Math.max(-100, Math.min(100, fb)) / 5) * 5;
    const im = pic(src), key = `${fc}|${fb}|${src}`; if (!fc && !fb) return im;
    if (tints.has(key)) return tints.get(key);
    if (!im.complete || !im.naturalWidth) return im;
    const cv = document.createElement('canvas'); cv.width = A.w * 2; cv.height = A.h * 2;
    const g = cv.getContext('2d'); g.drawImage(im, 0, 0, cv.width, cv.height);
    try {
      const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data, t = fc / 200 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), up = fb * 2.55;
      const m = [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072];
      for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const r = p[i], q = p[i + 1], b1 = p[i + 2]; p[i] = r * m[0] + q * m[1] + b1 * m[2] + up; p[i + 1] = r * m[3] + q * m[4] + b1 * m[5] + up; p[i + 2] = r * m[6] + q * m[7] + b1 * m[8] + up; }
      g.putImageData(d, 0, 0);
    } catch (e) { return im; }
    if (tints.size > 150) tints.clear();
    tints.set(key, cv); return cv;
  }

  // ── 聲音：全部用程式合成，沒有音檔。[長度（秒）, [[第幾秒, 音高, 多長], …], 音色] ──
  const SOUNDS = {
    汪汪: [0.6, [[0, 74, 0.12], [0.06, 79, 0.1], [0.3, 74, 0.12], [0.36, 79, 0.1]], 'sawtooth'],
    跳躍: [0.3, [[0, 67, 0.08], [0.08, 72, 0.08], [0.16, 79, 0.12]], 'square'],
    叮咚: [0.6, [[0, 84, 0.25], [0.2, 79, 0.4]], 'sine'],
    碰撞: [0.3, [[0, 45, 0.2], [0.05, 40, 0.2]], 'square'],
    歡呼: [1.4, [[0, 72, 0.16], [0.16, 76, 0.16], [0.32, 79, 0.16], [0.48, 84, 0.8], [0.48, 79, 0.8], [0.48, 76, 0.8]], 'triangle'],
    小樂曲: [4, [60, 64, 67, 72, 69, 65, 69, 72, 67, 64, 67, 71, 72, 67, 64, 60].map((n, i) => [i * 0.25, n, 0.28]), 'triangle']
  };
  K.SOUNDS = SOUNDS;
  const DO = ['Do', '升Do', 'Re', '升Re', 'Mi', 'Fa', '升Fa', 'So', '升So', 'La', '升La', 'Si'];
  K.noteName = n => { n = Math.round(n); return `${n < 60 ? '低音' : n > 71 ? '高音' : ''}${DO[((n % 12) + 12) % 12]}`; };
  let actx = null, live = [];
  K.hush = () => { live.forEach(o => { try { o.stop(); } catch (e) { /* 已經停了 */ } }); live = []; };
  // name：SOUNDS 的名字；或 { note, secs }
  K.sound = function (x) {
    if (window.PUPPY_SOUND_OFF) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      const S = typeof x === 'string' ? SOUNDS[x] : [x.secs, [[0, x.note, x.secs]], 'triangle']; if (!S) return;
      S[1].forEach(([at, n, d]) => {
        const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + at + 0.01, vol = S[2] === 'triangle' || S[2] === 'sine' ? 0.16 : 0.05;
        o.type = S[2]; o.frequency.value = 440 * Math.pow(2, (Math.max(0, Math.min(130, n)) - 69) / 12);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(0.05, d));
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + 0.03); live.push(o); o.onended = () => { live = live.filter(q => q !== o); };
      });
    } catch (e) { /* 沒有聲音也可以玩 */ }
  };

  // ══════════════ 執行積木 ══════════════
  // L：關卡（actors、vars、lists）；code：{ 角色id: [最上面的積木…] }
  // opt：slow（慢慢看）、mark(角色, 積木id)、rng、log（true 才記錄，給 sim 用）、vars（沿用上一次的變數）
  // 給「透視鏡」看的：w.lines／stamps（筆跡）、w.vars／hist（變數和變化過程）、w.lists、w.conds（條件檢查幾次、結果）、w.casts（廣播）、w.calls（自訂積木收到什麼）
  function World(L, code, opt) {
    opt = opt || {};
    const w = { frame: 0, log: [], shots: [], mouse: { x: 0, y: 170, down: false }, held: {}, threads: [], lines: [], stamps: [], conds: {}, casts: [], calls: [], sounds: [], made: 0, back: L.back || 'white',
      vars: { ...(L.vars || {}), ...(opt.vars || {}) }, hist: {}, lists: JSON.parse(JSON.stringify(opt.lists || L.lists || {})), look: {} };
    Object.keys(w.vars).forEach(k => { w.hist[k] = [w.vars[k]]; });
    const rng = opt.rng || Math.random;
    w.actors = L.actors.map(a => ({ x: 0, y: 0, dir: 90, rot: 'all around', size: 100, hidden: false, say: '', clone: 0, pen: false, hue: 98, psize: 4, turned: 0, fc: 0, fb: 0, fg: 0, ...a, cos: a.cos || 0 }));
    const by = id => w.actors.find(a => a.id === id && !a.clone);
    const asNum = v => (v === true ? 1 : +v || 0);
    const cmp = (p, q) => { const a = String(p).trim(), b1 = String(q).trim(), n = a !== '' && b1 !== '' && !isNaN(a) && !isNaN(b1); return n ? +a - +b1 : a.toLowerCase() < b1.toLowerCase() ? -1 : a.toLowerCase() > b1.toLowerCase() ? 1 : 0; };
    const norm = d => { d = ((d % 360) + 360) % 360; return d > 180 ? d - 360 : d; };   // -179～180，跟 Scratch 一樣
    const half = a => ({ w: ARTS[a.art].w / 2 * a.size / 100, h: ARTS[a.art].h / 2 * a.size / 100 });
    // 跟 Scratch 一樣：角色不會整隻跑出舞台，最少留 15 點看得到
    const fence = a => { const h = half(a); a.x = Math.max(-W2 - h.w + 15, Math.min(W2 + h.w - 15, a.x)); a.y = Math.max(-H2 - h.h + 15, Math.min(H2 + h.h - 15, a.y)); };
    const go = (a, x, y, env) => {
      const x0 = a.x, y0 = a.y; a.x = x; a.y = y; fence(a);
      if (a.pen && w.lines.length < 6000) w.lines.push({ x1: x0, y1: y0, x2: a.x, y2: a.y, h: a.hue, s: a.psize, a: a.id, call: env && env.call });
    };
    const spot = (a, id) => (id === '_mouse_' ? w.mouse : id === '_random_' ? { x: Math.round(rng() * 480 - 240), y: Math.round(rng() * 360 - 180) } : w.actors.find(t => t.id === id && !t.clone && t !== a) || null);
    // 碰到：用比圖小一點的方框來比，跟眼睛看到的差不多
    function touch(a, id) {
      if (a.hidden) return false;
      const h = half(a);
      if (id === '_edge_') return Math.abs(a.x) + h.w > W2 || Math.abs(a.y) + h.h > H2;
      if (id === '_mouse_') return Math.abs(w.mouse.x - a.x) <= h.w && Math.abs(w.mouse.y - a.y) <= h.h;
      return w.actors.some(t => { if (t.id !== id || t === a || t.hidden) return false; const q = half(t); return Math.abs(t.x - a.x) < (h.w + q.w) * 0.82 && Math.abs(t.y - a.y) < (h.h + q.h) * 0.82; });
    }
    w.touch = touch; w.half = half; w.act = by;   // act(id)：本尊
    function val(i, a, env) {
      const x = i && (i.block || i.shadow); if (!x) return '';
      const g = k => val(x.inputs && x.inputs[k], a, env), n = k => asNum(g(k)), f = x.fields || {};
      switch (x.type) {
        case 'math_number': return +f.NUM || 0;
        case 'text': return f.TEXT == null ? '' : f.TEXT;
        case 'motion_xposition': return Math.round(a.x * 100) / 100;
        case 'motion_yposition': return Math.round(a.y * 100) / 100;
        case 'sensing_touchingobject': return touch(a, f.TOUCHINGOBJECTMENU);
        case 'sensing_keypressed': return !!w.held[f.KEY_OPTION];
        case 'sensing_mousedown': return w.mouse.down;
        case 'sensing_mousex': return Math.round(w.mouse.x);
        case 'operator_add': return n('NUM1') + n('NUM2');
        case 'operator_subtract': return n('NUM1') - n('NUM2');
        case 'operator_multiply': return n('NUM1') * n('NUM2');
        case 'operator_divide': return n('NUM2') ? n('NUM1') / n('NUM2') : 0;
        case 'operator_random': { const p = n('FROM'), q = n('TO'), lo = Math.min(p, q), hi = Math.max(p, q); return Number.isInteger(lo) && Number.isInteger(hi) ? lo + Math.floor(rng() * (hi - lo + 1)) : lo + rng() * (hi - lo); }
        case 'operator_gt': return cmp(g('OPERAND1'), g('OPERAND2')) > 0;
        case 'operator_lt': return cmp(g('OPERAND1'), g('OPERAND2')) < 0;
        case 'operator_equals': return cmp(g('OPERAND1'), g('OPERAND2')) === 0;
        case 'operator_and': return g('OPERAND1') === true && g('OPERAND2') === true;
        case 'operator_or': return g('OPERAND1') === true || g('OPERAND2') === true;
        case 'operator_not': return g('OPERAND') !== true;
        case 'operator_join': return `${g('STRING1')}${g('STRING2')}`;
        case 'data_variable': return w.vars[f.VARIABLE] == null ? 0 : w.vars[f.VARIABLE];
        case 'data_itemoflist': { const k = Math.floor(n('INDEX')); w.look[f.LIST] = k; const v = (w.lists[f.LIST] || [])[k - 1]; return v == null ? '' : v; }
        case 'data_lengthoflist': return (w.lists[f.LIST] || []).length;
        case 'argument_0': return env.args ? env.args[0] : 0;
        case 'argument_1': return env.args ? env.args[1] : 0;
      }
      return '';
    }
    function bounce(a) {
      const h = half(a), d = [['L', a.x - h.w + W2], ['T', H2 - a.y - h.h], ['R', W2 - a.x - h.w], ['B', a.y - h.h + H2]].map(([k, v]) => [k, Math.max(0, v)]).reduce((m, c) => c[1] < m[1] ? c : m);
      if (d[1] > 0) return false;
      const r = (90 - a.dir) * Math.PI / 180; let dx = Math.cos(r), dy = Math.sin(r);
      if (d[0] === 'L') dx = Math.max(0.2, Math.abs(dx)); if (d[0] === 'R') dx = -Math.max(0.2, Math.abs(dx));
      if (d[0] === 'T') dy = -Math.max(0.2, Math.abs(dy)); if (d[0] === 'B') dy = Math.max(0.2, Math.abs(dy));
      a.dir = norm(90 - Math.atan2(dy, dx) * 180 / Math.PI);
      a.x = Math.max(-W2 + h.w, Math.min(W2 - h.w, a.x)); a.y = Math.max(-H2 + h.h, Math.min(H2 - h.h, a.y));
      return true;
    }
    const pause = function* (n) { for (let i = 0; i < n; i++) yield; };
    const frames = s => Math.max(1, Math.round(asNum(s) * FPS));
    const note = (a, op, v) => { if (opt.log && w.log.length < 30000) w.log.push({ t: w.frame / FPS, a: a.id, c: a.clone, op, v, x: a.x, y: a.y, dir: a.dir, cos: a.cos }); };
    const setVar = (k, v) => { w.vars[k] = v; const h = w.hist[k] = w.hist[k] || []; h.push(v); if (h.length > 200) h.shift(); };
    // 記下什麼時候有聲音（透視鏡畫成長條），真的播放交給 opt.sound
    const hear = (a, n, secs, k, snd) => { w.sounds.push({ n, f: w.frame, d: Math.max(1, Math.round(secs * FPS)), a: a.id, k }); if (w.sounds.length > 300) w.sounds.shift(); if (snd) { a.note = w.frame; if (opt.sound) opt.sound(snd); } };
    const FXK = { COLOR: 'fc', BRIGHTNESS: 'fb', GHOST: 'fg' }, fx = (a, k, v) => { k = FXK[k]; a[k] = k === 'fg' ? Math.max(0, Math.min(100, v)) : k === 'fb' ? Math.max(-100, Math.min(100, v)) : v; };
    const STOP = {};
    function* run(x, a, env) {
      for (; x; x = x.next && x.next.block) {
        const g = k => val(x.inputs && x.inputs[k], a, env), n = k => asNum(g(k)), op = x.type, f = x.fields || {}, sub = k => x.inputs && x.inputs[k] && x.inputs[k].block;
        if (opt.mark) opt.mark(a, x.id);
        const cond = () => { const v = g('CONDITION') === true, c = w.conds[x.id || op] = w.conds[x.id || op] || { n: 0, yes: 0, a: a.id }; c.n++; if (v) c.yes++; c.v = v; return v; };
        let v;
        switch (op) {
          case 'motion_movesteps': { v = n('STEPS'); const r = (90 - a.dir) * Math.PI / 180; go(a, a.x + Math.cos(r) * v, a.y + Math.sin(r) * v, env); break; }
          case 'motion_turnright': v = n('DEGREES'); a.dir = norm(a.dir + v); a.turned += v; a.arc = { d: v, f: w.frame }; break;
          case 'motion_turnleft': v = n('DEGREES'); a.dir = norm(a.dir - v); a.turned -= v; a.arc = { d: -v, f: w.frame }; break;
          case 'motion_pointindirection': v = n('DIRECTION'); a.dir = norm(v); break;
          case 'motion_pointtowards': { v = f.TOWARDS; const p = spot(a, v); if (p) a.dir = norm(90 - Math.atan2(p.y - a.y, p.x - a.x) * 180 / Math.PI); break; }
          case 'motion_gotoxy': go(a, n('X'), n('Y'), env); break;
          case 'motion_goto': { v = f.TO; const p = spot(a, v); if (p) go(a, p.x, p.y, env); break; }
          case 'motion_glidesecstoxy': { const k = frames(n('SECS')), x0 = a.x, y0 = a.y, x1 = n('X'), y1 = n('Y'); v = n('SECS'); if (v > 0) for (let i = 1; i <= k; i++) { go(a, x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k, env); yield; } else go(a, x1, y1, env); break; }
          case 'motion_changexby': v = n('DX'); go(a, a.x + v, a.y, env); break;
          case 'motion_setx': v = n('X'); go(a, v, a.y, env); break;
          case 'motion_changeyby': v = n('DY'); go(a, a.x, a.y + v, env); break;
          case 'motion_sety': v = n('Y'); go(a, a.x, v, env); break;
          case 'motion_ifonedgebounce': v = bounce(a); break;
          case 'motion_setrotationstyle': v = a.rot = f.STYLE; break;
          case 'looks_sayforsecs': { v = String(g('MESSAGE')); a.say = v; note(a, op, v); hear(a, `💬 ${v}`, asNum(g('SECS')), 'say'); yield* pause(frames(g('SECS'))); if (a.say === v) a.say = ''; note(a, 'sayend', v); if (opt.slow) yield* pause(6); continue; }
          case 'looks_switchcostumeto': { v = f.COSTUME; const i = ARTS[a.art].names.indexOf(v); if (i >= 0) a.cos = i; break; }
          case 'looks_switchbackdropto': v = f.BACKDROP; w.back = v; note(a, op, v); fire('event_whenbackdropswitchesto', t => t.fields.BACKDROP === v); if (opt.slow) yield* pause(14); continue;
          case 'looks_changeeffectby': v = n('CHANGE'); fx(a, f.EFFECT, a[FXK[f.EFFECT]] + v); break;
          case 'looks_seteffectto': v = n('VALUE'); fx(a, f.EFFECT, v); break;
          case 'looks_cleargraphiceffects': a.fc = a.fb = a.fg = 0; break;
          case 'looks_gotofrontback': v = f.FRONT_BACK; w.actors.splice(w.actors.indexOf(a), 1); if (v === 'front') w.actors.push(a); else w.actors.unshift(a); break;
          case 'sound_play': case 'sound_playuntildone': { v = f.SOUND_MENU; const d = (SOUNDS[v] || [0.1])[0]; note(a, op, v); hear(a, `🎵 ${v}`, d, 'snd', v); if (op === 'sound_playuntildone') yield* pause(frames(d)); else if (opt.slow) yield* pause(14); continue; }
          case 'music_playNoteForBeats': { v = n('NOTE'); const d = Math.max(0, Math.min(10, n('BEATS'))); note(a, op, v); hear(a, K.noteName(v), d, 'note', { note: v, secs: d }); yield* pause(frames(d)); continue; }
          case 'looks_nextcostume': a.cos = (a.cos + 1) % ARTS[a.art].img.length; v = a.cos; break;
          case 'looks_changesizeby': v = n('CHANGE'); a.size = Math.max(20, Math.min(300, a.size + v)); break;
          case 'looks_setsizeto': v = n('SIZE'); a.size = Math.max(20, Math.min(300, v)); break;
          case 'looks_show': a.hidden = false; break;
          case 'looks_hide': a.hidden = true; break;
          case 'control_wait': v = n('DURATION'); note(a, op, v); yield* pause(frames(v)); continue;
          case 'control_repeat': case 'control_forever': {
            const k = op === 'control_forever' ? Infinity : Math.min(100000, Math.round(n('TIMES'))), body = sub('SUBSTACK');
            note(a, op, k); if (opt.slow) yield* pause(8);
            for (let i = 0; i < k; i++) { if ((yield* run(body, a, env)) === STOP) return STOP; yield; }
            continue;
          }
          case 'control_wait_until': while (!cond()) { yield; if (opt.mark) opt.mark(a, x.id); } note(a, op, true); continue;
          case 'control_repeat_until': while (!cond()) { if ((yield* run(sub('SUBSTACK'), a, env)) === STOP) return STOP; yield; if (opt.mark) opt.mark(a, x.id); if (opt.slow) yield* pause(6); } note(a, op, true); continue;
          case 'control_if': case 'control_if_else': {
            v = cond(); note(a, op, v); if (opt.slow) yield* pause(10);
            const body = v ? sub('SUBSTACK') : sub('SUBSTACK2');
            if (body && (yield* run(body, a, env)) === STOP) return STOP;
            continue;
          }
          case 'control_stop': note(a, op, f.STOP_OPTION); if (f.STOP_OPTION === 'all') { w.threads = []; w.halted = true; } return STOP;
          case 'control_create_clone_of': {
            if (w.actors.filter(q => q.clone).length < 300) { const c = { ...a, clone: ++w.made, say: '', arc: null, vx: 0 }; w.actors.splice(w.actors.indexOf(a), 0, c); note(a, op, c.clone); fire('control_start_as_clone', null, c); }
            break;
          }
          case 'control_delete_this_clone': note(a, op, a.clone); if (a.clone) { a.dead = true; w.actors.splice(w.actors.indexOf(a), 1); w.threads = w.threads.filter(t => t.a !== a); } return STOP;
          case 'event_broadcast': case 'event_broadcastandwait': {
            v = f.BROADCAST_INPUT; w.casts.push({ m: v, x: a.x, y: a.y, f: w.frame }); note(a, op, v);
            const got = fire('event_whenbroadcastreceived', t => t.fields.BROADCAST_OPTION === v); got.forEach(t => { t.a.ear = w.frame; });
            if (op === 'event_broadcastandwait') { if (opt.mark) opt.mark(a, x.id); do { yield; } while (got.some(t => w.threads.includes(t))); } else if (opt.slow) yield* pause(14);
            continue;
          }
          case 'pen_clear': w.lines = []; w.stamps = []; break;
          case 'pen_stamp': w.stamps.push({ art: a.art, cos: a.cos, x: a.x, y: a.y, dir: a.dir, rot: a.rot, size: a.size }); break;
          case 'pen_penDown': a.pen = true; w.lines.push({ x1: a.x, y1: a.y, x2: a.x, y2: a.y, h: a.hue, s: a.psize, a: a.id, dot: 1, call: env.call }); break;
          case 'pen_penUp': a.pen = false; break;
          case 'pen_changePenColorParamBy': v = n('VALUE'); a.hue = ((a.hue + v) % 100 + 100) % 100; break;
          case 'pen_setPenSizeTo': v = n('SIZE'); a.psize = Math.max(1, Math.min(60, v)); break;
          case 'data_setvariableto': v = g('VALUE'); if (v !== '' && !isNaN(v)) v = +v; setVar(f.VARIABLE, v); break;
          case 'data_changevariableby': v = n('VALUE'); setVar(f.VARIABLE, Math.round((asNum(w.vars[f.VARIABLE]) + v) * 1e6) / 1e6); break;
          case 'data_addtolist': v = g('ITEM'); (w.lists[f.LIST] = w.lists[f.LIST] || []).push(v); w.look[f.LIST] = w.lists[f.LIST].length; break;
          case 'data_deleteoflist': { const k = Math.floor(n('INDEX')), l = w.lists[f.LIST] || []; v = l[k - 1]; if (k >= 1 && k <= l.length) l.splice(k - 1, 1); w.look[f.LIST] = 0; break; }
          case 'data_deletealloflist': w.lists[f.LIST] = []; break;
          case 'procedures_call': {
            const d = (code[a.id] || []).find(t => t.type === 'procedures_definition'), args = ['A0', 'A1'].map(g), id = w.calls.length + 1;
            if (w.calls.length < 2000) w.calls.push({ id, args }); note(a, op, args); if (opt.slow) yield* pause(20);
            if (d && (env.deep || 0) < 30) { w.now = id; yield* run(d.next && d.next.block, a, { args, call: id, deep: (env.deep || 0) + 1 }); w.now = 0; if (a.dead || w.halted) return STOP; }
            continue;
          }
        }
        note(a, op, v);
        if (opt.slow) yield* pause(14);
      }
      return null;
    }
    // 開始所有符合的程式段落；同一段正在跑就重新開始（跟 Scratch 一樣）。only：只叫這一個（分身產生時用）
    function fire(type, test, only) {
      const out = [];
      (only ? [only] : w.actors.slice()).forEach(a => (code[a.id] || []).forEach(t => {
        if (t.type !== type || (test && !test(t))) return;
        const th = { top: t, a, gen: run(t.next && t.next.block, a, {}) }, i = w.threads.findIndex(q => q.top === t && q.a === a);
        if (i >= 0) w.threads[i] = th; else w.threads.push(th);
        out.push(th);
      }));
      return out;
    }
    w.flag = () => { w.threads = []; w.halted = false; w.actors = w.actors.filter(a => !a.clone); w.actors.forEach(a => { a.say = ''; }); return fire('event_whenflagclicked').length; };
    w.key = k => fire('event_whenkeypressed', t => t.fields.KEY_OPTION === k).length;
    // 點舞台上的角色：最上面那一個（藏起來的點不到）
    w.click = (x, y) => { const a = w.actors.slice().reverse().find(q => { const h = half(q); return !q.hidden && Math.abs(q.x - x) <= h.w && Math.abs(q.y - y) <= h.h; }); return a ? fire('event_whenthisspriteclicked', null, a).length : 0; };
    w.step = () => {
      w.halted = false;
      w.threads.slice().forEach(th => { if (w.halted || !w.threads.includes(th)) return; if (th.gen.next().done) { const i = w.threads.indexOf(th); if (i >= 0) w.threads.splice(i, 1); } });
      w.frame++;
      if (opt.log) w.shots.push(w.actors.map(a => ({ id: a.id, c: a.clone, x: a.x, y: a.y, dir: a.dir, cos: a.cos, rot: a.rot, say: a.say, size: a.size, hidden: a.hidden, fg: a.fg, fb: a.fb, fc: a.fc })));
    };
    w.stop = () => { w.threads = []; w.actors.forEach(a => { a.say = ''; }); };
    w.busy = () => w.threads.length > 0;
    return w;
  }
  K.World = World; K.FPS = FPS;
  // 自由創作（L.pick）：換上學生選的圖和背景；還沒寫程式的配角先不出現
  K.dress = (L, code) => {
    if (!L.pick) return L;
    const t = code._set || {}, on = id => (code[id] || []).some(x => /^event_|^control_start/.test(x.type) && x.next);
    return { ...L, back: t.back || L.back, actors: L.actors.map((a, i) => ({ ...a, art: (t.arts || {})[a.id] || a.art, hidden: i > 0 && !on(a.id) })) };
  };

  // 不顯示畫面，照正常速度跑一遍（最多 secs 秒），把發生的事情全部記下來，交給關卡的 check 判斷。
  // 這樣學生用「慢慢看」或中途按停止，都不會影響對錯。
  // play：{ flag:false（不按綠旗）, keys:[[秒,鍵]], hold:[[開始秒,結束秒,鍵]], mouse:t=>[x,y,按著嗎], held:(t,w)=>{鍵:true}, clicks:[[秒,角色id]] }；over 可以換掉 secs、play、vars、lists、actors、seed
  K.sim = function (L, code, over) {
    L = K.dress(L, code);
    const o = Object.assign({ secs: L.secs || 20, play: L.play || {}, vars: null, seed: 7 }, over), play = o.play;
    let s = o.seed; const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const w = World(o.actors ? { ...L, actors: o.actors } : L, code, { log: true, rng, vars: o.vars, lists: o.lists });
    const setMouse = t => { if (play.mouse) { const [x, y, d] = play.mouse(t, w); w.mouse.x = x; w.mouse.y = y; w.mouse.down = !!d; } };
    setMouse(0); w.started = play.flag === false ? 0 : w.flag();
    const ks = (play.keys || []).slice(), cs = (play.clicks || []).slice();
    for (let i = 0; i < o.secs * FPS; i++) {
      const t = i / FPS; setMouse(t);
      w.held = {}; (play.hold || []).forEach(([p, q, k]) => { if (t >= p && t < q) w.held[k] = true; });
      if (play.held) Object.assign(w.held, play.held(t, w));
      if (play.press) { const k = play.press(t, w); if (k) { w.held[k] = true; if (w.pk !== k) w.key(k); } w.pk = k; }   // 邊看邊按（按住的那一刻才算「被按下」）
      while (ks.length && ks[0][0] <= t) { w.held[ks[0][1]] = true; w.started += w.key(ks.shift()[1]); }
      while (cs.length && cs[0][0] <= t) { const a = w.actors.find(q => q.id === cs[0][1] && !q.hidden); cs.shift(); if (a) { w.clicked = (w.clicked || 0) + 1; w.click(a.x, a.y); } }
      w.step();
      if (!w.busy() && !ks.length && !cs.length && !(play.hold || []).some(h => h[1] > t)) break;
    }
    w.of = (id, op) => w.log.filter(e => e.a === id && (!op || e.op === op));
    w.path = id => w.shots.map(q => q.find(a => a.id === id && !a.c));
    w.clones = id => w.actors.filter(a => a.clone && (!id || a.id === id));
    w.said = id => w.log.filter(e => e.op === 'looks_sayforsecs' && (!id || e.a === id));
    w.done = !w.busy(); w.secs = w.frame / FPS;
    return w;
  };

  // ══════════════ 舞台 ══════════════
  // L 裡跟畫面有關的：back 背景、grid 座標格、marks 目標圖、line 終點線、dirs 方向箭頭、nums 分身編號、ghost 藏起來的本尊畫成半透明；mine：目前編輯的角色
  K.draw = function (cv, w, L, mine, slow) {
    const g = cv.getContext('2d'), k = cv.width / 480;
    g.setTransform(k, 0, 0, k, cv.width / 2, cv.height / 2);
    const back = pic(BACKS[w.back] || BACKS.white); g.fillStyle = '#fff'; g.fillRect(-W2, -H2, 480, 360);
    if (back.complete && back.naturalWidth) g.drawImage(back, -W2, -H2, 480, 360);
    if (L.grid) grid(g, w.back === 'space' || w.back === 'night');
    const put = (art, cos, x, y, dir, rot, size, fc, fb) => {
      const A = ARTS[art], src = A.img[cos % A.img.length], im0 = pic(src); if (!im0.complete || !im0.naturalWidth) return;
      const im = fc || fb ? tint(src, A, fc || 0, fb || 0) : im0;
      g.save(); g.translate(x, -y); g.scale(size / 100, size / 100);
      if (rot === 'all around') g.rotate((dir - 90) * Math.PI / 180); else if (rot === 'left-right' && dir < 0) g.scale(-1, 1);
      g.drawImage(im, -A.w / 2, -A.h / 2, A.w, A.h); g.restore();
    };
    (L.marks || []).forEach(m => put(m.art, 0, m.x, m.y, 90, '', 100));
    if (L.line != null) { g.strokeStyle = '#e5383b'; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(L.line, -H2); g.lineTo(L.line, H2); g.stroke(); g.setLineDash([]); }
    g.lineCap = 'round';
    w.lines.forEach(q => { g.strokeStyle = `hsl(${q.h * 3.6} 80% 45%)`; g.lineWidth = q.s; g.beginPath(); g.moveTo(q.x1, -q.y1); g.lineTo(q.x2 + (q.dot ? 0.01 : 0), -q.y2); g.stroke(); });
    w.stamps.forEach(q => put(q.art, q.cos, q.x, q.y, q.dir, q.rot, q.size));
    w.casts.forEach(c => { const t = w.frame - c.f; if (t > 60) return; g.strokeStyle = `rgba(224,142,0,${1 - t / 60})`; g.lineWidth = 4; [0, 36].forEach(d => { g.beginPath(); g.arc(c.x, -c.y, 24 + t * 6 + d, 0, 7); g.stroke(); }); });
    w.actors.forEach(a => {
      const hide = a.hidden && !(L.ghost && !a.clone);
      if (hide) return;
      g.globalAlpha = (a.hidden ? 0.28 : 1) * (1 - a.fg / 100); put(a.art, a.cos, a.x, a.y, a.dir, a.rot, a.size, a.fc, a.fb); g.globalAlpha = 1;
      if (a.note != null && w.frame - a.note < 24) { const t = (w.frame - a.note) / 24; g.globalAlpha = 1 - t; g.font = `bold 30px ${FONT}`; g.lineWidth = 5; g.strokeStyle = '#fff'; g.fillStyle = '#b8479f'; const nx = a.x + ARTS[a.art].w * a.size / 260, ny = -a.y - 20 - t * 34; g.strokeText('♪', nx, ny); g.fillText('♪', nx, ny); g.globalAlpha = 1; }
      // 速度箭頭：往上是紅的、往下是藍的，越長越快
      if (L.arrow && a.id === L.arrow[0] && Math.abs(+w.vars[L.arrow[1]]) > 1) { const v = +w.vars[L.arrow[1]], ax = a.x - ARTS[a.art].w / 2 * a.size / 100 - 14, y1 = -a.y - Math.max(-110, Math.min(110, v * 6)), d = v > 0 ? 9 : -9; g.strokeStyle = g.fillStyle = v > 0 ? '#e5383b' : '#2f6fed'; g.lineWidth = 6; g.beginPath(); g.moveTo(ax, -a.y); g.lineTo(ax, y1); g.stroke(); g.beginPath(); g.moveTo(ax - 9, y1); g.lineTo(ax + 9, y1); g.lineTo(ax, y1 - d * 1.4); g.fill(); }
      if (L.nums && (a.clone || a.hidden)) { g.font = `bold 13px ${FONT}`; g.textAlign = 'center'; const s = a.clone ? String(a.clone) : '本尊'; g.lineWidth = 4; g.strokeStyle = '#fff'; g.strokeText(s, a.x, -a.y + 5); g.fillStyle = '#2a2140'; g.fillText(s, a.x, -a.y + 5); g.textAlign = 'left'; }
      const r = (a.dir - 90) * Math.PI / 180;
      if (L.dirs && a.id === mine && !a.clone) { g.save(); g.translate(a.x, -a.y); g.rotate(r); g.strokeStyle = g.fillStyle = '#e5383b'; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(34, 0); g.lineTo(66, 0); g.stroke(); g.beginPath(); g.moveTo(80, 0); g.lineTo(65, -8); g.lineTo(65, 8); g.fill(); g.restore(); }
      if (slow && L.dirs && a.arc && w.frame - a.arc.f < 26) { const p = r - a.arc.d * Math.PI / 180, m = (p + r) / 2; g.strokeStyle = '#e5383b'; g.lineWidth = 4; g.beginPath(); g.arc(a.x, -a.y, 50, p, r, a.arc.d < 0); g.stroke(); g.font = `bold 16px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#fff'; const s = `轉 ${Math.round(Math.abs(a.arc.d))} 度`, tx = Math.max(-200, Math.min(200, a.x + Math.cos(m) * 84)), ty = Math.max(-165, Math.min(168, -a.y + Math.sin(m) * 66)); g.strokeText(s, tx, ty); g.fillStyle = '#c62828'; g.fillText(s, tx, ty); g.textAlign = 'left'; }
    });
    w.actors.forEach(a => { if (a.say && !a.hidden) bubble(g, a); });
  };
  const FONT = '"Huninn","Microsoft JhengHei","PingFang TC",sans-serif';
  function grid(g, dark) {
    g.save(); g.lineWidth = 1; g.font = `11px ${FONT}`; g.textBaseline = 'middle';
    for (let x = -200; x <= 200; x += 50) { g.strokeStyle = x ? (dark ? 'rgba(255,255,255,.2)' : 'rgba(60,70,120,.16)') : (dark ? '#fff' : '#3c467a'); g.beginPath(); g.moveTo(x, -H2); g.lineTo(x, H2); g.stroke(); }
    for (let y = -150; y <= 150; y += 50) { g.strokeStyle = y ? (dark ? 'rgba(255,255,255,.2)' : 'rgba(60,70,120,.16)') : (dark ? '#fff' : '#3c467a'); g.beginPath(); g.moveTo(-W2, -y); g.lineTo(W2, -y); g.stroke(); }
    g.fillStyle = dark ? '#fff' : '#3c467a'; g.textAlign = 'center';
    for (let x = -200; x <= 200; x += 100) if (x) g.fillText(x, x, 11);
    g.textAlign = 'left'; for (let y = -150; y <= 150; y += 50) if (y) g.fillText(y, 5, -y);
    g.fillText('0', 5, 11); g.font = `bold 14px ${FONT}`; g.fillText('x', 226, -11); g.fillText('y', 7, -170);
    g.restore();
  }
  function bubble(g, a) {
    g.save(); g.font = `18px ${FONT}`; const s = String(a.say).slice(0, 24), tw = g.measureText(s).width + 24, top = ARTS[a.art].h / 2 * a.size / 100;
    const x = Math.max(-W2 + 4, Math.min(W2 - tw - 4, a.x + 4)), y = Math.max(-H2 + 4, -a.y - top - 40);
    g.fillStyle = '#fff'; g.strokeStyle = '#8b8399'; g.lineWidth = 2; g.lineJoin = 'round';
    const r = 10, h = 32, px = Math.max(x + 14, Math.min(x + tw - 26, a.x + 14));
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + tw, y, x + tw, y + h, r); g.arcTo(x + tw, y + h, x, y + h, r); g.lineTo(px + 12, y + h); g.lineTo(px, y + h + 10); g.lineTo(px, y + h); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + tw, y, r); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#2a2140'; g.textBaseline = 'middle'; g.fillText(s, x + 12, y + 17); g.restore();
  }
})();
