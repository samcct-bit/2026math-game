const tasks = [
  [[4, 3], [3, 2], [6, 2]],
  [[4, 3, '等於'], [5, 5, '大於'], [6, 7, '小於']],
  [[4, 11], [5, 10], [6, 8]],
  [[5, 13], [4, 8], [6, 11]],
  [[4, 7, 5], [5, 6, 9], [6, 8, 8]]
];

function button(key, label, attrs = '') {
  return `<button type="button" data-do="${key}" ${attrs}>${label}</button>`;
}

// Each outlined bar is one unit. In the ribbon activity, every row uses the same scale.
function bars(n, d, count = Math.ceil(n / d)) {
  return `<div class="fl-bars" aria-hidden="true">${Array.from({ length: count }, (_, i) =>
    `<div class="fl-bar">${Array.from({ length: d }, (_, j) =>
      `<i class="${i * d + j < n ? 'fl-full' : ''}"></i>`).join('')}</div>`).join('')}</div>`;
}

function loose(n) {
  return `<div class="fl-loose" aria-hidden="true">${'<i></i>'.repeat(n)}</div>`;
}

export function mountLab(root, index, format) {
  let step = 0;
  let value, selected, answer, show;
  const list = tasks[index];
  const fraction = (n, d) => format(`${n}/${d}`);
  const mixed = (n, d) => n % d ? format(`${Math.floor(n / d)}又${n % d}/${d}`) : String(n / d);

  function reset() {
    value = index === 1 ? list[step][1] : 0;
    selected = new Set();
    answer = '';
    show = false;
  }

  function render(focusKey) {
    const [d, n, target] = list[step];
    let goal, drawing, controls, note, done;
    if (index === 0) {
      const size = 12 / d;
      const count = selected.size;
      goal = `一盒有 12 片餅乾，平分成 ${d} 份。點選幾份，湊出 ${fraction(n, d)} 盒。`;
      drawing = `<div class="fl-box">${Array.from({ length: d }, (_, i) =>
        button(`group${i}`, '<i></i>'.repeat(size), `aria-label="第 ${i + 1} 份，${size} 片" aria-pressed="${selected.has(i)}"`)
      ).join('')}</div>`;
      controls = `每份 ${size} 片　已選 ${count} 份，共 ${count * size} 片`;
      done = count === n;
      note = done ? `${fraction(n, d)} 盒就是 ${size} × ${n} ＝ ${count * size} 片。分母表示整盒平分成幾份。`
        : count > n ? '多選了！再點一下已選的那份，就能放回去。'
        : `每一份是 ${fraction(1, d)} 盒。還要選 ${n - count} 份。`;
    } else if (index === 1) {
      goal = `每條平分成 ${d} 格。調整塗色格數，讓塗色部分${target} 1 條，再選出分數的種類。`;
      const kind = value < d ? '真分數' : '假分數';
      const relation = value < d ? '小於' : value === d ? '等於' : '大於';
      drawing = `${bars(value, d, 2)}<div class="fl-actions">
        ${button('minus', '− 1 格', value === 1 ? 'disabled' : '')}
        <strong>${fraction(value, d)} 條</strong>
        ${button('plus', '＋ 1 格', value === d * 2 ? 'disabled' : '')}</div>`;
      controls = button('真分數', '真分數') + button('假分數', '假分數');
      done = answer === kind && relation === target;
      note = `塗了 ${value} 格，${relation} 1 條。`;
      if (relation !== target) note += `請先調整到${target} 1 條。`;
      else if (!answer) note += '分子和分母，哪個大？還是一樣大？';
      else note += `${done ? '' : '再想想！'}分子 ${value} ${relation}分母 ${d}，所以是${kind}。`;
    } else if (index === 2 || index === 3) {
      const pack = index === 2;
      const whole = Math.floor(n / d);
      const boxes = pack ? value : whole - value;
      const pieces = n - boxes * d;
      const start = pack ? fraction(n, d) : mixed(n, d);
      done = value === whole;
      goal = `每盒裝 ${d} 塊巧克力。${pack ? `把 ${start} 盒的巧克力盡量裝成整盒，還剩幾塊？` : `把 ${start} 盒全拆成散塊，換成假分數是多少盒？`}`;
      drawing = `<div class="fl-trays" style="--fl-tray-width:${28 * d + 4}px"><div>整盒 · ${boxes} 盒${bars(boxes * d, d, whole)}</div>
        <div>散塊 · ${pieces} 塊${loose(pieces)}</div></div>`;
      controls = button('undo', '退回一步', value ? '' : 'disabled') +
        button('trade', pack ? `裝 ${d} 塊成 1 盒` : `拆 1 盒成 ${d} 塊`, done ? 'disabled' : '');
      const equation = pack ? `${n} ÷ ${d} ＝ ${whole}${n % d ? ' 餘 ' + n % d : '，剛好裝完'}`
        : `${whole} × ${d} ＋ ${n % d} ＝ ${n} 塊`;
      note = done ? `${equation}。所以 ${start} 盒 ＝ ${pack ? mixed(n, d) : fraction(n, d)} 盒。`
        : `1 盒 ＝ ${fraction(d, d)} 盒。現在有 ${boxes} 整盒和 ${pieces} 塊，每塊都是 ${fraction(1, d)} 盒。`;
    } else {
      const sign = n === target ? '＝' : n > target ? '＞' : '＜';
      goal = '美勞課要用兩條緞帶。每個大框代表 1 公尺，試著換個寫法，再比一比甲和乙的長度。';
      drawing = [n, target].map((length, i) =>
        `<div class="fl-ribbon"><b>${i ? '乙' : '甲'}　${i && !show ? mixed(length, d) : fraction(length, d)} 公尺</b>
        ${bars(length, d, 2)}</div>`).join('') +
        button('switch', show ? '把乙換回帶分數' : '把乙換成假分數');
      controls = ['＞', '＝', '＜'].map(s => button(s, `甲 ${s} 乙`)).join('');
      done = answer === sign;
      note = done ? `乙的 ${mixed(target, d)} 公尺就是 ${fraction(target, d)} 公尺。${n} ${sign} ${target}，所以甲 ${sign} 乙。`
        : `${answer ? '再看一次兩條緞帶的終點。' : ''}每小格都長 ${fraction(1, d)} 公尺，數一數兩條各有幾個塗色小格。`;
    }
    activity.innerHTML = `<div class="fl-menu">${list.map((_, i) => button('task' + i, '任務 ' + (i + 1),
      `aria-pressed="${step === i}"`)).join('')}${button('reset', '↺ 重來')}</div>
      <div class="fl-goal">${goal}</div><div class="fl-field">${drawing}</div>
      <div class="fl-actions">${controls}</div>`;
    feedback.innerHTML = `${done ? '✓ 成功！' : ''}${note}`;
    if (focusKey) {
      const btn = root.querySelector(`[data-do="${focusKey}"]`);
      (btn.disabled ? root.querySelector('[data-do="undo"]:enabled, [data-do="minus"]:enabled, [data-do="plus"]:enabled') : btn)?.focus({ preventScroll: true });
    }
  }

  root.innerHTML = '<div></div><div class="fl-note" role="status"></div>';
  const [activity, feedback] = root.children;
  root.onclick = event => {
    const key = event.target.closest('button')?.dataset.do;
    if (!key) return;
    if (key.startsWith('task') || key === 'reset') {
      if (key !== 'reset') step = Number(key.slice(4));
      reset();
    } else if (key.startsWith('group')) {
      const i = Number(key.slice(5));
      if (!selected.delete(i)) selected.add(i);
    } else if (key === 'switch') show = !show;
    else if (['minus', 'plus', 'trade', 'undo'].includes(key)) {
      value += key === 'minus' || key === 'undo' ? -1 : 1;
      answer = '';
    } else answer = key;
    render(key);
  };
  reset();
  render();
}
