import * as ort from './ort.wasm.min.mjs'
ort.env.wasm.numThreads=1
ort.env.wasm.wasmPaths=new URL('./',import.meta.url).href
ort.env.logLevel='error'
const clamp=x=>Math.max(0,Math.min(1,x))

// Refine upsampled mask edges with local luminance. Column sums keep the
// box-filter passes linear in image size without full-frame integral images.
function guide(gray,alpha,w,h,r){
 const n=w*h,a=new Float32Array(n),b=new Float32Array(n)
 function boxes(fit){
  const sums=new Float64Array(w*4)
  function addRow(y,sign){
   if(y<0||y>=h)return
   for(let i=y*w,k=0;k<w*4;k+=4,i++){
    if(fit){
     const x=gray[i],p=alpha[i]
     sums[k]+=sign*x;sums[k+1]+=sign*p;sums[k+2]+=sign*x*x;sums[k+3]+=sign*x*p
    }else{sums[k]+=sign*a[i];sums[k+1]+=sign*b[i]}
   }
  }
  for(let y=0;y<r;y++)addRow(y,1)
  for(let y=0;y<h;y++){
   addRow(y+r,1);addRow(y-r-1,-1)
   const rows=Math.min(y+r+1,h)-Math.max(0,y-r)
   let l=0,m=0,ll=0,lm=0
   for(let x=-r;x<w;x++){
    const start=(x-r-1)*4,end=(x+r)*4
    if(end<4*w){l+=sums[end];m+=sums[end+1];ll+=sums[end+2];lm+=sums[end+3]}
    if(start>=0){l-=sums[start];m-=sums[start+1];ll-=sums[start+2];lm-=sums[start+3]}
    if(x<0)continue
    const i=y*w+x,area=rows*(Math.min(x+r+1,w)-Math.max(x-r,0))
    if(fit){
     a[i]=(lm-l*m/area)/(ll-l*l/area+110*area)
     b[i]=(m-a[i]*l)/area
    }else{
     const v=(l*gray[i]+m)/area
     alpha[i]=clamp(.26*alpha[i]+.74*v)
    }
   }
  }
 }
 boxes(true);boxes(false)
}

self.onmessage=async({data:{model,pixels,gray,w,h,W,H}})=>{
 try{
  const portrait=model==='modnet'
  const response=await fetch(new URL(portrait?'modnet.onnx':'u2netp.onnx',import.meta.url),{cache:'force-cache'})
  if(!response.ok)throw Error('download')
  const weights=new Uint8Array(await response.arrayBuffer())
  postMessage({stage:portrait?'Separating hair and clothing…':'Finding the main subject…'})
  const session=await ort.InferenceSession.create(weights,{executionProviders:['wasm'],graphOptimizationLevel:'all'})
  const size=w*h,input=new Float32Array(3*size)
  let peak=255
  if(!portrait){
   peak=1
   for(let i=0;i<pixels.length;i+=4)peak=Math.max(peak,pixels[i],pixels[i+1],pixels[i+2])
  }
  const mean=portrait?[.5,.5,.5]:[.485,.456,.406],sd=portrait?[.5,.5,.5]:[.229,.224,.225]
  for(let i=0;i<size;i++)for(let k=0;k<3;k++)input[k*size+i]=(pixels[i*4+k]/peak-mean[k])/sd[k]
  const first=session.outputNames[0]
  const out=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',input,[1,3,h,w])},[first])
  const map=out[first].data
  if(map.length!==size)throw Error('size')
  postMessage({stage:'Refining edges…'})
  let lo=1,hi=0
  for(const v of map){lo=Math.min(lo,v);hi=Math.max(hi,v)}
  if(!Number.isFinite(hi)||hi-lo<.1||hi<.3)throw Error('uncertain')
  const mask=new Float32Array(W*H)
  for(let y=0;y<H;y++){
   const fy=Math.max(0,(y+.5)*h/H-.5),y0=Math.floor(fy),dy=fy-y0,t=y0*w,b=Math.min(y0+1,h-1)*w
   for(let x=0;x<W;x++){
    const fx=Math.max(0,(x+.5)*w/W-.5),left=Math.floor(fx),right=Math.min(left+1,w-1),dx=fx-left
    const v=(map[t+left]*(1-dx)+map[t+right]*dx)*(1-dy)+(map[b+left]*(1-dx)+map[b+right]*dx)*dy
    mask[y*W+x]=portrait?clamp(v):clamp((v-lo)/(hi-lo))
   }
  }
  guide(gray,mask,W,H,Math.min(10,Math.max(1,Math.round(1.7*Math.max(W/w,H/h)))))
  const alpha=new Uint8Array(mask.length)
  let fg=0,bg=0
  for(let i=0;i<alpha.length;i++){
   const v=clamp(portrait?(mask[i]-.025)/.95:(mask[i]-.15)/.7)
   if(v>.5)fg++
   if(v<.25)bg++
   alpha[i]=Math.round(255*v)
  }
  if(fg<alpha.length*.002||bg<alpha.length*.002)throw Error('uncertain')
  postMessage({alpha},[alpha.buffer])
 }catch(err){
  console.error('Foldout cutout:',err.message)
  postMessage({error:err.message==='uncertain'?'No clear subject found. Try the other mode or use the wand.':'Could not load the detector. Check your connection and try again. The manual tools are still available.'})
 }
}
