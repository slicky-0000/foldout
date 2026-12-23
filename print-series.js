// Original eight-page starters. Each photo, screen, path group and title stays editable.
const PrintSeries=(()=>{
 const names=[
  'Forma · Cover','Forma · Motion','Forma · Dot study','Forma · Tension','Forma · Systems','Forma · Section','Forma · Edition','Forma · Colophon',
  'Gaze · Cover','Gaze · Monochrome','Gaze · Split','Gaze · Lookbook','Gaze · Portrait','Gaze · The city','Gaze · Motion','Gaze · Credits',
  'Signal · Cover','Signal · Doors','Signal · Queue','Signal · Check','Signal · Lights','Signal · Noise','Signal · Encore','Signal · After'
 ]
 function pages(){
  const white='#faf5e7',black='#171715',navy='#172ddd',orange='#ff501e',rose='#fbc1bd',red='#a41c24',acid='#ddff54'
  const T=txt,F=photo,rect=(x,y,w,h,c)=>shape('Rectangle',x,y,w,h,c)
  const label=(str,x,y,c=black,size=16)=>T(str,x,y,size,2,c)
  const rule=(x,y,width,c=black)=>rect(x,y,width,2,c)
  const pattern=(key,x,y,w,h,c,k=c,values={})=>{
   const o=PatternArt.defaults(key)
   return {...shape(o.name,x,y,w,h,c),pattern:{...o.pattern,accent:k,...values}}
  }
  const art=(x,y,w,h,...screen)=>({...shape('Grid artwork',x,y,w,h,black),screen})
  const screen=GridArt.make
  const mini=(str,c)=>[label(str,32,28,c),rule(32,60,536,c)]
  return [
   page(white,T('Forma',26,-1,176,4,navy),label('STUDIES IN LINE AND SPACE',37,222,navy),label('ISSUE 01',483,222,navy),
    rule(34,261,532,navy),pattern('halo',28,268,544,544,navy,navy,{n:46,amount:49,weight:2.6}),label('01 — 08',36,795,navy),label('VISUAL RESEARCH',422,795,navy)),
   page(navy,...mini('FORMA    02 / 08',white),pattern('ribbon',0,103,600,550,white,white,{n:36,weight:2}),
    T('Motion',28,636,124,4,white),label('ONE LINE, DRAWN MANY WAYS.',36,794,white)),
   page(white,...mini('FORMA    03 / 08',black),T('In sequence',26,83,75,4),pattern('static',36,222,528,506,black,orange,{n:36,amount:62}),
    label('A dot becomes a shape at a distance.',35,764)),
   page(orange,T('TENSION',26,12,138,0),pattern('kite',8,199,584,584,black,black,{seed:51,n:28}),label('04     POINT TO POINT',34,790)),
   page(white,...mini('FORMA    05 / 08',navy),...['iris','globe','trails','veil','warp','topo'].map((v,i)=>pattern(v,57+i%2*268,87+Math.floor(i/2)*238,213,213,navy)),
    label('Fig. 1–6     Small systems',36,796,navy)),
   page(black,pattern('fold',-244,12,840,840,navy,white),rect(38,44,237,69,white),T('Section 06',55,52,37,4)),
   page(white,pattern('trails',0,0,600,600,navy,orange,{n:6,amount:74}),T('Repeat',28,602,132,4,navy),label('07     THE TILE AND THE FIELD',38,790,navy)),
   page(navy,pattern('iris',212,261,176,176,white),T('Forma',207,452,59,4,white),label('FIRST EDITION   /   08',33,785,white),shape('Barcode',447,758,111,47,white)),

   page(rose,F(17,0,0,600,840,true),T('Gaze',20,-35,229,4,white),label('THE PORTRAIT ISSUE',41,257,white),label('Nº 01',500,257,white),
    label('FASHION     /     IMAGE     /     PLACE',36,786,white),shape('Barcode',466,746,93,60,white)),
   page(white,F(12,29,33,542,555,true),T('In her own light',29,607,67,4,red),label('02',539,789),T('She kept the sunglasses on,\neven after the sun went down.',35,708,21,12)),
   page(rose,F(13,0,0,297,655),F(14,303,0,297,655,true),T('Here & there',28,663,88,4,red),label('03     A WALK ACROSS TOWN',35,796,red)),
   page(white,...mini('LOOKBOOK  /  04',black),...[17,12,13,14].map((v,i)=>({...F(v,34+i%2*270,87+Math.floor(i/2)*332,262,324,i%3===0),zoom:1+(i%2)*.3})),
    label('1    RED      2    WOOL      3    SKY      4    CITY',35,786,black,15)),
   page(red,F(17,79,84,442,566),T('Looking up',55,631,92,4,rose),label('05    THE STREET SERIES',79,788,rose)),
   page(black,F(14,0,0,600,840),rect(41,540,334,247,white),T('6 PM',62,551,84,4),T('The rain came first.\nThen the lights, reflected\nin the street.',65,669,19,12)),
   page(white,T('Motion',28,43,116,4,black),F(12,35,226,530,311),{...F(12,35,551,530,199,true),zoom:1.36,fy:.27},label('07    BETWEEN FRAMES',35,783)),
   page(rose,T('Gaze',140,242,133,4,red),label('THE PORTRAIT ISSUE',218,421,red),rule(35,752,530,red),label('EDITED BY YOU',35,783,red),label('08',539,783,red)),

   page(black,F(10,0,0,600,840,true),rect(0,0,600,227,acid),T('SIGNAL',21,-10,183,0,black),
    label('LIVE MUSIC  /  VOL. 01',29,193),label('STEREO',517,193),art(6,590,588,214,screen('Crosses','Diagonal',acid,{size:16,gap:12,density:48})),
    label('AFTER DARK',30,794,white)),
   page(acid,art(0,0,600,840,screen('ASCII','Fold',black,{size:17,gap:1,density:74})),rect(25,246,540,311,black),
    T('DOORS\nOPEN',49,249,121,0,white),label('02   /   19.30',381,508,acid)),
   page(black,...mini('SIGNAL     03 / 08',white),F(11,30,93,540,468,true),T('In the queue',26,586,99,0,acid),
    T('A hundred conversations,\nall waiting for the same sound.',32,734,22,12,white)),
   page(white,T('SOUND\nCHECK',27,11,132,0),F(8,39,343,524,343),pattern('staff',36,612,528,183,orange,orange,{weight:5,n:70}),label('04   /   TESTING',38,794)),
   page(black,F(9,0,0,600,840),T('LIGHTS',29,593,153,0,white),label('05    THE FIRST SONG',37,794,white)),
   page(orange,art(20,10,560,597,screen('Dots','Swirl',black,{size:15,gap:1,density:83})),T('NOISE',29,555,188,0),label('06     LOUDER, THEN QUIETER.',40,797)),
   page(black,F(11,28,28,544,314,true),F(10,28,355,263,315),F(15,302,355,269,315),label('23.17',33,756,white),T('ENCORE',252,669,102,0,acid)),
   page(acid,art(0,0,600,698,screen('Lines','Clouds',black,{size:23,gap:2,density:77})),rule(32,719,538),
    T('SIGNAL',32,735,65,0),label('08    END OF TAPE',393,785))
  ]
 }
 return {names,pages}
})()
