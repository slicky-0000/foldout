// Independent of the draft. Keep only thumbnail records in the gallery.
let photoDB,photoIndex=[],volatilePhotos=new Map(),galleryReady,unsavedPhotos=false
function queryPhotos(table,op,write=false){
 return new Promise((resolve,reject)=>{
  const tx=photoDB.transaction(table,write?'readwrite':'readonly')
  const req=op(tx.objectStore(table))
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(tx.error)
 })
}
async function openGallery(){
 try{
  photoDB=await new Promise((ok,bad)=>{
   const req=indexedDB.open('foldout-photo-library',1)
   req.onupgradeneeded=()=>{for(const k of ['files','previews'])req.result.createObjectStore(k)}
   req.onerror=()=>bad(req.error)
   req.onsuccess=()=>ok(req.result)
  })
  await readGallery()
 }catch{unsavedPhotos=true}
}
async function readGallery(){
 if(!photoDB)return
 photoIndex=(await queryPhotos('previews',s=>s.getAll())).concat([...volatilePhotos.values()].map(x=>x.info)).sort((a,b)=>b.time-a.time)
}
function writePair(key,info,src){
 return new Promise((ok,bad)=>{
  const tx=photoDB.transaction(['files','previews'],'readwrite')
  tx.oncomplete=ok;tx.onabort=()=>bad(tx.error)
  for(const table of ['files','previews']){
   const s=tx.objectStore(table)
   if(info)s.put(table==='files'?src:info,key);else s.delete(key)
  }
 })
}
const uploadKeys=new WeakMap()
async function uploadKey(src){
 const im=images[src]
 if(im&&uploadKeys.has(im))return uploadKeys.get(im)
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(src))
 const key=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')
 if(im)uploadKeys.set(im,key)
 return key
}
function photoPages(){
 const usage=new Map()
 d.pages.forEach((page,i)=>{
  for(const o of page.items){
   if(o.kind!=='Photo')continue
   const src=o.original||o.src
   if(!usage.has(src))usage.set(src,new Set())
   usage.get(src).add(i+1)
  }
 })
 return usage
}
function markUsedPhoto(button,pages){
 if(!pages)return
 const label=(pages.size===1?'Page ':'Pages ')+[...pages].join(', ')
 const tag=document.createElement('span')
 tag.className='photoUsage'
 tag.innerHTML='<svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16"><circle cx="8" cy="8" r="8" fill="#ff642d"/><path d="M4 8l3 3 5-6" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>'
 tag.append(label)
 button.title=(button.title||button.querySelector('img').alt)+' · Used in this zine · '+label
 button.setAttribute('aria-label',button.title)
 button.append(tag)
}
async function keepPhotos(list){
 await galleryReady
 if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{})
 const now=Date.now()
 for(const [i,src] of list.entries()){
  let im=images[src]
  if(!im){await loadPhoto(src);im=images[src]}
  const key=await uploadKey(src)
  const c=document.createElement('canvas'),k=Math.min(1,240/Math.max(im.naturalWidth,im.naturalHeight))
  c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k))
  c.getContext('2d').drawImage(im,0,0,c.width,c.height)
  const info={key,thumb:c.toDataURL('image/webp',.82),time:now-i}
  try{await writePair(key,info,src);volatilePhotos.delete(key)}
  catch{volatilePhotos.set(key,{info,src});unsavedPhotos=true}
  await storePhoto(key,src).catch(diskFailure)
  photoIndex=photoIndex.filter(o=>o.key!==key);photoIndex.push(info)
 }
 photoIndex.sort((a,b)=>b.time-a.time)
 if(unsavedPhotos)toast('Storage unavailable. Some uploads are only in this tab.')
}
async function recoverPhotos(){
 await galleryReady
 if(!photoDB||localStorage.getItem('foldout-gallery-imported'))return
 const list=[...new Set(d.pages.flatMap(p=>p.items.filter(o=>o.kind==='Photo').map(o=>o.original||o.src)).filter(src=>src&&!pics.includes(src)))]
 await keepPhotos(list)
 if(!unsavedPhotos)localStorage.setItem('foldout-gallery-imported','1')
}
function placePhoto(src){
 const im=images[src],s=Math.min((pageW()*.8)/im.naturalWidth,(pageH()*.8)/im.naturalHeight)
 const w=im.naturalWidth*s,h=im.naturalHeight*s
 insert({...photo(0,(pageW()-w)/2,(pageH()-h)/2,w,h),src,fit:true})
}
function useReplacement(src){
 if(sel?.kind!=='Photo')return
 mark();sel.src=src
 for(const k of ['original','alpha','adjust','fx','fy','zoom','windowCrop'])delete sel[k]
 sel.fit=true;sel.unlock=false;if(!sel.pairKey)delete sel.half
 refresh()
}
function replacementDialog(){
 modal('Replace photo','<p>Choose an upload. Your photo will fit inside the existing frame. Use Fill frame to crop it.</p><div id="replaceList"></div>'+btn('upload','Upload new photos','dlg.close();pick(true)','Upload new photos','outline wide'),510)
 showUploads($('#replaceList'),true)
}
async function showUploads(root,replace=false){
 root.textContent='Loading uploads…'
 await galleryReady
 try{await readGallery()}catch{unsavedPhotos=true}
 if(!root.isConnected)return
 root.innerHTML='<h3>My uploads · '+photoIndex.length+'</h3><small>'+(unsavedPhotos?'Storage unavailable. Save editable copies before closing.':photoIndex.length?'Saved in this browser on this device.':'Upload a picture here or scan the phone QR code.')+'</small><div class="mine10"></div>'
 const grid=root.querySelector('.mine10'),entries=new Map()
 const usage=photoPages()
 photoIndex.forEach(({key,thumb},index)=>{
  const wrap=document.createElement('div'),b=document.createElement('button'),img=new Image()
  img.src=thumb;img.alt=b.title=(replace==='spread'?'Use upload ':replace?'Replace with upload ':'Insert upload ')+(index+1)
  b.append(img);wrap.append(b);grid.append(wrap)
  entries.set(key,{wrap,b})
  b.onclick=async()=>{
   b.disabled=true
   try{
    const src=volatilePhotos.get(key)?.src||await queryPhotos('files',s=>s.get(key))
    if(!src)throw Error()
    await loadPhoto(src)
    uploadKeys.set(images[src],key)
    if(!root.isConnected||replace&&!dlg.open)return
    if(replace==='spread')spanDialog({...photo(0),src},true);else if(replace){dlg.close();useReplacement(src)}else placePhoto(src)
   }catch{toast('Unable to open that upload. Reopen Photos and try again.')}
   finally{b.disabled=false}
  }
  if(!replace){
   const remove=document.createElement('button');remove.className='remove10';remove.title='Remove from library';remove.textContent='×'
   remove.onclick=()=>{
    modal('Remove upload?','<p>Photos already placed in your zine will stay on their pages.</p>'+btn('trash-2','Remove from library','','Confirm removal','wide outline'))
    dlg.querySelector('[title="Confirm removal"]').onclick=async()=>{
     try{
      if(photoDB)await writePair(key)
      volatilePhotos.delete(key);photoIndex=photoIndex.filter(o=>o.key!==key);dlg.close();showUploads(root)
     }catch{toast('Could not remove this upload.')}
    }
   }
   wrap.append(remove)
  }
 })
 if(!entries.size)return
 let count=0
 for(const [src,pages] of usage){
  if(!grid.isConnected)return
  if(pics.includes(src))continue
  const entry=entries.get(await uploadKey(src))
  if(!entry)continue
  markUsedPhoto(entry.b,pages);entry.used=true;count++
 }
 if(!grid.isConnected)return
 const filters=document.createElement('div')
 filters.className='photoFilters'
 filters.setAttribute('role','group');filters.setAttribute('aria-label','Photo use in this zine')
 for(const [name,total,used] of [['All',entries.size,null],['Used',count,true],['Unused',entries.size-count,false]]){
  const filter=document.createElement('button')
  filter.textContent=name+' '+total
  filter.setAttribute('aria-pressed',used===null)
  filter.disabled=!total
  filter.onclick=()=>{
   for(const other of filters.children)other.setAttribute('aria-pressed',other===filter)
   for(const entry of entries.values())entry.wrap.hidden=used!==null&&!!entry.used!==used
  }
  filters.append(filter)
 }
 grid.before(filters)
}
function photoPanel(){
 ui.insertAdjacentHTML('beforeend',btn('upload','Upload photos','pick(false)','Upload','primary wide')+btn('qr-code','Upload from phone','fromPhone()','Upload from phone','wide outline')+btn('columns-2','Two-page photo','chooseSpread()','Two-page photo','wide outline')+'<div id="uploads10"></div><details class="samples10"><summary>Sample photos · '+pics.length+'</summary><div class="mine10"></div></details>')
 showUploads($('#uploads10'))
 const samples=ui.querySelector('details .mine10')
 const usage=photoPages()
 pics.forEach(src=>{const b=document.createElement('button'),img=new Image();img.src=src;img.alt='Insert sample';b.append(img);markUsedPhoto(b,usage.get(src));b.onclick=()=>placePhoto(src);samples.append(b)})
}
function dimension(obj,key,n){
 if(obj.kind==='Photo'&&!obj.unlock&&(key==='w'||key==='h')){
  const ratio=obj.w/obj.h,other=key==='w'?'h':'w'
  obj[other]=key==='w'?n/ratio:n*ratio
  const slider=ui.querySelector('[data-range="'+other+'"]')
  if(slider)slider.value=obj[other]
 }
 obj[key]=n
}
function originalRatio(){
 const im=images[sel.src]
 mark()
 const ratio=im.naturalWidth/im.naturalHeight,w=Math.min(sel.w,sel.h*ratio),h=w/ratio
 sel.x+=(sel.w-w)/2;sel.y+=(sel.h-h)/2
 delete sel.half;Object.assign(sel,{w,h,fit:true,zoom:1,unlock:false,fx:.5,fy:.5});refresh()
}
function dragSize(o,dx,dy){
 if(o.kind==='Photo'&&!o.unlock){
  const scale=Math.max(15/Math.max(o.w,o.h),1+(o.w*dx+o.h*dy)/(o.w*o.w+o.h*o.h))
  sel.w=o.w*scale;sel.h=o.h*scale
 }else{sel.w=Math.max(15,o.w+dx);sel.h=Math.max(15,o.h+dy)}
 const a=o.r*Math.PI/180,x=(sel.w-o.w)/2,y=(sel.h-o.h)/2
 sel.x=o.x+x*(Math.cos(a)-1)-y*Math.sin(a)
 sel.y=o.y+y*(Math.cos(a)-1)+x*Math.sin(a)
}
galleryReady=openGallery()
