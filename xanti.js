// Keep this index stable for saved projects. Font binaries never enter a project.
const xantiIndex=34
let xantiFace=null,xantiSource='',xantiDB
function fontStore(){
 if(!xantiDB)xantiDB=new Promise((ok,bad)=>{
  const req=indexedDB.open('foldout-private-fonts',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('fonts')
  req.onsuccess=()=>ok(req.result)
  req.onerror=()=>bad(req.error)
 })
 return xantiDB
}
async function xantiRecord(data){
 const base=await fontStore()
 return new Promise((ok,bad)=>{
  const tx=base.transaction('fonts',data===undefined?'readonly':'readwrite'),store=tx.objectStore('fonts')
  const r=data===undefined?store.get('xanti'):data===null?store.delete('xanti'):store.put(data,'xanti')
  tx.oncomplete=()=>ok(r.result)
  tx.onabort=()=>bad(tx.error)
 })
}
async function activateXanti(source,description){
 const face=await new FontFace('Xanti Typewriter',source).load()
 if(xantiFace)document.fonts.delete(xantiFace)
 document.fonts.add(face);xantiFace=face;xantiSource=description
}
async function discoverXanti(){
 try{
  const record=await xantiRecord()
  if(record){await activateXanti(record,'Imported in this browser');return}
 }catch{}
 const aliases=['Xanti Typewriter','Xanti Typewriter Regular','XantiTypewriter-Regular','Xanti Typewriter Book','XantiTypewriter-Book','Xanti Typewriter Variable','XantiTypewriterVariable','XantiTypewriter','Xanti Typewriter Medium','XantiTypewriter-Medium','XantiTypewriterVF','XantiTypewriterVariable-Regular','Xanti Typewriter Light','XantiTypewriter-Light']
 try{await activateXanti(aliases.map(n=>'local("'+n+'")').join(','),'Installed on this device')}catch{}
}
function xantiSample(list){
 const b=document.createElement('button')
 b.className='wide outline fontSample';b.title='Xanti Typewriter'
 const sample=document.createElement('span'),caption=document.createElement('small')
 if(xantiFace){
  sample.style.font='22px "Xanti Typewriter"';sample.textContent='Issue 01.'
  caption.textContent='Xanti Typewriter'
 }else{
  sample.textContent='Xanti Typewriter';sample.style.fontSize='16px'
  caption.textContent='Add font file'
 }
 b.append(sample,caption);list.append(b)
 b.onclick=()=>xantiFace?newXantiText():xantiDialog('new')
 if(xantiFace)list.insertAdjacentHTML('beforeend',btn('settings-2','Manage Xanti','xantiDialog()','Manage Xanti','wide'))
}
function newXantiText(){insert(txt('Your text',55,Math.round(pageH()*.36),49,xantiIndex))}
// Preserve saved font IDs independently of the menu order.
const fontGroups={
 Handwritten:[1,41,43,20,36,35,37,16,44,40],
 Script:[38,39,42],
 Serif:[5,22,4,9,26],
 'Sans serif':[6,3,10],
 Display:[18,0,25,19,17,7,21,24,23],
 Typewriter:[12,8,13,14,2,11,xantiIndex],
 Pixel:[33,29,28,27,30,31,32,15]
}
function fontLabel(i){
 if(i===33)return 'GNU Unifont'
 if(i===3)return 'DM Sans'
 if(i===14)return 'IBM Plex Mono'
 if(i===15)return 'VT323'
 if(i===23)return 'UnifrakturMaguntia'
 return fonts[i].replaceAll('-',' ').replace(/\b[a-z]/g,c=>c.toUpperCase())
}
function fontMenu(id){
 return Object.entries(fontGroups).map(([group,ids])=>
  '<optgroup label="'+group+'">'+ids.map(i=>
   '<option value="'+i+'"'+(i===id?' selected':'')+'>'+fontLabel(i)+(i===xantiIndex&&!xantiFace?' - Add file':'')+'</option>'
  ).join('')+'</optgroup>'
 ).join('')
}
function chooseFont(menu){
 if(+menu.value===xantiIndex&&!xantiFace){
  menu.value=sel.font;xantiDialog('edit');return
 }
 mark();sel.font=+menu.value;paint();done();panel();icons()
}
function xantiDialog(action){
 const target=sel
 modal('Xanti Typewriter','<p id="xantiStatus" role="status"></p><p>Select your licensed Xanti Typewriter file. Foldout keeps it in this browser only. On other devices, add the font again to edit with it.</p>'+
 '<input id="xantiFile" hidden type="file" accept=".ttf,.otf,.woff,.woff2">'+
 btn('upload','Choose Xanti font file','','Choose Xanti font file','wide primary')+
 '<small>OTF, TTF, WOFF or WOFF2 · 15 MB max</small>'+
 '<p><a href="https://www.c-a-s-t.com/typefaces/xanti-typewriter/" target="_blank" rel="noopener">Get Xanti Typewriter from CAST ↗</a></p>'+
 (xantiFace&&xantiSource!=='Installed on this device'?btn('trash-2','Forget imported font','','Forget imported font','wide outline'):''))
 const status=$('#xantiStatus'),input=$('#xantiFile'),pick=dlg.querySelector('[title="Choose Xanti font file"]')
 status.textContent=xantiSource||'No installed copy detected.'
 pick.onclick=()=>input.click()
 input.onchange=async()=>{
  const file=input.files[0];input.value=''
  if(!file)return
  if(!/xanti/i.test(file.name)||!/[.](woff2?|ttf|otf)$/i.test(file.name)||file.size>15*1024*1024){
   status.textContent='Choose a font file with Xanti in its filename, up to 15 MB.';return
  }
  pick.disabled=true
  try{
   const data=await file.arrayBuffer()
   await activateXanti(data,'Imported in this browser')
   try{await xantiRecord(data)}catch{xantiSource='Available only in this tab'}
   if(!input.isConnected||!dlg.open)return
   dlg.close()
   if(action==='new')newXantiText()
   else{if(action==='edit'&&sel===target&&sel?.kind==='Text'){mark();sel.font=xantiIndex}refresh()}
   toast(xantiSource)
  }catch{status.textContent='This font could not be opened. Please choose a valid font file.'}
  finally{pick.disabled=false}
 }
 const forget=dlg.querySelector('[title="Forget imported font"]')
 if(forget)forget.onclick=async()=>{
  try{await xantiRecord(null)}catch{if(xantiSource!=='Available only in this tab'){status.textContent='Could not remove the stored font.';return}}
  document.fonts.delete(xantiFace);xantiFace=null;xantiSource=''
  await discoverXanti()
  dlg.close();refresh()
 }
}
function warnXanti(){
 if(!xantiFace&&d.pages.some(p=>p.items.some(o=>o.kind==='Text'&&o.font===xantiIndex)))
  toast('Xanti missing. Showing Courier Prime. Add Xanti in Text → Typewriter.')
}
