import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createGeometry} from '../src/geometry.js'
import {model,normaliseDesign,fields,preset,values} from '../src/dimensions.js'
import {products} from '../src/products.js'

const close=(a,b,eps=.025)=>assert.ok(Math.abs(a-b)<eps,a+' differs from '+b)
function build(id,measure,small=false){
 const design=normaliseDesign({item:id==='clear'?1:products.findIndex(p=>p.id===id),bottle:id==='clear'?'clear':'fibre',measure,brand:''})
 const p=model(design)
 return [p,new T.Mesh(createGeometry(p,design,small),new T.MeshBasicMaterial({side:T.DoubleSide}))]
}
function probe(mesh,origin,direction){
 const hits=new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction)).intersectObject(mesh)
 return hits.map(h=>h.distance).filter((v,i,a)=>!i||Math.abs(v-a[i-1])>.0001)
}
for(const id of Object.keys(fields)){
 test(id+' bounds match presets and adjustment limits',()=>{
   const bound=key=>Object.fromEntries(fields[id].map(f=>[f.key,f[key]]))
   for(const edited of [bound('min'),bound('max'),preset(id,.8),preset(id,1.2)]){
     const [p,mesh]=build(id,edited,true)
     const size=mesh.geometry.boundingBox.getSize(new T.Vector3())
     close(size.x,p.d);close(size.y,p.h,.05);close(size.z,p.width??p.d,.06)
     assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite))
     assert.deepEqual(p.measure,edited)
   }
 })
}
test('Changing the bottle wall and base moves the inside surfaces',()=>{
 for(const id of ['bottle','clear']){
   const [p,m]=build(id,{wall:1.2,floor:5.2,neck:26,h:224,d:78})
   const hits=probe(m,[.03,33,100],[0,0,-1])
   close(hits[1]-hits[0],p.wall)
   const base=probe(m,[.03,-10,.4],[0,1,0])
   close(base[1]-base[0],p.floor)
   const neck=probe(m,[.03,p.h-(p.clear?20:24),100],[0,0,-1])
   close(100-neck[0],p.neck/2)
 }
})
test('PET-style profile has a long gradual taper and a separate cap',()=>{
 const [p,m]=build('clear',{})
 const r=y=>100-probe(m,[.01,y,100],[0,0,-1])[0]
 close(r(40),34);close(r(p.h-3),p.top/2,.18)
 assert.ok(r(76)>r(112)&&r(112)>r(154)&&r(154)>r(198)&&r(198)>r(225))
 assert.ok(m.geometry.userData.clear)
})
test('Custom depth and thickness are independent on plates, bowls and lids',()=>{
 for(const id of ['plate','bowl','lid']){
   const [p,m]=build(id,{well:id==='lid'?4.5:28,wall:1.6})
   const hits=probe(m,[.7,150,.2],[0,-1,0])
   close(hits[1]-hits[0],p.wall)
   close(p.h-(150-hits[0]),p.well)
 }
})
test('Spoon scoop and handle have the edited thickness',()=>{
 const [p,m]=build('spoon',{wall:3,d:193,width:44,well:15})
 for(const x of [-52*p.d/158,12]){
   const h=probe(m,[x,100,.02],[0,-1,0])
   close(h[1]-h[0],p.wall)
 }
})
test('Resize preserves the open sip slot',()=>{
 const [p,m]=build('lid',{d:112,h:26,well:6,wall:1.4})
 assert.equal(probe(m,[0,80,-31.25*p.d/90],[0,-1,0]).length,0)
})
test('Existing saved bottles open as fibre. Thin walls limit recessed depth',()=>{
 const old=normaliseDesign({item:1,depth:.9})
 assert.equal(model(old).id,'bottle')
 assert.deepEqual(old.measure,values('bottle'))
 const thin=normaliseDesign({...old,bottle:'clear',measure:{wall:.3}})
 assert.equal(thin.depth,.2)
 assert.equal(normaliseDesign({...thin,depth:1,relief:1}).depth,1)
})
