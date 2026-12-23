async function photoLab(firstTab='adjust'){
 const layer=sel,src=layer.original||layer.src,initial=PhotoRender.styleFor(layer.adjust)
 const {icon,range,color,tabs,preview,meter,meters,on}=StudioUI
 const {looks,ratios,frames,effects,defaults,neutral,crop}=PhotoRender
 await loadPhoto(src)
 if(sel!==layer)return
 const im=images[src],ratio=Math.min(1,2000/Math.max(im.naturalWidth,im.naturalHeight))
 const W=Math.max(1,Math.round(im.naturalWidth*ratio)),H=Math.max(1,Math.round(im.naturalHeight*ratio))
 const k=Math.min(1,760/Math.max(W,H)),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k))
 let style={...initial}
 const controls=[
  ['Light',[['exposure','Exposure'],['light','Brightness'],['contrast','Contrast',-90,100],['highlights','Highlights'],['shadows','Shadows'],['whites','Whites'],['blacks','Blacks']]],
  ['Color',[['warmth','Temperature'],['tint','Tint'],['sat','Saturation',0,200],['vibrance','Vibrance']]],
  ['Film',[['split','Cool shadows / warm light',-100],['leak','Light leak (right / left)',-100],['grain','Grain',0,90],['fade','Fade',0]]],
  ['Detail',[['sharpness','Sharpness',0],['blur','Blur',0],['vignette','Vignette',-100]]]
 ]
 const slider=(key,title,min=-100,max=100,step=1,suffix='')=>range(key,title,min,max,style[key],step,suffix)
 const menu=(id,name,list)=>`<label>${name}<select id="${id}">${options(list,style[id])}</select></label>`
 const buttons=[['adjust','Adjust','sliders-horizontal'],['looks','Filters','aperture'],['crop','Crop','crop'],['effects','Effects','blend'],['cut','Cutout','scissors']]
 const buckets=controls.map(([name,list],i)=>`<div class="photoGroup"><div class="studioLine"><h3>${name}</h3><span class="grow"></span><button data-reset="${i}">Reset</button></div>${list.map(params=>slider(...params)).join('')}</div>`).join('')
 modal('Photo studio',`<div class="photoDesk">
  <div class="photoStage"><div id="mat"><canvas id=fx></canvas></div>
   <div class="studioLine photoPreviewBar">${icon('undo-2','','Undo photo edit')}${icon('redo-2','','Redo photo edit')}<span id="imageSize"></span>${icon('split-square-horizontal','Before','Compare original')}</div>
   <span id="photoTip"></span></div>
  <div class="photoSidebar"><div id="photoTabs" class="toolTabs">${tabs(buttons,firstTab)}</div>
  <div class="photoTools">
   <div data-page=adjust>
    ${icon('wand-sparkles','Auto adjust','Auto adjust','outline wide')}
    <div id="focusSelect">${menu('focus','Adjust',['Whole photo','Subject','Background'])}</div>
    ${buckets}
   </div>
   <div data-page=looks hidden>
    <div class="studioLine"><h3>Film &amp; filters</h3><span class=grow></span><button data-reset="look">Clear</button></div>
    ${slider('intensity','Intensity',0,100,1,'%')}<small>Fine-tune grain, fade and light leaks in Adjust &rsaquo; Film.</small><div id="lookGallery" class="lookGrid"></div>
   </div>
   <div data-page=crop hidden>
    <div class="studioLine"><h3>Crop & straighten</h3><span class=grow></span><button data-reset="crop">Reset</button></div>
    <div class="rotateRow">${icon('rotate-ccw','Left','Rotate left','outline')}${icon('rotate-cw','Right','Rotate right','outline')}${icon('flip-horizontal-2','','Flip horizontal','outline')}${icon('flip-vertical-2','','Flip vertical','outline')}</div>
    <div id="cropRatios">${Object.keys(ratios).map(name=>`<button data-ratio="${name}">${name}</button>`).join('')}</div>
    <div id="freeRatio">${slider('freeW','Width',10,100,1,'%')}${slider('freeH','Height',10,100,1,'%')}</div>
    ${slider('straight','Straighten',-45,45,.5,'°')}${slider('cropZoom','Zoom',100,400,1,'%')}
    ${slider('panX','Horizontal',0,100)}${slider('panY','Vertical',0,100)}
    <small>Drag the image to reframe it. Zoom in for more room.</small>
    ${layer.pairKey?'':`<label class="studioCheck"><input type=checkbox id="keepFrame"> Keep the page frame size</label>`}
   </div>
   <div data-page=effects id=effectbox hidden>
    <div class="studioLine"><h3>Print effects</h3><span class=grow></span><button data-reset="effect">Clear</button></div>
    <div id="effectGallery" class="lookGrid"></div>
    <select id="effect" aria-label="Print effect" hidden>${options(effects,style.effect)}</select>
    <div id=inks><div class="swatchRow">${color('ink','Ink',style.ink)}${color('paper','Paper',style.paper)}</div><label class="studioCheck"><input type=checkbox id="clear">Transparent paper</label></div>
    ${slider('dots','Texture size',3,30)}${slider('levels','Color levels',2,12)}
    <div class="photoGroup"><div class="studioLine"><h3>Frame & shadow</h3><span class=grow></span><button data-reset="frame">Reset</button></div>
    ${menu('frame','Shape',frames)}${slider('stroke','Outline',0,60)}${slider('shadow','Drop shadow',0,100)}
    <div class="swatchRow">${color('edgeColor','Border',style.edgeColor)}${color('shadowColor','Shadow',style.shadowColor)}</div></div>
   </div>
   <div data-page=cut id=cutbox hidden>
    <div id="subjectMode">${menu('background','Subject treatment',['Cut out','Background blur','Color pop','Solid color','Keep background'])}
    ${slider('bgBlur','Background blur',1,100)}${color('backColor','Background',style.backColor)}</div>
    <label>Detect subject<select id=detector><option value="u2netp">General · U²-Net</option><option value="modnet">Portrait · MODNet</option></select></label>
 <button id=autoCut class="wide primary">Remove background</button>
 <div id=cutStatus role=status aria-live=polite>For objects and pets, use General. For people, try Portrait.</div>
 <div id=refine hidden><label>Edge adjustment<input type=range id=keepEdge min=-40 max=40 value=0><span class=edgeEnds><span>Trim</span><span>Keep more</span></span></label></div>
 <details id=touchups><summary>Manual touch-ups</summary>
 <div class=netTabs><button id=wand class=active>Wand</button><button id=erase>Erase</button><button id=restore>Restore</button></div>
 <label>Color tolerance<input id=tol type=range min=2 max=115 value=32></label><label>Brush size<input id=brushwidth type=range min=3 max=150 value=44></label>
 </details><button class="outline wide" id=maskundo>Undo cutout</button><button class="wide" id=uncut>Restore entire photo</button><small id=localNote>Processed on this device. The first use downloads about 16 MB for General or 24 MB for Portrait. Your photo stays here.</small>
   </div>
  </div></div>
 </div>
 <div class=studioFooter><button id=resetfx>${ic('refresh-ccw')}Reset all</button><span class=grow></span><button onclick="dlg.close()">Cancel</button><button class=primary id=applyfx>${ic('check')}Apply photo</button></div>`,1060)
 const cv=$('#fx'),sidebar=$('.photoSidebar'),tools=$('.photoTools')
 const sourceCV=preview(W,H),sourceCtx=sourceCV.getContext('2d',{willReadFrequently:true})
 sourceCtx.drawImage(im,0,0,W,H)
 const source=sourceCtx.getImageData(0,0,W,H).data,smallCV=preview(w,h),smallCtx=smallCV.getContext('2d',{willReadFrequently:true})
 smallCtx.drawImage(sourceCV,0,0,w,h)
 const small=smallCtx.getImageData(0,0,w,h).data
 let mask=new Uint8Array(W*H).fill(255),history=[],cut=false,mode='wand',raf,down=false,last
 let section=firstTab,compare=false,pan,prior=[],future=[],pendingChange
 if(layer.alpha){
  const maskImage=new Image;maskImage.src=layer.alpha;await maskImage.decode()
  if(!cv.isConnected||!dlg.open)return
  const m=preview(W,H).getContext('2d');m.drawImage(maskImage,0,0,W,H)
  const data=m.getImageData(0,0,W,H).data;for(let j=0;j<mask.length;j++)mask[j]=data[j*4+3]
 }
 const button=t=>dlg.querySelector('[title="'+t+'"]')
 function track(before){
  if(!before||JSON.stringify(before)===JSON.stringify(style))return
  prior.push(before);if(prior.length>40)prior.shift();future=[];updateHistory()
 }
 function updateHistory(){
  button('Undo photo edit').disabled=!prior.length||!!task
  button('Redo photo edit').disabled=!future.length||!!task
  $('#maskundo').disabled=!history.length||!!task
 }
 function edit(callback){
  const before={...style}
  callback();track(before);compare=false;sync()
 }
 function travel(a,b){if(a.length){b.push(style);style=a.pop();compare=false;sync()}}
 on('Undo photo edit',()=>travel(prior,future))
 on('Redo photo edit',()=>travel(future,prior))
 on('Auto adjust',()=>edit(()=>Object.assign(style,PhotoRender.auto(small))))
 on('Rotate left',()=>edit(()=>style.angle=(style.angle+270)%360))
 on('Rotate right',()=>edit(()=>style.angle=(style.angle+90)%360))
 on('Flip horizontal',()=>edit(()=>style.flipX=!style.flipX))
 on('Flip vertical',()=>edit(()=>style.flipY=!style.flipY))
 on('Compare original',()=>{compare=!compare;sync()})
 for(const b of dlg.querySelectorAll('[data-ratio]'))b.onclick=()=>edit(()=>{style.ratio=b.dataset.ratio;style.panX=style.panY=50})
 for(const b of dlg.querySelectorAll('[data-reset]'))b.onclick=()=>edit(()=>{
  const key=b.dataset.reset
  const keys=({crop:Object.keys(crop),frame:['frame','stroke','shadow','edgeColor','shadowColor'],effect:['effect','ink','paper','clear','dots','levels'],look:['look','intensity']})[key]||controls[+key][1].map(v=>v[0])
  for(const k of keys)style[k]=defaults[k]
 })
 function setEffect(name){
  style.effect=name
  if(name==='Duotone'&&style.ink===defaults.ink&&style.paper===defaults.paper){style.ink='#25155b';style.paper='#ff9061'}
 }
 const thumb=preview(122,102),tc=thumb.getContext('2d',{willReadFrequently:true}),sc=Math.max(122/W,102/H)
 tc.drawImage(im,(122-W*sc)/2,(102-H*sc)/2,W*sc,H*sc)
 const sample=tc.getImageData(0,0,122,102).data
 function gallery(which,list){
  const box=$('#'+which+'Gallery')
  if(box.childElementCount)return
  for(const name of list){
   const b=document.createElement('button'),chip=preview(122,102)
   const sampleStyle={...defaults,[which]:name,dots:28}
   if(name==='Duotone'){sampleStyle.ink='#25155b';sampleStyle.paper='#ff9061'}
   chip.getContext('2d').putImageData(PhotoRender.tone(sample,122,102,sampleStyle),0,0)
   b.title=name;b.dataset[which]=name;b.append(chip,name);box.append(b)
   b.onclick=()=>edit(()=>{if(which==='look')style.look=name;else setEffect(name)})
  }
 }
 function previewTo(img){
  cv.width=img.width;cv.height=img.height;cv.getContext('2d').drawImage(img,0,0)
 }
 function redraw(){
  if(!cv.isConnected||!dlg.open)return
  const cutting=cut&&$('#touchups').open
  const masked=mask.some(a=>a!==255)
  if(compare)previewTo(smallCV)
  else{
   const toned=PhotoRender.process(small,w,h,style,masked?mask:null,W,H,cutting)
   if(cutting)previewTo(toned);else PhotoRender.compose(toned,style,cv,section==='crop')
  }
  $('#subjectMode').hidden=!masked;$('#focusSelect').hidden=!masked
  $('#maskundo').disabled=!history.length||!!task
  $('#uncut').disabled=!masked||!!task
  $('#imageSize').textContent=compare?'Original':roundSize()
  $('#photoTip').textContent=compare?'Viewing the original · tap Before to return':cutting?'Full image for mask editing · close touch-ups to preview the result':section==='crop'?'Drag to reframe':''
  cv.style.cursor=compare?'default':cutting?'crosshair':section==='crop'?'grab':'default'
 }
 function roundSize(){
  const {a,b}=PhotoRender.geometry(W,H,style)
  const pad=Math.round(Math.min(a,b)*(.0009*style.stroke+.0016*style.shadow)),edge=style.frame==='Instant'?Math.round(Math.min(a,b)*.06):0
  return (a+2*(pad+edge))+' × '+(b+2*pad+4*edge)
 }
 function sync(){
  for(const key of Object.keys(defaults)){
   const el=sidebar.querySelector('#'+key)
   if(!el)continue
   if(el.type==='checkbox')el.checked=style[key]
   else el.value=style[key]
  }
  for(const key of ['look','effect','ratio'])for(const b of sidebar.querySelectorAll('[data-'+key+']'))b.setAttribute('aria-pressed',b.dataset[key]===style[key])
  button('Flip horizontal').setAttribute('aria-pressed',style.flipX)
  button('Flip vertical').setAttribute('aria-pressed',style.flipY)
  button('Compare original').setAttribute('aria-pressed',compare)
  $('#inks').hidden=!['Photocopy','Halftone','Duotone','Dither'].includes(style.effect)
  $('#dots').parentElement.hidden=!['Pixelate','Halftone','Dither','Channel shift'].includes(style.effect)
  $('#levels').parentElement.hidden=style.effect!=='Posterize'
  $('#bgBlur').parentElement.hidden=style.background!=='Background blur'
  $('#backColor').parentElement.hidden=style.background!=='Solid color'
  $('#freeRatio').hidden=style.ratio!=='Free'
  $('#stroke').parentElement.hidden=style.frame==='Instant'
  const g=PhotoRender.geometry(w,h,style)
  $('#panX').disabled=g.dx<.5;$('#panY').disabled=g.dy<.5
  $('#intensity').disabled=style.look==='Original'
  updateHistory();meters(tools)
  cancelAnimationFrame(raf);raf=requestAnimationFrame(redraw)
 }
 tools.addEventListener('input',e=>{
  const el=e.target,key=el.id
  if(!Object.hasOwn(defaults,key))return
  if(!pendingChange)pendingChange={...style}
  if(key==='effect')setEffect(el.value)
  else style[key]=el.type==='range'?+el.value:el.type==='checkbox'?el.checked:el.value
  compare=false;sync()
 })
 tools.addEventListener('change',e=>{
  if(Object.hasOwn(defaults,e.target.id)){track(pendingChange);pendingChange=null}
 })
 function tab(key){
  section=key;cut=key==='cut';compare=false;tools.scrollTop=0
  for(const el of tools.querySelectorAll('[data-page]'))el.hidden=el.dataset.page!==section
  for(const b of $('#photoTabs').children)b.setAttribute('aria-pressed',b.dataset.tab===section)
  if(key==='looks')gallery('look',Object.keys(looks))
  if(key==='effects')gallery('effect',effects)
  sync()
 }
 for(const b of $('#photoTabs').children){b.id=b.dataset.tab+'Tab';b.onclick=()=>tab(b.dataset.tab)}
 $('#touchups').ontoggle=()=>{compare=false;sync()}

 for(let k of ['wand','erase','restore'])$('#'+k).onclick=()=>{mode=k;for(let key of ['wand','erase','restore'])$('#'+key).classList.toggle('active',key===mode)}
 function remember(){clearTune();history.push(mask.slice());if(history.length>10)history.shift()}
 function flood(start){
  let stack=new Int32Array(W*H),tol=(+$('#tol').value)**2*3,tail=0,head=0
  let R=source[start*4],G=source[start*4+1],B=source[start*4+2]
  function add(i){let h=i*4;if(!mask[i]||(source[h]-R)**2+(source[h+1]-G)**2+(source[h+2]-B)**2>tol)return;mask[i]=0;stack[tail++]=i}
  add(start);while(head<tail){let i=stack[head++];if(i%W)add(i-1);if(i%W<W-1)add(i+1);if(i>=W)add(i-W);if(i<W*(H-1))add(i+W)}
 }
 let task=null,watchdog,detected=null
 const runButton=$('#autoCut'),notice=$('#cutStatus'),chooser=$('#detector'),tuning=$('#refine'),tune=$('#keepEdge')
 function clearTune(){detected=null;tuning.hidden=true;notice.textContent=''}
 function busy(state){
  for(const el of dlg.querySelectorAll('#cutbox button, #cutbox input, #detector, #resetfx, #applyfx, #photoTabs button, .photoPreviewBar button'))el.disabled=state
  runButton.disabled=false;runButton.textContent=state?'Cancel detection':'Remove background'
  cv.style.pointerEvents=state?'none':'auto'
  notice.classList.toggle('running',state);updateHistory()
 }
 function finishTask(){
  task?.terminate();task=null;clearTimeout(watchdog)
  if(cv.isConnected&&dlg.open)busy(false)
 }
 dlg.addEventListener('close',finishTask,{once:true})
 function refine(){
  if(!detected)return
  const delta=Number(tune.value)/100
  for(let i=0;i<mask.length;i++){
   const a=detected[i]/255
   mask[i]=Math.round(255*clamp(a+delta*4*a*(1-a)))
  }
  cancelAnimationFrame(raf);raf=requestAnimationFrame(redraw)
 }
 tune.oninput=refine
 chooser.onchange=()=>{notice.textContent=chooser.value==='modnet'?'For people, hair and clothing.':'For a main subject, such as an object, pet or person.'}
 runButton.onclick=()=>{
  if(task){finishTask();notice.textContent='Detection cancelled.';return}
  compare=false;sync();const model=chooser.value,portrait=model==='modnet'
  const longest=Math.max(W,H),round32=v=>Math.max(32,Math.round(v/32)*32)
  const w=portrait?round32(W*576/longest):320,h=portrait?round32(H*576/longest):320
  busy(true)
  notice.textContent='Loading '+(portrait?'MODNet':'U²-Net')+' on this device…'
  const failed=()=>{finishTask();notice.textContent='The detector could not start. Retry or use the manual tools.'}
  try{
   const small=document.createElement('canvas');small.width=w;small.height=h
   const ctx=small.getContext('2d');ctx.imageSmoothingQuality='high'
   ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(im,0,0,w,h)
   const pixels=ctx.getImageData(0,0,w,h).data,gray=new Uint8Array(W*H)
   for(let i=0,j=0;i<gray.length;i++,j+=4)gray[i]=(77*source[j]+150*source[j+1]+29*source[j+2])>>8
   const agent=task=new Worker(new URL('cutout/segment.js',document.baseURI),{type:'module'})
   agent.onerror=failed
   agent.onmessage=({data})=>{
    if(task!==agent||!cv.isConnected||!dlg.open){agent.terminate();return}
    if(data.stage){notice.textContent=data.stage;return}
    finishTask()
    if(data.error){notice.textContent=data.error;return}
    remember();detected=data.alpha;tune.value='0';tuning.hidden=false;mask.set(detected)
    cancelAnimationFrame(raf);redraw()
    notice.textContent='Cutout ready. Adjust the edge or brush in details.'
   }
   watchdog=setTimeout(failed,120000)
   agent.postMessage({model,pixels,gray,w,h,W,H},[pixels.buffer,gray.buffer])
  }catch{failed()}
 }

 function dab(x,y){let r=(+$('#brushwidth').value)*Math.max(W,H)/2000
  for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(H-1,y+r);j++)for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(W-1,x+r);i++)if((x-i)**2+(y-j)**2<=r*r)mask[j*W+i]=mode==='erase'?0:255
 }
 function point(e){let box=cv.getBoundingClientRect();return [clamp((e.clientX-box.left)*W/box.width,0,W-1),clamp((e.clientY-box.top)*H/box.height,0,H-1)]}
 cv.onpointerdown=e=>{if(!cut||task||compare||!e.isPrimary)return;if(!$('#touchups').open){$('#touchups').open=true;notice.textContent='Select a tool, then tap or brush on the preview.';return}remember();last=point(e);if(mode==='wand')flood(Math.floor(last[1])*W+Math.floor(last[0]));else{cv.setPointerCapture(e.pointerId);down=true;dab(...last)}redraw()}
 cv.onpointermove=e=>{if(!down)return;let [x,y]=point(e),[a,b]=last,n=Math.ceil(Math.hypot(x-a,y-b)/Math.max(1,+$('#brushwidth').value*Math.max(W,H)/4000));for(let j=1;j<=n;j++)dab(a+(x-a)*j/n,b+(y-b)*j/n);last=[x,y];cancelAnimationFrame(raf);raf=requestAnimationFrame(redraw)}
 cv.onpointerup=cv.onpointercancel=()=>down=false
 $('#maskundo').onclick=()=>{if(history.length){clearTune();mask=history.pop();redraw()}}
 $('#uncut').onclick=()=>{remember();mask.fill(255);style.focus='Whole photo';style.background='Cut out';sync()}

 cv.addEventListener('pointerdown',e=>{
  if(section!=='crop'||compare||!e.isPrimary)return
  cv.setPointerCapture(e.pointerId);pan={x:e.clientX,y:e.clientY,style:{...style}}
 })
 cv.addEventListener('pointermove',e=>{
  if(!pan||!e.isPrimary)return
  const r=cv.getBoundingClientRect(),{t,dx,dy}=PhotoRender.geometry(w,h,style)
  const u=(e.clientX-pan.x)*cv.width/r.width,v=(e.clientY-pan.y)*cv.height/r.height
  if(dx>.5)style.panX=clamp(Math.round(pan.style.panX-(u*Math.cos(t)+v*Math.sin(t))*100/dx),0,100)
  if(dy>.5)style.panY=clamp(Math.round(pan.style.panY-(v*Math.cos(t)-u*Math.sin(t))*100/dy),0,100)
  sync()
 })
 const finishPan=()=>{if(pan){track(pan.style);pan=null}}
 cv.addEventListener('pointerup',finishPan);cv.addEventListener('pointercancel',finishPan);cv.addEventListener('lostpointercapture',finishPan)
 $('#resetfx').onclick=()=>{
  if(mask.some(n=>n!==255)){remember();mask.fill(255)}
  edit(()=>style={...defaults})
 }
 $('#applyfx').onclick=async()=>{
  const apply=$('#applyfx')
  apply.disabled=true;apply.textContent='Applying…'
  cancelAnimationFrame(raf)
  const saved={...style}
  try{
   const masked=mask.some(n=>n!==255)
   const reset=!masked&&PhotoRender.isDefault(saved)
   let data=src,alpha=null
   if(!reset){
    const toned=PhotoRender.process(source,W,H,saved,masked?mask:null,W,H)
    const final=PhotoRender.compose(toned,saved,preview(1))
    data=await new Promise((ok,bad)=>final.toBlob(blob=>{
     if(!blob)return bad(Error('No image'))
     const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=bad;reader.readAsDataURL(blob)
    },'image/webp',.985))
   }
   if(masked){
    const matte=preview(W,H),m=matte.getContext('2d'),a=m.createImageData(W,H)
    for(let i=0;i<mask.length;i++)a.data[i*4+3]=mask[i]
    m.putImageData(a,0,0);alpha=matte.toDataURL()
   }
   await loadPhoto(data)
   if(!cv.isConnected||!dlg.open||sel!==layer)return
   mark()
   Object.assign(layer,{src:data,adjust:saved,original:src,alpha,mono:false})
   if(!layer.pairKey&&!$('#keepFrame').checked&&[...Object.keys(crop),'frame','stroke','shadow'].some(key=>initial[key]!==saved[key])){
    const im=images[data],scale=Math.min(layer.w/im.naturalWidth,layer.h/im.naturalHeight)
    const width=im.naturalWidth*scale,height=im.naturalHeight*scale
    layer.x+=(layer.w-width)/2;layer.y+=(layer.h-height)/2
    Object.assign(layer,{w:width,h:height,unlock:false,zoom:1,fit:true,fx:.5,fy:.5})
    delete layer.half
   }
   dlg.close();refresh()
  }catch{
   if(cv.isConnected){apply.disabled=false;apply.textContent='Apply photo';$('#photoTip').textContent='Could not apply changes. Try a smaller image or less blur.'}
  }
 }
 tab(firstTab)
}
