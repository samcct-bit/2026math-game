// 每個題位獨立抽題，讓每一局都練到五個觀念。
function choice(prompt, answer, distractors, hint) {
  return { type: 'choice', prompt, answer, choices: [answer, ...distractors], hint };
}

function fill(prompt, answer, hint) {
  return { type: 'fill', prompt, answer: String(answer), hint };
}

function compare(prompt, left, right, hint) {
  const answer = left === right ? '=' : left > right ? '>' : '<';
  return { type: 'compare', prompt, answer, choices: ['>', '<', '='], hint };
}

function variants(d) {
  const group = 2 + d % 3;
  const whole = 2 + d % 2;
  const part = 1 + d % 4;
  const total = whole * d + part;
  const fraction = n => `${n}/${d}`;
  const mixed = (n, r) => `${n}又${fraction(r)}`;
  const offset = d % 3 - 1;
  const pages = 2 + d % 4;
  const laps = d + 2;
  const lengths = [fraction(d - 1), mixed(1, 1), fraction(d + 2)];
  const order = (...indices) => indices.map(i => lengths[i]).join('、');
  const ascending = d % 2 === 0;

  return [
    choice(`一盒粉筆有 ${d * group} 枝，平均分成 ${d} 包。老師拿走其中 2 包，共拿走幾盒粉筆？`,
      fraction(2), [`2/${d * group}`, fraction(d - 2), fraction(1)],
      '把一盒當作 1，分母要看一盒平均分成幾包。'),
    fill(`美勞課用的貼紙每張有 ${d * pages} 枚。小安用了 ${fraction(1)} 張，是幾枚？請填數字。`,
      pages, '把一整張的貼紙平均分成分母所表示的份數，算出一份有幾枚。'),
    choice(`園遊會的果汁每桶平均分成 ${d} 杯。小晴賣了 ${d} 杯，記成 ${fraction(d)} 桶。這個分數怎麼分類？`,
      '假分數，分子等於分母', ['真分數，分子等於分母', '帶分數，剛好滿一桶', '等於 1 就不能分類'],
      '假分數的分子可以大於分母，也可以等於分母。'),
    choice(`烘焙社把每袋麵粉平均分成 ${d} 份。下面哪一筆用量（單位為袋）是真分數，表示用不到一袋？`,
      fraction(d - part), [fraction(d), fraction(d + part), mixed(1, part)],
      '真分數的分子比分母小，表示的量不到 1。'),
    choice(`接力賽前，阿信累計跑了 ${fraction(total)} 圈。用帶分數記錄是幾圈？`,
      mixed(whole, part), [mixed(whole - 1, part), mixed(whole + 1, part), mixed(whole, part === 1 ? 2 : part - 1)],
      '用分子除以分母，商是完整的圈數，餘數是剩下的份數。'),
    fill(`每條吐司都切成 ${d} 片一樣厚的吐司片。早餐店用了 ${fraction(d * whole)} 條，剛好是幾整條？請填數字。`,
      whole, '每滿一個分母的份數，就能換成一整條。'),
    choice(`小宇做風箏，用了 ${mixed(whole, part)} 公尺的線。改用分母是 ${d} 的假分數記錄，是幾公尺？`,
      fraction(total), [fraction(whole + part), fraction(whole * d), fraction(whole * d - part)],
      '每一公尺都能拆成分母所表示的份數，再加上零散的份數。'),
    choice(`運動會準備了 ${whole} 桶一樣大的運動飲料。每桶可倒滿 ${d} 杯。用分母是 ${d} 的假分數表示全部的桶數，應該怎麼寫？`,
      fraction(whole * d), [fraction(whole), fraction(whole + d), fraction(d)],
      '想想一桶有幾杯，再算所有的杯數。'),
    compare(`兩條緞帶的長度比一比。\n${fraction(d - 2)} 公尺 □ ${fraction(d - 2 + offset)} 公尺`,
      d - 2, d - 2 + offset, '每一份一樣長，比較分子的大小就可以了。'),
    compare(`小昀和哥哥在同一座操場慢跑。比較兩人跑的圈數。\n${mixed(1, 2)} 圈 □ ${fraction(laps - offset)} 圈`,
      laps, laps - offset, '把完整的一圈換成和右邊同分母的分數，再加上剩下的份數。'),
    compare(`兩班打掃時用的水桶一樣大。比較兩班的用水量。\n${mixed(whole, 1)} 桶 □ ${mixed(whole + (ascending ? 0 : -1), d - 1)} 桶`,
      whole * d + 1, (whole + (ascending ? 0 : -1)) * d + d - 1,
      '先看完整的桶數。整數部分相同時，再比較剩下的部分。'),
    choice(`三條步道分別長 ${order(1, 2, 0)} 公里。把長度從${ascending ? '短到長' : '長到短'}排列，哪一個順序正確？`,
      ascending ? order(0, 1, 2) : order(2, 1, 0),
      [ascending ? order(2, 1, 0) : order(0, 1, 2), order(2, 0, 1), order(0, 2, 1)],
      '把帶分數換成假分數，逐一比較分子，再看題目要求的排列方向。')
  ];
}

const banks = Array.from({ length: 12 }, () => []);
for (let d = 5; d <= 12; d++) {
  variants(d).forEach((item, slot) => {
    banks[slot].push({ ...item, id: `fraction-v1-${slot}-${d}` });
  });
}

export function buildFractionRound(excluded = new Set()) {
  return banks.map(bank => {
    const available = bank.filter(item => !excluded.has(item.id));
    const item = available[Math.floor(Math.random() * available.length)];
    if (item.type !== 'choice') return { ...item };
    const choices = [...item.choices];
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }
    return { ...item, choices };
  });
}

export function normalizeFractionAnswer(value) {
  return String(value).normalize('NFKC').trim();
}

// 伺服器依題位、題號和作答順序重算，不採用瀏覽器提供的分數。
export function scoreFractionRound(records) {
  if (!Array.isArray(records) || records.length !== banks.length) return null;
  let score = 0;
  for (const [slot, record] of records.entries()) {
    const item = banks[slot].find(question => question.id === record?.id);
    const attempts = record?.attempts;
    if (!item || !Array.isArray(attempts) || attempts.length < 1 || attempts.length > 4
      || attempts.some(value => typeof value !== 'string' || !value.trim() || value.length > 64)) return null;
    const answers = attempts.map(normalizeFractionAnswer);
    if (item.choices && (new Set(answers).size !== answers.length
      || answers.some(answer => !item.choices.some(option => normalizeFractionAnswer(option) === answer)))) return null;
    const correct = normalizeFractionAnswer(item.answer);
    if (answers.slice(0, -1).includes(correct)) return null;
    if (answers.at(-1) === correct) score += 20 - (answers.length - 1) * 5;
    else if (answers.length !== 4) return null;
  }
  return score;
}
