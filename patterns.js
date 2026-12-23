// Original Foldout drawing recipes. Canvas and SVG share the very same paths.
const PatternArt=(()=>{
 const tau=2*Math.PI,{sin,cos,abs,round,floor,sqrt,hypot,pow}=Math
 const defs=[
 // key, name, family, repetitions (initial, min, max), control, intensity, stroke
 ['halo','Echo bloom','Radial',30,6,64,'Petal length',64,1.6],
 ['ribbon','Velvet wave','Flow',27,5,55,'Wave height',64,2.3],
 ['loom','Patchwork','Tiles',6,2,14,'Solid tiles',45,2.5],
 ['globe','Night globe','Depth',14,5,32,'Axis tilt',42,1.6],
 ['topo','Tide pool','Organic',24,5,44,'Ripple',75,1.8],
 ['fold','Paper fan','Folds',18,5,50,'Fold depth',58,2],
 ['veil','Afterimage','Optical',27,5,55,'Separation',40,2.6],
 ['static','Half signal','Noise',28,6,54,'Dot gain',67,1.8],
 ['iris','Iris wheel','Radial',36,9,80,'Aperture',38,2],
 ['sun','Daybreak','Radial',62,8,96,'Ray length',71,3.6],
 ['spiro','Loop lace','Radial',11,3,32,'Curl',62,1.7],
 ['brook','River bed','Flow',23,5,50,'Curvature',56,2.3],
 ['staff','Sound check','Flow',46,8,100,'Amplitude',83,4],
 ['stream','Wind tunnel','Flow',15,5,30,'Swirl',60,2.4],
 ['trails','Metro turn','Tiles',5,2,11,'Parallel tracks',55,2.2],
 ['stairs','Offset steps','Tiles',5,2,12,'Step size',79,2.4],
 ['stitch','Over and under','Tiles',7,2,15,'Threads',46,2.7],
 ['blocks','Rooftops','Depth',6,2,12,'Tower height',60,1.7],
 ['tunnel','Passage','Depth',21,4,46,'Vanishing point',64,1.9],
 ['rings','Gravity stack','Depth',20,6,44,'Lean',50,1.9],
 ['garden','Field study','Organic',9,3,18,'Leaf width',58,1.7],
 ['flock','Seed head','Organic',19,4,28,'Seed size',56,2],
 ['reef','Coral print','Organic',7,3,11,'Spread',52,2.4],
 ['pleats','Concertina','Folds',12,3,31,'Pleat angle',64,1.4],
 ['kite','Kite strings','Folds',22,3,55,'Bend',66,1.6],
 ['paper','Cut paper','Folds',11,3,28,'Slant',60,2.5],
 ['lens','Soft glass','Optical',19,5,45,'Magnification',62,1.9],
 ['warp','Checker melt','Optical',12,4,26,'Warp',60,1.9],
 ['braid','Twisted rail','Optical',42,9,90,'Twists',56,1.7],
 ['rain','Night bus','Noise',18,4,38,'Streak length',43,2.8],
 ['cloud','Ink cloud','Noise',26,7,54,'Scatter',60,1.8],
 ['glitch','Tape glitch','Noise',47,7,90,'Displacement',60,2.7],
 ['eddy','Gravity mesh','Motion',20,6,36,'Pull',72,1.5],
 ['atlas','Orbital atlas','Motion',5,2,9,'Tilt',80,1.35],
 ['pivot','Compass tiles','Motion',14,4,28,'Twist',56,1.6],
 ['tremor','Ripple dots','Motion',30,8,48,'Wave size',75,2],
 ['silk','Silk current','Motion',32,6,54,'Lift',74,1.7],
 ['nova','Solar flare','Motion',84,12,150,'Ray length',71,2.4],
 ['stack','Prism tunnel','Motion',32,6,60,'Spiral',48,1.6],
 ['petals','Tidal bloom','Motion',17,4,32,'Petal depth',66,1.6]
 ]
 const all=defs.map(([id,name,family,n,min,max,label,amount,weight])=>({id,name,family,n,min,max,label,amount,weight}))
 const byId=new Map(all.map(d=>[d.id,d]))
 const palettes=[
 ['#25223b','#ff5326','#fff2d8'],['#1929ae','#7189ff','#f5f4ed'],['#e7ff5a','#fffdee','#202421'],
 ['#8b1837','#de5139','#ffcbde'],['#00694c','#307a95','#e5f1cc'],['#ff5b25','#f7ba21','#271c2a'],
 ['#191817','#191817','#fffdf9'],['#f6e8d3','#e08094','#6b1028']
 ]
 function defaults(id,index=0){
  const {name,n,amount,weight}=byId.get(id)
  const [color,accent,paper]=palettes[index%palettes.length]
  const motion=byId.get(id).family==='Motion'?{focusX:50,focusY:50,frame:0}:{}
  return {kind:'Element',name,color,pattern:{id,n,amount,weight,seed:17,accent,paper,opaque:false,...motion}}
 }
 function valid(o){
  const p=o.pattern,d=byId.get(p?.id)
  return o.kind==='Element'&&!!d&&Number.isInteger(p.n)&&p.n>=d.min&&p.n<=d.max&&
   Number.isFinite(p.weight)&&p.weight>=.4&&p.weight<=10&&Number.isFinite(p.amount)&&p.amount>=0&&p.amount<=100&&
   (d.family!=='Motion'||[p.focusX,p.focusY,p.frame].every(x=>Number.isFinite(x)&&x>=0&&x<=100))&&
   Number.isInteger(p.seed)&&p.seed>=1&&p.seed<=9999&&[p.paper,p.accent,o.color].every(s=>/^#[a-f0-9]{6}$/i.test(s))
 }
 const cache=new Map()
 function geometry(p){
  const {id,n,amount,seed}=p,moving=byId.get(id).family==='Motion'
  const key=[id,n,amount,seed,...(moving?[p.focusX,p.focusY,p.frame]:[])].join('/')
  if(cache.has(key))return cache.get(key)
  let state=seed*7919
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const phase=random()*tau,a=amount/100,step=400/n
  // Batch by ink and fill. Rounding keeps exported geometry small.
  const paths=['','','',''],point=(x,y)=>round(x*100)/100+' '+round(y*100)/100
  const line=(i,...pts)=>paths[i]+='M'+pts.map(v=>point(...v)).join('L')+(i>=2?'Z':'')
  const polar=(t,r,x=200,y=200)=>[x+r*cos(t),y+r*sin(t)]
  const trace=(i,count,fn)=>{
   for(let k=0;k<=count;k++)paths[i]+=(k?'L':'M')+point(...fn(k/count))
   if(i>=2)paths[i]+='Z'
  }
  const ellipse=(i,x,y,rx,ry=rx,rot=0)=>{
   if(rx<=0||ry<=0)return
   const u=rx*cos(rot),v=rx*sin(rot),start=point(x-u,y-v),arc='A'+point(rx,ry)+' '+round(rot*180/Math.PI)+' 0 1 '
   paths[i]+='M'+start+arc+point(x+u,y+v)+arc+start+'Z'
  }
  function cells(fn){
   for(let j=0;j<n;j++)for(let i=0;i<n;i++)fn(i*step,j*step,i,j)
  }
  const cx=4*p.focusX,cy=4*p.focusY,time=phase+tau*p.frame/100
  switch(id){
   case 'eddy':
    for(let j=0;j<2;j++)for(let i=0;i<n;i++)trace(j,88,t=>{
     const x=(j?400*t:(i+.5)*step)-cx,y=(j?(i+.5)*step:400*t)-cy
     const r=hypot(x,y),f=Math.exp(-r*r/22500),angle=Math.atan2(y,x)+a*f*(1.75+1.2*sin(time-r/51))
     return polar(angle,r*(1-.7*a*f),cx,cy)
    });break
   case 'atlas':case 'pivot':case 'tremor':
    cells((x,y,i,j)=>{
     x+=step/2;y+=step/2
     const dx=x-cx,dy=y-cy,r=hypot(dx,dy),wave=sin(r/41-time),spin=Math.atan2(dy,dx)+wave*a
     if(id==='atlas'){
      const radius=step*.45,tilt=.56+.41*a*wave
      for(let k=1;k<=6;k++)ellipse(k===6?1:0,x,y,radius*k/6,radius*tilt,spin)
     }else if(id==='pivot'){
      const corners=Array.from({length:4},(_,k)=>polar(spin+k*tau/4,step*.44,x,y))
      line(2+(i+j)%2,corners[0],corners[1],corners[2])
      line(0,corners[2],corners[3],corners[0])
     }else{
      const z=sin(r/(8+21*a)-time+cos(dx/54))
      ellipse(z>0?3:2,x,y,step*(.26+.21*z))
     }
    });break
   case 'silk':
    for(let i=0;i<n;i++)trace(i%4?0:1,92,t=>{
     const x=400*t,y=(i+.5)*step,r=hypot(x-cx,y-cy)
     return [x,y+a*98*Math.exp(-r*r/24000)*cos(time-r/45+3*t)]
    });break
   case 'nova':
    for(let i=0;i<n;i++){
     const u=i*tau/n,v=time+u*5,base=53+26*cos(v)
     line(i%4?0:1,polar(u,base,cx,cy),polar(u+.11*sin(v),base+10+a*(52+82*random()),cx,cy))
    }break
   case 'stack':
    for(let i=0;i<n;i++){
     const q=(i+.5)/n,t=tau/8+q*a*(3+2*cos(time))
     const corners=Array.from({length:4},(_,k)=>polar(t+k*tau/4,284*(1-q),200+(cx-200)*q,200+(cy-200)*q))
     line(i%5?0:1,...corners,corners[0])
    }break
   case 'petals':
    for(let i=1;i<=n;i++)trace(i%3?0:1,144,t=>{
     const u=t*tau,q=i/n
     return polar(u,q*(142+48*a*sin(7*u+time+q*4)+14*cos(3*u-time)),cx,cy)
    });break
   case 'halo':
    for(let i=0;i<n;i++){
     const angle=tau*i/n+phase,[x,y]=polar(angle,109-52*a)
     ellipse(i%5===0?1:0,x,y,74+52*a,15+42*(1-a),angle+.46*a)
    }break
   case 'ribbon':case 'brook':
    for(let i=0;i<n;i++)trace(i%6===0?1:0,125,t=>{
     const b=i/(n-1)
     if(id==='ribbon')return [400*t,52+296*b+(12+66*a)*sin(8*t+b*3+phase)*sin(t*Math.PI)]
     return [400*t,20+360*b+(15+70*a)*sin(11*t+phase)*sin(Math.PI*b)+22*cos(15*b-8*t+phase)]
    });break
   case 'loom':
    cells((x,y,i,j)=>{
     const s=step,k=random()<.5?1:-1,x0=k===1?x:x+s,col=(i+j)%2
     if(random()<a)trace(2+col,25,t=>t===0?[x0,y]:[x0+k*s*cos((t*25-1)*tau/96),y+s*sin((t*25-1)*tau/96)])
     else for(let m=1;m<=5;m++)trace(col,16,t=>[x0+k*s*m/5*cos(t*tau/4),y+s*m/5*sin(t*tau/4)])
    });break
   case 'globe':{
    const theta=a*2-1,spin=phase*.5
    const rot=(x,y)=>[200+x*cos(spin)-y*sin(spin),200+y*cos(spin)+x*sin(spin)]
    for(let i=1;i<n;i++){
     const u=i*Math.PI/n
     trace(0,100,t=>rot(184*sin(u)*cos(t*tau),184*(cos(u)*cos(theta)+sin(u)*sin(t*tau)*sin(theta))))
     trace(1,100,t=>rot(184*cos(u)*sin(t*tau),184*(cos(t*tau)*cos(theta)+sin(t*tau)*sin(u)*sin(theta))))
    }
    ellipse(0,200,200,184);break
   }
   case 'topo':
    for(let i=1;i<=n;i++)trace(i%6?0:1,180,t=>{
     const b=i/n,w=t*tau
     return polar(w,b*(151+a*(24*sin(3*w+b*2+phase)+16*cos(5*w+b*2)+9*sin(9*w+phase))),200+33*(1-b)*cos(phase),200+27*(1-b)*sin(phase))
    });break
   case 'fold':case 'iris':case 'sun':
    for(let i=0;i<n;i++){
     const t=phase+i*tau/n,k=tau/n
     if(id==='fold'){
      const P=polar(t,186),Q=polar(t+k/2,186-95*a),O=polar(t+.6*a,26+28*a)
      line(2,P,Q,O);line(3,Q,polar(t+k,186),O)
     }else if(id==='iris'){
      const r=18+110*a
      line(2+i%2,polar(t,r),polar(t+.65,188),polar(t+.65+k*.62,188),polar(t+.45*k,r))
     }else line(i%5===0?1:0,polar(t,136-a*95),polar(t,143+45*random()))
    }break
   case 'spiro':
    for(let i=0;i<4;i++)trace(i%2,n*64,t=>{
     const u=t*tau,r=78*a+12-i*3,b=186-r-i*5
     return polar(u*n+phase+i*.12,r,...polar(u,b))
    });break
   case 'staff':
    for(let i=0;i<n;i++){
     const t=(i+.5)/n,h=10+164*a*(.25+.75*abs(sin(t*10+phase)))*(.3+.7*random())
     line(h>78?1:0,[t*400,200-h],[t*400,200+h])
    }break
   case 'stream':
    cells((x,y,i,j)=>{
     const u=x+step/2,v=y+step/2,t=phase+.5*sin(y/70)+a*3.3*sin(x/90+y/130)
     line((i+j)%4?0:1,polar(t,.42*step,u,v),polar(t,-.42*step,u,v))
    });break
   case 'trails':
    cells((x,y)=>{
     const flip=random()<.5,l=round(1+a*6)
     for(let k=0;k<l;k++)for(let s=0;s<2;s++)trace(s,24,t=>{
      const r=step*(.5+((k+.5)/l-.5)*.69)
      const u=s?step-r*cos(t*tau/4):r*cos(t*tau/4)
      return [x+(flip?step-u:u),y+(s?step-r*sin(t*tau/4):r*sin(t*tau/4))]
     })
    });break
   case 'stairs':
    cells((x,y,i,j)=>{
     const s=step*(.45+.55*a)/4,l=random()<.5
     for(let k=0;k<4;k++){
      const X=x+s*k,Y=y+(l?k:3-k)*s
      line(2+(i+j)%2,[X,Y],[X+s,Y],[X+s,y+step],[X,y+step])
     }
    });break
   case 'stitch':
    cells((x,y,i,j)=>{
     const r=round(2+a*5)
     for(let k=0;k<r;k++){
      const z=step*(k+.5)/r,s=step*.07
      if((i+j+round(phase))%2)line(0,[x+z,y+s],[x+z,y+step-s])
      else line(1,[x+s,y+z],[x+step-s,y+z])
     }
    });break
   case 'blocks':{
    const u=171/n,v=u*.52
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
     const x=200+(i-j)*u*1.1,h=5+(100*a+5)*random(),y=153+(i+j)*v*1.1-h
     const A=[x-u,y],B=[x,y+v],C=[x+u,y]
     line(0,A,[x,y-v],C,B,A)
     line(2,A,B,[x,y+v+h*.74],[x-u,y+h*.74])
     line(1,B,C,[x+u,y+h*.74],[x,y+v+h*.74],B)
    }break
   }
   case 'tunnel':{
    const X=40+a*320,Y=200+145*sin(phase)
    for(let i=0;i<n;i++){
     const m=pow(1-i/n,1.85)
     const x=X*(1-m),y=Y*(1-m),s=400*m
     line(i%4?0:1,[x,y],[x+s,y],[x+s,y+s],[x,y+s],[x,y])
    }
    for(const x of [0,400])for(const y of [0,400])line(0,[x,y],[X,Y]);break
   }
   case 'rings':
    for(let i=0;i<n;i++){
     const b=i/(n-1)
     ellipse(i<n/2?0:1,200+(b-.5)*a*140,51+b*298,109+40*sin(b*8+phase),30+15*sin(b*6))
    }break
   case 'garden':
    for(let i=0;i<n;i++){
     const x=32+i*336/(n-1),y=28+165*random(),k=12*cos(phase+i*.79)
     const stalk=t=>[x+k*sin(t*4),y+(394-y)*t]
     trace(0,32,stalk)
     for(let j=1;j<=6;j++){
      const [X,Y]=stalk(j/7),t=j%2?-.86:-2.28,l=14+8*random()
      ellipse(j%3===0?3:2,X+l*cos(t),Y+l*sin(t),l,1+a*8,t)
     }
     ellipse(3,x,y,5+5*a)
    }break
   case 'flock':
    for(let i=0;i<n*n;i++){
     const t=i*2.399963+phase,[x,y]=polar(t,178*sqrt(i)/n)
     ellipse(i%5?2:3,x,y,235*(.3+a)/n,106*(.3+a)/n,t+.4)
    }break
   case 'reef':{
    function branch(x,y,t,size,i){
     if(!i){ellipse(3,x,y,3.5);return}
     const end=polar(t,size,x,y)
     line(i<3?1:0,[x,y],end)
     for(const k of [-1,1])branch(...end,t+k*(.1+a*.65)*(.7+random()*.5),size*.728,i-1)
    }
    branch(200,389,-tau/4,100,n);break
   }
   case 'pleats':
    for(let i=0;i<n;i++){
     const x=i*step,y=(i%2?1:-1)*a*49
     line(2+i%2,[x,71+y],[x+step,71-y],[x+step,329-y],[x,329+y])
    }break
   case 'kite':
    for(let i=0;i<4;i++)for(let j=0;j<n;j++){
     const t=i*tau/4+phase,u=j/(n-1)
     line(i%2,polar(t,184*u),polar(t+tau*.25,184*(1-u)),polar(t+tau*.125,58+123*a))
    }break
   case 'paper':
    for(let i=0;i<n;i++){
     const y=(i+.5)*step,r=random()*65,k=26*a
     line(2+i%2,[5+r,y-k],[194,y+k],[395-r,y-k],[194,y+k+.71*step])
    }break
   case 'lens':
    for(let i=0;i<n;i++)for(let j=0;j<2;j++)trace(j,74,t=>{
     const X=400*t-200,Y=(i+.5)*step-200,k=1+a*1.55*Math.exp(-((X-55*cos(phase))**2+(Y-35*sin(phase))**2)/11500)
     return j?[200+X*k,200+Y*k]:[200+Y*k,200+X*k]
    });break
   case 'warp':{
    const flow=(x,y)=>[x+28*a*sin(y/43+phase),y+37*a*cos(x/52+phase)]
    cells((x,y,i,j)=>{
     if((i+j)%2)return
     trace((i+j)%6?2:3,32,t=>{
      const k=t*4
      return flow(x+step*Math.max(0,Math.min(1,k,3-k)),y+step*Math.max(0,Math.min(1,k-1,4-k)))
     })
    });break
   }
   case 'braid':
    for(let i=0;i<n;i++){
     const y=(i+.5)*step,t=phase+y/400*(2+a*12)
     ellipse(cos(t)>0?1:0,200,y,4+abs(145*cos(t)),19,t*.06-.4)
    }break
   case 'veil':
    for(let i=0;i<n;i++)for(const k of [-1,1]){
     const u=phase+k*.08
     ellipse(k===1?1:0,200+k*76*a*cos(u),200+k*76*a*sin(u),177*(i+1)/n)
    }break
   case 'static':
    cells((x,y)=>{
     const z=.5+.32*sin(x/73+phase)*cos(y/46)+.18*sin(y/54+phase+x/43)
     ellipse(z>.63?3:2,x+step/2,y+step/2,step*(.2+.58*a)*z)
    });break
   case 'rain':
    cells((x,y,i,j)=>{
     const r=random(),k=step*(.16+a*.73)*r
     line(r>.68?1:0,[x+step*.5,y],[x+step*.5+k*.36,y+k])
    });break
   case 'cloud':
    for(let i=0;i<n*n;i++){
     const t=random()*tau,r=110+28*sin(3*t+phase)+a*138*(random()+random()-1)
     ellipse(r>122?3:2,...polar(t,r),.9+random()*4.4)
    }break
   case 'glitch':
    for(let i=0;i<n;i++){
     const y=(i+.5)*step,h=step*(.15+.72*random()),l=154*sin(Math.PI*y/400)
     const x=200+(random()-.5)*123*a
     line(2+(i%6?0:1),[x-l,y-h/2],[x+l,y-h/2],[x+l,y+h/2],[x-l,y+h/2])
    }break
  }
  const parts=paths.map((d,i)=>d&&({d,index:i,path:new Path2D(d)})).filter(Boolean)
  if(moving)return parts
  if(cache.size>=60)cache.delete(cache.keys().next().value)
  cache.set(key,parts)
  return parts
 }
 function drawPattern(ctx,o){
  if(!valid(o))return
  const p=o.pattern
  ctx.save();ctx.scale(o.w/400,o.h/400)
  ctx.beginPath();ctx.rect(0,0,400,400);ctx.clip()
  if(p.opaque){ctx.fillStyle=p.paper;ctx.fillRect(0,0,400,400)}
  ctx.lineWidth=p.weight;ctx.lineJoin=ctx.lineCap='round'
  for(const {index,path} of geometry(p)){
   ctx.fillStyle=ctx.strokeStyle=index%2?p.accent:o.color
   if(index<2)ctx.stroke(path);else ctx.fill(path)
  }
  ctx.restore()
 }
 function svg(o){
  if(!valid(o))throw Error('Invalid pattern')
  const p=o.pattern
  const paths=geometry(p).map(({index,d})=>{
   const color=index%2?p.accent:o.color
   return '<path '+(index<2?'stroke="'+color+'" stroke-width="'+p.weight+'" fill="none"':'fill="'+color+'"')+' d="'+d+'"/>'
  }).join('')
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 400 400" stroke-linecap="round" stroke-linejoin="round">'+(p.opaque?'<rect width="400" height="400" fill="'+p.paper+'"/>':'')+paths+'</svg>'
 }
 return {all,byId,palettes,defaults,valid,draw:drawPattern,svg,hasLines:p=>geometry(p).some(x=>x.index<2)}
})()
