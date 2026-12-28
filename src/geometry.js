import * as T from 'three'
import {makeStamp} from './relief.js'

const tau=2*Math.PI
// Each cross-section follows the outside of the mould and returns along the inside.
// A third value on a point models local ambient occlusion at folds and seams.
const forms={
  cup:{
    path:[[0,2.4],[27.5,2.4],[28,2.1,.75],[28.1,.65,.8],[28.4,.15],[29,0],[29.6,.1],[30,.6],[30,1.5],[30.38,4.6],[30.33,5,.8],[30.08,5.2,.67],[30.04,5.65,.85],[30.4,6.1],[30.6,6.5],[42.55,106,.92],[42.65,107.1,.76],[42.6,107.8,.59],[43.65,107.98,.76],[44.35,108.36],[44.82,109.02],[45,109.86],[44.88,110.64],[44.46,111.35],[43.8,111.82],[42.9,112],[42.22,111.9],[41.72,111.55],[41.46,111.02],[41.4,110.36],[41.36,108.3,.9],[41.15,106,.84],[29.22,6.5,.5],[28.94,5.2,.47],[28.5,4.4,.47],[27.86,4,.48],[26.5,3.8,.5],[0,3.8,.6]],
    band:[14,57,65,19,36.7]
  },
  bottle:{
    path:[[0,2],[26,2],[27,.5],[28,0],[30,0],[31.5,.5],[33,2],[33.8,4],[34,7],[34,137],[33.88,140],[33.48,143],[32.55,146],[31.28,149],[29.5,152],[20.2,165],[18,168.7],[16.3,172.5],[15.45,176.4],[15.1,180],[15,186,.8],[16.05,186.25,.75],[16.4,186.8],[16.32,188],[15,188.3,.7],[15,191,.46],[0,191]],
    band:[8,83,66,23,34],
    cap:[[0,190,.48],[16,190,.65],[17.1,190.45,.85],[17.5,191.2,.9],[17.45,194],[17.22,194.4,.56],[16.85,194.85,.45],[17.2,195.15,.78],[17.5,195.5],[17.5,196],[17.5,209.65],[17.15,210.25],[16.5,210.75],[15.6,211],[14,211],[13.1,210.7,.92],[12.4,210.55],[0,210.55]]
  },
  bowl:{
    path:[[0,1.45],[40,1.45],[41,.55],[42,0],[45.5,0],[47,.42],[48,1.3],[48.5,2.1],[49,3.5],[52,7],[56,12],[68.55,38],[70.6,44],[72,50.1,.93],[72.6,51.2,.78],[76,51.45,.85],[77,52.1],[77.5,53],[77.4,53.85],[76.8,54.6],[75.5,55],[72.8,55],[71.65,54.68],[70.95,53.92],[70.65,52.9],[70.5,51.5],[69,44,.95],[66.95,38,.86],[54.4,12,.66],[51,7.7,.6],[48.8,5.45,.55],[46.2,4,.56],[42,3.05,.58],[0,3.05,.74]],
    band:[10,25,83,19,62]
  },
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
  const path=cap?form.cap:form.path, band=cap?null:form.band
  const steps=small?96:cap?384:form.disc?640:192
  const angles=[]
  for(let i=0;i<steps;i++)angles.push((i/steps-.5)*tau)
  if(band&&stamp){
    const half=band[2]/(2*band[4])
    const m=angles.filter(t=>Math.abs(t)>half)
    for(let i=0;i<=480;i++)m.push(-half+2*half*i/480)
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
      for(let j=0;j<=158;j++){
        const yp=cy+(j/158-.5)*height, v=(yp-y)/(y1-y)
        rows.push([r+(r1-r)*v,yp,ao+(a1-ao)*v,true])
      }
    }
  })
  for(const [r,y,ao,marked] of rows){
    const row=[]
    const slot=item.id==='lid' && r>=28.75 && r<=33.75 && (y===19.2 || y===21.6)
    for(const angle of angles){
      let rad=r,occ=ao,phi=angle
      if(slot && Math.PI-Math.abs(phi)<.48){
        const arc=(4+Math.sqrt(Math.max(0,6.25-(r-31.25)**2)))/r
        const d=Math.PI-Math.abs(phi),k=cut*tau/steps
        const u=d<k?d*arc/k:arc+(d-k)*(.48-arc)/(.48-k)
        phi=Math.sign(phi)*(Math.PI-u)
      }
      if(marked){
        const [off,shade]=stamp(phi*band[4],y-band[1])
        const slope=(path[band[0]+1][0]-path[band[0]][0])/(path[band[0]+1][1]-path[band[0]][1])
        rad+=off*Math.hypot(1,slope);occ*=shade
      }
      if(cap&&y>=196&&y<=209.65)rad-=.34*Math.pow(.5+.5*Math.cos(96*phi),2)
      if(item.id==='plate'&&r>=95&&r<=113.7){
        const rib=(.5+.5*Math.cos(phi*92))**4
        rad-=rib*.13;occ*=1-rib*.032
      }
      const x=rad*Math.sin(phi),z=rad*Math.cos(phi)
      row.push(s.add(x,y,z,occ))
    }
    if(slot)slots[y===19.2?0:1].push(row)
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
  const [radius,y,span,h]=form.disc, N=small?4:stamp?250:8
  for(let j=1;j<=N;j++){
    const r=radius*(1-j/N), row=[]
    for(const phi of angles){
      const x=r*Math.sin(phi),z=r*Math.cos(phi)
      const [delta,shade]=stamp?stamp(x,-z):[0,1]
      row.push(s.add(x,y+delta,z,shade*(.935+.065*(j/N))))
    }
    s.connect(prev,row);prev=row
  }
}
// A spoon is lofted through variable-width sections with a dished scoop,
// a rounded grip and a continuous return surface.
function spoon(s,stamp,small){
  const N=small?128:820,M=small?24:96
  let previous
  for(let i=0;i<=N;i++){
    const x=-79+158*i/N,q=(x+52)/27
    const bowl=x<-25
    const bell=Math.sqrt(Math.max(0,1-q*q))
    let w=bowl?18*bell:5.25+2.25*Math.sin(Math.PI*.5*Math.min(1,(x+25)/76))
    if(x<-20&&x>-52)w=Math.max(w,5.25+(Math.max(0,-x-22)/30)**2*9)
    if(x>71.5)w=Math.sqrt(Math.max(0,7.5**2-(x-71.5)**2))
    const lift=bowl?12.5:12.5+2.15*Math.sin(Math.PI*Math.min(1,(x+25)/116))
    const row=[]
    for(let side=0;side<2;side++)for(let k=0;k<=M;k++){
      const u=(side?1:-1)*(2*k/M-1),z=w*u
      const dish=bowl?10.7*(bell**2)*(1-u*u):0
      const ridge=.34*(1-u*u)
      const [delta,a]=!side&&stamp?stamp(x-25,-z):[0,1]
      const y=lift-dish+ridge-(side?(bowl?2.14:2.4):0)+delta
      row.push(s.add(x,y,z,a*(1-dish*.012)))
    }
    if(previous)s.connect(row,previous)
    previous=row
  }
}
export function createGeometry(item,design,small=false,customStamp=null){
  const s=new Surface(),form=forms[item.id]
  const [,,span,h]=form?.band||form?.disc||[0,0,74,11.5]
  const stamp=small||!design.brand.trim()?null:customStamp||makeStamp(design,span,h)
  if(item.id==='spoon')spoon(s,stamp,small)
  else{
    revolve(s,item,form,stamp,small)
    if(form.cap)revolve(s,item,form,null,small,true)
  }
  return s.finish()
}
