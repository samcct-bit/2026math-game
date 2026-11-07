import { mountWorkbench } from './triangle-workbench.js';
const strips=[{n:5,q:1,name:'橘色',color:'#eb945c'},{n:7.07,q:2,name:'紫色',color:'#9169a4'},{n:8.66,q:3,name:'綠色',color:'#4e9a7b'},{n:10,q:4,name:'黃色',color:'#e6bb4a'},{n:12.24,q:6,name:'藍色',color:'#557bb0'},{n:14.14,q:8,name:'紅色',color:'#d66b60'}];
const sets={classic:[5,7.07,8.66,12.24],all:strips.map(s=>s.n)};
let setMode='classic';
const $=s=>document.querySelector(s);
const storageKey='triangle-collection-v2:';
let selected=[], collection=[];
function loadCollection(){try { const data=JSON.parse(sessionStorage.getItem(storageKey+setMode)||'[]'); collection=Array.isArray(data)?[...new Set(data)].filter(k=>{const a=k.split('-').map(Number);return a.length===3&&a.every(n=>sets[setMode].includes(n))&&a[0]<=a[1]&&a[1]<=a[2]&&valid(a)}):[]; } catch {collection=[]}}
function total(){return setMode==='classic'?18:49}
let mode='side', quizIndex=0, answered=false;
const rules={side:{title:'看一看，這個三角形的邊有什麼特徵？',choices:['三邊一樣長','只有兩邊一樣長','三邊都不一樣長']},angle:{title:'找出最大的角，它和直角比起來如何？',choices:['比直角小：銳角三角形','等於直角：直角三角形','比直角大：鈍角三角形']},equal:{title:'看一看，這個三角形有幾個一樣大的角？',choices:['三個角一樣大','只有兩個角一樣大','三個角都不一樣大']}};
function key(a){return [...a].sort((x,y)=>x-y).join('-')}
function valid(a){let x=[...a].sort((p,q)=>p-q);return x.length===3&&x[0]+x[1]>x[2]}
function sideType(a){let n=new Set(a).size;return n===1?0:n===2?1:2}
function angleType(a){let [x,y,z]=[...a].sort((p,q)=>p-q);let d=strips.find(s=>s.n===x).q+strips.find(s=>s.n===y).q-strips.find(s=>s.n===z).q;return d>0?0:d===0?1:2}
function triangle(a){const [base,right,left]=a;const x=(left*left+base*base-right*right)/(2*base), y=Math.sqrt(Math.max(0,left*left-x*x));const scale=Math.min(200/base,135/y);const bx=25,by=160, px=bx+x*scale, py=by-y*scale, ex=bx+base*scale;const points=[[bx,by,ex,by],[ex,by,px,py],[px,py,bx,by]];return `<svg viewBox="0 0 250 180" role="img" aria-label="${a.map(n=>strips.find(s=>s.n===n).name).join('、')}扣條組成的三角形"><path d="M${bx} ${by} L${ex} ${by} L${px} ${py} Z" fill="#fff9e9"/>${points.map((p,i)=>`<line x1="${p[0]}" y1="${p[1]}" x2="${p[2]}" y2="${p[3]}" stroke="${strips.find(s=>s.n===a[i]).color}" stroke-width="9" stroke-linecap="round"/>`).join('')}<g fill="white" stroke="#72877b" stroke-width="1"><circle cx="${bx}" cy="${by}" r="3"/><circle cx="${ex}" cy="${by}" r="3"/><circle cx="${px}" cy="${py}" r="3"/></g></svg>`}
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
function renderGallery(){ $('#count').textContent=collection.length;$('#progress').style.width=`${collection.length/total()*100}%`;$('#gallery').innerHTML=Array.from({length:total()},(_,i)=>{let k=collection[i];if(!k)return `<div class="gallery-card empty" aria-label="等待發現的三角形">＋</div>`;let a=k.split('-').map(Number);return `<div class="gallery-card">${triangle(a)}<strong>發現 ${String(i+1).padStart(2,'0')}</strong>${a.map(n=>strips.find(s=>s.n===n).name).join('・')}</div>`}).join('')}
function renderQuiz(){document.querySelectorAll('#modes button').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));let el=$('#quiz');if(!collection.length){el.innerHTML='<div class="quiz-empty">先到工作台拼出三角形，收進圖鑑後就能開始分類囉！</div>';return}if(quizIndex>=collection.length){el.innerHTML=`<div class="quiz-empty">✦ 你完成了這個規則的所有圖鑑練習！<br><br><button class="primary" id="restart">再練習一次</button></div>`;return}let a=collection[quizIndex].split('-').map(Number);let rule=rules[mode];el.innerHTML=`<div class="quiz-layout"><div class="quiz-figure">${triangle(a)}圖鑑中的第 ${quizIndex+1} / ${collection.length} 個</div><div><h3>${rule.title}</h3><p style="color:#9aa99f;font-size:12px">仔細觀察後，選擇一個答案。</p><div class="answers">${rule.choices.map((c,i)=>`<button type="button" data-answer="${i}">${c} <span style="float:right">↗</span></button>`).join('')}</div><div class="feedback" aria-live="polite"></div><button class="primary" id="next" hidden>下一個三角形 →</button></div></div>`}
function add(n){workbench.add(n)}
$('#slots').addEventListener('click',e=>{let b=e.target.closest('[data-remove]');if(b){workbench.remove(Number(b.dataset.remove))}});$('#clear').onclick=()=>workbench.clear();$('#save').onclick=()=>{if(workbench.model.closed()&&valid(selected)&&!collection.includes(key(selected))){collection.push(key(selected));sessionStorage.setItem(storageKey+setMode,JSON.stringify(collection));renderGallery();renderBuild();if(quizIndex>=collection.length-1)renderQuiz()}};$('#modes').onclick=e=>{let b=e.target.closest('[data-mode]');if(b){mode=b.dataset.mode;quizIndex=0;answered=false;renderQuiz()}};$('#quiz').onclick=e=>{let answer=e.target.closest('[data-answer]');if(answer&&!answered){let a=collection[quizIndex].split('-').map(Number),correct=mode==='angle'?angleType(a):sideType(a);let fb=$('.feedback');if(Number(answer.dataset.answer)===correct){answered=true;let detail=mode==='angle'?['三個角都比直角小。','有一個角是直角。','有一個角比直角大。'][correct]:mode==='equal'?['三邊一樣長，三個角也一樣大。','有兩邊一樣長，也有兩個角一樣大。','三邊不一樣長，三個角也都不一樣大。'][correct]:['這是正三角形，也叫等邊三角形。','這是等腰三角形，兩條一樣長的邊叫做腰。','這是三邊都不等長的三角形。'][correct];fb.textContent='答對了！'+detail;$('#next').hidden=false}else fb.textContent='再觀察一下，換個答案試試看！'}if(e.target.id==='next'){quizIndex++;answered=false;renderQuiz()}if(e.target.id==='restart'){quizIndex=0;answered=false;renderQuiz()}};
$('#set-modes').addEventListener('click',e=>{const button=e.target.closest('[data-set]');if(!button||button.dataset.set===setMode)return;setMode=button.dataset.set;workbench.clear();quizIndex=0;answered=false;loadCollection();document.querySelectorAll('#set-modes button').forEach(b=>b.classList.toggle('active',b.dataset.set===setMode));$('#total').textContent=total();$('#set-description').textContent=setMode==='classic'?'教材活動使用橘、紫、綠、藍四種扣條，找出 18 種組合。':'使用整盒六種扣條，探索 49 種可以圍成三角形的組合。';renderStrips();renderBuild();renderGallery();renderQuiz()});
loadCollection();renderStrips();renderBuild();renderGallery();renderQuiz();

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
