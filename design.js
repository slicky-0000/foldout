const elementSets={
 'Lines & arrows':['Fine line','Dots line','Dashes','Double line','Arrow','Long arrow','Two ways','Curved arrow','Wave','Squiggle','Underline','Crosshair'],
 'Shapes':['Rectangle','Disk','Triangle','Diamond','Arch','Pill','Oval','Ring','Half moon','Slant','Blob','Asterisk','Star','Burst','Spark','Flower','Heart'],
 'Frames':['Frame','Thin frame','Corners','Photo border','Round frame','Arch frame','Film strip','Stamp','Ticket','Tape','Clip'],
 'Patterns':['Grid','Checker','Dots','Halftone','Rays','Stripes','Ripples','Mesh','Contour','Barcode','Globe','Orbit','Vinyl','Circle','Cassette']
}
function drawDesign(c,n){
 const line=d=>c.stroke(new Path2D(d)),fill=d=>c.fill(new Path2D(d)),oval=(x,y,r,h=r,solid=false)=>{c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);solid?c.fill():c.stroke()}
 c.lineJoin='round'
 switch(n){
 case 'Fine line':c.fillRect(0,46,100,8);break
 case 'Dots line':for(let i=2;i<100;i+=6)oval(i,50,1,9,true);break
 case 'Dashes':for(let i=0;i<100;i+=10)c.fillRect(i,46,6,8);break
 case 'Double line':c.fillRect(0,32,100,5);c.fillRect(0,58,100,10);break
 case 'Long arrow':case 'Two ways':fill('M0 46H88L82 20L100 50L82 80L88 54H0Z');if(n==='Two ways')fill('M0 50L18 20L12 50L18 80Z');break
 case 'Curved arrow':line('M4 85Q41 -30 95 57M74 52L95 57L91 22');break
 case 'Squiggle':line('M3 54 Q10 0 16 51T29 51T42 51T55 51T68 51T81 51T94 51');break
 case 'Underline':fill('M0 52 Q40 12 100 37 L29 70 L88 59 Q48 66 10 90 L56 42Z');break
 case 'Crosshair':c.lineWidth=1.5;oval(50,50,32);line('M50 0V100M0 50H100');break
 case 'Rectangle':c.fillRect(0,0,100,100);break
 case 'Disk':oval(50,50,50,50,true);break
 case 'Triangle':fill('M50 0L100 100H0Z');break
 case 'Diamond':fill('M50 0L100 50L50 100L0 50Z');break
 case 'Arch':fill('M0 100V50A50 50 0 0 1 100 50V100Z');break
 case 'Pill':c.beginPath();c.roundRect(0,0,100,100,[{x:20,y:50}]);c.fill();break
 case 'Oval':case 'Ring':oval(50,50,47);break
 case 'Half moon':fill('M70 4A48 48 0 1 0 95 76Q28 73 70 4');break
 case 'Slant':fill('M25 0H100L75 100H0Z');break
 case 'Blob':fill('M22 9C68 -16 115 20 91 61S55 107 23 88S-3 22 22 9');break
 case 'Thin frame':c.lineWidth=1;c.strokeRect(1,1,98,98);break
 case 'Corners':c.lineWidth=2;line('M2 21V2H21 M79 2H98V21 M98 79V98H79 M21 98H2V79');break
 case 'Photo border':c.fillRect(0,0,100,5);c.fillRect(0,5,5,76);c.fillRect(95,5,5,76);c.fillRect(0,81,100,19);break
 case 'Round frame':c.beginPath();c.roundRect(2,2,96,96,15);c.stroke();break
 case 'Arch frame':line('M2 98V50A48 48 0 0 1 98 50V98Z');break
 case 'Film strip':for(let y of [0,88]){c.fillRect(0,y,100,2);c.fillRect(0,y+10,100,2);for(let x=0;x<100;x+=5)c.fillRect(x,y+2,2,8)}for(let x of [0,33,66,98])c.fillRect(x,12,2,76);break
 case 'Stamp':c.setLineDash([3,3]);c.lineWidth=6;c.strokeRect(3,3,94,94);c.setLineDash([]);c.lineWidth=1;c.strokeRect(8,8,84,84);break
 case 'Grid':case 'Mesh':c.lineWidth=.6;for(let i=1;i<=99;i+=7){let j=n==='Mesh'?50+40*Math.sin(i/28):i;line('M'+i+' 1Q'+j+' 50 '+i+' 99 M1 '+i+'Q50 '+j+' 99 '+i)}break
 case 'Dots':case 'Halftone':for(let i=3;i<100;i+=6)for(let j=3;j<100;j+=6)oval(i,j,n==='Dots'?1:3-j/36,n==='Dots'?1:3-j/36,true);break
 case 'Rays':c.translate(50,50);for(let i=0;i<32;i++){c.rotate(Math.PI/16);c.fillRect(-1,25,2,24)}break
 case 'Stripes':for(let x=1;x<100;x+=6)c.fillRect(x,0,3,100);break
 case 'Ripples':case 'Contour':c.lineWidth=1;for(let i=5;i<=49;i+=4)oval(50,n==='Contour'?27+i*.45:50,i);break
 default:motifs(c,n)
 }
}
function elementPanel(){
 ui.insertAdjacentHTML('beforeend',PatternStudio.intro()+'<input id="find10" type="search" placeholder="Search elements" aria-label="Search elements"><div id="parts10"></div>')
 const field=$('#find10'),parts=$('#parts10')
 function show(){
  parts.replaceChildren();PatternStudio.tiles(parts,field.value)
  for(const [group,items] of Object.entries(elementSets)){
   const subset=items.filter(n=>(n+' '+group).toLowerCase().includes(field.value.toLowerCase().trim()))
   if(!subset.length)continue
   parts.insertAdjacentHTML('beforeend','<h3>'+group+'</h3><div class="partsGrid"></div>')
   for(const n of subset){
    const b=document.createElement('button'),cv=document.createElement('canvas')
    cv.width=180;cv.height=150;b.title=n;b.setAttribute('aria-label',n)
    const ratio=/line|Dashes|Underline/i.test(n)?6:/Film strip|Pill|Ticket|Tape|Checker|arrow|Squiggle|Wave|Barcode|Oval/.test(n)?2.6:/Arch|Photo border|Clip/.test(n)?.76:1
    const w=Math.min(138,110*ratio),h=w/ratio
    draw(cv.getContext('2d'),shape(n,(180-w)/2,(150-h)/2,w,h,ink))
    b.append(cv);parts.lastChild.append(b)
    b.onclick=()=>{const w=ratio>1?390:230,h=w/ratio;insert(shape(n,(pageW()-w)/2,(pageH()-h)/2,w,h,ink))}
   }
  }
  if(!parts.childElementCount)parts.textContent='Try a shape, pattern, frame or line.'
 }
 field.oninput=show;show();icons()
}
