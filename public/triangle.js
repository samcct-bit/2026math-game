import { mountWorkbench } from './triangle-workbench.js';
import { mountCongruencePractice } from './triangle-congruence.js';
const strips=[{n:5,q:1,name:'橘色',color:'#eb945c'},{n:7.07,q:2,name:'紫色',color:'#9169a4'},{n:8.66,q:3,name:'綠色',color:'#4e9a7b'},{n:10,q:4,name:'黃色',color:'#e6bb4a'},{n:12.24,q:6,name:'藍色',color:'#557bb0'},{n:14.14,q:8,name:'紅色',color:'#d66b60'}];
const sets={classic:[5,7.07,8.66,12.24],all:strips.map(s=>s.n)};
let setMode='classic';
const $=s=>document.querySelector(s);
const storageKey='triangle-collection-v2:';
let selected=[], collection=[];
function loadCollection(){try { const data=JSON.parse(sessionStorage.getItem(storageKey+setMode)||'[]'); collection=Array.isArray(data)?[...new Set(data)].filter(k=>{const a=k.split('-').map(Number);return a.length===3&&a.every(n=>sets[setMode].includes(n))&&a[0]<=a[1]&&a[1]<=a[2]&&valid(a)}):[]; } catch {collection=[]}}
function total(){return setMode==='classic'?18:49}
const classificationKey = 'triangle-classification-v1:';
let mode = 'side', quizIndex = -1, answered = false, replaying = false;
let classified = {};

const rules = {
  side: {
    label: '依邊長',
    title: '看一看，這個三角形的邊有什麼特徵？',
    choices: ['三邊一樣長', '只有兩邊一樣長', '三邊都不一樣長'],
    categories: ['正三角形', '等腰三角形', '三邊不等長三角形'],
    details: ['這是正三角形，也叫等邊三角形。', '這是等腰三角形，兩條一樣長的邊叫做腰。', '這是三邊都不等長的三角形。'],
    classify: sideType
  },
  angle: {
    label: '依最大角',
    title: '找出最大的角，它和直角比起來如何？',
    choices: ['比直角小：銳角三角形', '等於直角：直角三角形', '比直角大：鈍角三角形'],
    categories: ['銳角三角形', '直角三角形', '鈍角三角形'],
    details: ['三個角都比直角小。', '有一個角是直角。', '有一個角比直角大。'],
    classify: angleType
  },
  equal: {
    label: '依等角數',
    title: '看一看，這個三角形有幾個一樣大的角？',
    choices: ['三個角一樣大', '只有兩個角一樣大', '三個角都不一樣大'],
    details: ['三邊一樣長，三個角也一樣大。', '有兩邊一樣長，也有兩個角一樣大。', '三邊不一樣長，三個角也都不一樣大。'],
    classify: sideType
  },
  rightIsosceles: {
    label: '等腰直角辨認',
    title: '這個三角形同時有兩條等長的邊和一個直角嗎？',
    choices: ['是等腰直角三角形', '不是等腰直角三角形'],
    categories: ['等腰直角三角形', '其他三角形'],
    details: ['兩條等長的邊夾成一個直角。', '等長的兩邊和直角要同時出現，才能歸到等腰直角三角形。'],
    classify: sides => sideType(sides) === 1 && angleType(sides) === 1 ? 0 : 1
  }
};

function loadClassifications() {
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(classificationKey + setMode)); } catch {}
  classified = Object.fromEntries(Object.keys(rules).map(ruleId => {
    const ids = Array.isArray(saved?.[ruleId]) ? saved[ruleId] : [];
    return [ruleId, new Set(ids.filter(id => collection.includes(id)))];
  }));
}

function rememberClassification(id) {
  classified[mode].add(id);
  try {
    const saved = Object.fromEntries(Object.entries(classified).map(([ruleId, ids]) => [ruleId, [...ids]]));
    sessionStorage.setItem(classificationKey + setMode, JSON.stringify(saved));
  } catch {}
}

const discoveryNumber = index => String(index + 1).padStart(2, '0');

function key(a){return [...a].sort((x,y)=>x-y).join('-')}
function valid(a){let x=[...a].sort((p,q)=>p-q);return x.length===3&&x[0]+x[1]>x[2]}
function sideType(a){let n=new Set(a).size;return n===1?0:n===2?1:2}
function angleType(a){let [x,y,z]=[...a].sort((p,q)=>p-q);let d=strips.find(s=>s.n===x).q+strips.find(s=>s.n===y).q-strips.find(s=>s.n===z).q;return d>0?0:d===0?1:2}
function triangle(sides, markRightAngle = false) {
  const [left, right, base] = [...sides].sort((a, b) => a - b);
  const offset = (left ** 2 + base ** 2 - right ** 2) / (2 * base);
  const height = Math.sqrt(Math.max(0, left ** 2 - offset ** 2));
  const scale = Math.min(200 / base, 135 / height);
  const x = (250 - base * scale) / 2;
  const y = (180 + height * scale) / 2;
  const vertices = [[x, y], [x + base * scale, y], [x + offset * scale, y - height * scale]];
  const [cornerX, cornerY] = vertices[2];
  const mark = markRightAngle ? vertices.slice(0, 2).map(([edgeX, edgeY]) => {
    const length = Math.hypot(edgeX - cornerX, edgeY - cornerY);
    return [(edgeX - cornerX) * 13 / length, (edgeY - cornerY) * 13 / length];
  }) : null;
  const rightAngle = mark ? `<polyline points="${[
    [cornerX + mark[0][0], cornerY + mark[0][1]],
    [cornerX + mark[0][0] + mark[1][0], cornerY + mark[0][1] + mark[1][1]],
    [cornerX + mark[1][0], cornerY + mark[1][1]]
  ].map(point => point.join(',')).join(' ')}" fill="none" stroke="#263d38" stroke-width="2.5"/>` : '';
  const colors = [base, right, left].map(length => strips.find(strip => strip.n === length).color);
  const label = sides.map(length => strips.find(strip => strip.n === length).name).join('、');
  return `<svg viewBox="0 0 250 180" role="img" aria-label="${label}扣條組成的三角形${markRightAngle ? '，標有直角記號' : ''}">
    <polygon points="${vertices.map(point => point.join(',')).join(' ')}" fill="#fff9e9"/>
    ${vertices.map(([x1, y1], i) => {
      const [x2, y2] = vertices[(i + 1) % 3];
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${colors[i]}" stroke-width="9" stroke-linecap="round"/>`;
    }).join('')}
    ${rightAngle}
    <g fill="white" stroke="#72877b" stroke-width="1">${vertices.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="3"/>`).join('')}</g>
  </svg>`;
}
function renderStrips(){$('#strips').innerHTML=strips.filter(s=>sets[setMode].includes(s.n)).map(s=>`<button class="strip" type="button" data-length="${s.n}" aria-label="加入${s.name}扣條，長度 ${s.n} 公分"><span class="strip-name">${s.name} ${s.n} cm</span><span class="stick" style="width:${s.n*8}px;background:${s.color}"></span></button>`).join('')}
function renderBuild(message){
  selected=workbench.model.rods.map(r=>r.n);
  $('#slots').innerHTML=Array.from({length:3},(_,i)=>selected[i]?`<div class="slot filled"><button type="button" data-remove="${i}" aria-label="移除第 ${i+1} 根扣條">${strips.find(s=>s.n===selected[i]).name} ${selected[i]} cm ✕</button></div>`:`<div class="slot">第 ${i+1} 根待加入</div>`).join('');
  const closed=workbench.model.closed()&&valid(selected), result=$('#result');
  result.classList.toggle('error',selected.length===3&&!valid(selected));
  result.textContent=closed?(collection.includes(key(selected))?'這個組合已經在你的圖鑑裡囉！':'成功拼成三角形！可以收進圖鑑了。'):message||(selected.length<3?`已加入 ${selected.length} / 3 根，拖曳本體移動、拖曳白色端點旋轉。`:!valid(selected)?'這三根無法圍成三角形，請換一根再試試看。':`已接好 ${workbench.model.links.length} / 3 個接點，繼續旋轉扣條來拼接。`);
  $('#save').disabled=!closed||collection.includes(key(selected));
}
const workbench=mountWorkbench($('#canvas'),strips,(_model,message)=>renderBuild(message));
function renderGallery(){ $('#count').textContent=collection.length;$('#progress').style.width=`${collection.length/total()*100}%`;$('#gallery').innerHTML=Array.from({length:total()},(_,i)=>{let k=collection[i];if(!k)return `<div class="gallery-card empty" aria-label="等待發現的三角形">＋</div>`;let a=k.split('-').map(Number);return `<div class="gallery-card">${triangle(a)}<strong>發現 ${discoveryNumber(i)}</strong>${a.map(n=>strips.find(s=>s.n===n).name).join('・')}</div>`}).join('')}
function renderOverview() {
  const overview = $('#classification-results');
  const opened = new Set([...overview.querySelectorAll('details[open]')].map(node => node.dataset.category));
  $('#classification-set').textContent = setMode === 'classic' ? '教材四色' : '完整六色';
  if (!collection.length) {
    overview.innerHTML = '<p class="classification-empty">圖鑑還沒有三角形。先收集，再完成分類，就能在這裡看見結果。</p>';
    return;
  }

  overview.innerHTML = Object.entries(rules).map(([ruleId, rule]) => {
    const groups = rule.choices.map(() => []);
    collection.forEach((id, index) => {
      if (!classified[ruleId].has(id)) return;
      const sides = id.split('-').map(Number);
      groups[rule.classify(sides)].push({ sides, index });
    });
    const count = classified[ruleId].size;
    return `<section class="classification-rule" aria-labelledby="overview-${ruleId}">
      <div class="classification-rule-head">
        <h4 id="overview-${ruleId}">${rule.label}</h4>
        <p><strong>${count}／${collection.length}</strong> 個已分類${count === collection.length ? ' · 已完成' : ''}</p>
      </div>
      <div class="classification-categories">${groups.map((items, index) => {
        const name = (rule.categories || rule.choices)[index];
        const label = `<span>${name}</span><strong>${items.length} 個</strong>`;
        if (!items.length) return `<div class="classification-category"><div class="category-label">${label}</div></div>`;
        const category = `${ruleId}-${index}`;
        return `<details class="classification-category" data-category="${category}" ${opened.has(category) ? 'open' : ''}>
          <summary class="category-label">${label}</summary>
          <ul class="classification-shapes">${items.map(({ sides, index }) => `<li>
            ${triangle(sides, ruleId === 'rightIsosceles' && angleType(sides) === 1)}
            <strong>發現 ${discoveryNumber(index)}</strong>
            <span>${sides.join('・')} cm</span>
          </li>`).join('')}</ul>
        </details>`;
      }).join('')}</div>
    </section>`;
  }).join('');
}

function renderQuiz() {
  document.querySelectorAll('#modes button').forEach(button => {
    const active = button.dataset.mode === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const el = $('#quiz');
  if (!collection.length) {
    el.innerHTML = '<div class="quiz-empty">先到工作台拼出三角形，收進圖鑑後就能開始分類囉！</div>';
    return;
  }
  if (quizIndex < 0 || quizIndex >= collection.length) {
    el.innerHTML = `<div class="quiz-empty">
      <p>✦ 你完成了「${rules[mode].label}」的所有圖鑑練習！</p>
      <div class="classification-actions">
        <a class="primary" href="#classification-overview">查看分類一覽表 ↓</a>
        <button type="button" class="review-button" id="restart">再練習一次</button>
      </div>
    </div>`;
    return;
  }
  const sides = collection[quizIndex].split('-').map(Number);
  const rule = rules[mode];
  el.innerHTML = `<div class="quiz-layout">
    <div class="quiz-figure">${triangle(sides, mode === 'rightIsosceles' && angleType(sides) === 1)}<span id="quiz-caption">發現 ${discoveryNumber(quizIndex)}／圖鑑共 ${collection.length} 個</span></div>
    <div>
      <h3>${rule.title}</h3>
      <p class="quiz-instruction">${mode === 'rightIsosceles'
        ? '有直角時，圖上會標出直角記號。也請看看有沒有兩根一樣長的扣條。'
        : '仔細觀察後，選擇一個答案。'}</p>
      <div class="answers">${rule.choices.map((choice, index) => `<button type="button" data-answer="${index}">${choice}</button>`).join('')}</div>
      <div class="feedback" aria-live="polite"></div>
      <button type="button" class="primary" id="next" hidden>下一個三角形 →</button>
    </div>
  </div>`;
}

function resumeClassification() {
  replaying = false;
  answered = false;
  quizIndex = collection.findIndex(id => !classified[mode].has(id));
  renderQuiz();
}

$('#slots').addEventListener('click', event => {
  const button = event.target.closest('[data-remove]');
  if (button) workbench.remove(Number(button.dataset.remove));
});
$('#clear').onclick = () => workbench.clear();
$('#save').onclick = () => {
  const id = key(selected);
  if (!workbench.model.closed() || !valid(selected) || collection.includes(id)) return;
  const wasComplete = quizIndex < 0 || quizIndex >= collection.length;
  collection.push(id);
  sessionStorage.setItem(storageKey + setMode, JSON.stringify(collection));
  renderGallery();
  renderBuild();
  renderOverview();
  if (wasComplete) resumeClassification();
  else $('#quiz-caption').textContent = `發現 ${discoveryNumber(quizIndex)}／圖鑑共 ${collection.length} 個`;
};
$('#modes').onclick = event => {
  const button = event.target.closest('[data-mode]');
  if (!button || button.dataset.mode === mode) return;
  mode = button.dataset.mode;
  resumeClassification();
};
$('#quiz').onclick = event => {
  if (event.target.id === 'restart') {
    replaying = true;
    answered = false;
    quizIndex = 0;
    renderQuiz();
    $('#quiz .answers button')?.focus();
    return;
  }
  if (event.target.id === 'next' && answered) {
    if (replaying) {
      quizIndex++;
      answered = false;
      renderQuiz();
    } else resumeClassification();
    if (quizIndex < 0 || quizIndex >= collection.length) {
      const overview = $('#classification-overview');
      overview.focus({ preventScroll: true });
      overview.scrollIntoView({ block: 'start' });
    } else $('#quiz .answers button')?.focus();
    return;
  }
  const answer = event.target.closest('[data-answer]');
  if (!answer || answered) return;
  const id = collection[quizIndex];
  const rule = rules[mode];
  const correct = rule.classify(id.split('-').map(Number));
  if (Number(answer.dataset.answer) !== correct) {
    $('.feedback').textContent = '再觀察一下，換個答案試試看！';
    return;
  }
  answered = true;
  rememberClassification(id);
  renderOverview();
  $('.feedback').textContent = '答對了！' + rule.details[correct];
  const next = $('#next');
  if (replaying ? quizIndex === collection.length - 1 : classified[mode].size === collection.length) {
    next.textContent = '查看完成結果 →';
  }
  next.hidden = false;
};
$('#set-modes').addEventListener('click', event => {
  const button = event.target.closest('[data-set]');
  if (!button || button.dataset.set === setMode) return;
  setMode = button.dataset.set;
  workbench.clear();
  loadCollection();
  loadClassifications();
  document.querySelectorAll('#set-modes button').forEach(tab => tab.classList.toggle('active', tab.dataset.set === setMode));
  $('#total').textContent = total();
  $('#set-description').textContent = setMode === 'classic'
    ? '教材活動使用橘、紫、綠、藍四種扣條，找出 18 種組合。'
    : '使用整盒六種扣條，探索 49 種可以圍成三角形的組合。';
  renderStrips();
  renderBuild();
  renderGallery();
  renderOverview();
  resumeClassification();
});
loadCollection();
loadClassifications();
renderStrips();
renderBuild();
renderGallery();
renderOverview();
resumeClassification();
mountCongruencePractice($('#congruence-practice'));

const workbenchPanel=document.querySelector('.workbench');
const expandButton=document.querySelector('#expand-workbench');
let savedScroll=0;
function setExpanded(open){
  if(open)savedScroll=window.scrollY;
  workbenchPanel.classList.toggle('is-expanded',open);document.body.classList.toggle('workbench-expanded',open);
  workbenchPanel.setAttribute('role',open?'dialog':'group');workbenchPanel.setAttribute('aria-label','扣條拼接工作台');if(open)workbenchPanel.setAttribute('aria-modal','true');else workbenchPanel.removeAttribute('aria-modal');
  expandButton.setAttribute('aria-expanded',String(open));expandButton.textContent=open?'縮小工作台':'放大工作台';
  if(!open){window.scrollTo(0,savedScroll);expandButton.focus();}
}
expandButton.addEventListener('click',()=>setExpanded(!workbenchPanel.classList.contains('is-expanded')));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&workbenchPanel.classList.contains('is-expanded'))setExpanded(false)});

workbenchPanel.addEventListener('keydown',e=>{
  if(e.key!=='Tab'||!workbenchPanel.classList.contains('is-expanded'))return;
  const focusable=[...workbenchPanel.querySelectorAll('button:not(:disabled),[tabindex="0"]')].filter(el=>el.getClientRects().length);
  const first=focusable[0],last=focusable.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
});
