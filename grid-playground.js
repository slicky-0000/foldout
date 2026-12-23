const GridPlay=(()=>{
 const {icon,range,color,meter,meters,tabs,on,preview,place,saveAs}=StudioUI
 const presets=[
  ['Modular',3,4,[]],['Feature',3,4,[[0,0,3,2],[0,2,2,1],[0,3,2,1]]],
  ['Gallery',2,3,[[0,1,2,1]]],['Cover',3,5,[[0,0,3,1],[0,1,3,3],[0,4,2,1]]],
  ['Columns',4,4,[[0,0,1,4],[1,0,2,3],[3,0,1,2],[3,2,1,2],[1,3,2,1]]],
  ['Contact sheet',4,5,[]],['Triptych',3,1,[]],['Diptych',2,1,[]]
 ]
 function valid(g){
  const integer=(v,max,min=0)=>Number.isInteger(v)&&v>=min&&v<=max
  return g&&integer(g.cols,10,1)&&integer(g.rows,12,1)&&integer(g.margin,100)&&integer(g.gap,32)&&
   Array.isArray(g.merges)&&g.merges.length<=120&&g.merges.every(b=>Array.isArray(b)&&b.length===4&&b.every(x=>integer(x,12))&&b[2]&&b[3]&&b[0]+b[2]<=g.cols&&b[1]+b[3]<=g.rows)
 }
 function boxes(g){
  const {cols,rows,margin:m,gap,merges}=g
  const dx=(pageW()-m*2+gap)/cols,dy=(pageH()-m*2+gap)/rows,list=[]
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const group=merges.find(([a,b,w,h])=>x>=a&&y>=b&&x<a+w&&y<b+h)
   if(group&&(group[0]!==x||group[1]!==y))continue
   const cell=group||[x,y,1,1]
   list.push({x:m+x*dx,y:m+y*dy,w:cell[2]*dx-gap,h:cell[3]*dy-gap,cell})
  }
  return list
 }
 function guide(ctx,g,index=-1,drag=null){
  ctx.save()
  ctx.lineWidth=1.25
  boxes(g).forEach(({x,y,w,h},i)=>{
   const active=index===i
   ctx.strokeStyle='rgba(255,255,255,.8)';ctx.strokeRect(x,y,w,h)
   ctx.setLineDash(active?[]:[5,3]);ctx.strokeStyle=active?'#fa4a12':'#3956e7';ctx.lineWidth=active?3:1.25;ctx.strokeRect(x,y,w,h);ctx.setLineDash([])
   if(active){ctx.fillStyle='#ff59142e';ctx.fillRect(x,y,w,h)}
   if(index>=0){
    ctx.fillStyle=active?'#dd400e':'#212128d9';ctx.fillRect(x,y,26,22)
    ctx.fillStyle='white';ctx.font='600 14px Arial';ctx.fillText(i+1,x+4,y+16)
   }
  })
  if(drag){
   ctx.fillStyle='#ff531a36';ctx.fillRect(drag.x,drag.y,drag.w,drag.h)
   ctx.strokeStyle='#ff531a';ctx.strokeRect(drag.x,drag.y,drag.w,drag.h)
  }
  ctx.restore()
 }
 // Only editor canvases pass through this overlay, including in bound mode.
 function overlay(cv,i){
  const g=d.pages[i].layoutGrid
  if(!g?.show||!valid(g))return
  const c=cv.getContext('2d')
  c.save()
  if(bound()){
   const w=papers[d.paper][0]/2,s=cv.width/w,{x,y,a,b}=geometry(i+1,w,w*pageH()/pageW())
   c.translate(x*s,y*s);c.scale(a*s/pageW(),b*s/pageH())
  }else c.scale(cv.width/pageW(),cv.height/pageH())
  guide(c,g);c.restore()
 }
 function snap(o){
  const g=pg().layoutGrid
  if(!g?.snap||!valid(g)||o.r)return
  const list=boxes(g)
  for(const [key,length] of [['x','w'],['y','h']]){
   let shift=6
   for(const b of list)for(const k of [0,.5,1]){
    const dist=b[key]-o[key]+(b[length]-o[length])*k
    if(Math.abs(dist)<Math.abs(shift))shift=dist
   }
   if(Math.abs(shift)<6)o[key]+=shift
  }
 }
 function open(mode='layout',target=null){
  const w=pageW(),h=pageH(),page=pg(),base=copy(page),draft=copy(page)
  const g=draft.layoutGrid=valid(page.layoutGrid)?copy(page.layoutGrid):{cols:3,rows:4,margin:32,gap:12,merges:[],show:true,snap:true}
  const layers=target?copy(target.screen):copy(GridArt.presets[0].slice(1))
  const photo=page.items.find(o=>o.kind==='Photo')
  let selected=0,layer=0,arranged=false,play=false,timer=0,mergeStart,dragArea,moveOrigin,choice=0
  const artwork=target?{...target,screen:layers}:{...shape('Grid artwork',0,0,w,h,ink),screen:layers}
  let behind=!page.items.some(o=>o.w>=w*.88&&o.h>=h*.88)
  const output=()=>mode==='layout'?draft:{...base,items:target?page.items.map(o=>o===target?artwork:o):behind?[artwork,...page.items]:[...page.items,artwork]}
  modal('Grid Playground',`<div class="gridDesk">
   <div class="gridStage">
    <div class="toolTabs" id="gridModes">${tabs(target?[['art','Artwork','shapes']]:[['layout','Layout','panels-top-left'],['art','Artwork','shapes']],mode)}</div>
    <div id="gridSheet"><canvas width="${w}" height="${h}" id="gridPreview" aria-label="Page design preview"></canvas></div>
    <div id="gridHint" role=status></div>
   </div>
   <div class="gridTools"></div>
  </div><div class="studioFooter"><span class=grow></span>${icon('undo-2','Cancel')}${icon('check','Apply','Apply grid','primary')}</div>`,990)
  const cv=$('#gridPreview'),tools=$('.gridTools'),hint=$('#gridHint'),apply=dlg.querySelector('[title="Apply grid"]')
  const cellAt=([x,y])=>boxes(g).findIndex(b=>x>=b.x&&y>=b.y&&x<=b.x+b.w&&y<=b.y+b.h)
  const point=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*w/r.width,(e.clientY-r.top)*h/r.height]}
  function renderPreview(){
   raw({...output(),wideDesign:!!d.landscape},w,h,null,cv)
   if(mode==='layout')guide(cv.getContext('2d'),g,selected,dragArea)
  }
  function fit(o,r){
   if(!r||o.pairKey)return
   if(o.kind==='Photo'){
    Object.assign(o,{x:r.x,y:r.y,w:r.w,h:r.h,fit:false,r:0,zoom:1,fx:.5,fy:.5})
    delete o.half
   }else{
    if(o.kind==='Text')measure(cv.getContext('2d'),o)
    const k=Math.min(r.w/o.w,r.h/o.h)
    if(o.kind==='Text'){o.size=Math.min(260,o.size*k);measure(cv.getContext('2d'),o)}
    else{o.w*=k;o.h*=k}
    o.r=0;o.x=r.x+(r.w-o.w)/2;o.y=r.y+(r.h-o.h)/2
   }
  }
  function fitItem(o,slot){
   const cells=boxes(g)
   for(const item of draft.items)if(item.cellIndex===slot)delete item.cellIndex
   o.cellIndex=slot;fit(o,cells[slot])
   selected=(slot+1)%cells.length
  }
  function reflow(){
   const cells=boxes(g);selected=Math.min(selected,cells.length-1)
   if(arranged){
    const photos=draft.items.filter(o=>o.kind==='Photo'&&!o.pairKey)
    photos.forEach((o,i)=>{
     if(cells[i]){o.cellIndex=i;fit(o,cells[i])}
     else if(page.items[i])delete o.cellIndex
    })
   }
   for(const item of draft.items)if(Number.isInteger(item.cellIndex)&&cells[item.cellIndex])fit(item,cells[item.cellIndex])
   renderPreview()
  }
  function layoutControls(){
   const cells=boxes(g),current=cells[selected]
   apply.innerHTML=ic('check')+'Apply layout'
   hint.textContent='Select a cell or drag across several to merge them.'
   tools.innerHTML=`<div class="studioLine"><h3>Page ${at+1}</h3><span class=grow></span>${icon('rotate-ccw','Reset','Reset grid')}</div>
    <div class="gridPresets"></div>
    <div class="gridSizing">
    ${range('cols','Columns',1,10,g.cols)}${range('rows','Rows',1,12,g.rows)}
    ${range('margin','Margin',0,100,g.margin)}${range('gap','Gap',0,32,g.gap)}</div>
    <div class="gridActions">
     <div class="studioLine"><strong>Cell ${selected+1} / ${cells.length}</strong><span class=grow></span>${icon('split','Split','Split cell','outline')}</div>
     <div class="studioLine"><select id="cellLayer" aria-label="Choose page layer"></select>${icon('move','Place','Place layer','outline')}</div>
     <div class="studioLine">${icon('image','Photos','Choose photos','outline')}${icon('type','Add text','Add text','outline')}</div>
     <div id="gridPhotos" hidden></div>
     ${icon('gallery-horizontal-end','Arrange page photos','Arrange page photos','wide outline')}
    </div>
    <label class="studioCheck"><input id="showGrid" type=checkbox ${g.show?'checked':''}> Show guides in the editor</label>
    <label class="studioCheck"><input id="snapGrid" type=checkbox ${g.snap?'checked':''}> Snap layers when moving</label>
    <small>Guides stay off prints and exports. Linked spreads stay in place.</small>`
   const selector=$('#cellLayer'),optionsList=draft.items.map((o,i)=>({o,i})).filter(({o})=>!o.pairKey)
   for(const {o,i} of optionsList)selector.add(new Option((i+1)+' · '+(o.text||o.name||o.kind).slice(0,30),i))
   if(!optionsList.length)selector.add(new Option('No layers yet',''))
   if(optionsList.some(v=>v.i===choice))selector.value=String(choice)
   selector.onchange=()=>choice=+selector.value
   const presetsBox=$('.gridPresets')
   for(const [name,cols,rows,merges] of presets){
    const button=document.createElement('button'),cv=preview(48,52)
    button.title=name;button.setAttribute('aria-label',name)
    const ctx=cv.getContext('2d')
    for(const r of boxes({cols,rows,merges,margin:0,gap:14})){
     ctx.fillStyle='#35352f';ctx.fillRect(3+r.x*42/w,2+r.y*48/h,Math.max(1,r.w*42/w-1),Math.max(1,r.h*48/h-1))
    }
    button.append(cv)
    button.onclick=()=>{Object.assign(g,{cols,rows,merges:copy(merges)});selected=0;reflow();layoutControls()}
    presetsBox.append(button)
   }
   tools.oninput=e=>{
    const el=e.target
    if(el.type!=='range')return
    g[el.id]=+el.value;meter(el)
    if(['cols','rows'].includes(el.id))g.merges=[]
    reflow()
   }
   tools.onchange=e=>{if(['cols','rows'].includes(e.target.id))layoutControls()}
   $('#showGrid').onchange=e=>g.show=e.target.checked
   $('#snapGrid').onchange=e=>g.snap=e.target.checked
   on('Split cell',()=>{
    g.merges=g.merges.filter(m=>m!==current.cell);reflow();layoutControls()
   }).disabled=current.cell[2]*current.cell[3]===1
   on('Place layer',()=>{
    arranged=false;fitItem(draft.items[+selector.value],selected);choice=(+selector.value+1)%draft.items.length;layoutControls();renderPreview()
   }).disabled=!optionsList.length
   on('Add text',()=>{
    const o=txt('YOUR TITLE',0,0,30,0)
    draft.items.push(o);fitItem(o,selected);choice=draft.items.length-1;layoutControls();renderPreview()
    hint.textContent='After applying, select the text to change the words and font.'
   })
   on('Choose photos',()=>choosePhotos(src=>{
    arranged=false
    const o={...photoLayer(),src}
    draft.items.push(o);fitItem(o,selected);choice=draft.items.length-1
    layoutControls();renderPreview()
   }))
   const count=draft.items.filter(o=>o.kind==='Photo'&&!o.pairKey).length
   on('Arrange page photos',()=>{
    arranged=true;reflow()
    hint.textContent=Math.min(cells.length,count)+' photos arranged.'+(cells.length<count?' Extra photos keep their positions.':'')
   }).disabled=!count
   on('Reset grid',()=>{
    Object.assign(g,{cols:3,rows:4,margin:32,gap:12,merges:[],show:true,snap:true})
    draft.items=copy(page.items);for(const o of draft.items)delete o.cellIndex
    arranged=false;selected=0;layoutControls();renderPreview()
   })
   meters(tools);icons()
  }
  function photoLayer(){return {kind:'Photo',w:1,h:1,x:0,y:0,r:0}}
  async function choosePhotos(insert){
   const root=$('#gridPhotos')
   if(!root.hidden){root.hidden=true;return}
   root.hidden=false;root.innerHTML='<b>My uploads</b><div class="miniPics"></div><b>Samples</b><div class="miniPics"></div>'
   const [mine,samples]=root.querySelectorAll('.miniPics')
   const add=(box,thumb,title,callback)=>{
    const b=document.createElement('button'),im=new Image();im.alt=title;im.src=thumb;b.title=title;b.append(im);box.append(b)
    b.onclick=async()=>{
     b.disabled=true
     try{const src=await callback();await loadPhoto(src);if(root.isConnected&&dlg.open)insert(src)}
     catch{hint.textContent='Could not open that image.'}
     finally{b.disabled=false}
    }
   }
   pics.forEach((url,i)=>add(samples,url,'Sample '+(i+1),()=>url))
   await galleryReady
   if(!photoIndex.length)mine.textContent='Add photos in the Photos panel.'
   for(const [i,{key,thumb}] of photoIndex.entries())add(mine,thumb,'Upload '+(i+1),()=>volatilePhotos.get(key)?.src||queryPhotos('files',s=>s.get(key)))
   root.scrollIntoView({block:'nearest'})
  }
  function pause(){
   clearInterval(timer);play=false
   if($('#gridPlay'))$('#gridPlay').innerHTML=ic('play')+' Play'
  }
  function artControls(){
   const l=layers[layer]
   if(l.field==='Photo'&&!l.photo)l.photo=GridArt.sample(images[photo?.src||pics[0]],artwork.w,artwork.h)
   hint.textContent='Drag to move the center. Apply captures the current frame.'
   apply.innerHTML=ic('check')+(target?'Update artwork':'Add artwork')
   const menu=(id,name,list)=>`<label>${name}<select id="${id}">${options(list,l[id])}</select></label>`
   const grids=GridArt.presets
   tools.innerHTML=`<div class="studioLine"><select id="screenPreset" aria-label="Art preset"><option value="">Art presets</option>${grids.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')}</select>
    <button id="gridPlay" class="outline" title="Play or pause">${play?ic('pause')+' Pause':ic('play')+' Play'}</button></div>
    ${target?'':'<label class="studioCheck"><input type="checkbox" id="behindGrid" '+(behind?'checked':'')+'> Behind existing artwork</label>'}
    <div class="artLayers">${layers.map((v,i)=>`<button data-layer="${i}" title="Layer ${i+1} · ${v.shape}" aria-pressed="${layer===i}"><i style="background:${v.color}"></i>${i+1}</button>`).join('')}${icon('plus','','Add layer')}</div>
    <div class="studioLine layerBtns">Layer ${layer+1}<span class=grow></span>${icon(l.hidden?'eye-off':'eye','','Show or hide layer') }${icon('arrow-down','','Move layer back')}${icon('arrow-up','','Move layer forward')}${icon('copy','','Copy layer')}${icon('trash-2','','Remove layer')}</div>
    <div class="gridSizing">${menu('shape','Mark',GridArt.shapes)}${menu('field','Distribution',GridArt.fields)}
     ${menu('region','Region',GridArt.regions)}${color('color','Ink',l.color)}</div>
    ${l.field==='Photo'?icon('image','Use another image','Image source','wide outline')+'<div id="gridPhotos" hidden></div>':''}
    <div class="gridSizing">
     ${range('size','Size',4,64,l.size)}${range('gap','Gap',0,36,l.gap)}
     ${range('density','Density',0,100,l.density,1,'%')}${range('opacity','Opacity',0,100,l.opacity,1,'%')}
     ${!['Photo','Gradient','Random'].includes(l.field)?range('scale','Frequency',1,100,l.scale):''}
     ${!['ASCII','Binary'].includes(l.shape)?range('outline','Stroke',0,5,l.outline,.25):''}
    </div>
    ${!['Photo','Random'].includes(l.field)?range('phase','Phase',0,360,l.phase,1,'°'):''}
    <div class="studioLine">${icon('dices','Remix','Randomize layer','outline')}${icon('download','PNG','Save grid PNG','outline')}</div>`
   if(!target)$('#behindGrid').onchange=e=>{behind=e.target.checked;renderPreview()}
   for(const b of tools.querySelectorAll('[data-layer]'))b.onclick=()=>{layer=+b.dataset.layer;artControls()}
   $('#screenPreset').onchange=e=>{
    if(!e.target.value)return
    layers.splice(0,layers.length,...copy(grids[+e.target.value].slice(1)))
    layer=0;pause();artControls()
   }
   function add(v){layers.push(v);layer=layers.length-1;artControls()}
   on('Add layer',()=>add(GridArt.make('Crosses','Clouds','#ef4b1a',{density:50,seed:layers.length+6}))).disabled=layers.length>=6
   on('Show or hide layer',()=>{l.hidden=!l.hidden;artControls()})
   on('Move layer back',()=>{layers.splice(layer,1);layers.splice(--layer,0,l);artControls()}).disabled=!layer
   on('Move layer forward',()=>{layers.splice(layer,1);layers.splice(++layer,0,l);artControls()}).disabled=layer===layers.length-1
   on('Copy layer',()=>add({...l,cx:(l.cx+5)%100})).disabled=layers.length>=6
   on('Remove layer',()=>{layers.splice(layer,1);layer=Math.max(0,layer-1);artControls()}).disabled=layers.length===1
   on('Randomize layer',()=>{
    l.phase=roundPhase(Math.random()*360);l.seed=1+Math.floor(Math.random()*9999)
    l.scale=12+Math.floor(Math.random()*75);l.density=30+Math.floor(Math.random()*65)
    artControls()
   })
   on('Save grid PNG',()=>{
    pause()
    const cv=preview(roundPhase(artwork.w*3),roundPhase(artwork.h*3))
    const ctx=cv.getContext('2d');ctx.scale(3,3);GridArt.draw(ctx,artwork)
    cv.toBlob(blob=>{if(blob)saveAs(blob,'foldout-grid.png')})
    icons()
   })
   if(l.field==='Photo')on('Image source',()=>choosePhotos(url=>{
    l.photo=GridArt.sample(images[url],artwork.w,artwork.h);artControls()
   }))
   const playButton=$('#gridPlay')
   playButton.disabled=['Photo','Random'].includes(l.field)
   if(playButton.disabled)pause()
   playButton.onclick=()=>{
    if(play)pause()
    else{
     play=true;playButton.innerHTML=ic('pause')+' Pause'
     timer=setInterval(()=>{
      if(!dlg.open||!cv.isConnected)return pause()
      const l=layers[layer];l.phase=(l.phase+3)%360
      if($('#phase')){$('#phase').value=l.phase;meter($('#phase'))}
      renderPreview()
     },65)
    }
    icons()
   }
   tools.oninput=e=>{
    const el=e.target
    if(el.type==='range'){l[el.id]=+el.value;meter(el)}
    else if(el.type==='color'){l.color=el.value;tools.querySelector('[data-layer="'+layer+'"] i').style.background=l.color}
    else return
    renderPreview()
   }
   tools.onchange=e=>{
    if(e.target.tagName!=='SELECT'||e.target.id==='screenPreset')return
    l[e.target.id]=e.target.value;pause();artControls()
   }
   icons();meters(tools);renderPreview()
  }
  const roundPhase=Math.round
  function switchMode(m){
   pause();mode=m
   for(const b of $('#gridModes').children)b.setAttribute('aria-pressed',b.dataset.tab===mode)
   tools.scrollTop=0
   if(mode==='layout')layoutControls();else artControls()
   renderPreview()
  }
  for(const b of $('#gridModes').children)b.onclick=()=>switchMode(b.dataset.tab)
  function mergeBounds(start,end){
   const boxesNow=boxes(g),from=boxesNow[start].cell,to=boxesNow[end].cell
   let x=Math.min(from[0],to[0]),y=Math.min(from[1],to[1])
   let a=Math.max(from[0]+from[2],to[0]+to[2]),b=Math.max(from[1]+from[3],to[1]+to[3])
   // Expand to whole existing cells. A merge must never leave overlapping spans.
   let changed
   do{
    changed=false
    for(const [X,Y,W,H] of g.merges){
     if(X>=a||Y>=b||X+W<=x||Y+H<=y)continue
     if(X<x||Y<y||X+W>a||Y+H>b){
      x=Math.min(x,X);y=Math.min(y,Y);a=Math.max(a,X+W);b=Math.max(b,Y+H);changed=true
     }
    }
   }while(changed)
   const group=[x,y,a-x,b-y]
   const merges=[...g.merges.filter(([X,Y])=>X<x||Y<y||X>=a||Y>=b),group]
   const list=boxes({...g,merges}),idx=list.findIndex(c=>c.cell===group)
   return {merges,idx,rect:list[idx]}
  }
  cv.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   cv.setPointerCapture(e.pointerId)
   if(mode==='art'){moveOrigin=[...point(e),layers[layer].cx,layers[layer].cy];return}
   const idx=cellAt(point(e))
   if(idx<0)return
   mergeStart=selected=idx;renderPreview()
  }
  cv.onpointermove=e=>{
   if(!e.isPrimary)return
   if(moveOrigin){
    const [x,y,cx,cy]=moveOrigin,[u,v]=point(e)
    layers[layer].cx=clamp(cx+(u-x)/w*100,0,100);layers[layer].cy=clamp(cy+(v-y)/h*100,0,100)
    renderPreview()
   }else if(mergeStart!==undefined){
    const idx=cellAt(point(e))
    dragArea=idx>=0&&idx!==mergeStart?mergeBounds(mergeStart,idx).rect:null;renderPreview()
   }
  }
  cv.onpointercancel=()=>{moveOrigin=null;mergeStart=undefined;dragArea=null;renderPreview()}
  cv.onpointerup=e=>{
   moveOrigin=null
   if(mergeStart===undefined)return
   const idx=cellAt(point(e))
   if(idx>=0&&idx!==mergeStart){
    const result=mergeBounds(mergeStart,idx)
    g.merges=result.merges;selected=result.idx;reflow()
   }
   mergeStart=undefined;dragArea=null;layoutControls();renderPreview()
  }
  on('Cancel',()=>dlg.close())
  apply.onclick=()=>{
   pause()
   if(mode==='art'){
    if(layers.every(l=>l.hidden||!l.opacity||!l.density)){hint.textContent='Show at least one layer to add artwork.';return}
    place(artwork,target,!target&&behind)
   }else{
    mark();d.pages[at]=draft;sel=null;dlg.close();refresh()
   }
  }
  dlg.addEventListener('close',pause,{once:true})
  switchMode(mode)
 }
 function toggle(){
  if(!pg().layoutGrid)return open()
  mark();pg().layoutGrid.show=!pg().layoutGrid.show;refresh()
 }
 return {open,valid,overlay,snap,toggle}
})()
