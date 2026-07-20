/* ============================================================
   AADV · UI PROTO — 演示驱动脚本
   纯前端模拟:菜单通道 / 提案通道(强制检定)/ 正典写回 / 脱轨事件
   ============================================================ */
'use strict';

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* 真随机源 —— 骰子绝不心算 */
function d20() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0] % 20) + 1;
}
const rand = (min, max) => min + Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 0xffffffff) * (max - min + 1));

/* ============ 自定义光标 ============ */
(() => {
  const cur = $('#cursor');
  addEventListener('mousemove', (e) => {
    cur.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
  });
  const hot = 'a,button,input,.option';
  addEventListener('mouseover', (e) => { if (e.target.closest(hot)) cur.classList.add('on'); });
  addEventListener('mouseout', (e) => { if (e.target.closest(hot)) cur.classList.remove('on'); });
})();

/* ============ 开机序列 ============ */
async function boot() {
  const num = $('#boot-num'), fill = $('#boot-bar-fill');
  const t0 = performance.now(), dur = 1700;
  await new Promise((resolve) => {
    (function tick(t) {
      const p = Math.min((t - t0) / dur, 1);
      num.textContent = String(Math.round(p * 100)).padStart(3, '0');
      fill.style.transform = `scaleX(${p})`;
      p < 1 ? requestAnimationFrame(tick) : resolve();
    })(t0);
  });
  await sleep(320);
  $('#boot').classList.add('done');
  $('#topbar').style.transform = 'scaleX(1)';
  $('#topbar').style.transition = 'transform 1.2s cubic-bezier(.2,.8,.2,1)';
}

/* ============ 视图切换 ============ */
function switchView(name) {
  $$('.nav-links a').forEach(x => x.classList.toggle('on', x.dataset.view === name));
  $$('.view').forEach(v => v.classList.remove('on'));
  $(`#view-${name}`)?.classList.add('on');
  const railText = { terminal: 'STATE AUTHORITY — 状态权威归引擎', canon: 'WRITE-BACK LOOP — 生成即写回', graph: 'QUANTUM OGRE — 未观测即不存在' };
  $('#rail-r').textContent = railText[name] || railText.terminal;
}
$$('.nav-links a').forEach(a => {
  a.addEventListener('click', (e) => { e.preventDefault(); switchView(a.dataset.view); });
});
// 支持 #canon / #graph 直达
if (location.hash) switchView(location.hash.slice(1));
// #dice-demo:直接预览检定弹层(自动掷一次)
if (location.hash === '#dice-demo') {
  setTimeout(() => {
    openDice({ action: '翻窗进入北仓库', skill: '潜行', mod: 5, dc: 15, risk: '探照灯折返时你仍在开阔地' });
    setTimeout(() => $('#dice-roll').click(), 800);
  }, 0);
}

/* ============ 打字机 ============ */
async function typeInto(el, html, speed = 26) {
  const caret = '<span class="caret"></span>';
  // 按纯文本逐字打,保留 speaker 标签行
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  const speakerHTML = tmp.querySelector('.speaker')?.outerHTML || '';
  const text = tmp.textContent;
  let shown = '';
  el.innerHTML = speakerHTML + caret;
  for (const ch of text) {
    shown += ch;
    el.innerHTML = speakerHTML + shown.replace(/\n/g, '<br>') + caret;
    el.parentElement.scrollTop = el.parentElement.scrollHeight;
    await sleep(speed + (ch === '。' || ch === '——' ? 160 : 0));
  }
  el.innerHTML = speakerHTML + shown.replace(/\n/g, '<br>');
}

/* ============ GM 管线动画 ============ */
async function gmPipeline(steps) {
  const pipe = $('#gm-pipe'), state = $('#gm-state');
  state.textContent = '生成中 GENERATING';
  state.classList.add('busy');
  pipe.innerHTML = '';
  for (const s of steps) {
    const line = document.createElement('div');
    line.className = 'pipe-line';
    line.textContent = `> ${s.text}`;
    pipe.appendChild(line);
    $('#t-lat').textContent = `${rand(300, 1400)}ms`;
    await sleep(s.ms);
    line.classList.add('done');
  }
  state.textContent = '待命 IDLE';
  state.classList.remove('busy');
}

/* ============ 演示剧本:暴雨码头 ============ */
const narrative = $('#narrative');
const optionsBox = $('#options');
let turn = 7, affinity = 62, suspicion = 35, softCanon = 5, facts = 0;

const SCRIPT = [
  {
    text: '暴雨砸在铁皮屋顶上,整个码头区像被扣进了一只铁桶。\n老猫缩在仓库阴影里,左腿的旧伤让他站得有些歪。他朝你抬了抬下巴:"货在北仓库,守卫换岗有四分钟空档——你怎么打算?"',
    options: [
      { text: '"四分钟够了。带我走最近的路线。"', tags: ['稳妥', '好感+'], resp: { speaker: '老猫', text: '他咧嘴笑了一下,露出缺了颗牙的牙床。"像个人话。跟紧我,别踩铁皮。"', aff: +4 }, next: 1 },
      { text: '"先说说货主是谁。我不替陌生人卖命。"', tags: ['试探'], resp: { speaker: '老猫', text: '他的笑收了回去。"……问得好。也说明你还信不过我。"雨声填满了沉默。', aff: -3 }, next: 1 },
      { text: '不答话,先观察仓库区的巡逻动线。', tags: ['谨慎', '警戒-'], resp: { speaker: 'GM', text: '你数出了巡逻的节奏:两圈一停,停顿时背对北墙。这是个缺口。', sus: -6 }, next: 1 },
    ],
  },
  {
    text: '老猫把你领到北墙的铁丝网缺口前。\n探照灯扫过雨幕,间隔约莫二十秒。缺口另一头就是北仓库的卸货平台——台上有一盏还亮着的灯。',
    options: [
      { text: '等探照灯扫过,立刻钻过缺口。', tags: ['检定', '潜行'], dice: { skill: '潜行', mod: 5, dc: 12, risk: '探照灯折返时你仍在开阔地', pass: '你贴着灯影的尾巴滑进缺口,落地比雨声还轻。老猫在墙外冲你竖了竖拇指。', fail: '铁皮边缘刮住了你的衣角——刺啦一声,在雨里传出老远。守卫的脚步声变了方向。' }, next: 2 },
      { text: '"灯还亮着,里面有人。换个入口。"', tags: ['稳妥'], resp: { speaker: '老猫', text: '"……你眼睛比我毒。"他压低了声音,"西侧卸货门的锁是坏的,就是得绕一圈。"', aff: +3 }, next: 2 },
    ],
  },
  {
    text: '卸货平台近在咫尺。雨势忽然又大了一档,把你们的脚步声彻底吞了进去。\n老猫拽住你的袖子,指了指仓库门缝下透出的那线灯光,用口型说:就、现、在。',
    options: [
      { text: '推门,进去。', tags: ['推进', '节点 N2a'], resp: { speaker: 'GM', text: '门轴发出一声被雨声稀释过的呻吟。仓库内部在正典库里还是一片空白——从你跨进门槛的这一刻起,它开始被生成。', facts: ['LOC:北仓库内部 — 铁架尽头有盏孤灯,灯下有人影'] }, next: 0 },
    ],
  },
];

/* ============ 选项渲染 ============ */
function renderOptions(beat) {
  optionsBox.innerHTML = '';
  beat.options.forEach((opt, i) => {
    const el = document.createElement('div');
    el.className = 'option';
    el.innerHTML = `
      <span class="opt-idx">${String(i + 1).padStart(2, '0')}</span>
      <span class="opt-text">${opt.text}</span>
      <span class="opt-tags">${opt.tags.map(t => `<span class="tag${t === '检定' ? ' risky' : ''}">${t}</span>`).join('')}</span>`;
    el.addEventListener('click', () => chooseOption(opt));
    optionsBox.appendChild(el);
  });
}

let busy = false;
async function chooseOption(opt) {
  if (busy) return;
  busy = true;
  optionsBox.style.pointerEvents = 'none';
  tickTurn();

  if (opt.dice) {
    // 菜单选项也可能自带检定
    await runDice(opt.dice);
  } else if (opt.resp) {
    await gmPipeline([
      { text: '装配场景上下文包 … 3 条', ms: 420 },
      { text: `NPC·01 策略推理(persona + 私有视野)…`, ms: 700 },
      { text: '生成回应,引擎校验合法性 ✓', ms: 380 },
    ]);
    applyEffects(opt.resp);
    await speak(opt.resp);
  }

  const beat = SCRIPT[opt.next];
  await gmPipeline([
    { text: '推进剧情图 → 节点 N' + (opt.next + 1), ms: 360 },
    { text: '生成情境描述 + 菜单选项 ×' + beat.options.length, ms: 640 },
  ]);
  await typeInto(narrative, beat.text);
  renderOptions(beat);
  optionsBox.style.pointerEvents = '';
  busy = false;
}

async function speak(resp) {
  if (resp.speaker === 'GM') {
    await typeInto(narrative, resp.text);
  } else {
    const line = $('#cat-line');
    line.textContent = `"${resp.text}"`;
    await typeInto(narrative, `<span class="speaker">老猫 · NPC·01</span>${resp.text}`);
  }
}

function applyEffects(fx) {
  if (fx.aff) { affinity = Math.max(0, Math.min(100, affinity + fx.aff)); setBar('#aff-fill', '#aff-val', affinity); }
  if (fx.sus) { suspicion = Math.max(0, Math.min(100, suspicion + fx.sus)); setBar('#sus-fill', '#sus-val', suspicion); $('#alert-val').textContent = suspicion; }
  if (fx.facts) fx.facts.forEach(writeCanon);
}
function setBar(fill, val, v) {
  $(fill).style.width = v + '%';
  let cur = parseInt($(val).textContent);
  const step = () => { if (cur !== v) { cur += Math.sign(v - cur); $(val).textContent = cur; setTimeout(step, 18); } };
  step();
}
function tickTurn() { $('#t-turn').textContent = String(++turn).padStart(3, '0'); }

/* ============ 正典写回 ============ */
function writeCanon(body) {
  facts++;
  softCanon++;
  $('#facts-count').textContent = facts;
  $('#t-soft').textContent = softCanon;
  const [tag, ...rest] = body.split(':');
  const fact = document.createElement('div');
  fact.className = 'fact soft';
  fact.innerHTML = `<div class="fact-tag mono">${tag}</div><div class="fact-body">${rest.join(':')}</div><div class="fact-stamp mono acc">固化 T+${new Date().toTimeString().slice(0, 8)}</div>`;
  $('#soft-list').prepend(fact);
  const wb = document.createElement('div');
  wb.className = 'wb-line';
  wb.innerHTML = `<span class="t">${new Date().toTimeString().slice(0, 8)}</span> +1 SOFT :: ${body}`;
  $('#wb-log').prepend(wb);
}

/* ============ 自由输入 → 强制检定 ============ */
const SKILL_TABLE = [
  { keys: ['说', '劝', '问', '打听', '聊', '骗'], skill: '说服', mod: 3, risk: '对方起疑,好感度下降' },
  { keys: ['潜', '偷', '溜', '摸', '躲'], skill: '潜行', mod: 5, risk: '暴露行踪,警戒上升' },
  { keys: ['打', '砸', '撞', '踢', '勒'], skill: '格斗', mod: 2, risk: '惊动整个码头区' },
  { keys: ['撬', '拆', '黑', '开'], skill: '巧手', mod: 4, risk: '触发警报装置' },
  { keys: ['看', '听', '观察', '搜'], skill: '观察', mod: 4, risk: '浪费宝贵的换岗空档' },
];
function guessSkill(text) {
  for (const s of SKILL_TABLE) if (s.keys.some(k => text.includes(k))) return s;
  return { skill: '幸运', mod: 0, risk: '未知后果 —— 这正是骰子的乐趣' };
}

$('#free-btn').addEventListener('click', () => {
  const text = $('#free-input').value.trim();
  if (!text || busy) return;
  const s = guessSkill(text);
  openDice({ action: text, skill: s.skill, mod: s.mod, dc: rand(10, 18), risk: s.risk });
});
$('#free-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#free-btn').click(); });

/* ============ 检定协议弹层 ============ */
const overlay = $('#dice-overlay');
let currentCheck = null;

function openDice(check) {
  currentCheck = check;
  busy = true;
  $('#phase-preview').classList.remove('hidden');
  $('#phase-roll').classList.add('hidden');
  $('#phase-result').classList.add('hidden');
  $('#dc-action').textContent = check.action || '菜单选项 · 检定';
  $('#dc-skill').textContent = `${check.skill} +${check.mod}`;
  $('#dc-val').textContent = check.dc;
  $('#dc-risk').textContent = check.risk;
  overlay.classList.remove('hidden');
}

let diceResolve = null;
async function runDice(check) {
  openDice(check);
  await new Promise(r => { diceResolve = r; });  // 等弹层"接受后果"关闭后再推进剧情
}

$('#dice-cancel').addEventListener('click', () => { overlay.classList.add('hidden'); busy = false; });

$('#dice-roll').addEventListener('click', async () => {
  const c = currentCheck;
  $('#phase-preview').classList.add('hidden');
  $('#phase-roll').classList.remove('hidden');
  $('#formula').innerHTML = `d20 +${c.mod} ${c.skill} <span class="dim">vs</span> DC ${c.dc}`;

  // 掷骰动画:数字翻滚 + 遥测 RNG 流
  const svg = $('#die-svg'), num = $('#die-num');
  svg.classList.remove('crit');
  svg.classList.add('rolling');
  const tumble = setInterval(() => {
    num.textContent = rand(1, 20);
    $('#t-rng').textContent = `d20→${rand(1, 20)}`;
  }, 70);
  await sleep(rand(1200, 1800));
  clearInterval(tumble);

  const roll = d20();
  const total = roll + c.mod;
  const crit = roll === 20;
  const pass = crit || total >= c.dc;
  svg.classList.remove('rolling');
  svg.classList.toggle('crit', crit);
  num.textContent = roll;
  $('#t-rng').textContent = `d20→${roll}`;

  await sleep(700);
  $('#phase-roll').classList.add('hidden');
  $('#phase-result').classList.remove('hidden');

  const read = $('#result-read');
  read.innerHTML = `d20(${roll}) + ${c.mod} = <b>${total}</b> vs DC ${c.dc}`;
  const stamp = $('#stamp');
  stamp.className = 'stamp' + (crit ? ' crit' : pass ? '' : ' fail');
  stamp.innerHTML = crit ? '大成功<br><span>CRITICAL — 脱轨权限解锁</span>'
    : pass ? '检定成功<br><span>CHECK PASS</span>'
    : '检定失败<br><span>CHECK FAIL — 失败必须前进</span>';

  // 后果叙述(引擎裁决,GM 讲成故事)
  const cons = $('#consequence');
  cons.textContent = '';
  const text = crit
    ? `大成功。GM 获得了平时被锁死的剧情图改写权限——你的行动不仅成了,还在世界线上撕开了一条作者没写过的岔路。切换到"图谱 GRAPH"视图,可以看到新生成的橙色节点。\n\n(这条后果同时被提升为硬正典:它现在是世界不可更改的一部分。)`
    : pass
    ? (c.pass || `成功了。${c.skill}检定通过,局势按你的意图推进。引擎已把结果提交给 GM,由它把这次行动讲成故事、并把新事实写回正典库。`)
    : (c.fail || `失败了——但故事没有停下。${c.skill}检定未过,并发症立即生效:${c.risk}。警戒 +12,剧情继续向前滚动。`);
  await typeInto(cons, text, 14);
});

$('#dice-close').addEventListener('click', async () => {
  overlay.classList.add('hidden');
  const c = currentCheck;
  const lastRoll = parseInt($('#die-num').textContent);
  const crit = lastRoll === 20;
  const pass = crit || (lastRoll + c.mod) >= c.dc;

  // 后果落进主叙述流
  if (crit) { await triggerDerail(c); }
  else if (pass) {
    writeCanon(`EVENT:玩家以"${c.action || c.skill}"得手(检定 ${lastRoll + c.mod} vs DC ${c.dc})`);
    suspicion = Math.max(0, suspicion - 4);
  } else {
    suspicion = Math.min(100, suspicion + 12);
    writeCanon(`EVENT:"${c.action || c.skill}"失败,并发症生效(检定 ${lastRoll + c.mod} vs DC ${c.dc})`);
  }
  setBar('#sus-fill', '#sus-val', suspicion);
  $('#alert-val').textContent = suspicion;

  await gmPipeline([
    { text: '引擎裁决结果已提交 GM', ms: 380 },
    { text: '写回 new_facts +1 → 软正典', ms: 420 },
  ]);
  $('#free-input').value = '';
  busy = false;
  const r = diceResolve;      // 若由菜单选项触发,唤醒 chooseOption 继续推进剧情
  diceResolve = null;
  if (r) r();
});

/* ============ 脱轨事件 ============ */
async function triggerDerail(c) {
  document.body.classList.add('derail-flash');
  const banner = $('#derail-banner');
  banner.classList.remove('hidden');
  $('#guard-state').textContent = '激活 ACTIVE';
  $('#guard-state').className = 'card-state busy';
  $('#guard-line').textContent = '"什么动静?!所有人,北仓库——围起来!"';
  $('#guard-line').classList.remove('dim');

  // 图谱长出脱轨节点
  $('#derail-text').textContent = `玩家:${(c.action || c.skill).slice(0, 8)}…`;
  $('#t-hard').textContent = parseInt($('#t-hard').textContent) + 1;
  writeCanon(`HARD↑:"${c.action || c.skill}"大成功 — 世界线分叉,已提权为硬正典`);

  await sleep(2600);
  banner.classList.add('hidden');
  document.body.classList.remove('derail-flash');
  // 用户切到图谱视图时才揭晓节点 —— 未观测前它只是"将要存在"
  $('#derail-node').classList.remove('hidden');
  $('#derail-edge').classList.remove('hidden');
}

/* ============ 遥测抖动 ============ */
setInterval(() => {
  if (!$('#boot').classList.contains('done')) return;
  $('#t-lat').textContent = `${rand(380, 960)}ms`;
}, 2600);

/* ============ 启动 ============ */
(async () => {
  await boot();
  await gmPipeline([{ text: '加载剧情图 N1 · 接头', ms: 500 }, { text: '装配场景上下文包 … 3 条', ms: 420 }]);
  await typeInto(narrative, SCRIPT[0].text);
  renderOptions(SCRIPT[0]);
})();
