export const congruenceCases = [
  { a: [4, 5, 6], b: [4, 5, 6], turn: 120, flip: true },
  { a: [4, 4, 4], b: [6, 6, 6], turn: 60, flip: false },
  { a: [3, 4, 5], b: [4, 4, 4], turn: 90, flip: true },
  { a: [3, 4, 5], b: [3, 4, 5], turn: 150, flip: false },
  { a: [5, 5, 8], b: [5, 5, 6], turn: 150, flip: true },
  { a: [4, 6, 7], b: [4, 6, 7], turn: 210, flip: true },
  { a: [3, 4, 5], b: [6, 8, 10], turn: 180, flip: false },
  { a: [5, 7, 8], b: [5, 7, 8], turn: 30, flip: true },
  { a: [4, 5, 7], b: [5, 5, 6], turn: 120, flip: false },
  { a: [5, 6, 9], b: [5, 6, 9], turn: 240, flip: true }
];

export function areCongruent({ a, b }) {
  const sortedB = [...b].sort((first, second) => first - second);
  return a.length === b.length && [...a].sort((first, second) => first - second)
    .every((length, index) => length === sortedB[index]);
}

const displayLengths = sides => sides.join('、') + ' 公分';

function outline([left, right, base], { color, turn = 0, flip = false, dashed = false, alignBase = false }) {
  const offset = (left ** 2 + base ** 2 - right ** 2) / (2 * base);
  const height = Math.sqrt(left ** 2 - offset ** 2);
  const scale = 12;
  const halfBase = base * scale / 2;
  const y = alignBase ? 0 : height * scale / 2;
  const points = [[-halfBase, y], [halfBase, y], [offset * scale - halfBase, y - height * scale]];
  return `<polygon points="${points.map(point => point.join(',')).join(' ')}"
    transform="translate(100 ${alignBase ? 132 : 92}) rotate(${turn}) scale(${flip ? -1 : 1} 1)"
    fill="${color}" fill-opacity=".12" stroke="${color}" stroke-width="3.5"
    stroke-linejoin="round" ${dashed ? 'stroke-dasharray="7 4"' : ''}/>`;
}

export function congruencePair(item, { lengths = true, turn = item.turn, flip = item.flip } = {}) {
  return `<div class="congruence-pair">${[
    ['甲', item.a, { color: '#32678a' }],
    ['乙', item.b, { color: '#a74b32', turn, flip }]
  ].map(([name, sides, options]) => `<figure>
    <svg viewBox="0 0 200 184" role="img" aria-label="三角形${name}${lengths ? '，邊長 ' + displayLengths(sides) : ''}">
      ${outline(sides, options)}
    </svg>
    <figcaption><strong>三角形${name}</strong>${lengths ? '<span>邊長 ' + displayLengths(sides) + '</span>' : ''}</figcaption>
  </figure>`).join('')}</div>`;
}

function congruenceOverlay(item) {
  return `<figure class="congruence-overlay">
    <svg viewBox="0 0 200 184" role="img" aria-label="三角形甲與乙的疊合比較">
      ${outline(item.a, { color: '#32678a', alignBase: true })}
      ${outline(item.b, { color: '#a74b32', dashed: true, alignBase: true })}
    </svg>
    <figcaption>甲是藍色實線，乙是橘色虛線。將最長邊對齊，看看三條邊能不能完全重合。</figcaption>
  </figure>`;
}

export function mountCongruencePractice(panel) {
  const examples = congruenceCases.slice(0, 4);
  const diagram = panel.querySelector('.congruence-diagram');
  const progress = panel.querySelector('.congruence-progress');
  const feedback = panel.querySelector('.congruence-feedback');
  const overlay = panel.querySelector('.congruence-overlay-slot');
  const lengthButton = panel.querySelector('[data-congruence="lengths"]');
  const overlayButton = panel.querySelector('[data-congruence="overlay"]');
  const nextButton = panel.querySelector('[data-congruence="next"]');
  const answerButtons = panel.querySelectorAll('[data-congruence-answer]');
  let index = 0, turn, flip, showLengths, answered, showingOverlay;

  function renderDiagram() {
    diagram.innerHTML = congruencePair(examples[index], { lengths: showLengths, turn, flip });
    lengthButton.setAttribute('aria-pressed', String(showLengths));
    lengthButton.textContent = showLengths ? '隱藏邊長' : '顯示邊長';
  }

  function startExample() {
    ({ turn, flip } = examples[index]);
    showLengths = false;
    answered = false;
    showingOverlay = false;
    progress.textContent = `第 ${index + 1}／${examples.length} 題`;
    feedback.textContent = '';
    feedback.classList.remove('correct');
    overlay.innerHTML = '';
    overlayButton.hidden = true;
    overlayButton.textContent = '疊合比較';
    overlayButton.setAttribute('aria-expanded', 'false');
    nextButton.hidden = true;
    nextButton.textContent = index + 1 === examples.length ? '再練習一次' : '下一題 →';
    answerButtons.forEach(button => button.disabled = false);
    renderDiagram();
  }

  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const item = examples[index];
    switch (button.dataset.congruence) {
      case 'rotate':
        turn = (turn + 30) % 360;
        renderDiagram();
        return;
      case 'flip':
        flip = !flip;
        renderDiagram();
        return;
      case 'lengths':
        showLengths = !showLengths;
        renderDiagram();
        return;
      case 'overlay':
        showingOverlay = !showingOverlay;
        overlay.innerHTML = showingOverlay ? congruenceOverlay(item) : '';
        overlayButton.textContent = showingOverlay ? '收起疊合圖' : '疊合比較';
        overlayButton.setAttribute('aria-expanded', String(showingOverlay));
        return;
      case 'next':
        index = (index + 1) % examples.length;
        startExample();
        panel.querySelector('[data-congruence="rotate"]').focus();
        return;
    }
    if (button.dataset.congruenceAnswer === undefined || answered) return;
    answered = true;
    const congruent = areCongruent(item);
    const correct = (button.dataset.congruenceAnswer === 'yes') === congruent;
    const explanation = congruent
      ? '三組對應邊都一樣長，移動、旋轉或翻面後可以完全重合。'
      : '至少有一組對應邊長不同，兩個三角形無法完全重合。';
    feedback.textContent = (correct ? '答對了！' : '再看看對應邊。') + explanation;
    feedback.classList.toggle('correct', correct);
    answerButtons.forEach(answer => answer.disabled = true);
    overlayButton.hidden = false;
    nextButton.hidden = false;
    overlayButton.focus();
  });
  startExample();
}
