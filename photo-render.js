// All edits are recipes applied to the original. The same pipeline handles previews and exports.
const PhotoRender=(()=>{
 const {abs,min,max,floor,round,cos,sin,PI,sqrt,pow}=Math
 const looks={
  Original:{},
  'Sunroll 200':{contrast:12,sat:7,warmth:12,fade:15,grain:24,split:45,highlights:-18},
  'Pocket flash':{light:9,contrast:24,highlights:18,shadows:-12,tint:-12,warmth:-9,vignette:54,grain:35},
  'Neon 800':{contrast:14,warmth:-31,tint:12,split:80,grain:38,vignette:28,fade:10},
  'Expired 100':{shadows:14,highlights:-17,sat:-21,tint:-18,fade:30,grain:34,leak:80},
  'Peach 160':{light:6,contrast:5,warmth:17,tint:13,sat:-16,fade:18,grain:13,highlights:-23,split:24},
  'Silver 400':{sat:-100,contrast:26,grain:46,fade:16,blacks:-6,vignette:26},
  Daylight:{contrast:9,sat:9,shadows:12,warmth:6},
  Espresso:{contrast:23,warmth:22,sat:-24,fade:10,vignette:16},
  'Blue hour':{warmth:-32,tint:8,contrast:17,fade:9,shadows:10,highlights:-13},
  '35 mm':{light:6,contrast:17,sat:-12,warmth:14,tint:6,fade:18,grain:26},
  'Quiet light':{light:11,warmth:14,sat:-24,fade:22,highlights:-12},
  Citrus:{contrast:17,sat:32,vibrance:28,warmth:18,tint:-8},
  Moss:{tint:-17,warmth:5,contrast:14,fade:12,sat:-22},
  'Rose wash':{warmth:14,tint:25,fade:18,light:8,sat:-4},
  'Night flash':{light:-7,contrast:26,sat:-12,highlights:13,warmth:-9,vignette:45},
  'Soft gray':{sat:-100,shadows:10,highlights:-10,fade:9},
  'Noir':{sat:-100,contrast:29,light:-7,vignette:24,grain:12},
  Sepia:{sat:-100,warmth:25,contrast:13,tint:5,fade:9},
  'High key':{sat:-100,light:26,contrast:25,highlights:26,shadows:11},
  'Silver grain':{sat:-100,contrast:18,fade:11,grain:43,light:3}
 }
 const ratios={'Original':0,'1:1':1,'4:5':.8,'3:2':1.5,'2:3':2/3,'16:9':16/9,'9:16':9/16,'4:3':4/3,'3:4':.75,'A portrait':5/7,'A landscape':7/5,'Free':-1}
 const effects=['Original','Halftone','Photocopy','Duotone','Pixelate','Posterize','Negative','Solarize','Channel shift','Dither']
 const frames=['Rectangle','Round','Oval','Arch','Diamond','Ticket','Instant','Heart']
 const neutral={light:0,exposure:0,contrast:0,sat:100,vibrance:0,tint:0,warmth:0,highlights:0,shadows:0,whites:0,blacks:0,
  split:0,leak:0,grain:0,vignette:0,fade:0,sharpness:0,blur:0}
 const crop={ratio:'Original',flipX:false,flipY:false,angle:0,straight:0,panX:50,panY:50,cropZoom:100,freeW:100,freeH:100}
 const defaults={...neutral,...crop,look:'Original',intensity:100,effect:'Original',dots:8,ink:'#1b181e',paper:'#f5f0e6',clear:false,
  levels:5,background:'Cut out',bgBlur:45,backColor:'#fef5dc',frame:'Rectangle',stroke:0,edgeColor:'#fffefa',shadow:0,shadowColor:'#1a1621',focus:'Whole photo'}
 function styleFor(saved){
  const style={...defaults}
  if(!saved)return style
  for(const [k,v] of Object.entries(defaults)){
   const x=saved[k]
   if(typeof v!==typeof x)continue
   if(typeof v==='number'&&(!Number.isFinite(x)||abs(x)>400))continue
   if(typeof v==='string'&&v.startsWith('#')&&!/^#[0-9a-f]{6}$/i.test(x))continue
   style[k]=x
  }
  if(!Object.hasOwn(looks,style.look))style.look='Original'
  if(!Object.hasOwn(ratios,style.ratio))style.ratio='Original'
  if(!effects.includes(style.effect))style.effect='Original'
  if(!frames.includes(style.frame))style.frame='Rectangle'
  if(![0,90,180,270].includes(style.angle))style.angle=0
  return style
 }
 const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
 function adjusted(style){
  const s={...style}
  for(const [k,v] of Object.entries(looks[s.look]||{}))s[k]+=v*s.intensity/100
  return s
 }
 function auto(source){
  const bins=new Uint32Array(256);let count=0,sum=0
  for(let j=0;j<source.length;j+=4){
   if(source[j+3]<80)continue
   const lum=round(source[j]*.299+source[j+1]*.587+source[j+2]*.114)
   bins[lum]++;count++;sum+=lum
  }
  if(!count)return {}
  const quantile=p=>{let total=0;for(let i=0;i<256;i++)if((total+=bins[i])>=count*p)return i;return 255}
  const hi=quantile(.97),lo=quantile(.03)
  return {light:clamp(round((126-sum/count)*.32),-24,28),contrast:clamp(round((248-hi+lo)*.15),4,24),
   shadows:clamp(round((76-lo)*.32),0,28),highlights:clamp(round((215-hi)*.45),-25,12),vibrance:18,sharpness:12}
 }
 function tone(source,w,h,style,mask=null,maskWidth=w,maskHeight=h){
  const s=adjusted(style),out=new ImageData(w,h),q=out.data,A=hex(s.ink),B=hex(s.paper)
  const size=max(1,s.dots*max(w,h)/1050),cs=cos(.37),sn=sin(.37),block=max(1,round(size))
  const co=(100+clamp(s.contrast,-90,100))/(100-clamp(s.contrast,-90,100)*.86),sa=max(0,s.sat/100)
  const expose=pow(2,s.exposure/50),levels=max(1,s.levels-1),color=['Photocopy','Duotone','Halftone','Dither'].includes(s.effect)
  const mix=clamp(s.fade/150),grain=s.grain,inked=s.clear&&color
  const shift=round(size),fx=s.effect,shade=s.vignette/100
  const order=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
  let seed=64371
  for(let y=0,p=0;y<h;y++){
   const maskRow=mask?floor(y*maskHeight/h)*maskWidth:0
   for(let x=0;x<w;x++,p++){
    const j=p*4,i=fx==='Pixelate'?4*(floor(y/block)*block*w+floor(x/block)*block):j
    const alpha=mask?mask[maskRow+floor(x*maskWidth/w)]/255:1
    const amount=mask&&s.focus==='Subject'?alpha:mask&&s.focus==='Background'?1-alpha:1
    const r=source[i],g=source[i+1],b=source[i+2],l=.299*r+.587*g+.114*b
    const t=l/255,inv=1-t
    let lum=(l*expose-128)*co+128+s.light*1.5
    lum+=s.highlights*t*t*.88+s.shadows*inv*inv*.88+s.whites*t**4*.83+s.blacks*inv**4*.83
    if(shade)lum*=1-shade*clamp(((x/w-.5)**2+(y/h-.5)**2)*2.6-.12)
    lum+=mix*(132-lum)
    if(grain){
     seed=(Math.imul(1664525,seed)+1013904223)>>>0
     lum+=(seed/4294967296-.5)*grain
    }
    const gain=(sa+s.vibrance*.01*(1-(max(r,g,b)-min(r,g,b))/255))*co*(1-mix)
    let R=lum+(r-l)*gain+s.warmth*.62+s.tint*.21,G=lum+(g-l)*gain-s.tint*.49,Bb=lum+(b-l)*gain-s.warmth*.62+s.tint*.22
    // Cool shadows, amber highlights and a soft edge exposure on the film.
    if(s.split){
     const k=s.split/100
     R+=k*(32*t*t-25*inv*inv);G+=k*9*inv;Bb+=k*(19*inv-38*t*t)
    }
    if(s.leak){
     const u=s.leak<0?1-x/w:x/w,v=y/h
     const flare=clamp(abs(s.leak)/100)*(Math.exp(-7*u-4*(v-.72)**2)+.48*Math.exp(-600*(u-.075)**2-8*(v-.18)**2))
     R+=(255-R)*flare;G+=(255-G)*flare**2*.74;Bb+=(255-Bb)*flare**3*.38
    }
    let a=source[j+3]
    if(color){
     let light=clamp(lum/255)
     if(fx==='Halftone'){
      const u=(x*cs+y*sn)/size,v=(y*cs-x*sn)/size
      light=clamp(.5+(sqrt((u-round(u))**2+(v-round(v))**2)-sqrt(1-light)*.63)*size*1.6)
     }else if(fx==='Photocopy')light=clamp((lum-121)/10)
     else if(fx==='Dither')light=light>(order[(floor(y/block)%4)*4+floor(x/block)%4]+.5)/16?1:0
     const k=inked?0:light
     R=A[0]+(B[0]-A[0])*k;G=A[1]+(B[1]-A[1])*k;Bb=A[2]+(B[2]-A[2])*k
     if(inked)a*=1-light*amount
    }else if(fx==='Posterize'){
     R=round(R*levels/255)*255/levels;G=round(G*levels/255)*255/levels;Bb=round(Bb*levels/255)*255/levels
    }else if(fx==='Negative'){R=255-R;G=255-G;Bb=255-Bb}
    else if(fx==='Solarize'){R=255-abs(R*2-255);G=255-abs(G*2-255);Bb=255-abs(Bb*2-255)}
    else if(fx==='Channel shift'){
     R+=source[j+min(w-1-x,shift)*4]-r;Bb+=source[j-min(x,shift)*4+2]-b
    }
    q[j]=source[j]+(R-source[j])*amount;q[j+1]=source[j+1]+(G-source[j+1])*amount;q[j+2]=source[j+2]+(Bb-source[j+2])*amount
    q[j+3]=a
   }
  }
  return out
 }
 // Separable box filter with clamped edges. Work in premultiplied alpha for cutouts.
 function blur(data,w,h,radius,passes=2){
  const r=max(1,round(radius)),a=new Float32Array(data.length),b=new Float32Array(a.length),k=1/(2*r+1)
  for(let i=0;i<a.length;i+=4){
   const alpha=data[i+3]/255
   a[i]=data[i]*alpha;a[i+1]=data[i+1]*alpha;a[i+2]=data[i+2]*alpha;a[i+3]=data[i+3]
  }
  function run(src,dst,outer,inner,stride,skip){
   for(let y=0;y<outer;y++){
    const start=y*skip
    let R=0,G=0,B=0,A=0
    for(let p=-r;p<=r;p++){
     const i=start+clamp(p,0,inner-1)*stride
     R+=src[i];G+=src[i+1];B+=src[i+2];A+=src[i+3]
    }
    for(let x=0,j=start;x<inner;x++,j+=stride){
     dst[j]=R*k;dst[j+1]=G*k;dst[j+2]=B*k;dst[j+3]=A*k
     const f=start+max(0,x-r)*stride,t=start+min(inner-1,x+r+1)*stride
     R+=src[t]-src[f];G+=src[t+1]-src[f+1];B+=src[t+2]-src[f+2];A+=src[t+3]-src[f+3]
    }
   }
  }
  for(let i=0;i<passes;i++){run(a,b,h,w,4,w*4);run(b,a,w,h,w*4,4)}
  for(let i=0;i<a.length;i+=4){
   const u=a[i+3]>.01?255/a[i+3]:0
   a[i]*=u;a[i+1]*=u;a[i+2]*=u
  }
  return a
 }
 function process(source,w,h,style,mask,W,H,cut=false){
  const cv=StudioUI.preview(w,h),ctx=cv.getContext('2d')
  const out=tone(source,w,h,style,mask,W,H),q=out.data
  const {background,sharpness,focus}=style,side=max(w,h)
  const color=hex(style.backColor),flat=mask&&background==='Solid color',mono=mask&&background==='Color pop'
  const sharp=sharpness?blur(q,w,h,side*.0011,1):null,amount=sharpness*.025
  const soft=style.blur?blur(q,w,h,style.blur*.00023*side):null
  const backdrop=mask&&background==='Background blur'&&style.bgBlur?blur(q,w,h,side*.00034*style.bgBlur):null
  if(mask||sharp||soft){
   for(let y=0,p=0;y<h;y++){
    const row=mask?floor(y*H/h)*W:0
    for(let x=0;x<w;x++,p++){
     const j=4*p,a=mask?mask[row+floor(x*W/w)]/255:1
     const lum=mono?.299*q[j]+.587*q[j+1]+.114*q[j+2]:0
     const region=mask&&focus==='Subject'?a:mask&&focus==='Background'?1-a:1
     for(let i=0;i<3;i++){
      const k=j+i
      let v=q[k]
      if(sharp)v+=(v-sharp[k])*amount*region
      if(soft)v+=(soft[k]-v)*region
      if(backdrop||mono||flat)v=v*a+(1-a)*(backdrop?backdrop[k]:mono?lum:color[i])
      q[k]=v
     }
     if(soft)q[j+3]+=(soft[j+3]-q[j+3])*region
     if(mask&&(background==='Cut out'||cut))q[j+3]*=a
    }
   }
  }
  ctx.putImageData(out,0,0)
  return cv
 }
 function geometry(w,h,s){
  const swap=s.angle===90||s.angle===270,W=swap?h:w,H=swap?w:h
  const t=s.straight*PI/180,co=abs(cos(t)),sn=abs(sin(t)),free=s.ratio==='Free'
  const R=ratios[s.ratio]||W/H
  let a=free?W*s.freeW/100:min(W,H*R),b=free?H*s.freeH/100:a/R
  const shrink=min(1,W/(a*co+b*sn),H/(b*co+a*sn))*100/clamp(s.cropZoom,100,400)
  a=max(1,round(a*shrink));b=max(1,round(b*shrink))
  const dx=max(0,W-a*co-b*sn),dy=max(0,H-b*co-a*sn)
  return {a,b,W,H,t,dx,dy,x:dx*(s.panX/100-.5),y:dy*(s.panY/100-.5)}
 }
 function frame(ctx,name,w,h){
  ctx.beginPath()
  switch(name){
   case 'Round':ctx.roundRect(0,0,w,h,min(w,h)*.15);break
   case 'Oval':ctx.ellipse(w/2,h/2,w/2,h/2,0,0,PI*2);break
   case 'Arch':ctx.moveTo(0,h);ctx.ellipse(w/2,min(w/2,h*.6),w/2,min(w/2,h*.6),0,PI,2*PI);ctx.lineTo(w,h);break
   case 'Diamond':ctx.moveTo(w/2,0);ctx.lineTo(w,h/2);ctx.lineTo(w/2,h);ctx.lineTo(0,h/2);break
   case 'Ticket':{
    const r=min(w,h)*.08
    ctx.moveTo(0,0);ctx.lineTo(w,0);ctx.arc(w,h*.52,r,-PI/2,PI/2,true);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.arc(0,h*.52,r,PI/2,-PI/2,true);break
   }
   case 'Heart':
    ctx.moveTo(w*.5,h);ctx.bezierCurveTo(w*.44,h*.89,0,h*.62,0,h*.28)
    ctx.bezierCurveTo(0,-h*.05,w*.36,-h*.1,w*.5,h*.18)
    ctx.bezierCurveTo(w*.64,-h*.1,w,-h*.05,w,h*.28);ctx.bezierCurveTo(w,h*.62,w*.56,h*.89,w*.5,h);break
   default:ctx.rect(0,0,w,h)
  }
  ctx.closePath()
 }
 function compose(input,s,canvas,grid=false){
  const {a,b,t,x,y}=geometry(input.width,input.height,s)
  const pad=round(min(a,b)*(.0009*s.stroke+.0016*s.shadow)),instant=s.frame==='Instant',paper=instant?round(min(a,b)*.06):0
  const box=StudioUI.preview(a,b),c=box.getContext('2d')
  frame(c,s.frame,a,b);c.clip()
  c.translate(a/2,b/2);c.rotate(t);c.translate(-x,-y);c.scale(s.flipX?-1:1,s.flipY?-1:1);c.rotate(s.angle*PI/180)
  c.drawImage(input,-input.width/2,-input.height/2)
  canvas.width=a+2*(pad+paper);canvas.height=b+2*pad+4*paper
  const ctx=canvas.getContext('2d')
  ctx.save();ctx.translate(pad+paper,pad+paper)
  if(s.shadow){
   ctx.shadowColor=s.shadowColor+'a8';ctx.shadowBlur=min(a,b)*s.shadow*.00078
   ctx.shadowOffsetX=min(a,b)*s.shadow*.00038;ctx.shadowOffsetY=min(a,b)*s.shadow*.00063
  }
  if(instant){ctx.fillStyle=s.edgeColor;ctx.fillRect(-paper,-paper,a+2*paper,b+4*paper)}
  else if(s.stroke){
   const stroke=min(a,b)*s.stroke*.0009,outline=StudioUI.preview(a+pad*2,b+pad*2),cc=outline.getContext('2d')
   for(let i=0;i<24;i++)cc.drawImage(box,pad+cos(i*PI/12)*stroke,pad+sin(i*PI/12)*stroke)
   cc.globalCompositeOperation='source-in';cc.fillStyle=s.edgeColor;cc.fillRect(0,0,outline.width,outline.height)
   ctx.drawImage(outline,-pad,-pad)
  }else if(s.shadow)ctx.drawImage(box,0,0)
  ctx.shadowColor='transparent'
  ctx.drawImage(box,0,0)
  if(grid){
   ctx.lineWidth=max(.75,max(a,b)/700);ctx.strokeStyle='#ffffffbf';ctx.shadowColor='#0004';ctx.shadowBlur=3
   for(let i=1;i<3;i++){
    ctx.beginPath();ctx.moveTo(a*i/3,0);ctx.lineTo(a*i/3,b);ctx.moveTo(0,b*i/3);ctx.lineTo(a,b*i/3);ctx.stroke()
   }
  }
  ctx.restore()
  return canvas
 }
 function isDefault(s){
  return Object.entries(defaults).every(([k,v])=>s[k]===v)
 }
 return {looks,ratios,frames,effects,defaults,neutral,crop,styleFor,auto,tone,process,compose,geometry,isDefault}
})()
