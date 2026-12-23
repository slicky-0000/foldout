/* Geometry in page widths. Project each strip of paper through the same camera. */
function createBookScene(canvas,doc,source){
 const layer=document.createElement("canvas"),ctx=layer.getContext("2d")
 const screen=canvas.getContext('2d',{alpha:false}),bg=document.createElement('canvas')
 const shadow=document.createElement('canvas')
 shadow.width=shadow.height=512
 const pen=shadow.getContext('2d')
 for(const [blur,alpha] of [[35,.28],[10,.22]]){
  pen.shadowBlur=blur;pen.shadowColor='rgba(13,18,40,'+alpha+')';pen.shadowOffsetX=512
  pen.fillRect(-430,86,348,340)
 }
 let theme
 function studio(w,h,dark){
  if(theme===dark&&bg.width===w&&bg.height===h)return
  theme=dark;bg.width=layer.width=w;bg.height=layer.height=h
  const c=bg.getContext('2d'),g=c.createLinearGradient(0,0,w,h)
  const colors=dark?['#111522','#343d56','#232839','#111520','#292e40']:['#d5dcec','#fafaff','#e7e9f1','#c4ccdf','#f6f2ee']
  colors.forEach((v,i)=>g.addColorStop(i/4,v))
  c.fillStyle=g;c.fillRect(0,0,w,h)
  const light=c.createLinearGradient(0,0,w,h*.48)
  ;[0,.06,.17,.24,.26,.39,.62,.72,.86,1].forEach((v,i)=>light.addColorStop(v,'rgba(255,255,255,'+[0,.02,.55,.08,.32,.04,.01,.26,0,.1][i]*(dark?.16:1)+')'))
  c.fillStyle=light;c.fillRect(0,0,w,h)
  const pixels=c.getImageData(0,0,w,h),a=pixels.data
  for(let i=0;i<a.length;i+=4){const grain=(Math.random()-.5)*7;a[i]+=grain;a[i+1]+=grain;a[i+2]+=grain}
  c.putImageData(pixels,0,0)
 }
 return function draw(i,j,t,time,single=false,dark=false,tilt=0){
  const W=canvas.width,H=canvas.height,N=doc.pages.length,pi=Math.PI
  studio(W,H,dark);screen.drawImage(bg,0,0);ctx.clearRect(0,0,W,H)
  const left=n=>n===0?-1:n,right=n=>n===0?0:n+1<N?n+1:-1
  const offset=n=>n===0?-.5:right(n)<0?.5:0
  const mix=(a,b,f)=>a+(b-a)*f,dir=j>i?1:-1,lift=Math.sin(pi*t)
  // Hold the camera still. Recenter only as a cover opens or closes.
  const shift=single?-.5:mix(offset(i),offset(j),t*t*(3-2*t))
  const ratio=doc.landscape?5/7:1.4
  const usable=canvas.isConnected?Math.min(H*.77,H*(1-(canvas.clientHeight<=510?102:154)/canvas.clientHeight)):H*.79
  const size=single?Math.min(W*.9,usable/ratio):Math.min(W*.456,usable/(ratio+.09))
  const yaw=single?0:.045,pitch=single?0:.068
  const sy=Math.sin(yaw),cy=Math.cos(yaw)
  function project(u,z){
   const depth=(u+shift)*sy+z*cy,s=5.8/(5.8-depth)
   const y=-depth*size*Math.sin(pitch)*s,h=ratio*size*s*Math.cos(pitch)
   return {x:Math.round(((u+shift)*cy-z*sy)*s*size),y:y-h/2,h}
  }
  const cx=Math.round(W/2),cy0=Math.round(H/2)
  ctx.save();ctx.translate(cx,cy0)
  screen.save()
  screen.translate(cx,cy0)
  // Integrate the tangent of an inextensible leaf. The spine leads the
  // free edge and the curl relaxes into the gutter at either end.
  const curl=2.45*lift,start=pi*t+curl*.55
  const tip=curl>.0001?(Math.sin(start)-Math.sin(start-curl))/curl:Math.cos(pi*t)
  const rise=curl>.0001?(Math.cos(start-curl)-Math.cos(start))/curl:0
  const a=dir>0?i:j,b=dir>0?j:i
  const movingEdge=i===j?0:dir*tip
  const L=single?0:left(a)<0?Math.min(0,movingEdge):-1
  const R=single?1:right(b)<0?Math.max(0,movingEdge):1
  const x=project(L,0).x,w=project(R,0).x-x,h=size*ratio
  screen.drawImage(shadow,x-.21*w,-h*.73+size*.029,w*1.42,h*1.46)
  function sheet(side,front,back,turn){
   if(front<0&&back<0)return
   const A=source(front),B=turn?source(back):A
   const steps=single?1:turn?128:64
   let u=0,z=0,p=project(0,0)
   for(let k=0;k<steps;k++){
    const v=(k+.5)/steps,angle=turn?start-curl*v:0
    u+=side*Math.cos(angle)/steps
    const bend=.37*Math.exp(-v*8)-.05*v
    z+=single?0:turn?(Math.sin(angle)+(1-lift)*bend)/steps:bend/steps
    const q=project(u,z),dx=q.x-p.x
    if(dx){
     const img=dx*side>0?A:B,x=Math.min(p.x,q.x),w=Math.abs(dx),h=(p.h+q.h)/2,y=(p.y+q.y)/2
     if(!single){
      ctx.fillStyle='#acaeb9';ctx.fillRect(x,y+size*.013,w,h)
      ctx.fillStyle='#eeedf0';ctx.fillRect(x,y+size*.009,w,h)
      ctx.fillStyle='#cac9cf';ctx.fillRect(x,y+size*.005,w,h)
     }
     if(img?.naturalWidth){
      const sw=img.naturalWidth/steps
      ctx.drawImage(img,(dx>0?k:steps-1-k)*sw,0,sw,img.naturalHeight,x,y,w,h)
     }else{ctx.fillStyle='#fff';ctx.fillRect(x,y,w,h)}
     if(!single){
      const gutter=.23*Math.exp(-v*30)-.055*Math.exp(-((v-.08)**2)*380)+.025*v
      // The shadow travels across the underlying page with the free edge.
      const edge=side*(dir*tip+.36*rise)
      const cast=.34*lift/(1+Math.exp((v-edge)/(.03+.095*rise)))
      const glint=.19*Math.exp(-((Math.cos(angle+side*yaw)-.52)**2)*23)
      const shade=turn?gutter*(1-lift)+lift*(.42*Math.sin(angle+side*yaw)**2-glint):
       gutter+cast+.12*lift*Math.exp(-v*4)
      ctx.fillStyle=shade>0?'rgba(18,16,32,'+shade+')':'rgba(255,255,255,'+(-shade)+')'
      ctx.fillRect(x,y,w,h)
     }
    }
    p=q
   }
  }
  if(single)sheet(1,i,i,false)
  else{
   sheet(-1,left(a),left(a),false);sheet(1,right(b),right(b),false)
   if(i!==j)sheet(dir,dir>0?right(a):left(b),dir>0?left(b):right(a),true)
  }
  ctx.restore()
  screen.drawImage(layer,-cx,-cy0);screen.restore()
 }
}
