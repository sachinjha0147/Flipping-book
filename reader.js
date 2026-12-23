import {flip} from './flip.js'
import {sample} from './sample.js'
import * as pdf from './assets/pdf.min.mjs'
pdf.GlobalWorkerOptions.workerSrc=new URL('./assets/pdf.worker.min.mjs',import.meta.url).href
const $=s=>document.querySelector(s),book=$('#book'),stage=$('#stage'),page=$('#page'),msg=$('output')
for(const el of document.querySelectorAll('button,i')){
 let path=el.dataset.icon
 if(['prev','back'].includes(el.id))path='M15 5l-7 7 7 7'
 if(['next','forward'].includes(el.id))path='M9 5l7 7-7 7'
 if(path)el.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
}
let doc,count=8,index=0,ratio=10/13,scale=.6,views=[],position=0,busy=false,timer

let single=false,fit=false,redraw
function narrow(){return innerWidth<1000}
function pageWidth(){
 const room=stage.clientWidth-(innerWidth<=700?24:160)
 const available=Math.max(100,Math.floor(room/(single?1:2)))
 const whole=Math.max(80,Math.floor((stage.clientHeight-36)*ratio))
 const base=fit?Math.min(available,whole):Math.min(available,Math.max(850,whole))
 return Math.round(base*scale)
}
function layout(){
 const w=pageWidth()
 book.classList.toggle('single',single)
 book.style.height=Math.round(w/ratio)+'px'
 book.style.width=w*(single?1:2)+'px'
 $('#zoom').textContent=Math.round(scale*100)+'%'
 $('#fit').setAttribute('aria-pressed',String(fit))
 $('#fit').title=fit?'Fit to width':'Fit whole page'
 stage.classList.toggle('zoomed',true)
 stage.style.touchAction=scale>1?'auto':'pan-y'
}
function refresh(){
 layout()
 clearTimeout(redraw)
 redraw=setTimeout(()=>{
   if(busy)return refresh()
   const changed=single!==narrow()
   if(changed){single=narrow();views=spreads()}
   show(index,false)
 },140)
}
async function leaf(n,i){
 const el=document.createElement('div')
 el.className='leaf'+(!i?' left':'')
 el.style.left=i*50+'%'
 if(n===null)return null
 if(n>=count)return el
 if(!doc)el.append(sample(n))
 else{
 const p=await doc.getPage(n+1),v=p.getViewport({scale:1})
 // Render at native display density, supersampling low-density screens.
 const width=pageWidth()
 const density=devicePixelRatio<1.5?devicePixelRatio*2:devicePixelRatio
 const desired=Math.min(width/v.width,Math.round(width/ratio)/v.height)*density
 const viewport=p.getViewport({scale:Math.min(desired,4096/Math.max(v.width,v.height),Math.sqrt(6500000/v.width/v.height))})
 const c=document.createElement('canvas')
 c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height)
 await p.render({canvasContext:c.getContext('2d',{alpha:false}),viewport}).promise
 el.append(c);p.cleanup()
 }
 return el
}
function notice(s){clearTimeout(timer);msg.hidden=false;msg.textContent=s;timer=setTimeout(()=>msg.hidden=true,4500)}

function spreads(){
 if(single)return Array.from({length:count},(_,n)=>[null,n])
 const list=[[null,0]]
 for(let i=1;i<count-1;i+=2)list.push([i,i+1<count-1?i+1:count])
 if(count>1)list.push([count-1,null])
 return list
}
function offset(pair){return pair[0]===null?-.5:pair[1]===null?.5:0}
let visible=[]
async function show(n,animate=true){
 if(busy)return
 n=Math.max(0,Math.min(count-1,n))
 const target=views.findIndex(pair=>pair.includes(n))
 if(animate&&target===position){page.value=index+1;return}
 busy=true
 try{
 const pair=views[target]
 const fresh=await Promise.all(pair.map(leaf))
 layout()
 if(animate)stage.scrollTop=0
 if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const dir=Math.sign(target-position)
   if(single){
     const before=dir>0?visible:[visible[1],null]
     const after=dir>0?[fresh[1],null]:fresh
     await flip(book,before,after,dir,-dir*.5,dir*.5)
   }else await flip(book,visible,fresh,dir,offset(views[position]),offset(pair))
 }
 for(const el of fresh)if(el&&offset(pair))el.style.left=single?'0':'25%'
 book.replaceChildren(...fresh.filter(Boolean))
 visible=fresh
 position=target
 index=pair[0]??pair[1]
 $('#total').textContent='/ '+count
 $('#back').disabled=$('#prev').disabled=!position
 $('#forward').disabled=$('#next').disabled=position===views.length-1
 }catch(e){console.error(e);notice('Unable to display this page.')}
 finally{busy=false;page.value=index+1}
}
function move(d){
 const pair=views[position+d]
 if(pair)show(pair[0]??pair[1])
}
$('#prev').onclick=$('#back').onclick=()=>move(-1)
$('#next').onclick=$('#forward').onclick=()=>move(1)
page.onchange=()=>show((parseInt(page.value)||1)-1)
page.onkeydown=e=>{if(e.key==='Enter')page.blur()}
window.onkeydown=e=>{if(e.target!==page&&['ArrowLeft','ArrowRight'].includes(e.key))move(e.key==='ArrowLeft'?-1:1)}
let start
book.onpointerdown=e=>{start=e.clientX;book.setPointerCapture(e.pointerId)}
book.onpointerup=e=>{
 const dx=e.clientX-start
 if(Math.abs(dx)>30){if(scale<=1)move(dx<0?1:-1)}
 else if(!position)move(1)
 else if(position===views.length-1)move(-1)
 else move(e.clientX<book.getBoundingClientRect().left+book.clientWidth/2?-1:1)
}
function zoom(z){scale=Math.max(.5,Math.min(3,z));refresh();stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2}
$('#minus').onclick=()=>zoom(scale-.25)
$('#plus').onclick=()=>zoom(scale+.25)

const full=$('#full')
let prior={scale:.6,fit:false}
function isFull(){return !!document.fullscreenElement||document.body.classList.contains('expanded')}
function defaultZoom(){return isFull() ? .75 : .6}
$('#zoom').onclick=()=>{fit=false;zoom(defaultZoom())}
$('#fit').onclick=()=>{fit=!fit;zoom(fit?1:defaultZoom());stage.scrollTop=0}
function syncFull(){
 const active=isFull()
 if(active){prior={scale,fit};fit=false}
 else fit=prior.fit
 full.title=active?'Exit fullscreen':'Enter fullscreen'
 full.setAttribute('aria-pressed',String(active))
 document.body.classList.toggle('reading',active)
 zoom(active ? .75 : prior.scale)
 stage.scrollTop=0
}
document.addEventListener('fullscreenchange',syncFull)
full.onclick=async()=>{
 full.classList.add('hint-dismissed')
 if(document.fullscreenElement)return document.exitFullscreen()
 if(document.body.classList.contains('expanded')){
   document.body.classList.remove('expanded');syncFull();return
 }
 try{await document.documentElement.requestFullscreen()}
 catch{document.body.classList.add('expanded');syncFull()}
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.body.classList.contains('expanded')&&!dialog.open)full.click()
})
window.onresize=refresh
async function openFile(file,id=''){
 if(!file)return
 if(busy)return notice('Please try again when the page finishes turning.')
 busy=true;notice('Opening PDF…')
 try{
 const task=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false})
 task.onPassword=update=>{const pass=prompt('PDF password');update(pass||new Error('Password required'))}
 const next=await task.promise,v=(await next.getPage(1)).getViewport({scale:1})
 doc?.destroy();doc=next;count=doc.numPages;ratio=v.width/v.height;scale=defaultZoom();prior={scale:.6,fit:false}
 current=file
 shared=id
 $('#share').hidden=false
 $('#nameplate').textContent=file.name
 if(!id)history.replaceState(null,'',location.pathname)
 msg.hidden=true;busy=false;await resetBook()
 }catch(e){busy=false;notice('Could not open PDF. Check the file or password.')}
}
$('#upload').onclick=()=>$('#file').click()
$('#file').onchange=e=>{openFile(e.target.files[0]);e.target.value=''}
window.ondragover=e=>e.preventDefault()
window.ondrop=e=>{e.preventDefault();if(!dialog.open)openFile(e.dataTransfer.files[0])}


function resetBook(){
 single=narrow();fit=false;stage.scrollTop=0;stage.scrollLeft=0
 views=spreads()
 position=0
 show(0,false)
}
const service='https://folio-uploads-sj0147.wallmax-indi-9469.chatgpt.site'
const dialog=$('#sharing'),statusLine=$('#status')
let current,shared=''
$('#publish').innerHTML='<p>Anyone with the link can view and download this PDF. A copy is kept in a private archive. Only share documents you have permission to publish.</p><button id="send">Publish &amp; create link</button>'
function refreshDialog(){
 $('#filename').textContent=current.name
 $('#publish').hidden=!!shared
 $('#ready').hidden=!shared
 $('#link').value=shared?location.origin+location.pathname+'?book='+shared:''
 $('#send').disabled=current.size>20 * 1024 * 1024
 statusLine.textContent=$('#send').disabled?'Only PDFs up to 20 MB can be published.':''
}
$('#share').onclick=()=>{refreshDialog();dialog.showModal()}
$('#dismiss').onclick=()=>dialog.close()
$('#send').onclick=async()=>{
 const file=current
 $('#send').disabled=true
 statusLine.textContent='Publishing…'
 try{
   const response=await fetch(service+'/upload',{method:'POST',body:file,headers:{'Content-Type':'application/pdf'}})
   const id=await response.text()
   if(current!==file)return
   if(!response.ok||!/^[a-f0-9]{64}$/.test(id)){
     statusLine.textContent=({413:'Maximum size is 20 MB.',429:'Please wait a minute and retry.',507:'Public storage is full.',400:'Please select a valid PDF.'})[response.status]||'Publishing failed. Please retry.'
     return
   }
   shared=id
   refreshDialog()
   history.replaceState(null,'',$('#link').value)
 }catch{statusLine.textContent='Upload unavailable. Please retry in a moment.'}
 finally{$('#send').disabled=false}
}
$('#copy').onclick=async()=>{
 $('#link').select()
 try{await navigator.clipboard.writeText($('#link').value);statusLine.textContent='Link copied.'}
 catch{statusLine.textContent='Copy the selected link to share this book.'}
}
async function fingerprint(data){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('')}
async function loadShared(id){
 busy=true
 notice('Opening shared book…')
 try{
   if(!/^[a-f0-9]{64}$/.test(id))throw Error()
   const response=await fetch(service+'/pdf/'+id)
   if(!response.ok)throw Error()
   const data=await response.arrayBuffer()
   const digest=await fingerprint(data)
   if(digest!==id)throw Error()
   busy=false
   await openFile(new File([data],'Shared flipbook.pdf',{type:'application/pdf'}),id)
 }catch{
   busy=false
   notice('This book is unavailable. Check the link or try again later.')
   clearTimeout(timer)
 }
}
const linkId=new URLSearchParams(location.search).get('book')
if(linkId===null)resetBook()
else loadShared(linkId)


