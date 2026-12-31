// 所有位置均使用 SVG 座標；扣條長度固定，接點只連接兩個端點。
export class StripWorkbench {
  constructor() { this.rods = []; this.links = []; this.nextId = 0; this.width = 760; this.height = 440; }
  end(ref) { const [id, side] = ref.split(':'); return this.rods.find(r => r.id === Number(id))?.[side]; }
  refs(rod) { return [`${rod.id}:a`, `${rod.id}:b`]; }
  partner(ref) { const link = this.links.find(l => l.includes(ref)); return link?.find(r => r !== ref); }
  detach(ref) { this.links = this.links.filter(l => !l.includes(ref)); }
  add(n, point) {
    if (this.rods.length === 3) return false;
    const length = n * 20;
    const x = Math.max(20, Math.min(this.width - 24 - length, (point?.x ?? this.width / 2) - length / 2));
    const y = Math.max(25, Math.min(this.height - 25, point?.y ?? 100 + this.rods.length * 105));
    this.rods.push({id:this.nextId++, n, a:{x,y}, b:{x:x+length,y}});
    return true;
  }
  remove(index) { const rod = this.rods[index]; this.refs(rod).forEach(ref => this.detach(ref)); this.rods.splice(index,1); }
  clear() { this.rods = []; this.links = []; this.nextId = 0; }
  connect(a,b) { if(a.split(':')[0] === b.split(':')[0] || this.partner(a) || this.partner(b)) return; this.links.push([a,b]); }
  closed() { return this.rods.length === 3 && this.links.length === 3 && this.rods.every(r => this.refs(r).every(ref => this.partner(ref))); }
  // 以兩圓交點微調最後的接點，保持兩根扣條長度，不讓四捨五入或滑鼠精度妨礙閉合。
  closeAt(ref, target) {
    const rod = this.rods.find(r => r.id === Number(ref.split(':')[0]));
    const other = this.rods.find(r => r.id === Number(target.split(':')[0]));
    const pivotRef = this.refs(rod).find(r => r !== ref), otherPivotRef = this.refs(other).find(r => r !== target);
    if (!this.partner(pivotRef) || !this.partner(otherPivotRef)) return false;
    const p = this.end(pivotRef), q = this.end(otherPivotRef), d = Math.hypot(q.x-p.x,q.y-p.y), r = rod.n*20, s=other.n*20;
    if(d < .001 || d >= r+s || d <= Math.abs(r-s)) return false;
    const along=(r*r-s*s+d*d)/(2*d), h=Math.sqrt(Math.max(0,r*r-along*along));
    const ux=(q.x-p.x)/d, uy=(q.y-p.y)/d;
    const choices=[{x:p.x+along*ux-h*uy,y:p.y+along*uy+h*ux},{x:p.x+along*ux+h*uy,y:p.y+along*uy-h*ux}];
    choices.sort((a,b)=>distance(a,this.end(ref))-distance(b,this.end(ref)));
    Object.assign(this.end(ref),choices[0]); Object.assign(this.end(target),choices[0]); this.connect(ref,target); return true;
  }
  snap(rod, rotatingRef=null, threshold=27) {
    const refs = rotatingRef ? [rotatingRef] : this.refs(rod);
    const candidates=[];
    for(const ref of refs) if(!this.partner(ref)) for(const other of this.rods) if(other!==rod) for(const target of this.refs(other)) {
      if(!this.partner(target)) candidates.push({ref,target,d:distance(this.end(ref),this.end(target))});
    }
    candidates.sort((a,b)=>a.d-b.d);
    let attached=false;
    for(const {ref,target,d} of candidates) {
      if(distance(this.end(ref),this.end(target))>threshold || this.partner(ref) || this.partner(target)) continue;
      const pivotRef=this.refs(rod).find(r=>r!==ref);
      if(this.partner(pivotRef)) {
        if(this.closeAt(ref,target)) attached=true;
        else {
          const other=this.rods.find(r=>r.id===Number(target.split(':')[0]));
          if(this.refs(other).every(r=>!this.partner(r))) {
            const p=this.end(ref),q=this.end(target),dx=p.x-q.x,dy=p.y-q.y;
            for(const end of [other.a,other.b]){end.x+=dx;end.y+=dy;}
            this.connect(ref,target);attached=true;
          }
        }
      } else {
        const a=this.end(ref), b=this.end(target), dx=b.x-a.x,dy=b.y-a.y;
        for(const p of [rod.a,rod.b]){p.x+=dx;p.y+=dy;}
        this.connect(ref,target); attached=true;
      }
    }
    return attached;
  }
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function mountWorkbench(canvas, strips, onChange) {
  const model=new StripWorkbench();
  model.width=Math.max(420,Math.min(760,canvas.clientWidth||760));
  canvas.innerHTML='<svg class="assembly-board" viewBox="0 0 '+model.width+' 440" aria-label="扣條拼接工作台"><g class="board-drawing"></g></svg>';
  const svg=canvas.querySelector('svg'),drawing=svg.querySelector('g'),palette=document.querySelector('#strips');
  let drag=null,frame=0,lastPoint=null,resizePending=false,paletteDrag=null,suppressClick=false;
  const coarse=matchMedia('(any-pointer: coarse)');
  const scale=()=>svg.getScreenCTM()?.a||1;
  const units=px=>px/scale();
  const snapshot=()=>({rods:structuredClone(model.rods),links:structuredClone(model.links)});
  function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())}
  function fit(){
    const points=model.rods.flatMap(r=>[r.a,r.b]);
    const minX=Math.min(0,...points.map(p=>p.x-40)),minY=Math.min(0,...points.map(p=>p.y-40));
    const maxX=Math.max(model.width,...points.map(p=>p.x+40)),maxY=Math.max(model.height,...points.map(p=>p.y+40));
    svg.setAttribute('viewBox',`${minX} ${minY} ${maxX-minX} ${maxY-minY}`);
  }
  function render(){
    fit();
    drawing.innerHTML=(model.closed()?'<polygon class="triangle-fill" fill="#f3e6a8" fill-opacity=".35"/>':'')+model.rods.map(rod=>{
      const s=strips.find(s=>s.n===rod.n);
      return `<g data-shape="${rod.id}"><line class="rod-hit" data-rod="${rod.id}" stroke="transparent" stroke-linecap="round"/><line class="rod-visual" stroke="${s.color}" stroke-width="19" stroke-linecap="round"/><text class="rod-label">${s.name} ${s.n} cm</text>${model.refs(rod).filter(ref=>!model.partner(ref)).map(ref=>`<circle class="rod-end" data-end="${ref}" role="button" tabindex="0" aria-label="旋轉${s.name}扣條端點"><title>拖曳旋轉；鍵盤方向鍵可微調</title></circle>`).join('')}</g>`;
    }).join('')+model.links.map((link,i)=>`<g class="joint" data-joint="${i}" role="button" tabindex="0" aria-label="拆開第 ${i+1} 個接點"><title>點一下拆開</title><circle/><text>×</text></g>`).join('')+(!model.rods.length?`<text x="${model.width/2}" y="205" class="board-empty">點選或拖入扣條，開始拼接</text>`:'');
    paint();
  }
  // 拖曳時只更新既有 SVG 節點，每個畫面更新一次，避免重建 DOM。
  function paint(){
    const touch=coarse.matches||drag?.pointerType==='touch',radius=units(touch?23:15);
    const fill=drawing.querySelector('.triangle-fill');
    if(fill)fill.setAttribute('points',model.links.map(l=>{const p=model.end(l[0]);return `${p.x},${p.y}`}).join(' '));
    for(const rod of model.rods){
      const group=drawing.querySelector(`[data-shape="${rod.id}"]`);
      for(const line of group.querySelectorAll('line'))for(const [k,v] of Object.entries({x1:rod.a.x,y1:rod.a.y,x2:rod.b.x,y2:rod.b.y}))line.setAttribute(k,v);
      group.querySelector('.rod-hit').setAttribute('stroke-width',units(touch?40:26));
      const label=group.querySelector('text');let angle=Math.atan2(rod.b.y-rod.a.y,rod.b.x-rod.a.x)*180/Math.PI;
      if(angle>90)angle-=180;if(angle < -90)angle+=180;
      label.setAttribute('transform',`translate(${(rod.a.x+rod.b.x)/2} ${(rod.a.y+rod.b.y)/2}) rotate(${angle})`);label.setAttribute('y',-units(20));label.style.fontSize=`${units(window.innerWidth>=1800?18:12)}px`;
      for(const circle of group.querySelectorAll('[data-end]')){const p=model.end(circle.dataset.end);circle.setAttribute('cx',p.x);circle.setAttribute('cy',p.y);circle.setAttribute('r',radius);}
    }
    for(const joint of drawing.querySelectorAll('[data-joint]')){
      const p=model.end(model.links[Number(joint.dataset.joint)][0]);joint.setAttribute('transform',`translate(${p.x} ${p.y})`);joint.querySelector('circle').setAttribute('r',radius);joint.querySelector('text').setAttribute('y',units(5));joint.querySelector('text').style.fontSize=`${units(22)}px`;
    }
  }
  function update(message){render();onChange(model,message)}
  function restore(before){model.rods=before.rods;model.links=before.links}
  svg.addEventListener('pointerdown',e=>{
    if(drag||paletteDrag||!e.isPrimary||e.button!==0)return;
    const joint=e.target.closest('[data-joint]'),end=e.target.closest('[data-end]'),body=e.target.closest('[data-rod]');
    if(!joint&&!end&&!body)return;
    const id=end?Number(end.dataset.end.split(':')[0]):body?Number(body.dataset.rod):null;
    const rod=model.rods.find(r=>r.id===id);
    drag={id,ref:end?.dataset.end,joint:joint?Number(joint.dataset.joint):null,pointerId:e.pointerId,pointerType:e.pointerType,start:point(e),a:rod?{...rod.a}:null,b:rod?{...rod.b}:null,moved:false,before:snapshot()};
    svg.setPointerCapture(e.pointerId);e.preventDefault();
  });
  function applyMove(p){
    if(!drag||drag.joint!==null)return;
    const rod=model.rods.find(r=>r.id===drag.id);
    if(!drag.moved&&distance(p,drag.start)<units(drag.pointerType==='touch'?7:3))return;
    if(!drag.moved){if(drag.ref)model.detach(drag.ref);else model.refs(rod).forEach(ref=>model.detach(ref));drag.moved=true;render();}
    if(drag.ref){
      const side=drag.ref.split(':')[1],pivot=rod[side==='a'?'b':'a'],angle=Math.atan2(p.y-pivot.y,p.x-pivot.x);
      const next={x:pivot.x+Math.cos(angle)*rod.n*20,y:pivot.y+Math.sin(angle)*rod.n*20};
      if(next.x>=24&&next.x<=model.width-24&&next.y>=24&&next.y<=model.height-24)rod[side]=next;
    }else{
      const dx=Math.max(24-Math.min(drag.a.x,drag.b.x),Math.min(model.width-24-Math.max(drag.a.x,drag.b.x),p.x-drag.start.x));
      const dy=Math.max(24-Math.min(drag.a.y,drag.b.y),Math.min(model.height-24-Math.max(drag.a.y,drag.b.y),p.y-drag.start.y));
      rod.a={x:drag.a.x+dx,y:drag.a.y+dy};rod.b={x:drag.b.x+dx,y:drag.b.y+dy};
    }
    paint();
  }
  svg.addEventListener('pointermove',e=>{if(!drag||drag.pointerId!==e.pointerId)return;lastPoint=point(e);if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(lastPoint)applyMove(lastPoint);lastPoint=null});});
  function finish(e,cancelled=false){
    if(!drag||drag.pointerId!==e.pointerId)return;
    if(frame){cancelAnimationFrame(frame);frame=0;}if(!cancelled&&lastPoint)applyMove(lastPoint);lastPoint=null;
    const current=drag;drag=null;
    if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);
    if(cancelled){restore(current.before);update('操作已取消，扣條已回到原位。');}
    else if(current.joint!==null){if(distance(point(e),current.start)<units(10)){model.links.splice(current.joint,1);update('已拆開接點，拖曳扣條本體即可分開。');}}
    else if(current.moved){const joined=model.snap(model.rods.find(r=>r.id===current.id),current.ref,units(current.pointerType==='touch'?32:24));update(joined?'喀！端點已吸附在一起。':'讓端點靠近另一個端點，再放開即可吸附。');}
    if(resizePending){resizePending=false;resizeBoard();}
  }
  svg.addEventListener('pointerup',e=>finish(e));svg.addEventListener('pointercancel',e=>finish(e,true));svg.addEventListener('lostpointercapture',e=>{if(drag)finish(e,true)});
  svg.addEventListener('keydown',e=>{
    const joint=e.target.closest('[data-joint]'),end=e.target.closest('[data-end]');
    if(joint&&['Enter',' '].includes(e.key)){e.preventDefault();model.links.splice(Number(joint.dataset.joint),1);update('已拆開接點。');}
    else if(end&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();const ref=end.dataset.end,rod=model.rods.find(r=>r.id===Number(ref.split(':')[0])),pivot=model.end(model.refs(rod).find(r=>r!==ref)),p=model.end(ref);
      const angle=Math.atan2(p.y-pivot.y,p.x-pivot.x)+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)*Math.PI/36;
      model.detach(ref);Object.assign(p,{x:pivot.x+Math.cos(angle)*rod.n*20,y:pivot.y+Math.sin(angle)*rod.n*20});model.snap(rod,ref,units(24));update();
      svg.querySelector(`[data-end="${ref}"]`)?.focus();
    }
  });
  const ghost=document.createElement('div');ghost.className='strip-drag-ghost';ghost.hidden=true;document.body.append(ghost);
  function paletteFinish(e,cancelled=false){
    if(!paletteDrag||paletteDrag.pointerId!==e.pointerId)return;
    const current=paletteDrag;paletteDrag=null;ghost.hidden=true;canvas.classList.remove('drop-ready');
    if(palette.hasPointerCapture(e.pointerId))palette.releasePointerCapture(e.pointerId);
    suppressClick=true;setTimeout(()=>{suppressClick=false},0);
    if(cancelled)return;
    const rect=canvas.getBoundingClientRect(),inside=e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom;
    if(!current.moved||inside)api.add(current.n,inside&&current.moved?point(e):undefined);
    else onChange(model,'請把扣條拖進工作台，或點一下扣條直接加入。');
  }
  palette.addEventListener('pointerdown',e=>{
    const button=e.target.closest('[data-length]');if(!button||!e.isPrimary||e.button!==0||drag||paletteDrag)return;
    paletteDrag={n:Number(button.dataset.length),pointerId:e.pointerId,x:e.clientX,y:e.clientY,moved:false};palette.setPointerCapture(e.pointerId);e.preventDefault();
    ghost.textContent=button.textContent;ghost.style.borderColor=strips.find(s=>s.n===paletteDrag.n).color;
  });
  palette.addEventListener('pointermove',e=>{
    if(!paletteDrag||paletteDrag.pointerId!==e.pointerId)return;
    if(Math.hypot(e.clientX-paletteDrag.x,e.clientY-paletteDrag.y)>7)paletteDrag.moved=true;
    if(!paletteDrag.moved)return;ghost.hidden=false;ghost.style.transform=`translate(${e.clientX+16}px,${e.clientY-55}px)`;
    const r=canvas.getBoundingClientRect();canvas.classList.toggle('drop-ready',e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom);
  });
  palette.addEventListener('pointerup',e=>paletteFinish(e));palette.addEventListener('pointercancel',e=>paletteFinish(e,true));palette.addEventListener('lostpointercapture',e=>{if(paletteDrag)paletteFinish(e,true)});
  palette.addEventListener('click',e=>{const b=e.target.closest('[data-length]');if(b&&!suppressClick&&e.detail===0)api.add(Number(b.dataset.length));});
  function resizeBoard(){
    const desired=Math.max(420,Math.min(760,canvas.clientWidth||760));
    const points=model.rods.flatMap(r=>[r.a,r.b]);
    if(points.length){
      const min=Math.min(...points.map(p=>p.x)),max=Math.max(...points.map(p=>p.x));
      model.width=Math.max(desired,max-min+80);
      const shift=min<40?40-min:max>model.width-40?model.width-40-max:0;
      for(const p of points)p.x+=shift;
    }else model.width=desired;
    render();
  }
  const observer=new ResizeObserver(()=>{if(drag){resizePending=true;return;}resizeBoard()});observer.observe(canvas);
  function cancelActive(){
    if(!drag)return;const current=drag;drag=null;
    if(frame)cancelAnimationFrame(frame);frame=0;lastPoint=null;restore(current.before);
    if(svg.hasPointerCapture(current.pointerId))svg.releasePointerCapture(current.pointerId);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&drag){cancelActive();update('操作已暫停，扣條已回到原位。')}});
  const api={model,add(n,p){cancelActive();if(model.add(n,p))update();else onChange(model,'一次用 3 根扣條，請先移除一根再加入。');},remove(i){cancelActive();model.remove(i);update()},clear(){cancelActive();model.clear();update()}};
  render();return api;
}
