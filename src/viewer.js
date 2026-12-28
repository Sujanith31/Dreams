import {model} from './dimensions.js'
import * as T from 'three'
import {products,feature,shades} from './products.js'
import {createGeometry} from './geometry.js'
import {makeRenderer} from './pulp.js'

const $=s=>document.querySelector(s),rad=Math.PI/180,clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
export function studio(design,icon){
 const canvas=$('#view'),stage=$('.stage'),svg=$('#measures'),box=$('#inspect')
 const renderer=makeRenderer(canvas)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,3000)
 const mesh=new T.Mesh(new T.BufferGeometry(),renderer.mat)
 scene.add(mesh)
 const ray=new T.Raycaster()
 let item,W,H,angle,yaw,zoom,px,midY,midX,show=true,marks=[],frame
 function cameraSetup(w,h,s,cx,cy,tilt,rot){
   const y=item.h*.5
   camera.position.set(Math.cos(tilt)*Math.sin(rot)*850,y+Math.sin(tilt)*850,Math.cos(tilt)*Math.cos(rot)*850)
   camera.lookAt(0,y,0)
   camera.left=-cx/s;camera.right=(w-cx)/s;camera.top=cy/s;camera.bottom=(cy-h)/s
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function rebuild(draft=false){
   mesh.geometry.dispose()
   mesh.geometry=createGeometry(item,design,draft)
 }
 function set(){item=model(design);rebuild();home()}
 function home(){
   yaw=item.azimuth||0;angle=item.angle*rad;zoom=1;clear();draw()
 }
 function clear(){marks=[];box.hidden=true}
 function resize(){
   W=stage.clientWidth;H=stage.clientHeight
   draw()
 }
 function project(v){
   const p=v.clone().project(camera)
   return [(p.x+1)*W/2,(1-p.y)*H/2]
 }
 function draw(){
   if(!W||!H||!item)return
   const flat=item.id==='spoon',small=W<620, tiny=W<470
   const bounds=a=>{
     const drop=item.h*Math.cos(a)*.5, sine=Math.abs(Math.sin(a))*.5
     const rim=(item.top||item.d)*sine, base=item.base*sine
     return [Math.max(drop+rim,base-drop),Math.max(drop+base,rim-drop,item.d*sine-drop*.2)]
   }
   const needY=flat?item.d*.51+item.base+item.h*.5:bounds(item.angle*rad).reduce((a,b)=>a+b)
   const [upper,lower]=bounds(angle)
   const availableY=Math.max(100,H-(tiny?177:Math.min(H*.35,202))),availableX=W-(tiny?118:small?243:256)
   const scale=Math.min(availableY/needY,(flat?W-105:availableX)/item.d,(flat?.8:item.h>item.d?.55:.73)*W/item.d)
   // Keep smaller presets visibly smaller while retaining framing for oversized parts.
   const original=model({...design,measure:{}})
   const relative=Math.max(item.d/original.d,(flat?item.base:item.h)/(flat?original.base:original.h))
   px=scale*zoom*clamp(.92*Math.pow(relative,.45),.72,1)
   midX=W/2-(tiny?8:flat?0:22)
   midY=H/2+(upper-lower)*px*.5-(tiny?0:5)
   if(flat)midY=H/2-4
   cameraSetup(W,H,px,midX,midY,angle,yaw)
   renderer.draw(scene,camera,mesh,design.shade,item.id,W,H,Math.min(renderer.gl?2:1.5,devicePixelRatio||1.5))
   shadows()
   dimensions()
   const mini=$('#return-preview')
   if(mini && mini.hidden===false){
     const c=mini.querySelector('canvas'),ctx=c.getContext('2d')
     const res=canvas.width/W
     const k=Math.min(c.width/(item.d*px*1.08),c.height/(needY*px*1.15))
     ctx.clearRect(0,0,c.width,c.height)
     ctx.drawImage(canvas,c.width/2-midX*k,c.height/2-midY*k,W*k,H*k)
   }
 }
 function shadows(){
   const spoon=item.id==='spoon',s=Math.abs(Math.sin(angle))
   let dx=spoon?item.d*.84:item.base
   const base=project(new T.Vector3(spoon?-item.d*47/158:0,angle>=0?0:item.h,0))
   const x=base[0],y=base[1],w=px*dx,h=w*s
   function place(selector,cx,cy,width,height,opacity){
     const target=$(selector).style
     target.left=cx+'px';target.top=cy+'px';target.width=width+'px';target.height=height+'px';target.opacity=opacity
   }
   const castLen=(item.h*.72+item.d*.23)*px,visible=angle<0?0:1
   place('.cast',x+castLen*.58,y-castLen*.045,castLen*1.7+item.d*px,spoon?40:(w*.23+h*1.7),visible*(item.clear?.19:.56))
   place('.contact',x+w*.06,y,w*(spoon?.53:1.56),spoon?60:h*1.65+w*.12,visible*(item.clear?.5:.75))
   place('.grounding',x,y+2,w*(spoon?.35:1.24),spoon?46:h*1.36+w*.035,visible*(item.clear?.55:.92))
 }
 function dimensions(){
   let body=''
   const l=(x,y,a,b,dash=false)=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="#785c43" fill="none" stroke-width="1" '+(dash?'stroke-dasharray="3 4" opacity=".7"':'opacity=".87"')+'/>'
   const tag=(x,y,t)=>{
     const w=(W<480?6.15:7.15)*t.length+20
     x=clamp(x,w/2+4,W-w/2-4);y=clamp(y,15,H-15)
     return '<g transform="translate('+x+' '+y+')"><rect x="'+(-w/2)+'" y="-13" height="26" width="'+w+'" rx="7" fill="#fffdf7" fill-opacity=".96"/><text text-anchor="middle" y="4.5">'+t+'</text></g>'
   }
   function bar(x1,y1,x2,y2,offset,txt){
     const d=Math.hypot(y2-y1,x2-x1)||1,x=(y1-y2)/d,y=(x2-x1)/d
     const a=x1+x*offset,b=y1+y*offset,c=x2+x*offset,e=y2+y*offset
     if(Math.min(a,c)<3||Math.max(a,c)>W-3||Math.min(b,e)<12||Math.max(b,e)>H-20)return
     body+=l(x1,y1,a,b,true)+l(x2,y2,c,e,true)+l(a,b,c,e)
     for(const [u,v] of [[a,b],[c,e]])body+=l(u-x*5,v-y*5,u+x*5,v+y*5)
     body+=tag((a+c)/2,(b+e)/2,txt)
   }
   if(show){
     if(item.id==='spoon'){
       const P=(x,z)=>project(new T.Vector3(x,item.well+item.wall,z))
       const a=item.d/2,b=item.base/2,scoop=item.d*27/158
       const top=angle>0?-1:1
       bar(...P(-a,0),...P(a,0),(-b*px*Math.abs(Math.sin(angle))-29),item.d+' mm')
       if(Math.abs(Math.sin(angle))>.19)bar(...P(scoop-a,b*top),...P(scoop-a,-b*top),(scoop*px+23),item.base+' mm')
     }else{
       const R=item.d*px/2,B=item.base*px/2,T=(item.top||item.d)*px/2
       const C=Math.abs(Math.cos(angle)),S=Math.abs(Math.sin(angle))
       const top=midY-item.h*px*C/2,base=midY+item.h*px*C/2
       const gap=W<470?22:30
       const width=item.isBottle?R:T
       const topY=item.isBottle?top+item.h*px*C*(item.clear?.73:.36):top
       bar(midX-width,topY,midX+width,topY,Math.min(topY,top-T*S,base-B*S)-gap-topY,'Ø '+(item.isBottle?item.d:item.top||item.d)+' mm')
       if(C>.22){
         bar(midX-B,base,midX+B,base,Math.max(base+B*S,top+T*S,base+R*S-item.h*px*C*.6)+gap-base,'Ø '+item.base+' mm')
         const edge=midX+R, gapX=W<470?33:W<680?41:55
         const right=edge+gapX
         if(right<W-(W<470?19:75)&&base-top>3){
           body+=l(midX+T+2,top,right,top,true)+l(midX+B+2,base,right,base,true)
           body+=l(right,top,right,base)+l(right-5,top,right+5,top)+l(right-5,base,right+5,base)
           if(base-top<40){
             body+=l(right,top,right,top-24,true)+tag(right,top-27,item.h+' mm')
           }else body+=tag(right,midY,item.h+' mm')
         }
       }
     }
   }
   if(show && $('#sizing')?.hidden===false && !pointers.size && !marks.length && W>580 && zoom<=1.1){
     const point=item.id==='spoon'?new T.Vector3(item.d*.36,item.h,0):
       new T.Vector3(-item.d*.39*Math.cos(yaw),item.h*(item.clear?.26:item.id==='plate'?.68:.53),item.d*.39*Math.sin(yaw))
     const [x,y]=project(point)
     const sampleRay=new T.Raycaster()
     sampleRay.setFromCamera(new T.Vector2(2*x/W-1,1-2*y/H),camera)
     const onObject=sampleRay.intersectObject(mesh,false).length>0
     const text='Thickness '+item.wall+' mm'
     const target=Math.max(75,midX-item.d*px*.5-103)
     const cy=item.id==='spoon'?Math.min(H-63,midY+65):y
     if(onObject && x>target+69 && cy>84 && cy<H-57){
       body+=l(x,y,target+55,cy,true)+tag(target,cy,text)
       body+='<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="#72452b" stroke="#fff" stroke-width="1.4"/>'
     }
   }
   const pts=marks.map(project)
   if(pts.length===2){
     body+=l(...pts[0],...pts[1])
     body+=tag((pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2,marks[0].distanceTo(marks[1]).toFixed(1)+' mm')
   }
   pts.forEach(([x,y])=>body+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="#6a3822" stroke="#fff" stroke-width="2"/>')
   svg.innerHTML=body
 }
 function inspect(clientX,clientY){
   const b=canvas.getBoundingClientRect()
   ray.setFromCamera(new T.Vector2((clientX-b.x)/W*2-1,1-(clientY-b.y)/H*2),camera)
   const hit=ray.intersectObject(mesh,false)[0]
   if(!hit){clear();dimensions();return}
   const p=hit.point
   if(marks.length===2)clear()
   marks.push(p)
   const spoon=item.id==='spoon'
   const detail=spoon?'From tip '+(p.x+item.d/2).toFixed(1)+' mm':'From axis '+Math.hypot(p.x,p.z).toFixed(1)+' mm'
   const coords='X '+p.x.toFixed(1)+' · Y '+p.y.toFixed(1)+' · Z '+p.z.toFixed(1)+' mm'
   box.innerHTML='<button aria-label="Clear measurement" data-action="clear">'+icon('close')+'</button>'+
    (marks.length===1?'<strong>'+feature(item,p)+' · '+detail+'</strong>'+coords+'<small>Choose another point to measure distance.</small>':
     '<strong>'+marks[0].distanceTo(p).toFixed(1)+' mm between points</strong>'+feature(item,marks[0])+' to '+feature(item,p)+' · Straight line<small>Choose a point to start again.</small>')
   box.innerHTML+='<button class="all-dims" data-action="specs">All dimensions</button>'
   box.classList.toggle('upper',clientY>b.y+b.height*.58)
   box.hidden=false;dimensions()
 }
 function requestDraw(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
 const pointers=new Map()
 let dragged=false,travel=0
 const pinch=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.onpointerdown=e=>{
   if(e.button!==0)return
   canvas.setPointerCapture(e.pointerId)
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});travel=0;dragged=pointers.size>1
 }
 canvas.onpointermove=e=>{
   if(!pointers.has(e.pointerId))return
   const old=pointers.get(e.pointerId),dx=e.clientX-old.x,dy=e.clientY-old.y
   travel+=Math.abs(dx)+Math.abs(dy)
   const distance=pointers.size===2?pinch():0
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(travel>4)dragged=true
   if(!dragged)return
   if(distance>0)zoom=clamp(zoom*pinch()/distance,.55,4.5)
   else {yaw-=dx*.009;angle=clamp(angle+dy*.008,-1.565,1.565)}
   requestDraw()
 }
 canvas.onpointerup=e=>{
   if(!pointers.has(e.pointerId))return
   pointers.delete(e.pointerId)
   if(!dragged)inspect(e.clientX,e.clientY)
   else requestDraw()
 }
 canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
 function magnify(f){zoom=clamp(zoom*f,.55,4.5);requestDraw()}
 canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-.0018*e.deltaY))},{passive:false})
 canvas.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','=','-'].includes(e.key))return
   e.preventDefault()
   if(e.key==='Home')return home()
   if(e.key==='+'||e.key==='=')return magnify(1.18)
   if(e.key==='-')return magnify(.85)
   if(e.key==='ArrowUp'||e.key==='ArrowDown')angle=clamp(angle+(e.key==='ArrowUp'?.13:-.13),-1.565,1.565)
   else yaw+=e.key==='ArrowLeft'?.16:-.16
   requestDraw()
 }
 $('#dimension').onclick=e=>{show=!show;e.currentTarget.setAttribute('aria-checked',show);dimensions()}
 function expand(){
   const full=stage.classList.toggle('full'),btn=$('.expand')
   btn.innerHTML=icon(full?'shrink':'expand')
   btn.title=full?'Exit expanded view':'Expand viewer';btn.setAttribute('aria-label',btn.title);resize()
 }
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!$('dialog').open){
     if(marks.length){clear();dimensions()}
     else if(stage.classList.contains('full'))expand()
   }
 })
 const actions={clear(){clear();dimensions()},reset:home,plus:()=>magnify(1.24),minus:()=>magnify(1/1.24),expand,
   turn(){clear();yaw+=Math.PI/2;requestDraw()}}
 // Each selector image is a small render of its actual product mesh.
 const thumbs={}
 function thumbnails(){
   const tile=document.createElement('canvas')
   tile.width=300;tile.height=200
   const ctx=tile.getContext('2d')
   for(const base of [...products,model({...design,item:1,measure:{},bottle:'clear'})]){
     const i=base.clear?1:products.indexOf(base)
     const p=base.clear?base:model({...design,item:i,bottle:'fibre',measure:{}})
     item=p
     const flat=p.id==='spoon'
     const a=flat?1.06:['plate','lid','bowl'].includes(p.id)?.44:.28
     const turn=flat?-.57:0
     const s=Math.min(244/p.d,flat?1.38:165/(p.h*Math.cos(a)+(p.d+p.base)/2*Math.sin(a)))
     mesh.geometry.dispose();mesh.geometry=createGeometry(p,design,true)
     cameraSetup(300,200,s,150,100,a,turn)
     renderer.draw(scene,camera,mesh,0,p.id,300,200,1)
     ctx.clearRect(0,0,300,200)
     ctx.save()
     const y=flat?143:100+p.h*s*.5*Math.cos(a)
     ctx.translate(flat?127:157,y)
     if(flat)ctx.rotate(-.49)
     ctx.scale((flat?100:p.d*s*.68),flat?18:Math.max(12,p.base*s*.14))
     const shadow=ctx.createRadialGradient(0,0,0,0,0,1)
     shadow.addColorStop(0,'#69380c5c');shadow.addColorStop(1,'#69380c00')
     ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore()
     ctx.drawImage(canvas,0,0)
     thumbs[p.id]=tile.toDataURL()
     document.querySelectorAll('.product img')[i].src=thumbs[p.id]
   }
   tile.width=tile.height=128
   for(const [i,shade] of shades.entries()){
     ctx.fillStyle='rgb('+shade.rgb.join(',')+')';ctx.fillRect(0,0,128,128)
     ctx.globalCompositeOperation='overlay'
     ctx.drawImage(renderer.tile,0,0,185,185,0,0,128,128)
     ctx.globalCompositeOperation='source-over'
     document.querySelectorAll('#shade button')[i].style.backgroundImage='url('+tile.toDataURL()+')'
   }
 }
 thumbnails();set();resize()
 new ResizeObserver(resize).observe(stage)
 return {set,thumbs,actions,update(draft=false){clear();item=model(design);rebuild(draft?'draft':false);requestDraw()},redraw:requestDraw,
    snapshot(){
      draw()
      const c=document.createElement('canvas'),ct=c.getContext('2d')
      c.width=920;c.height=Math.round(920*H/W)
      ct.fillStyle='#f3e9db';ct.fillRect(0,0,c.width,c.height)
      ct.drawImage(canvas,0,0,c.width,c.height)
      return c.toDataURL('image/jpeg',.9)
    }}
}
