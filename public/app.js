const UNITS = [
  { slug:'large-numbers', no:1, title:'一億以內的數', summary:'位值、讀寫大數、大小比較與大數加減', accent:'#0f766e', bg:'#e6faf6' },
  { slug:'multiplication', no:2, title:'整數的乘法', summary:'四位數、二位數與三四位數乘法', accent:'#2563eb', bg:'#eaf2ff' },
  { slug:'angles', no:3, title:'角度', summary:'量角器讀寫、角的分類與旋轉角', accent:'#7c3aed', bg:'#f3eaff' },
  { slug:'division', no:4, title:'整數的除法', summary:'估商、二位數除法與餘數驗算', accent:'#ea580c', bg:'#fff0e5' },
  { slug:'kilometers', no:5, title:'公里', summary:'公里、公尺、公分換算與長度計算', accent:'#d97706', bg:'#fff5dc' }
];
const TOTAL = 12, POINTS = 20, RECENT_ROUNDS = 3;
const $ = (s) => document.querySelector(s);
const app = $('#app');
const state = { student: null, unit: null, questions: [], index: 0, score: 0, answered: false };

function esc(v) { return String(v).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function getStudent() { try { return JSON.parse(sessionStorage.getItem('student') || 'null'); } catch { return null; } }
function setStudent(student) { state.student = student; sessionStorage.setItem('student', JSON.stringify(student)); updatePill(); }
function updatePill() { const pill = $('#studentPill'); if (!pill) return; const s = state.student || getStudent(); pill.hidden = !s; pill.textContent = s ? `${s.classNo} 班 ${s.studentNo} 號` : ''; }
function recentKey(unit) { return `recent:${unit}:${state.student?.classNo}:${state.student?.studentNo}`; }
function getRecent(unit) { try { return JSON.parse(sessionStorage.getItem(recentKey(unit)) || '[]'); } catch { return []; } }
function remember(unit, ids) { const next = [...getRecent(unit), ids].slice(-RECENT_ROUNDS); sessionStorage.setItem(recentKey(unit), JSON.stringify(next)); }
function hash(text) { let h=0; for (const c of text) h=(h*31+c.charCodeAt(0))|0; return Math.abs(h); }
function rand(seed, min, max) { return min + (seed % (max-min+1)); }
function q(id, prompt, answer, hint='請再想想題目中的位值與運算規則。') { return { id, prompt, answer, hint }; }
function buildQuestions(unit) {
  const prior = new Set(getRecent(unit.slug).flat()); let seed = Date.now() % 100000;
  const make = []; let guard = 0;
  while (make.length < TOTAL && guard++ < 300) {
    const n = make.length + 1; seed = (seed * 1664525 + 1013904223) % 2147483647;
    let item;
    if (unit.slug === 'large-numbers') {
      const a=rand(seed,10000,99999999), b=rand(seed>>3,10000,99999999); item = n%3===1 ? q(`read-${a}`, `請比較：${a.toLocaleString()} □ ${b.toLocaleString()}（填 >、< 或 =）`, a>b?'>':a<b?'<':'=', '先比較位數，再由最高位依序比較。') : n%3===2 ? q(`add-${a}-${b}`, `${a.toLocaleString()} ＋ ${b.toLocaleString()} ＝？`, a+b) : q(`sub-${a}-${b}`, `${Math.max(a,b).toLocaleString()} － ${Math.min(a,b).toLocaleString()} ＝？`, Math.max(a,b)-Math.min(a,b));
    } else if (unit.slug === 'multiplication') {
      const a=rand(seed,2,9999), b=rand(seed>>4,2,99); item=q(`mul-${a}-${b}`, `${a.toLocaleString()} × ${b} ＝？`, a*b, '可先算個位，再算十位，最後把部分積相加。');
    } else if (unit.slug === 'angles') {
      const choices=[10,25,45,70,90,120,135,160,180]; const deg=choices[rand(seed,0,choices.length-1)]; const kind=deg<90?'銳角':deg===90?'直角':deg<180?'鈍角':'平角'; item = n%2 ? q(`kind-${deg}`, `${deg}° 是哪一種角？（填：銳角、直角、鈍角或平角）`, kind, '0°<銳角<90°；直角=90°；90°<鈍角<180°；平角=180°。') : q(`angle-${deg}`, `平角 180° 減去 ${deg}° 等於幾度？`, 180-deg, '平角是 180°。');
    } else if (unit.slug === 'division') {
      const divisor=rand(seed,2,40), quotient=rand(seed>>2,2,90), remainder=rand(seed>>4,0,divisor-1), dividend=divisor*quotient+remainder; item=n%3===0?q(`div-${dividend}-${divisor}`, `${dividend} ÷ ${divisor} 的商是多少？`, quotient,'用「被除數＝除數×商＋餘數」檢查。'):q(`rem-${dividend}-${divisor}`, `${dividend} ÷ ${divisor} 的餘數是多少？`, remainder,'餘數一定小於除數。');
    } else {
      const km=rand(seed,1,9), m=rand(seed>>2,1,999); item=n%2?q(`km-m-${km}-${m}`, `${km} 公里 ${m} 公尺＝多少公尺？`, km*1000+m,'1 公里＝1000 公尺。'):q(`m-cm-${m}`, `${m} 公尺＝多少公分？`, m*100,'1 公尺＝100 公分。');
    }
    if (!prior.has(item.id) && !make.some(x=>x.id===item.id)) make.push(item);
  }
  return make;
}
function unitCard(unit) { return `<button class="unit-card" style="--unit-accent:${unit.accent};--unit-bg:${unit.bg}" data-unit="${unit.slug}"><div class="unit-number">${unit.no}</div><h3>${unit.title}</h3><p>${unit.summary}</p><span>開始闖關 →</span></button>`; }
function renderHome() {
  state.unit = null; app.innerHTML = `<section class="hero"><div class="hero-copy"><p class="eyebrow">五年級數學 × 闖關學習</p><h1>把重點整理，<br><span style="color:var(--teal)">玩成一場冒險。</span></h1><p>從大數到公里，五個單元各自是一座關卡島。輸入班級座號，立即開始你的 240 分挑戰！</p><div class="notice">每次挑戰會重新亂數出題；最近三次挑戰不會遇到同一題。</div></div><form class="login-card" id="loginForm"><h2>先報到，再出發</h2><p>只需要班級與座號，不必註冊帳號。</p><div class="field-row"><label>班級<input name="classNo" inputmode="numeric" maxlength="3" required placeholder="例：五年一班" /></label><label>座號<input name="studentNo" inputmode="numeric" maxlength="3" required placeholder="例：12" /></label></div><button class="primary" type="submit">進入單元選擇</button></form></section><section><div class="section-heading"><div><h2>選擇一座關卡島</h2><p>完成一局可上傳該單元排行榜</p></div></div><div class="units-grid">${UNITS.map(unitCard).join('')}</div></section>`;
  updatePill();
  $('#loginForm').addEventListener('submit', (e) => { e.preventDefault(); const data=new FormData(e.currentTarget); const classNo=String(data.get('classNo')).trim(); const studentNo=String(data.get('studentNo')).trim(); if (!classNo||!studentNo) return; setStudent({classNo,studentNo}); renderHome(); });
  document.querySelectorAll('[data-unit]').forEach((el) => el.addEventListener('click', () => { if (!state.student && !getStudent()) { $('#loginForm input')?.focus(); return; } state.student=state.student||getStudent(); startGame(el.dataset.unit); }));
}
async function leaderboard(unit, mount='#leaderboard') { const node=$(mount); if (!node) return; let rows=[]; try { const r=await fetch(`/api/scores?unit=${encodeURIComponent(unit.slug)}`); if (r.ok) rows=(await r.json()).scores||[]; } catch {} if (!rows.length) rows=JSON.parse(sessionStorage.getItem(`scores:${unit.slug}`)||'[]'); node.innerHTML=`<h2>🏆 前 10 名</h2><p>${unit.title}｜最高分排行榜</p>${rows.length?`<ol class="rank-list">${rows.slice(0,10).map((x,i)=>`<li><span class="rank">${i+1}</span><span>${esc(x.classNo)} 班 ${esc(x.studentNo)} 號</span><span class="rank-score">${x.score} 分</span></li>`).join('')}</ol>`:'<p>目前還沒有成績，成為第一位登榜者吧！</p>'}`; }
function startGame(slug) { state.unit=UNITS.find(x=>x.slug===slug); state.questions=buildQuestions(state.unit); remember(state.unit.slug,state.questions.map(x=>x.id)); state.index=0; state.score=0; state.answered=false; renderGame(); }
function renderGame() { const unit=state.unit; const item=state.questions[state.index]; app.innerHTML=`<div class="game-layout"><section class="game-card"><div class="game-head"><div><p class="eyebrow">單元 ${unit.no}｜${unit.title}</p><h1>第 ${state.index+1} 題</h1></div><div class="progress"><span>${state.score} / 240 分</span><div class="progress-bar"><i style="width:${(state.index/TOTAL)*100}%"></i></div></div></div><p class="question-meta">每題答對 +20 分</p><p class="question">${item.prompt}</p><form class="answer-form" id="answerForm"><input id="answer" autocomplete="off" aria-label="答案" required placeholder="輸入答案" /><button class="primary" type="submit">送出答案</button></form><p class="feedback" id="feedback" aria-live="polite"></p><button class="secondary" id="quitBtn" type="button">回到單元首頁</button></section><aside class="leaderboard" id="leaderboard"><p>載入排行榜中…</p></aside></div>`; leaderboard(unit); $('#answerForm').addEventListener('submit', submitAnswer); $('#quitBtn').addEventListener('click', renderHome); $('#answer').focus(); }
function normalize(v) { return String(v).trim().replace(/,/g,'').replace(/＞/g,'>').replace(/＜/g,'<').replace(/＝/g,'='); }
function submitAnswer(e) { e.preventDefault(); if (state.answered) return; const input=$('#answer'); const raw=input.value; const item=state.questions[state.index]; const ok=normalize(raw)===normalize(item.answer); state.answered=true; if(ok)state.score+=POINTS; const fb=$('#feedback'); fb.className=`feedback ${ok?'ok':'no'}`; fb.textContent=ok?'答對了！ +20 分':`再試一次也很棒！正確答案是「${item.answer}」。${item.hint}`; const button=e.currentTarget.querySelector('button'); button.type='button'; button.textContent=state.index===TOTAL-1?'查看成績':'下一題'; button.onclick=nextQuestion; input.disabled=true; }
function nextQuestion() { if(!state.answered)return; if(state.index<TOTAL-1){state.index++;state.answered=false;renderGame();}else finishGame(); }
async function finishGame() { const unit=state.unit; let rows=[]; try { const r=await fetch('/api/scores',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({unit:unit.slug,classNo:state.student.classNo,studentNo:state.student.studentNo,score:state.score})}); if(r.ok)rows=(await r.json()).scores||[]; } catch {} if(!rows.length){const key=`scores:${unit.slug}`; rows=JSON.parse(sessionStorage.getItem(key)||'[]'); rows.push({classNo:state.student.classNo,studentNo:state.student.studentNo,score:state.score}); rows.sort((a,b)=>b.score-a.score); rows=rows.slice(0,10); sessionStorage.setItem(key,JSON.stringify(rows));} app.innerHTML=`<section class="game-card result"><p class="eyebrow">${unit.title} 闖關完成</p><h1>太棒了！</h1><div class="result-score">${state.score}<small> / 240 分</small></div><p>${state.score===240?'全對！你是數學探險王！':'再挑戰一次，看看能不能刷新自己的最高分。'}</p><div class="result-actions"><button class="primary" id="retry">再玩一次</button><button class="secondary" id="home">選擇其他單元</button></div></section><aside class="leaderboard" id="leaderboard"></aside>`; $('#retry').onclick=()=>startGame(unit.slug); $('#home').onclick=renderHome; $('#leaderboard').innerHTML='<p>更新排行榜中…</p>'; if(rows.length) $('#leaderboard').innerHTML=`<h2>🏆 前 10 名</h2><p>${unit.title}｜最高分排行榜</p><ol class="rank-list">${rows.map((x,i)=>`<li><span class="rank">${i+1}</span><span>${esc(x.classNo)} 班 ${esc(x.studentNo)} 號</span><span class="rank-score">${x.score} 分</span></li>`).join('')}</ol>`; }
function route() { const slug=location.hash.slice(1); if(slug.startsWith('unit/')) { const unit=UNITS.find(x=>x.slug===slug.slice(5)); if(unit && (state.student||getStudent())) return startGame(unit.slug); } renderHome(); }
window.addEventListener('hashchange',route); window.addEventListener('DOMContentLoaded',route);
