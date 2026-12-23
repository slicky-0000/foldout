// One transactional pair of keys per zine. Listing covers never reads every project's photos.
let activeZine=null,projectCards=[],homeReady=false,loadingProject=false
const projectChannel=typeof BroadcastChannel==='function'?new BroadcastChannel('foldout-projects'):null
const projectID=()=>crypto.randomUUID()
const projectStorage=()=>db.transaction('projects','readwrite')
const cardRange=()=>IDBKeyRange.bound('card:','card;',false,true)
const onHome=()=>document.body.classList.contains('at-home')
function readLocal(key){
 return new Promise((ok,bad)=>{
  const s=db.transaction('projects').objectStore('projects')
  const r=key?s.get(key):s.getAll(cardRange())
  r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)
 })
}
function commit(tx){
 return new Promise((ok,bad)=>{tx.oncomplete=()=>ok();tx.onabort=()=>bad(tx.error||Error('Save cancelled'))})
}
function packZine(doc){
 return {...doc,pages:doc.pages.map(p=>({...p,items:p.items.map(o=>{
  if(o.kind!=='Photo')return o
  const item={...o}
  for(const field of ['src','original'])if(pics.includes(item[field]))item[field]=pics.indexOf(item[field])
  return item
 })}))}
}
async function unpackZine(doc){
 if(!doc?.pages?.length)throw Error('No pages')
 const photos=new Set()
 for(const p of doc.pages)for(const o of p.items)if(o.kind==='Photo'){
  for(const field of ['src','original'])if(Number.isInteger(o[field]))o[field]=pics[o[field]]
  photos.add(o.src)
 }
 for(const page of doc.pages)for(const o of page.items)if(o.vector)await VectorImport.preload(o)
 await Promise.all([...photos].map(loadPhoto))
 return doc
}
function coverOf(doc){
 const page={...doc.pages[0],wideDesign:!!doc.landscape}
 return raw(page,doc.landscape?500:330).toDataURL('image/webp',.87)
}
function cardOf(doc,id,revision,cover){
 return {id,revision,name:doc.name||'Untitled zine',count:doc.pages.length,paper:doc.paper,wide:!!doc.landscape,modified:Date.now(),cover}
}
function readPage(id){
 try{return parseInt(localStorage.getItem('foldout-page:'+id),10)||0}catch{return 0}
}
function rememberPage(){
 if(!activeZine)return
 try{localStorage.setItem('foldout-page:'+activeZine.id,String(at))}catch{}
}
function save(){
 const project=activeZine
 if(!project||onHome())return
 rememberPage()
 const version=++writeVersion
 const status=$('#status')
 status.textContent='Saving…'
 const doc=d,packed=structuredClone(packZine(doc)),lastPage=at
 let cover=''
 try{cover=coverOf(doc)}catch{}
 const card=cardOf(doc,project.id,projectID(),cover)
 let tx
 function failed(){
  project.failed=true
  if(activeZine===project&&version===writeVersion){status.textContent='Save via File';toast('Could not save locally. Save an editable copy from File.')}
  return false
 }
 try{
  tx=projectStorage()
  const s=tx.objectStore('projects')
  // The check and the write share a transaction. A stale tab forks a new copy.
  let conflict=false
  function writeIfCurrent(id){
   const r=s.get('card:'+id)
   r.onsuccess=()=>{
    if(project.id!==id)return writeIfCurrent(project.id)
    if(project.revision!==(r.result?.revision||null)){
     project.id=projectID();conflict=true
    }
    card.id=project.id
    s.put(packed,'zine:'+card.id);s.put(card,'card:'+card.id)
   }
  }
  writeIfCurrent(project.id)
  project.saving=true
  project.pending=commit(tx).then(async()=>{
   project.revision=card.revision;project.failed=false
   if(conflict)try{localStorage.setItem('foldout-page:'+project.id,String(activeZine===project?at:lastPage))}catch{}
   if(directory){
    try{await storeZine(card.id,card.revision)}catch{diskFailure()}
   }
   if(activeZine===project&&version===writeVersion)status.textContent=directory&&!folderError?'Saved to folder':folderError||remembered?'Browser only':'Saved locally'
   if(conflict)toast('Another tab changed this zine. Your edits were saved as a separate copy.')
   projectChannel?.postMessage('change')
   return true
  },failed).finally(()=>{if(version===writeVersion)project.saving=false})
 }catch{project.pending=Promise.resolve(failed())}
 return project.pending
}
async function safeToLeave(){
 const project=activeZine
 if(!project)return true
 do{
  const latest=project.pending
  if(latest)await latest
  if(project.pending===latest)break
 }while(true)
 if(!project.failed)return true
 if(dlg.open)dlg.close()
 modal('Local save failed','<p>Keep this zine open and free up some browser storage, or download an editable copy.</p>'+btn('save','Save editable copy','saveFile()','Save backup','primary wide')+btn('refresh-cw','Retry save','dlg.close();save()','Retry save','outline wide'))
 return false
}
async function migrateDraft(key,id){
 const legacy=await readLocal(key)
 if(!legacy)return
 let doc,index=0
 if(key==='current'){
  doc=await unpackZine(legacy)
  try{index=Number(localStorage.getItem('foldout-page'))||0}catch{}
 }else{
  const old=await readSnapshot(legacy);doc=old.doc;index=old.page
  doc.name=(doc.name||'Untitled zine')+' · Backup'
 }
 const card=cardOf(doc,id,projectID(),coverOf(doc))
 if(key!=='current')card.modified-=1000
 const tx=projectStorage(),s=tx.objectStore('projects'),check=s.getKey(key)
 check.onsuccess=()=>{
  if(!check.result)return
  s.add(packZine(doc),'zine:'+id);s.add(card,'card:'+id)
  s.delete(key)
 }
 await commit(tx)
 try{
  localStorage.setItem('foldout-page:'+id,String(index))
  if(key==='current'&&localStorage.getItem('foldout-last-link'))localStorage.setItem('foldout-last-link:'+id,localStorage.getItem('foldout-last-link'))
 }catch{}
}
async function libraryStart(){
 try{
  db=await new Promise((ok,no)=>{
   const req=indexedDB.open('foldout-studio',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('projects')
   req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)
  })
  for(const key of ['current','beforeTransfer']){
   try{await migrateDraft(key,projectID())}
   catch{libraryNotice('An older draft could not be loaded. Its original data is still in this browser. Free up storage and reload.')}
  }
 }catch{libraryNotice('Local storage is unavailable. Enable site storage and reload before editing.');return}
 await resumeFolder().catch(()=>{folderError=true;folderLabel()})
 homeReady=true
 await showLibrary()
 transferredLink()
}
function libraryNotice(message){
 const box=$('#libraryNotice');box.hidden=false;box.textContent=message
}
async function refreshLibrary(){
 if(!homeReady||!onHome())return
 try{projectCards=await readLocal();drawCards()}catch{libraryNotice('Unable to load local zines. Check your browser storage.')}
}
async function showLibrary(){
 if(!homeReady||!await safeToLeave())return
 if(dlg.open)dlg.close()
 rememberPage()
 activeZine=null;sel=null;undo=[];redo=[];sharedLink=null
 document.body.classList.add('at-home')
 document.title='My zines · Foldout'
 $('#homeSearch').value='';$('#shelf').scrollTop=0
 $('#homeGrid').textContent='Loading…'
 await refreshLibrary()
 if(!$('#starts').childElementCount)drawStarters();else if($('#shelf').classList.contains('templateView'))FoldoutUI.switchTo('library')
 $('#shelf').removeAttribute('inert')
 icons()
}
async function enterProject(doc,page,id=projectID(),revision=null){
 if(!await safeToLeave())return
 if(dlg.open)dlg.close()
 ArchiveShelf.close()
 activeZine={id,revision,failed:false}
 d=doc;at=Math.max(0,Math.min(page,d.pages.length-1))
 sel=null;undo=[];redo=[];zoom=1;drag=null;tool=innerWidth>850?'Layouts':''
 category='All';query='';sharedLink=null;titleStarted=false;replacing=false
 document.body.classList.remove('at-home')
 document.title='Foldout — Zine Studio'
 refresh(false)
 if(!revision)await save()
 else $('#status').textContent=directory&&!folderError?'Saved to folder':folderError||remembered?'Browser only':'Saved locally'
 rememberPage();warnXanti();recoverPhotos().catch(()=>{})
 requestAnimationFrame(()=>{size();$('#strip .chosen')?.scrollIntoView({block:'nearest',inline:'nearest'})})
}
async function readBooklet(id){
 if(loadingProject)return
 loadingProject=true
 try{
  const doc=await unpackZine(await readLocal('zine:'+id))
  for(const page of doc.pages)page.wideDesign=!!doc.landscape
  if(onHome()&&!dlg.open)preview({...doc,shelfID:id},()=>openZine(id))
 }catch{toast('Could not preview this zine. Try opening Edit.')}
 finally{loadingProject=false}
}
async function openZine(id,duplicate=false){
 if(loadingProject)return
 loadingProject=true
 try{
  const [card,doc]=await Promise.all([readLocal('card:'+id),readLocal('zine:'+id)])
  if(!card||!doc)throw Error()
  await unpackZine(doc)
  if(duplicate){doc.name=(doc.name.slice(0,53)+' copy');await enterProject(doc,readPage(id))}
  else await enterProject(doc,readPage(id),id,card.revision)
 }catch{toast('Could not open this project. Reload and try again.');await refreshLibrary()}
 finally{loadingProject=false}
}
function blankProject(){
 const name=$('#newName').value.trim()||'Untitled zine'
 const doc={name,paper:Object.keys(papers)[$('#paper').selectedIndex],landscape:!!$('#orientation').selectedIndex,fold:$('#fold').selectedIndex,binding:$('#binding').selectedIndex,gap:+$('#gap').value,pages:Array.from({length:+$('#count').value},()=>blank())}
 return enterProject(doc,0)
}
function startFrom(name,ids){
 const pages=ids.map(i=>{const p=copy(layouts[i]);delete p.wideDesign;return p})
 enterProject({name,pages,paper:'A4',landscape:!!layouts[ids[0]].wideDesign,fold:layouts[ids[0]].wideDesign?1:0},0)
}
function drawStarters(){FoldoutUI.build()}
function projectOptions(id){
 const card=projectCards.find(v=>v.id===id)
 if(!card)return
 modal('Project options','<p class="zineName">'+esc(card.name)+'</p>'+btn('pencil','Rename','','Rename','outline wide')+btn('copy','Duplicate & edit','','Duplicate','outline wide')+btn('download','Save editable copy','','Download project','outline wide')+btn('trash-2','Delete zine','','Delete zine','wide danger'))
 const action=(title,fn)=>dlg.querySelector('[title="'+title+'"]').onclick=fn
 action('Duplicate',()=>openZine(id,true))
 action('Download project',async()=>{
  const doc=await unpackZine(await readLocal('zine:'+id))
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([projectString(doc)]));a.download=doc.name+'.foldout';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);dlg.close()
 })
 action('Rename',()=>{
  modal('Rename zine','<form id="renameForm"><label>Title<input id="renameTitle" required maxlength="60"></label><button class="wide primary">Save name</button></form>')
  $('#renameTitle').value=card.name;$('#renameTitle').select()
  $('#renameForm').onsubmit=e=>{e.preventDefault();const name=$('#renameTitle').value.trim();if(name)editCard(card,name)}
 })
 action('Delete zine',()=>{
  modal('Remove this zine?','<p class="zineName">Remove <b>'+esc(card.name)+'</b> from this browser? Uploaded photos and disk copies stay. A folder copy can return on reconnect.</p>'+btn('trash-2','Remove from browser','','Confirm delete','wide danger')+btn('','Cancel','dlg.close()','Cancel','outline wide'))
  action('Confirm delete',()=>editCard(card,null))
 })
}
async function editCard(card,name){
 const tx=projectStorage(),s=tx.objectStore('projects'),id=card.id
 const r=s.get('card:'+id)
 r.onsuccess=()=>{
  if(r.result?.revision!==card.revision){tx.abort();return}
  if(!name){s.delete('card:'+id);s.delete('zine:'+id);return}
  const file=s.get('zine:'+id)
  file.onsuccess=()=>{
   s.put({...file.result,name},'zine:'+id)
   s.put({...card,name,modified:Date.now(),revision:projectID()},'card:'+id)
  }
 }
 try{
  await commit(tx)
  if(name&&directory)await storeZine(id).catch(diskFailure)
  if(!name)try{localStorage.removeItem('foldout-page:'+id);localStorage.removeItem('foldout-last-link:'+id)}catch{}
  projectChannel?.postMessage('change')
 }catch{toast('Project changed or storage is full. Please try again.')}
 dlg.close();refreshLibrary()
}
function drawCards(){
 const query=$('#homeSearch').value.trim().toLowerCase(),sort=$('#sortHome').value
 const list=projectCards.filter(o=>o.name.toLowerCase().includes(query))
 list.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):sort==='old'?a.modified-b.modified:b.modified-a.modified)
 $('#shelfCount').textContent=projectCards.length;FoldoutUI.update()
 const grid=$('#homeGrid');grid.replaceChildren()
 $('#filtersHome').hidden=!projectCards.length
 if(!list.length){
  const empty=document.createElement(query?'p':'button')
  empty.className='emptyShelf'
  if(query)empty.textContent='No zines match that search.'
  else{empty.innerHTML=ic('plus')+'Create your first zine';empty.onclick=()=>setup(true)}
  grid.append(empty)
 }
 for(const card of list){
  const article=document.createElement('article');article.className='zineCard'
  article.innerHTML='<button class="resumeZine"><div class="coverSlot"><img alt=""><span>'+ic('book-open')+' Read zine</span></div><strong></strong><small></small></button><button class="moreZine" title="Project options">'+ic('ellipsis')+'</button>'
  article.querySelector('strong').textContent=card.name
  article.querySelector('img').src=card.cover
  article.querySelector('small').textContent=card.count+' pages · '+new Date(card.modified).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})
  const resume=article.querySelector('.resumeZine')
  resume.title='Read '+card.name;resume.onclick=()=>readBooklet(card.id)
  const edit=document.createElement('button')
  edit.className='editZine';edit.innerHTML=ic('pencil')+' Edit';edit.title='Edit '+card.name
  edit.onclick=()=>openZine(card.id);article.append(edit)
  article.querySelector('.moreZine').onclick=()=>projectOptions(card.id)
  grid.append(article)
 }
 icons()
}
function localHelp(){
 modal('Stored on this device','<p>GitHub Pages hosts Foldout. Your drafts and photo library stay in this browser profile on this device.</p><p>Use the menu on a zine to save an editable .foldout copy. Import that file to restore it or move it to another browser.</p><p>Clearing site data or closing a private window can erase your work.</p>')
}
if(projectChannel)projectChannel.onmessage=()=>{if(homeReady&&onHome()&&!dlg.open)refreshLibrary()}
window.addEventListener('focus',()=>{if(homeReady&&onHome()&&!dlg.open)refreshLibrary()})
window.addEventListener('beforeunload',e=>{if(activeZine?.failed||activeZine?.saving){e.preventDefault();e.returnValue=true}})

