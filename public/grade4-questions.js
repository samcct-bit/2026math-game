// 康軒四上第7、8、10單元及兩個複習關；原創、可重現題目。
export const NEW_UNITS = [
  {slug:'decimals', no:7, icon:'📏', title:'小數', summary:'二位小數、位值、長度換算、比大小與加減', accent:'#b65b16', bg:'#fff2df'},
  {slug:'operations', no:8, icon:'🧮', title:'整數四則計算', summary:'兩步驟並式、括號、乘除優先與生活應用', accent:'#326d49', bg:'#e9f7e8'},
  {slug:'statistics', no:10, icon:'📊', title:'統計圖', summary:'圖像、長條圖、折線圖、複式統計圖', accent:'#265e97', bg:'#e9f1ff'},
  {slug:'review-one', no:'複習一', icon:'🧭', title:'複習（一）', summary:'第1～5單元綜合：大數、乘法、角度、除法、公里', accent:'#6256ac', bg:'#f0edff'},
  {slug:'review-two', no:'複習二', icon:'🏆', title:'複習（二）', summary:'第6～10單元綜合：三角形、小數、四則、分數、統計圖', accent:'#a36114', bg:'#fff3de'}
];
const modes=['choice','choice','compare','choice','fill','choice','compare','choice','choice','compare','choice','fill'];
const decimal=n=>(n/100).toFixed(2);
const cmp=(a,b)=>a>b?'>':a<b?'<':'=';
function rng(seed){let x=seed>>>0;return(min,max)=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return min+x%(max-min+1);};}
function shuffle(items,r){const a=[...items];for(let i=a.length-1;i>0;i--){const j=r(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;}
function options(answer,wrong,r){let a=[...new Set([answer,...wrong].map(String))];if(a.length<4 && Number.isFinite(Number(answer))){for(let k=1;a.length<4;k++)a=[...new Set([...a,String(Number(answer)+k)])];}if(a.length<4)throw Error('選項不足');return shuffle(a.slice(0,4),r);}
function numberChoices(answer,r,step=1){const a=Number(answer),w=[a+step,a-step,a+step*2,a+step*3,a+step*4].filter(n=>n>=0).map(n=>Number(n.toFixed(2)));return options(answer,w,r);}
function item(prompt,answer,hint,wrong=[],chart=null){return{prompt,answer:String(answer),hint,wrong,chart};}
function decimalQuestion(slot,r){
  const a=r(1,9),b=r(1,9),c=r(1,9),n=r(11,98),m=r(11,98),x=r(1,9)*100+r(1,99),y=r(1,6)*100+r(1,99),p=r(2,8)*100+r(1,9)*10;
  const digit='零一二三四五六七八九';
  switch(slot){
    case 0:return item('把一個完整的正方形平均分成100格，塗了 '+n+' 格。塗色部分是多少（用小數表示）？',decimal(n),'每格是 0.01，把塗色格數乘以 0.01。',[decimal(n*10),String(n),decimal(n+100)]);
    case 1:return item('小數 '+a+'.'+b+c+' 中，百分位數字 '+c+' 代表多少？',decimal(c),'百分位的每一格代表 0.01。',[decimal(c*10),String(c),decimal(c+100)]);
    case 2:return item(n+' 公分 □ '+decimal(m)+' 公尺',cmp(n,m),'先統一單位：1公尺＝100公分。');
    case 3:{const h=r(0,9),j=r(0,9),ans=a+'.'+h+j;return item('「'+digit[a]+'點'+digit[h]+digit[j]+'」正確的記法是哪一個？',ans,'小數點後的數字依序讀，不讀位名；零也要讀。',[a+'.'+((h+1)%10)+j,a+'.'+h+((j+1)%10),(a+10)+'.'+h+j]);}
    case 4:return item('長 '+(a*100+n)+' 公分的布條是多少公尺？請填小數。',decimal(a*100+n),'將公分數除以100，整數部分是公尺。');
    case 5:{const z=x+p; return item(decimal(x)+' ＋ '+(p/100).toFixed(1)+' ＝？',decimal(z),'小數點對齊，一位小數末尾可補0。',[decimal(z+9),decimal(z+90),decimal(Math.abs(x-p))]);}
    case 6:{const u=a*100+b*10,v=a*100+c*10+r(0,9);return item((u/100).toFixed(1)+' □ '+decimal(v),cmp(u,v),'將一位小數補成二位小數再比較。');}
    case 7:{const big=p+1000,small=y+1;return item((big/100).toFixed(1)+' － '+decimal(small)+' ＝？',decimal(big-small),'小數點對齊，不夠減時向左借位。',[decimal(big-small+10),decimal(big-small+100),decimal(big-small+1)]);}
    case 8:return item('一段繩子長 '+decimal(x)+' 公尺，接上 '+decimal(y)+' 公尺後，共長幾公尺？',decimal(x+y),'把兩段長度相加，小數點對齊。',[decimal(x+y+100),decimal(x+y+10),decimal(Math.abs(x-y))]);
    case 9:{const v=a*100+b*10,rnd=r(0,2); const z=v+(rnd===0?0:rnd===1?-c:c);return item((v/100).toFixed(1)+' 公尺 □ '+z+' 公分',cmp(v,z),'一位小數的尾端補 0，並先換成相同單位。');}
    case 10:return item(a+' 個1、'+b+' 個0.1、'+c+' 個0.01 合起來是多少？',a+'.'+b+c,'把個位、十分位、百分位依序放在正確位置。',[a+'.'+c+b,(a*10+b)+'.'+c,a+'.0'+b+c].concat([a+'.'+b+c+'1']));
    default:{const u=1000+x,v=y;return item('一瓶水有 '+decimal(u)+' 公升，用掉 '+decimal(v)+' 公升，剩幾公升？請填小數。',decimal(u-v),'原有量減使用量；小數點對齊。');}
  }
}
function operationQuestion(slot,r){
  const a=r(20,99), b=r(2,9), c=r(2,9), d=r(10,40), M=b*c*d, sum=a+b+c;
  switch(slot){
    case 0:return item('攤位有 '+(sum+100)+' 張票，上午用去 '+a+' 張，下午又用去 '+b+' 張，還剩幾張？哪個並式正確？',(sum+100)+'－('+a+'＋'+b+')','兩次用掉的數量可先合起來。',[(sum+100)+'－'+a+'＋'+b,(sum+100)+'＋'+a+'－'+b,'('+a+'＋'+b+')－'+(sum+100)]);
    case 1:return item((a+d)+'－'+a+'＋'+b+'＝？',d+b,'只有加減且無括號，依序由左而右。');
    case 2:return item((a+d)+'－('+a+'－'+b+') □ '+((a+d))+'－'+a+'－'+b,cmp(d+b,d-b),'先算括號，再分別比較兩式的值。');
    case 3:return item(M+'÷'+b+'×'+c+'＝？',M/b*c,'只有乘除且無括號，依序由左而右。',[d,M/b,M/c]);
    case 4:return item(M+'÷('+b+'×'+c+')＝？',d,'括號內的乘法先算。');
    case 5:return item('每本筆記本 '+a+' 元，買 '+b+' 本，再加上 '+d+' 元運費，共多少元？',a*b+d,'先求筆記本總價，再加運費。',[(a+d)*b,(a+b)*d,a+b+d]);
    case 6:return item('('+a+'＋'+b+')×'+c+' □ '+a+'＋'+b+'×'+c,cmp((a+b)*c,a+b*c),'括號先算；另一式先乘後加。');
    case 7:return item('每組有 '+b+' 盒鉛筆，每盒 '+c+' 枝，有 '+d+' 組。全部平均分給 '+b+' 班，每班幾枝？',c*d,'可先算總數，再除以班數。');
    case 8:{const n=M+d;return item(n+'－'+M+'÷'+b+'＝？',n-M/b,'先算除法，再算減法。',[d,n-M/b+1,n-M]);}
    case 9:return item(M+'÷'+b+'÷'+c+' □ '+M+'÷('+b+'×'+c+')','=', '兩次連除相當於除以兩個除數的乘積。');
    case 10:return item('一班買了 '+b+' 袋點心，每袋 '+c+' 個，又多買 '+d+' 個，共多少個？',b*c+d,'先求每袋數量乘袋數，再加散裝。',[(b+c)*d,b+c+d,b*(c+d)]);
    default:return item('('+a+'＋'+b+')×'+c+'－'+d+'＝？',(a+b)*c-d,'先算括號，接著乘法，最後減法。');
  }
}
function graph(kind,labels,series,unit,title,step=2,min=0){return{kind,labels,series,unit,title,step,min};}
function statsQuestion(slot,r){
  const n=r(3,10),v=[n*2,(n+3)*2,(n-1)*2,(n+1)*2],w=[v[0]+2,v[1]-2,v[2]+4,v[3]-2],labels=['一組','二組','三組','四組'];
  const bar=graph('bar',labels,[{name:'回收量',values:v}],'瓶','各組回收寶特瓶數',2);
  const lineV=[20+n,23+n,22+n,26+n,24+n],lineW=[21+n,20+n,24+n,25+n,27+n],days=['週一','週二','週三','週四','週五'];
  const line=graph('line',days,[{name:'甲班',values:lineV}],'本','甲班一週借書量',1,Math.min(...lineV)-1);
  const doubleBar=graph('bar',labels,[{name:'甲班',values:v},{name:'乙班',values:w}],'瓶','甲、乙班各組回收量',2);
  const doubleLine=graph('line',days,[{name:'甲班',values:lineV},{name:'乙班',values:lineW}],'本','兩班一週借書量',1,Math.min(...lineV,...lineW)-1);
  switch(slot){
    case 0:return item('根據長條圖，哪一組回收量最多？','二組','找最高的長條。',labels.filter(x=>x!=='二組'),bar);
    case 1:return item('長條圖的縱軸每一格代表多少瓶？',2,'讀相鄰的刻度差。',[1,4,10],bar);
    case 2:return item('一組回收量 □ 三組回收量',cmp(v[0],v[2]),'比較兩根長條的高度。',[],bar);
    case 3:return item('根據折線圖，哪一天借書量最多？','週四','比較資料點的高度。',['週一','週三','週五'],line);
    case 4:return item('根據折線圖，週二有幾本書借出？',lineV[1],'找到週二的資料點，讀出對應的縱軸刻度。',[],line);
    case 5:return item('從週三到週四，甲班借書量增加幾本？',lineV[3]-lineV[2],'週四的數量減週三的數量。',[1,2,3],line);
    case 6:return item('第二組甲班回收量 □ 第二組乙班回收量',cmp(v[1],w[1]),'先看圖例，找到同一組的兩根長條。',[],doubleBar);
    case 7:{const p=r(2,5),vals=[p,p+2,p-1,p+1].map(x=>x*10);return item('圖像統計圖每個圖示代表10本。第二組借出幾本？',vals[1],'先看圖例，每個圖示代表10本，不是1本。',[vals[1]/10,vals[1]+10,vals[1]-10],graph('pictogram',labels,[{name:'借書',values:vals}],'本','各組借書數',10));}
    case 8:{const amount=r(3,10)*2;return item('要將回收 '+amount+' 瓶的資料畫在長條圖上，縱軸每格2瓶，應畫幾格高？',amount/2,'先決定刻度，再用資料量除以每格數量。',[amount,amount/2+1,amount/2-1]);}
    case 9:return item('週五甲班借書量 □ 週五乙班借書量',cmp(lineV[4],lineW[4]),'依圖例找兩條線在週五的資料點。',[],doubleLine);
    case 10:return item('上面折線圖縱軸的 0 後方用波浪線表示省略區間，其用途是什麼？','省略不需要的刻度，凸顯資料變化','省略的區間不是資料消失；折線的實際數量仍依刻度判讀。',['代表資料為零','代表有一天沒有借書','表示刻度不必依序排列'],line);
    default:return item('甲班、乙班在週一合計借出幾本書？',lineV[0]+lineW[0],'分別讀兩條線的週一數值，再相加。',[],doubleLine);
  }
}
function reviewOne(slot,r){
  const a=r(120,980),b=r(11,29),c=r(5,9),d=r(23,98),n=a*10000+d*100;
  switch(slot){
    case 0:return item(n.toLocaleString('en-US')+' 的萬位數字是什麼？',a%10,'從個位往左數到萬位。');
    case 1:return item('每盒有 '+a+' 張色紙，'+b+' 盒共有幾張？',a*b,'總數＝每盒數量×盒數。');
    case 2:return item((n+10000).toLocaleString('en-US')+' □ '+n.toLocaleString('en-US'),'>','從最高位開始比較。');
    case 3:{const angle=r(20,160);return item(angle+'° 的角是哪一種？',angle<90?'銳角':angle===90?'直角':'鈍角','以90°、180°為分界。',['銳角','直角','鈍角','平角']);}
    case 4:return item('把 '+a*b+' 個積木平均分給 '+b+' 組，每組幾個？',a,'總數除以組數。');
    case 5:return item('一段步道長 '+c+' 公里又 '+a+' 公尺，換成公尺是多少？',c*1000+a,'1 公里＝1000 公尺。');
    case 6:return item((c*1000+a)+' 公尺 □ '+c+' 公里 '+d+' 公尺',cmp(a,d),'先把長度換成同一單位。');
    case 7:return item('一個直角被分成兩個小角，其中一個 '+(a%70+10)+'°，另一個幾度？',90-(a%70+10),'直角是90°。');
    case 8:return item('有 '+(b*d+c)+' 名學生，每車可載 '+b+' 人，至少需要幾輛車？',d+1,'餘下的學生也需要一輛車。');
    case 9:return item(a+'×'+b+' □ '+(a-1)+'×'+b,'>','每組相同，組內數量多的總數較多。');
    case 10:return item('一個機器人向右轉 '+c+' 個直角，共轉了幾度？',c*90,'一個直角＝90°。');
    default:return item('全程 '+(c*1000+a)+' 公尺，已走 '+(a+d)+' 公尺，還剩幾公尺？',c*1000-d,'全程減已走距離。');
  }
}
const frac=(n,d)=>n<d?n+'/'+d:n%d?Math.floor(n/d)+'又'+n%d+'/'+d:String(n/d);
function reviewTwo(slot,r){
  const a=r(4,8),b=r(2,3),d=r(5,12),n=r(1,d-1);
  switch(slot){
    case 0:return item('三根扣條長 '+b+'、'+a+'、'+(a+b)+' 公分，能圍成三角形嗎？','不能','任兩邊長和都必須大於第三邊，不可等於。',['可以，因為三根都能連接','可以，因為兩短邊之和等於最長邊','資料不足']);
    case 1:return decimalQuestion(5,r);
    case 2:return operationQuestion(6,r);
    case 3:return item((2*d+n)+'/'+d+' 換成帶分數是哪一個？',frac(2*d+n,d),'分子除分母，商是整數，餘數是分子。',[frac(d+n,d),frac(3*d+n,d),frac(2*d+(d-n),d)].concat([frac(4*d+n,d)]));
    case 4:return decimalQuestion(4,r);
    case 5:return statsQuestion(7,r);
    case 6:return item(frac(2*d+n,d)+' □ '+(3*d+n-1)+'/'+d,cmp(2*d+n,3*d+n-1),'把同分母的分數換成假分數比較。');
    case 7:return item('一個三角形的三邊長均為 '+a+' 公分，依邊長分類是哪一種？','正三角形','三邊等長是正三角形。',['不等邊三角形','直角三角形','鈍角三角形']);
    case 8:return item('一瓶果汁有 '+frac(d+n,d)+' 公升，'+b+' 瓶共有多少公升？',frac((d+n)*b,d),'先把帶分數換成假分數，再用分子乘整數。',[frac(d+n+b,d),frac(d+n,d),frac((d+n)*b+d,d)]);
    case 9:return statsQuestion(9,r);
    case 10:return item(frac(3*d+1,d)+'－'+frac(d+n,d)+'＝？',frac(2*d+1-n,d),'分子不夠減時，借 1 個整數換成 d 個同分母分數。'.replace('d',String(d)),[frac(2*d+n-1,d),frac(3*d+1-n,d),frac(d+1-n,d)].concat([frac(4*d+1-n,d)]));
    default:return operationQuestion(11,r);
  }
}
function fractionQuestion(slot,r){
  const d=r(5,18),n=r(1,d-1),m=r(1,d-1),w=r(1,4),v=r(1,3),k=r(2,6),whole=w*d+n;
  switch(slot){
    case 0:{const type=r(0,2),num=type===0?n:type===1?d:d+n;return item(num+'/'+d+' 屬於哪一類？',type===0?'真分數':'假分數','看分子與分母的關係：分子等於分母也是假分數。',['真分數','假分數','帶分數','無法判斷']);}
    case 1:return item('將 '+(whole)+'/'+d+' 化成帶分數。',frac(whole,d),'分子除以分母，商是整數，餘數是分子。',[frac(whole+d,d),frac(whole+1,d),frac(whole+d*2,d)]);
    case 2:return item(frac(whole,d)+' □ '+(v*d+m)+'/'+d,cmp(whole,v*d+m),'同分母，換成假分數後比較分子。');
    case 3:return item(frac(whole,d)+'＋'+frac(v*d+m,d)+'＝？',frac(whole+v*d+m,d),'分母不變，分子相加；滿一個分母再進位。',[frac(whole+v*d+m+d,d),frac(whole+v*d+m-d,d),frac(whole+v*d+m+1,d)]);
    case 4:return item(frac(whole,d)+' 換成分母是 '+d+' 的假分數，分子是幾？',whole,'整數乘分母再加分子。');
    case 5:{const left=(v+2)*d+1,right=v*d+Math.max(2,n);return item(frac(left,d)+'－'+frac(right,d)+'＝？',frac(left-right,d),'分子不夠減時借1個整數，換成同分母的分數。',[frac(left-right+d,d),frac(left-right-1,d),frac(left-right+1,d)]);}
    case 6:{const z=n+m+r(-1,1);return item(n+'/'+d+'＋'+m+'/'+d+' □ '+z+'/'+d,cmp(n+m,z),'同分母分數加法，先加分子再比較。');} 
    case 7:return item('每袋果乾有 '+n+'/'+d+' 公斤，'+k+' 袋共多少公斤？',frac(n*k,d),'分母不變，分子乘以整數。',[frac(n+k,d),frac(n*k+d,d),frac(n*k+1,d),frac(n*k+2,d)]);
    case 8:return item('每條布長 '+frac(whole,d)+' 公尺，'+k+' 條長多少公尺？',frac(whole*k,d),'帶分數先化成假分數，再用分子乘整數。',[frac(whole*k+d,d),frac(whole*k-d,d),frac(whole*k+1,d)]);
    case 9:{const z=v*d+m;return item(frac(whole,d)+' □ '+frac(z,d),cmp(whole,z),'先比整數，整數相同再比同分母的分子。');}
    case 10:return item(frac(whole,d)+' 化成假分數是哪一個？',whole+'/'+d,'整數乘分母加分子，分母維持不變。',[(w+n)+'/'+d,(whole+1)+'/'+d,(whole+d)+'/'+d,(whole+2)+'/'+d]);
    default:return item('每份 '+n+'/'+d+' 公斤，'+k+' 份是分母為 '+d+' 的分數，分子是多少？',n*k,'分數乘整數：分子乘整數，分母不變。');
  }
}
const builders={'fractions':fractionQuestion,'decimals':decimalQuestion,'operations':operationQuestion,'statistics':statsQuestion,'review-one':reviewOne,'review-two':reviewTwo};
export function normalizeNewAnswer(raw){let val=String(raw??'').trim().replace(/[０-９．，＜＞＝]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/,/g,'').replace(/\s+/g,' ');if(/^\+?(?:\d+(?:\.\d*)?|\.\d+)$/.test(val))return String(Number(val));return val;}
export function questionById(id){
  const match=String(id).match(/^(fractions|decimals|operations|statistics|review-one|review-two):(\d{1,2}):(\d{1,10})$/);
  if(!match)return null;const [,slug,sl,se]=match,slot=+sl,seed=+se;
  if(slot<0||slot>=12||seed<1||seed>2147483647)return null;
  const r=rng(seed),q=builders[slug](slot,r),type=modes[slot];
  const wrong=q.wrong??[];let choices=[];
  if(type==='compare')choices=['>','<','='];
  else if(type==='choice')choices=wrong.length?options(q.answer,wrong,r):numberChoices(q.answer,r);
  return{id,slot,prompt:q.prompt,answer:q.answer,type,choices,hint:q.hint,chart:q.chart};
}
export function buildNewRound(slug,prior=new Set(),random=Math.random){
  const sig=x=>x.chart?x.prompt+JSON.stringify(x.chart):x.prompt;
  const recentSig=new Set([...prior].map(id=>questionById(id)).filter(Boolean).map(sig));const out=[];
  for(let slot=0;slot<12;slot++){
    let found=null;
    for(let attempt=0;attempt<3000;attempt++){
      const seed=1+Math.floor(random()*2147483646),q=questionById(slug+':'+slot+':'+seed);
      // 圖表問句可相同，資料不同仍是不同題；簽章包含資料。
      if(q&&!prior.has(q.id)&&!recentSig.has(sig(q))&&!out.some(x=>sig(x)===sig(q))){found=q;break;}
    }
    if(!found)throw Error('題庫暫時不足，請重新開始。');
    out.push(found);
  }
  return out;
}
export function scoreNewRound(slug,answers){
  if(!Array.isArray(answers)||answers.length!==12)return null;
  const seen=new Set();let score=0;
  for(const row of answers){
    const q=questionById(row?.id);
    if(!q||!q.id.startsWith(slug+':')||seen.has(q.slot)||!Array.isArray(row.attempts)||row.attempts.length<1||row.attempts.length>4||row.attempts.some(a=>typeof a!=='string'||!a.trim()||a.length>128))return null;
    if(q.choices.length&&(new Set(row.attempts.map(normalizeNewAnswer)).size!==row.attempts.length||row.attempts.some(a=>!q.choices.some(c=>normalizeNewAnswer(c)===normalizeNewAnswer(a)))))return null;
    seen.add(q.slot);
    const correctIndex=row.attempts.findIndex(v=>normalizeNewAnswer(v)===normalizeNewAnswer(q.answer));
    if(correctIndex>=0){if(correctIndex!==row.attempts.length-1)return null;score+=20-5*correctIndex;}
    else if(row.attempts.length!==4)return null;
  }
  return score;
}
