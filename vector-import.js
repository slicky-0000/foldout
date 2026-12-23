// Read one user-selected drawing only. Never insert SVG markup into the editor DOM.
const VectorImport=(()=>{
 const {icon,on,place}=StudioUI,limit=8*1024*1024
 async function fromFile(file){
  if(!file||file.size>limit)throw Error('Choose a file up to 8 MB.')
  if(!file.name.toLowerCase().endsWith('.zip'))return file.text()
  const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer)
  const u=i=>view.getUint16(i,true),v=i=>view.getUint32(i,true)
  let end=bytes.length-22
  while(end>=0&&v(end)!==0x06054b50)end--
  if(end<0)throw Error('Try extracting the SVG first.')
  let at=v(end+16)
  for(let i=0;i<Math.min(128,u(end+10));i++){
   if(v(at)!==0x02014b50)break
   const name=new TextDecoder().decode(bytes.subarray(at+46,at+46+u(at+28)))
   if(/\.svg$/i.test(name)&&!name.includes('__MACOSX')){
    const offset=v(at+42),method=u(at+10)
    if(v(offset)!==0x04034b50||v(at+24)>limit||u(at+8)&1||![0,8].includes(method))break
    const start=offset+30+u(offset+26)+u(offset+28),data=bytes.slice(start,start+v(at+20))
    let stream=new Blob([data]).stream()
    if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
    const reader=stream.getReader(),chunks=[]
    for(let length=0;;){
     const {value,done}=await reader.read()
     if(done)break
     length+=value.length
     if(length>limit){await reader.cancel();throw Error('The SVG exceeds 8 MB.')}
     chunks.push(value)
    }
    return new Blob(chunks).text()
   }
   at+=46+u(at+28)+u(at+30)+u(at+32)
  }
  throw Error('Select the SVG file inside your download.')
 }
 const tags=new Set('svg g title desc defs path rect ellipse circle line polygon polyline clipPath mask pattern linearGradient radialGradient stop text tspan'.split(' '))
 const attrs=new Set(('xmlns id viewBox preserveAspectRatio x y x1 x2 y1 y2 cx cy r rx ry width height d points fill fill-rule fill-opacity stroke stroke-width stroke-opacity stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-miterlimit opacity transform clip-path clip-rule clipPathUnits mask maskUnits patternUnits patternTransform gradientUnits gradientTransform stop-color stop-opacity offset font-size font-family font-weight text-anchor dominant-baseline color').split(' '))
 function clean(text,removePaper=false){
  if(text.length>limit||/<!ENTITY/i.test(text))throw Error('Choose a smaller, static SVG.')
  const doc=new DOMParser().parseFromString(text,'image/svg+xml'),svg=doc.documentElement
  if(svg.localName!=='svg'||doc.querySelector('parsererror'))throw Error('Choose a valid SVG drawing or ZIP download.')
  const nodes=[svg,...svg.querySelectorAll('*')]
  if(nodes.length>60000)throw Error('This drawing is too complex. Try fewer shapes.')
  for(const el of nodes){
   if(!tags.has(el.localName)||el.prefix||el.namespaceURI&&el.namespaceURI!=='http://www.w3.org/2000/svg'){el.remove();continue}
   const style=el.getAttribute('style')
   if(style)for(const rule of style.split(';')){
    const [k,v]=rule.split(':').map(x=>x.trim())
    if(v&&attrs.has(k))el.setAttribute(k,v)
   }
   for(const {name,value} of [...el.attributes]){
    if(!attrs.has(name)||/\\|@|javascript:|data:|https?:/i.test(value)&&name!=='xmlns'||/url\s*\(/i.test(value)&&!/^url\(#[\w:.-]+\)$/.test(value))el.removeAttribute(name)
   }
  }
  const box=svg.getAttribute('viewBox')?.trim().split(/[ ,\s]+/).map(Number)
  const w=box?.[2]||parseFloat(svg.getAttribute('width'))||1000,h=box?.[3]||parseFloat(svg.getAttribute('height'))||w
  if(!(w>0&&h>0&&w/h>=.02&&w/h<=50))throw Error('Invalid SVG dimensions.')
  if(!box)svg.setAttribute('viewBox','0 0 '+w+' '+h)
  svg.setAttribute('xmlns','http://www.w3.org/2000/svg')
  svg.setAttribute('width',Math.round(1800*w/Math.max(w,h)));svg.setAttribute('height',Math.round(1800*h/Math.max(w,h)))
  svg.setAttribute('preserveAspectRatio','none')
  if(removePaper){
   const first=svg.querySelector('rect,path,ellipse,polygon,circle,line')
   if(first?.localName==='rect'&&['width','height'].every((k,i)=>first.getAttribute(k)==='100%'||parseFloat(first.getAttribute(k))===[w,h][i]))first.remove()
  }
  if(!svg.querySelector('path,rect,circle,ellipse,polygon,polyline,line,text'))throw Error('This file has no supported vector artwork. Choose a static SVG with paths.')
  return {text:new XMLSerializer().serializeToString(svg),ratio:w/h}
 }
 function encode(text){
  const data=new TextEncoder().encode(text)
  let out=''
  for(let i=0;i<data.length;i+=24576)out+=btoa(String.fromCharCode(...data.subarray(i,i+24576)))
  return out
 }
 function uri(v){return 'data:image/svg+xml;base64,'+v}
 async function preload(o,validate=false){
  if(o.kind!=='Element'||typeof o.vector!=='string'||o.vector.length>limit*1.5)throw Error('Invalid vector element')
  if(validate){
   const {text}=clean(new TextDecoder().decode(Uint8Array.from(atob(o.vector),ch=>ch.charCodeAt(0))))
   o.vector=encode(text)
  }
  await loadPhoto(uri(o.vector))
 }
 const tints=new WeakMap()
 function drawVector(c,o){
  const im=images[uri(o.vector)]
  if(!im?.naturalWidth)return
  if(!o.tintVector){c.drawImage(im,0,0,o.w,o.h);return}
  let item=tints.get(im)
  if(!item||item.color!==o.color){
   const cv=StudioUI.preview(im.naturalWidth,im.naturalHeight),ctx=cv.getContext('2d')
   ctx.drawImage(im,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=o.color;ctx.fillRect(0,0,cv.width,cv.height)
   item={cv,color:o.color};tints.set(im,item)
  }
  c.drawImage(item.cv,0,0,o.w,o.h)
 }
 function open(){
  modal('Import a vector',`<div id="vectorBox">
   <p>Create a design on <a href="https://bookofshapes.com/" rel="noopener noreferrer" target="_blank">Book of Shapes ↗</a>, then bring your downloaded SVG or ZIP here. You can also paste SVG code.</p>
   <label id="vectorDrop" tabindex=0>${ic('file-up')}<b>Choose a file or drop it here</b><small>SVG or ZIP · up to 8 MB</small><input type=file hidden accept=".svg,.zip" id="vectorFile"></label>
   <details><summary>Paste SVG code</summary><textarea aria-label="SVG code" rows=4 placeholder="&lt;svg …"></textarea></details>
   <label class="studioCheck"><input type=checkbox id="removePaper">Remove first full-size background rectangle</label>
   <p role=status></p>
   <div class="studioFooter">${icon('x','Cancel')}${icon('plus','Add to page','Place SVG','primary')}</div></div>`,480)
  const zone=$('#vectorDrop'),msg=$('#vectorBox [role=status]'),area=$('#vectorBox textarea')
  let source='',obj,version=0
  const add=on('Place SVG',()=>{if(obj)place(obj)})
  add.disabled=true;on('Cancel',()=>dlg.close())
  async function preview(value){
   const seq=++version
   add.disabled=true;obj=null;msg.textContent='Reading drawing…'
   try{
    const text=typeof value==='string'?value:await fromFile(value)
    if(seq!==version||!zone.isConnected)return
    source=text
    const v=clean(text,$('#removePaper').checked)
    const width=Math.min(pageW()*.72,pageH()*.72*v.ratio),height=width/v.ratio
    const item={...shape('Imported SVG',(pageW()-width)/2,(pageH()-height)/2,width,height,ink),vector:encode(v.text)}
    await preload(item)
    if(seq!==version||!zone.isConnected)return
    const img=new Image();img.src=uri(item.vector);img.alt='Preview'
    zone.querySelector('img')?.remove();zone.prepend(img);zone.querySelector('b').textContent='Choose another drawing'
    msg.textContent='Ready to place. You can recolor it in Elements.'
    obj=item;add.disabled=false
   }catch(e){if(seq===version){msg.textContent=e.message||'This SVG could not be read.';zone.querySelector('img')?.remove()}}
  }
  $('#vectorFile').onchange=e=>{if(e.target.files[0])preview(e.target.files[0])}
  $('#removePaper').onchange=()=>{if(source)preview(source)}
  zone.ondragover=e=>e.preventDefault()
  zone.ondrop=e=>{e.preventDefault();if(e.dataTransfer.files[0])preview(e.dataTransfer.files[0])}
  zone.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#vectorFile').click()}}
  area.oninput=()=>preview(area.value)
  $('#vectorBox').onpaste=e=>{
   if(e.target===area)return
   const text=e.clipboardData.getData('text/plain')
   if(text.includes('<svg')){e.preventDefault();preview(text)}
  }
 }
 return {open,preload,draw:drawVector}
})()
