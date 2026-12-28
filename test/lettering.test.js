import test from 'node:test'
import assert from 'node:assert/strict'
import {model,normaliseDesign,fields} from '../src/dimensions.js'
import {products,specRows} from '../src/products.js'
import {createGeometry,markArea} from '../src/geometry.js'
import {letterLayout} from '../src/relief.js'

const ink={width:500,height:100}
const area={span:70,height:20}
const layout=d=>letterLayout(d,area,ink)

test('Old designs auto-fit the visible letters without stretching',()=>{
  const previous=normaliseDesign({item:1,brand:'Cafe'})
  assert.equal(previous.fontSize,null)
  assert.equal(previous.textLength,null)
  for(const width of [90,500,2300]){
    const size=letterLayout(previous,area,{width,height:100})
    assert.ok(Math.abs(size.textLength*100/width-size.fontSize)<.1)
    assert.ok(size.textLength<=size.max.textLength)
    assert.ok(size.fontSize<=size.max.fontSize)
  }
})

test('Text length, letter height and relief depth are independent',()=>{
  const d=normaliseDesign({textLength:48.6,fontSize:10.2,depth:.7})
  assert.equal(layout({...d,fontSize:4}).textLength,48.6)
  assert.equal(layout({...d,textLength:26}).fontSize,10.2)
  const restored=normaliseDesign(JSON.parse(JSON.stringify(d)))
  assert.deepEqual(restored,d)
  assert.deepEqual(specRows(model(d),d,layout(d)).slice(-3),[
    ['Text length',48.6],['Font size (letter height)',10.2],['Deboss depth',.7]
  ])
  const blank={...d,brand:'  '}
  assert.deepEqual(specRows(model(blank),blank,layout(blank)).slice(model(blank).profile.length),[['Deboss depth',0]])
})

test('Each product bounds the impression to its own resized surface',()=>{
  for(const [id,controls] of Object.entries(fields)){
    const sizes=['min','max'].map(limit=>{
      const measure=Object.fromEntries(controls.map(c=>[c.key,c[limit]]))
      const d=normaliseDesign({
        item:id==='clear'?1:products.findIndex(p=>p.id===id),
        bottle:id==='clear'?'clear':'fibre',measure,textLength:1000,fontSize:200
      })
      const patch=markArea(model(d))
      const size=letterLayout(d,patch,ink)
      assert.equal(size.textLength,size.max.textLength)
      assert.equal(size.fontSize,size.max.fontSize)
      assert.ok(size.fontSize<patch.height)
      if(patch.sideRadius)assert.ok(Math.abs(size.textLength-2*Math.PI*patch.sideRadius)<=.05)
      else assert.ok(size.textLength<patch.span)
      assert.equal(d.textLength,1000)
      assert.equal(d.fontSize,200)
      return size
    })
    assert.ok(sizes[0].textLength<sizes[1].textLength,id)
    assert.ok(sizes[0].fontSize<sizes[1].fontSize,id)
  }
})

test('A full turn follows the actual centre radius when the model changes',()=>{
  for(const options of [{item:0},{item:1},{item:1,bottle:'clear'},{item:3},{item:2,circular:true},{item:4,circular:true}]){
    const d=normaliseDesign({...options,wrapDegrees:360,fontSize:5})
    for(const scale of [.85,1,1.15]){
      const p=model({...d,measure:{...d.measure,d:d.measure.d*scale}})
      const patch=markArea(p)
      const r=patch.sideRadius||patch.ringRadius
      for(const degrees of [90,180,270,360]){
        const size=letterLayout({...d,wrapDegrees:degrees},patch,ink)
        assert.equal(size.degrees,degrees)
        assert.ok(Math.abs(size.textLength-Math.PI*r*degrees/180)<=.051)
        assert.equal(size.fontSize,5)
        if(degrees===360)assert.ok(size.textLength>patch.span)
      }
    }
  }
})
test('Wrap presets survive storage and use the complete 68 mm bottle circumference',()=>{
  const d=normaliseDesign({item:1,bottle:'clear',wrapDegrees:360})
  const restored=normaliseDesign(JSON.parse(JSON.stringify(d)))
  const patch=markArea(model(restored))
  assert.equal(letterLayout(restored,patch,ink).textLength,213.6)
  assert.equal(letterLayout({...d,wrapDegrees:null,textLength:123},patch,ink).textLength,123)
  assert.equal(letterLayout({...d,wrapDegrees:null},patch,{width:9000,height:100}).degrees,360)
  assert.equal(normaliseDesign({...d,item:5}).wrapDegrees,null)
  assert.equal(normaliseDesign({...d,item:2}).wrapDegrees,null)
})

test('Full wrap samples all four sides and shares a single back seam',()=>{
  const d=normaliseDesign({item:1,bottle:'clear',wrapDegrees:360})
  const p=model(d),radius=markArea(p).sideRadius
  const stamp=(x,y)=>Math.abs(y)<.05?[.4,.3]:[0,1]
  stamp.span=2*Math.PI*radius+2
  const geo=createGeometry(p,d,false,stamp)
  const pos=geo.attributes.position,shade=geo.attributes.cavity
  const samples=[0,0,0,0]
  let seam=0
  for(let i=0;i<pos.count;i++){
    if(shade.getX(i)>.31)continue
    const x=pos.getX(i),z=pos.getZ(i)
    assert.ok(Math.abs(Math.hypot(x,z)-radius-.4)<.001)
    samples[Math.floor((Math.atan2(x,z)+Math.PI)*2/Math.PI)%4]++
    if(z<0&&Math.abs(x)<.0001)seam++
  }
  assert.ok(samples.every(n=>n>250))
  assert.equal(seam,1)
  geo.dispose()
})
