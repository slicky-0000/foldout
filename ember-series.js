// An additional orange edition. Existing templates and project artwork stay unchanged.
const EmberSeries=(()=>{
 const names=Array.from({length:8},(_,i)=>'Ember · '+['Cover','Motion','Dot study','Tension','Systems','Section','Edition','Colophon'][i])
 const colors={
  '#172ddd':'#a93610','#ff501e':'#df5a21','#faf5e7':'#fcf0dd',
  '#171715':'#38251b','#ddff54':'#f8ae59','#a41c24':'#a23a17','#fbc1bd':'#f6c3a0'
 }
 function recolor(value){
  if(typeof value==='string')return colors[value]||value.replaceAll('Forma','Ember').replaceAll('FORMA','EMBER')
  if(Array.isArray(value))return value.map(recolor)
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,recolor(v)]))
  return value
 }
 function add(pages,labels){pages.push(...pages.slice(68,76).map(recolor));labels.push(...names)}
 return {add}
})()
