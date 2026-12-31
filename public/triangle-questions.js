import { areCongruent, congruenceCases } from './triangle-congruence.js';

const SIDE_TYPES = ['正三角形', '等腰三角形（恰有兩邊等長）', '三邊都不等長的三角形'];
const ANGLE_TYPES = ['銳角三角形', '直角三角形', '鈍角三角形'];
const SIDE_SETS = [
  [5, 5, 5], [6, 6, 6], [5, 5, 7], [6, 6, 4], [7, 7, 8],
  [3, 4, 5], [5, 6, 7], [4, 6, 8], [7, 8, 9], [6, 8, 10]
];
const ANGLE_SETS = [
  [60, 60, 60], [50, 60, 70], [65, 65, 50], [35, 65, 80],
  [45, 45, 90], [30, 60, 90], [25, 65, 90],
  [35, 35, 110], [30, 50, 100], [25, 35, 120]
];
const ANGLE_PAIRS = [[0, 4], [1, 0], [4, 5], [2, 6], [7, 4], [8, 9], [9, 7], [3, 8], [5, 6], [1, 3]];
const PERIMETER_PAIRS = [[0, 5], [2, 3], [4, 6], [6, 7], [8, 9], [7, 1], [1, 4], [9, 0], [3, 2], [5, 6]];
const STRIP_SETS = [
  [5, 5, 7.07], [5, 7.07, 8.66], [5, 8.66, 10], [5, 10, 12.24], [5, 12.24, 14.14],
  [5, 5, 10], [5, 5, 12.24], [5, 7.07, 12.24], [5, 7.07, 14.14], [7.07, 7.07, 14.14]
];
const CAN_CLOSE = STRIP_SETS.filter(([a, b, c]) => Math.round(a * 100) + Math.round(b * 100) > Math.round(c * 100));
const CANNOT_CLOSE = STRIP_SETS.filter(sides => !CAN_CLOSE.includes(sides));

const lengths = sides => sides.join('、') + ' 公分';
const angles = degrees => degrees.map(angle => angle + '°').join('、');
const sum = numbers => numbers.reduce((total, n) => total + n, 0);
const compare = (a, b) => a === b ? '=' : a > b ? '>' : '<';
const sideType = sides => SIDE_TYPES[new Set(sides).size - 1];
const angleType = degrees => ANGLE_TYPES[Math.sign(Math.max(...degrees) - 90) + 1];
const choice = (prompt, answer, choices, hint, diagram) => ({ type: 'choice', prompt, answer, choices, hint, diagram });
const comparison = (prompt, answer, hint) => ({ type: 'compare', prompt, answer, choices: ['>', '<', '='], hint });
const fill = (prompt, answer, hint) => ({ type: 'fill', prompt, answer, hint });
const closeHint = '把兩根較短的長度加起來，總和必須大於最長那一根。';

const templates = [
  i => {
    const sides = SIDE_SETS[i];
    return choice('觀察圖中三根扣條。依邊長分類，這是哪一種三角形？', sideType(sides), SIDE_TYPES,
      '數一數有幾條邊一樣長。', sides);
  },
  i => {
    const degrees = ANGLE_SETS[i];
    return choice('量得三個角分別是 ' + angles(degrees) + '。依角分類，這是哪一種三角形？',
      angleType(degrees), ANGLE_TYPES, '找出最大角，看看它比 90° 小、等於 90°，還是比 90° 大。');
  },
  i => {
    const [a, b] = PERIMETER_PAIRS[i].map(index => SIDE_SETS[index]);
    return comparison('甲用 ' + lengths(a) + ' 的扣條，乙用 ' + lengths(b) + ' 的扣條。\n甲的周長 □ 乙的周長',
      compare(sum(a), sum(b)), '各自把三邊的長度加起來，再比較。');
  },
  i => {
    const answer = lengths(CAN_CLOSE[i % CAN_CLOSE.length]);
    const wrong = [0, 1, i < 5 ? 2 : 3].map(offset => lengths(CANNOT_CLOSE[(i + offset) % CANNOT_CLOSE.length]));
    return choice('每組各有三根扣條。哪一組能首尾相接，圍成三角形？', answer, [answer, ...wrong], closeHint);
  },
  i => {
    const waist = 5 + i;
    return fill('一個等腰三角形的底邊長 ' + (waist - 2) + ' 公分，其中一條腰長 ' + waist
      + ' 公分。另一條腰長幾公分？', waist, '等腰三角形的兩條腰一樣長。');
  },
  i => {
    const [a, b, c] = STRIP_SETS[i];
    const closes = Math.round(a * 100) + Math.round(b * 100) > Math.round(c * 100);
    return choice('用 ' + lengths([a, b, c]) + ' 的三根扣條拼圖，能圍成三角形嗎？',
      closes ? '可以圍成三角形' : '無法圍成三角形', ['可以圍成三角形', '無法圍成三角形'], closeHint);
  },
  i => {
    const [a, b] = ANGLE_PAIRS[i].map(index => ANGLE_SETS[index]);
    return comparison('甲的三個角是 ' + angles(a) + '，乙的三個角是 ' + angles(b) + '。\n甲的最大角 □ 乙的最大角',
      compare(Math.max(...a), Math.max(...b)), '先在每個三角形中找出最大的角。');
  },
  i => {
    const sides = SIDE_SETS[i];
    const matching = ['三個角一樣大', '恰有兩個角一樣大', '三個角都不一樣大'];
    return choice('三邊分別長 ' + lengths(sides) + '。這個三角形的角有什麼特徵？',
      matching[new Set(sides).size - 1], matching, '等長的邊，對面的角一樣大。');
  },
  i => {
    const [a, b, c] = SIDE_SETS[i];
    const answer = lengths([c, a, b]);
    return choice('原來的三角形用 ' + lengths([a, b, c]) + ' 的扣條拼成。把它轉向或翻面後，哪一組扣條還能拼出和原來一樣的三角形？',
      answer, [answer, lengths([a + 1, b + 1, c + 1]), lengths([a + 2, b + 2, c + 2]), lengths([a + 3, b + 3, c + 3])],
      '轉向或翻面只改變方向。比一比每一根扣條的長度。');
  },
  i => {
    const [a, b, c] = STRIP_SETS[i];
    return comparison('準備用 ' + lengths([a, b, c]) + ' 的扣條拼三角形。\n兩根較短扣條的長度和 □ 最長扣條的長度',
      compare(Math.round(a * 100) + Math.round(b * 100), Math.round(c * 100)), closeHint);
  },
  i => {
    const degrees = ANGLE_SETS[i];
    const side = SIDE_TYPES[new Set(degrees).size - 1];
    const angle = angleType(degrees);
    const otherSide = SIDE_TYPES.find(type => type !== side);
    const otherAngle = ANGLE_TYPES.find(type => type !== angle);
    const answer = side + ' ＋ ' + angle;
    return choice('三個角分別是 ' + angles(degrees) + '。同時依邊和角分類，哪一組正確？',
      answer, [answer, otherSide + ' ＋ ' + angle, side + ' ＋ ' + otherAngle, otherSide + ' ＋ ' + otherAngle],
      '角一樣大時，對面的邊一樣長。再把最大角和直角比較。');
  },
  i => {
    const edge = 4 + i;
    return fill('用三根一樣長的扣條拼成正三角形，周長是 ' + edge * 3 + ' 公分。每根扣條長幾公分？',
      edge, '周長是三根一樣長的扣條合起來的長度。');
  }
];

const banks = templates.map((build, slot) =>
  Array.from({ length: 10 }, (_, variant) => ({ ...build(variant), id: 'triangle-v1-' + slot + '-' + variant }))
);

const congruenceBank = congruenceCases.map((item, variant) => {
  const choices = [
    '全等，三組對應邊都一樣長',
    '全等，只要有一組對應邊一樣長',
    '不全等，至少有一組對應邊長不同',
    '不全等，因為方向不同'
  ];
  return {
    ...choice('觀察三角形甲和乙。它們全等嗎？選出正確的判斷和理由。',
      choices[areCongruent(item) ? 0 : 2], choices,
      '先比較三組對應邊的長度，再想想旋轉或翻面後能不能完全重合。'),
    id: 'triangle-congruence-v1-' + variant,
    congruence: item
  };
});
const CONGRUENCE_SLOT = 8;

export function buildTriangleRound(recent) {
  return banks.map((legacyBank, slot) => {
    const bank = slot === CONGRUENCE_SLOT ? congruenceBank : legacyBank;
    const available = bank.filter(item => !recent.has(item.id));
    const item = available[Math.floor(Math.random() * available.length)];
    if (!item.choices) return item;
    const choices = [...item.choices];
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }
    return { ...item, choices };
  });
}

export function normalizeTriangleAnswer(value) {
  return String(value).normalize('NFKC').trim();
}

// 排行榜只接收作答紀錄，依題庫與扣分規則重算分數。
export function scoreTriangleRound(records) {
  if (!Array.isArray(records) || records.length !== banks.length) return null;
  let score = 0;
  for (const [slot, record] of records.entries()) {
    const item = banks[slot].find(question => question.id === record?.id)
      || (slot === CONGRUENCE_SLOT ? congruenceBank.find(question => question.id === record?.id) : null);
    const attempts = record?.attempts;
    if (!item || !Array.isArray(attempts) || attempts.length < 1 || attempts.length > 4
      || attempts.some(answer => typeof answer !== 'string' || !answer.trim() || answer.length > 64)) return null;
    const answers = attempts.map(normalizeTriangleAnswer);
    if (item.choices && (new Set(answers).size !== answers.length
      || answers.some(answer => !item.choices.some(option => normalizeTriangleAnswer(option) === answer)))) return null;
    const correct = normalizeTriangleAnswer(item.answer);
    if (answers.slice(0, -1).includes(correct)) return null;
    if (answers.at(-1) === correct) score += 20 - (answers.length - 1) * 5;
    else if (answers.length !== 4) return null;
  }
  return score;
}
