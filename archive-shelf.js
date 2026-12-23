// The library shelf uses real CSS faces for the cover, spine and paper edges.
const ArchiveShelf=(()=>{
 const editions=[
  ['Field Notes',0,'Travel',0],['Ember',-1,'Graphic',12],['Forma',68,'Graphic',6],['Gaze',76,'Fashion',7],['Signal',84,'Music',8],
  ['Sunday album',34,'Album',1],
  ['Night Shift',13,'Music',2],['Still',28,'Photography',3],['Far shore',46,'Photography',5]
 ]
 let root,scene,items=[],index=0,signature='',faces=[],drag=null,ignoreClick=false,raf=0
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
 const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n}
 function mount(){
  if(root)return
  root=el('section','archiveShelf')
  root.setAttribute('aria-label','Interactive zine shelf')
  root.innerHTML=`
   <div class="archiveTop"><span><i></i> Foldout / Collection</span><span class="archiveEdition">Zine archive</span></div>
   <div class="archiveStage">
    <div class="archiveMark markLeft" aria-hidden="true">F<span>O</span></div>
    <div class="archiveMark markRight" aria-hidden="true">Z<span>N</span></div>
    <div class="archiveFloor" aria-hidden="true"></div>
    <div class="archiveScene"></div>
   </div>
   <div class="archiveCaption">
    <button class="archiveArrow" data-dir="-1" aria-label="Previous zine" title="Previous zine"></button>
    <div class="archiveInfo" aria-live="polite"><span class="archiveCategory"></span><h2 class="archiveTitle"></h2><span class="archiveCount"></span></div>
    <button class="archiveArrow" data-dir="1" aria-label="Next zine" title="Next zine"></button>
   </div>
   <div class="archiveTimeline"><span>01</span><input type="range" min="0" max="1" value="0" aria-label="Browse zine shelf"><span class="archiveEnd"></span></div>
   <div class="archiveAction"><button class="archiveOpen"></button><span>Swipe to browse · Tap cover to read</span></div>`
  const title=document.querySelector('.shelfTitle')
  title.after(root)
  scene=root.querySelector('.archiveScene')
  for(const b of root.querySelectorAll('.archiveArrow')){
   const dir=+b.dataset.dir
   b.innerHTML=ic(dir<0?'arrow-left':'arrow-right')
   b.onclick=()=>select(index+dir)
  }
  root.querySelector('input').oninput=e=>select(+e.target.value)
  root.querySelector('.archiveOpen').onclick=()=>{
   const item=items[index]
   if(item.id)openZine(item.id)
   else FoldoutUI.useBook(item.template)
  }
  const stage=root.querySelector('.archiveStage')
  stage.addEventListener('pointerdown',e=>{
   if(reader)return
   if(!e.isPrimary||e.button!==0||drag)return
   ignoreClick=false
   drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}
  })
  stage.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return
   const dx=drag.x-e.clientX,dy=drag.y-e.clientY
   if(!drag.moved){
    if(Math.abs(dx)<7)return
    if(Math.abs(dy)>Math.abs(dx)){drag=null;return}
    stage.setPointerCapture(e.pointerId)
    drag.moved=true
    stage.classList.add('isDragging')
    stop()
    drag.start=position
   }
   drag.offset=Math.max(-1,Math.min(1,dx/Math.max(112,cover*.76)))
   if(!reduced())layout(drag.start+drag.offset)
  })
  function release(e,cancel=false){
   if(!drag||e&&e.pointerId!==drag.id)return
   const {moved,offset}=drag
   drag=null
   stage.classList.remove('isDragging')
   if(!moved)return
   ignoreClick=true
   select(index+(!cancel&&Math.abs(offset)>.24?Math.sign(offset):0))
  }
  stage.addEventListener('pointerup',e=>release(e))
  stage.addEventListener('pointercancel',e=>release(e,true))
  // Touch capture transfers from a book to the stage on the first horizontal move.
  stage.addEventListener('lostpointercapture',e=>{if(e.target===stage)release(e,true)})
  root.addEventListener('keydown',e=>{
   if(reader)return
   if(e.target.tagName==='INPUT')return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(index+(e.key==='ArrowLeft'?-1:1))}
   if(e.key==='Home'||e.key==='End'){e.preventDefault();select(e.key==='Home'?0:items.length-1)}
  })
  new ResizeObserver(()=>{
   release(null,true)
   stop()
   const book=faces[index]
   if(!book||!stage.clientWidth)return
   cover=book.querySelector('.bookShell').offsetWidth
   depth=book.querySelector('.bookSpine').offsetWidth
   layout(index)
  }).observe(stage)
 }
 function makeBook(item,i){
  const b=el('button','archiveBook')
  b.style.setProperty('--spineInk',['#3649be','#c04d83','#087e77','#8765ca','#2475b9','#42845c'][i%6])
  b.type='button';b.setAttribute('aria-label','Select '+item.name)
  const shell=el('span','bookShell')
  const front=el('span','bookFace bookFront')
  if(item.cover){
   const img=new Image();img.alt='';img.draggable=false;img.src=item.cover;front.append(img)
  }else front.append(raw(layouts[item.layout],480))
  const back=el('span','bookFace bookBack')
  const spine=el('span','bookFace bookSpine')
  const spineTitle=el('span','spineTitle',item.name);spine.append(spineTitle)
  const edge=el('span','bookFace bookEdge'),top=el('span','bookFace bookTop'),bottom=el('span','bookFace bookBottom')
  spine.dataset.number=String(i+1).padStart(2,'0')
  shell.append(front,back,spine,edge,top,bottom);b.append(shell)
  b.onclick=e=>{
   if(ignoreClick&&e.detail){ignoreClick=false;return}
   if(i===index)open(item);else select(i)
  }
  return b
 }
 function open(item){
  if(!item)return
  if(item.id)readBooklet(item.id)
  else FoldoutUI.showBook(item.template)
 }
 function distance(i,position){
  const n=items.length
  return ((i-position+n/2)%n+n)%n-n/2
 }
 let position=0,cover=180,depth=30
 function stop(){cancelAnimationFrame(raf);raf=0}
 function layout(pos){
  position=pos
  const step=depth*.9+5,n=items.length
  // Pack the spines against the projected widths of the two turning covers.
  const first=Math.floor(pos),t=pos-first
  function dimensions(open){
   const angle=90-87*open,r=angle*Math.PI/180
   const scale=.9+.1*open
   return {angle,scale,width:(cover*Math.cos(r)+depth*Math.sin(r))*scale}
  }
  const a=dimensions(1-t),b=dimensions(t),closed=dimensions(0)
  const gap=5+Math.min(18,cover*.065)
  const origin=-t*((a.width+b.width)/2+gap)
  for(let i=0;i<n;i++){
   const book=faces[i],d=distance(i,pos),slot=Math.round(d+t)
   const dim=slot===0?a:slot===1?b:closed
   let x=origin
   if(slot<0)x-=(a.width+closed.width)/2+5+(gap-5)*(1-t)+(-slot-1)*step
   if(slot>0)x+=(a.width+b.width)/2+gap
   if(slot>1)x+=(b.width+closed.width)/2+5+(gap-5)*t+(slot-2)*step
   book.hidden=Math.abs(d)>12
   if(book.hidden)continue
   book.style.width=dim.width+'px'
   book.style.transform='translate(-50%,-50%) translateX('+x+'px)'
   book.style.opacity=Math.min(1,(n/2-Math.abs(d))*2)
   book.style.setProperty('--angle',dim.angle+'deg')
   book.style.setProperty('--scale',dim.scale)
   book.classList.toggle('selected',i===index)
   book.setAttribute('aria-pressed',i===index)
   book.tabIndex=i===index?0:-1
  }
 }
 function settle(){
  stop()
  const start=position,delta=distance(index,start)
  if(reduced()||Math.abs(delta)<.001){layout(index);return}
  const began=performance.now()
  function frame(now){
   const t=Math.min(1,Math.max(0,(now-began)/460))
   if(t===1){layout(index);raf=0;return}
   layout(start+delta*(1-(1-t)**3))
   raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame)
 }
 function select(i){
  if(!items.length)return
  index=(i%items.length+items.length)%items.length
  const item=items[index]
  root.querySelector('.archiveCategory').textContent=item.type
  root.querySelector('.archiveTitle').textContent=item.name
  root.querySelector('.archiveCount').textContent=String(index+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0')
  root.querySelector('.archiveOpen').innerHTML=ic('pencil')+(item.id?'Edit zine':'Edit a copy')
  const range=root.querySelector('input')
  range.value=index;range.style.setProperty('--progress',100*index/Math.max(1,items.length-1)+'%')
  root.querySelector('.archiveEnd').textContent=String(items.length).padStart(2,'0')
  settle();icons()

 }
 function refresh(cards){
  mount()
  const sorted=[...cards].sort((a,b)=>b.modified-a.modified)
  const next=[...sorted.map(c=>({id:c.id,name:c.name,cover:c.cover,type:'My zines · '+c.count+' pages'})),
   ...editions.map(([name,layout,type,template])=>({name,layout:layout<0?layouts.length-8:layout,type:'Template · '+type,template}))]
  const sig=JSON.stringify(sorted.map(c=>[c.id,c.revision]))
  if(sig===signature&&faces.length)return
  const previous=items[index]?.id
  stop();drag=null;scene.parentElement.classList.remove('isDragging')
  items=next;signature=sig
  const keep=previous?items.findIndex(v=>v.id===previous):-1
  index=keep>=0?keep:0
  faces=items.map(makeBook)
  scene.replaceChildren(...faces)
  root.querySelector('input').max=String(items.length-1)
  position=index;select(index)
 }
 let reader=null,focusBefore,closing=false
 async function returnBook(){
  if(!reader||closing)return
  if(reduced())return close()
  const current=reader,canvas=current.querySelector('#book')
  closing=true;current.inert=true
  const folded=await window.reading.fold()
  if(reader!==current||!folded)return
  const target=faces[index].querySelector('.bookFront').getBoundingClientRect()
  const r=canvas.getBoundingClientRect()
  const x=target.left+target.width/2-r.left-r.width/2
  const y=target.top+target.height/2-r.top-r.height/2
  const scale=Math.min(target.width/folded.width,target.height/folded.height)
  const timing={duration:365,easing:'cubic-bezier(.23,.65,.24,1)',fill:'forwards'}
  const finish='translate('+x+'px,'+y+'px) scale('+scale+')'
  const move=canvas.animate([{transform:'none'},{transform:finish+' perspective(950px) rotateY(24deg)',offset:.53},{transform:finish+' perspective(950px) rotateY(3deg)'}],timing)
  const slide=scene.animate([{opacity:0,transform:'scale(1.12)'},{opacity:1,transform:'none'}],timing)
  await move.finished.catch(()=>{})
  if(reader===current)close()
  slide.cancel()
 }
 function close(){
  if(!reader)return
  closing=false
  reader.dispatchEvent(new Event('close'))
  reader.remove();reader=null
  root.classList.remove('isReading')
  scene.inert=false
  if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true})
 }
 function read(html,doc){
  close()
  focusBefore=document.activeElement
  const chosen=items.findIndex(o=>doc.shelfID?o.id===doc.shelfID:o.template===doc.templateID)
  if(chosen>=0&&chosen!==index)select(chosen)
  stop();layout(index)
  scene.inert=true
  reader=el('div','shelfReader')
  reader.innerHTML=html
  const back=el('button','shelfReturn')
  back.innerHTML=ic('arrow-left')+' Shelf'
  back.onclick=returnBook
  reader.querySelector('.booktop').prepend(back)
  root.classList.add('isReading')
  root.append(reader)
  icons()
  const rect=root.getBoundingClientRect()
  if(rect.top<45||rect.bottom>innerHeight)root.scrollIntoView({block:'center',behavior:reduced()?'instant':'smooth'})
  back.focus({preventScroll:true})
  return reader
 }
 return {refresh,read,close,returnBook}
})()
