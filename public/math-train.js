const TRAIN_UNIT = {
  slug: 'math-train',
  title: '數學火車',
  icon: '🚂',
  maxScore: 300
};

const SCORE_BY_LENGTH = [0, 0, 1, 3, 5, 7, 9, 11, 15, 20, 25, 30, 35, 40, 50, 60, 70, 85, 100, 150, 300];
const $ = (selector) => document.querySelector(selector);

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function makeDeck() {
  return [...Array.from({ length: 30 }, (_, index) => index + 1), ...Array.from({ length: 9 }, (_, index) => index + 11), 'wild'];
}

function shuffle(items) {
  const list = [...items];
  for (let index = list.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [list[index], list[target]] = [list[target], list[index]];
  }
  return list;
}

function scoreTrains(slots) {
  const trains = [];
  let current = [];
  slots.forEach((slot, index) => {
    const value = slot.value;
    if (current.length && value < current[current.length - 1].value) {
      trains.push(current);
      current = [];
    }
    current.push({ ...slot, index });
  });
  if (current.length) trains.push(current);
  return {
    trains,
    total: trains.reduce((sum, train) => sum + SCORE_BY_LENGTH[train.length], 0)
  };
}

function localScores(student, score) {
  const key = 'scores:math-train';
  let rows = [];
  try { rows = JSON.parse(sessionStorage.getItem(key) || '[]'); } catch { rows = []; }
  const current = rows.find((entry) => entry.classNo === student.classNo && entry.studentNo === student.studentNo);
  if (current) current.score = Math.max(current.score, score);
  else rows.push({ classNo: student.classNo, studentNo: student.studentNo, score });
  rows.sort((first, second) => second.score - first.score);
  rows = rows.slice(0, 10);
  sessionStorage.setItem(key, JSON.stringify(rows));
  return rows;
}

async function fetchScores() {
  try {
    const response = await fetch('/api/scores?unit=math-train');
    if (response.ok) {
      const data = await response.json();
      if (data.scores?.length) return data.scores;
    }
  } catch {}
  try { return JSON.parse(sessionStorage.getItem('scores:math-train') || '[]'); } catch { return []; }
}

async function submitScore(student, score) {
  try {
    const response = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ unit: TRAIN_UNIT.slug, classNo: student.classNo, studentNo: student.studentNo, score })
    });
    if (response.ok) {
      const data = await response.json();
      if (data.scores?.length) return data.scores;
    }
  } catch {}
  return localScores(student, score);
}

function leaderboardMarkup(rows) {
  if (!rows.length) return '<p>目前還沒有成績，成為第一位登榜者吧！</p>';
  return `<ol class="rank-list">${rows.slice(0, 10).map((entry, index) => `<li><span class="rank">${index + 1}</span><span>${esc(entry.classNo)}・${esc(entry.studentNo)} 號</span><span class="rank-score">${entry.score} 分</span></li>`).join('')}</ol>`;
}

function rulesMarkup() {
  const scores = SCORE_BY_LENGTH.slice(1).map((score, index) => `<span>${index + 1}節：${score}分</span>`).join('');
  return `<details class="train-rules"><summary>查看遊戲規則與計分表</summary><div class="rules-copy"><p>每局 20 回合。系統每回合抽出一個方塊，你必須把它放入尚未填寫的任一車廂，放置後不能更改。</p><p>由左至右數字維持小到大或相等，就會形成同一列車；數字變小時，列車在此處中斷。「☆」可以代表 1～30 任一數字，選定後就會鎖定。</p><div class="score-table">${scores}</div></div></details>`;
}

function slotMarkup(slot, index, state) {
  const disabled = Boolean(slot) || state.finished || (state.card === 'wild' && state.wildValue === null);
  if (!slot) return `<button class="train-slot empty-slot" type="button" data-slot="${index}" ${disabled ? 'disabled' : ''}><span>${index + 1}</span><strong>放這裡</strong></button>`;
  return `<div class="train-slot filled-slot ${slot.token === 'wild' ? 'wild-slot' : ''}" aria-label="第 ${index + 1} 節，${slot.token === 'wild' ? `萬用牌代表 ${slot.value}` : slot.value}"><span>${index + 1}</span><strong>${slot.token === 'wild' ? '☆' : slot.value}</strong>${slot.token === 'wild' ? `<small>= ${slot.value}</small>` : ''}</div>`;
}

function cardMarkup(card, wildValue) {
  if (card === 'wild') return `<div class="draw-card wild-draw"><span>☆</span><small>${wildValue === null ? '萬用牌' : `代表 ${wildValue}`}</small></div>`;
  return `<div class="draw-card"><span>${card}</span><small>本回合抽到</small></div>`;
}

function renderLeaderboard(node, rows) {
  if (node) node.innerHTML = `<h2>🏆 前 10 名</h2><p>數學火車｜最高分排行榜</p>${leaderboardMarkup(rows)}`;
}

export function renderMathTrain({ app, student, onHome, onRoom }) {
  const state = {
    deck: shuffle(makeDeck()),
    round: 0,
    card: null,
    wildValue: null,
    slots: Array(20).fill(null),
    finished: false,
    score: 0,
    trains: []
  };

  function home() {
    onHome();
  }

  function drawNext() {
    if (state.round >= 20) return finish();
    state.card = state.deck[state.round];
    state.round += 1;
    state.wildValue = null;
    render();
  }

  function place(index) {
    if (state.finished || state.slots[index]) return;
    const isWild = state.card === 'wild';
    const value = isWild ? state.wildValue : state.card;
    if (value === null) return;
    state.slots[index] = { token: isWild ? 'wild' : 'number', value };
    if (state.round >= 20) finish();
    else drawNext();
  }

  function chooseWild(value) {
    state.wildValue = value;
    render();
  }

  async function finish() {
    if (state.finished) return;
    state.finished = true;
    const result = scoreTrains(state.slots);
    state.score = result.total;
    state.trains = result.trains;
    app.innerHTML = `<div class="game-layout" style="--unit-accent:#c2410c"><section class="game-card train-result"><div class="result-burst">🚂</div><p class="eyebrow">數學火車｜完成</p><h1>火車抵達終點！</h1><div class="result-score">${state.score}<small> / 300 分</small></div><p>你組成了 ${state.trains.filter((train) => train.length > 1).length} 列有效火車，最長的一列有 ${Math.max(...state.trains.map((train) => train.length))} 節。</p><div class="train-result-board">${state.slots.map((slot, index) => slotMarkup(slot, index, state)).join('')}</div><div class="train-breakdown"><h2>列車分數</h2>${state.trains.map((train) => `<span>${train.length} 節：${SCORE_BY_LENGTH[train.length]} 分</span>`).join('')}</div><div class="result-actions"><button class="primary" id="trainRetry" type="button">再玩一次</button><button class="secondary" id="trainHome" type="button">回到首頁</button></div></section><aside class="leaderboard" id="trainLeaderboard"><p>儲存成績中…</p></aside></div>`;
    const rows = await submitScore(student, state.score);
    renderLeaderboard($('#trainLeaderboard'), rows);
    $('#trainRetry').onclick = () => renderMathTrain({ app, student, onHome, onRoom });
    $('#trainHome').onclick = home;
  }

  function render() {
    const readyForSlot = state.card !== 'wild' || state.wildValue !== null;
    const instruction = state.card === 'wild' && state.wildValue === null
      ? '先選擇「☆」要代表的數字，再選擇車廂位置。'
      : '請點選一個空車廂放入本回合的數字。';
    app.innerHTML = `<div class="game-layout" style="--unit-accent:#c2410c"><section class="game-card train-game"><div class="game-head"><div><p class="eyebrow">🚂 桌遊模式｜數學火車</p><h1>第 ${state.round} / 20 回合</h1></div><div class="progress"><span><strong>${state.score}</strong> / 300 分</span><div class="progress-bar"><i style="width:${(state.round / 20) * 100}%;background:#c2410c"></i></div></div></div><div class="train-status"><div>${cardMarkup(state.card, state.wildValue)}</div><div><strong>${instruction}</strong><small>剩餘 ${20 - state.round} 回合｜已放置 ${state.slots.filter(Boolean).length} / 20 格</small></div></div>${state.card === 'wild' ? `<div class="wild-picker"><p>萬用牌代表：</p><div>${Array.from({ length: 30 }, (_, index) => `<button type="button" class="wild-number ${state.wildValue === index + 1 ? 'selected' : ''}" data-wild="${index + 1}">${index + 1}</button>`).join('')}</div></div>` : ''}<div class="train-board" aria-label="20 節火車車廂">${state.slots.map((slot, index) => slotMarkup(slot, index, state)).join('')}</div>${readyForSlot ? '<p class="train-tip">小提醒：數字相等也能接在同一列火車中。</p>' : ''}${rulesMarkup()}<div class="game-actions"><button class="secondary" id="trainQuit" type="button">回到首頁</button></div></section><aside class="leaderboard" id="trainLeaderboard"><p>載入排行榜中…</p></aside></div>`;
    if (onRoom) {
      const roomButton = document.createElement('button');
      roomButton.className = 'secondary';
      roomButton.type = 'button';
      roomButton.textContent = '多人即時房間';
      roomButton.onclick = onRoom;
      $('#trainQuit').before(roomButton);
    }
    document.querySelectorAll('[data-slot]').forEach((button) => button.addEventListener('click', () => place(Number(button.dataset.slot))));
    document.querySelectorAll('[data-wild]').forEach((button) => button.addEventListener('click', () => chooseWild(Number(button.dataset.wild))));
    $('#trainQuit').onclick = home;
    fetchScores().then((rows) => renderLeaderboard($('#trainLeaderboard'), rows));
  }

  drawNext();
}
