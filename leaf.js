// Approximate an inextensible sheet with strips tangent to a curved cross section.
// Height above the spread controls perspective, the corner lift and the cast shadow.
function drawLeaf(ctx,front,back,dir,t,w,h,hasUnderLeft,hasUnderRight){
 const lift=Math.sin(Math.PI*t),bend=1.25*lift
 const steps=Math.min(180,Math.max(64,Math.ceil(w/4)))
 const depth=4.8*w
 let x=0,z=0,prev=0
 const reach=w*Math.cos(t*Math.PI)
 ctx.save()
 ctx.scale(dir,1)
 const shade=ctx.createLinearGradient(-w,0,w,0)
 const center=.5+.36*reach/w
 shade.addColorStop(0,'transparent')
 shade.addColorStop(center,'rgba(15,23,49,'+(.24*lift)+')')
 shade.addColorStop(1,'transparent')
 ctx.fillStyle=shade
 if(hasUnderLeft)ctx.fillRect(-w,-h/2,w,h)
 if(hasUnderRight)ctx.fillRect(0,-h/2,w,h)
 ctx.restore()
 for(let k=0;k<steps;k++){
  const u=(k+.5)/steps,theta=Math.PI*t+bend*(.5-u)
  const cos=Math.cos(theta),sin=Math.sin(theta)
  x+=w*cos/steps;z+=w*sin/steps
  const scale=depth/(depth-z),next=Math.round(dir*x*scale)
  const delta=next-prev,left=Math.min(prev,next)
  prev=next
  if(!delta)continue
  const source=delta*dir>0?front:back
  if(!source)continue
  const sw=source.width/steps,sx=(delta>0?k:steps-1-k)*sw
  const height=h*scale,top=-height/2-lift*h*.028*u*u
  ctx.drawImage(source,sx,0,sw,source.height,left,top,Math.abs(delta),height)
  const brightness=lift*(.12*Math.sin(2*theta)-.17*(1-Math.abs(cos))-.09*(1-u))
  ctx.fillStyle=brightness<0?'rgba(22,26,52,'+(-brightness)+')':'rgba(255,255,255,'+brightness+')'
  ctx.fillRect(left,top,Math.abs(delta),height)
 }
}
