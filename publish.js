const readerHost=location.protocol==='file:'||['localhost','127.0.0.1','[::1]','0.0.0.0'].includes(location.hostname)
 ?'https://slicky-0000.github.io/foldout/read.html':new URL('read.html',location.href).href
function foldoutLink(url){
 return typeof url==='string'&&url.startsWith(readerHost+'#')&&/^[a-zA-Z0-9_-]{5,30}\.[a-zA-Z0-9_-]{43}$/.test(url.slice(readerHost.length+1))
}
async function publishPages(payload){
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(payload))
 const content=await new Promise((ok,bad)=>{
  const f=new FileReader()
  f.onload=()=>ok(f.result.split(',')[1]);f.onerror=bad;f.readAsDataURL(new Blob([iv,encrypted]))
 })
 const end=new Date(Date.now()+5*24*3600000).toISOString().slice(0,19).replace('T',' ')
 const response=await fetch('https://pastefy.app/api/v2/paste',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:'Foldout edition',visibility:'UNLISTED',content,expire_at:end}),signal:AbortSignal.timeout(90000)})
 if(!response.ok)throw Object.assign(Error('Temporary storage unavailable ('+response.status+'). Try a smaller edition or retry later.'),{status:response.status})
 const entry=await response.json(),paste=entry.paste||entry
 if(paste?.visibility!=='UNLISTED'||paste.expire_at?.slice(0,19).replace('T',' ')!==end||!paste.id)throw Error('The host did not confirm five-day expiry.')
 const secret=(await crypto.subtle.exportKey('jwk',key)).k
 return {url:readerHost+'#'+paste.id+'.'+secret,expires:end.replace(' ','T')+'Z'}
}

async function encodeSharedPage(canvas,quality){
 const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality))
 if(!image||image.type!=='image/webp')return canvas.toDataURL('image/jpeg',quality)
 return new Promise((ok,no)=>{
  const reader=new FileReader()
  reader.onload=()=>ok(reader.result)
  reader.onerror=()=>no(Error('Could not encode this page.'))
  reader.readAsDataURL(image)
 })
}
