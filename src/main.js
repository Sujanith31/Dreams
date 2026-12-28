import {normaliseDesign,modelId,values,model,preset,maxRelief,fields} from './dimensions.js'
import {icon} from './icons.js'
import {products,defaults,shades,faces,specRows,markDescription} from './products.js'
import {markArea} from './geometry.js'
import {letterFields,letterLayout} from './relief.js'
import {studio} from './viewer.js'
const $=s=>document.querySelector(s)
const esc=s=>String(s).replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';')
const design=normaliseDesign({...defaults,item:1,bottle:'clear'}),item=()=>model(design)
const storage='caneform.saved.v1'
let saved=[]
try{saved=JSON.parse(localStorage.getItem(storage)||'[]').map(normaliseDesign)}catch{}
const key=d=>JSON.stringify(d),savedIndex=()=>saved.findIndex(d=>key(d)===key(design))
const dialog=$('dialog'),content=$('#content')
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i))
$('.products').innerHTML=products.map(p=>'<button class="product"><img alt="">'+p.label+icon('check')+'</button>').join('')
$('#shade').innerHTML=shades.map(s=>'<button title="'+s.name+'" aria-label="'+s.name+'"></button>').join('')
const viewer=studio(design,icon)
let timer,noticeTimer,lastPreview=0
function notice(s){
 const el=$('#notice');el.textContent=s;el.classList.add('visible')
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.classList.remove('visible'),2400)
}
// Keep a small live render beside the mobile controls when the main viewer scrolls away.
const thumb=$('#return-preview')
const media=matchMedia('(max-width: 960px)')
function dock(){
  const {bottom}=document.querySelector('.stage').getBoundingClientRect()
  const visible=media.matches && bottom<120 && !dialog.open && !document.querySelector('.stage.full')
  if(visible===!thumb.hidden)return
  thumb.hidden=!visible
  if(visible)viewer.redraw()
}
window.addEventListener('scroll',dock,{passive:true})
window.addEventListener('resize',dock)
dialog.addEventListener('close',dock)
function track(){
 const active=savedIndex()!==-1
 $('#count').textContent=saved.length
 $('.saved').setAttribute('aria-label','Saved designs, '+saved.length)
 const b=$('#save')
 b.title=active?'Remove saved design':'Save design'
 b.setAttribute('aria-pressed',active);b.setAttribute('aria-label',b.title)
}
function persist(){
 try{localStorage.setItem(storage,JSON.stringify(saved));return true}catch{return false}
}
let activeMaterial='clear'
const previous=new Map()
const sameSize=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function setRange(el){
 const progress=(Number(el.value)-Number(el.min))/(Number(el.max)-Number(el.min))
 el.style.setProperty('--pct',100*progress+'%')
 el.setAttribute('aria-valuetext',el.value+' mm')
}
function measureControl({label,key,min,max,step}){
 const limits=' min="'+min+'" step="'+step+'"'+(max?' max="'+max+'"':'')
 const title=label+' in millimetres'+(max?', '+min+' to '+max:'')
 return '<div class="measure"><label for="num-'+key+'">'+label+'</label>'+
   '<input type="range" id="range-'+key+'" data-param="'+key+'" aria-label="'+label+' slider"'+limits+'>'+
   '<div class="input"><input type="number" id="num-'+key+'" data-param="'+key+'" aria-label="'+title+'" title="'+title+'" inputmode="decimal"'+limits+'><span>mm</span></div></div>'
}
$('#letter-controls').innerHTML=letterFields.map(measureControl).join('')
const lettering=(p,d=design)=>letterLayout(d,markArea(p))
function updateLetters(p,replace){
 const empty=!design.brand.trim()
 const area=markArea(p)
 const size=letterLayout(design,area)
 const disc=!!area.ringRadius
 $('#wrap-field').hidden=!area.sideRadius&&!disc
 $('#turn').hidden=!size.radius
 $('#coverage').textContent=empty?'':size.radius?size.degrees+'° · '+size.textLength+' / '+size.max.textLength+' mm':'Straight'
 for(const btn of document.querySelectorAll('[data-wrap]')){
   const degrees=Number(btn.dataset.wrap)
   btn.disabled=empty
   btn.hidden=!degrees&&!disc
   btn.setAttribute('aria-pressed',!empty&&(degrees?degrees===size.degrees:!design.circular))
 }
 for(const {key,label,min} of letterFields){
   const slider=$('#range-'+key),number=$('#num-'+key)
   slider.disabled=number.disabled=empty
   slider.max=number.max=size.max[key]
   number.title=label+' in millimetres, '+min+' to '+size.max[key]
   slider.value=empty?min:size[key]
   setRange(slider)
   if(replace||number!==document.activeElement)number.value=empty?'':size[key]
 }
 $('#auto-fit').disabled=empty||(!design.wrapDegrees&&design.textLength===null&&design.fontSize===null)
 const limited=letterFields.some(({key})=>design[key]>size.max[key])
 $('#letter-note').textContent=empty?'Enter a name to adjust lettering':limited?'Fitted to available space':size.radius?'Drag to rotate':'Font size sets letter height'
}
function updateControls(replace){
 const id=modelId(design)
 for(const {key} of fields[id]){
   const slider=$('#range-'+key),number=$('#num-'+key)
   slider.value=design.measure[key];setRange(slider)
   if(replace||number!==document.activeElement)number.value=design.measure[key]
 }
 $('#presets').querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',sameSize(design.measure,preset(id,Number(btn.dataset.scale)))))
}
function sync(replace=false){
 const p=item()
 $('#title').textContent=p.title;$('#size').textContent=p.size
 $('#material-label').textContent=p.material
 $('#bottle-options').hidden=!p.isBottle
 $('#shade-field').hidden=p.clear
 $('#clear-note').hidden=!p.clear
 $('#view').setAttribute('aria-label',p.title+' in 3D. Use arrow keys to rotate, plus or minus to zoom and Home to reset.')
 if(replace){
   $('#brand').value=design.brand
   $('#controls').innerHTML=fields[modelId(design)].map(measureControl).join('')
   document.querySelectorAll('.product img')[1].src=viewer.thumbs[activeMaterial==='clear'?'clear':'bottle']
 }
 $('#chars').textContent=design.brand.length+' chars'
 const depth=$('#depth')
 depth.max=maxRelief(design.measure,design.relief)
 depth.value=design.depth
 $('#value').textContent=design.depth.toFixed(1)+' mm'
 setRange(depth)
 $('#shade-name').textContent=shades[design.shade].name
 for(const [group,id] of [['.products',design.item],['#face',design.face],['#relief',design.relief===1?0:1],['#shade',design.shade],['#material-choice',p.clear?1:0]]){
   $(group).querySelectorAll('button').forEach((btn,i)=>btn.setAttribute('aria-pressed',id===i))
 }
 updateControls(replace);updateLetters(p,replace);track()
}
function rebuildSoon(preview=false){
 if(preview && performance.now()-lastPreview>55){
   lastPreview=performance.now()
   viewer.update(true)
 }
 clearTimeout(timer);timer=setTimeout(()=>viewer.update(),70)
}
function switchProduct(index,bottle=activeMaterial,loaded=null){
 clearTimeout(timer)
 const {depth,textLength,fontSize,wrapDegrees,circular}=design
 previous.set(modelId(design),{measure:{...design.measure},depth,textLength,fontSize,wrapDegrees,circular})
 if(index===1)activeMaterial=bottle
 const choice={...design,item:index,bottle,measure:{},depth:defaults.depth,textLength:null,fontSize:null,wrapDegrees:null,circular:false}
 Object.assign(design,normaliseDesign(loaded||{...choice,...previous.get(modelId(choice))}))
 sync(true);viewer.set()
 if(innerWidth<960)$('.gallery').scrollIntoView({block:'start'})
}
function resizeModel(input){
 const before=design.depth
 design.measure=values(modelId(design),input)
 design.depth=Math.min(before,maxRelief(design.measure,design.relief))
 if(design.depth<before)notice('Recess limited to '+design.depth.toFixed(1)+' mm for this thickness.')
 sync();rebuildSoon(true)
}
function resizeLetters(key,value){
 const p=item()
 const {textLength,fontSize}=lettering(p)
 const size=lettering(p,{...design,textLength,fontSize,wrapDegrees:null,[key]:value})
 // Preserve a selected angle when changing height or resizing the product.
 if(key==='textLength')design.wrapDegrees=size.degrees===360?360:null
 design.textLength=design.wrapDegrees?null:size.textLength
 design.fontSize=size.fontSize
 sync();rebuildSoon(true)
}
for(const btn of document.querySelectorAll('[data-wrap]')){
 btn.onclick=()=>{
   const p=item()
   const degrees=Number(btn.dataset.wrap)
   design.fontSize=lettering(p).fontSize
   design.circular=!!degrees&&!!markArea(p).ringRadius
   design.wrapDegrees=degrees||null
   design.textLength=null
   sync();rebuildSoon(true)
 }
}
$('#auto-fit').onclick=()=>{
 design.textLength=design.fontSize=design.wrapDegrees=null
 sync();rebuildSoon()
}
function bindMeasures(group,current,resize){
 group.addEventListener('input',e=>{
   const el=e.target
   if(!el.dataset.param||el.disabled||!el.validity.valid||!Number.isFinite(el.valueAsNumber))return
   resize(el.dataset.param,el.valueAsNumber)
 })
 group.addEventListener('focusout',e=>{
   const el=e.target,key=el.dataset.param
   if(el.type!=='number'||!key||el.disabled)return
   if(Number.isFinite(el.valueAsNumber)&&el.valueAsNumber!==current()[key]){
     resize(key,el.valueAsNumber)
   }
   el.value=current()[key]
 })
 group.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.type==='number')e.target.blur()})
}
bindMeasures($('#controls'),()=>design.measure,(key,n)=>resizeModel({...design.measure,[key]:n}))
bindMeasures($('#letter-controls'),()=>lettering(item()),resizeLetters)
document.querySelectorAll('[data-panel]').forEach(btn=>btn.onclick=()=>{
 for(const tab of document.querySelectorAll('[data-panel]')){
   tab.setAttribute('aria-pressed',btn===tab)
   $('#'+tab.dataset.panel).hidden=btn!==tab
 }
 viewer.redraw()
})
document.querySelectorAll('[data-scale]').forEach(btn=>btn.onclick=()=>resizeModel(preset(modelId(design),Number(btn.dataset.scale))))
document.querySelectorAll('[data-bottle]').forEach(btn=>btn.onclick=()=>switchProduct(1,btn.dataset.bottle))
for(const [group,field] of [['.products','item'],['#face','face'],['#relief','relief'],['#shade','shade']]){
 $(group).querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
  if(field==='item')return switchProduct(i)
  design[field]=field==='relief'?(i===0?1:-1):i
  design.depth=Math.min(design.depth,maxRelief(design.measure,design.relief))
  sync()
  if(field==='shade')viewer.redraw()
  else{clearTimeout(timer);viewer.update()}
 })
}
for(const id of ['brand','depth'])$('#'+id).oninput=e=>{
 design[id]=id==='depth'?Number(e.target.value):e.target.value
 sync();rebuildSoon(id==='depth')
}

function open(title,html){
 content.innerHTML='<h2 id="dialog-heading">'+title+'</h2>'+html
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function specs(){
 const p=item()
 const note=p.clear?'The silhouette follows the supplied reference photo. These are sample dimensions. Confirm the resin, cap fit and biodegradation conditions with the manufacturer.':
   'Original reference from <a href="'+p.source+'" target="_blank" rel="noopener noreferrer">'+p.supplier+'</a> — '+p.reference+'. Other dimensions and all edits are design estimates. Confirm the mould, material and fit with your factory.'
 open(p.title+' dimensions','<p>'+p.size+' · '+(p.modified?'Custom model':'Sample model')+'</p><table>'+specRows(p,design,lettering(p)).map(([name,value])=>'<tr><th>'+name+'</th><td>'+value+' mm</td></tr>').join('')+'</table><p>Brand position · '+markDescription(p,design,lettering(p))+'</p><p class="muted">'+note+'</p><button class="primary" data-action="editSize">Edit dimensions</button>')
}
function list(){
 const rows=saved.map((d,i)=>{
  const p=model(d)
  const size=lettering(p,d)
  const mark=d.brand.trim()?'<small>'+faces[d.face]+' · '+size.textLength+' × '+size.fontSize+' mm'+(size.degrees?' · '+size.degrees+'°':'')+' · '+(d.relief>0?'Embossed':'Debossed')+' '+d.depth.toFixed(1)+' mm</small>':''
  return '<div class="saved-row"><button data-load="'+i+'"><img alt="" src="'+viewer.thumbs[p.id]+'"><span><strong>'+p.title+'</strong><small>'+esc(d.brand||'Unbranded')+' · '+p.finish+'</small><small>'+p.size+' · '+p.wall+' mm thick</small>'+mark+'</span></button><button data-delete="'+i+'" aria-label="Remove design">'+icon('trash')+'</button></div>'
 }).join('')
 open('Saved designs',rows?'<p>Select a design to edit it. Designs are saved in this browser.</p>'+rows:'<p>Use the bookmark next to “Request a quote” to save a design in this browser.</p><button class="primary" data-action="close">Back to studio</button>')
}
function quote(){
 clearTimeout(timer);viewer.update()
 const p=item()
 open('Request a quote','<p>Prepare a request to share with your supplier. Download or copy it, then send it using your preferred channel.</p><div class="summary"><img src="'+viewer.snapshot()+'" alt=""><span><strong>'+p.title+'</strong><small>'+p.size+'</small><small>'+esc(design.brand||'Unbranded')+' · '+p.finish+'</small></span></div><form><label for="company">Business name</label><input class="text-in" id="company" maxlength="100" required placeholder="Your business"><label for="qty">Quantity</label><input class="text-in" id="qty" required type="number" step="1" min="1" placeholder="Number of pieces"><label for="city">Delivery location</label><input class="text-in" id="city" maxlength="120" placeholder="City and postal code"><div class="actions"><button type="submit" class="primary">Download request</button><button type="submit" class="outline" value="copy">Copy text</button></div><div id="result" role="status"></div></form>')
 $('form').onsubmit=async e=>{
  e.preventDefault()
  const text=['Request for quotation','Business — '+$('#company').value.trim(),'Delivery — '+($('#city').value.trim()||'To be agreed'),'Quantity — '+$('#qty').value+' pieces','',p.title+' · '+p.size,p.material+' · '+p.finish,...(p.clear?['Please propose a clear biodegradable bottle resin and supply evidence covering disposal conditions, timeframe and certification.']:[]),design.brand.trim()?'Brand name — '+design.brand+'\n'+faces[design.face]+' · '+(design.relief>0?'Embossed':'Debossed')+' on '+markDescription(p,design,lettering(p)).toLowerCase():'Unbranded','', 'Sample dimensions for review',...specRows(p,design,lettering(p)).map(([k,v])=>k+' — '+v+' mm'),'','Please confirm feasible dimensions, tooling costs, unit price, minimum order, sample availability and delivery time.'].join('\n')
  const out=$('#result')
  if(e.submitter?.value==='copy'){
   try{await navigator.clipboard.writeText(text);out.textContent='Copied. Paste the request into your supplier message.'}
   catch{out.innerHTML='<textarea rows="6" readonly aria-label="Quote request"></textarea>';out.firstChild.value=text;out.firstChild.select()}
  }else{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download='Caneform-'+p.id+'-request.txt';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),5000);out.textContent='Request prepared. Send the saved file to your supplier.'
  }
 }
}
const actions={
 ...viewer.actions,editSize(){
   dialog.close()
   if($('.stage').classList.contains('full'))viewer.actions.expand()
   $('[data-panel="sizing"]').click()
   $('#controls').scrollIntoView({block:'nearest'})
 },preview(){
   document.activeElement?.blur();$('.gallery').scrollIntoView({block:'start'})
 },studio(){dialog.close();window.scrollTo(0,0)},close(){dialog.close()},specs,saved:list,quote,
 menu(){open('Caneform','<div class="links"><button data-action="studio">Product Studio</button><button data-action="material">Materials</button><button data-action="guide">How It Works</button></div>')},
 material(){open('Materials','<h3>Clear PET-style bottle</h3><p>The clear design shows the proposed finish and silver closure. Biodegradability is a sourcing requirement. Confirm the resin and disposal conditions with the supplier.</p><h3>Sugarcane bagasse</h3><p>Bagasse is the fibrous residue left after sugarcane is pressed for juice. Manufacturers pulp the fibres, form them in a mould, then press and dry them to shape the product.</p><h3>Finish and colour</h3><p>Flecks, grain and shade can vary between batches. These four finishes are visual samples. Ask your factory for a physical sample to confirm colour, lining and suitability for your use.</p><button class="primary" data-action="specs">View product specs</button>')},
 guide(){open('How it works','<h3>Choose a product</h3><p>Choose a product below the viewer. For bottles, select Bagasse or Clear PET-style. Drag to rotate and pinch or scroll to zoom. Reset restores the starting view.</p><h3>Inspect measurements</h3><p>Tap a point to see its position relative to the base and centre. Tap another to measure the straight line between them. View specs lists the current dimensions.</p><h3>Size &amp; shape</h3><p>Use a preset or set exact measurements in millimetres. The viewer adjusts its zoom to keep the model in frame. Reset size restores the sample dimensions.</p><h3>Try your branding</h3><p>Enter a name and choose a typeface. Choose Full 360° to wrap a name all the way around. Use Turn 90° to inspect each side. Plates and lids support a circle or straight lettering. Text length sets the distance along the surface. Font size sets the visible letter height. Use sliders or type measurements in millimetres. Auto-fit restores the natural proportions for the current product. Clear the name for a plain product.</p><h3>Save or request pricing</h3><p>Bookmark designs in this browser. Use Request a quote to prepare a specification you can send to your supplier.</p>')},
 impression(){open('Moulded lettering','<h3>Embossed</h3><p>Letters stand above the surrounding surface.</p><h3>Debossed</h3><p>Letters press into the surface.</p><p>Both are formed in the product surface. Recess depth is limited to 75% of the selected thickness, rounded down to 0.1 mm for this preview. Confirm tooling limits and wall thickness with the manufacturer.</p>')},
 save(){
   const i=savedIndex()
   if(i<0)saved.unshift({...design,measure:{...design.measure}})
   else saved.splice(i,1)
   const ok=persist();track()
   notice(ok?(i<0?'Design saved in this browser':'Design removed'):'Storage unavailable. Changes apply to this tab only.')
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 if(btn.dataset.action)actions[btn.dataset.action]?.()
 if(btn.dataset.load!=null){
   const d=saved[+btn.dataset.load];dialog.close();switchProduct(d.item,d.bottle,d)
 }
 if(btn.dataset.delete!=null){
   saved.splice(+btn.dataset.delete,1);persist();track();list()
 }
})
dialog.addEventListener('click',e=>{
 const r=dialog.getBoundingClientRect()
 if(e.target===dialog&&(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom))dialog.close()
})
sync(true)
