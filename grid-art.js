// Editable dot and type screens, anchored to page coordinates at every output size.
const GridArt=(()=>{
 const {sin,cos,hypot,PI,abs,floor,round}=Math
 const shapes=['Dots','Squares','Rounded','Lines','Triangles','Crosses','Stars','Rings','Binary','ASCII']
 const fields=['Clouds','Ripple','Diagonal','Random','Fold','Swirl','Gradient','Photo']
 const regions=['All','Top','Bottom','Left','Right','Circle','Frame']
 const make=(shape='Dots',field='Clouds',color='#302454',extra={})=>({
  shape,field,color,region:'All',size:11,gap:4,density:65,scale:45,opacity:100,outline:0,
  seed:17,phase:0,cx:50,cy:50,hidden:false,...extra
 })
 const presets=[
  ['Blue hour',make('Dots','Ripple','#1a34ac',{size:10,gap:3}),make('Crosses','Clouds','#ff5026',{size:15,gap:11,density:35})],
  ['Heat map',make('Rounded','Clouds','#ff511d',{size:21,gap:3}),make('Squares','Diagonal','#161917',{size:6,gap:2,density:50,opacity:76})],
  ['Terminal',make('ASCII','Fold','#172421',{size:14,gap:1,density:85}),make('Binary','Clouds','#118e51',{size:11,gap:2,density:43})],
  ['Orbit',make('Rings','Swirl','#301657',{size:21,gap:1,density:78}),make('Stars','Random','#d93978',{size:16,gap:10,density:14})],
  ['Cut glass',make('Triangles','Diagonal','#1a1b1c',{size:32,gap:4,density:75}),make('Lines','Ripple','#e8511b',{size:18,gap:3,density:72})],
  ['Newsprint',make('Dots','Photo','#191919',{size:9,gap:1,density:68})]
 ]
 function valid(o){
  const num=(v,l,h)=>Number.isFinite(v)&&v>=l&&v<=h
  return o.kind==='Element'&&Array.isArray(o.screen)&&o.screen.length>0&&o.screen.length<=6&&o.screen.every(l=>
   l&&shapes.includes(l.shape)&&fields.includes(l.field)&&regions.includes(l.region)&&/^#[a-f0-9]{6}$/i.test(l.color)&&
   num(l.size,4,64)&&num(l.gap,0,36)&&num(l.density,0,100)&&num(l.scale,1,100)&&num(l.opacity,0,100)&&num(l.outline,0,5)&&
   num(l.seed,1,9999)&&num(l.phase,0,360)&&num(l.cx,0,100)&&num(l.cy,0,100)&&
   (l.photo===undefined||typeof l.photo==='string'&&l.photo.length===12288&&/^[a-zA-Z0-9+/]+$/.test(l.photo)))
 }
 function sample(im,w,h){
  const cv=StudioUI.preview(96),ctx=cv.getContext('2d')
  const scale=Math.max(w/im.naturalWidth,h/im.naturalHeight)
  ctx.fillStyle='#fff';ctx.fillRect(0,0,96,96)
  const a=im.naturalWidth*scale/w*96,b=im.naturalHeight*scale/h*96
  ctx.drawImage(im,(96-a)/2,(96-b)/2,a,b)
  const pixels=ctx.getImageData(0,0,96,96).data,bytes=new Uint8Array(96*96)
  for(let i=0;i<bytes.length;i++)bytes[i]=round((255-pixels[i*4]*.299-pixels[i*4+1]*.587-pixels[i*4+2]*.114)*pixels[i*4+3]/255)
  return btoa(String.fromCharCode(...bytes))
 }
 const TAU=2*PI
 function paint(ctx,l,w,h){
  if(l.hidden||l.density===0)return
  const step=l.size+l.gap,nx=Math.min(180,Math.max(1,floor(w/step))),ny=Math.min(240,Math.max(1,floor(h/step)))
  const theta=l.phase*PI/180,f=.9+l.scale*.125,phase=theta+l.seed*.346
  const photo=l.field==='Photo'&&l.photo?atob(l.photo):null
  const alphabet=l.shape==='Binary'?'01':'.:+*x%#@'
  const letters=['ASCII','Binary'].includes(l.shape)
  const group=new Path2D()
  ctx.save();ctx.globalAlpha*=l.opacity/100;ctx.fillStyle=ctx.strokeStyle=l.color;ctx.lineJoin='round'
  ctx.lineWidth=l.outline||Math.max(1,l.size*.1)
  if(letters){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+l.size+'px monospace'}
  let state=374761393*l.seed
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const x=w/2+(i-(nx-1)/2)*step,y=h/2+(j-(ny-1)/2)*step
   const u=x/w-l.cx/100,v=y/h-l.cy/100,X=u*w/600,Y=v*h/600,d=hypot(X,Y)
   state=Math.imul(state,1664525)+1013904223>>>0
   const r=state/4294967296
   if((l.region==='Top'&&v>0)||(l.region==='Bottom'&&v<0)||(l.region==='Left'&&u>0)||(l.region==='Right'&&u<0)||(l.region==='Circle'&&d>.43)||(l.region==='Frame'&&abs(u)<.36&&abs(v)<.36))continue
   let z=0
   switch(l.field){
    case 'Clouds':z=.5+.25*sin(X*f*2+phase+cos(Y*f*2))+.22*cos(Y*f*1.5+phase*.5)+.09*sin((X+Y)*f*3+phase);break
    case 'Ripple':z=.5+.5*cos(d*f*4+theta);break
    case 'Gradient':z=.5+1.3*(u*cos(theta)+v*sin(theta));break
    case 'Fold':z=.5+.5*sin(f*1.7*Y+2.4*sin(f*X+phase)+theta);break
    case 'Swirl':z=.5+.5*cos(d*f*4+Math.atan2(Y,X)*3+theta);break
    case 'Diagonal':z=.5+.5*cos((X+Y)*f*2.5+phase);break
    case 'Random':z=r;break
    case 'Photo':z=photo?photo.charCodeAt(clamp(floor((u+.5)*96),0,95)+clamp(floor((v+.5)*96),0,95)*96)/255:0
   }
   z=clamp(z*(l.density/65)+Math.min(0,(l.density-45)/75))
   if(z<.07||l.field!=='Photo'&&l.field!=='Random'&&r>l.density*.013+z*.32)continue
   const b=l.size*.5*(l.field==='Photo'?Math.sqrt(z):z)
   if(letters){
    const idx=l.shape==='Binary'?round(r):Math.min(7,floor(z*8))
    ctx.fillText(alphabet[idx],x,y);continue
   }
   if(l.shape==='Dots'||l.shape==='Rings'){group.moveTo(x+b,y);group.arc(x,y,b,0,TAU)}
   else if(l.shape==='Squares')group.rect(x-b,y-b,2*b,2*b)
   else if(l.shape==='Rounded')group.roundRect(x-b,y-b,2*b,2*b,b*.43)
   else if(l.shape==='Lines'){const a=z*PI;group.moveTo(x-b*cos(a),y-b*sin(a));group.lineTo(x+b*cos(a),y+b*sin(a))}
   else if(l.shape==='Crosses'){group.moveTo(x-b,y);group.lineTo(x+b,y);group.moveTo(x,y-b);group.lineTo(x,y+b)}
   else{
    const n=l.shape==='Stars'?10:3
    for(let k=0;k<n;k++){
     const t=k*TAU/n-PI*.5+(n===3&&(i+j)%2?PI:0),r=n===10&&k%2?b*.43:b
     group[k?'lineTo':'moveTo'](x+cos(t)*r,y+sin(t)*r)
    }
    group.closePath()
   }
  }
  if(!letters){
   if(l.outline>0||['Lines','Crosses','Rings'].includes(l.shape))ctx.stroke(group)
   else ctx.fill(group)
  }
  ctx.restore()
 }
 // Draw at a fixed logical size so zooming never changes the design.
 function drawScreen(ctx,o){
  if(!valid(o))return
  const s=Math.min(o.w,o.h)/600
  if(!(s>0))return
  ctx.save();ctx.beginPath();ctx.rect(0,0,o.w,o.h);ctx.clip();ctx.scale(s,s)
  for(const layer of o.screen)paint(ctx,layer,o.w/s,o.h/s)
  ctx.restore()
 }
 return {valid,sample,make,shapes,fields,regions,presets,draw:drawScreen}
})()
