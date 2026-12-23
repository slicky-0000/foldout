// Render only the flattened pages visible to a recipient. No editor data is needed.
function attachDownload(footer,doc){
 const link=document.createElement('a')
 link.id='saveFilm';link.href='#';link.textContent='Download video'
 const sizes={'9:16':[720,1280],'4:3':[1280,960],'1:1':[1080,1080]}
 let ratio=doc.landscape?'4:3':'9:16'
 const picker=document.createElement('div')
 picker.setAttribute('role','group');picker.setAttribute('aria-label','Video aspect ratio')
 function reset(){
  if(link.download)URL.revokeObjectURL(link.href)
  link.removeAttribute('download');link.href='#';link.textContent='Download video'
  for(const b of picker.children)b.setAttribute('aria-pressed',b.dataset.ratio===ratio)
 }
 for(const key of Object.keys(sizes)){
  const b=document.createElement('button')
  b.textContent=b.dataset.ratio=key
  b.onclick=()=>{if(!busy&&ratio!==key){ratio=key;reset()}}
  picker.append(b)
 }
 footer.append(picker,link);reset()
 document.querySelector('#theme').addEventListener('click',()=>{if(!busy)reset()})
 let busy=false
 link.onclick=async e=>{
  if(link.download)return
  e.preventDefault()
  if(busy)return
  busy=true;picker.inert=true;document.querySelector('#theme').disabled=true;link.setAttribute('aria-disabled','true')
  link.textContent='Preparing video…'
  try{
   const file=await encodeEdition(doc,label=>link.textContent=label,sizes[ratio],document.body.classList.contains('dark'))
   const url=URL.createObjectURL(file)
   link.href=url;link.download=(doc.name.replace(/[^\p{L}\p{N} _.-]/gu,'').slice(0,70)||'Foldout')+'-'+ratio.replace(':','x')+(file.type.includes('mp4')?'.mp4':'.webm')
   link.textContent='Save video'
   link.click()
  }catch(err){
   console.error(err)
   link.textContent='Retry video'
   link.title='Use an up-to-date browser with video recording enabled.'
  }finally{link.removeAttribute('aria-disabled');busy=false;picker.inert=false;document.querySelector('#theme').disabled=false}
 }
}
async function encodeEdition(doc,report,[width,height],dark){
 const canvas=document.createElement('canvas'),images=new Map()
 canvas.width=width;canvas.height=height
 const renderFrame=createBookScene(canvas,doc,i=>images.get(i))
 const starts=[0],fps=30,rest=42,turn=24
 for(let i=1;i<doc.pages.length;i+=2)starts.push(i)
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 const config={codec:'avc1.420028',width,height,bitrate:4800000,framerate:fps,latencyMode:'realtime',avc:{format:'avc'}}
 let encoder,mux,stream,rec,fail,frame=0
 const chunks=[]
 try{
  if(window.VideoEncoder&&await VideoEncoder.isConfigSupported(config).then(v=>v.supported).catch(()=>false)){
   try{
    if(!window.Mp4Muxer)await new Promise((ok,no)=>{
     const lib=document.createElement('script');lib.src='mp4-muxer.js';lib.onload=ok;lib.onerror=no;document.head.append(lib)
    })
    mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:'avc',width,height},fastStart:'in-memory'})
    encoder=new VideoEncoder({output:(part,meta)=>mux.addVideoChunk(part,meta),error:e=>fail=e})
    encoder.configure(config)
   }catch{encoder=null}
  }
  if(!encoder){
   stream=canvas.captureStream(fps)
   const mimeType=['video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
   rec=new MediaRecorder(stream,mimeType?{mimeType}:{})
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  }
  for(let k=0;k<starts.length;k++){
   const i=starts[k],end=Math.min(doc.pages.length,(starts[k+1]??doc.pages.length)+2)
   for(const j of images.keys())if(j<i)images.delete(j)
   for(let j=i;j<end;j++)if(!images.has(j)){
    const im=new Image();im.src=doc.pages[j];await im.decode();images.set(j,im)
   }
   report('Creating video · '+(k+1)+' / '+starts.length)
   const n=rest+(k===starts.length-1?0:turn)
   for(let f=0;f<n;f++){
    const start=performance.now()
    const t=Math.max(0,(f-rest+1)/(turn+1))
    // Hold the spread completely still between turns. CaptureStream needs a
    // fresh paint for each sample even while the underlying image is unchanged.
    if(!encoder||f===0||f>=rest)renderFrame(i,f<rest?i:starts[k+1],t*t*(3-2*t),0,false,dark)
    if(encoder){
     if(fail)throw fail
     const part=new VideoFrame(canvas,{timestamp:Math.round(frame*1e6/fps),duration:Math.round(1e6/fps)})
     encoder.encode(part,{keyFrame:f===0});part.close();frame++
     while(encoder.encodeQueueSize>4&&!fail)await wait(6)
     if(frame%8===0)await wait(1)
    }else{
     if(rec.state==='inactive')rec.start()
     await wait(Math.max(0,1000/fps-(performance.now()-start)))
    }
   }
  }
  if(encoder){
   await encoder.flush();mux.finalize()
   return new Blob([mux.target.buffer],{type:'video/mp4'})
  }
  await new Promise((ok,no)=>{rec.onstop=ok;rec.onerror=no;rec.stop()})
  return new Blob(chunks,{type:rec.mimeType})
 }finally{
  if(encoder&&encoder.state!=='closed')encoder.close()
  stream?.getTracks().forEach(track=>track.stop())
  images.clear()
 }
}
