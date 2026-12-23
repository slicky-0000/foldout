function filmRenderer(el,ctx,background,doc=d,source=null){let count=doc.pages.length,cache=new Map(),i=0,three=true,flip=0,amount=0; function pageImg(j){
  if(j<0||j>=count)return null
  if(source)return source(j)
  if(!cache.has(j)){if(cache.size>=6)cache.delete(cache.keys().next().value);cache.set(j,render(d.pages[j],1000))}
  return cache.get(j)
 }
 function spreadAt(j){
  if(!three||!j)return [j]
  const left=j%2?j:j-1
  return left+1<count?[left,left+1]:[left]
 }
 function next(dir){let v=spreadAt(i);return Math.max(0,Math.min(count-1,dir>0?v.at(-1)+1:v[0]-1))}
 function center(j){return three&&spreadAt(j).length===1?(j===0?-.5:.5):0}
 function draw(){
  let W=el.width,H=el.height,ar=doc.landscape?5/7:1.4,w=Math.min(W/(three?2.28:1.14),H/(ar*(three?1.32:1.10))),h=w*ar
  ctx.fillStyle=background;ctx.fillRect(0,0,W,H);ctx.save()
  let j=flip?next(flip):i,shift=(center(i)*(1-amount)+center(j)*amount)*w
  ctx.translate(Math.round(W/2+shift),Math.round(H/2))
  function base(n,side){
   let im=pageImg(n);if(!im)return
   let x=side<0?-w:side>0?0:-w/2
   ctx.save();ctx.shadowColor='#24180f66';ctx.shadowBlur=w*.065;ctx.shadowOffsetY=w*.03;ctx.fillStyle='#eeeae3';ctx.fillRect(x,-h/2,w,h);ctx.shadowColor='transparent'
   for(let l=3;l>0;l--){ctx.fillStyle=l%2?'#d9d6cb':'#faf8f4';ctx.fillRect(x+side*l*w*.003,-h/2+l*w*.004,w,h)}
   ctx.drawImage(im,x,-h/2,w,h)
   if(side){let g=ctx.createLinearGradient(0,0,side*w*.16,0);g.addColorStop(0,'#120c0970');g.addColorStop(.32,'#140e0c1c');g.addColorStop(1,'#fff0');ctx.fillStyle=g;ctx.fillRect(x,-h/2,w,h)}
   ctx.restore()
  }
  if(!three)base(i,0)
  else{
   let left=n=>n===0?-1:spreadAt(n)[0],right=n=>spreadAt(n).length===1&&n!==0?-1:spreadAt(n).at(-1)
   base(left(flip===-1?j:i),-1);base(right(flip===1?j:i),1)
   if(flip){
    let front=pageImg(flip===1?right(i):left(i)),back=pageImg(flip===1?left(j):right(j))
    drawLeaf(ctx,front,back,flip,amount,w,h,i!==0&&i!==count-1,j!==0&&j!==count-1)
   }
  }
  ctx.restore()
 }
return (start,t)=>{i=start;flip=t?1:0;amount=t;draw()}}