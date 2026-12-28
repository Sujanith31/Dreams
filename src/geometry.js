import * as T from 'three'
import {model} from './dimensions.js'
import {products} from './products.js'
import {mould} from './profiles.js'
import {makeStamp} from './relief.js'

const tau=2*Math.PI
// Each cross-section follows the outside of the mould and returns along the inside.
// A third value on a point models local ambient occlusion at folds and seams.
const forms={
  plate:{
    path:[[0,1.75],[73,1.75],[75,1.25],[76,.24],[77,0],[78,0],[79,.55],[81,2],[84,4],[95,13.8],[98,15.45],[100,16.2],[105,16.45],[111,16.35],[113.7,15.65],[114.5,15.85],[115,16.35],[114.8,17],[114.2,17.46],[111.45,17.88],[106,18],[101,17.9],[99,17.62,.96],[95.65,16.25,.95],[92,13.5,.92],[83,5.9,.85],[79,4.05,.82],[76,3.45,.85],[74,3.25,.94]],
    disc:[74,3.25,112,33]
  },
  lid:{
    path:[[0,12.8],[22,12.8],[24,13.5,.67],[27,19.2],[28.75,19.2],[30,19.2],[31.25,19.2],[32.5,19.2],[33.75,19.2],[36,19.2],[39,4.6,.73],[42.25,4.6,.7],[43.1,.65],[43.5,.15],[44.25,0],[44.8,.27],[45,.92],[44.66,1.75],[44.12,4.95],[43.5,5.74],[42.24,6.1],[40.25,6.17,.85],[39.64,6.56,.7],[38,17.92],[37.4,19.7],[36.7,20.8],[35.6,21.35],[34.5,21.6],[33.75,21.6],[32.5,21.6],[31.25,21.6],[30,21.6],[28.75,21.6],[28,21.6],[27.15,21.35],[26.18,20.5],[24.05,15.5,.84],[23.2,14.98,.78],[22,14.85,.86],[21,14.5,.92],[20,14.5]],
    disc:[20,14.5,36,11]
  }
}
class Surface{
  constructor(){this.vertices=[];this.ao=[];this.faces=[]}
  add(x,y,z,ao=1){this.vertices.push(x,y,z);this.ao.push(ao);return this.ao.length-1}
  quad(a,b,c,d){this.faces.push(a,b,d,b,c,d)}
  connect(a,b,loop=true){
    for(let i=0;i<a.length-(loop?0:1);i++){
      const k=(i+1)%a.length
      this.quad(a[i],a[k],b[k],b[i])
    }
  }
  finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    geo.setAttribute('cavity',new T.Float32BufferAttribute(this.ao,1))
    geo.setIndex(this.faces);geo.computeVertexNormals()
    const n=geo.attributes.normal,p=geo.attributes.position
    // Repair degenerate vertices on a pole.
    for(let i=0;i<n.count;i++){
      if(p.getX(i)**2+p.getZ(i)**2<1e-10)n.setXYZ(i,0,n.getY(i)<0?-1:1,0)
    }
    geo.computeBoundingBox();geo.computeBoundingSphere()
    return geo
  }
}
function revolve(s,item,form,stamp,small,cap=false){
  const draft=small==='draft'
  const path=cap?form.cap:form.path, band=cap?null:form.band
  const ring=stamp?.ring
  const steps=ring?(draft?384:1280):draft?(form.disc?192:112):small?96:cap?384:form.disc?640:192
  const angles=[]
  for(let i=0;i<steps;i++)angles.push((i/steps-.5)*tau)
  if(band&&stamp){
    const half=Math.min(Math.PI,(stamp.span||band[2])/(2*band[4]))
    const m=angles.filter(t=>Math.abs(t)>half)
    const samples=Math.max(draft?176:480,4*Math.ceil((draft?480:1536)*half/(4*Math.PI)))
    // At 360° the first and last columns are the same line. Surface.connect
    // closes the loop, so only emit the first one to keep normals continuous.
    for(let i=0;i<samples;i++)m.push(-half+2*half*i/samples)
    if(half<Math.PI)m.push(half)
    angles.splice(0,angles.length,...m.sort((a,b)=>a-b))
  }
  let prev,previousSlot
  const cut=Math.round(steps*.032)
  const slots=[[],[]]
  const rows=[]
  path.forEach(([r,y,ao=1],i)=>{
    rows.push([r,y,ao])
    if(stamp&&band&&i===band[0]){
      const [,cy,,height]=band,[r1,y1,a1=1]=path[i+1]
      const samples=draft?44:158
      for(let j=0;j<=samples;j++){
        const yp=cy+(j/samples-.5)*height, v=(yp-y)/(y1-y)
        rows.push([r+(r1-r)*v,yp,ao+(a1-ao)*v,true])
      }
    }
  })
  for(const [j,[r,y,ao,marked]] of rows.entries()){
    const row=[]
    const slot=item.id==='lid' && ((j>=4&&j<=8)||(j>=28&&j<=32))
    for(const angle of angles){
      let rad=r,occ=ao,phi=angle
      if(slot && Math.PI-Math.abs(phi)<.48){
        const originalR=r*90/item.d
        const arc=(4+Math.sqrt(Math.max(0,6.25-(originalR-31.25)**2)))/originalR
        const d=Math.PI-Math.abs(phi),k=cut*tau/steps
        const u=d<k?d*arc/k:arc+(d-k)*(.48-arc)/(.48-k)
        phi=Math.sign(phi)*(Math.PI-u)
      }
      if(marked){
        const [off,shade]=stamp(phi*band[4],y-band[1])
        // Radial relief uses the same axis as the measured sidewall.
        rad+=off;occ*=shade
      }
      if(cap&&y>=item.h-(item.clear?4.55:13)&&y<=item.h-1.1)rad-=(item.clear?.16:.34)*Math.pow(.5+.5*Math.cos(80*phi),2)
      if(item.id==='plate'&&r>=95*item.d/230&&r<=113.7*item.d/230){
        const rib=(.5+.5*Math.cos(phi*92))**4
        rad-=rib*.13;occ*=1-rib*.032
      }
      const x=rad*Math.sin(phi),z=rad*Math.cos(phi)
      row.push(s.add(x,y,z,occ))
    }
    if(slot)slots[j<=8?0:1].push(row)
    if(prev && slot && previousSlot){
      for(let i=cut;i<steps-cut;i++)s.quad(prev[i],prev[i+1],row[i+1],row[i])
    }else if(prev)s.connect(prev,row)
    prev=row
    previousSlot=slot
  }
  if(item.id==='lid'){
    // Connect the openings in both surfaces so the sip aperture is actually hollow.
    const loops=slots.map((rings,side)=>{
      if(side)rings.reverse()
      return [...rings[0].slice(-cut),...rings[0].slice(0,cut+1),
        ...rings.slice(1,-1).map(row=>row[cut]),
        ...rings.at(-1).slice(0,cut+1).reverse(),...rings.at(-1).slice(-cut).reverse(),
        ...rings.slice(1,-1).reverse().map(row=>row[steps-cut])]
    })
    s.connect(loops[0],loops[1])
  }
  if(!form.disc)return
  const [radius,y]=form.disc, N=draft?82:small?4:stamp?250:8
  for(let j=1;j<=N;j++){
    // For circular type, the inner disc is flat and only needs a centre fan.
    const r=ring?(j===N?0:radius-form.disc[3]*1.06*j/N):radius*(1-j/N), row=[]
    for(const phi of angles){
      const x=r*Math.sin(phi),z=r*Math.cos(phi)
      const [delta,shade]=ring?stamp(Math.atan2(x,-z)*ring,r-ring):stamp?stamp(x,-z):[0,1]
      row.push(s.add(x,y+delta,z,shade*(1-.065*r/radius)))
    }
    s.connect(prev,row);prev=row
  }
}
// A spoon is lofted through variable-width sections with a dished scoop,
// a rounded grip and a continuous return surface.
function spoon(s,stamp,small,p){
  const sx=p.d/158,sz=p.width/36
  const N=small==='draft'?320:small?128:820,M=small?24:96
  let previous
  for(let i=0;i<=N;i++){
    const x=-79+158*i/N,q=(x+52)/27
    const bowl=x<-25
    const bell=Math.sqrt(Math.max(0,1-q*q))
    let w=bowl?18*bell:5.25+2.25*Math.sin(Math.PI*.5*Math.min(1,(x+25)/76))
    if(x<-20&&x>-52)w=Math.max(w,5.25+(Math.max(0,-x-22)/30)**2*9)
    if(x>71.5)w=Math.sqrt(Math.max(0,7.5**2-(x-71.5)**2))
    const lift=p.well+p.wall+(bowl?0:1.9*Math.sin(Math.PI*Math.min(1,(x+25)/116)))
    const row=[]
    for(let side=0;side<2;side++)for(let k=0;k<=M;k++){
      const u=(side?1:-1)*(2*k/M-1),z=w*u*sz
      const dish=bowl?(p.well+.34)*(bell**2)*(1-u*u):0
      const ridge=.34*(1-u*u)
      const [delta,a]=!side&&stamp?stamp((x-25)*sx,-z):[0,1]
      const y=lift-dish+ridge-(side?p.wall:0)+delta
      row.push(s.add(x*sx,y,z,a*(1-dish*.012)))
    }
    if(previous)s.connect(row,previous)
    previous=row
  }
}
// The editor and the mesh use the same physical patch, even after a resize.
export function markArea(item,form=mould(item,forms[item.id])){
  const [,,span,height]=form?.band||form?.disc||[0,0,74*item.d/158,11.5*item.width/36]
  return {span,height,sideRadius:form?.band?.[4],ringRadius:form?.disc?form.disc[0]-.54*height:undefined}
}
export function createGeometry(item,design,small=false,customStamp=null){
  if(!item.measure)item=model({...design,item:products.findIndex(p=>p.id===item.id)})
  const s=new Surface(),form=mould(item,forms[item.id])
  const stamp=small===true||!design.brand.trim()?null:customStamp||makeStamp(design,markArea(item,form))
  if(item.id==='spoon')spoon(s,stamp,small,item)
  else{
    revolve(s,item,form,stamp,small)
    if(form.cap)revolve(s,item,form,null,small,true)
  }
  const geometry=s.finish()
  geometry.userData={cap:form?.capY??1e4,height:item.h,clear:item.clear,wall:item.wall,floor:item.floor}
  return geometry
}
