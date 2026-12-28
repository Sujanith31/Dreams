import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {products,defaults} from '../src/products.js'
import {createGeometry} from '../src/geometry.js'
const sample=(x,y)=>Math.abs(x)<3&&Math.abs(y)<2
const substrate=()=>[0,1]
const raise=(x,y)=>sample(x,y)?[.6,.93]:[0,1]
const recess=(x,y)=>sample(x,y)?[-.6,.83]:[0,1]
const close=(a,b,delta=.025)=>assert.ok(Math.abs(a-b)<delta,a+' differs from '+b)
for(const item of products){
  test(item.title+' · reference bounds and printable relief',()=>{
    const empty=createGeometry(item,defaults,false,substrate)
    const raised=createGeometry(item,defaults,false,raise)
    const recessed=createGeometry(item,defaults,false,recess)
    const bounds=empty.boundingBox.getSize(new T.Vector3())
    close(bounds.x,item.d);close(bounds.y,item.h);close(bounds.z,item.id==='spoon'?36:item.d)
    const positions=g=>g.getAttribute('position').array
    const A=positions(empty),B=positions(raised),C=positions(recessed)
    assert.equal(A.length,B.length)
    let count=0
    for(let k=0;k<A.length;k++){
      assert.ok(Number.isFinite(A[k])&&Number.isFinite(B[k])&&Number.isFinite(C[k]))
      if(Math.abs(B[k]-A[k])>.1){
        count++;close((B[k]+C[k])/2,A[k],.0001)
      }
    }
    assert.ok(count>100)
    assert.ok(raised.getAttribute('normal').array.every(Number.isFinite))
    for(const g of [empty,raised,recessed])g.dispose()
  })
}
const mesh=id=>new T.Mesh(createGeometry(products.find(p=>p.id===id),{...defaults,brand:''}),new T.MeshBasicMaterial({side:T.DoubleSide}))
test('Lid has a clear drinking slot and a solid crown alongside',()=>{
  const lid=mesh('lid')
  const probe=x=>new T.Raycaster(new T.Vector3(x,80,-31.25),new T.Vector3(0,-1,0)).intersectObject(lid)
  assert.equal(probe(0).length,0);assert.ok(probe(9).length>=2)
})
test('Opposite points at the cup rim measure 90 mm',()=>{
  const cup=mesh('cup')
  const probe=s=>new T.Raycaster(new T.Vector3(s*100,109.86,0),new T.Vector3(-s,0,0)).intersectObject(cup)[0].point
  close(probe(1).distanceTo(probe(-1)),90)
})
test('Cup wall measures 1.4 mm at mid-height',()=>{
  const cup=mesh('cup')
  const probe=new T.Raycaster(new T.Vector3(.01,55,100),new T.Vector3(0,0,-1)).intersectObject(cup)
  close(probe[0].point.distanceTo(probe[1].point),1.4)
})
