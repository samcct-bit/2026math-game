// 課堂大屏與手機可讀的原創統計圖。資料由題庫提供，不顯示數值標籤以保留判讀任務。
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const colors=['#177b8e','#b35032'];
// 雙波浪跨越整個繪圖區，放在 0 與第一個實際刻度之間，不和資料線重疊。
function breakWave(start,end,center){
  const n=Math.round((end-start)/18),width=(end-start)/n;
  let path='M'+start+' '+center;
  for(let i=0;i<n;i++){
    path+='q'+(width/2)+' '+(i%2===0?-12:12)+' '+width+' 0';
  }
  return path;
}
export function chartMarkup(g){
  if(!g)return '';
  const desc=g.series.map(s=>s.name+'：'+s.values.map((v,i)=>g.labels[i]+' '+v+g.unit).join('、')).join('；');
  if(g.kind==='pictogram')return '<figure class="stats-figure"><figcaption>'+esc(g.title)+'</figcaption><div class="pictogram-legend">▣ 代表 '+g.step+' '+esc(g.unit)+'</div>'+g.labels.map((label,i)=>'<div class="pictogram-row"><strong>'+esc(label)+'</strong><span role="img" aria-label="'+esc(g.series[0].values[i]+g.unit)+'">'+Array.from({length:g.series[0].values[i]/g.step},()=>'<i aria-hidden="true">▣</i>').join('')+'</span></div>').join('')+'</figure>';
  const min=g.min??0,max=Math.ceil((Math.max(...g.series.flatMap(s=>s.values))+g.step)/g.step)*g.step;
  const hasBreak=min>0;
  // 省略區獨立保留 44 個 SVG 單位：0 在最下方，第一個非零刻度在省略區上方。
  const W=560,H=hasBreak?354:310,left=58,right=22,top=36,plotBottom=258,baseY=hasBreak?302:plotBottom;
  const plotW=W-left-right,plotH=plotBottom-top;
  const y=v=>top+(max-v)/(max-min)*plotH;
  const dx=plotW/g.labels.length,x=i=>left+(i+.5)*dx;
  let content='';
  for(let v=min;v<=max;v+=g.step){
    content+='<line x1="'+left+'" x2="'+(W-right)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#cdd8dd" stroke-width="1"/><text x="'+(left-9)+'" y="'+(y(v)+5)+'" text-anchor="end">'+v+'</text>';
  }
  if(hasBreak){
    // 縱軸在省略區中斷，雙波浪延伸到圖表右緣；底色與粗線讓手機及大屏都能辨識。
    content+='<g data-axis-break="true" role="img" aria-label="縱軸 0 與 '+min+' 之間的省略符號">'
      +'<rect x="'+(left-8)+'" y="'+(plotBottom+5)+'" width="'+(plotW+12)+'" height="34" rx="5" fill="#fff3d6"/>'
      +'<path d="'+breakWave(left-8,W-right+4,plotBottom+15)+'" fill="none" stroke="#713f12" stroke-width="3.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>'
      +'<path d="'+breakWave(left-8,W-right+4,plotBottom+28)+'" fill="none" stroke="#713f12" stroke-width="3.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>'
      +'</g>';
  }
  content+='<path d="M'+left+' '+top+'V'+(hasBreak?plotBottom+5:baseY)+(hasBreak?'M'+left+' '+(baseY-5)+'V'+baseY:'')+'H'+(W-right)+'" fill="none" stroke="#3e4c57" stroke-width="2"/>';
  if(hasBreak)content+='<text data-zero-baseline="true" x="'+(left-9)+'" y="'+(baseY+5)+'" text-anchor="end">0</text>';
  content+='<text x="'+left+'" y="19" text-anchor="middle">（'+esc(g.unit)+'）</text>';
  g.labels.forEach((l,i)=>{content+='<text x="'+x(i)+'" y="'+(baseY+25)+'" text-anchor="middle">'+esc(l)+'</text>';});
  g.series.forEach((s,j)=>{
    const color=colors[j];
    if(g.kind==='bar'){
      const bw=Math.min(42,dx*.72/g.series.length),offset=(j-(g.series.length-1)/2)*bw;
      s.values.forEach((v,i)=>{content+='<rect x="'+(x(i)+offset-bw/2)+'" y="'+y(v)+'" width="'+(bw-3)+'" height="'+(y(min)-y(v))+'" fill="'+color+'" '+(j?'stroke="#733421" stroke-width="1"':'')+'/>';});
    }else{
      content+='<polyline points="'+s.values.map((v,i)=>x(i)+','+y(v)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="3" '+(j?'stroke-dasharray="7 4"':'')+'/>';
      s.values.forEach((v,i)=>{content+=j?'<rect x="'+(x(i)-4)+'" y="'+(y(v)-4)+'" width="8" height="8" fill="'+color+'"/>':'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="5" fill="'+color+'"/>';});
    }
  });
  return '<figure class="stats-figure"><figcaption>'+esc(g.title)+'</figcaption><div class="stats-legend">'+g.series.map((s,i)=>'<span><i style="background:'+colors[i]+'">'+(g.kind==='line'?(i?'━▪':'━●'):'')+'</i>'+esc(s.name)+'</span>').join('')+'</div><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(g.title+'：'+(hasBreak?'縱軸 0 與 '+min+' 之間有省略符號；':'')+desc)+'">'+content+'</svg></figure>';
}
