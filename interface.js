// The library is made of real project covers and live pages from the template collection.
const FoldoutUI=(()=>{
 const seq=n=>Array.from({length:8},(_,i)=>n+i)
 const library=[
  ['Field Notes',seq(0),'Travel'],['Sunday album',[34,35,38,37,42,41,45,39],'Album'],
  ['Night Shift',[13,15,19,24,25,18,32,43],'Music'],['Still',[28,31,30,33,29,44,32,45],'Photography'],
  ['Front Row',[12,16,17,26,29,37,20,27],'Fashion'],['Far shore',[46,47,48,49,50,51,63,67],'Photography'],
  ['Forma',seq(68),'Graphic'],['Gaze',seq(76),'Fashion'],['Signal',seq(84),'Music'],
  ['Love letters',[61,65,59,62,60,53,63,67],'Album'],['On tour',[56,57,58,50,51,52,64,66],'Music'],
  ['City journal',[54,52,51,64,50,53,65,67],'Travel']
 ]
 const names=['Grid Playground','Pattern studio','Photo studio']
 const code=['grid-2x2','component','aperture']
 const sub=['Arrange page layouts','Draw vector elements','Crop, filter and retouch']
 const reducedMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
 let tab='library',view='cards',genre='All',built=false
 function cover(index,size){
  const el=document.createElement('span')
  el.className='printCover'
  const p=layouts[index]
  const canvas=raw(p,size)
  el.style.aspectRatio=p.wideDesign?'7 / 5':'5 / 7'
  el.classList.toggle('wideCover',!!p.wideDesign)
  el.append(canvas)
  return el
 }
 function librarySet(){
  const list=$('#starts'),all=tab==='templates'
  list.replaceChildren()
  const order=all?[12,6,7,8,0,1,2,3,4,5,9,10,11]:[0,1,2,3,4,5]
  for(const i of order){
   const [name,ids,type]=library[i],landscape=layouts[ids[0]].wideDesign
   if(all&&genre!=='All'&&!(genre==='Landscape'?landscape:genre==='Portrait'?!landscape:genre===type))continue
   const card=document.createElement('article');card.className='templateCard';card.dataset.tone=i
   const b=document.createElement('button');b.className='starter';b.title='Read '+name
   b.setAttribute('aria-label','Read '+name)
   const frame=document.createElement('div')
   frame.append(cover(ids[0],400));b.append(frame)
   b.insertAdjacentHTML('beforeend',`<strong>${name}</strong><small>${type} · ${landscape?'Landscape':'Portrait'}</small>`)
   b.onclick=()=>showBook(i)
   card.append(b)
   const peek=document.createElement('button')
   peek.title='Edit a copy of '+name;peek.setAttribute('aria-label',peek.title);peek.className='editZine';peek.innerHTML=ic('pencil')+' Edit a copy'
   peek.onclick=()=>useBook(i);card.append(peek)
   list.append(card)
  }
  icons()
 }
 function useBook(i){
  const [name,ids]=library[i]
  startFrom(name,ids)
 }
 function showBook(i){
  const [name,ids]=library[i]
  const pages=ids.map(n=>layouts[n])
  preview({name,pages,templateID:i,landscape:!!pages[0].wideDesign},()=>useBook(i))
 }
 function quickStart(i){
  setup(true)
  $('#newName').placeholder=['Layout study','Pattern study','Photo essay'][i]
  const f=$('#settings'),submit=f.onsubmit
  f.onsubmit=async e=>{
   if(!$('#newName').value.trim())$('#newName').value=$('#newName').placeholder
   await submit(e)
   if(onHome()||dlg.open)return
   if(i===0)GridPlay.open()
   if(i===1){setTool('Elements');PatternStudio.open()}
   if(i===2){setTool('Photos');toast('Choose a photo, then select Edit photo & cutout.')}
  }
 }
 function build(){
  if(built)return
  built=true
  library.push(['Ember',Array.from({length:8},(_,i)=>layouts.length-8+i),'Graphic'])
  const stack=$('#bookFan')
  for(const i of [8,7,6]){
   const b=document.createElement('button'),[name,ids]=library[i]
   b.title='Preview '+name;b.setAttribute('aria-label',b.title);b.append(cover(ids[0],510));b.onclick=()=>showBook(i);stack.append(b)
  }
  stack.onpointermove=e=>{
   if(reducedMotion()||e.pointerType==='touch')return
   const r=stack.getBoundingClientRect()
   stack.style.setProperty('--tilt',(e.clientX-r.left-r.width*.5)/r.width*8+'deg')
   stack.style.setProperty('--rise',(e.clientY-r.top-r.height*.5)/r.height*-6+'deg')
  }
  stack.onpointerleave=()=>{stack.style.removeProperty('--tilt');stack.style.removeProperty('--rise')}
  for(const [i,name] of names.entries()){
   const el=document.createElement('button');el.title='New zine with '+name
   el.innerHTML=`<span class="shortcutIcon">${ic(code[i])}</span><span><strong>${name}</strong><small>${sub[i]}</small></span>${ic('arrow-up-right')}`
   el.onclick=()=>quickStart(i);$('#shortcuts').append(el)
  }
  for(const g of ['All','Portrait','Landscape','Graphic','Travel','Album','Photography','Fashion','Music']){
   const b=document.createElement('button');b.textContent=g;b.setAttribute('aria-pressed',g===genre)
   b.onclick=()=>{genre=g;for(const x of $('#templateFilter').children)x.setAttribute('aria-pressed',x===b);librarySet()}
   $('#templateFilter').append(b)
  }
  try{if(localStorage.getItem('foldout-library-view')==='list')view='list'}catch{}
  setView(view);librarySet()
 }
 function setView(value){
  view=value
  document.getElementById('homeGrid').classList.toggle('listView',value==='list')
  for(const b of $('#projectView').children)b.setAttribute('aria-pressed',b.dataset.mode===value)
  try{localStorage.setItem('foldout-library-view',value)}catch{}
 }
 function update(){
  ArchiveShelf.refresh(projectCards)
  const count=projectCards.length
  $('#shelf').classList.toggle('hasProjects',!!count)
  $('#shelfDescription').textContent=count?count+' project'+(count===1?'':'s')+' on this device. Pick up where you left off.':'Start with a blank page or make a template your own.'
  const template=tab==='templates'
  $('#shelf').classList.toggle('templateView',template)
  for(const b of $('.homeTabs').children)b.setAttribute('aria-pressed',b.dataset.page===tab)
 }
 function switchTo(to){
  ArchiveShelf.close()
  tab=to
  $('#shelf').scrollTop=0
  update();librarySet()
 }
 function layerList(){
  const list=pg().items
  modal('Page layers',`<div id="layerList"></div><small>Top layers appear in front. Select an item to edit it.</small>`,420)
  function renderList(){
   const root=$('#layerList');root.replaceChildren()
   if(!list.length)root.textContent='This page is empty.'
   for(let i=list.length-1;i>=0;i--){
    const item=list[i],name=item.text||item.name||item.kind
    const wrap=document.createElement('div');wrap.className='layerItem'
    const b=document.createElement('button'),cv=StudioUI.preview(88,88)
    const k=Math.min(78/item.w,78/item.h),c=cv.getContext('2d')
    c.translate(44,44);c.scale(k,k)
    draw(c,{...item,x:-item.w/2,y:-item.h/2,r:0,opacity:1})
    b.append(cv);b.title='Select layer '+(i+1)
    const title=document.createElement('span');title.textContent=String(name).split('\n')[0];b.append(title)
    b.onclick=()=>{sel=item;dlg.close();panel();spread();icons()}
    wrap.append(b)
    for(const step of [1,-1]){
     const dir=document.createElement('button')
     dir.innerHTML=ic(step>0?'chevron-up':'chevron-down');dir.title=step>0?'Move layer up':'Move layer down'
     dir.disabled=!list[i+step]||!!item.pairKey
     dir.onclick=()=>{mark();list.splice(i,1);list.splice(i+step,0,item);refresh();renderList()}
     wrap.append(dir)
    }
    root.append(wrap)
   }
   icons()
  }
  renderList()
 }
 return {build,update,switchTo,setView,layerList,showBook,useBook}
})()
