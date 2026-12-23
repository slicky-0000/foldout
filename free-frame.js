const FreeFrame=(()=>{
 let cropping=null,box,gesture
 const enabled=o=>o&&!o.pairKey&&['Photo','Element','Sketch'].includes(o.kind)
 const rect=o=>o.windowCrop||{u:0,v:0,w:1,h:1}
 const valid=q=>q&&[q.u,q.v,q.w,q.h].every(Number.isFinite)&&q.u>=0&&q.v>=0&&q.w>=.001&&q.h>=.001&&q.u+q.w<=1.000001&&q.v+q.h<=1.000001
 const rotate=(x,y,r)=>{
  const t=r*Math.PI/180
  return [x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)]
 }
 const angle=r=>Math.round((((r+180)%360+360)%360-180)*10)/10
 function drawInside(c,o,ghost=false){
  const q=rect(o),w=o.w/q.w,h=o.h/q.h
  c.save()
  c.translate(o.x+o.w/2,o.y+o.h/2);c.rotate(o.r*Math.PI/180);c.translate(-o.w/2,-o.h/2)
  if(!ghost){c.beginPath();c.rect(0,0,o.w,o.h);c.clip()}
  draw(c,{...o,windowCrop:null,x:-q.u*w,y:-q.v*h,w,h,r:0,opacity:ghost?.24:o.opacity})
  c.restore()
 }
 function controls(o){
  const text=o.kind==='Text'
  if(!text&&!enabled(o))return ''
  const active=cropping===o
  return '<div class="frameTools">'+(text?'<strong>Text rotation</strong>':'<div>'+btn(active?'check':'crop',active?'Finish crop':'Crop', 'FreeFrame.toggle()',active?'Finish crop':'Crop on page',active?'primary':'outline')+
   btn('undo-2','','FreeFrame.reset()','Reset crop','outline')+'</div>')+'<div>'+
   btn('rotate-ccw','','FreeFrame.turn(-90)','Rotate left 90 degrees','outline')+
   '<label><input type="number" step="0.1" id="frameDegrees" aria-label="Rotation in degrees" value="'+angle(o.r)+'" onchange="FreeFrame.turn(+this.value-sel.r)">°</label>'+
   btn('rotate-cw','','FreeFrame.turn(90)','Rotate right 90 degrees','outline')+'</div><small>'+(active?'Drag edges to crop. Drag inside to reframe.':'Drag a corner to resize or the round arrow to rotate. Hold Shift for 15° steps.')+'</small></div>'
 }
 function toggle(){
  cropping=cropping===sel?null:sel
  panel();paint();icons()
 }
 function turn(delta){
  if(!Number.isFinite(delta))return
  mark();sel.r=angle(sel.r+delta);refresh()
 }
 function reset(){
  if(!sel.windowCrop)return
  mark()
  const q=rect(sel),w=sel.w/q.w,h=sel.h/q.h
  const [x,y]=rotate((.5-q.u-q.w/2)*w,(.5-q.v-q.h/2)*h,sel.r)
  sel.x+=sel.w/2+x-w/2;sel.y+=sel.h/2+y-h/2
  sel.w=w;sel.h=h;delete sel.windowCrop;cropping=null;refresh()
 }
 function setup(){
  box=document.createElement('div');box.className='freeFrame'
  for(const name of ['nw','n','ne','e','se','s','sw','w','rotate']){
   const knob=document.createElement('span')
   knob.dataset.grip=name;knob.className='frameGrip '+name
   knob.title=name==='rotate'?'Rotate freely':'Drag to adjust'
   if(name==='rotate')knob.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/></svg>'
   box.append(knob)
  }
  box.onpointerdown=begin
  box.onpointermove=update
  box.onpointerup=finish
  box.onpointercancel=box.onlostpointercapture=cancel
  pair.append(box)
 }
 function sync(){
  if(cropping!==sel)cropping=null
  const cv=pair.querySelector('[data-i="'+at+'"]')
  const text=sel?.kind==='Text'
  if((!text&&!enabled(sel))||!cv){box?.remove();return}
  if(!box?.isConnected)setup()
  box.classList.toggle('textFrame',text)
  box.style.setProperty('--inverse',-sel.r+'deg')
  const r=cv.getBoundingClientRect(),pr=pair.getBoundingClientRect()
  if(!r.width)return
  const [ox,oy]=local({clientX:r.left,clientY:r.top},cv)
  const [x1]=local({clientX:r.right,clientY:r.bottom},cv)
  const scale=r.width/(x1-ox),w=sel.w*scale,h=sel.h*scale
  const x=r.left-pr.left+(sel.x-ox)*scale,y=r.top-pr.top+(sel.y-oy)*scale
  Object.assign(box.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px',transform:'rotate('+sel.r+'deg)'})
  box.classList.toggle('cropping',cropping===sel)
  const [dx,dy]=rotate(0,-h/2-34,sel.r),bounds=stage.getBoundingClientRect()
  const tx=pr.left+x+w/2+dx,ty=pr.top+y+h/2+dy
  const outside=(x,y)=>x<bounds.left+18||x>bounds.right-18||y<bounds.top+18||y>bounds.bottom-18
  // Keep the handle on the same side through the entire gesture.
  if(!gesture){
   const flip=text&&outside(tx,ty)&&!outside(tx-2*dx,ty-2*dy)
   box.classList.toggle('below',flip)
   box.classList.toggle('inside',!flip&&outside(tx,ty))
  }
  const slider=$('[data-range="r"]')
  if(slider&&gesture)slider.value=angle(sel.r)
  box.classList.toggle('narrow',w<62);box.classList.toggle('short',h<62)
  const degrees=$('#frameDegrees')
  if(degrees&&document.activeElement!==degrees)degrees.value=angle(sel.r)
  box.dataset.angle=angle(sel.r)+'°'
 }
 function begin(e){
  if(e.button||!e.isPrimary||gesture)return
  const grip=e.target.closest('[data-grip]')?.dataset.grip||'pan'
  if(grip==='pan'&&cropping!==sel)return
  e.preventDefault();e.stopPropagation()
  const cv=pair.querySelector('[data-i="'+at+'"]'),[x,y]=local(e,cv)
  gesture={cv,id:e.pointerId,grip,x,y,o:{...sel},target:sel,moved:false}
  box.setPointerCapture(e.pointerId)
  box.classList.toggle('turning',grip==='rotate')
 }
 function update(e){
  const g=gesture
  if(!g||g.id!==e.pointerId||g.target!==sel)return
  const {o,grip,cv}=g,[x,y]=local(e,cv),q=rect(o)
  if(!g.moved){if(Math.hypot(x-g.x,y-g.y)<1)return;mark();g.moved=true}
  const [dx,dy]=rotate(x-g.x,y-g.y,-o.r)
  if(grip==='rotate'){
   const arg=(u,v)=>Math.atan2(v-o.y-o.h/2,u-o.x-o.w/2)
   const r=o.r+(arg(x,y)-arg(g.x,g.y))*180/Math.PI
   sel.r=angle(e.shiftKey?Math.round(r/15)*15:r)
  }else if(grip==='pan'){
   sel.windowCrop={...q,u:clamp(q.u-dx*q.w/o.w,0,1-q.w),v:clamp(q.v-dy*q.h/o.h,0,1-q.h)}
  }else{
   const a=grip.includes('w')?-1:grip.includes('e')?1:0,b=grip.includes('n')?-1:grip.includes('s')?1:0
   let w=o.w+a*dx,h=o.h+b*dy
   if(cropping===sel){
    const fullW=o.w/q.w,fullH=o.h/q.h
    w=a?clamp(w,Math.min(o.w,Math.max(8,.001*fullW)),fullW*(a<0?q.u+q.w:1-q.u)):o.w
    h=b?clamp(h,Math.min(o.h,Math.max(8,.001*fullH)),fullH*(b<0?q.v+q.h:1-q.v)):o.h
    sel.windowCrop={u:Math.max(0,q.u+(a<0?(o.w-w)/fullW:0)),v:Math.max(0,q.v+(b<0?(o.h-h)/fullH:0)),w:w/fullW,h:h/fullH}
   }else if(a&&b&&!o.unlock&&!e.altKey){
    const k=clamp((w*o.w+h*o.h)/(o.w**2+o.h**2),8/Math.min(o.w,o.h),Math.max(1,6000/Math.max(o.w,o.h)))
    w=o.w*k;h=o.h*k
   }else{
    w=a?clamp(w,8,6000):o.w;h=b?clamp(h,8,6000):o.h
   }
   const [mx,my]=rotate(a*(w-o.w)/2,b*(h-o.h)/2,o.r)
   Object.assign(sel,{x:o.x+(o.w-w)/2+mx,y:o.y+(o.h-h)/2+my,w,h})
  }
  paint()
 }
 function finish(e){
  if(!gesture||gesture.id!==e.pointerId)return
  const g=gesture;gesture=null;box.classList.remove('turning')
  if(g.moved&&sel===g.target){panel();done();sync()}
 }
 function cancel(e){
  if(!gesture||gesture.id!==e.pointerId)return
  const g=gesture;gesture=null;box.classList.remove('turning')
  if(g.moved&&g.target===sel){if(!g.o.windowCrop)delete sel.windowCrop;Object.assign(sel,g.o);paint()}
 }
 return {enabled,valid,controls,turn,reset,toggle,sync,drawInside,isCropping:o=>!!o&&cropping===o}
})()
