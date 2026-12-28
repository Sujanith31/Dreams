import {products,shades,defaults} from './products.js'

// All editable measurements and all model coordinates are in millimetres.
// Value, lower limit, upper limit and step are preview settings, not tooling limits.
const control=(key,label,value,min,max,step=.1)=>({key,label,value,min,max,step})
const wall=(n,min=.8,max=2.6)=>control('wall','Wall thickness',n,min,max)
const diameter=(n,min,max,label='Outer diameter')=>control('d',label,n,min,max,.5)
const height=(n,min,max,label='Height')=>control('h',label,n,min,max,.5)
const bottleFields=(clear)=>[
  diameter(68,50,100,'Body diameter'),height(clear?246:211,155,335,'Height with cap'),
  control('neck','Neck diameter',clear?21:30,16,36,.5),
  clear?wall(.6,.3,2):wall(2,1,3.5),
  control('floor','Base thickness',clear?3.5:2.8,1,7)
]
export const fields={
  cup:[diameter(90,65,120,'Rim diameter'),height(112,64,175),wall(1.4)],
  bottle:bottleFields(false),clear:bottleFields(true),
  plate:[diameter(230,125,330),control('well','Dish depth',14.75,6,35,.25),control('wall','Plate thickness',1.5,.8,3)],
  bowl:[diameter(155,95,240,'Rim diameter'),control('well','Bowl depth',51.95,23,100,.05),wall(1.6,.8,3)],
  lid:[diameter(90,65,115),control('h','Height',21.6,17,32),control('well','Top recess depth',7.1,3,9),wall(1.2,.7,1.8)],
  spoon:[control('d','Length',158,110,225,.5),control('width','Scoop width',36,25,55,.5),control('well','Scoop depth',10.36,5,17,.02),control('wall','Thickness',2.4,1.2,4)]
}
const clearBottle={id:'clear',label:'Bottle',title:'Clear Bottle',angle:4,mark:'Lower front wall'}
export const round=n=>+n.toFixed(2)
export function modelId(d){
  return d.item===1&&d.bottle==='clear'?'clear':products[d.item].id
}
export function values(id,input={}){
  return Object.fromEntries(fields[id].map(({key,value,min,max,step})=>{
    const n=Number.isFinite(input?.[key])?input[key]:value
    return [key,round(Math.min(max,Math.max(min,min+Math.round((n-min)/step)*step)))]
  }))
}
export function preset(id,scale){
  const v=values(id)
  for(const k of ['d','h','width','well'])if(k in v)v[k]*=scale
  return values(id,v)
}
export function maxRelief(v,relief){
  return relief===1?1.2:Math.max(.1,Math.min(1.2,Math.floor(v.wall*7.5)/10))
}
export function normaliseDesign(input){
  const d={...defaults,...input}
  if(!Number.isInteger(d.item)||!products[d.item])d.item=0
  d.bottle=d.bottle==='clear'&&d.item===1?'clear':'fibre'
  const id=modelId(d)
  d.circular=(id==='plate'||id==='lid')&&d.circular===true
  const canWrap=d.circular||['cup','bottle','clear','bowl'].includes(id)
  if(!canWrap||![90,180,270,360].includes(d.wrapDegrees))d.wrapDegrees=null
  d.measure=values(id,d.measure)
  d.depth=Math.max(.1,Math.min(maxRelief(d.measure,d.relief),Number(d.depth)||.1))
  return d
}
export function model(d){
  const id=modelId(d),base=id==='clear'?clearBottle:products[d.item]
  const v=values(id,d.measure),{d:dia,wall:t,well,neck,floor}=v
  const p={...base,...v,measure:v,clear:id==='clear',isBottle:d.item===1}
  const changed=fields[id].some(f=>v[f.key]!==f.value)
  p.material=p.clear?'Clear biopolymer concept':'Sugarcane bagasse'
  p.finish=p.clear?'Clear PET-style · Silver cap':shades[d.shade??0].name
  p.modified=changed
  if(id==='cup'){
    p.base=round(dia*2/3)
    p.profile=[['Rim diameter',dia],['Height',v.h],['Base diameter',p.base],['Wall thickness',t],['Inner opening',dia-4.4-2*t],['Inside depth',v.h-2.4-t]]
  }
  if(p.isBottle){
    p.base=round(dia*(p.clear?.94:60/68))
    p.top=neck+(p.clear?7:5)
    p.profile=[['Body diameter',dia],['Height with cap',v.h],['Base diameter',p.base],['Cap diameter',p.top],['Neck diameter',neck],['Wall thickness',t],['Base thickness',floor],['Inner diameter',dia-2*t]]
  }
  if(id==='plate'||id==='bowl'){
    const plate=id==='plate'
    p.h=round(well+t+(plate?1.75:1.45))
    p.base=round(dia*(plate?156/230:91/155))
    p.profile=[[plate?'Outer diameter':'Rim diameter',dia],['Height',p.h],['Foot diameter',p.base],['Inside depth',well],['Thickness',t],
      ...(plate?[['Flat centre',dia*148/230],['Rim width',dia*16/230]]:[['Inner opening',dia-10.8-2*t]])]
  }
  if(id==='lid'){
    p.base=dia;p.top=round(dia*76/90)
    p.profile=[['Outer diameter',dia],['Height',v.h],['Crown diameter',p.top],['Top recess depth',well],['Sip slot length',13*dia/90],['Sip slot width',5*dia/90],['Wall thickness',t]]
  }
  if(id==='spoon'){
    p.h=round(well+t+2.24);p.base=v.width
    p.profile=[['Length',dia],['Width',v.width],['Overall height',p.h],['Scoop depth',well],['Handle width',v.width*15/36],['Thickness',t],['Scoop length',54*dia/158]]
  }
  p.profile=p.profile.map(([label,n])=>[label,round(n)])
  if(changed||p.clear)p.size=id==='spoon'?dia+' × '+v.width+' mm':'Ø '+dia+' × '+p.h+' mm'
  return p
}
