const newNames=['Still · Monochrome','Noir · Portrait','Contact sheet','Grain · Memory','In the crowd','Negative space','Sunday album','Postcards','Film archive','In pairs','Pressed flowers','Postscript','After you','Unsent','Stay a little','Blue hour','Echoes','Soft landing']
function editions(){
 const W='#f6f5f0',B='#161614',R='#c94332',D='#232943',P='#e9d9d7',T=txt,F=photo,A=shape
 const l=(y,c=B)=>A('Rectangle',34,y,532,1.8,c)
 const note=(s,x,y,c=B)=>T(s,x,y,15,2,c)
 const pol=(i,x,y,w,h,r=0,m=false)=>[A('Rectangle',x,y,w,h,'#fffefa',r),F(i,x+11+Math.sin(r*.017)*12,y+11,w-22,h-46,m,r)]
 const mini=(i,x,y,w,h,m)=>F(i,x,y,w,h,m)
 return [
 page(W,note('DOCUMENT   /   01',32,28),note('A PHOTO ESSAY',432,28),l(65),F(18,34,95,532,475,true),T('STILL',25,568,194,0),note('on the edge of the water',36,792),note('01—08',507,792)),
 page(B,F(17,0,0,600,840,true),T('noir',26,4,160,4,W),A('Thin frame',23,24,554,792,W),note('FIG. 02   /   THE PORTRAIT SERIES',50,760,W)),
 page(B,T('CONTACT',34,24,57,1,W),note('35 MM    /    400',402,55,W),...[12,14,10,17,15,11,8,13,9].flatMap((i,k)=>[F(i,34+k%3*180,120+Math.floor(k/3)*228,171,194,true),note('0'+(k+1)+'   ◆',36+k%3*180,316+Math.floor(k/3)*228,'#f19852')]),l(806,W)),
 page(W,T('Somewhere',32,24,78,4),T('between then & now.',36,125,29,11),F(5,32,224,328,502,true),F(6,374,372,193,354,true),l(762),note('A collection of almosts',36,783),note('04',542,783)),
 page(B,T('LOUD',21,5,190,0,W),F(10,29,224,542,403,true),T('quietly.',182,602,102,4,W),note('LIVE RECORDINGS    —    11:48 PM',30,790,W),A('Barcode',448,770,120,42,W)),
 page(W,A('Rectangle',35,36,28,28,B),note('06  /  MINUTES OF SILENCE',307,40),F(4,130,201,340,395,true),T('The space we left',95,636,45,4),note('An unfinished conversation',174,712)),
 page('#dfd8c9',T('sundays',35,23,107,1),note('OUR LITTLE ALBUM    /    VOL. 1',43,152),...pol(16,38,242,254,309,-6),...pol(1,298,347,258,316,6),A('Tape',110,211,114,42,'#b3a78b',-12),T('the days we kept',49,672,47,1,B,-4),note('JUNE — SEPTEMBER',41,784)),
 page(W,note('POSTCARDS   /   FROM THE ROAD',37,35),l(77),F(0,36,107,529,286),F(5,36,408,221,291),F(7,271,408,294,291),T('wish you were here.',51,717,62,1),A('Stamp',484,725,77,83,R,-7)),
 page('#191816',note('ROLL 08    /    24 EXP.',29,33,W),...[14,15,9,10,11,8].map((i,k)=>F(i,29+k%2*277,87+Math.floor(k/2)*218,265,197)),T('Last night',31,745,53,4,W),note('22:16    03:04',423,778,W)),
 page(W,T('In pairs',29,58,81,4),note('TWO VIEWS',450,109),F(12,31,223,261,410,true),F(17,307,223,261,410),note('A.  THEN',32,650),note('B.  NOW',308,650),l(744),note('A study of changing seasons',34,773)),
 page('#e7e4d5',note('BOTANICAL DIARY   /   10',32,30),F(16,36,86,528,452),T('Pressed',37,534,86,4),T('flowers',276,635,73,4),A('Flower',42,671,93,92,'#a38c35'),l(778),note('To remember the way it felt.',34,790)),
 page('#d7d4ce',...pol(13,80,92,438,565,-3),T('keep this one.',137,586,43,1,B,-3),A('Clip',424,52,52,130,B,15),note('POSTSCRIPT   /   12',34,781),note('THE FAMILY ALBUM',406,781)),
 page(P,T('after',29,24,125,4,R),T('you.',308,124,113,4,R),F(18,34,300,531,383,true),T('the tide kept coming in.',36,731,34,11),A('Spark',489,49,55,55,R)),
 page(W,note('DRAFT   005',34,33),note('NEVER SENT',460,33),l(75),T('Dear you,',34,125,62,1),T('I took the long way home.\nThe city was still awake.\nFor a second I thought\nI saw you there.',36,246,27,12),F(14,251,451,314,278,true),A('Tape',340,436,144,34,'#cdbe9a',-4),note('23:07    /    UNFINISHED',37,782)),
 page('#f5e8d4',F(7,0,0,600,459),T('Stay a',34,464,102,4),T('little longer.',36,579,85,4),l(748),note('THE LAST WARM DAY',37,773),note('15',539,773)),
 page(D,T('BLUE',23,11,163,0,W),T('HOUR',208,613,158,0,W),F(15,34,193,532,423),note('02:14 AM',460,144,W),note('I still look\nfor your light.',37,693,W)),
 page(W,note('17  /  ECHOES',34,39),A('Fine line',221,34,341,23,B),...[0,1,2].map(k=>({...F(10,34+k*180,135,169,446,true),fx:.26+k*.24,opacity:1-k*.24})),T('echoes',31,575,116,4),T('a song that stayed.',38,754,29,11)),
 page('#f3eee8',F(3,35,35,529,391),A('Disk',445,380,83,83,'#b64a33'),T('soft landing',32,488,81,4),T('One day, we will call\nthis place home.',38,620,38,1),l(771),note('THE END    /    OR THE BEGINNING',36,786))
 ]
}
