// Radial cross sections run from the bottom towards the rim, then back along
// the cavity. Marking bands reference real lengths on the outer surface.
function band(path,index,at,width,height){
  const [x,y]=path[index],[u,v]=path[index+1]
  return [index,at,width,height,x+(u-x)*(at-y)/(v-y)]
}

function cup({h,d,wall:t,base}){
  const b=base/2,r=d/2,a=r-2.2,c=b+.6
  const path=[[0,2.4],[b-2.5,2.4],[b-2,2,.7],[b-1.85,.5,.84],[b-1,0],[b-.3,.12],[b,.6],[b+.38,4.6],[b+.35,5,.8],[b+.08,5.25,.68],[b+.15,5.7,.88],[c,6.5],[a,h-5,.95],[a,h-4.2,.62],
    [r-1.2,h-4,.78],[r-.5,h-3.6],[r-.12,h-3],[r,h-2.14],[r-.2,h-1.1],[r-.85,h-.36],[a,h],[a-t*.65,h-.18],[a-t,h-.7],[a-t,h-5,.84],
    [c-t,6.5,.51],[b-t,3.35+t,.48],[b-t-1,2.55+t,.5],[b-t-2,2.4+t,.54],[0,2.4+t,.6]]
  return {path,band:band(path,11,h*.51,d*.72,Math.min(h*.26,d*.22))}
}
function bowl({h,d,wall:t,base}){
  const b=base/2,r=d/2,a=r-5.4,c=b+(a-b)*.38,f=1.45+t
  const yy=q=>f+q*(h-f)
  const path=[[0,1.45],[b-5,1.45],[b-3,.12],[b-2,0],[b,0],[b+1,.35],[b+2,1.1],[b+3,yy(.04)],[c,yy(.16)],[a-3,yy(.73)],[a,yy(.87),.94],[a,h-3,.8],
    [r-1.5,h-2.9,.83],[r-.4,h-2.4],[r,h-1.5],[r-.3,h-.65],[r-1.15,h-.12],[a,h],[a-.75*t,h-.35],[a-t,h-1.1],[a-t,h-3,.96],[a-t,yy(.87),.94],[a-t-3,yy(.73),.89],[c-t,yy(.16),.66],[b+3-t,yy(.04),.6],[b-t,f,.57],[0,f,.74]]
  return {path,band:band(path,8,yy(.45),d*.535,Math.min((h-f)*.5,d*.145))}
}

function bottle(p){
  const {h,d,top,neck,wall:t,clear,floor}=p
  const r=d/2,n=neck/2,c=top/2,foot=p.base/2,capY=h-(clear?17:21)
  const path=[[0,1.4],[foot-4,1.4],[foot-2,.45],[foot-1,0],[foot,0],[foot+(r-foot)*.6,.55],[r-.2,2],[r,4.8]]
  if(clear){
    path.push([r,5.25],[r,6.25],[r,8.25],[r,10])
  }
  const start=path.length-1
  // The clear sample follows the supplied tall silhouette. The control points
  // specify the fraction of the rise and the radius left above the neck.
  const keys=clear?[[.29,1],[.365,.97],[.45,.87],[.56,.65],[.689,.36],[.785,.18],[.88,.064],[.96,.008],[1,0]]:
                   [[.72,1],[.765,.968],[.824,.78],[.902,.29],[.943,.099],[.98,.01],[1,0]]
  const rise=capY-3
  path.push([r,rise*keys[0][0]])
  const slope=i=>i===0||i===keys.length-1?0:(keys[i+1][1]-keys[i-1][1])/(keys[i+1][0]-keys[i-1][0])
  for(let i=0;i<keys.length-1;i++){
    const [y0,a]=keys[i],[y1,b]=keys[i+1],dy=y1-y0
    for(let j=1;j<=8;j++){
      const u=j/8,k=u*u*(3-2*u)
      const q=a*(1-k)+b*k+dy*u*(1-u)*(slope(i)*(1-u)-slope(i+1)*u)
      path.push([n+(r-n)*q,(y0+u*dy)*rise])
    }
  }
  const inner=path.slice(start+1).reverse().map(([x,y])=>[x-t,y])
  path.push([n+.88,capY-2.7],[n+1,capY-2.25],[n+.9,capY-1.7],[n,capY-1.45,.76],[n,capY+.55],[n-t,capY+.55],...inner,
    [r-t,1.4+floor+1.7],[r-t-.55,1.4+floor+.5],[r-t-1.8,1.4+floor],[0,1.4+floor])
  const cap=[[0,capY,.65],[c-1,capY,.78],[c-.26,capY+.22],[c,capY+.65],[c,capY+1.05],[c-.42,capY+1.65],[c-.66,capY+2.5],[c-.62,capY+4.25],[c-.42,capY+4.75],[c-.68,capY+5.05,.58],
    [c-.59,capY+5.45,.83],[c-.25,capY+6],[c-.3,capY+7],[c-.66,capY+8.1],[c-.67,h-5.3],[c-.1,h-4.95],[c,h-4.55],[c,h-1.1],[c-.17,h-.57],[c-.8,h-.08],[c-1.3,h],[c-2,h-.13],[0,h-.13]]
  if(!clear)cap[13][1]=capY+6.8
  return {path,cap,capY,band:band(path,start,clear?rise*.175:h*.39,d*.93,Math.min(d*.31,rise*.165))}
}
export function mould(p,reference){
  if(p.id==='cup')return cup(p)
  if(p.id==='bowl')return bowl(p)
  if(p.isBottle)return bottle(p)
  const {d,h,wall:t,well}=p
  if(p.id==='plate'){
    const s=d/230,f=1.75+t
    const path=reference.path.map(([x,y,a],i)=>{
      const upper=f+(y-3.25)/14.75*well
      const Y=i<7?y:i<16?1.75+(y-1.75)/14.75*well:upper
      return [x*s,Y,a]
    })
    return {path,disc:[74*s,f,112*s,33*s]}
  }
  if(p.id==='lid'){
    const s=d/90,deck=h-well
    const path=reference.path.map(([x,y,a],i)=>{
      let Y
      if(i<=1)Y=deck-t
      else if(i===2)Y=deck-t+.65
      else if(i<=9)Y=h-t
      else if(i<=11)Y=6.1-t
      else if(i<=22)Y=y
      else if(i<=34)Y=h-(21.6-y)
      else Y=deck+(y-14.5)/7.1*well
      return [x*s,Y,a]
    })
    return {path,disc:[20*s,deck,36*s,11*s]}
  }
}
