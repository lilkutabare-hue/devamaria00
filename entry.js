'use strict'
// The preview host serves a flat collection of documents under its project path.
const siteRoot=document.documentElement.dataset.base||''
function route(path=location.pathname){
 if(siteRoot&&path.startsWith(siteRoot+'/'))path=path.slice(siteRoot.length)
 if(siteRoot)path=path.replace(/\.html$/,'').replace(/^\/index$/,'/').replace(/^\/(shop|archive)-/,'/$1/')
 return path.replace(/\/+$/,'')||'/'
}
function webURL(path){
 if(!siteRoot||!path.startsWith('/'))return path
 return siteRoot+(path==='/'?'/':'/'+path.slice(1).replaceAll('/','-')+'.html')
}
// A short, optional entrance. No access control and no changes to browser history.
const entrance=(()=>{
 const gate=document.querySelector('#gate'), key=gate.querySelector('.passkey')
 const lock=gate.querySelector('.keyhole'),body=document.body
 const token='dm-iron-key'
 let drag=null, motion=null, opening=false, returnTo=null, moved=false, keyboard=false
 const historyState=()=>{try{return sessionStorage.getItem(token)}catch{return null}}
 function pixels(img){
  const canvas=img.nextElementSibling
  function ready(){
   if(!img.naturalWidth)return
   const c=canvas.getContext('2d')
   if(c){
    c.imageSmoothingQuality='high'
    c.drawImage(img,0,0,canvas.width,canvas.height)
    img.parentNode.classList.add('pixel')
   }
  }
  if(img.complete)ready()
  else img.addEventListener('load',ready,{once:true})
 }
 lock.querySelectorAll('img').forEach(pixels)
 function show(origin=null){
  if(gate.open||route()!=='/'||!gate.showModal)return
  returnTo=origin
  gate.className=''
  keyboard=opening=moved=false
  gate.showModal()
  body.classList.add('gated')
  key.focus({preventScroll:true})
 }
 function stop(){
  drag=null
  motion?.cancel();motion=null
  key.style.transform=''
  gate.className=''
 }
 function close(){
  if(!gate.open)return
  stop()
  gate.close()
  body.classList.remove('gated')
  world.place()
  if(returnTo?.isConnected)returnTo.focus({preventScroll:true})
  else if(keyboard)document.querySelector('.homeLink')?.focus({preventScroll:true})
  if(!returnTo&&!world.reduced()){
   for(const node of document.querySelectorAll('#top,#stage')){
    node.animate?.([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'steps(8)'})
   }
  }
  returnTo=null
 }
 function unlock(){
  if(opening||!gate.open)return
  opening=true
  try{sessionStorage.setItem(token,'1')}catch{}
  const start=getComputedStyle(key).transform
  stop()
  if(world.reduced()||!key.animate)return close()
  gate.className='accept'
  const r=key.getBoundingClientRect(), l=lock.getBoundingClientRect()
  const x=l.left+l.width*.5-r.left-r.width*.5,y=l.top+l.height*.39-r.top-r.height*.07
  const into='translate('+x+'px,'+y+'px)'
  motion=key.animate([
   {transform:start==='none'?'translate(0,0)':start},
   {transform:into+' scale(.7)',offset:.33},
   {transform:into+' scale(.52)',offset:.48},
   {transform:into+' scale(.32)',offset:.62,opacity:1},
   {transform:into+' scale(.13)',offset:.73,opacity:0},
   {transform:into+' scale(.13)',opacity:0}
  ],{duration:900,easing:'ease-out',fill:'forwards'})
  motion.onfinish=close
 }
 function cancel(){
  if(!drag||opening)return
  const start=key.style.transform
  stop()
  if(start&&!world.reduced()&&key.animate)
   motion=key.animate([{transform:start},{transform:'translate(0,0)'}],{duration:195,easing:'ease-out'})
 }
 key.addEventListener('pointerdown',e=>{
  if(opening||drag||!e.isPrimary||e.button!==0)return
  stop()
  const r=key.getBoundingClientRect(),l=lock.getBoundingClientRect()
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,w:l.width,tx:l.x+l.width*.5-r.x-r.width*.5,ty:l.y+l.height*.39-r.y-r.height*.07}
  moved=false
  gate.className='drag'
  try{key.setPointerCapture(e.pointerId)}catch{}
 })
 window.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!moved&&Math.hypot(dx,dy)<6)return
  moved=true
  const {tx,ty,w}=drag
  // Catch either the tooth or the bow so a thumb can obscure the exact target.
  drag.near=Math.abs(dx-tx)<w*.36&&dy<ty+w*.33&&dy>ty-w*.71
  gate.classList.toggle('near',drag.near)
  if(drag.near){dx=tx;dy=ty}
  key.style.transform='translate('+dx+'px,'+dy+'px)'
 })
 window.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return
  if(moved&&drag.near)unlock()
  else cancel()
 })
 key.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)cancel()})
 window.addEventListener('pointercancel',cancel)
 window.addEventListener('blur',cancel)
 window.addEventListener('resize',cancel)
 key.addEventListener('click',e=>{if(!moved||!e.detail)unlock()})
 lock.addEventListener('click',unlock)
 gate.addEventListener('cancel',e=>{e.preventDefault();unlock()})
 gate.addEventListener('keydown',()=>{keyboard=true})
 gate.addEventListener('pointerdown',()=>{keyboard=false})
 window.addEventListener('popstate',close)
 if(!historyState())show()
 return {show}
})()
