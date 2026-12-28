import test from 'node:test'
import assert from 'node:assert/strict'
import {model,normaliseDesign,fields} from '../src/dimensions.js'
import {products,specRows} from '../src/products.js'
import {markArea} from '../src/geometry.js'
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
        bottle:id==='clear'?'clear':'fibre',measure,textLength:500,fontSize:200
      })
      const patch=markArea(model(d))
      const size=letterLayout(d,patch,ink)
      assert.equal(size.textLength,size.max.textLength)
      assert.equal(size.fontSize,size.max.fontSize)
      assert.ok(size.textLength<patch.span&&size.fontSize<patch.height)
      assert.equal(d.textLength,500)
      assert.equal(d.fontSize,200)
      return size
    })
    assert.ok(sizes[0].textLength<sizes[1].textLength,id)
    assert.ok(sizes[0].fontSize<sizes[1].fontSize,id)
  }
})
