'use strict'
// A single, reusable scene. The still render also covers WebGL context loss.
const orbit=(()=>{
 let target,renderer,model,broken=false,raf=0,stamp=0,elapsed=0
 let hand=null,turn=0,speed=0,manual=false,bindings
 function attach(node){
  bindings=new AbortController()
  const on=(type,fn)=>node.addEventListener(type,fn,{signal:bindings.signal})
  let suppress=false
  for(const type of ['contextmenu','dragstart','selectstart','copy'])on(type,e=>e.preventDefault())
  on('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||hand)return
   suppress=false
   speed=0
   hand={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,at:e.timeStamp,start:e.timeStamp,rate:Math.PI*2/node.clientWidth}
   try{node.setPointerCapture(e.pointerId)}catch{}
  })
  on('pointermove',e=>{
   if(hand?.id!==e.pointerId)return
   const dx=e.clientX-hand.x,dy=e.clientY-hand.y
   if(!hand.rotating){
    if(Math.hypot(dx,dy)<6)return
    suppress=true
    if(e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx))return
    hand.rotating=true
    node.classList.add('spinning')
   }
   const delta=(e.clientX-hand.last)*hand.rate
   speed=Math.max(-.013,Math.min(.013,delta/Math.max(8,e.timeStamp-hand.at)))
   turn+=delta
   hand.at=e.timeStamp
   hand.last=e.clientX
   if(world.reduced()){manual=true;refresh()}
  })
  function end(e){
   if(hand?.id!==e.pointerId)return
   if(e.type!=='pointerup'||e.timeStamp-hand.start>430)suppress=true
   if(e.type!=='pointerup'||world.reduced()||e.timeStamp-hand.at>100)speed=0
   node.classList.remove('spinning')
   hand=null
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(type,end)
  on('click',e=>{
   if(suppress&&e.detail){e.preventDefault();e.stopPropagation()}
   suppress=false
  })
  on('keydown',e=>{
   if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
   e.preventDefault()
   turn+=(e.key==='ArrowLeft'?-1:1)*Math.PI/6
   speed=0;manual=true;refresh()
  })
 }
 const buttons=new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.classList.toggle('moving',entry.isIntersecting)
 })
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.target===target))refresh()
 })
 const resize=new ResizeObserver(()=>refresh())
 function build(){
  const T=window.THREE
  renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.domElement.addEventListener('webglcontextlost',event=>{
   event.preventDefault();broken=true;refresh()
  })
  renderer.domElement.addEventListener('webglcontextrestored',()=>{broken=false;refresh()})
  model=BloodOrbit.create()
 }
 function frame(t){
  if(!target||document.hidden||broken)return
  const still=world.reduced()
  if(!still)raf=requestAnimationFrame(frame)
  const dt=stamp?Math.min(t-stamp,100):0
  if(stamp&&dt<(hand||Math.abs(speed)>.0005?14:33))return
  if(!still){
   elapsed+=dt
   if(!hand){turn+=speed*dt;speed*=Math.exp(-dt/280)}
  }
  stamp=t
  model.pose(elapsed*.00076,turn)
  renderer.render(model.scene,model.camera)
 }
 function refresh(){
  cancelAnimationFrame(raf);stamp=0
  if(!target)return
  const r=target.getBoundingClientRect()
  if(document.body.classList.contains("gated")||r.bottom<0||r.top>innerHeight||!r.width||document.hidden||(world.reduced()&&!manual)||broken){
   if(broken||world.reduced())target.classList.remove('live')
   return
  }
  try{
   if(!renderer)build()
   const width=Math.min(1280,Math.round(r.width*devicePixelRatio))
   if(renderer.domElement.width!==width)renderer.setSize(width,Math.round(width*535/637),false)
   if(renderer.domElement.parentNode!==target)target.append(renderer.domElement)
   frame(performance.now())
   target.classList.add('live')
  }catch{broken=true;target.classList.remove('live')}
 }
 function sync(){
  observer.disconnect();resize.disconnect();buttons.disconnect()
  const portals=document.querySelector('.portals')
  if(portals)buttons.observe(portals)
  const next=document.querySelector('.reel')
  if(next!==target){
   bindings?.abort()
   hand=null;speed=0;manual=false;target=next
   if(target)attach(target)
  }
  if(target){observer.observe(target);resize.observe(target)}
  refresh()
 }
 document.addEventListener('visibilitychange',refresh)
 new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class']})
 return {sync}
})()
