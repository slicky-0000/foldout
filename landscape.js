const wideTitles=['Far shore','Window seat','The crossing','Northbound','Open water','Passing through','Velvet room','Sound & silence','Late show','Night bus','Encores','The session','June archive','Table for two','Bloom studies','Three letters','Summer roll','Last light','Frame by frame','In her words','Field recording','No return']
function landscapeLayouts(){
 const k='#191918',w='#f9f7f1',s='#e4decf',r='#ca4126',y='#edfa79',n='#182242',p='#eac9cf'
 const t=txt,f=photo,m=(str,x,y,c=k)=>t(str,x,y,15,2,c),a=shape,l=(x,y,width,c=k)=>a('Rectangle',x,y,width,1.6,c)
 const card=(i,x,y,rot,mono=false)=>[a('Rectangle',x,y,218,270,'#fffefa',rot),f(i,x+11+rot*.3,y+11,196,216,mono,rot)]
 return [
 page(w,f(18,0,0,840,600),t('Far shore',31,5,110,4,n),m('VOL. 01   /   WATER STUDIES',553,44,n),l(555,77,249,n),m('01    SUMMER',34,548,w)),
 page(s,t('Window seat',30,11,84,4),m('FROM THE ROAD     /     02',570,60),l(35,121,770),f(5,35,146,489,380),f(4,536,146,269,182),f(7,536,340,269,186),m('A new place every time I opened my eyes.',36,547)),
 page(k,f(1,26,26,788,438,true),t('THE CROSSING',26,463,83,0,w),m('A VISUAL DIARY    03',625,532,w)),
 page(w,m('PLATE 04',35,31),m('ELEVATION     /     1,960 M',559,31),f(2,202,94,437,362),t('Northbound',263,466,56,4),m('Above the tree line.',323,549)),
 page(n,t('open',26,16,131,4,w),f(18,344,30,462,535),t('water.',30,174,104,4,w),l(36,407,273,w),t('It felt like the first time\nI had heard myself think.',36,431,19,12,w),m('05   /   LOW TIDE',37,543,w)),
 page(w,m('PASSING THROUGH',31,35),l(31,73,778),...[0,1,3].flatMap((v,i)=>[f(v,31+i*263,100,251,375),m(['I.  SNOW','II.  STILL','III.  WIND'][i],31+i*263,496)]),t('One road, three days.',434,530,34,1)),
 page('#601e2d',f(17,380,0,460,600),t('Velvet\nroom',35,43,102,4,'#ffd7c9'),a('Spark',35,331,72,72,'#ffc7bd'),m('A STUDY IN RED     /     07',34,541,w)),
 page(k,f(8,0,0,495,600,true),t('Sound\n& silence',470,54,78,4,w),l(509,304,289,w),t('01   The room\n02   Feedback\n03   After hours',510,343,20,2,w),m('SIDE A   —   18:04',510,545,w)),
 page(y,t('LATE SHOW',27,-6,142,0),a('Barcode',630,44,171,76,k),f(10,31,166,778,368,true),m('LIVE  /  STAGE 2     10:45 PM',32,553),m('NO. 009',731,553)),
 page(n,f(15,0,0,840,600),t('NIGHT BUS',30,361,133,0,p),m('23:57      /      TERMINAL THREE',38,532,w),a('Long arrow',622,488,174,59,p)),
 page(w,t('Encores',33,7,70,4),m('35MM    /    PUSH +2',616,47),...[11,10,9,8,15,14].map((v,i)=>f(v,34+i%3*261,108+Math.floor(i/3)*213,250,201,true)),l(35,546,770),m('Six ways to remember a song.',35,560)),
 page(k,f(9,30,31,510,538),t('THE\nSESSION',557,54,65,0,w),a('Vinyl',587,257,176,176,y),m('B SIDE   /   LIVE',564,530,w)),
 page('#e6dece',t('june archive',30,3,91,1),m('A LITTLE ALBUM   /   13',587,54),...card(1,56,172,-6),...card(16,306,143,3),...card(13,556,182,-3),a('Tape',105,150,99,32,'#bba677',-10),t('kept for a rainy day',491,496,41,1)),
 page(w,f(12,27,27,387,450,true),f(17,426,27,387,450),t('Table for two',28,481,70,4),m('THEN       /       NOW',623,532)),
 page('#e1e7d7',f(16,27,26,414,547),t('Bloom\nstudies',480,58,84,4,'#214937'),a('Flower',483,354,88,88,'#ac4b32'),l(483,502,316),m('BOTANICAL NOTES    —    15',483,530)),
 page(p,t('Three letters',36,5,90,4,r),l(41,124,756,r),t('I.  You left early.\n\nII. I stayed until the\n    streetlights came on.\n\nIII. It rained all night.',44,204,24,11),f(14,474,165,309,363,true,4),a('Tape',570,145,108,33,'#f2e6be',-3),m('NEVER MAILED   /   16',44,533)),
 page(w,t('SUMMER ROLL',32,8,77,0),m('FRAME 01—04  /  35 MM',597,46),...[5,7,16,18].map((v,i)=>f(v,32+i*196,132,187,329)),a('Film strip',30,94,780,401,k),t('A season in four frames.',34,514,42,1)),
 page('#2d2520',f(7,40,40,760,396),t('Last light',32,434,99,4,'#f7d1ac'),m('19:24    /    18',638,537,w)),
 page(k,...[0,1,2].map(i=>({...f(13,28+i*263,28,252,428,true),fx:i/2,zoom:1+i*.38})),t('Frame by frame',27,459,70,4,w),m('NO. 19   /   MOTION',630,535,w)),
 page(w,t('“',34,-22,152,4,r),t('I only remember\nhow the wind felt.',46,142,46,4),f(17,484,28,322,545,true),l(46,447,389),m('IN HER WORDS     /     20',46,475),t('an interview',46,511,36,1)),
 page('#dadaae',m('FIELD RECORDING     /     21',33,34),t('LISTEN',27,60,125,0),f(6,365,32,440,532),t('Wind in the leaves.\nFootsteps, then quiet.',34,262,24,12),a('Ripples',28,361,171,171,'#344e30')),
 page(w,f(3,0,0,840,600,true),a('Rectangle',36,399,381,158,w),t('No return',50,403,72,4),m('END OF THE ROLL    /    22',54,518))
 ].map(v=>({...v,wideDesign:true}))
}
function applyLayout(i,j){
 if(!layouts[i]||!d.pages[j])return
 const wide=!!layouts[i].wideDesign
 function place(){
  change(()=>{orientBook(wide);at=j;d.pages[j]=copy(layouts[i]);delete d.pages[j].wideDesign;if(innerWidth<=850)tool=''})
  toast(names[i]+' applied to page '+(j+1)+' · Undo to restore')
 }
 if(!!d.landscape===wide)return place()
 modal('Switch to '+(wide?'landscape':'portrait')+'?','<p>This template replaces page '+(j+1)+'. Other pages will fit inside the new orientation. You can undo both changes together.</p>'+btn('check','Switch & apply','','Switch and apply','wide primary'))
 dlg.querySelector('[title="Switch and apply"]').onclick=()=>{dlg.close();place()}
}
