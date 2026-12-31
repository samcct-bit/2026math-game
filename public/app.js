import { renderMathTrain } from './math-train.js';
import { renderMathTrainRoom } from './math-train-room.js';
import { buildTriangleRound, normalizeTriangleAnswer } from './triangle-questions.js';
import { congruencePair } from './triangle-congruence.js';

import { format } from './fraction-format.js';
import { NEW_UNITS, buildNewRound, normalizeNewAnswer } from './grade4-questions.js';
import { chartMarkup } from './grade4-charts.js';

const rounds = new Map([
  ['triangles', { build: buildTriangleRound, normalize: normalizeTriangleAnswer }],
  ['fractions', { build: prior => buildNewRound('fractions', prior), normalize: normalizeNewAnswer }],
  ...NEW_UNITS.map(unit => [unit.slug, { build: prior => buildNewRound(unit.slug, prior), normalize: normalizeNewAnswer }])
]);

const UNITS = [
  { slug: 'large-numbers', no: 1, icon: '🏙️', title: '一億以內的數', summary: '位值、讀寫大數、大小比較與大數加減', accent: '#0f766e', bg: '#e6faf6' },
  { slug: 'multiplication', no: 2, icon: '🎁', title: '整數的乘法', summary: '四位數、二位數與三四位數乘法', accent: '#2563eb', bg: '#eaf2ff' },
  { slug: 'angles', no: 3, icon: '🧭', title: '角度', summary: '量角器讀寫、角的分類與旋轉角', accent: '#7c3aed', bg: '#f3eaff' },
  { slug: 'division', no: 4, icon: '🧺', title: '整數的除法', summary: '估商、二位數除法與餘數驗算', accent: '#ea580c', bg: '#fff0e5' },
  { slug: 'kilometers', no: 5, icon: '🚲', title: '公里', summary: '公里、公尺、公分換算與長度計算', accent: '#d97706', bg: '#fff5dc' },
  NEW_UNITS.find(u=>u.slug==='review-one'),
  { slug: 'triangles', no: 6, icon: '🔺', title: '認識三角形', summary: '扣條圍合、依邊和角分類、比較三角形', accent: '#be4b5d', bg: '#fff0f1' },
  NEW_UNITS.find(u=>u.slug==='decimals'),
  NEW_UNITS.find(u=>u.slug==='operations'),
  { slug: 'fractions', no: 9, icon: '🍕', title: '分數', summary: '真、假、帶分數，互換比大小、同分母加減與整數倍', accent: '#167166', bg: '#e4f5ed' },
  NEW_UNITS.find(u=>u.slug==='statistics'),
  NEW_UNITS.find(u=>u.slug==='review-two')
];

const TOTAL = 12;
const POINTS = 20;
const RECENT_ROUNDS = 3;
const QUESTION_MODES = ['choice', 'choice', 'compare', 'choice', 'fill', 'choice', 'compare', 'choice', 'choice', 'compare', 'choice', 'fill'];
const $ = (selector) => document.querySelector(selector);
const app = $('#app');

// 由固定根節點接收動態按鈕事件，避免重新渲染後事件遺失。
app.addEventListener('click', (event) => {
  const nextButton = event.target.closest?.('#nextButton');
  if (!nextButton) return;
  event.preventDefault();
  nextQuestion();
});
const state = { student: null, unit: null, questions: [], index: 0, score: 0, questionPoints: POINTS, wrongAttempts: 0, answered: false };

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

function symbol(left, right) {
  return left > right ? '>' : left < right ? '<' : '=';
}

function buildLargeNumberQuestion(mode, seed, variant) {
  const first = rand(seed, 120000, 9800000);
  const second = rand(seed >> 3, 110000, 8900000);
  if (mode === 'compare') {
    const scenes = [
      [`兩座城市舉辦燈會，星光市有 ${first.toLocaleString()} 人次，彩虹市有 ${second.toLocaleString()} 人次。\n星光市 □ 彩虹市`, '先比較位數；位數相同時，再從最高位開始比較。'],
      [`兩部科學影片的觀看次數分別是 ${first.toLocaleString()} 次和 ${second.toLocaleString()} 次。\n第一部 □ 第二部`, '把兩個數由最高位開始逐位比較。'],
      [`兩個公益活動分別募集 ${first.toLocaleString()} 元和 ${second.toLocaleString()} 元。\n第一個活動 □ 第二個活動`, '先觀察兩個金額各有幾位數。']
    ];
    const scene = scenes[variant % scenes.length];
    return question(`large-compare-${variant}-${first}-${second}`, scene[0], symbol(first, second), 'compare', ['>', '<', '='], scene[1]);
  }
  if (mode === 'fill') {
    if (variant % 2 === 0) {
      const bigger = Math.max(first, second);
      const smaller = Math.min(first, second);
      return question(`library-diff-${variant}-${bigger}-${smaller}`, `市立圖書館有 ${bigger.toLocaleString()} 本書，社區圖書館有 ${smaller.toLocaleString()} 本書。市立圖書館多幾本？`, bigger - smaller, 'fill', [], '「多多少」可以用較大的數減去較小的數。');
    }
    return question(`traffic-total-${variant}-${first}-${second}`, `國道上午有 ${first.toLocaleString()} 輛車通過，下午有 ${second.toLocaleString()} 輛。這一天共有幾輛？`, first + second, 'fill', [], '把上午與下午的數量合起來。');
  }

  const choiceVariant = variant % 7;
  if (choiceVariant === 0) {
    const answer = first + second;
    return question(`festival-total-${variant}-${first}-${second}`, `週末園遊會上午有 ${first.toLocaleString()} 人、下午有 ${second.toLocaleString()} 人，全天共有多少人？`, answer, 'choice', numericChoices(answer, seed, 1000), '題目問「共有」，想想要把兩個時段合起來還是分開。');
  }
  if (choiceVariant === 1) {
    const bigger = Math.max(first, second), smaller = Math.min(first, second), answer = bigger - smaller;
    return question(`museum-diff-${variant}-${bigger}-${smaller}`, `自然博物館今年有 ${bigger.toLocaleString()} 人參觀，去年有 ${smaller.toLocaleString()} 人。今年比去年多多少人？`, answer, 'choice', numericChoices(answer, seed, 1000), '找出代表今年與去年的兩個數，再判斷「多多少」的運算。');
  }
  if (choiceVariant === 2) {
    const digit = rand(seed >> 5, 2, 9), place = 100000, number = rand(seed >> 7, 1, 8) * 1000000 + digit * place + rand(seed >> 9, 0, 99999), answer = digit * place;
    return question(`place-value-${variant}-${number}`, `城市運動會的經費是 ${number.toLocaleString()} 元，其中十萬位數字所代表的值是多少？`, answer, 'choice', numericChoices(answer, seed, place), '先找到十萬位，再想該位數字代表幾個十萬。');
  }
  if (choiceVariant === 3) {
    const values = shuffle([first, second, first + rand(seed >> 5, 1, 90000), second + rand(seed >> 7, 1, 90000)], seed);
    const answer = Math.max(...values);
    return question(`largest-number-${variant}-${values.join('-')}`, `四個遊戲頻道的觀看次數如下，哪一個最多？`, answer, 'choice', values, '比較位數後，再從最高位逐位觀察。');
  }
  if (choiceVariant === 4) {
    const target = Math.max(first, second) + Math.min(first, second), saved = Math.min(first, second), answer = target - saved;
    return question(`fund-goal-${variant}-${target}-${saved}`, `班級義賣目標是 ${target.toLocaleString()} 元，目前已募集 ${saved.toLocaleString()} 元，還差多少元達標？`, answer, 'choice', numericChoices(answer, seed, 1000), '「還差多少」表示目標與目前數量之間的距離。');
  }
  if (choiceVariant === 5) {
    const millions = rand(seed, 2, 8), tenThousands = rand(seed >> 4, 1, 9), hundreds = rand(seed >> 6, 1, 9), answer = millions * 1000000 + tenThousands * 10000 + hundreds * 100;
    return question(`compose-number-${variant}-${answer}`, `${millions} 個一百萬、${tenThousands} 個一萬和 ${hundreds} 個一百合起來是多少？`, answer, 'choice', numericChoices(answer, seed, 10000), '依照每一部分的位值組合成一個數。');
  }
  const answer = first - Math.min(first - 1, second);
  return question(`warehouse-left-${variant}-${first}-${second}`, `倉庫原有 ${first.toLocaleString()} 個積木，送出 ${Math.min(first - 1, second).toLocaleString()} 個後，還剩多少個？`, answer, 'choice', numericChoices(answer, seed, 1000), '注意題目問的是送出之後「還剩」多少。');
}

function buildMultiplicationQuestion(mode, seed, variant) {
  const groups = rand(seed, 12, 68);
  const each = rand(seed >> 3, 24, 96);
  const total = groups * each;
  if (mode === 'compare') {
    const otherGroups = rand(seed >> 5, 10, 60), otherEach = rand(seed >> 7, 20, 90), otherTotal = otherGroups * otherEach;
    const scenes = [
      `美術教室有 ${groups} 盒色筆，每盒 ${each} 枝；自然教室有 ${otherGroups} 包鉛筆，每包 ${otherEach} 枝。\n色筆總數 □ 鉛筆總數`,
      `甲果園裝了 ${groups} 箱水果，每箱 ${each} 顆；乙果園裝了 ${otherGroups} 箱，每箱 ${otherEach} 顆。\n甲果園 □ 乙果園`,
      `甲看臺有 ${groups} 排、每排 ${each} 席；乙看臺有 ${otherGroups} 排、每排 ${otherEach} 席。\n甲看臺座位 □ 乙看臺座位`
    ];
    return question(`multiply-compare-${variant}-${groups}-${each}-${otherGroups}-${otherEach}`, scenes[variant % scenes.length], symbol(total, otherTotal), 'compare', ['>', '<', '='], '先分別求出兩邊的總量，再做比較。');
  }
  if (mode === 'fill') {
    const prompts = [`學校禮堂排了 ${groups} 排座位，每排 ${each} 個，共有幾個座位？`, `手作課準備 ${groups} 袋珠子，每袋 ${each} 顆，共有幾顆？`];
    return question(`multiply-fill-${variant}-${groups}-${each}`, prompts[variant % prompts.length], total, 'fill', [], '把「幾組」和「每組幾個」圈出來。');
  }
  const prompts = [
    `老師買了 ${groups} 包闖關貼紙，每包 ${each} 張，共有多少張？`,
    `電影院有 ${groups} 排座位，每排 ${each} 個，全部可坐多少人？`,
    `園遊會訂了 ${groups} 箱果汁，每箱 ${each} 瓶，共有多少瓶？`,
    `果園採收 ${groups} 籃橘子，每籃 ${each} 顆，共採收多少顆？`,
    `影印機每分鐘印 ${each} 張，連續印 ${groups} 分鐘，共印幾張？`,
    `闖關賽有 ${groups} 隊，每隊得到 ${each} 分，總分是多少？`,
    `工廠一天組裝 ${each} 台玩具車，${groups} 天共組裝幾台？`
  ];
  return question(`multiply-choice-${variant}-${groups}-${each}`, prompts[variant % prompts.length], total, 'choice', numericChoices(total, seed, each), '先判斷有幾組，以及每一組的數量。');
}

function buildAngleQuestion(mode, seed, variant) {
  const angles = [25, 35, 45, 55, 70, 90, 110, 125, 145, 160, 180];
  const degree = angles[rand(seed, 0, angles.length - 1)];
  if (mode === 'compare') {
    const other = angles[rand(seed >> 4, 0, angles.length - 1)];
    const scenes = [
      `小安把書本打開成 ${degree}°，小晴把書本打開成 ${other}°。\n小安的開口 □ 小晴的開口`,
      `兩把剪刀的開口分別是 ${degree}° 和 ${other}°。\n第一把剪刀 □ 第二把剪刀`,
      `機器人甲轉彎 ${degree}°，機器人乙轉彎 ${other}°。\n甲的轉角 □ 乙的轉角`
    ];
    return question(`angle-compare-${variant}-${degree}-${other}`, scenes[variant % scenes.length], symbol(degree, other), 'compare', ['>', '<', '='], '把兩個角的度數放在同一條數線上比較。');
  }
  if (mode === 'fill') {
    if (variant % 2 === 0) {
      const known = rand(seed, 20, 80);
      return question(`right-angle-gap-${variant}-${known}`, `木工課要做一個 90° 的直角，目前已畫出 ${known}°，還要補上幾度？`, 90 - known, 'fill', [], '完整的直角是 90°，找出已知部分與 90° 的差。');
    }
    const turns = rand(seed, 2, 7); return question(`half-turn-${variant}-${turns}`, `遊樂設施連續轉了 ${turns} 次半圈，總共轉了幾度？`, turns*180, 'fill', [], '半圈是180°，乘以轉動次數。');
  }

  const choiceVariant = variant % 7;
  if (choiceVariant === 0) {
    const kind = degree < 90 ? '銳角' : degree === 90 ? '直角' : degree < 180 ? '鈍角' : '平角';
    return question(`kite-angle-${variant}-${degree}`, `風箏線和地面形成 ${degree}° 的角，這個角屬於哪一類？`, kind, 'choice', shuffle(['銳角', '直角', '鈍角', '平角'], seed), '先回想銳角、直角、鈍角和平角的度數範圍。');
  }
  if (choiceVariant === 1) {
    const turns = rand(seed, 1, 8); return question(`quarter-turn-${variant}-${turns}`, `機器人連續轉了 ${turns} 次四分之一圈，共轉了幾度？`, turns*90, 'choice', numericChoices(turns*90,seed,45), '把一整圈平均分成四份，再乘以轉動次數。');
  }
  if (choiceVariant === 2) {
    const read = rand(seed, 20, 160);
    return question(`protractor-read-${variant}-${read}`, `量角時，角的一邊對齊量角器右側的 0°，另一邊通過內圈 ${read}° 刻度。這個角是多少度？`, read, 'choice', numericChoices(read, seed, 10), '先確認起點在量角器哪一側的 0°，再讀同一圈刻度。');
  }
  if (choiceVariant === 3) {
    const turned = rand(seed, 40, 320), answer = 360 - turned;
    return question(`full-turn-left-${variant}-${turned}`, `旋轉舞臺已轉了 ${turned}°，還要再轉幾度才會完成一整圈？`, answer, 'choice', numericChoices(answer, seed, 20), '一整圈有固定的總度數，找出尚未完成的部分。');
  }
  if (choiceVariant === 4) {
    const first = rand(seed, 20, 70), second = rand(seed >> 4, 20, 70), answer = first + second;
    return question(`paper-fold-sum-${variant}-${first}-${second}`, `摺紙圖案中兩個相鄰的小角分別是 ${first}° 和 ${second}°，合成的大角是多少度？`, answer, 'choice', numericChoices(answer, seed, 10), '相鄰的兩個小角合起來，可以把度數相加。');
  }
  if (choiceVariant === 5) {
    const h=rand(seed,1,11),a=Math.min(h,12-h)*30; return question(`clock-hour-${variant}-${h}`, `下午 ${h} 點整，時針與分針形成的較小角是多少度？`, a, 'choice', numericChoices(a,seed,30), '想像鐘面被平均分成 12 格，每格代表相同的角度。');
  }
  const angleScenes=['海報上兩條線','兩根木條','剪刀的兩個刀片','書本的封面與封底','兩根指針','兩道摺痕']; const scene=rand(seed,0,angleScenes.length-1); return question(`angle-tool-${variant}-${scene}`, `要準確量出${angleScenes[scene]}的夾角，最適合使用哪一種工具？`, '量角器', 'choice', shuffle(['直尺', '量角器', '圓規', '三角板'], seed), '選擇能直接讀出角度刻度的工具。');
}

function buildDivisionQuestion(mode, seed, variant) {
  const divisor = rand(seed, 4, 32);
  const quotient = rand(seed >> 3, 8, 65);
  const remainder = rand(seed >> 5, 0, divisor - 1);
  const items = divisor * quotient + remainder;
  if (mode === 'compare') {
    const otherDivisor = rand(seed >> 7, 4, 30), otherEach = rand(seed >> 9, 8, 60), otherItems = otherDivisor * otherEach;
    const scenes = [
      `甲班把 ${items - remainder} 顆球平均放入 ${divisor} 籃；乙班把 ${otherItems} 顆球平均放入 ${otherDivisor} 籃。\n甲班每籃 □ 乙班每籃`,
      `甲店將 ${items - remainder} 塊餅乾平均裝成 ${divisor} 袋；乙店將 ${otherItems} 塊裝成 ${otherDivisor} 袋。\n甲店每袋 □ 乙店每袋`,
      `甲隊把 ${items - remainder} 張卡片平分給 ${divisor} 人；乙隊把 ${otherItems} 張平分給 ${otherDivisor} 人。\n甲隊每人 □ 乙隊每人`
    ];
    return question(`division-compare-${variant}-${items}-${divisor}-${otherItems}-${otherDivisor}`, scenes[variant % scenes.length], symbol(quotient, otherEach), 'compare', ['>', '<', '='], '先各自完成平均分配，再比較每份的數量。');
  }
  if (mode === 'fill') {
    if (variant % 2 === 0) return question(`juice-remainder-${variant}-${items}-${divisor}`, `班上有 ${items} 瓶果汁，每 ${divisor} 瓶裝一箱，裝滿後還剩幾瓶？`, remainder, 'fill', [], '想想最多能裝滿幾箱，沒有裝箱的就是餘數。');
    return question(`book-quotient-${variant}-${items}-${remainder}-${divisor}`, `圖書館把 ${items - remainder} 本書平均分到 ${divisor} 個班，每班有幾本？`, quotient, 'fill', [], '找出被平均分配的總數和份數。');
  }
  const choiceVariant = variant % 7;
  const prompts = [
    `把 ${items - remainder} 本故事書平均分到 ${divisor} 個班，每班可分到幾本？`,
    `${items - remainder} 位學生平均分成 ${divisor} 隊，每隊有幾人？`,
    `遊覽車每輛坐 ${divisor} 人，${items} 人至少需要幾輛車？`,
    `${items} 瓶飲料每 ${divisor} 瓶裝一箱，最多可裝滿幾箱？`,
    `一條長 ${items - remainder} 公分的緞帶平均剪成 ${divisor} 段，每段幾公分？`,
    `${items} 顆球每 ${divisor} 顆裝一袋，裝完滿袋後剩幾顆？`,
    `有 ${items - remainder} 張門票，平均分給 ${divisor} 組，每組幾張？`
  ];
  const answers = [quotient, quotient, Math.ceil(items / divisor), Math.floor(items / divisor), quotient, remainder, quotient];
  const answer = answers[choiceVariant];
  return question(`division-choice-${variant}-${items}-${divisor}`, prompts[choiceVariant], answer, 'choice', numericChoices(answer, seed, 2), choiceVariant === 2 ? '最後不足一車的人也需要一輛車。' : '先判斷題目問的是商、餘數，還是需要的完整組數。');
}

function measured(value, unit) {
  return `${Number(value).toLocaleString()} ${unit}`;
}

function measuredChoices(values, unit) {
  return values.map((value) => measured(value, unit));
}

function buildKilometerQuestion(mode, seed, variant) {
  const km = rand(seed, 1, 9), meters = rand(seed >> 3, 40, 950), totalMeters = km * 1000 + meters;
  if (mode === 'compare') {
    const otherKm = rand(seed >> 5, 1, 9), otherMeters = rand(seed >> 7, 20, 980), otherTotal = otherKm * 1000 + otherMeters;
    const scenes = [
      `單車道甲長 ${km} 公里 ${meters} 公尺，乙長 ${otherKm} 公里 ${otherMeters} 公尺。\n甲車道 □ 乙車道`,
      `甲校車路線長 ${km} 公里 ${meters} 公尺，乙路線長 ${otherKm} 公里 ${otherMeters} 公尺。\n甲路線 □ 乙路線`,
      `甲步道長 ${totalMeters} 公尺，乙步道長 ${otherKm} 公里 ${otherMeters} 公尺。\n甲步道 □ 乙步道`
    ];
    return question(`distance-compare-${variant}-${totalMeters}-${otherTotal}`, scenes[variant % scenes.length], symbol(totalMeters, otherTotal), 'compare', ['>', '<', '='], '先統一成相同的長度單位，再比較。');
  }
  if (mode === 'fill') {
    if (variant % 2 === 0) return question(`hike-meters-${variant}-${km}-${meters}`, `戶外教學走了 ${km} 公里又 ${meters} 公尺，總共走幾公尺？`, totalMeters, 'fill', [], '先把公里換成公尺，再與剩下的公尺合起來。');
    const first = rand(seed, 1, 4) * 1000 + rand(seed >> 5, 100, 900), second = rand(seed >> 7, 100, 900);
    return question(`route-left-${variant}-${first}-${second}`, `健走路線全長 ${first} 公尺，已走 ${second} 公尺，還剩幾公尺？`, first - second, 'fill', [], '全長扣掉已經走過的距離。');
  }
  const choiceVariant = variant % 7;
  if (choiceVariant === 0) {
    const answer = measured(totalMeters, '公尺');
    return question(`bus-convert-${variant}-${km}-${meters}`, `校車到博物館的路程是 ${km} 公里 ${meters} 公尺，換成公尺是多少？`, answer, 'choice', measuredChoices(numericChoices(totalMeters, seed, 100), '公尺'), '先把公里換成公尺，再加上原有的公尺。');
  }
  if (choiceVariant === 1) {
    const secondLeg = rand(seed >> 5, 100, 900), total = totalMeters + secondLeg;
    return question(`trail-total-${variant}-${totalMeters}-${secondLeg}`, `步道第一段長 ${km} 公里 ${meters} 公尺，第二段長 ${secondLeg} 公尺，全程幾公尺？`, measured(total, '公尺'), 'choice', measuredChoices(numericChoices(total, seed, 100), '公尺'), '兩段長度要先使用相同單位才能相加。');
  }
  if (choiceVariant === 2) {
    const walked = rand(seed >> 5, 100, Math.min(900, totalMeters - 1)), remaining = totalMeters - walked;
    return question(`bike-left-${variant}-${totalMeters}-${walked}`, `單車路線全長 ${totalMeters} 公尺，已騎 ${walked} 公尺，還剩多少公尺？`, measured(remaining, '公尺'), 'choice', measuredChoices(numericChoices(remaining, seed, 100), '公尺'), '題目問「還剩」，找出全長與已完成距離的關係。');
  }
  if (choiceVariant === 3) {
    const lap = rand(seed, 200, 800), laps = rand(seed >> 5, 3, 8), total = lap * laps;
    return question(`run-laps-${variant}-${lap}-${laps}`, `操場一圈 ${lap} 公尺，小哲跑了 ${laps} 圈，共跑幾公尺？`, measured(total, '公尺'), 'choice', measuredChoices(numericChoices(total, seed, lap), '公尺'), '每一圈一樣長，想想有幾個相同的距離。');
  }
  if (choiceVariant === 4) {
    const answer = measured(km * 1000, '公尺');
    const choices = measuredChoices(shuffle([km * 100, km * 1000, km * 10000, km * 100000], seed), '公尺');
    return question(`equivalent-km-${variant}-${km}`, `下列哪一個長度和 ${km} 公里一樣長？`, answer, 'choice', choices, '回想公里和公尺之間的倍率。');
  }
  if (choiceVariant === 5) {
    const metersOnly = rand(seed, 10, 99), centimeters = metersOnly * 100;
    return question(`meter-cm-${variant}-${metersOnly}`, `教室走廊長 ${metersOnly} 公尺，換成公分是多少？`, measured(centimeters, '公分'), 'choice', measuredChoices(numericChoices(centimeters, seed, 100), '公分'), '先回想 1 公尺包含多少公分。');
  }
  const parts = rand(seed, 2, 6), partMeters = rand(seed >> 4, 200, 900), total = parts * partMeters;
  return question(`relay-distance-${variant}-${parts}-${partMeters}`, `接力賽每一棒跑 ${partMeters} 公尺，共有 ${parts} 棒，總距離是多少公尺？`, measured(total, '公尺'), 'choice', measuredChoices(numericChoices(total, seed, partMeters), '公尺'), '每一棒距離相同，可以找出共有幾個相同距離。');
}
function buildQuestion(unit, mode, seed, variant) {
  if (unit.slug === 'large-numbers') return buildLargeNumberQuestion(mode, seed, variant);
  if (unit.slug === 'multiplication') return buildMultiplicationQuestion(mode, seed, variant);
  if (unit.slug === 'angles') return buildAngleQuestion(mode, seed, variant);
  if (unit.slug === 'division') return buildDivisionQuestion(mode, seed, variant);
  return buildKilometerQuestion(mode, seed, variant);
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
    const variant = created.filter((existing) => existing.type === mode).length;
    const item = buildQuestion(unit, mode, seed, variant);
    if (!prior.has(item.id) && !created.some((existing) => existing.id === item.id)) created.push(item);
  }
  return created;
}

function unitCard(unit) {
  return `<button class="unit-card ${typeof unit.no === 'string' ? 'review-card' : ''}" style="--unit-accent:${unit.accent};--unit-bg:${unit.bg}" data-unit="${unit.slug}"><span class="unit-icon" aria-hidden="true">${unit.icon}</span><div class="unit-number">${unit.no}</div><h3>${unit.title}</h3><p>${unit.summary}</p><span class="unit-cta">開始闖關 →</span></button>`;
}

function mathTrainCard() {
  return `<button class="math-train-entry" type="button" data-math-train><span class="train-entry-icon" aria-hidden="true">🚂</span><span><strong>數學火車</strong><small>桌遊模式｜20 回合，排出最長的升序火車，最高 300 分</small></span><span class="unit-cta">開始遊戲 →</span></button>`;
}

function loginPanel(student, pendingUnit) {
  if (student) {
    return `<div class="login-card logged-in-card"><div class="login-check">✓</div><p class="eyebrow">探險家報到完成</p><h2>${esc(studentLabel(student))}</h2><p>登入成功！直接從下方四上｜選擇一座關卡島，不需要再次輸入資料。</p><button class="secondary" id="changeStudent" type="button">更換學生</button></div>`;
  }
  return `<form class="login-card" id="loginForm"><h2>先報到，再出發</h2><p>${pendingUnit ? `完成報到後，會直接開始「${pendingUnit.title}」挑戰。` : '只需要班級與座號，不必註冊帳號。'}</p><div class="field-row"><label>班級<input name="classNo" maxlength="8" required placeholder="例：四年一班或 401" /></label><label>座號<input name="studentNo" inputmode="numeric" maxlength="3" required placeholder="例：12" /></label></div><button class="primary" type="submit">登入並進入遊戲</button></form>`;
}

function renderHome(pendingUnit = null) {
  state.unit = null;
  const student = state.student || getStudent();
  state.student = student;
  app.innerHTML = `<section class="hero"><div class="hero-copy"><div class="hero-orbit orbit-one">＋</div><div class="hero-orbit orbit-two">×</div><p class="eyebrow">四年級數學 × 闖關學習</p><h1>把生活中的數學，<br><span style="color:var(--teal)">玩成一場冒險。</span></h1><p>從校園園遊會、戶外教學到單車道，十二座關卡島把數學放進熟悉的生活情境。</p><div class="notice">題型比例：選擇題最多、比大小次之、填空題最少。每題 20 分，答錯一次扣 5 分；最近三次挑戰不會遇到相同題目。</div></div>${loginPanel(student, pendingUnit)}</section><section><div class="section-heading"><div><h2>四上｜選擇一座關卡島</h2><p>${student ? '你已登入，點選任一單元即可開始' : '完成報到後即可進入所有單元'}</p></div></div><div class="units-grid">${UNITS.map(unitCard).join('')}</div></section>`;
  document.querySelector('.units-grid')?.insertAdjacentHTML('afterend', `<a class="triangle-entry" href="/triangle.html"><span class="triangle-entry-icon">△</span><span><strong>第六單元扣條工作台</strong><small>先動手拼扣條、觀察邊和角，再挑戰三角形關卡島。</small></span><span class="triangle-entry-cta">開始探索 →</span></a>
    <a class="triangle-entry fraction-entry" href="/fraction.html"><span class="triangle-entry-icon">¾</span><span><strong>第九單元分數研究室</strong><small>分餅乾、裝整盒、比緞帶，動手玩 5 站，再做 25 題生活練習。</small></span><span class="triangle-entry-cta">開始探索 →</span></a>` + mathTrainCard());
  updatePill();

  $('#loginForm')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const classNo = String(data.get('classNo')).trim();
    const studentNo = String(data.get('studentNo')).trim();
    if (!classNo || !studentNo) return;
    setStudent({ classNo, studentNo });
    if (sessionStorage.getItem('musicPreference') === null) startMusic();
    if (pendingUnit) route();
    else renderHome();
  });

  $('#changeStudent')?.addEventListener('click', () => {
    sessionStorage.removeItem('student');
    state.student = null;
    renderHome();
  });

  document.querySelectorAll('[data-unit]').forEach((element) => element.addEventListener('click', () => {
    if (rounds.has(element.dataset.unit)) {
      const path = 'unit/' + element.dataset.unit;
      if (location.hash === '#' + path) route();
      else location.hash = path;
      return;
    }
    if (!state.student && !getStudent()) {
      $('#loginForm input')?.focus();
      return;
    }
    state.student = state.student || getStudent();
    startGame(element.dataset.unit);
  }));

  if (pendingUnit && !student) $('#loginForm input')?.focus();

  $('[data-math-train]')?.addEventListener('click', () => {
    if (!state.student && !getStudent()) {
      $('#loginForm input')?.focus();
      return;
    }
    if (location.hash === '#math-train') route();
    else location.hash = 'math-train';
  });
}

async function leaderboard(unit, mount = '#leaderboard') {
  const node = $(mount);
  if (!node) return;
  let rows = [];
  try {
    const response = await fetch(`/api/scores?unit=${encodeURIComponent(unit.slug)}`);
    if (response.ok) rows = (await response.json()).scores || [];
  } catch {}
  if (!rows.length && !rounds.has(unit.slug)) rows = JSON.parse(sessionStorage.getItem(`scores:${unit.slug}`) || '[]');
  node.innerHTML = `<h2>🏆 前 10 名</h2><p>${unit.title}｜最高分排行榜</p>${rows.length ? `<ol class="rank-list">${rows.slice(0, 10).map((entry, index) => `<li><span class="rank">${index + 1}</span><span>${esc(entry.classNo)}・${esc(entry.studentNo)} 號</span><span class="rank-score">${entry.score} 分</span></li>`).join('')}</ol>` : '<p>目前還沒有成績，成為第一位登榜者吧！</p>'}`;
}

function startGame(slug) {
  state.unit = UNITS.find((unit) => unit.slug === slug);
  state.student = state.student || getStudent();
  try {
    state.questions = rounds.has(slug)
      ? rounds.get(slug).build(new Set(getRecent(slug).flat()))
      : buildQuestions(state.unit);
    if(state.questions.length!==TOTAL) throw Error('題庫暫時不足，請重新開始。');
  } catch (error) { renderHome(); const note=app.querySelector('.notice'); if(note)note.textContent=String(error.message); return; }
  state.attempts = state.questions.map(() => []);
  state.finishing = false;
  remember(state.unit.slug, state.questions.map((item) => item.id));
  state.index = 0;
  state.score = 0;
  state.questionPoints = POINTS;
  state.wrongAttempts = 0;
  state.answered = false;
  renderGame();
}
function triangleDiagram(sides) {
  if (!sides) return '';
  const [left, right, base] = [...sides].sort((a, b) => a - b);
  const offset = (left ** 2 + base ** 2 - right ** 2) / (2 * base);
  const altitude = Math.sqrt(left ** 2 - offset ** 2);
  const scale = Math.min(210 / base, 104 / altitude);
  const start = (320 - base * scale) / 2;
  const points = [[start, 139], [start + base * scale, 139], [start + offset * scale, 139 - altitude * scale]];
  const labels = [base, right, left];
  return `<svg class="triangle-question-figure" viewBox="0 0 320 174" role="img" aria-label="三角形的三邊長 ${sides.join('、')} 公分">
    <polygon points="${points.map(point => point.join(',')).join(' ')}" fill="#fff5e8" stroke="#984d59" stroke-width="4" stroke-linejoin="round"/>
    ${points.map(([x, y], i) => {
      const [nextX, nextY] = points[(i + 1) % 3];
      const edge = labels[i] * scale;
      return `<text x="${(x + nextX) / 2 - (nextY - y) * 24 / edge}" y="${(y + nextY) / 2 + (nextX - x) * 24 / edge}" text-anchor="middle" dominant-baseline="middle">${labels[i]} 公分</text>`;
    }).join('')}
  </svg>`;
}

function answerMarkup(item) {
  if (item.type === 'fill') {
    return `<form class="answer-form" id="answerForm"><input id="answer" ${rounds.has(state.unit.slug) ? 'inputmode="decimal" maxlength="32"' : ''} autocomplete="off" aria-label="答案" required placeholder="輸入答案" /><button class="primary" type="submit">送出答案</button></form>`;
  }
  return `<div class="choice-grid ${item.type === 'compare' ? 'compare-grid' : ''}" id="choiceGrid">${item.choices.map((choice) => `<button class="choice-button" type="button" data-answer="${esc(choice)}">${['fractions','review-two'].includes(state.unit.slug) ? format(choice) : esc(choice)}</button>`).join('')}</div>`;
}

function renderGame() {
  const unit = state.unit;
  const item = state.questions[state.index];
  const typeLabel = item.type === 'choice' ? (unit.slug === 'triangles' ? '三角形選擇題' : '生活情境選擇題') : item.type === 'compare' ? '比大小挑戰' : '短答填空題';
  app.innerHTML = `<div class="game-layout" style="--unit-accent:${unit.accent}"><section class="game-card"><div class="game-head"><div><p class="eyebrow">${unit.icon} ${typeof unit.no==='number'?'單元 '+unit.no+'｜':''}${unit.title}</p><h1>第 ${state.index + 1} 題<small class="question-count">／ ${TOTAL} 題</small></h1></div><div class="progress"><span><strong id="totalScore">${state.score}</strong> / 240 分</span><div class="progress-bar"><i style="width:${(state.index / TOTAL) * 100}%"></i></div></div></div><div class="question-meta"><span>${typeLabel}</span><span class="score-chip">本題 <strong id="questionValue">${state.questionPoints}</strong> 分</span><span class="penalty-note">答錯一次 −5 分</span></div><p class="question">${['fractions','review-two'].includes(unit.slug) ? format(item.prompt) : esc(item.prompt)}</p>${item.congruence ? congruencePair(item.congruence) : triangleDiagram(item.diagram)}${chartMarkup(item.chart)}${answerMarkup(item)}<p class="feedback" id="feedback" aria-live="polite"></p><div class="game-actions"><button class="primary next-button" id="nextButton" type="button" hidden>${state.index === TOTAL - 1 ? '查看成績' : '下一題'}</button><button class="secondary" id="quitBtn" type="button">回到單元首頁</button></div></section><aside class="leaderboard" id="leaderboard"><p>載入排行榜中…</p></aside></div>`;
  leaderboard(unit);
  $('#answerForm')?.addEventListener('submit', (event) => {
    event.preventDefault();
    gradeAnswer($('#answer').value);
  });
  document.querySelectorAll('[data-answer]').forEach((button) => button.addEventListener('click', () => gradeAnswer(button.dataset.answer, button)));

  $('#quitBtn').addEventListener('click', goHome);
  $('#answer')?.focus();
}
function normalize(value) {
  return String(value).trim().replace(/,/g, '').replace(/＞/g, '>').replace(/＜/g, '<').replace(/＝/g, '=').replace(/度/g, '').replace(/°/g, '');
}

function finishCurrentQuestion(item, selectedButton = null) {
  const norm = rounds.get(state.unit.slug)?.normalize ?? normalize;
  document.querySelectorAll('[data-answer]').forEach((button) => {
    button.disabled = true;
    if (norm(button.dataset.answer) === norm(item.answer)) button.classList.add('correct-choice');
  });
  if (selectedButton && norm(selectedButton.dataset.answer) !== norm(item.answer)) selectedButton.classList.add('wrong-choice');
  const input = $('#answer');
  if (input) input.disabled = true;
  const formButton = $('#answerForm button');
  if (formButton) formButton.hidden = true;
  const nextButton = $('#nextButton');
  nextButton.hidden = false;
  nextButton.disabled = false;
  nextButton.removeAttribute('aria-disabled');
}

function gradeAnswer(raw, selectedButton = null) {
  if (state.answered) return;
  const item = state.questions[state.index];
  const round = rounds.get(state.unit.slug);
  const normalizeAnswer = round?.normalize ?? normalize;
  if (round) {
    if (!normalizeAnswer(raw) || String(raw).length > 128) return;
    state.attempts[state.index].push(raw);
  }
  const correct = normalizeAnswer(raw) === normalizeAnswer(item.answer);
  const feedback = $('#feedback');

  if (correct) {
    state.answered = true;
    state.score += state.questionPoints;
    feedback.className = 'feedback ok';
    feedback.textContent = `答對了！本題獲得 ${state.questionPoints} 分。`;
    const totalScore = $('#totalScore');
    if (totalScore) totalScore.textContent = state.score;
    finishCurrentQuestion(item, selectedButton);
    return;
  }

  state.wrongAttempts += 1;
  state.questionPoints = Math.max(0, state.questionPoints - 5);
  const questionValue = $('#questionValue');
  if (questionValue) questionValue.textContent = state.questionPoints;
  if (selectedButton) {
    selectedButton.disabled = true;
    selectedButton.classList.add('wrong-choice');
  }

  if (state.questionPoints === 0) {
    state.answered = true;
    feedback.className = 'feedback no exhausted';
    feedback.textContent = `本題分數已扣完，正確答案是「${item.answer}」。先看懂解法，再挑戰下一題！`;
    finishCurrentQuestion(item, selectedButton);
    return;
  }

  feedback.className = 'feedback no';
  feedback.textContent = `答錯一次，扣 5 分，本題還有 ${state.questionPoints} 分。提示：${item.hint}`;
  const input = $('#answer');
  if (input) {
    input.value = '';
    input.focus();
  }
}

function nextQuestion() {
  if (!state.answered) return;
  if (state.index < TOTAL - 1) {
    state.index += 1;
    state.questionPoints = POINTS;
    state.wrongAttempts = 0;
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

function goHome() {
  if (!location.hash || location.hash === '#home') renderHome();
  else location.hash = 'home';
}

async function finishGame() {
  if (state.finishing) return;
  state.finishing = true;
  const { unit, questions, student, score, attempts } = state;
  const useAttempts = rounds.has(unit.slug);
  const submission = { unit: unit.slug, classNo: student.classNo, studentNo: student.studentNo };
  if (useAttempts) submission.answers = questions.map((item, index) => ({ id: item.id, attempts: attempts[index] }));
  else submission.score = score;
  const nextButton = $('#nextButton');
  nextButton.disabled = true;
  let rows = [];
  try {
    const response = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(submission)
    });
    if (response.ok) rows = (await response.json()).scores || [];
  } catch {}
  if (!nextButton.isConnected || state.unit !== unit || state.questions !== questions) return;
  if (!rows.length && !useAttempts) rows = mergeLocalScore(unit, score);

  app.innerHTML = `<div class="game-layout"><section class="game-card result"><div class="result-burst">✦</div><p class="eyebrow">${unit.icon} ${unit.title} 闖關完成</p><h1>太棒了！</h1><div class="result-score">${score}<small> / 240 分</small></div><p>${score === 240 ? '全部答對！你是生活數學探險王！' : '每次題目都會變化，再挑戰一次刷新最高分吧！'}</p><div class="result-actions"><button class="primary" id="retry">再玩一次</button><button class="secondary" id="home">選擇其他單元</button></div></section><aside class="leaderboard" id="leaderboard"></aside></div>`;
  $('#retry').onclick = () => startGame(unit.slug);
  $('#home').onclick = goHome;
  if (useAttempts && !rows.length) {
    $('#leaderboard').innerHTML = '<h2>🏆 前 10 名</h2><p>目前無法取得排行榜成績。</p>';
    return;
  }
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

  if (slug === 'math-train-room') {
    const student = state.student || getStudent();
    if (student) {
      state.student = student;
      renderMathTrainRoom({ app, student, onHome: () => { location.hash = 'home'; } });
      updatePill();
      return;
    }
  }
  if (slug === 'math-train') {
    const student = state.student || getStudent();
    if (student) {
      state.student = student;
      renderMathTrain({ app, student, onHome: () => { location.hash = 'home'; }, onRoom: () => { location.hash = 'math-train-room'; } });
      updatePill();
      return;
    }
  }
  if (slug.startsWith('unit/')) {
    const unit = UNITS.find((item) => item.slug === slug.slice(5));
    if (unit && (state.student || getStudent())) return startGame(unit.slug);
    if (rounds.has(unit?.slug)) return renderHome(unit);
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
