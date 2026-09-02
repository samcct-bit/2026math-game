import { sql } from '@vercel/postgres';

const ROOM_LIMIT = 30;
const ROUND_LIMIT = 20;
const ROUND_DURATION_MS = 90 * 1000;
const SCORE_BY_LENGTH = [0, 0, 1, 3, 5, 7, 9, 11, 15, 20, 25, 30, 35, 40, 50, 60, 70, 85, 100, 150, 300];
let tableReady;

async function ensureTable() {
  if (!tableReady) tableReady = (async () => {
    await sql`CREATE TABLE IF NOT EXISTS math_train_rooms (
    room_code VARCHAR(8) PRIMARY KEY,
    host_id VARCHAR(80) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'waiting',
    deck JSONB NOT NULL,
    round INTEGER NOT NULL DEFAULT 0,
    current_card VARCHAR(8),
    round_deadline TIMESTAMPTZ,
    placements JSONB NOT NULL DEFAULT '{}'::jsonb,
    players JSONB NOT NULL DEFAULT '[]'::jsonb,
    version INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
    await sql`ALTER TABLE math_train_rooms ADD COLUMN IF NOT EXISTS round_deadline TIMESTAMPTZ`;
  })().catch((caught) => {
    tableReady = null;
    throw caught;
  });
  return tableReady;
}

function makeDeck() {
  const deck = [...Array.from({ length: 30 }, (_, index) => index + 1), ...Array.from({ length: 9 }, (_, index) => index + 11), 'wild'];
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[target]] = [deck[target], deck[index]];
  }
  return deck;
}

function roomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 5 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
}

function clean(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength);
}

function player(id, name) {
  const cleanId = clean(id, 80);
  const cleanName = clean(name, 40);
  if (!cleanId) throw new Error('缺少玩家識別資料，請重新整理後再試');
  if (!cleanName) throw new Error('缺少玩家名稱');
  return { id: cleanId, name: cleanName, ready: false, placed: false, slots: Array(20).fill(null), score: null };
}

function validPlayerId(value) {
  const id = clean(value, 80);
  if (!id) throw new Error('缺少玩家識別資料，請重新整理後再試');
  return id;
}

function validRoomCode(value) {
  const code = clean(value, 8).toUpperCase();
  if (!/^[A-HJ-NP-Z2-9]{5}$/.test(code)) throw new Error('房間代碼格式不正確');
  return code;
}

function parseRoom(row) {
  if (!row) return null;
  return {
    ...row,
    deck: typeof row.deck === 'string' ? JSON.parse(row.deck) : row.deck,
    placements: typeof row.placements === 'string' ? JSON.parse(row.placements) : row.placements,
    players: typeof row.players === 'string' ? JSON.parse(row.players) : row.players
  };
}

function scorePlayer(slots) {
  const trains = [];
  let current = [];
  slots.forEach((slot) => {
    if (!slot) {
      if (current.length) trains.push(current);
      current = [];
      return;
    }
    if (current.length && slot.value < current[current.length - 1].value) {
      trains.push(current);
      current = [];
    }
    current.push(slot);
  });
  if (current.length) trains.push(current);
  return trains.reduce((total, train) => total + SCORE_BY_LENGTH[train.length], 0);
}

function publicRoom(room, viewerId) {
  const id = validPlayerId(viewerId);
  if (!room.players.some((item) => item.id === id)) throw new Error('你不在此房間');
  return {
    roomCode: room.room_code,
    isHost: room.host_id === id,
    status: room.status,
    round: room.round,
    currentCard: room.current_card == null ? null : room.current_card === 'wild' ? 'wild' : Number(room.current_card),
    roundDeadline: room.round_deadline ? new Date(room.round_deadline).toISOString() : null,
    roundDurationSeconds: ROUND_DURATION_MS / 1000,
    placedCount: Object.keys(room.placements || {}).length,
    players: room.players.map((item) => ({
      name: item.name,
      ready: item.ready,
      placed: item.placed,
      slots: item.slots,
      score: item.score,
      isHost: item.id === room.host_id,
      isMe: item.id === id
    })),
    playerCount: room.players.length,
    capacity: ROOM_LIMIT,
    version: room.version,
    serverTime: new Date().toISOString()
  };
}

async function getRoom(code) {
  const result = await sql`SELECT * FROM math_train_rooms WHERE room_code = ${code}`;
  return parseRoom(result.rows[0]);
}

async function saveRoom(room, expectedVersion) {
  const result = await sql`UPDATE math_train_rooms SET status = ${room.status}, round = ${room.round}, current_card = ${room.current_card}, round_deadline = ${room.round_deadline}, placements = ${JSON.stringify(room.placements)}::jsonb, players = ${JSON.stringify(room.players)}::jsonb, version = version + 1, updated_at = NOW() WHERE room_code = ${room.room_code} AND version = ${expectedVersion}`;
  return result.rowCount === 1;
}

function error(res, status, message) {
  return res.status(status).json({ error: message });
}

async function createRoom({ playerId, playerName }) {
  const code = roomCode();
  const host = player(playerId, playerName);
  const deck = makeDeck();
  await sql`INSERT INTO math_train_rooms (room_code, host_id, deck, players) VALUES (${code}, ${host.id}, ${JSON.stringify(deck)}::jsonb, ${JSON.stringify([host])}::jsonb)`;
  return getRoom(code);
}

async function joinRoom(room, { playerId, playerName }) {
  if (room.status !== 'waiting') throw new Error('遊戲已經開始，無法加入');
  const incoming = player(playerId, playerName);
  if (room.players.some((item) => item.id === incoming.id)) return room;
  if (room.players.length >= ROOM_LIMIT) throw new Error(`房間已額滿（上限 ${ROOM_LIMIT} 人）`);
  const expectedVersion = room.version;
  room.players.push(incoming);
  if (!await saveRoom(room, expectedVersion)) throw new Error('房間剛有更新，請重新加入');
  return getRoom(room.room_code);
}

async function updateReady(room, { playerId, ready }) {
  const item = room.players.find((entry) => entry.id === validPlayerId(playerId));
  if (!item) throw new Error('你不在此房間');
  if (room.status !== 'waiting') throw new Error('遊戲已開始');
  if (typeof ready !== 'boolean') throw new Error('準備狀態格式不正確');
  item.ready = ready;
  if (!await saveRoom(room, room.version)) throw new Error('房間剛有更新，請再試一次');
  return getRoom(room.room_code);
}

async function startRoom(room, playerId) {
  if (room.status !== 'waiting') throw new Error('遊戲已經開始');
  if (room.host_id !== validPlayerId(playerId)) throw new Error('只有房主可以開始遊戲');
  if (room.players.length < 2) throw new Error('至少需要 2 位玩家');
  if (room.players.length > ROOM_LIMIT) throw new Error(`房間人數不可超過 ${ROOM_LIMIT} 人`);
  if (!room.players.every((item) => item.ready)) throw new Error('請等所有玩家準備完成');
  room.status = 'playing';
  room.round = 1;
  room.current_card = room.deck[0];
  room.round_deadline = new Date(Date.now() + ROUND_DURATION_MS);
  room.placements = {};
  room.players.forEach((item) => { item.placed = false; });
  if (!await saveRoom(room, room.version)) throw new Error('房間剛有更新，請再試一次');
  return getRoom(room.room_code);
}

function advanceRound(room, nextDeadline = new Date(Date.now() + ROUND_DURATION_MS)) {
  if (room.round >= ROUND_LIMIT) {
    room.status = 'finished';
    room.current_card = null;
    room.round_deadline = null;
    room.placements = {};
    room.players.forEach((entry) => {
      entry.placed = false;
      entry.score = scorePlayer(entry.slots);
    });
    return;
  }
  room.round += 1;
  room.current_card = room.deck[room.round - 1];
  room.round_deadline = nextDeadline;
  room.placements = {};
  room.players.forEach((entry) => { entry.placed = false; });
}

async function refreshExpiredRoom(initialRoom) {
  let room = initialRoom;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (room.status !== 'playing') return room;
    const expectedVersion = room.version;
    let deadline = room.round_deadline ? new Date(room.round_deadline).getTime() : 0;
    const now = Date.now();
    let changed = false;

    if (!Number.isFinite(deadline) || deadline <= 0) {
      deadline = now + ROUND_DURATION_MS;
      room.round_deadline = new Date(deadline);
      changed = true;
    }

    while (room.status === 'playing' && deadline <= now) {
      deadline += ROUND_DURATION_MS;
      advanceRound(room, new Date(deadline));
      changed = true;
    }

    if (!changed) return room;
    if (await saveRoom(room, expectedVersion)) return getRoom(room.room_code);
    room = await getRoom(room.room_code);
    if (!room) return null;
  }
  return getRoom(initialRoom.room_code);
}

async function placeCard(room, { playerId, slotIndex, wildValue, round }) {
  const id = validPlayerId(playerId);
  const item = room.players.find((entry) => entry.id === id);
  const index = Number(slotIndex);
  if (room.status !== 'playing') throw new Error('目前不是放牌時間');
  if (Number(round) !== room.round) throw new Error('本回合已結束，請依照最新題目作答');
  if (!room.round_deadline || new Date(room.round_deadline).getTime() <= Date.now()) throw new Error('本回合時間已到，系統正在跳過');
  if (!item) throw new Error('你不在此房間');
  if (room.placements[id]) throw new Error('你已完成本回合，請等待其他玩家');
  if (!Number.isInteger(index) || index < 0 || index >= 20 || item.slots[index]) throw new Error('請選擇一個空車廂');
  const isWild = room.current_card === 'wild';
  const value = isWild ? Number(wildValue) : Number(room.current_card);
  if (!Number.isInteger(value) || value < 1 || value > 30) throw new Error('萬用牌數字必須介於 1 到 30');
  item.slots[index] = { token: isWild ? 'wild' : 'number', value };
  item.placed = true;
  room.placements[id] = { slotIndex: index, wildValue: isWild ? value : null };
  if (Object.keys(room.placements).length === room.players.length) {
    advanceRound(room);
  }
  if (!await saveRoom(room, room.version)) throw new Error('房間剛有更新，請重新送出');
  return getRoom(room.room_code);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.POSTGRES_URL && !process.env.POSTGRES_PRISMA_URL) return error(res, 503, '多人房間需要設定資料庫');
  try {
    await ensureTable();
    if (req.method === 'GET') {
      const code = validRoomCode(req.query.room);
      let room = await getRoom(code);
      if (!room) return error(res, 404, '找不到這個房間');
      room = await refreshExpiredRoom(room);
      return res.status(200).json({ room: publicRoom(room, req.query.playerId) });
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return error(res, 405, '不支援的方法');
    }
    const body = req.body || {};
    const action = clean(body.action, 16);
    if (action === 'create') return res.status(201).json({ room: publicRoom(await createRoom(body), body.playerId) });
    const code = validRoomCode(body.roomCode);
    let room = await getRoom(code);
    if (!room) return error(res, 404, '找不到這個房間');
    room = await refreshExpiredRoom(room);
    if (action === 'join') return res.status(200).json({ room: publicRoom(await joinRoom(room, body), body.playerId) });
    if (action === 'ready') return res.status(200).json({ room: publicRoom(await updateReady(room, body), body.playerId) });
    if (action === 'start') return res.status(200).json({ room: publicRoom(await startRoom(room, body.playerId), body.playerId) });
    if (action === 'place') return res.status(200).json({ room: publicRoom(await placeCard(room, body), body.playerId) });
    return error(res, 400, '未知的房間操作');
  } catch (caught) {
    console.error(caught);
    return error(res, 400, caught.message || '房間操作失敗');
  }
}
