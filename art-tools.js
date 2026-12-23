// Controls shared by the pattern, layout and photo workspaces.
const StudioUI=(()=>{
 const icon=(i,t,title=t,cls='')=>'<button type="button" class="'+cls+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+ic(i)+t+'</button>'
 const range=(key,title,min,max,v,step=1,suffix='')=>`<label class="studioRange"><span>${title}<output>${v}${suffix}</output></span><input type="range" data-suffix="${suffix}" id="${key}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`
 function meter(input){
  const value=+input.value
  input.style.setProperty('--percent',100*(value-input.min)/(input.max-input.min)+'%')
  const out=input.closest('.studioRange')?.querySelector('output')
  if(out)out.textContent=value+(input.dataset.suffix||'')
 }
 function meters(root=dlg){
  root.querySelectorAll('input[type=range]').forEach(meter)
 }
 const color=(key,title,v)=>`<label class="studioInk"><input type=color id="${key}" value="${esc(v)}"><span>${title}</span></label>`
 const tabs=(arr,current)=>arr.map(([id,name,icon])=>`<button type=button data-tab="${id}" aria-pressed="${id===current}">${ic(icon)}${name}</button>`).join('')
 function on(title,fn,root=dlg){
  const b=root.querySelector('[title="'+title+'"]')
  b.onclick=fn;return b
 }
 function saveAs(blob,name){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob);link.download=name;link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 function preview(w=400,h=w){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv
 }
 function place(o,target,base=false){
  const page=pg()
  if(target&&!page.items.includes(target))return
  mark()
  if(target){Object.assign(target,o);sel=target}
  else{
   sel=o
   if(base)page.items.unshift(o);else page.items.push(o)
  }
  dlg.close();refresh()
 }
 function background(o){
  Object.assign(o,{x:0,y:0,w:pageW(),h:pageH(),r:0})
  const list=pg().items
  if(list.includes(o)){list.splice(list.indexOf(o),1);list.unshift(o)}
 }
 return {icon,range,meter,meters,color,tabs,on,saveAs,preview,place,background}
})()

const PatternStudio=(()=>{
 const {icon,range,meters,meter,color,on,saveAs,preview,place}=StudioUI
 const {all,byId,defaults,palettes}=PatternArt
 const storageKey='foldout-pattern-favorites'
 let liked=new Set()
 try{liked=new Set(JSON.parse(localStorage.getItem(storageKey)||'[]'))}catch{}
 const intro=()=>`<div class="patternIntro">
  <button type=button onclick="PatternStudio.open()" title="Pattern studio"><span><b>Pattern studio</b><small>${all.length} editable designs</small></span><canvas width=160 height=160></canvas>${ic('arrow-up-right')}</button>
  <div><button type=button onclick="VectorImport.open()" title="Import SVG">${ic('file-up')} Import SVG</button><a href="https://bookofshapes.com/" rel="noopener noreferrer" target="_blank">Book of Shapes ${ic('arrow-up-right')}</a></div>
 </div>`
 function tiles(root,query=''){
  const banner=$('.patternIntro canvas')
  if(banner)paint(banner,defaults('halo',0),'#ffeadb')
  const shown=all.filter(v=>('pattern '+v.name+' '+v.family).toLowerCase().includes(query.toLowerCase().trim()))
  if(!shown.length)return
  if(!query)root.insertAdjacentHTML('beforeend','<button class="wide outline" onclick="PatternStudio.open(\'eddy\')">'+ic('play')+' Motion patterns</button>')
  root.insertAdjacentHTML('beforeend','<h3>Generative patterns</h3><div class="partsGrid recipeThumbs"></div>')
  const wrap=root.lastChild
  for(const v of (query?shown:shown.slice(0,6)))wrap.append(tile(v,false,()=>open(v.id)))
  if(!query)root.insertAdjacentHTML('beforeend','<button class="wide outline" onclick="PatternStudio.open()">Browse all '+all.length+' patterns '+ic('arrow-right')+'</button>')
 }
 function paint(canvas,o,bg){
  const c=canvas.getContext('2d'),s=canvas.width
  c.clearRect(0,0,s,s)
  if(bg){c.fillStyle=bg;c.fillRect(0,0,s,s)}
  PatternArt.draw(c,{...o,w:s,h:s})
 }
 function tile(d,caption,fn){
  const b=document.createElement('button'),cv=preview(200)
  const o=defaults(d.id,all.indexOf(d))
  b.title=d.name;b.setAttribute('aria-label',d.name);b.dataset.pattern=d.id
  paint(cv,o,o.pattern.paper);b.append(cv)
  if(caption){
   const label=document.createElement('span');label.textContent=d.name;b.append(label)
   if(liked.has(d.id))b.insertAdjacentHTML('beforeend',ic('heart'))
  }
  b.onclick=fn;return b
 }
 function open(id='eddy',target=null){
  let obj=target?copy(target):defaults(id,all.findIndex(v=>v.id===id)),group='All'
  const page=pg(),p=()=>obj.pattern
  modal('Pattern studio',`<div class="artStudio">
   <div class="artLibrary">
    <div class="artFilters"><select id="patGroup" aria-label="Pattern category">${options(['All','Favorites',...new Set(all.map(x=>x.family))],'All')}</select><input id="patQuery" type=search placeholder="Find" aria-label="Find patterns"></div>
    <div id="patTiles"></div>
    <button class="outline wide" id="openImport">${ic('file-up')} Import SVG / ZIP</button>
   </div>
   <div class="artStage">
    <div id="patPaper"><canvas width=900 height=900 id="patPreview"></canvas><div id="motionArt" hidden tabindex="0" aria-label="Drag or use arrow keys to move the pattern center"></div></div>
    <div class="artStageBar">${icon('shuffle','Surprise me')}${icon('download','SVG','Download SVG')}${icon('copy','','Copy SVG')}</div>
   </div>
   <div class="artSettings" id="patSettings"></div>
  </div><div class="studioFooter"><a href="https://bookofshapes.com/" rel="noopener noreferrer" target="_blank">Book of Shapes ${ic('arrow-up-right')}</a>
  <span id="patMessage" role=status></span><span class=grow></span>
  ${!target?icon('layers','As background','Add as background','outline'):icon('plus','Add copy','Add copy','outline')}
  ${icon('check',target?'Update element':'Add element','Apply pattern','primary')}</div>`,1070)
  const holder=$('#patTiles'),settings=$('#patSettings')
  const art=$('#motionArt'),previewCanvas=$('#patPreview')
  let animation=0,last=0,dragId=null
  function stop(){
   cancelAnimationFrame(animation);animation=0
   if(settings.querySelector('#playMotion'))$('#playMotion').textContent='Play'
  }
  function seek(value){
   p().frame=value
   $('#frame').value=value;meter($('#frame'));draw()
  }
  function tick(now){
   if(!art.isConnected||!dlg.open||art.hidden){stop();return}
   if(now-last>=42){
    seek(Math.round((p().frame+Math.min(120,now-last)/60)*10)%1000/10)
    last=now
   }
   animation=requestAnimationFrame(tick)
  }
  dlg.addEventListener('close',stop,{once:true})
  function focusAt(x,y){
   const v=p()
   v.focusX=clamp(Math.round(x),0,100);v.focusY=clamp(Math.round(y),0,100)
   draw()
  }
  function follow(e){
   if(e.pointerId!==dragId)return
   const r=art.getBoundingClientRect()
   focusAt(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height)
  }
  art.onpointerdown=e=>{
   if(!e.isPrimary||e.button)return
   dragId=e.pointerId;art.setPointerCapture(dragId);follow(e)
  }
  art.onpointermove=follow
  art.onlostpointercapture=()=>{dragId=null}
  art.onkeydown=e=>{
   const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
   if(!dir)return
   e.preventDefault();const step=e.shiftKey?10:1
   focusAt(p().focusX+dir[0]*step,p().focusY+dir[1]*step)
  }
  function show(){
   const query=$('#patQuery').value.trim().toLowerCase()
   const rows=all.filter(v=>(group==='All'||group===v.family||group==='Favorites'&&liked.has(v.id))&&(v.name+' '+v.family).toLowerCase().includes(query)).sort((a,b)=>Number(b.family==='Motion')-Number(a.family==='Motion'))
   holder.replaceChildren(...rows.map(v=>tile(v,true,()=>pick(v.id))))
   if(!rows.length)holder.textContent=group==='Favorites'?'Tap a heart to save a favorite.':'No matches.'
   active();icons()
  }
  function active(){
   for(const b of holder.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.pattern===p().id)
  }
  function pick(key){
   const old=p()
   const v=defaults(key,all.findIndex(d=>d.id===key))
   obj={...obj,...v}
   if(target){Object.assign(p(),{paper:old.paper,opaque:old.opaque,accent:old.accent});obj.color=target.color}
   controls();active()
  }
  function draw(){
   if(!art.hidden){
    const svg=new DOMParser().parseFromString(PatternArt.svg(obj),'image/svg+xml').documentElement
    art.replaceChildren(svg)
    art.style.setProperty('--cx',p().focusX+'%');art.style.setProperty('--cy',p().focusY+'%')
   }else paint(previewCanvas,obj,page.bg)
   $('#patPaper').style.background=p().opaque?p().paper:page.bg
  }
  function controls(){
   stop()
   const v=p(),d=byId.get(v.id)
   const moving=d.family==='Motion'
   art.hidden=!moving;previewCanvas.hidden=moving
   settings.innerHTML=`<div class="studioLine"><div><small>${d.family}</small><h3>${d.name}</h3></div><span class="grow"></span>
   ${icon('heart','','Favorite pattern',liked.has(v.id)?'isLiked':'')}${icon('rotate-ccw','','Reset pattern')}</div>
   ${moving?'<div class="motionPanel"><div class="studioLine"><button id="playMotion">Play</button><button id="centerMotion">Recenter</button></div>'+range('frame','Frame',0,100,v.frame,.1,'%')+'<small>Drag the artwork to move its center. Add or save the current frame.</small></div>':''}
   <div class="swatchRow">${color('color','Ink',obj.color)}${color('accent','Accent',v.accent)}${color('paper','Paper',v.paper)}</div>
   <div class="artPalettes">${palettes.map(([x,y,z],i)=>`<button data-palette="${i}" title="Palette ${i+1}" aria-label="Palette ${i+1}" style="background:linear-gradient(115deg,${x} 42%,${y} 42% 70%,${z} 70%)"></button>`).join('')}</div>
   <label class="studioCheck"><input type=checkbox id="opaque" ${v.opaque?'checked':''}> Include paper color</label>
   ${range('n','Count',d.min,d.max,v.n)}
   ${range('amount',d.label,0,100,v.amount,1,'%')}
   ${PatternArt.hasLines(v)?range('weight','Line weight',.4,10,v.weight,.1):''}
   <div class="studioLine seedLine"><label>Seed<input type=number id=seed min=1 max=9999 value="${v.seed}"></label>${icon('dices','Remix','Remix pattern','outline')}</div>`
   if(moving){
    $('#playMotion').onclick=()=>{
     if(animation)return stop()
     $('#playMotion').textContent='Pause';last=performance.now();animation=requestAnimationFrame(tick)
    }
    $('#centerMotion').onclick=()=>focusAt(50,50)
    $('#frame').onpointerdown=stop
   }
   const fav=on('Favorite pattern',()=>{
    if(liked.has(v.id))liked.delete(v.id);else liked.add(v.id)
    try{localStorage.setItem(storageKey,JSON.stringify([...liked]))}catch{}
    fav.classList.toggle('isLiked',liked.has(v.id));fav.setAttribute('aria-pressed',liked.has(v.id))
    show()
   })
   fav.setAttribute('aria-pressed',liked.has(v.id))
   on('Reset pattern',()=>{obj={...obj,...defaults(d.id,all.indexOf(d))};controls()})
   on('Remix pattern',()=>{
    v.seed=1+Math.floor(Math.random()*9999)
    v.n=d.min+Math.floor(Math.random()*(d.max-d.min+1));v.amount=15+Math.floor(Math.random()*82)
    controls()
   })
   for(const b of settings.querySelectorAll('[data-palette]'))b.onclick=()=>{
    ;[obj.color,v.accent,v.paper]=palettes[b.dataset.palette];controls()
   }
   settings.oninput=e=>{
    const el=e.target,k=el.id
    if(k==='frame')stop()
    if(k==='color')obj.color=el.value
    else if(k==='opaque')v.opaque=el.checked
    else if(el.type==='color'){v[k]=el.value;if(k==='paper')$('#opaque').checked=v.opaque=true}
    else if(el.type==='number')v.seed=clamp(Math.round(+el.value),1,9999)
    else{v[k]=+el.value;meter(el)}
    draw()
   }
   $('#seed').onchange=e=>e.target.value=v.seed
   meters(settings);icons();draw()
  }
  $('#patGroup').onchange=e=>{group=e.target.value;show()}
  $('#patQuery').oninput=show
  $('#openImport').onclick=()=>VectorImport.open()
  on('Surprise me',()=>{
   const next=(all.findIndex(d=>d.id===p().id)+1+Math.floor(Math.random()*(all.length-1)))%all.length
   group=$('#patGroup').value='All';$('#patQuery').value=''
   pick(all[next].id);show();holder.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
  })
  on('Download SVG',()=>{stop();saveAs(new Blob([PatternArt.svg(obj)],{type:'image/svg+xml'}),'foldout-'+p().id+'.svg')})
  on('Copy SVG',async()=>{
   stop()
   const msg=$('#patMessage')
   try{await navigator.clipboard.writeText(PatternArt.svg(obj));msg.textContent='SVG copied'}
   catch{msg.textContent='Use Download SVG'}
   setTimeout(()=>msg.textContent='',2200)
  })
  function add(base){
   stop()
   const side=350
   const o={...shape(obj.name,(pageW()-side)/2,(pageH()-side)/2,side,side,obj.color),pattern:p()}
   if(base)StudioUI.background(o)
   place(o,null,base)
  }
  on('Apply pattern',()=>{stop();target?place(obj,target):add(false)})
  if(target)on('Add copy',()=>add(false));else on('Add as background',()=>add(true))
  show();controls()
  holder.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 return {intro,tiles,open}
})()
