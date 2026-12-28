import * as T from 'three'

// Two studio reflection maps indexed by the surface normal in camera space.
// Use unassociated alpha for the CPU canvas and premultiply at WebGL output.
const size=512
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>(q=>q*q*(3-2*q))(clamp(x))
const stripe=(x,c,w,b)=>smooth((w+b-Math.abs(x-c))/b)
function studioMap(metal){
 const map=new Uint8Array(size*size*4)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const x=2*(i+.5)/size-1,y=2*(j+.5)/size-1,z=Math.sqrt(Math.max(0,1-x*x-y*y))
   const u=x+.035*y,v=y-.055
   let c,a
   if(metal){
     const angle=Math.atan2(u,z)
     c=.52+.22*Math.cos(6.1*angle)+.12*Math.cos(12*angle+.65)+.13*Math.sin(angle*3.5)
     c+=.36*stripe(u,-.56,.098,.13)-.18*stripe(u,.72,.07,.12)+.28*stripe(u,.92,.03,.065)
     c+=.34*Math.sin(v*12)+.12*stripe(v,.2,.08,.09)
     c=c*(1-y*y)+(.62+.24*Math.sin(x*4.5-1.2)+.17*stripe(x,-.18,.2,.16))*y*y
     c=clamp(c+.08);a=1
   }else{
     const edge=Math.pow(1-z,2.6)
     const left=stripe(u,-.53,.036,.074),right=stripe(u,.47,.043,.077)
     const wide=stripe(u,-.19,.24,.29)
     const rim=stripe(u,-.89,.018,.035)+stripe(u,.91,.008,.025)
     const highlights=(.88*left+.67*right+.12*wide+.82*rim)*(1-.55*Math.abs(y))
     const flags=.4*stripe(Math.abs(u),.957,.009,.029)+.11*stripe(u,.81,.032,.08)+.16*stripe(u,-.74,.05,.11)
     c=.745+.055*u+.037*Math.cos(u*7)-.48*edge-flags+.42*highlights+.18*Math.sin(13*y)*Math.abs(y)
     a=.29+.56*edge+flags+.6*highlights+.26*Math.abs(y)
   }
   const idx=4*(i+j*size)
   map[idx]=255*clamp(c-.012);map[idx+1]=255*clamp(c+.007);map[idx+2]=255*clamp(c+.024)
   map[idx+3]=255*clamp(a)
 }
 const tex=new T.DataTexture(map,size,size,T.RGBAFormat)
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}
export function clearMaterial(){
 const body=studioMap(false),silver=studioMap(true)
 const material=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{body:{value:body},silver:{value:silver},cap:{value:229},wall:{value:.6},floorDepth:{value:3.5}},
   vertexShader:`
   attribute float cavity;
   varying vec3 vN;
   varying float y;
   varying float occ;
   void main(){
     vN=normalMatrix*normal;
     y=position.y;
     occ=cavity;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`
   uniform sampler2D body;
   uniform sampler2D silver;
   uniform float cap;
   uniform float wall;
   uniform float floorDepth;
   varying vec3 vN;
   varying float y;
   varying float occ;
   void main(){
     vec3 n=normalize(vN);
     if(!gl_FrontFacing) n=-n;
     vec2 uv=n.xy*.5+.5;
     vec4 col;
     if(y>=cap-.01){
       col=texture2D(silver,uv);
       col.rgb*=occ;
     }else{
       col=texture2D(body,uv);
       float foot=1.-smoothstep(1.,floorDepth+2.1,y);
       float line=exp(-pow(abs(y-floorDepth-1.2)*2.6,2.));
       float letters=1.-occ;
       float glint=pow(max(dot(n,normalize(vec3(-.5,.6,.62))),0.),10.);
       col.a=clamp(col.a+wall*.055+letters*2.+foot*.42+line*.43,0.,1.);
       col.rgb=clamp(col.rgb-letters*.96-foot*.18+line*.3+glint*.57,0.,1.);
     }
     gl_FragColor=vec4(col.rgb*col.a,col.a);
   }`
 })
 const maps=[body.image.data,silver.image.data]
 function colour(out,k,n,y,occ,{cap,floor,wall}){
   const u=Math.min(size-1,Math.floor(clamp(n.x*.5+.5)*size)),v=Math.min(size-1,Math.floor(clamp(n.y*.5+.5)*size))
   const idx=(v*size+u)*4,metal=y>=cap-.01,tex=maps[metal?1:0]
   const foot=1-smooth((y-1)/(floor+1.1)),line=Math.exp(-(((y-floor-1.2)*2.6)**2)),letters=1-occ
   const glint=Math.max(0,-.5*n.x+.6*n.y+.62*n.z)**10
   const add=metal?0:-letters*.96-foot*.18+line*.3+glint*.57
   for(let j=0;j<3;j++)out[k+j]=255*clamp(tex[idx+j]/255*(metal?occ:1)+add)
   out[k+3]=metal?255:255*clamp(tex[idx+3]/255+wall*.055+letters*2+foot*.42+line*.43)
 }
 return {material,colour}
}
