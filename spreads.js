const pageW=()=>d.landscape?840:600,pageH=()=>d.landscape?600:840
function ratioFor(p){return (p&& !d.pages.includes(p)?p.wideDesign:d.landscape)?5/7:1.4}
function sheetArt(p){return d.pages.includes(p)?!!d.landscape:!!p.wideDesign}
function leftPage(i=at){return i>0&&visible(i).length===2?visible(i)[0]:-1}
function facing(o,index=at){
 if(!o?.pairKey||leftPage(index)<0)return
 return d.pages[index+(index%2?1:-1)]?.items.find(v=>v.kind==='Photo'&&v.pairKey===o.pairKey&&o.half!==v.half)
}
function orientBook(wide){
 if(!!d.landscape===wide)return
 const w=pageW(),h=pageH(),s=Math.min(w/h,h/w)
 d.landscape=wide
 for(const p of d.pages)for(const o of p.items){
  if(o.pairKey){
   o.x=0;o.w=h;o.y*=w/h;o.h*=w/h
   continue
  }
  const scale=o.basis===wide?1/s:s
  if(o.basis===wide)delete o.basis;else o.basis=!wide
  o.x=(o.x-w/2)*scale+h/2;o.y=(o.y-h/2)*scale+w/2
  o.w*=scale;o.h*=scale
  if(o.kind==='Text')o.size*=scale
 }
 zoom=1
}
function repairPairs(){
 for(const [i,p] of d.pages.entries())for(const o of p.items){
  if(o.pairKey&&(o.half!==(i%2?0:1)||!facing(o,i)))delete o.pairKey
 }
 if(sel?.pairKey){
  const buddy=facing(sel)
  if(buddy){
   for(const field of ['src','original','adjust','alpha','zoom','fx','fy','mono','opacity','y','h','w']){
    if(sel[field]===undefined)delete buddy[field];else buddy[field]=sel[field]
   }
  }
 }
}
function pairPhoto(src,i,half,frame){
 return {...src,x:0,y:frame.y,w:pageW(),h:frame.height,r:0,fit:false,tear:false,zoom:frame.zoom,fx:frame.fx,fy:frame.fy,half,pairKey:i}
}
function splitImage(c,o,im){
 const a=o.w*2,b=o.h
 const s=Math.max(a/im.naturalWidth,b/im.naturalHeight)*(o.zoom||1)
 const w=im.naturalWidth*s,h=im.naturalHeight*s
 c.drawImage(im,(a-w)*(o.fx??.5)-o.half*o.w,(b-h)*(o.fy??.5),w,h)
}
function detachSpread(){
 const buddy=facing(sel)
 change(()=>{
  for(const o of [buddy,sel])if(o){delete o.pairKey;delete o.half;o.fit=true;o.zoom=1}
 })
}
function dropSpread(){
 const buddy=facing(sel)
 change(()=>{for(const p of d.pages)p.items=p.items.filter(o=>o!==sel&&o!==buddy)})
}
function spreadInspector(){
 ui.insertAdjacentHTML('beforeend','<p>Linked photo · Pages '+(leftPage()+1)+'–'+(leftPage()+2)+'</p>'+
 btn('panels-left-bottom','Adjust spread','spanDialog()','Adjust spread','wide primary')+
 btn('replace','Replace both halves','replacePhoto()','Replace','wide outline')+
 btn('sliders-horizontal','Edit photo & cutout','photoLab()','Edit photo & cutout','wide outline')+
 btn('layers','Send behind artwork','layerSpread(false)','Send behind artwork','wide outline')+
 btn('layers','Bring to front','layerSpread(true)','Bring to front','wide outline')+
 btn('unlink','Separate into two photos','detachSpread()','Separate into two photos','wide outline')+
 btn('trash-2','Remove from both pages','dropSpread()','Remove spread','wide outline')+
 btn('check','Done','setTool(tool)','Done','wide outline'))
 icons()
}
function layerSpread(front){
 mark()
 for(const i of visible()){
  const list=d.pages[i].items,j=list.findIndex(o=>o.pairKey===sel.pairKey)
  if(j>=0)list[front?'push':'unshift'](list.splice(j,1)[0])
 }
 refresh()
}
function spanDialog(input=sel,fromGallery=false){
 if(!input?.src)return
 const editing=!!input.pairKey
 const starts=d.pages.map((_,i)=>i).filter(i=>i%2&&i+1<d.pages.length)
 const current=leftPage()
 const suggested=current>=0?current:at?starts.at(-1):starts[0]
 const w=pageW(),h=pageH(),height=editing?input.h/h*100:100
 const range=(id,label,min,max,val)=>'<label>'+label+'<input id="'+id+'" type=range min="'+min+'" max="'+max+'" value="'+Math.round(val)+'"></label>'
 modal(editing?'Adjust two-page photo':'One photo across two pages',
 '<div id="span12"><label>Facing pages<select id="pair12" '+(editing?'disabled':'')+'>'+starts.map(i=>'<option value="'+i+'" '+(i===suggested?'selected':'')+'>Pages '+(i+1)+'–'+(i+2)+'</option>').join('')+'</select></label>'+
 '<div id="pan12"><canvas></canvas><i></i></div><small>Drag to reframe. Keep faces clear of the center fold.'+(bound()?' Print keeps your binding margin.':'')+'</small>'+
 '<div class="row">'+btn('maximize','Full spread','','Full spread','outline')+btn('panels-top-left','Wide band','','Wide band','outline')+btn('scan','Whole width','','Whole width','outline')+'</div>'+
 '<div id="settings12">'+range('spanHeight','Height',10,100,height)+range('spanTop','Vertical position',0,100,editing&&height<100?100*input.y/(h-input.h):50)+range('spanZoom','Zoom',100,350,(editing?input.zoom||1:1)*100)+range('spanX','Crop left / right',0,100,(editing?input.fx??.5:.5)*100)+range('spanY','Crop up / down',0,100,(editing?input.fy??.5:.5)*100)+
 '<label>Layer<select id="z12"><option value="top">Above artwork</option><option value="base">Behind artwork</option></select></label></div>'+
 '<small id="help12"></small>'+btn('check',editing?'Update spread':'Place on both pages','','Apply spread','primary wide')+'</div>',700)
 const panel=$('#span12'),cv=panel.querySelector('canvas'),im=images[input.src],dest=$('#pair12'),layer=$('#z12')
 if(editing&&pg().items.indexOf(input)===0&&pg().items.length>1)layer.value='base'
 const value=id=>+$('#'+id).value/100
 function frame(){
  const height=value('spanHeight')*h
  return {height,y:(h-height)*value('spanTop'),zoom:value('spanZoom'),fx:value('spanX'),fy:value('spanY')}
 }
 function preview(){
  if(cv.width!==w*2||cv.height!==h){cv.width=w*2;cv.height=h}
  const context=cv.getContext('2d'),f=frame()
  const factor=Math.max(2*w/im.naturalWidth,f.height/im.naturalHeight)*f.zoom
  $('#spanTop').disabled=f.height===h
  $('#spanX').disabled=factor*im.naturalWidth<=2*w+.1
  $('#spanY').disabled=factor*im.naturalHeight<=f.height+.1
  for(let half=0;half<2;half++){
   const p=d.pages[+dest.value+half]
   const items=p.items.filter(o=>o!==input&&(!editing||o.pairKey!==input.pairKey))
   items[layer.value==='top'?'push':'unshift'](pairPhoto(input,'preview',half,f))
   context.drawImage(raw({...p,items,wideDesign:!!d.landscape},w,h),half*w,0)
  }
  $('#help12').textContent=editing?'Both halves update together.':!fromGallery&&+dest.value!==current?'The selected photo stays on its original page. A linked copy goes on this spread.':'Both pages keep their existing artwork underneath or above the photo.'
 }
 panel.oninput=preview
 let dragStart
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);dragStart=[e.clientX,e.clientY,frame()]}
 cv.onpointermove=e=>{
  if(!dragStart)return
  const [x,y,f]=dragStart,scale=w*2/cv.clientWidth,s=Math.max(w*2/im.naturalWidth,f.height/im.naturalHeight)*f.zoom
  if(!$('#spanX').disabled)$('#spanX').value=100*(f.fx-(e.clientX-x)*scale/(s*im.naturalWidth-w*2))
  if(!$('#spanY').disabled)$('#spanY').value=100*(f.fy-(e.clientY-y)*scale/(s*im.naturalHeight-f.height))
  preview()
 }
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>dragStart=null
 for(const [name,pct] of [['Full spread',100],['Wide band',55],['Whole width',Math.min(100,200*w*im.naturalHeight/(h*im.naturalWidth))]]){
  panel.querySelector('[title="'+name+'"]').onclick=()=>{$('#spanHeight').value=pct;$('#spanZoom').value=100;$('#spanX').value=$('#spanY').value=$('#spanTop').value=50;preview()}
 }
 panel.querySelector('[title="Apply spread"]').onclick=()=>{
  const i=+dest.value,f=frame(),key=crypto.randomUUID()
  mark()
  for(let half=0;half<2;half++){
   const p=d.pages[i+half]
   p.items=p.items.filter(o=>o!==input&&(!editing||o.pairKey!==input.pairKey))
   p.items[layer.value==='top'?'push':'unshift'](pairPhoto(input,key,half,f))
  }
  at=i;sel=innerWidth<=620?null:pg().items.find(o=>o.pairKey===key);tool=sel?'Photos':'';zoom=1
  dlg.close();refresh()
 }
 preview()
}
function chooseSpread(){
 modal('Choose a two-page photo','<p>Select an upload or sample, then adjust the crop across both pages.</p><div id="spreadLibrary"><div id="spreadMine"></div><h3>Sample photos</h3><div class="mine10"></div></div>',515)
 showUploads($('#spreadMine'),'spread')
 const grid=$('#spreadLibrary > .mine10')
 const usage=photoPages()
 pics.forEach((src,i)=>{const b=document.createElement('button'),im=new Image();im.src=src;im.alt='Use sample '+(i+1);b.append(im);markUsedPhoto(b,usage.get(src));b.onclick=()=>spanDialog(photo(i),true);grid.append(b)})
}
