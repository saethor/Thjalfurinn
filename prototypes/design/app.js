// Þjálfurinn design prototype. Throwaway: plain JS, no build step.
// Speed up the clock with ?fast (1 second = 0.1 s) to walk through a whole Session quickly.

const SKILLS = {
  BOL: { name: 'Boltastjórn', hue: 'var(--bol)' },
  REK: { name: 'Rekjur', hue: 'var(--rek)' },
  GAB: { name: 'Gabb', hue: 'var(--gab)' },
  SNE: { name: 'Snerpa', hue: 'var(--sne)' },
  SPY: { name: 'Spyrnur', hue: 'var(--spy)' },
  VIN: { name: 'Vinstri', hue: 'var(--vin)' },
};
const DIFFICULTY = ['Byrjandi', 'Miðstig', 'Framhald'];

// From the Artifact prototype's Drill list (names, steps, Skills, Difficulty 1-3).
const EXERCISES = [
  { id: 'tipp', name: 'Tipp-tapp', d: 1, skills: ['SNE', 'BOL'], steps: ['Tærnar til skiptis á boltann', 'Hratt og létt'], move: 'tap' },
  { id: 'rulla', name: 'Rúlla', d: 1, skills: ['BOL'], steps: ['Ilin ofan á boltann', 'Rúlla til hliðar'], move: 'roll' },
  { id: 'veggur', name: 'Veggurinn', d: 1, skills: ['SPY', 'BOL'], steps: ['Sparka í vegginn', 'Stoppa með ilinni'], move: 'pass' },
  { id: 'kroketta', name: 'Króketta', d: 2, skills: ['SNE', 'REK'], steps: ['Hægri innanfótar til vinstri', 'Vinstri innanfótar til baka'], move: 'chop' },
  { id: 'draga', name: 'Draga', d: 2, skills: ['BOL', 'REK'], steps: ['Ilin ofan á boltann', 'Draga til baka og snúa'], move: 'roll' },
  { id: 'vinstri', name: 'Bara vinstri', d: 2, skills: ['VIN', 'REK'], steps: ['Bara vinstri fótur', 'Utanfótar og innanfótar'], move: 'chop' },
  { id: 'stopp', name: 'Stopp og sprettur', d: 2, skills: ['REK', 'GAB'], steps: ['Stoppa með ilinni', 'Bíða og spretta af stað'], move: 'roll' },
  { id: 'krokur', name: 'Krókur', d: 2, skills: ['REK', 'GAB'], steps: ['Fóturinn fram fyrir boltann', 'Krækja honum til baka'], move: 'chop' },
  { id: 'skaeri', name: 'Skæri', d: 3, skills: ['GAB', 'REK'], steps: ['Hægri í hring yfir boltann', 'Vinstri ýtir hina leið'], move: 'tap' },
  { id: 'cruyff', name: 'Cruyff-snúningur', d: 3, skills: ['GAB', 'BOL'], steps: ['Gabba skot', 'Draga bak við hinn fótinn'], move: 'roll' },
  { id: 'kringum', name: 'Kringum heiminn', d: 3, skills: ['BOL', 'SNE'], steps: ['Lyfta boltanum', 'Fóturinn í hring um hann'], move: 'tap' },
];
const byId = (id) => EXERCISES.find((e) => e.id === id);

const INTENSITY = [
  { name: 'Létt', work: 30, rest: 20, mult: 1 },
  { name: 'Miðlungs', work: 45, rest: 15, mult: 1.5 },
  { name: 'Erfitt', work: 60, rest: 15, mult: 2 },
];
const POINTS_PER_DIFFICULTY_STEP = 12;
const DAILY_CAP = 300;
const UNLOCKED_UP_TO = 2; // demo Player: Advanced still locked
const RUNS_TO_ADVANCED = 4;

const state = {
  intensity: 1,
  filter: 'ALL',
  session: ['tipp', 'rulla', 'kroketta', 'draga', 'vinstri', 'stopp', 'krokur'],
  result: null,
};

const FAST = new URLSearchParams(location.search).has('fast');
if (new URLSearchParams(location.search).has('still')) document.documentElement.classList.add('still');
const TICK_MS = FAST ? 100 : 1000;
const $ = (id) => document.getElementById(id);
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// ---------- the figure (placeholder for the Rive animations) ----------
function figureSVG(ex, big) {
  const w = big ? 7 : 9;
  return `<svg viewBox="0 0 260 260" aria-hidden="true" data-move="${ex.move}">
    <g class="figure" stroke-width="${w}">
      <circle cx="130" cy="40" r="21"/>
      <path d="M130 61 L128 132"/>
      <path d="M128 80 L92 112 M128 80 L166 104"/>
      <path class="leg-l" d="M128 132 L106 180 L98 226"/>
      <path class="leg-r" d="M128 132 L152 180 L160 226"/>
    </g>
    <circle class="ball" cx="130" cy="232" r="17" stroke-width="${big ? 5 : 6}"/>
  </svg>`;
}

let animFrame = 0;
function animate(svg) {
  cancelAnimationFrame(animFrame);
  if (!svg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const legL = svg.querySelector('.leg-l');
  const legR = svg.querySelector('.leg-r');
  const ball = svg.querySelector('.ball');
  const move = svg.dataset.move;
  const t0 = performance.now();
  const frame = (now) => {
    const t = (now - t0) / 1000;
    const s = Math.sin(t * (move === 'tap' ? 9 : 5));
    let lx = 98, ly = 226, rx = 160, ry = 226, bx = 130;
    if (move === 'tap') { ly = 226 - Math.max(0, s) * 26; lx = 98 + Math.max(0, s) * 20; ry = 226 - Math.max(0, -s) * 26; rx = 160 - Math.max(0, -s) * 20; }
    if (move === 'roll') { bx = 140 + s * 26; rx = bx + 6; ry = 214; }
    if (move === 'chop') { bx = 130 + s * 34; if (s > 0) { rx = bx + 16; } else { lx = bx - 16; } }
    if (move === 'pass') { rx = 160 + Math.max(0, s) * 30; ry = 226 - Math.max(0, s) * 16; bx = 150 + Math.max(0, s) * 60; }
    legL.setAttribute('d', `M128 132 L${(128 + lx) / 2 - 6} 180 L${lx} ${ly}`);
    legR.setAttribute('d', `M128 132 L${(128 + rx) / 2 + 6} 180 L${rx} ${ry}`);
    ball.setAttribute('cx', bx);
    animFrame = requestAnimationFrame(frame);
  };
  animFrame = requestAnimationFrame(frame);
}

const hueOf = (ex) => SKILLS[ex.skills[0]].hue;
const chipsHTML = (ex) => ex.skills.map((k) => `<span class="chip" style="background:${SKILLS[k].hue}">${SKILLS[k].name}</span>`).join('');
const stickerNo = (ex) => `#${String(EXERCISES.indexOf(ex) + 1).padStart(2, '0')}`;
const stickerHTML = (ex) => `<div class="sticker"><div class="face" style="background:${hueOf(ex)}"><span class="no">${stickerNo(ex)}</span>${figureSVG(ex, false)}<div class="plate">${ex.name}</div></div></div>`;

// ---------- Session builder ----------
function renderBuilder() {
  const I = INTENSITY[state.intensity];
  document.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.int === state.intensity)));
  const n = state.session.length;
  $('timeline').innerHTML = state.session.map((id, i) => `<i style="flex-grow:${I.work};background:${hueOf(byId(id))}">${i + 1}</i>${i < n - 1 ? `<i class="r" style="flex-grow:${I.rest}"></i>` : ''}`).join('');
  const secs = n * I.work + Math.max(0, n - 1) * I.rest;
  $('sum').textContent = n ? `${n} æfingar á síðunni · um ${Math.round(secs / 60)} mín` : 'Veldu límmiða til að setja á síðuna';

  const filters = [['ALL', 'Allt'], ...Object.entries(SKILLS).map(([k, s]) => [k, s.name])];
  $('filters').innerHTML = filters.map(([k, label]) => `<button data-f="${k}" aria-pressed="${state.filter === k}">${label}</button>`).join('');

  const shown = EXERCISES.filter((e) => state.filter === 'ALL' || e.skills.includes(state.filter));
  const lockedShown = shown.filter((e) => e.d > UNLOCKED_UP_TO);
  $('locked-head').hidden = !lockedShown.length;
  $('lib-locked').innerHTML = lockedShown.map((ex) => `<div class="pick locked" aria-label="${ex.name}, læst"><div class="back"><svg class="icon"><use href="#i-lock"/></svg><b>${stickerNo(ex)}</b></div><div class="meta"><span>${DIFFICULTY[ex.d - 1]}</span></div></div>`).join('');
  $('lib').innerHTML = shown.filter((e) => e.d <= UNLOCKED_UP_TO).map((ex) => {
    const pos = state.session.indexOf(ex.id);
    const dots = [1, 2, 3].map((i) => `<i class="${i <= ex.d ? 'f' : ''}"></i>`).join('');
    return `<button class="pick" data-id="${ex.id}" aria-pressed="${pos >= 0}">
      <div style="position:relative">${stickerHTML(ex)}
        ${pos >= 0 ? `<span class="badge">${pos + 1}</span>` : ''}
      </div>
      <div class="meta"><span>${DIFFICULTY[ex.d - 1]}</span><span class="dots">${dots}</span></div>
    </button>`;
  }).join('');

  $('mini').innerHTML = state.session.map((id, i) => `<span style="background:${hueOf(byId(id))}" aria-label="${i + 1}. ${byId(id).name}">${i + 1}</span>`).join('') + (n < 8 ? '<em></em>' : '');
  $('go').toggleAttribute('disabled', !n);
  $('go').setAttribute('aria-disabled', String(!n));
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#go')) { state.fromBuilder = true; return; }
  const seg = e.target.closest('.seg button');
  if (seg) { state.intensity = +seg.dataset.int; renderBuilder(); return; }
  const f = e.target.closest('.filters button');
  if (f) { state.filter = f.dataset.f; renderBuilder(); return; }
  const pick = e.target.closest('.pick');
  if (pick && !pick.classList.contains('locked')) {
    const id = pick.dataset.id;
    const at = state.session.indexOf(id);
    if (at >= 0) state.session.splice(at, 1); else state.session.push(id);
    renderBuilder();
  }
});

// ---------- Session Run ----------
let run = null;
function startRun(fromStart) {
  const I = INTENSITY[state.intensity];
  const list = state.session.map(byId);
  const steps = [];
  list.forEach((ex, i) => {
    steps.push({ kind: 'work', ex, i, secs: I.work });
    if (i < list.length - 1) steps.push({ kind: 'rest', ex: list[i + 1], i, secs: I.rest });
  });
  run = { list, steps, at: 0, left: steps[0].secs, paused: false, outcome: list.map(() => 'todo'), timer: 0 };
  if (!fromStart && list.length >= 3) { // demo opens mid-page so finished slots show
    run.outcome[0] = 'done'; run.outcome[1] = 'done'; run.at = 4; run.left = Math.round(steps[4].secs * 0.7);
  }
  $('run-int').textContent = I.name;
  showStep(true);
  clearInterval(run.timer);
  run.timer = setInterval(tick, TICK_MS);
}

function say(text) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'is-IS';
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

function showStep(first) {
  const s = run.steps[run.at];
  const screen = $('screen-run');
  screen.classList.toggle('rest', s.kind === 'rest');
  const ex = s.ex;
  $('run-face').style.background = hueOf(ex);
  $('run-no').textContent = stickerNo(ex);
  $('run-name').textContent = ex.name;
  $('run-fig').innerHTML = figureSVG(ex, true);
  animate($('run-fig').querySelector('svg'));
  $('run-phase').hidden = s.kind !== 'rest';
  $('run-phase').textContent = `Hvíld · næst ${ex.name}`;
  $('run-steps').innerHTML = ex.steps.map((t) => `<li>${t}</li>`).join('');
  $('run-chips').innerHTML = chipsHTML(ex);
  if (s.kind === 'work') {
    run.outcome[s.i] = run.outcome[s.i] === 'todo' ? 'now' : run.outcome[s.i];
    if (!first) { const st = $('run-sticker'); st.classList.remove('slap'); void st.offsetWidth; st.classList.add('slap'); }
    say(first ? `${ex.name}. Áfram!` : `${ex.name}. Áfram!`);
  } else {
    say(`Hvíld. Næst: ${ex.name}`);
  }
  renderSlots();
  renderClock();
}

function renderSlots() {
  const s = run.steps[run.at];
  const nextEx = s.kind === 'rest' ? null : run.list[s.i + 1];
  $('slots').innerHTML = run.list.map((ex, i) => {
    const o = run.outcome[i];
    const cls = o === 'done' ? 'done' : o === 'skipped' ? 'skipped' : (s.kind === 'work' && s.i === i) || (s.kind === 'rest' && s.i + 1 === i) ? 'now' : '';
    return `<div class="slot ${cls}" data-i="${i}" aria-label="Æfing ${i + 1}: ${ex.name}">${i + 1}</div>`;
  }).join('') + (nextEx ? `<div class="next">Næst<b>${nextEx.name}</b></div>` : s.kind === 'work' ? '<div class="next">Síðasta<b>Klára síðuna!</b></div>' : '');
}

function renderClock() {
  const s = run.steps[run.at];
  $('run-time').textContent = fmt(run.left);
  $('run-bar').style.width = `${100 * (1 - run.left / s.secs)}%`;
}

function credit(s, elapsedShare) {
  if (s.kind !== 'work') return;
  run.outcome[s.i] = elapsedShare >= 0.5 ? 'done' : 'skipped';
}

function advance(skipped) {
  const s = run.steps[run.at];
  credit(s, skipped ? 1 - run.left / s.secs : 1);
  const finishedIndex = s.kind === 'work' ? s.i : -1;
  run.at += 1;
  if (run.at >= run.steps.length) return finish();
  run.left = run.steps[run.at].secs;
  showStep(false);
  if (finishedIndex >= 0 && run.outcome[finishedIndex] === 'done') {
    const slot = document.querySelector(`.slot[data-i="${finishedIndex}"]`);
    slot?.classList.add('slap');
  }
}

function tick() {
  if (run.paused) return;
  run.left -= 1;
  if (run.left <= 0) return advance(false);
  if (run.left <= 3) say(String(run.left));
  renderClock();
}

$('pause').addEventListener('click', () => {
  run.paused = !run.paused;
  $('pause').innerHTML = `<svg class="icon"><use href="#i-${run.paused ? 'play' : 'pause'}"/></svg>`;
  $('pause').setAttribute('aria-label', run.paused ? 'Halda áfram' : 'Gera hlé');
});
$('skip').addEventListener('click', () => advance(true));

function scoreSession(list, outcome, intensity) {
  const I = INTENSITY[intensity];
  const perSkill = {};
  let total = 0;
  list.forEach((ex, i) => {
    if (outcome[i] !== 'done') return;
    const pts = Math.round(POINTS_PER_DIFFICULTY_STEP * ex.d * I.mult);
    ex.skills.forEach((k) => {
      const g = Math.min(pts, Math.max(0, DAILY_CAP - total));
      perSkill[k] = (perSkill[k] || 0) + g;
      total += g;
    });
  });
  return { perSkill, total, done: outcome.filter((o) => o === 'done').length, list, outcome };
}

function finish() {
  clearInterval(run.timer);
  cancelAnimationFrame(animFrame);
  state.result = scoreSession(run.list, run.outcome, state.intensity);
  say(`Vel gert! ${state.result.total} stig.`);
  location.hash = '#score';
}

// ---------- Scoring ----------
function renderScore() {
  const list = state.session.map(byId);
  const r = state.result || scoreSession(list, list.map(() => 'done'), state.intensity);
  $('score-title').textContent = r.done === r.list.length ? 'Síðan er full!' : `${r.done} af ${r.list.length} límmiðum`;
  $('page-grid').innerHTML = r.list.map((ex, i) => (r.outcome[i] === 'done'
    ? `<div>${stickerHTML(ex)}<span class="slot-no">${i + 1}</span></div>`
    : `<div><div class="empty">${i + 1}</div><span class="slot-no">${i + 1}</span></div>`)).join('');
  document.querySelectorAll('.page-grid > div').forEach((el, i) => { el.style.animationDelay = `${120 + i * 90}ms`; });
  $('tallies').innerHTML = Object.entries(r.perSkill).filter(([, v]) => v > 0)
    .map(([k, v]) => `<span class="tally" style="background:${SKILLS[k].hue}">${SKILLS[k].name} <b>+${v}</b></span>`).join('');
  $('total-line').innerHTML = r.total >= DAILY_CAP
    ? `<b>${r.total}</b> stig · hámarki dagsins náð, ný stig á morgun`
    : `<b>${r.total}</b> stig · ${DAILY_CAP - r.total} eftir í dag`;
}

// ---------- Player Card ----------
function renderCard() {
  const ratings = { BOL: 52, REK: 47, GAB: 31, SNE: 44, SPY: 28, VIN: 35 };
  const lit = 'REK';
  $('ovr').textContent = Math.round(Object.values(ratings).reduce((a, b) => a + b, 0) / 6);
  $('ratings').innerHTML = Object.entries(ratings).map(([k, v]) => `<div class="rating ${k === lit ? 'lit' : ''}"><b>${v}</b><span>${SKILLS[k].name}${k === lit ? '<span class="up">+2</span>' : ''}</span><span class="bar"><i style="width:${v}%;background:${SKILLS[k].hue}"></i></span></div>`).join('');
}

// ---------- routing ----------
function route() {
  const name = (location.hash || '#build').slice(1);
  ['build', 'run', 'score', 'card'].forEach((s) => { $(`screen-${s}`).hidden = s !== name; });
  document.querySelectorAll('.proto-nav a').forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === `#${name}`));
  document.querySelectorAll('.proto-nav a').forEach((a) => { if (a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'page'); });
  if (run && name !== 'run') { clearInterval(run.timer); }
  if (name === 'build') renderBuilder();
  if (name === 'run') { startRun(state.fromBuilder); state.fromBuilder = false; }
  if (name === 'score') renderScore();
  if (name === 'card') renderCard();
}
addEventListener('hashchange', route);
route();
