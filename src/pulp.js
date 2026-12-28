import {clearMaterial} from './clear.js'
import * as T from 'three'
import {shades} from './products.js'

function pulp(){
  let seed=938273
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const canvas=document.createElement('canvas'),s=canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const tile=ctx.createImageData(s,s)
  for(let i=0;i<tile.data.length;i+=4){
    let v=129+(rand()+rand()+rand()-1.5)*43
    tile.data[i]=tile.data[i+1]=tile.data[i+2]=v
    tile.data[i+3]=255
  }
  ctx.putImageData(tile,0,0)
  ctx.lineCap='round'
  for(let i=0;i<72000;i++){
    const x=rand()*s,y=rand()*s,a=rand()*Math.PI,r=Math.pow(rand(),4)
    const len=1+rand()*8+r*15,dx=Math.cos(a)*len,dy=Math.sin(a)*len
    ctx.lineWidth=.4+rand()*1.5
    ctx.strokeStyle=rand()<.54?'rgba(25,25,25,'+(.06+.28*rand())+')':'rgba(255,255,255,'+(.07+.26*rand())+')'
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.quadraticCurveTo(x+dx*.5+dy*(rand()-.5)*.47,y+dy*.5+dx*(rand()-.5)*.47,x+dx,y+dy)
    ctx.stroke()
  }
  for(let i=0;i<5300;i++){
    let x=rand()*s,y=rand()*s,r=rand()**3
    ctx.fillStyle='rgba(18,18,18,'+(.32+.55*rand())+')'
    ctx.beginPath();ctx.ellipse(x,y,.55+3.4*r,.4+1.3*r,Math.PI*rand(),0,Math.PI*2);ctx.fill()
  }
  return canvas
}
const vertexShader=`
attribute float cavity;
varying vec3 p;
varying vec3 n;
varying vec3 local;
varying float ao;
void main(){
  p=position;
  n=normalMatrix * normal;
  local=normal;
  ao=cavity;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform sampler2D pulp;
uniform vec3 tint;
uniform float cap;
varying vec3 p;
varying vec3 n;
varying vec3 local;
varying float ao;

float grain(vec3 q,vec3 w){
  return dot(w,vec3(texture2D(pulp,q.zy).r,texture2D(pulp,q.xz).r,texture2D(pulp,q.xy).r))-.505;
}
void main(){
  vec3 v=normalize(n);
  if(!gl_FrontFacing)v=-v;
  vec3 w=pow(abs(local),vec3(4.));w/=max(.01,w.x+w.y+w.z);
  float g=grain(p/71.,w);
  float f=grain(p/27.2,w);
  float m=grain(p/169.2,w);
  float fibres=1.+g*.67+f*.52+m*.18+min(0.,g+.13)*.60;
  vec3 light=normalize(vec3(-.83,.82,.55));
  float diff=dot(v,light);
  float broad=smoothstep(-.30,.96,diff);
  float warm=smoothstep(.02,1.,dot(v,normalize(vec3(.75,.73,-.35))));
  float bounced=.05*max(0.,-v.y);
  float scatter=pow(1.-abs(v.z),3.)*.087;
  float lit=.655+.565*broad+.115*warm+bounced+scatter;
  float contact=mix(.86,1.,smoothstep(0.,4.,p.y));
  float adjust=p.y>=cap?.72:1.;
  vec3 col=tint*lit*contact*adjust*ao*fibres;
  col+=vec3(.015,.038,.068)*pow(broad,3.);
  col*=mix(vec3(.91,.765,.645),vec3(1.),smoothstep(.33,.95,lit*ao));
  gl_FragColor=vec4(col,1.);
}`
// The same surface is also rasterized in software on devices without WebGL 2.
export function makeRenderer(canvas){
  const tile=pulp(), image=tile.getContext('2d').getImageData(0,0,1024,1024).data
  const texture=new T.CanvasTexture(tile)
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,
    uniforms:{pulp:{value:texture},tint:{value:new T.Vector3()},cap:{value:300}}})
  let gl,crystal
  try{
    const opts={alpha:true,antialias:true,preserveDrawingBuffer:true}
    const context=canvas.getContext('webgl2',opts)
    if(context)gl=new T.WebGLRenderer({...opts,canvas,context})
  }catch(e){console.warn('Using CPU renderer',e)}
  return {
    mat,gl:!!gl,tile,
    draw(scene,camera,mesh,index,id,width,height,ratio){
      const [r,g,b]=shades[index].rgb
      const data=mesh.geometry.userData,cap=data.cap
      if(data.clear&&!crystal)crystal=clearMaterial()
      mesh.material=data.clear?crystal.material:mat
      if(data.clear){
        const u=crystal.material.uniforms
        u.cap.value=cap;u.wall.value=data.wall;u.floorDepth.value=data.floor
      }
      camera.updateMatrixWorld()
      width=Math.round(width*ratio);height=Math.round(height*ratio)
      if(gl){
        if(width!==canvas.width||height!==canvas.height)gl.setSize(width,height,false)
        mat.uniforms.tint.value.set(r/255,g/255,b/255)
        mat.uniforms.cap.value=cap;gl.render(scene,camera)
      }else{
        canvas.width=width;canvas.height=height
        software(canvas,camera,mesh.geometry,[r,g,b],cap,image,data.clear?crystal.colour:null)
      }
    }
  }
}
function software(canvas,camera,geo,tint,cap,grain,colour){
  const W=canvas.width,H=canvas.height,ctx=canvas.getContext('2d')
  const pixels=ctx.createImageData(W,H),out=pixels.data,depth=new Float32Array(W*H).fill(-Infinity)
  const mat=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const norm=new T.Matrix3().getNormalMatrix(camera.matrixWorldInverse)
  const v=new T.Vector3(),n=new T.Vector3()
  const {position,normal,cavity}=geo.attributes,indices=geo.index.array
  const xyz=new Float32Array(position.count*4)
  const rgba=colour?new Float32Array(position.count*4):null
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i).applyMatrix4(mat)
    n.fromBufferAttribute(normal,i).applyMatrix3(norm)
    const k=i*4
    xyz[k]=(1+v.x)*W/2;xyz[k+1]=(1-v.y)*H/2;xyz[k+2]=-v.z
    if(colour){colour(rgba,k,n,position.getY(i),cavity.getX(i),geo.userData);continue}
    let d=Math.max(0,Math.min(1,((-.83*n.x+.82*n.y+.55*n.z)/1.29+.3)/1.26))
    xyz[k+3]=(.66+.56*d*d*(3-2*d)+.08*(1-Math.abs(n.z))**3)*cavity.getX(i)*(position.getY(i)>cap?.72:1)
  }
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*4,b=indices[i+1]*4,c=indices[i+2]*4
    const x=xyz[a],y=xyz[a+1],x1=xyz[b],x2=xyz[c],y1=xyz[b+1],y2=xyz[c+1]
    const dx=x1-x,dy=y1-y,sx=x2-x,sy=y2-y,det=dx*sy-sx*dy
    if(!det)continue
    const l=Math.max(0,Math.ceil(Math.min(x,x1,x2))),r=Math.min(W-1,Math.max(x,x1,x2))
    const t=Math.max(0,Math.ceil(Math.min(y,y1,y2))),bt=Math.min(H-1,Math.max(y,y1,y2))
    for(let py=t;py<=bt;py++)for(let px=l;px<=r;px++){
      const u=((px-x)*sy-(py-y)*sx)/det,h=((py-y)*dx-(px-x)*dy)/det,w=1-u-h
      if(u<-.00001||h<-.00001||w<-.00001)continue
      const k=py*W+px,z=w*xyz[a+2]+u*xyz[b+2]+h*xyz[c+2]
      if(z<=depth[k])continue
      depth[k]=z
      if(colour){
        for(let j=0;j<4;j++)out[k*4+j]=w*rgba[a+j]+u*rgba[b+j]+h*rgba[c+j]
        continue
      }
      const light=w*xyz[a+3]+u*xyz[b+3]+h*xyz[c+3]
      const gr=grain[4*((py%1024)*1024+px%1024)]
      const j=k*4,f=light*(1+(gr-128)/360)
      out[j]=tint[0]*f;out[j+1]=tint[1]*f;out[j+2]=tint[2]*f;out[j+3]=255
    }
  }
  ctx.putImageData(pixels,0,0)
}
