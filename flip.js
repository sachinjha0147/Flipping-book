// Draw the sheet as narrow strips along a bending arc, from spine to edge.
export function flip(book,old,fresh,dir,from,to){
 const surface=document.createElement('canvas')
 const density=Math.min(2,devicePixelRatio,3000/book.clientWidth)
 const w=Math.round(book.clientWidth*density/(book.classList.contains("single")?1:2)),h=Math.round(book.clientHeight*density)
 surface.width=2*w
 surface.height=Math.ceil(h*1.12)
 surface.className='turn'
 const g=surface.getContext('2d')
 g.translate(w,(surface.height-h)/2)
 const side=dir>0?1:0
 const front=old[side],back=fresh[1-side]
 function draw(page,x,width,y,height){
   g.fillStyle='white'
   g.fillRect(x,y,width,height)
   const img=page.firstChild
   if(!img)return
   const fit=Math.min(width/img.width,height/img.height)
   const a=fit*img.width,b=fit*img.height
   g.drawImage(img,x+(width-a)/2,y+(height-b)/2,a,b)
 }
 function texture(page){
   const c=document.createElement('canvas')
   c.width=w;c.height=h
   const ctx=c.getContext('2d')
   ctx.fillStyle='white';ctx.fillRect(0,0,w,h)
   const img=page.firstChild
   if(img){
     const fit=Math.min(w/img.width,h/img.height)
     const a=fit*img.width,b=fit*img.height
     ctx.drawImage(img,(w-a)/2,(h-b)/2,a,b)
   }
   return c
 }
 const faces=[texture(front),texture(back)]
 book.replaceChildren(surface)
 return new Promise(resolve=>{
   const start=performance.now()
   function frame(now){
     const t=Math.min(1,(now-start)/820)
     const p=t*t*(3-2*t),lift=Math.sin(Math.PI*p)
     g.clearRect(-w,-h,2*w,3*h)
     g.save()
     g.translate(w*(from+(to-from)*p),0)
     for(const i of [0,1]){
       const page=i===side?fresh[i]:old[i]
       if(!page)continue
       const x=(i-1)*w
       g.shadowColor='#291f1740';g.shadowBlur=16;g.shadowOffsetY=9
       draw(page,x,w,0,h)
       g.shadowColor='transparent'
       const shade=g.createLinearGradient(0,0,(2*i-1)*w*(.13+.47*lift),0)
       shade.addColorStop(0,'rgba(31,22,12,'+(.28+.2*lift)+')')
       shade.addColorStop(1,'transparent')
       g.fillStyle=shade;g.fillRect(x,0,w,h)
     }
     const strips=Math.ceil(w/3),unit=w/strips
     let x=0,z=0
     for(let j=0;j<strips;j++){
       const u=(j+.5)/strips
       const angle=Math.PI*p+lift*(.5-u)*.92
       const dx=dir*unit*Math.cos(angle)
       z+=unit*Math.sin(angle)
       const y=-.047*h*z/w
       const left=Math.min(x,x+dx),width=Math.abs(dx)+.65
       const src=dx>0?j*unit:w-(j+1)*unit
       g.drawImage(faces[Number(angle>Math.PI/2)],Math.max(0,src),0,unit,h,left,y,width,h-2*y)
       g.fillStyle='rgba(37,26,15,'+(.2*Math.exp(-30*u)+lift*(.07+.14*(1-u)))+')'
       g.fillRect(left,y,width,h-2*y)
       x+=dx
     }
     g.restore()
     if(t<1)requestAnimationFrame(frame)
     else resolve()
   }
   frame(start)
 })
}
