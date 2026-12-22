export function sample(n){
 const c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=1000;c.height=1300
 let seed=871+n
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const text=(s,x,y,font,color='#153a3a')=>{g.font=font;g.fillStyle=color;g.fillText(s,x,y)}
 g.fillStyle='#f8f3e7';g.fillRect(0,0,1000,1300)
 const k=Math.floor(n/2)
 if(n%2===0){
 text('F I E L D   N O T E S     /     0'+(k+1),105,147,'bold 23px Arial','#bd492d')
 g.fillStyle='#ce5130';g.fillRect(106,259,82,5)
 const lines=[['The Art of','Stillness'],['The Quiet','Shore'],['A Slower','Rhythm'],['The Last','Light']][k]
 text(lines[0],96,465,'144px Georgia')
 text(lines[1],96,619,'italic 148px Georgia')
 const copy=[['A visual journey through the quiet','landscapes of Japan.'],['Along the water’s edge, a pine leans','toward its own reflection.'],['In the distance, a single wingbeat','measures the passing of time.'],['The hills hold the evening light','long after the sun has gone.']][k]
 copy.forEach((s,i)=>text(s,108,755+i*53,'38px Georgia','#526361'))
 text('J A P A N     •     V O L .   0 1',107,1185,'bold 21px Arial')
 }else{
 const colors=[['#f4e1bb','#ef582e'],['#dde3da','#d98448'],['#f4cab0','#fff0c4'],['#91acb5','#ffcb79']][k]
 const sky=g.createLinearGradient(0,0,0,850);sky.addColorStop(0,colors[0]);sky.addColorStop(1,'#fff1d6');g.fillStyle=sky;g.fillRect(0,0,1000,1300)
 g.fillStyle=colors[1];g.beginPath();g.arc(660-k*95,342,165,0,7);g.fill()
 for(let j=0;j<18;j++){g.fillStyle='#fff3db66';g.fillRect(rand()*1200-400,360+rand()*330,rand()*650,rand()*6)}
 for(let i=0;i<7;i++){
 let x=132+rand()*326,y=216+rand()*180,r=10+rand()*15
 g.strokeStyle='#283b36';g.lineWidth=3;g.beginPath();g.moveTo(x-r,y-4);g.quadraticCurveTo(x-6,y-6,x,y+7);g.quadraticCurveTo(x+4,y-5,x+r,y-10);g.stroke()
 }
 ;['#bdbca5','#99aaa0','#729593','#497777','#29595c','#143e43','#092d32'].forEach((color,i)=>{
 g.fillStyle=color
 let drift=0
 for(let x=0;x<1000;x++){
 drift=drift*.977+rand()*6-3
 let y=584+i*102+Math.sin(x/270+i*3+k)*115+Math.sin(x/88+i*7)*28+drift
 g.fillRect(x,y,1,1300-y)
 if(i>2&&rand()<.14){
 let h=rand()**3*(i-2)**2*13+9
 for(let a=0;a<h;a+=2){let w=a*(.04+rand()*.13);g.fillRect(x-w,y-h+a,w*2+1,5)}
 }
 }
 })
 }
 let im=g.getImageData(0,0,1000,1300),d=im.data
 for(let i=0;i<d.length;i+=4){let v=(rand()-.5)*(n%2?25:10);d[i]+=v;d[i+1]+=v;d[i+2]+=v}
 g.putImageData(im,0,0)
 return c
}
