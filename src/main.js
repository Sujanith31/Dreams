import {icon} from './icons.js'
import {products,defaults,shades,faces,specRows} from './products.js'
import {studio} from './viewer.js'
const $=s=>document.querySelector(s)
const esc=s=>String(s).replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';')
const design={...defaults},item=()=>products[design.item]
const storage='caneform.saved.v1'
let saved=[]
try{saved=JSON.parse(localStorage.getItem(storage)||'[]')}catch{}
const key=d=>JSON.stringify(d),savedIndex=()=>saved.findIndex(d=>key(d)===key(design))
const dialog=$('dialog'),content=$('#content')
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i))
$('.products').innerHTML=products.map(p=>'<button class="product"><img alt="">'+p.label+icon('check')+'</button>').join('')
$('#shade').innerHTML=shades.map(s=>'<button title="'+s.name+'" aria-label="'+s.name+'"></button>').join('')
const viewer=studio(design,icon)
let timer,noticeTimer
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
function sync(replace=false){
 $('#title').textContent=item().title;$('#size').textContent=item().size
 $('#view').setAttribute('aria-label',item().title+' in 3D. Use arrow keys to rotate, plus or minus to zoom and Home to reset.')
 if(replace){$('#brand').value=design.brand;$('#depth').value=design.depth}
 $('#chars').textContent=design.brand.length+' / 24'
 $('#value').textContent=design.depth.toFixed(1)+' mm'
 $('#depth').style.setProperty('--pct',(design.depth-.2)*100+'%')
 $('#shade-name').textContent=shades[design.shade].name
 for(const [group,id] of [['.products',design.item],['#face',design.face],['#relief',design.relief===1?0:1],['#shade',design.shade]]){
   $(group).querySelectorAll('button').forEach((btn,i)=>btn.setAttribute('aria-pressed',id===i))
 }
 track()
}
function switchProduct(index){
 clearTimeout(timer);design.item=index;sync(true);viewer.set()
 if(innerWidth<960)$('.gallery').scrollIntoView({block:'start'})
}
for(const [group,field] of [['.products','item'],['#face','face'],['#relief','relief'],['#shade','shade']]){
 $(group).querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
  if(field==='item')return switchProduct(i)
  design[field]=field==='relief'?(i===0?1:-1):i
  sync()
  if(field==='shade')viewer.redraw()
  else{clearTimeout(timer);viewer.update()}
 })
}
for(const id of ['brand','depth'])$('#'+id).oninput=e=>{
 design[id]=id==='depth'?Number(e.target.value):e.target.value
 sync();clearTimeout(timer);timer=setTimeout(()=>viewer.update(),55)
}
function open(title,html){
 content.innerHTML='<h2 id="dialog-heading">'+title+'</h2>'+html
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function specs(){
 const p=item()
 open(p.title+' dimensions','<p>'+p.size+' · Sample model</p><table>'+specRows(p,design).map(([name,value])=>'<tr><th>'+name+'</th><td>'+value+' mm</td></tr>').join('')+'</table><p>Brand position · '+p.mark+'</p><p class="muted">Reference from <a href="'+p.source+'" target="_blank" rel="noopener noreferrer">'+p.supplier+'</a> — '+p.reference+'. Other dimensions are design estimates. Confirm the mould, material and fit with your factory.</p>')
}
function list(){
 const rows=saved.map((d,i)=>'<div class="saved-row"><button data-load="'+i+'"><img alt="" src="'+document.querySelectorAll('.product img')[d.item].src+'"><span><strong>'+products[d.item].title+'</strong><small>'+esc(d.brand||'Unbranded')+' · '+shades[d.shade].name+'</small><small>'+faces[d.face]+' · '+(d.relief>0?'Embossed':'Debossed')+' · '+d.depth.toFixed(1)+' mm</small></span></button><button data-delete="'+i+'" aria-label="Remove design">'+icon('trash')+'</button></div>').join('')
 open('Saved designs',rows?'<p>Select a design to edit it. Designs are saved in this browser.</p>'+rows:'<p>Use the bookmark next to “Request a quote” to save a design in this browser.</p><button class="primary" data-action="close">Back to studio</button>')
}
function quote(){
 const p=item()
 open('Request a quote','<p>Prepare a request to share with your supplier. Download or copy it, then send it using your preferred channel.</p><div class="summary"><img src="'+viewer.snapshot()+'" alt=""><span><strong>'+p.title+'</strong><small>'+p.size+'</small><small>'+esc(design.brand||'Unbranded')+' · '+shades[design.shade].name+'</small></span></div><form><label for="company">Business name</label><input class="text-in" id="company" maxlength="100" required placeholder="Your business"><label for="qty">Quantity</label><input class="text-in" id="qty" required type="number" step="1" min="1" placeholder="Number of pieces"><label for="city">Delivery location</label><input class="text-in" id="city" maxlength="120" placeholder="City and postal code"><div class="actions"><button type="submit" class="primary">Download request</button><button type="submit" class="outline" value="copy">Copy text</button></div><div id="result" role="status"></div></form>')
 $('form').onsubmit=async e=>{
  e.preventDefault()
  const text=['Request for quotation','Business — '+$('#company').value.trim(),'Delivery — '+($('#city').value.trim()||'To be agreed'),'Quantity — '+$('#qty').value+' pieces','',p.title+' · '+p.size,'Sugarcane bagasse · '+shades[design.shade].name,design.brand.trim()?'Brand name — '+design.brand+'\n'+faces[design.face]+' · '+(design.relief>0?'Embossed':'Debossed')+' on '+p.mark.toLowerCase():'Unbranded','', 'Sample dimensions for review',...specRows(p,design).map(([k,v])=>k+' — '+v+' mm'),'','Please confirm feasible dimensions, tooling costs, unit price, minimum order, sample availability and delivery time.'].join('\n')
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
 ...viewer.actions,preview(){
   document.activeElement?.blur();$('.gallery').scrollIntoView({block:'start'})
 },studio(){dialog.close();window.scrollTo(0,0)},close(){dialog.close()},specs,saved:list,quote,
 menu(){open('Caneform','<div class="links"><button data-action="studio">Product Studio</button><button data-action="material">About Bagasse</button><button data-action="guide">How It Works</button></div>')},
 material(){open('About bagasse','<p>Bagasse is the fibrous residue left after sugarcane is pressed for juice. Manufacturers pulp the fibres, form them in a mould, then press and dry them to shape the product.</p><h3>Finish and colour</h3><p>Flecks, grain and shade can vary between batches. These four finishes are visual samples. Ask your factory for a physical sample to confirm colour, lining and suitability for your use.</p><button class="primary" data-action="specs">View product specs</button>')},
 guide(){open('How it works','<h3>Choose a product</h3><p>Select any of the six models below the viewer. Drag to rotate and pinch or scroll to zoom. Reset restores the starting view.</p><h3>Inspect measurements</h3><p>Tap a point to see its position relative to the base and centre. Tap another to measure the straight line between them. View specs lists the sample dimensions.</p><h3>Try your branding</h3><p>Enter a name, select a typeface, then adjust the impression and shade. Clear the name to preview a plain product.</p><h3>Save or request pricing</h3><p>Bookmark designs in this browser. Use Request a quote to prepare a specification you can send to your supplier.</p>')},
 impression(){open('Moulded lettering','<h3>Embossed</h3><p>Letters stand above the surrounding surface.</p><h3>Debossed</h3><p>Letters press into the surface.</p><p>Both use the same fibre as the product. Depth is a preview setting. Confirm tooling limits and wall thickness with the manufacturer.</p>')},
 save(){
   const i=savedIndex()
   if(i<0)saved.unshift({...design})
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
   Object.assign(design,saved[+btn.dataset.load]);dialog.close();switchProduct(design.item)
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
