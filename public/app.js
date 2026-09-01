const UNITS = [
  { slug: 'large-numbers', no: 1, icon: '🏙️', title: '一億以內的數', summary: '位值、讀寫大數、大小比較與大數加減', accent: '#0f766e', bg: '#e6faf6' },
  { slug: 'multiplication', no: 2, icon: '🎁', title: '整數的乘法', summary: '四位數、二位數與三四位數乘法', accent: '#2563eb', bg: '#eaf2ff' },
  { slug: 'angles', no: 3, icon: '🧭', title: '角度', summary: '量角器讀寫、角的分類與旋轉角', accent: '#7c3aed', bg: '#f3eaff' },
  { slug: 'division', no: 4, icon: '🧺', title: '整數的除法', summary: '估商、二位數除法與餘數驗算', accent: '#ea580c', bg: '#fff0e5' },
  { slug: 'kilometers', no: 5, icon: '🚲', title: '公里', summary: '公里、公尺、公分換算與長度計算', accent: '#d97706', bg: '#fff5dc' }
];

const TOTAL = 12;
const POINTS = 20;
const RECENT_ROUNDS = 3;
const QUESTION_MODES = ['choice', 'choice', 'compare', 'choice', 'fill', 'choice', 'compare', 'choice', 'choice', 'compare', 'choice', 'fill'];
const $ = (selector) => document.querySelector(selector);
const app = $('#app');
const state = { student: null, unit: null, questions: [], index: 0, score: 0, answered: false };

let audioContext = null;
let musicTimer = null;
let musicStep = 0;
let musicOn = false;
const melody = [0, 4, 7, 11, 7, 4, 2, 7];

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function getStudent() {
  try { return JSON.parse(sessionStorage.getItem('student') || 'null'); } catch { return null; }
}

function setStudent(student) {
  state.student = student;
  sessionStorage.setItem('student', JSON.stringify(student));
  updatePill();
}

function studentLabel(student) {
  return `${student.classNo}｜${student.studentNo} 號`;
}

function updatePill() {
  const pill = $('#studentPill');
  if (!pill) return;
  const student = state.student || getStudent();
  pill.hidden = !student;
  pill.textContent = student ? `探險家 ${studentLabel(student)}` : '';
}

function recentKey(unit) {
  return `recent:${unit}:${state.student?.classNo}:${state.student?.studentNo}`;
}

function getRecent(unit) {
  try { return JSON.parse(sessionStorage.getItem(recentKey(unit)) || '[]'); } catch { return []; }
}

function remember(unit, ids) {
  sessionStorage.setItem(recentKey(unit), JSON.stringify([...getRecent(unit), ids].slice(-RECENT_ROUNDS)));
}

function rand(seed, min, max) {
  return min + (Math.abs(seed) % (max - min + 1));
}

function shuffle(items, seed) {
  const list = [...items];
  let value = seed;
  for (let index = list.length - 1; index > 0; index -= 1) {
    value = (value * 1664525 + 1013904223) % 2147483647;
    const target = Math.abs(value) % (index + 1);
    [list[index], list[target]] = [list[target], list[index]];
  }
  return list;
}

function numericChoices(answer, seed, step = 10) {
  const value = Number(answer);
  const choices = new Set([value]);
  const offsets = [step, -step, step * 10, -step * 10, Math.max(1, Math.round(step / 2))];
  for (const offset of shuffle(offsets, seed)) {
    const candidate = value + offset;
    if (candidate >= 0) choices.add(candidate);
    if (choices.size === 4) break;
  }
  return shuffle([...choices], seed + 17);
}

function question(id, prompt, answer, type, choices = [], hint = '找出題目中的關鍵數量，再決定要用哪一種運算。') {
  return { id, prompt, answer, type, choices, hint };
}

function buildLargeNumberQuestion(mode, seed) {
  const visitorsA = rand(seed, 120000, 9800000);
  const visitorsB = rand(seed >> 3, 110000, 8900000);
  if (mode === 'compare') {
    return question(`city-compare-${visitorsA}-${visitorsB}`, `兩座城市舉辦燈會，星光市有 ${visitorsA.toLocaleString()} 人次，彩虹市有 ${visitorsB.toLocaleString()} 人次。\n星光市 □ 彩虹市`, visitorsA > visitorsB ? '>' : visitorsA < visitorsB ? '<' : '=', 'compare', ['>', '<', '='], '先比較位數；位數相同時，再從最高位開始比較。');
  }
  if (mode === 'fill') {
    const bigger = Math.max(visitorsA, visitorsB);
    const smaller = Math.min(visitorsA, visitorsB);
    return question(`library-diff-${bigger}-${smaller}`, `市立圖書館有 ${bigger.toLocaleString()} 本書，社區圖書館有 ${smaller.toLocaleString()} 本書。市立圖書館比社區圖書館多幾本？`, bigger - smaller, 'fill', [], '「比較多多少」可以用減法計算。');
  }
  const total = visitorsA + visitorsB;
  return question(`festival-total-${visitorsA}-${visitorsB}`, `週末園遊會上午有 ${visitorsA.toLocaleString()} 人、下午有 ${visitorsB.toLocaleString()} 人入場，全天共有多少人？`, total, 'choice', numericChoices(total, seed, 1000), '把上午和下午的人數相加。');
}

function buildMultiplicationQuestion(mode, seed) {
  const boxes = rand(seed, 12, 68);
  const each = rand(seed >> 3, 24, 96);
  if (mode === 'compare') {
    const packs = rand(seed >> 5, 10, 60);
    const packEach = rand(seed >> 7, 20, 90);
    const left = boxes * each;
    const right = packs * packEach;
    return question(`gift-compare-${boxes}-${each}-${packs}-${packEach}`, `美術教室準備 ${boxes} 盒色筆，每盒 ${each} 枝；自然教室準備 ${packs} 包鉛筆，每包 ${packEach} 枝。\n色筆總數 □ 鉛筆總數`, left > right ? '>' : left < right ? '<' : '=', 'compare', ['>', '<', '='], '先分別算出兩邊的總數，再比較大小。');
  }
  const total = boxes * each;
  if (mode === 'fill') {
    return question(`seat-fill-${boxes}-${each}`, `學校禮堂排了 ${boxes} 排座位，每排有 ${each} 個。全部共有幾個座位？`, total, 'fill', [], '每排一樣多，可以用「排數 × 每排數量」。');
  }
  return question(`sticker-choice-${boxes}-${each}`, `老師買了 ${boxes} 包闖關貼紙，每包有 ${each} 張。總共有多少張貼紙？`, total, 'choice', numericChoices(total, seed, each), '用包數乘以每包的張數。');
}

function buildAngleQuestion(mode, seed) {
  const angleValues = [25, 40, 55, 70, 90, 110, 125, 145, 160, 180];
  const degree = angleValues[rand(seed, 0, angleValues.length - 1)];
  const kind = degree < 90 ? '銳角' : degree === 90 ? '直角' : degree < 180 ? '鈍角' : '平角';
  if (mode === 'compare') {
    const other = angleValues[rand(seed >> 4, 0, angleValues.length - 1)];
    return question(`turn-compare-${degree}-${other}`, `小安轉動遊戲方向盤 ${degree}°，小晴轉動 ${other}°。\n小安轉動的角度 □ 小晴轉動的角度`, degree > other ? '>' : degree < other ? '<' : '=', 'compare', ['>', '<', '='], '角度的度數越大，轉動的範圍越大。');
  }
  if (mode === 'fill') {
    return question(`sign-angle-${degree}`, `公園指示牌形成一個平角，其中一邊是 ${degree}°，另一邊是多少度？`, 180 - degree, 'fill', [], '平角是 180°，用 180° 減去已知角度。');
  }
  return question(`clock-kind-${degree}`, `遊戲中的時鐘指針形成 ${degree}° 的角，這是哪一種角？`, kind, 'choice', shuffle(['銳角', '直角', '鈍角', '平角'], seed), '銳角小於 90°；直角是 90°；鈍角介於 90° 和 180°；平角是 180°。');
}

function buildDivisionQuestion(mode, seed) {
  const groups = rand(seed, 4, 32);
  const quotient = rand(seed >> 3, 8, 65);
  const remainder = rand(seed >> 5, 0, groups - 1);
  const items = groups * quotient + remainder;
  if (mode === 'compare') {
    const otherGroups = rand(seed >> 7, 4, 30);
    const otherEach = rand(seed >> 9, 8, 60);
    const otherItems = otherGroups * otherEach;
    return question(`team-compare-${items}-${groups}-${otherItems}-${otherGroups}`, `甲班把 ${items - remainder} 顆球平均放入 ${groups} 個籃子；乙班把 ${otherItems} 顆球平均放入 ${otherGroups} 個籃子。\n甲班每籃球數 □ 乙班每籃球數`, quotient > otherEach ? '>' : quotient < otherEach ? '<' : '=', 'compare', ['>', '<', '='], '先算兩班每個籃子各有幾顆，再比較。');
  }
  if (mode === 'fill') {
    return question(`picnic-rem-${items}-${groups}`, `班上有 ${items} 瓶果汁，每 ${groups} 瓶裝一箱，裝滿後還剩幾瓶？`, remainder, 'fill', [], '餘數就是分組後沒有裝滿一箱的數量，而且一定小於除數。');
  }
  return question(`book-share-${items}-${remainder}-${groups}`, `圖書館把 ${items - remainder} 本故事書平均分到 ${groups} 個班級，每班可分到幾本？`, quotient, 'choice', numericChoices(quotient, seed, 2), '用故事書總數除以班級數。');
}

function buildKilometerQuestion(mode, seed) {
  const km = rand(seed, 1, 9);
  const meters = rand(seed >> 3, 40, 950);
  const totalMeters = km * 1000 + meters;
  if (mode === 'compare') {
    const otherKm = rand(seed >> 5, 1, 9);
    const otherMeters = rand(seed >> 7, 20, 980);
    const otherTotal = otherKm * 1000 + otherMeters;
    return question(`route-compare-${totalMeters}-${otherTotal}`, `單車道甲長 ${km} 公里 ${meters} 公尺，單車道乙長 ${otherKm} 公里 ${otherMeters} 公尺。\n甲車道 □ 乙車道`, totalMeters > otherTotal ? '>' : totalMeters < otherTotal ? '<' : '=', 'compare', ['>', '<', '='], '先把兩條車道都換成公尺，再比較大小。');
  }
  if (mode === 'fill') {
    return question(`hike-fill-${km}-${meters}`, `四年級戶外教學走了 ${km} 公里又 ${meters} 公尺，總共走了多少公尺？`, totalMeters, 'fill', [], '1 公里是 1000 公尺。');
  }
  return question(`bus-choice-${km}-${meters}`, `校車從學校到博物館的路程是 ${km} 公里 ${meters} 公尺，換成公尺是多少？`, totalMeters, 'choice', numericChoices(totalMeters, seed, 100), '先把公里乘以 1000，再加上公尺數。');
}

function buildQuestion(unit, mode, seed) {
  if (unit.slug === 'large-numbers') return buildLargeNumberQuestion(mode, seed);
  if (unit.slug === 'multiplication') return buildMultiplicationQuestion(mode, seed);
  if (unit.slug === 'angles') return buildAngleQuestion(mode, seed);
  if (unit.slug === 'division') return buildDivisionQuestion(mode, seed);
  return buildKilometerQuestion(mode, seed);
}

function buildQuestions(unit) {
  const prior = new Set(getRecent(unit.slug).flat());
  const created = [];
  let seed = Date.now() % 1000000;
  let guard = 0;
  while (created.length < TOTAL && guard < 600) {
    guard += 1;
    seed = (seed * 1664525 + 1013904223) % 2147483647;
    const mode = QUESTION_MODES[created.length];
    const item = buildQuestion(unit, mode, seed);
    if (!prior.has(item.id) && !created.some((existing) => existing.id === item.id)) created.push(item);
  }
  return created;
}

function unitCard(unit) {
  return `<button class="unit-card" style="--unit-accent:${unit.accent};--unit-bg:${unit.bg}" data-unit="${unit.slug}"><span class="unit-icon" aria-hidden="true">${unit.icon}</span><div class="unit-number">${unit.no}</div><h3>${unit.title}</h3><p>${unit.summary}</p><span class="unit-cta">開始闖關 →</span></button>`;
}

function loginPanel(student) {
  if (student) {
    return `<div class="login-card logged-in-card"><div class="login-check">✓</div><p class="eyebrow">探險家報到完成</p><h2>${esc(studentLabel(student))}</h2><p>登入成功！直接從下方選擇一座關卡島，不需要再次輸入資料。</p><button class="secondary" id="changeStudent" type="button">更換學生</button></div>`;
  }
  return `<form class="login-card" id="loginForm"><h2>先報到，再出發</h2><p>只需要班級與座號，不必註冊帳號。</p><div class="field-row"><label>班級<input name="classNo" maxlength="8" required placeholder="例：四年一班或 401" /></label><label>座號<input name="studentNo" inputmode="numeric" maxlength="3" required placeholder="例：12" /></label></div><button class="primary" type="submit">登入並進入遊戲</button></form>`;
}

function renderHome() {
  state.unit = null;
  const student = state.student || getStudent();
  state.student = student;
  app.innerHTML = `<section class="hero"><div class="hero-copy"><div class="hero-orbit orbit-one">＋</div><div class="hero-orbit orbit-two">×</div><p class="eyebrow">四年級數學 × 闖關學習</p><h1>把生活中的數學，<br><span style="color:var(--teal)">玩成一場冒險。</span></h1><p>從校園園遊會、戶外教學到單車道，五座關卡島把數學放進熟悉的生活情境。</p><div class="notice">題型比例：選擇題最多、比大小次之、填空題最少；最近三次挑戰不會遇到相同題目。</div></div>${loginPanel(student)}</section><section><div class="section-heading"><div><h2>選擇一座關卡島</h2><p>${student ? '你已登入，點選任一單元即可開始' : '完成報到後即可進入所有單元'}</p></div></div><div class="units-grid">${UNITS.map(unitCard).join('')}</div></section>`;
  updatePill();

  $('#loginForm')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const classNo = String(data.get('classNo')).trim();
    const studentNo = String(data.get('studentNo')).trim();
    if (!classNo || !studentNo) return;
    setStudent({ classNo, studentNo });
    if (sessionStorage.getItem('musicPreference') === null) startMusic();
    renderHome();
  });

  $('#changeStudent')?.addEventListener('click', () => {
    sessionStorage.removeItem('student');
    state.student = null;
    renderHome();
  });

  document.querySelectorAll('[data-unit]').forEach((element) => element.addEventListener('click', () => {
    if (!state.student && !getStudent()) {
      $('#loginForm input')?.focus();
      return;
    }
    state.student = state.student || getStudent();
    startGame(element.dataset.unit);
  }));
}

async function leaderboard(unit, mount = '#leaderboard') {
  const node = $(mount);
  if (!node) return;
  let rows = [];
  try {
    const response = await fetch(`/api/scores?unit=${encodeURIComponent(unit.slug)}`);
    if (response.ok) rows = (await response.json()).scores || [];
  } catch {}
  if (!rows.length) rows = JSON.parse(sessionStorage.getItem(`scores:${unit.slug}`) || '[]');
  node.innerHTML = `<h2>🏆 前 10 名</h2><p>${unit.title}｜最高分排行榜</p>${rows.length ? `<ol class="rank-list">${rows.slice(0, 10).map((entry, index) => `<li><span class="rank">${index + 1}</span><span>${esc(entry.classNo)}・${esc(entry.studentNo)} 號</span><span class="rank-score">${entry.score} 分</span></li>`).join('')}</ol>` : '<p>目前還沒有成績，成為第一位登榜者吧！</p>'}`;
}

function startGame(slug) {
  state.unit = UNITS.find((unit) => unit.slug === slug);
  state.questions = buildQuestions(state.unit);
  remember(state.unit.slug, state.questions.map((item) => item.id));
  state.index = 0;
  state.score = 0;
  state.answered = false;
  renderGame();
}

function answerMarkup(item) {
  if (item.type === 'fill') {
    return `<form class="answer-form" id="answerForm"><input id="answer" autocomplete="off" aria-label="答案" required placeholder="輸入答案" /><button class="primary" type="submit">送出答案</button></form>`;
  }
  return `<div class="choice-grid ${item.type === 'compare' ? 'compare-grid' : ''}" id="choiceGrid">${item.choices.map((choice) => `<button class="choice-button" type="button" data-answer="${esc(choice)}">${esc(choice)}</button>`).join('')}</div>`;
}

function renderGame() {
  const unit = state.unit;
  const item = state.questions[state.index];
  const typeLabel = item.type === 'choice' ? '生活情境選擇題' : item.type === 'compare' ? '比大小挑戰' : '短答填空題';
  app.innerHTML = `<div class="game-layout" style="--unit-accent:${unit.accent}"><section class="game-card"><div class="game-head"><div><p class="eyebrow">${unit.icon} 單元 ${unit.no}｜${unit.title}</p><h1>第 ${state.index + 1} 題</h1></div><div class="progress"><span>${state.score} / 240 分</span><div class="progress-bar"><i style="width:${(state.index / TOTAL) * 100}%"></i></div></div></div><p class="question-meta">${typeLabel}｜答對 +20 分</p><p class="question">${item.prompt}</p>${answerMarkup(item)}<p class="feedback" id="feedback" aria-live="polite"></p><div class="game-actions"><button class="primary next-button" id="nextButton" type="button" hidden>${state.index === TOTAL - 1 ? '查看成績' : '下一題'}</button><button class="secondary" id="quitBtn" type="button">回到單元首頁</button></div></section><aside class="leaderboard" id="leaderboard"><p>載入排行榜中…</p></aside></div>`;
  leaderboard(unit);
  $('#answerForm')?.addEventListener('submit', (event) => {
    event.preventDefault();
    gradeAnswer($('#answer').value);
  });
  document.querySelectorAll('[data-answer]').forEach((button) => button.addEventListener('click', () => gradeAnswer(button.dataset.answer, button)));
  $('#nextButton').addEventListener('click', nextQuestion);
  $('#quitBtn').addEventListener('click', renderHome);
  $('#answer')?.focus();
}

function normalize(value) {
  return String(value).trim().replace(/,/g, '').replace(/＞/g, '>').replace(/＜/g, '<').replace(/＝/g, '=').replace(/度/g, '').replace(/°/g, '');
}

function gradeAnswer(raw, selectedButton = null) {
  if (state.answered) return;
  const item = state.questions[state.index];
  const correct = normalize(raw) === normalize(item.answer);
  state.answered = true;
  if (correct) state.score += POINTS;

  const feedback = $('#feedback');
  feedback.className = `feedback ${correct ? 'ok' : 'no'}`;
  feedback.textContent = correct ? '答對了！生活中的數學被你破解了，+20 分！' : `這題的答案是「${item.answer}」。${item.hint}`;

  document.querySelectorAll('[data-answer]').forEach((button) => {
    button.disabled = true;
    if (normalize(button.dataset.answer) === normalize(item.answer)) button.classList.add('correct-choice');
  });
  if (selectedButton && !correct) selectedButton.classList.add('wrong-choice');
  const input = $('#answer');
  if (input) input.disabled = true;
  const formButton = $('#answerForm button');
  if (formButton) formButton.hidden = true;
  $('#nextButton').hidden = false;
}

function nextQuestion() {
  if (!state.answered) return;
  if (state.index < TOTAL - 1) {
    state.index += 1;
    state.answered = false;
    renderGame();
  } else {
    finishGame();
  }
}

function mergeLocalScore(unit, score) {
  const key = `scores:${unit.slug}`;
  const rows = JSON.parse(sessionStorage.getItem(key) || '[]');
  const current = rows.find((entry) => entry.classNo === state.student.classNo && entry.studentNo === state.student.studentNo);
  if (current) current.score = Math.max(current.score, score);
  else rows.push({ classNo: state.student.classNo, studentNo: state.student.studentNo, score });
  rows.sort((first, second) => second.score - first.score);
  const top = rows.slice(0, 10);
  sessionStorage.setItem(key, JSON.stringify(top));
  return top;
}

async function finishGame() {
  const unit = state.unit;
  let rows = [];
  try {
    const response = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ unit: unit.slug, classNo: state.student.classNo, studentNo: state.student.studentNo, score: state.score })
    });
    if (response.ok) rows = (await response.json()).scores || [];
  } catch {}
  if (!rows.length) rows = mergeLocalScore(unit, state.score);

  app.innerHTML = `<div class="game-layout"><section class="game-card result"><div class="result-burst">✦</div><p class="eyebrow">${unit.icon} ${unit.title} 闖關完成</p><h1>太棒了！</h1><div class="result-score">${state.score}<small> / 240 分</small></div><p>${state.score === 240 ? '全部答對！你是生活數學探險王！' : '每次題目都會變化，再挑戰一次刷新最高分吧！'}</p><div class="result-actions"><button class="primary" id="retry">再玩一次</button><button class="secondary" id="home">選擇其他單元</button></div></section><aside class="leaderboard" id="leaderboard"></aside></div>`;
  $('#retry').onclick = () => startGame(unit.slug);
  $('#home').onclick = renderHome;
  $('#leaderboard').innerHTML = `<h2>🏆 前 10 名</h2><p>${unit.title}｜最高分排行榜</p><ol class="rank-list">${rows.map((entry, index) => `<li><span class="rank">${index + 1}</span><span>${esc(entry.classNo)}・${esc(entry.studentNo)} 號</span><span class="rank-score">${entry.score} 分</span></li>`).join('')}</ol>`;
}

function playTone(semitone) {
  if (!audioContext || audioContext.state !== 'running') return;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = 261.63 * Math.pow(2, semitone / 12);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.035, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.6);
}

function updateMusicButton() {
  const button = $('#musicToggle');
  if (!button) return;
  button.textContent = musicOn ? '♫ 音樂：開' : '♫ 音樂：關';
  button.setAttribute('aria-pressed', String(musicOn));
}

async function startMusic() {
  if (musicOn) return;
  audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
  await audioContext.resume();
  musicOn = true;
  sessionStorage.setItem('musicPreference', 'on');
  playTone(melody[musicStep % melody.length]);
  musicTimer = window.setInterval(() => {
    playTone(melody[musicStep % melody.length]);
    musicStep += 1;
  }, 650);
  updateMusicButton();
}

function stopMusic(savePreference = true) {
  musicOn = false;
  if (musicTimer) window.clearInterval(musicTimer);
  musicTimer = null;
  if (savePreference) sessionStorage.setItem('musicPreference', 'off');
  updateMusicButton();
}

function toggleMusic() {
  if (musicOn) stopMusic();
  else startMusic();
}

function route() {
  const slug = location.hash.slice(1);
  if (slug.startsWith('unit/')) {
    const unit = UNITS.find((item) => item.slug === slug.slice(5));
    if (unit && (state.student || getStudent())) return startGame(unit.slug);
  }
  renderHome();
}

$('#musicToggle').addEventListener('click', toggleMusic);
document.addEventListener('visibilitychange', () => {
  if (!audioContext || !musicOn) return;
  if (document.hidden) audioContext.suspend();
  else audioContext.resume();
});
window.addEventListener('beforeunload', () => stopMusic(false));
window.addEventListener('hashchange', route);
window.addEventListener('DOMContentLoaded', () => {
  updateMusicButton();
  route();
});
