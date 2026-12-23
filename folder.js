// Browser cache supports fast previews and devices without directory access.
let directory,remembered,folderError=false,restoring=false
const rw={mode:'readwrite'}
function folderLabel(){
 $('#folderName').textContent=folderError?'Retry folder':directory?'Folder connected':remembered?'Reconnect folder':'Choose folder'
 $('#folderInfo').textContent=folderError?'Folder sync failed. Keep browser data and reconnect your folder.':directory?'Autosaving to '+directory.name+' and this browser. Reconnect the same folder after clearing browser data.':remembered?'Reconnect your folder to save changes outside this browser.':'Saving in this browser. Choose a folder above to keep files after clearing site data.'
}
function folderDialog(){
 const supported=!!window.showDirectoryPicker
 modal('Save folder','<p>'+(directory?'Connected to <b>'+esc(directory.name)+'</b>. ':'')+'Foldout writes editable zines and uploaded photos to the folder you choose. A browser cache keeps previews and offline edits. Choose the same folder to restore your library after clearing site data.</p><p>Use a dedicated private folder. Removing projects or photos in Foldout keeps their disk copies. Remove unwanted files from the folder too, or they can return on reconnect.</p>'+
 (supported?((remembered?btn('refresh-cw','Reconnect & sync','chooseFolder(true)','Reconnect','primary wide'):'')+btn('folder-open','Choose folder','chooseFolder(false)','Choose folder','wide outline')):'<p>Use Chrome or Edge on a computer for folder access. Here you can still save individual project files.</p>')+'<p id="diskMsg" role="status"></p>')
}
async function chooseFolder(reuse){
 try{
  const dir=reuse?remembered:await showDirectoryPicker({...rw,id:'foldout'})
  if(await dir.requestPermission(rw)!=='granted')throw Error('Allow read and write access to use this folder.')
  if(!await safeToLeave())return
  await connectFolder(dir)
  dlg.close();toast('Folder synced · '+dir.name)
 }catch(e){
  if(e.name==='AbortError')return
  if($('#diskMsg'))$('#diskMsg').textContent=e.message
 }
}
async function resumeFolder(){
 remembered=await readLocal('folder')
 if(remembered&&await remembered.queryPermission(rw)==='granted'){
  try{await connectFolder(remembered)}catch{folderError=true}
 }
 folderLabel()
}
async function putFile(dir,name,content){
 const f=await dir.getFileHandle(name,{create:true})
 const out=await f.createWritable()
 try{await out.write(content);await out.close()}catch(e){await out.abort().catch(()=>{});throw e}
}
function diskFailure(){
 folderError=true;folderLabel()
 toast('Folder save failed. Keep browser data and reconnect the folder.')
}
async function storePhoto(key,src){
 if(!directory||restoring)return
 const photos=await directory.getDirectoryHandle('Photos',{create:true})
 const ext=src.slice(11,src.indexOf(';')).replace('jpeg','jpg')
 if(!/^(jpg|png|webp)$/.test(ext))throw Error('Unexpected image type')
 const file=key+'.'+ext
 const handle=await photos.getFileHandle(file,{create:true})
 if(!(await handle.getFile()).size)await putFile(photos,file,await (await fetch(src)).blob())
}
async function storeZine(id,revision){
 if(!directory)return
 const dir=directory
 await navigator.locks.request('foldout:'+id,async()=>{
  const [card,packed]=await Promise.all([readLocal('card:'+id),readLocal('zine:'+id)])
  if(!card||!packed||revision&&card.revision!==revision)return
  const projects=await dir.getDirectoryHandle('Zines',{create:true})
  const file=id+'.foldout'
  const doc=await unpackZine(packed)
  const data=projectString({...doc,folderRecord:{revision:card.revision,modified:card.modified,page:readPage(id)}})
  await putFile(projects,file,data)
 })
}
async function restoreFile(id,file){
 if(!file.size)return
 const raw=JSON.parse(await file.text()),meta=raw.folderRecord
 if(!meta?.revision||!Number.isFinite(meta.modified))throw Error('Invalid project record')
 const card=await readLocal('card:'+id)
 if(card?.revision===meta.revision)return meta.revision
 delete raw.folderRecord
 const doc=await parseProject(JSON.stringify(raw))
 if(card){
  const backupID=projectID()
  if(meta.modified>card.modified){
   const cached=await readLocal('zine:'+id)
   const tx=projectStorage(),s=tx.objectStore('projects')
   s.add(cached,'zine:'+backupID);s.add({...card,id:backupID},'card:'+backupID)
   await commit(tx)
   if(activeZine?.id===id)activeZine.id=backupID
  }else id=backupID
 }
 const restored=cardOf(doc,id,meta.revision,coverOf(doc))
 restored.modified=meta.modified
 const tx=projectStorage(),s=tx.objectStore('projects')
 s.put(packZine(doc),'zine:'+id);s.put(restored,'card:'+id)
 await commit(tx)
 localStorage.setItem('foldout-page:'+id,String(Number(meta.page)||0))
 return card?null:meta.revision
}
async function connectFolder(dir){
 const msg=$('#diskMsg')
 if(msg)msg.textContent='Restoring files and saving your library…'
 const buttons=[...dlg.querySelectorAll('button')]
 buttons.forEach(b=>b.disabled=true)
 const previous=dlg.oncancel
 dlg.oncancel=e=>e.preventDefault()
 try{
  await galleryReady
  const projects=await dir.getDirectoryHandle('Zines',{create:true})
  const photos=await dir.getDirectoryHandle('Photos',{create:true})
  restoring=true
  const synced=new Map()
  for await(const [name,f] of projects.entries()){
   if(f.kind==='file'&&/^[a-f0-9-]{36}\.foldout$/.test(name)){
    const id=name.slice(0,-8)
    synced.set(id,await restoreFile(id,await f.getFile()))
   }
  }
  const keys=new Set(photoIndex.map(p=>p.key))
  for await(const [name,f] of photos.entries()){
   if(f.kind!=='file'||!/^([a-f0-9]{64})\.(jpg|webp|png)$/.test(name)||keys.has(name.slice(0,64)))continue
   const file=await f.getFile()
   if(!file.size)continue
   const src=await new Promise((ok,bad)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=bad;r.readAsDataURL(file)})
   await keepPhotos([src])
  }
  restoring=false
  directory=remembered=dir
  const tx=projectStorage()
  tx.objectStore('projects').put(dir,'folder');await commit(tx)
  for(const card of await readLocal())if(synced.get(card.id)!==card.revision)await storeZine(card.id,card.revision)
  for(const {key} of photoIndex)await storePhoto(key,volatilePhotos.get(key)?.src||await queryPhotos('files',s=>s.get(key)))
  folderError=false
  if(activeZine)$('#status').textContent='Saved to folder'
  if(onHome())await refreshLibrary()
 }catch(e){diskFailure();throw e}
 finally{restoring=false;buttons.forEach(b=>b.disabled=false);dlg.oncancel=previous;folderLabel()}
}
