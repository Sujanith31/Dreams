// Physical coordinates are millimetres. The substrate sits on the XZ plane at y = 0.
// Only the dimensions marked as reference sizes come from the linked catalogues.
const sucane='https://sucane.in/accessories/'
export const products = [
  {id:'cup',label:'Cup',title:'Coffee Cup',size:'12 oz  ·  355 ml', h:112,d:90,base:60, angle:14,
   profile:[['Rim diameter',90],['Height',112],['Base diameter',60],['Wall thickness',1.4],['Inner opening',82.8]],
   source:'https://www.zhongxinpacking.com/products/12oz-cup/',supplier:'Zhongxin',reference:'12 oz, 90 mm rim, 112 mm height', mark:'Front wall'},
  {id:'bottle',label:'Bottle',title:'Fibre Bottle',size:'500 ml', h:211,d:68,base:60,top:35,angle:10,
   profile:[['Body diameter',68],['Height with cap',211],['Base diameter',60],['Cap diameter',35],['Neck diameter',30],['Wall thickness',2]],
   source:'https://bonitopak.com/500ml-bagasse-paper-pulp-bottle/',supplier:'BonitoPak',reference:'500 ml capacity only',mark:'Front wall'},
  {id:'plate',label:'Plate',title:'Dinner Plate',size:'9 inch  ·  Round', h:18,d:230,base:156,angle:49,
   profile:[['Outer diameter',230],['Height',18],['Foot diameter',156],['Flat centre',148],['Rim width',16],['Wall thickness',1.5]],
   source:'https://sucane.in/bagasse-plate-manufacturers/',supplier:'Sucane Bioware',reference:'230 mm diameter, 18 mm height', mark:'Centre'},
  {id:'bowl',label:'Bowl',title:'Serving Bowl',size:'500 ml  ·  Round', h:55,d:155,base:91,angle:34,
   profile:[['Rim diameter',155],['Height',55],['Foot diameter',91],['Inner opening',141],['Wall thickness',1.6]],
   source:'https://www.pappcoindia.com/collections/tableware/products/500ml-round-bagasse-bowl',supplier:'Pappco Greenware',reference:'500 ml, 155 mm rim, 55 mm height',mark:'Front wall'},
  {id:'lid',label:'Cup Lid',title:'Sip Lid',size:'90 mm  ·  Coffee cup', h:21.6,d:90,base:90,top:76,angle:43,
   profile:[['Outer diameter',90],['Height',21.6],['Crown diameter',76],['Sip slot length',13],['Sip slot width',5],['Wall thickness',1.2]],
   source:sucane,supplier:'Sucane Bioware',reference:'90 mm diameter, 21.6 mm height',mark:'Top panel'},
  {id:'spoon',label:'Spoon',title:'Table Spoon',size:'158 mm  ·  Full size',h:15,d:158,base:36,angle:61,azimuth: -0.42,
   profile:[['Length',158],['Width',36],['Overall height',15],['Handle width',15],['Handle thickness',2.4],['Scoop length',54]],
   source:sucane,supplier:'Sucane Bioware',reference:'158 mm length, 36 mm width',mark:'Handle'}
]
export const shades=[
 {name:'Natural',rgb:[213,174,129]},
 {name:'Wheat',rgb:[234,211,173]},
 {name:'Caramel',rgb:[182,129,80]},
 {name:'Walnut',rgb:[135,90,60]}
]
export const faces=['Serif','Sans','Mono']
export const families=['Georgia, "Times New Roman", serif','Arial, sans-serif','"Courier New", monospace']
export const defaults={item:0, brand:'Bean & Co.', face:0, textLength:null, fontSize:null, wrapDegrees:null, circular:false, relief:-1, depth:0.8, shade:0}
export function markDescription(item,design,letters){
 if(!design.brand.trim())return 'Unbranded'
 if(!letters.degrees)return item.mark
 const position=design.circular?'Circular text on '+item.mark.toLowerCase():item.clear?'Lower wall':'Outer wall'
 return position+' · '+letters.degrees+'° wrap'
}
export function specRows(item,design,letters){
 const rows=[...item.profile]
 if(design.brand.trim()&&letters){
   rows.push(['Text length',letters.textLength],['Font size (letter height)',letters.fontSize])
 }
 rows.push([design.relief===1?'Emboss height':'Deboss depth',design.brand.trim()?design.depth:0])
 return rows
}
export function feature(item,point){
 const {x,y,z}=point,r=Math.hypot(x,z)
 if(item.id==='spoon')return x < -25*item.d/158?'Scoop':'Handle'
 if(item.id==='lid')return y<6?'Rim':r<26*item.d/90?'Top panel':'Crown'
 if(item.id==='plate')return r>99*item.d/230?'Rim':r>74*item.d/230?'Slope':'Centre'
 if(item.isBottle){
   const cap=item.h-(item.clear?17:21)
   return y>=cap?'Cap':y>cap*.9?'Neck':y>cap*(item.clear?.29:.72)?'Shoulder':y<7?'Base':'Body'
 }
 return y>item.h-4?'Rim':y<5?'Base':'Wall'
}
