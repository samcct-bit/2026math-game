const $ = (selector) => document.querySelector(selector);

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function playerId() {
  const key = 'math-train-player-id';
  let value = sessionStorage.getItem(key);
  if (!value) {
    value = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem(key, value);
  }
  return value;
}

function secondsRemaining(state) {
  if (!state.room?.roundDeadline) return 0;
  const deadline = Date.parse(state.room.roundDeadline);
  if (!Number.isFinite(deadline)) return 0;
  return Math.max(0, Math.ceil((deadline - (Date.now() + state.clockOffset)) / 1000));
}

function countdownText(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

async function request(method, payload = {}) {
  const options = { method, headers: { 'content-type': 'application/json' } };
  let url = '/api/rooms';
  if (method === 'GET') {
    url += `?room=${encodeURIComponent(payload.roomCode)}&playerId=${encodeURIComponent(payload.playerId)}`;
  } else options.body = JSON.stringify(payload);
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.error || (response.status === 404 ? '找不到多人房間 API，請重新部署網站後再試。' : '房間服務暫時無法使用');
    throw new Error(message);
  }
  return data.room;
}

function slotsMarkup(player, mine, state) {
  const canPlace = mine && state.room.status === 'playing' && !player.placed && secondsRemaining(state) > 0;
  return `<div class="room-player-board ${mine ? 'my-board' : ''}"><div class="room-player-label"><strong>${mine ? '你' : esc(player.name)}</strong><span>${player.placed ? '本回合已完成' : '等待放置'}${player.score !== null ? `｜${player.score} 分` : ''}</span></div><div class="train-board room-board">${player.slots.map((slot, index) => {
    if (!slot) return `<button class="train-slot empty-slot" type="button" data-room-slot="${index}" ${canPlace && (state.room.currentCard !== 'wild' || state.wildValue !== null) ? '' : 'disabled'}><span>${index + 1}</span><strong>${canPlace ? '放這裡' : '空格'}</strong></button>`;
    return `<div class="train-slot filled-slot ${slot.token === 'wild' ? 'wild-slot' : ''}"><span>${index + 1}</span><strong>${slot.token === 'wild' ? '☆' : slot.value}</strong>${slot.token === 'wild' ? `<small>= ${slot.value}</small>` : ''}</div>`;
  }).join('')}</div></div>`;
}

export function renderMathTrainRoom({ app, student, onHome }) {
  const state = { room: null, roomCode: '', message: '', wildValue: null, pollTimer: null, clockTimer: null, clockOffset: 0, timeoutRound: null, busy: false };
  const id = playerId();
  const name = `${student.classNo}｜${student.studentNo}號`;

  function stopPolling() {
    if (state.pollTimer) window.clearInterval(state.pollTimer);
    if (state.clockTimer) window.clearInterval(state.clockTimer);
    state.pollTimer = null;
    state.clockTimer = null;
  }

  function leave() {
    stopPolling();
    onHome();
  }

  function me() {
    return state.room?.players.find((item) => item.isMe);
  }

  function adoptRoom(room) {
    const previousRound = state.room?.round;
    state.room = room;
    const serverTime = Date.parse(room.serverTime);
    if (Number.isFinite(serverTime)) state.clockOffset = serverTime - Date.now();
    if (previousRound !== room.round) {
      state.wildValue = null;
      state.timeoutRound = null;
    }
  }

  function updateCountdown() {
    if (state.room?.status !== 'playing') return;
    const remaining = secondsRemaining(state);
    const countdown = $('#roomCountdown');
    if (countdown) {
      countdown.textContent = remaining > 0 ? countdownText(remaining) : '時間到';
      countdown.classList.toggle('urgent', remaining <= 10);
    }
    if (remaining > 0) return;
    document.querySelectorAll('[data-room-slot], [data-room-wild]').forEach((button) => { button.disabled = true; });
    if (state.timeoutRound !== state.room.round) {
      state.timeoutRound = state.room.round;
      sync();
    }
  }

  async function sync() {
    if (!state.roomCode || state.busy) return;
    try {
      const room = await request('GET', { roomCode: state.roomCode, playerId: id });
      adoptRoom(room);
      if (room.status === 'finished') stopPolling();
      render();
    } catch (caught) {
      state.message = caught.message;
      render();
    }
  }

  function beginPolling() {
    stopPolling();
    state.pollTimer = window.setInterval(sync, 2000);
    state.clockTimer = window.setInterval(updateCountdown, 250);
  }

  async function act(action, extra = {}) {
    state.busy = true;
    try {
      adoptRoom(await request('POST', { action, roomCode: state.roomCode, playerId: id, playerName: name, ...extra }));
      state.message = '';
      if (state.room.status === 'finished') stopPolling();
    } catch (caught) {
      state.message = caught.message;
    } finally {
      state.busy = false;
      render();
    }
  }

  async function create() {
    state.busy = true;
    try {
      adoptRoom(await request('POST', { action: 'create', playerId: id, playerName: name }));
      state.roomCode = state.room.roomCode;
      state.message = '房間已建立，把房間代碼給其他玩家吧！';
      beginPolling();
    } catch (caught) { state.message = caught.message; }
    finally { state.busy = false; render(); }
  }

  async function join(code) {
    const roomCode = String(code || '').trim().toUpperCase();
    if (!/^[A-HJ-NP-Z2-9]{5}$/.test(roomCode)) { state.message = '請輸入正確的 5 碼房間代碼'; render(); return; }
    state.busy = true;
    try {
      adoptRoom(await request('POST', { action: 'join', roomCode, playerId: id, playerName: name }));
      state.roomCode = state.room.roomCode;
      state.message = '已加入房間，請按下準備。';
      beginPolling();
    } catch (caught) { state.message = caught.message; }
    finally { state.busy = false; render(); }
  }

  async function place(index) {
    if (!state.room || state.busy || secondsRemaining(state) <= 0) return;
    await act('place', { slotIndex: index, wildValue: state.wildValue, round: state.room.round });
    state.wildValue = null;
  }

  async function finishScore() {
    const mine = me();
    if (!mine || mine.score === null || state.scoreSent) return;
    state.scoreSent = true;
    try {
      await fetch('/api/scores', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ unit: 'math-train', classNo: student.classNo, studentNo: student.studentNo, score: mine.score }) });
    } catch {}
  }

  function renderLobby() {
    app.innerHTML = `<div class="room-shell"><section class="game-card room-lobby"><p class="eyebrow">🚂 數學火車｜多人模式</p><h1>建立即時房間</h1><p class="room-lead">系統會抽出相同的數字，所有玩家各自放入自己的火車；全員完成或 90 秒倒數結束後，系統會進入下一回合。</p><div class="room-actions"><button class="primary" id="createRoom" type="button" ${state.busy ? 'disabled' : ''}>建立新房間</button><form id="joinRoomForm"><label>加入房間<input name="roomCode" maxlength="5" minlength="5" pattern="[A-HJ-NP-Z2-9]{5}" autocomplete="off" autocapitalize="characters" placeholder="輸入 5 碼代碼" required /></label><button class="secondary" type="submit" ${state.busy ? 'disabled' : ''}>加入房間</button></form></div>${state.message ? `<p class="room-message">${esc(state.message)}</p>` : ''}<div class="room-rules"><strong>多人規則</strong><span>2～30 人｜所有玩家準備後，由房主控制開始</span><span>每回合 90 秒｜未完成的玩家時間到會自動跳過</span><span>20 回合｜每位玩家各自計算列車分數</span></div><button class="secondary room-back" id="roomBack" type="button">回到首頁</button></section></div>`;
    $('#createRoom').onclick = create;
    $('#joinRoomForm').onsubmit = (event) => { event.preventDefault(); join(new FormData(event.currentTarget).get('roomCode')); };
    $('#roomBack').onclick = leave;
  }

  function renderWaiting() {
    const mine = me();
    const allReady = state.room.players.length >= 2 && state.room.players.every((item) => item.ready);
    const capacity = state.room.capacity || 30;
    app.innerHTML = `<div class="room-shell"><section class="game-card room-lobby"><div class="room-title-row"><div><p class="eyebrow">🚂 房間 ${esc(state.room.roomCode)}</p><h1>等待玩家加入</h1><span class="room-count" aria-label="房間目前人數">${state.room.players.length} / ${capacity} 人</span></div><button class="secondary" id="roomLeave" type="button">離開房間</button></div><div class="room-code">${esc(state.room.roomCode)}<small>分享這組代碼給其他玩家</small></div><div class="room-players">${state.room.players.map((item) => `<div class="room-player"><span>${item.isHost ? '👑' : '🎒'}</span><strong>${item.isMe ? '你' : esc(item.name)}</strong><small>${item.ready ? '已準備' : '尚未準備'}</small></div>`).join('')}</div><div class="room-actions"><button class="primary" id="readyRoom" type="button" ${state.busy ? 'disabled' : ''}>${mine?.ready ? '取消準備' : '準備完成'}</button>${state.room.isHost ? `<button class="secondary" id="startRoom" type="button" ${allReady && !state.busy ? '' : 'disabled'}>由房主開始遊戲</button>` : '<p class="room-message">等待房主開始遊戲</p>'}</div>${state.message ? `<p class="room-message">${esc(state.message)}</p>` : ''}<p class="room-tip">至少 2 位玩家且全部準備完成後，由房主按下開始；房間上限 ${capacity} 人。</p></section></div>`;
    $('#roomLeave').onclick = leave;
    $('#readyRoom').onclick = () => act('ready', { ready: !mine?.ready });
    $('#startRoom')?.addEventListener('click', () => act('start'));
  }

  function renderPlaying() {
    const mine = me();
    const waiting = mine?.placed;
    const card = state.room.currentCard === 'wild' ? '☆' : state.room.currentCard;
    const remaining = secondsRemaining(state);
    if (state.room.status === 'finished') return renderFinished();
    app.innerHTML = `<div class="game-layout room-layout" style="--unit-accent:#c2410c"><section class="game-card train-game"><div class="game-head"><div><p class="eyebrow">🚂 房間 ${esc(state.room.roomCode)}｜多人對戰</p><h1>第 ${state.room.round} / 20 回合</h1></div><div class="room-round-meta"><div id="roomCountdown" class="room-countdown ${remaining <= 10 ? 'urgent' : ''}" aria-live="polite">${remaining > 0 ? countdownText(remaining) : '時間到'}</div><div class="progress"><span>房間 ${state.room.players.length} / ${state.room.capacity || 30} 人</span><div class="progress-bar"><i style="width:${(state.room.round / 20) * 100}%;background:#c2410c"></i></div></div></div></div><div class="train-status"><div class="draw-card ${card === '☆' ? 'wild-draw' : ''}"><span>${card}</span><small>系統抽牌</small></div><div><strong>${remaining <= 0 ? '本回合時間到，正在自動跳過' : waiting ? '你已完成本回合' : card === '☆' && state.wildValue === null ? '先選擇萬用牌代表的數字' : '請在自己的火車選一個空車廂'}</strong><small>${waiting ? '等待其他玩家完成或倒數結束後進入下一回合' : '90 秒內完成放置；超時未完成會自動跳過'}</small></div></div>${card === '☆' && !waiting && remaining > 0 ? `<div class="wild-picker"><p>萬用牌代表：</p><div>${Array.from({ length: 30 }, (_, index) => `<button type="button" class="wild-number ${state.wildValue === index + 1 ? 'selected' : ''}" data-room-wild="${index + 1}">${index + 1}</button>`).join('')}</div></div>` : ''}<div class="room-boards">${state.room.players.map((item) => slotsMarkup(item, item.isMe, state)).join('')}</div><div class="game-actions"><button class="secondary" id="roomLeave" type="button">離開房間</button></div></section><aside class="leaderboard"><h2>多人規則</h2><p>全員完成放置或 90 秒倒數結束後，系統會抽下一張牌。</p><p>房間代碼：${esc(state.room.roomCode)}</p></aside></div>`;
    document.querySelectorAll('[data-room-slot]').forEach((button) => button.onclick = () => place(Number(button.dataset.roomSlot)));
    document.querySelectorAll('[data-room-wild]').forEach((button) => button.onclick = () => { state.wildValue = Number(button.dataset.roomWild); render(); });
    $('#roomLeave').onclick = leave;
  }

  function renderFinished() {
    const mine = me();
    const ranking = [...state.room.players].sort((first, second) => second.score - first.score);
    app.innerHTML = `<div class="game-layout room-layout"><section class="game-card train-result"><div class="result-burst">🏁</div><p class="eyebrow">🚂 多人房間完成</p><h1>火車抵達終點！</h1><div class="result-score">${mine?.score || 0}<small> 分</small></div><p>你的房間排名：第 ${ranking.findIndex((item) => item.isMe) + 1} 名，共 ${ranking.length} 人。</p><ol class="room-ranking">${ranking.map((item, index) => `<li><span>${index + 1}</span><strong>${item.isMe ? '你' : esc(item.name)}</strong><b>${item.score} 分</b></li>`).join('')}</ol><div class="result-actions"><button class="primary" id="roomAgain" type="button">再開一間</button><button class="secondary" id="roomHome" type="button">回到首頁</button></div></section><aside class="leaderboard"><h2>成績已送出</h2><p>你的分數已送至數學火車排行榜。</p></aside></div>`;
    finishScore();
    $('#roomAgain').onclick = renderLobby;
    $('#roomHome').onclick = leave;
  }

  function render() {
    if (!state.room) return renderLobby();
    if (state.room.status === 'waiting') return renderWaiting();
    if (state.room.status === 'finished') return renderFinished();
    renderPlaying();
  }

  render();
}
