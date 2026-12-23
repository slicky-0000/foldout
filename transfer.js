// One connection per QR. Limit in-flight data, including on slower mobile links.
function pairTransfer({mode,key,showCode,ready,progress,receive,sent,error}){
 const host=!key, sending=host?mode==='send':mode!=='send'
 const limit=100*1024*1024, block=12000, batch=24
 key=key||crypto.randomUUID().replaceAll('-','')
 const pin=key.slice(-6).toUpperCase(), id='foldout9-'+key.slice(0,20)
 let peer,conn,timer,closed=false,paired=false,finished=false,wire='',chunks=[],offset=0,total=0
 function end(){
  closed=true;clearTimeout(timer);peer?.destroy()
  window.removeEventListener('pagehide',end)
 }
 function fail(reason){
  if(closed||finished)return
  end();error(typeof reason==='string'?reason:'Connection interrupted. Keep both screens open, use the same Wi-Fi and scan a fresh code.')
 }
 function arm(ms=300000){clearTimeout(timer);timer=setTimeout(()=>fail('Transfer timed out. Create a new QR code and retry.'),ms)}
 function send(value){
  try{
   if(!paired||wire||!sending)return
   wire=JSON.stringify(value);total=wire.length
   if(total>limit)return fail('This transfer exceeds 100 MB. Try fewer pictures or save an editable copy via File.')
   conn.send({size:total});arm();pump()
  }catch{fail()}
 }
 function pump(){
  for(let i=0;i<batch&&offset<total;i++){
   const part=wire.slice(offset,offset+block);conn.send(part);offset+=part.length
  }
  progress(Math.floor(offset*100/total))
 }
 async function incoming(data){
  if(closed||finished)return
  try{
   arm()
   if(sending){
    if(data==='ok'&&total&&offset===total){finished=true;clearTimeout(timer);wire='';sent();setTimeout(end,1200)}
    else if(total&&data===offset&&offset<total)pump()
    else fail()
    return
   }
   if(!total){
    if(!Number.isInteger(data?.size)||data.size<1||data.size>limit)return fail()
    total=data.size;return
   }
   if(typeof data!=='string'||data.length!==Math.min(block,total-offset))return fail()
   chunks.push(data);offset+=data.length
   if(offset===total){
    progress(100)
    const value=JSON.parse(chunks.join(''));chunks=[]
    const complete=await receive(value)
    if(closed)return
    conn.send('ok');finished=true;clearTimeout(timer);complete();setTimeout(end,2000)
   }else if(chunks.length%batch===0){progress(Math.floor(offset*100/total));conn.send(offset)}
  }catch{fail('Could not open this transfer. Your current draft is unchanged.')}
 }
 function bind(c){
  if(closed||conn)return c.close()
  c.on('close',()=>{if(c===conn||!host)fail()})
  c.on('error',()=>{if(c===conn||!host)fail()})
  if(!host)c.on('open',()=>c.send({key,mode}))
  c.on('data',data=>{
   if(closed||finished||conn&&conn!==c)return
   if(!paired){
    if(host?data?.key!==key||data.mode!==mode:data!=='ready')return c.close()
    conn=c;paired=true;arm()
    if(host)c.send('ready')
    ready(pin,sending,send);return
   }
   incoming(data)
  })
 }
 window.addEventListener('pagehide',end)
 arm(30000)
 ;(async()=>{
  try{
   if(!window.Peer)await new Promise((ok,bad)=>{let s=document.createElement('script');s.onload=ok;s.onerror=bad;s.src='peer.min.js';document.head.append(s)})
   if(closed)return
   if(!/^[0-9a-f]{32}$/.test(key))return fail()
   peer=host?new Peer(id,{debug:0}):new Peer({debug:0})
   peer.on('error',fail)
   peer.on('connection',c=>host?bind(c):c.close())
   peer.on('open',()=>{
    if(closed||paired)return
    if(host){arm();showCode(key,pin)}
    else bind(peer.connect(id,{reliable:true,serialization:'json'}))
   })
  }catch{fail()}
 })()
 return end
}
