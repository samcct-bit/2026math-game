import { sets } from './fraction-questions.js';
import { mountLab } from './fraction-lab.js';
import { format } from './fraction-format.js';

const topics = [
  ['認識等分', '一份一定是一片嗎？', '把一整盒當作 1。分成 4 等份時，每份有幾片？',
    '分母記的是一個整體平分成幾份。一盒有 12 片，平分成 4 份，每份有 3 片，所以 1/4 盒是 3 片。'],
  ['真假分數', '剛好滿 1，算哪一類？', '從少一格到剛好填滿，再多加一格，觀察分子和分母。',
    '別漏掉剛好相等的情形！分子比分母小的是真分數。分子大於或等於分母的是假分數，所以 4/4 也是假分數。'],
  ['假分數換帶分數', '裝滿幾盒？還剩幾塊？', '試著把所有能裝滿的盒子都裝好。剩下的散塊還能湊滿一盒嗎？',
    '每盒 4 塊，11 ÷ 4 ＝ 2 餘 3。商是整盒數，餘數是剩下的塊數，所以 11/4 盒是 2又3/4 盒。剛好裝完就寫整數，例如 8/4 盒是 2 盒。'],
  ['帶分數換假分數', '一整盒可以換幾塊？', '先猜一猜，把整盒全部拆開，散塊會多幾塊？',
    '不能直接把整數和分子相加。每盒 4 塊，2又3/4 盒有 2 × 4 ＋ 3 ＝ 11 塊，也就是 11/4 盒。每塊大小沒變，分母仍是 4。'],
  ['同分母比大小', '換個寫法，長度會變嗎？', '對齊兩條緞帶的起點，先猜哪條長，再數一數各有幾小格。',
    '只看分子會漏掉整數部分。先把單位相同、分母相同的量都換成幾小份再比。1又2/5 公尺和 7/5 公尺都是 7 個 1/5 公尺，一樣長。']
];

const $ = selector => document.querySelector(selector);
const key = 'fraction-practice-v1:' + (sessionStorage.getItem('student') || 'guest');
const blank = () => ({ wrong: [], solved: false, reviewed: false });
const progress = JSON.parse(sessionStorage.getItem(key) || 'null') || sets.map(group => group.map(blank));
const body = $('#quiz-body');
let station = 0;
let current;

function updateProgress() {
  sessionStorage.setItem(key, JSON.stringify(progress));
  const counts = progress.map(group => group.filter(q => q.solved).length);
  $('#summary').textContent = '已完成 ' + counts.reduce((a,b) => a+b) + ' / 25 題';
  const status = i => counts[i] < 5 ? counts[i] + ' / 5 題'
    : progress[i].some(q => q.wrong.length) ? '已完成 · 可再練' : '✓ 已完成';
  $('.steps').innerHTML = topics.map(([name], i) =>
    `<a href="#station" data-station="${i}" ${i === station ? 'aria-current="step"' : ''}>
      <b>0${i+1}</b><span>${name}<small>${status(i)}</small></span></a>`).join('');
}

function openStation(index) {
  station = index;
  const [,title, question, note] = topics[index];
  $('#step').textContent = '第 ' + (index + 1) + ' 站 · ' + topics[index][0];
  $('#topic').textContent = title;
  $('#think').textContent = question;
  $('#note').open = false;
  $('#note p').innerHTML = format(note);
  const lab = document.createElement('div');
  lab.className = 'flab';
  $('.flab').replaceWith(lab);
  mountLab(lab, index, format);
  updateProgress();
  next();
}

function next() {
  current = progress[station].findIndex(q => !q.solved);
  if (current < 0) return showReview();
  const item = sets[station][current];
  body.innerHTML = `<strong>第 ${current+1} 題，共 5 題</strong>
    <h3>${format(item.prompt)}</h3>
    <div class="answers">${item.choices.map((choice,i) =>
      `<button data-choice="${i}">${format(choice)}</button>`).join('')}</div>
    <p role="status"></p><button class="go" hidden>${current === 4 ? '查看這一站的結果' : '下一題'} →</button>`;
  body.querySelectorAll('[data-choice]').forEach((button,i) => {
    button.onclick = () => {
      const state = progress[station][current];
      if (state.solved || state.wrong.includes(i)) return;
      if (i === item.correct) state.solved = true;
      else state.wrong.push(i);
      updateProgress();
      feedback(item, state);
    };
  });
  $('.go').onclick = () => { next(); focusSection('check-title'); };
  feedback(item, progress[station][current]);
}

function feedback(item, state) {
  body.querySelectorAll('[data-choice]').forEach((button,i) => {
    button.disabled = state.solved || state.wrong.includes(i);
    if (state.wrong.includes(i)) button.classList.add('miss');
    if (state.solved && i === item.correct) button.classList.add('hit');
  });
  $('.go').hidden = !state.solved;
  const message = body.querySelector('[role=status]');
  if (state.solved) message.innerHTML = '答對了！' + format(item.explanation);
  else if (state.wrong.length) message.innerHTML = '再想一想。' + format(item.hint);
}

function showReview() {
  const group = progress[station];
  const misses = group.filter(q => q.wrong.length);
  const first = group.filter(q => !q.reviewed && !q.wrong.length).length;
  const label = q => q.wrong.length ? '再複習' : q.reviewed ? '重練答對' : '一次答對';
  body.innerHTML = `<h3>完成 5 題！其中 ${first} 題一次答對，${5 - first} 題練習後答對。</h3>
    ${sets[station].map((q,i) => `<details><summary>${label(group[i])} · ${format(q.prompt)}</summary>
    <p>答案是「${format(q.choices[q.correct])}」。${format(q.explanation)}</p></details>`).join('')}
    <div class="review-actions"><button id="retry">${misses.length ? '再練答錯的 ' + misses.length + ' 題' : '重練這 5 題'}</button>
    <button class="go">下一步 →</button></div>`;
  $('#retry').onclick = () => {
    progress[station] = group.map(q => {
      if (!misses.length) return blank();
      return q.wrong.length ? { ...blank(), reviewed: true } : q;
    });
    updateProgress();
    next();
    focusSection('check-title');
  };
  const target = progress.findIndex(g => g.some(q => !q.solved));
  $('.go').textContent = target < 0 ? '前往綜合挑戰 →' : '前往「' + topics[target][0] + '」→';
  $('.go').onclick = () => {
    if (target < 0) location.hash = 'island';
    else { openStation(target); focusSection('topic'); }
  };
}

function focusSection(id) {
  const heading = $('#' + id);
  heading.focus({preventScroll:true});
  heading.closest('section').scrollIntoView();
}

$('.steps').onclick = event => {
  const link = event.target.closest('[data-station]');
  if (!link) return;
  event.preventDefault();
  openStation(Number(link.dataset.station));
  focusSection('topic');
};
openStation(0);
