'use strict'
// Use the paths of the static wordmark as masks. Both renders share one drawing.
const matrixLogo = (() => {
 const width=450, top=72, height=225-top, scale=2
 const canvas=document.createElement('canvas')
 canvas.width=width*scale
 canvas.height=height*scale
 canvas.setAttribute('aria-hidden','true')
 const ctx=canvas.getContext('2d')
 const hover=matchMedia('(hover: hover)')
 let host, masks, pending, visible=false, frameId=0, timer=0, last=0
 let target=225, x=225, intensity=0, inside=false, focused=false
 let origin=225, pressedAt=-Infinity
 const clamp=t=>Math.max(0,Math.min(1,t))
 const bell=t=>Math.exp(-t*t)
 const hash=i=>{const f=Math.sin(i*12.9898)*43758.5453;return f-Math.floor(f)}

 async function artwork(src){
  const res=await fetch(src)
  if(!res.ok)throw Error('Missing wordmark')
  const svg=new DOMParser().parseFromString(await res.text(),'image/svg+xml')
  function row(id){
   const group=svg.getElementById(id)
   const matrix=new DOMMatrix(group.getAttribute('transform').replace(/matrix\(|\)/g,'').split(/\s+/).map(Number))
   const mask=new Path2D()
   for(const node of group.querySelectorAll('use')){
    const glyph=svg.querySelector(node.getAttribute('href'))
    mask.addPath(new Path2D(glyph.getAttribute('d')),matrix.translate(+node.getAttribute('x'),0))
   }
   return mask
  }
  return {upper:row('upper'),lower:row('lower')}
 }

 // A tiny bitmap alphabet keeps the columns crisp even on the narrowest screens.
 const digits=[0x7b6f,0x2c97,0x73e7,0x73cf,0x5bc9,0x79cf,0x79ef,0x7249,0x7bef,0x7bcf]
 const font=document.createElement('canvas')
 font.width=50*scale;font.height=18*scale
 const ink=font.getContext('2d')
 ink.scale(scale,scale)
 ;['#ff242b','#ffe1c1','#180000'].forEach((color,row)=>{
  ink.fillStyle=color
  digits.forEach((value,i)=>{
   for(let b=0;b<15;b++)if(value&(1<<(14-b)))ink.fillRect(i*5+b%3,row*6+Math.floor(b/3),1,1)
  })
 })
 function digit(index,row,px,py,size=1){
  ctx.drawImage(font,index*5*scale,row*6*scale,3*scale,5*scale,px,py,3*size,5*size)
 }
 const streams=Array.from({length:75},(_,i)=>({
  px:2+i*6,offset:hash(i+83)*105,speed:30+hash(3+i)*52,
  heat:.45+.55*hash(18+i),index:i,level:0
 }))
 function ramp(y1,y2,colors){
  const grad=ctx.createLinearGradient(0,y1,0,y2)
  colors.forEach(([stop,color])=>grad.addColorStop(stop,color))
  return grad
 }
 const flare=ctx.createRadialGradient(0,0,0,0,0,1)
 flare.addColorStop(0,'#ffd3ad')
 flare.addColorStop(.26,'#ff8366')
 flare.addColorStop(.66,'rgba(255,24,28,.76)')
 flare.addColorStop(1,'rgba(255,12,24,0)')
 const glass=ramp(133,175,[[0,'#ff453b'],[.16,'#be0814'],[.43,'#e21522'],[.56,'#d20b15'],[.8,'#a70410'],[1,'#ff433a']])
 const bevel=ramp(173,209,[[0,'#a69794'],[.15,'#493f40'],[.26,'#1b1416'],[.55,'#534144'],[.8,'#1d1112'],[.91,'#605251'],[1,'#25151a']])
 function beam(center,radius,color){
  const grad=ctx.createLinearGradient(center-radius,0,center+radius,0)
  grad.addColorStop(0,'rgba(255,24,31,0)')
  grad.addColorStop(.5,color)
  grad.addColorStop(1,'rgba(255,24,31,0)')
  return grad
 }
 // The press reaches each column at a different time. Only one wave is live.
 function wave(px,age){
  const dt=age-Math.abs(px-origin)*1.13
  return dt<0?0:clamp(1-dt/540)**1.5
 }
 function paint(t){
  const {upper,lower}=masks
  const age=t-pressedAt, pulse=age<1060, active=pulse||intensity>.005
  const secs=t*.001
  ctx.setTransform(scale,0,0,scale,0,-top*scale)
  ctx.clearRect(0,top,width,height)
  ctx.lineJoin='round'
  ctx.strokeStyle='#000';ctx.lineWidth=5
  ctx.stroke(upper)
  ctx.fillStyle=glass;ctx.fill(upper)
  ctx.fillStyle='#010001';ctx.fill(lower,'evenodd')
  ctx.strokeStyle=bevel;ctx.lineWidth=.62
  ctx.stroke(lower)
  // Centred highlights flow through the LEDs at different speeds, like the GIF.
  ctx.save()
  ctx.clip(upper)
  for(const s of streams){
   const u=s.px
   const hot=bell((u-x)/47)*intensity
   const hit=pulse?wave(u,age):0
   s.level=Math.max(hot*.79,hit)
   const y=128+(s.offset+secs*s.speed*.49)%57
   const shine=.5+.5*Math.sin(u*.115+secs*3.1+Math.sin(secs*1.6+u*.06))
   ctx.fillStyle='#280003'
   ctx.globalAlpha=.05+.28*shine
   ctx.fillRect(u-2,133,6,43)
   ctx.fillStyle='#ff9682'
   ctx.globalAlpha=(.23+.52*(1-shine))*s.heat
   ctx.fillRect(u-2,y-5,6,14)
   ctx.fillStyle='#ff3e37'
   ctx.globalAlpha=.29*(1-shine)
   ctx.fillRect(u-2,132,6,44)
   if(s.level>.01){
    ctx.globalAlpha=s.level
    ctx.fillStyle=hit>.78?'#ffe9c9':'#ff5243'
    ctx.fillRect(u-2,132,6,44)
   }
  }
  // The travelling bright spots are clipped to the split faces, never the gaps.
  for(let i=0;i<16;i++){
   const a=secs*(1.9+hash(11+i)*1.3)+i*4.25
   const u=width*(i+.48)/16+Math.sin(a*.67)*12
   const v=154+Math.sin(a)*18
   ctx.save()
   ctx.globalAlpha=.64+.29*Math.cos(a*1.77)
   ctx.translate(u,v)
   ctx.scale(14,9)
   ctx.fillStyle=flare;ctx.fillRect(-1,-1,2,2)
   ctx.restore()
  }
  ctx.globalAlpha=1
  const glimmer=(secs*82)%620-80
  ctx.fillStyle=beam(glimmer,72,'rgba(255,182,155,.44)')
  ctx.fillRect(0,133,width,42)
  ctx.fillStyle='rgba(20,0,4,.145)'
  for(let y=134;y<176;y+=2)ctx.fillRect(0,y,width,.45)
  for(const s of streams){
   const offset=(s.offset+secs*s.speed)%8
   ctx.globalAlpha=.17+.47*s.level
   for(let y=126+offset,j=0;y<176;y+=8,j++){
    digit(Math.floor(hash(s.index*97+j+Math.floor(t/110))*10),2,s.px,Math.round(y))
   }
  }
  ctx.restore()
  // Very thin, broken catches of light along the cut edge of the black line.
  ctx.save()
  ctx.strokeStyle=beam(450-glimmer,34,'rgba(255,228,210,.67)')
  ctx.lineJoin='miter';ctx.lineWidth=.72
  ctx.stroke(lower)
  ctx.strokeStyle='#edbba2';ctx.lineWidth=.53
  ctx.globalAlpha=.47
  ctx.setLineDash([.6,13,.4,4,.9,28,1.3,17])
  ctx.lineDashOffset=-Math.floor(secs*7)
  ctx.stroke(lower)
  ctx.restore()
  if(!active)return
  ctx.save()
  ctx.clip(lower,'evenodd')
  for(const s of streams){
   if(s.level<.009)continue
   const trail=(secs*s.speed+s.offset)%44
   ctx.globalAlpha=.84*s.level
   ctx.fillStyle='#920010';ctx.fillRect(s.px-2,170,6,42)
   for(let j=0;j<6;j++){
    const y=170+((trail+44-j*7)%44)
    ctx.globalAlpha=s.level*(1-j*.12)
    digit(Math.floor(hash(s.index*66+Math.floor(secs*6)+j)*10),j===0?1:0,s.px,Math.floor(y),1.25)
   }
  }
  ctx.restore()
  ctx.save()
  ctx.lineWidth=.85
  if(intensity>.005){
   ctx.globalAlpha=intensity
   ctx.strokeStyle=beam(x,91,'#ff997c')
   ctx.stroke(lower)
  }
  if(pulse){
   ctx.globalAlpha=clamp(1-(age-490)/465)
   for(const sign of [-1,1]){
    ctx.strokeStyle=beam(origin+sign*age/1.13,77,'#ffe2c9')
    ctx.stroke(lower)
   }
  }
  ctx.restore()
  // Short, independently timed streams spill from the touched letter only.
  for(const s of streams){
   if(s.index%3===0)continue
   const dt=age-Math.abs(s.px-origin)*1.13
   const hit=pulse&&dt>0&&dt<465?Math.sin(dt/465*Math.PI):0
   const head=hit?dt*.18+s.heat*18:(secs*s.speed+s.offset)%85
   const amount=Math.max(.56*intensity*bell((s.px-x)/39),hit*.85)
   if(amount<.03)continue
   for(let j=0;j<5;j++){
    const py=Math.round(87+head-7*j)
    if(py>128||py<81)continue
    ctx.globalAlpha=amount*(1-j*.18)*clamp((py-81)/14)
    digit((s.index+j+Math.floor(t/110))%10,j===0?1:0,s.px,py)
   }
  }
  ctx.globalAlpha=1
 }
 function stop(){
  cancelAnimationFrame(frameId);clearTimeout(timer);frameId=timer=last=0
 }
 function schedule(){
  clearTimeout(timer)
  if(!frameId&&visible&&masks&&!document.hidden&&!world.reduced())frameId=requestAnimationFrame(tick)
 }
 function tick(t){
  frameId=0
  if(!visible||world.reduced()||document.hidden)return
  const dt=last?Math.min(100,t-last):40
  last=t
  const aim=inside||focused?1:0
  intensity+=(aim-intensity)*(1-Math.exp(-dt/(aim?65:125)))
  x+=(target-x)*(1-Math.exp(-dt/45))
  paint(t)
  host.classList.add('illuminated')
  if(t-pressedAt<1080||Math.abs(x-target)>.5||Math.abs(aim-intensity)>.004)schedule()
  else timer=setTimeout(schedule,aim?32:90)
 }
 function sync(){
  stop()
  if(world.reduced()){
   host?.classList.remove('illuminated')
   intensity=0;pressedAt=-Infinity
  }else schedule()
 }
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.target===host){visible=entry.isIntersecting;sync()}
 })
 function position(ev){
  const box=host.getBoundingClientRect()
  return width*clamp((ev.clientX-box.left)/box.width)
 }
 function track(ev){
  if(!hover.matches||ev.pointerType==='touch')return
  target=position(ev)
  if(!inside&&intensity<.1)x=target
  inside=true;schedule()
 }
 function leave(){inside=false;schedule()}
 function press(ev){
  if(ev.button||ev.altKey||ev.metaKey||ev.ctrlKey||ev.shiftKey||world.reduced())return
  origin=ev.detail?position(ev):width/2
  pressedAt=performance.now()
  schedule()
 }
 function mount(link){
  stop();observer.disconnect()
  host=link
  inside=focused=visible=false;intensity=0
  if(!host||!ctx||!window.Path2D||!window.DOMMatrix)return
  host.append(canvas)
  if(masks&&!world.reduced())host.classList.add('illuminated')
  observer.observe(host)
  host.addEventListener('pointerenter',track)
  host.addEventListener('pointermove',track)
  host.addEventListener('pointerleave',leave)
  host.addEventListener('pointercancel',leave)
  host.addEventListener('focus',()=>{if(host.matches(':focus-visible')){x=target=width/2;focused=true;schedule()}})
  host.addEventListener('blur',()=>{focused=false;schedule()})
  host.addEventListener('click',press)
  if(!pending)pending=artwork(host.querySelector('img').src).then(paths=>{masks=paths;sync()}).catch(()=>{pending=null})
 }
 document.addEventListener('visibilitychange',sync)
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']})
 return {mount,digits}
})()
