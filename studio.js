function credits(){
modal('About Foldout','<div class="byline"><img src="josiah-profile.webp" alt="Josiah Uy"><div>Created by<strong>Josiah Uy</strong></div></div><p>Make, fold and share a zine. Your editable draft stays in this browser.</p><p>Cutouts use <a href="licenses/u2net.txt" target="_blank">U²-Net</a> and <a href="licenses/modnet.txt" target="_blank">MODNet</a> with <a href="licenses/ort.txt" target="_blank">ONNX Runtime</a>.</p><p>Phone transfers use <a href="https://peerjs.com" target="_blank" rel="noopener">PeerJS</a> · <a href="licenses/peer.txt" target="_blank">MIT license</a></p>')
}
function fromPhone(){openTransfer('photos')}
function transferMenu(){
 modal('Continue on another device','<p>Choose a direction on your computer, then scan the code with your phone camera. Leave both screens open.</p>'+
 btn('smartphone','Send this draft to my phone',"openTransfer('send')",'Send to phone','wide primary')+
 btn('monitor','Receive my phone draft here',"openTransfer('receive')",'Receive from phone','wide outline')+
 '<p>On your phone already? Open Foldout on your computer and choose File → Continue on another device → Receive my phone draft here.</p><small>This moves a copy of the editable zine. Later edits stay on the device where you make them. Use the same browser on your phone that holds your draft.</small>')
}
function snapshot(){
 return {draft:projectString(d),page:at}
}
async function readSnapshot(data){
 if(typeof data?.draft!=='string'||!Number.isInteger(data.page))throw Error()
 const doc=await parseProject(data.draft)
 if(data.page<0||data.page>=doc.pages.length)throw Error()
 return {doc,page:data.page}
}
function reviewDraft({doc,page}){
 modal('Draft received','<div class="draft9"><canvas></canvas><div><strong>'+esc(doc.name)+'</strong><p>'+doc.pages.length+' pages · '+esc(doc.paper)+'<br>Resume on page '+(page+1)+'</p></div></div><p>This will be saved as a separate zine in this browser.</p>'+btn('folder-open','Open and edit','','Open and edit','wide primary'))
 raw({...doc.pages[page],wideDesign:!!doc.landscape},220,undefined,null,dlg.querySelector('canvas'))
 dlg.querySelector('[title="Open and edit"]').onclick=()=>enterProject(doc,page)
}
function openTransfer(mode,key){
 const photos=mode==='photos',sending=key?mode==='receive':mode==='send'
 const title=photos?'Upload from phone':sending?'Send editable draft':'Receive editable draft'
 modal(title,'<div id="pairPhone"><p role="status">Connecting…</p><div id="scanBox"></div><small>Keep both screens open. Use the same Wi-Fi for best results. PeerJS helps connect your browsers.</small></div>',435)
 const box=$('#pairPhone'),msg=box.querySelector('p'),area=$('#scanBox')
 const cancel=pairTransfer({mode,key,
  showCode(id,pin){
   const link=new URL(photos?'phone.html#'+id:'./#draft-'+mode+'-'+id,location.href).href
   let q=qrcode(0,'M');q.addData(link);q.make()
   msg.textContent='Scan with your phone camera '+(photos?'to send one or more photos.':sending?'to open a copy of this draft on your phone.':'to send your phone draft here.')+' This code expires in five minutes.'
   area.innerHTML='<img alt="Scan to connect" src="'+q.createDataURL(6,24)+'"><strong>Pairing code · '+pin+'</strong>'+btn('copy','Copy phone link','','Copy phone link','outline wide')
   area.querySelector('button').onclick=async()=>{try{await navigator.clipboard.writeText(link);toast('Phone link copied')}catch{prompt('Phone link',link)}}
  },
  ready(pin,outgoing,send){
   area.replaceChildren()
   msg.textContent='Connected · '+pin+'. '+(photos?'Select photos on your phone.':outgoing?'Check that the pairing codes match before sending.':'Confirm Send draft on your other device.')
   if(outgoing){
    if(onHome()){
     if(!projectCards.length){area.textContent='No zines saved here. Open this link in the browser where you saved your zine.';return}
     area.innerHTML='<label>Choose zine<select id="chooseSend"></select></label>'+btn('send','Send draft','','Send draft','wide primary')
     const select=area.querySelector('select')
     for(const card of [...projectCards].sort((a,b)=>b.modified-a.modified))select.add(new Option(card.name+' · '+card.count+' pages · '+new Date(card.modified).toLocaleString(),card.id))
     area.querySelector('button').onclick=async()=>{
      try{
       const id=select.value,doc=await unpackZine(await readLocal('zine:'+id))
       send({draft:projectString(doc),page:Math.min(readPage(id),doc.pages.length-1)})
      }catch{msg.textContent='Unable to open that project. Please try again.'}
     }
     return
    }
    area.innerHTML='<strong>'+esc(d.name)+'</strong><p>'+d.pages.length+' pages · Page '+(at+1)+'</p>'+btn('send','Send draft','','Send draft','wide primary')
    area.querySelector('button').onclick=()=>send(snapshot())
   }
  },
  progress(n){
   msg.textContent=n===100?(sending?'Waiting for confirmation…':'Checking transfer…'):(sending?'Sending':'Receiving')+' · '+n+'%'
   if(!area.querySelector('progress'))area.innerHTML='<progress max="100"></progress>'
   area.querySelector('progress').value=n
  },
  async receive(value){
   if(!photos){
    const draft=await readSnapshot(value)
    return ()=>reviewDraft(draft)
   }
   if(!Array.isArray(value)||value.length<1||value.length>30)throw Error()
   for(const src of value){
    if(typeof src!=='string'||src.length>8000000||!/^data:image\/(webp|png|jpeg);base64,/.test(src))throw Error()
    await loadPhoto(src)
    if(Math.max(images[src].naturalWidth,images[src].naturalHeight)>2000)throw Error()
   }
   return ()=>reviewPhotos(value)
  },
  sent(){
   msg.textContent='Draft delivered. Choose Open and edit on the receiving device. Your local copy remains here.'
   area.innerHTML=btn('check','Done','dlg.close()','Done','primary wide')
  },
  error(reason){
   msg.textContent=reason
   area.innerHTML=key?'<p>Scan a fresh code on your computer.</p>':btn('refresh-cw','New QR code',"openTransfer('"+mode+"')",'Retry','primary wide')
   if(photos)area.innerHTML+=btn('upload','Upload here','dlg.close();pick(false)','Upload here','outline wide')
  }
 })
 dlg.addEventListener('close',cancel,{once:true})
}
function reviewPhotos(list){
 const n=list.length
 modal(n===1?'Photo received':n+' photos received','<div class="tiles9"></div><p>'+(n===1?'Add this photo to page '+(at+1)+'.':'Choose photos to place on page '+(at+1)+', or keep all of them in My uploads.')+'</p>'+
 btn('plus',n===1?'Add to page':'Place selected photos','','Add to page','primary wide')+
 btn('image','Add all to Photos','','Add all to Photos','outline wide')+'<small>All accepted photos stay in this browser. Only placed photos travel with the draft.</small>')
 const grid=dlg.querySelector('.tiles9'),selected=new Set(list.map((s,i)=>i)),add=dlg.querySelector('[title="Add to page"]')
 list.forEach((src,i)=>{
  let b=document.createElement('button'),im=new Image()
  im.src=src;im.alt='Photo '+(i+1);b.append(im);grid.append(b);b.setAttribute('aria-pressed','true')
  b.onclick=()=>{if(selected.has(i))selected.delete(i);else selected.add(i);b.setAttribute('aria-pressed',selected.has(i));add.disabled=!selected.size}
 })
 async function accept(){dlg.querySelectorAll('button').forEach(b=>b.disabled=true);await keepPhotos(list);dlg.close();sel=null;tool='Photos'}
 dlg.querySelector('[title="Add all to Photos"]').onclick=async()=>{await accept();panel();icons()}
 add.onclick=async()=>{
  await accept()
  let cols=Math.ceil(Math.sqrt(selected.size*.76)),rows=Math.ceil(selected.size/cols),cw=(pageW()-60)/cols,ch=(pageH()-100)/rows
  change(()=>list.filter((s,i)=>selected.has(i)).forEach((src,i)=>{
   const im=images[src],scale=Math.min((cw-14)/im.naturalWidth,(ch-14)/im.naturalHeight),w=scale*im.naturalWidth,h=scale*im.naturalHeight
   pg().items.push({...photo(0,30+(i%cols+.5)*cw-w/2,50+(Math.floor(i/cols)+.5)*ch-h/2,w,h),src})
  }))
  if(innerWidth<851)setTool('')
 }
}
function transferredLink(){
 const match=/^#draft-(send|receive)-([a-f0-9]{32})$/.exec(location.hash)
 if(!match)return
 history.replaceState(null,'',location.pathname+location.search)
 openTransfer(match[1],match[2])
}
window.addEventListener('hashchange',transferredLink)
