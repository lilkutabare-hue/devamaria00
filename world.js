'use strict'
const world=(()=>{
 const pet=document.getElementById('pet'),backdrop=document.getElementById('sky'),sky=backdrop.querySelector('canvas')
 const system=matchMedia('(prefers-reduced-motion: reduce)')
 let off=system.matches
 try{off=system.matches||localStorage.dmReduced==='1'}catch{}
 let x=0,y=0,gx=0,gy=0,targetX=0,targetY=0,lastMove=0,fxTimer,phase=0,idle=0,distance=0,side=1,rest=0,start=0,lastFrame=-1,lastRain=0,footer=false,focus=false,paused=false
 const tile=document.createElement('canvas'),ctx=tile.getContext('2d'),screen=sky.getContext('2d',{alpha:false})
 function sizeSky(){
  sky.width=innerWidth;sky.height=innerHeight
 }
 tile.width=tile.height=400
 let state=60921
 const rand=()=>{state=(state*16807)%2147483647;return state/2147483647}
 const columns=Array.from({length:22},(_,j)=>({x:j*400/22,y:rand()*400,len:10+Math.floor(rand()*20),pace:6+rand()*19,alpha:.26+.55*rand(),nums:Array.from({length:30},()=>String(Math.floor(10*rand())))}))
 function rain(t){
  ctx.fillStyle='#000';ctx.fillRect(0,0,400,400);ctx.font='bold 14px monospace'
  for(const col of columns){
   const h=(col.y+t*col.pace*.001)%400
   for(let j=0;j<col.len;j++){
    const v=((h-j*14.3)%400+400)%400
    ctx.fillStyle='rgba(236,15,34,'+(col.alpha*(1-j/col.len)**.85)+')'
    ctx.fillText(col.nums[j],col.x,v);if(v<16)ctx.fillText(col.nums[j],col.x,v+400)
   }
  }
  screen.fillStyle=screen.createPattern(tile,'repeat')
  screen.save();screen.scale(.5,.5);screen.fillRect(0,0,sky.width*2,sky.height*2);screen.restore()
 }
 sizeSky();rain(0)
 function lightning(host,seed){
  if(host.querySelector('svg'))return
  state=seed
  let lines=''
  function strike(x,y,u,v,thick,level){
   const n=level?10:21,l=Math.hypot(u-x,v-y)
   let p='M'+x+' '+y
   for(let i=1;i<=n;i++){
    const k=i/n,z=(rand()-.5)*Math.min(l*.075,26),a=x+(u-x)*k+z,b=y+(v-y)*k+(rand()-.5)*13
    p+='L'+a.toFixed(1)+' '+b.toFixed(1)
    if(level<2&&rand()>.79)strike(a,b,a+(u-x)*.31+(rand()-.5)*112,b+(rand()-.5)*125,thick*.48,level+1)
   }
   lines+='<path d="'+p+'" stroke-width="'+thick+'"/>'
  }
  for(const s of [-1,1])for(let j=0;j<5;j++)strike(500+s*62,210+rand()*80,500+s*(250+rand()*205),rand()*500,1+rand()*1.7,0)
  host.innerHTML='<svg viewBox="0 0 1000 500" preserveAspectRatio="none" fill="none" stroke="#ffb5ad" aria-hidden="true"><g>'+lines+'</g></svg>'
 }
 function place(move=false){
  if(!off)backdrop.style.backgroundPositionY=-(scrollY%200)+'px'
  const narrow=innerWidth<768,top=document.querySelector('header nav')
  if(!top)return
  const foot=document.querySelector('footer nav'),page=document.body.dataset.page
  const atBottom=foot.getBoundingClientRect().top<innerHeight-8
  const atTop=top.getBoundingClientRect().top>-15
  footer=atBottom&&!atTop
  document.body.classList.toggle('atFooter',footer)
  const nav=footer?foot:top
  // The mascot keeps to the free margin and the active footer link.
  const active=nav.querySelector('[aria-current]')
  const a=active?.offsetWidth?active:Array.from(nav.querySelectorAll('a')).find(el=>el.offsetWidth)
  if(!a)return
  const rect=a.getBoundingClientRect(),field=(innerWidth-1024)/2
  const walking=!footer&&!atTop&&!narrow&&field>90&&!['checkout','admin','order','pay','booking'].includes(page)
  const visible=(walking||footer)&&page!=='admin'&&!document.querySelector('dialog[open]')
  pet.disabled=!visible||off
  pet.style.visibility=visible?'visible':'hidden'
  const box=pet.offsetWidth
  const nx=footer&&narrow?Math.max(3,innerWidth/2-box-76):walking?(field-box)*.5:Math.min(innerWidth-box,Math.max(0,rect.left+(rect.width-box)*.5))
  const ny=footer&&narrow?rect.top+2:walking?innerHeight*.32+Math.min(innerHeight*.45,scrollY*.23):rect.top-pet.offsetHeight
  if(move){clearTimeout(fxTimer);pet.querySelector('video')?.remove();pet.classList.remove('reacting')}
  if(move&&Math.abs(nx-x)>5&&!off){start=performance.now();gx=x;gy=y;distance=nx-gx;side=Math.sign(distance);rest=performance.now()+Math.min(600,265+Math.abs(distance)*.5)}
  else if(!move){x=nx;y=ny;rest=0}
  targetX=nx;targetY=ny
  if(!rest||off){x=nx;y=ny;transform()}
 }
 function transform(){pet.style.transform='translate3d('+x+'px,'+y+'px,0)'}
 let rig
 function build(){
  if(!window.THREE||off)return
  const T=THREE,canvas=pet.querySelector('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true})||canvas.getContext('webgl',{alpha:true,antialias:true})
  if(!gl)return
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  renderer.setSize(168,196,false)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.7,3.7,7.8,-.84,.01,100)
  camera.position.set(0,0,18)
  const node=(p,x=0,y=0,z=0)=>{const a=new T.Group();p.add(a);a.position.set(x,y,z);return a}
  const actor=node(scene),body=node(actor,0,3.1),head=node(body,0,2.1),cape=node(body,0,.8,-.2)
  const light=new T.DirectionalLight(0xffe6d9,1.8);light.position.set(-5,7,5);scene.add(light,new T.AmbientLight(0xffe8eb,.8))
  const rim=new T.PointLight(0xff1025,2);rim.position.set(4,4,-3);scene.add(rim)
  const mat=(color,shine=45)=>new T.MeshPhongMaterial({color,specular:0x916973,shininess:shine,side:T.DoubleSide})
  const black=mat(0x26171e),cherry=mat(0x6a081c),metal=mat(0xe4c6bc,90)
  function mesh(p,g,m,x=0,y=0,z=0){const t=new T.Mesh(g,m);p.add(t);t.position.set(x,y,z);return t}
  function ball(p,m,x,y,z,w,h,d){
   const a=mesh(p,new T.SphereGeometry(1,18,14),m,x,y,z);a.scale.set(w,h,d);return a
  }
  ball(head,black,-.17,.16,-.28,1.45,1.13,1.06)
  ball(body,black,0,-.52,0,.9,1.28,.6)
  const legs=[],arms=[]
  for(const sign of [-1,1]){
    let hip=node(actor,sign*.40,2.62,0),knee=node(hip,0,-1.15)
    ball(hip,black,0,-.55,0,.32,.78,.36)
    ball(knee,black,0,-.55,0,.34,.68,.39)
    ball(knee,black,0,-1.16,.22,.46,.32,.7)
    for(let i=0;i<3;i++)ball(knee,metal,0,-.76-i*.1,.37,.24,.018,.06)
    legs.push({hip,knee,sign})
    const arm=node(body,sign*.87,.46,0)
    ball(arm,black,0,-.62,0,.33,.79,.38)
    ball(arm,metal,0,-1.2,.1,.22,.26,.23);arms.push({arm,sign})
    const curve=new T.CatmullRomCurve3([[0,0,0],[.45,.65,0],[1.23,.87,0],[1.7,.34,.18],[1.6,-.3,.28],[1.15,-.4,.42],[1.05,-.2,.62]].map(([x,y,z])=>new T.Vector3(x*sign,y,z)))
    mesh(head,new T.TubeGeometry(curve,22,.27,12,false),black,-.18,.12,-.15)
  }
  const tail=node(body,.7,-1.25,-.6)
  mesh(tail,new T.TubeGeometry(new T.CatmullRomCurve3([[0,0,0],[1,-.7,0],[1.51,-.2,.2],[1.45,.66,.2],[1.8,.72,0]].map(v=>new T.Vector3(...v))),16,.095,9,false),cherry)
  mesh(tail,new T.ConeGeometry(.26,.64,5),metal,1.8,.74,0).rotation.z=-2
  function skin(tex,parent,part){
   const g=new T.PlaneGeometry(1,1,44,32),pos=g.attributes.position,uv=g.attributes.uv
   for(let i=0;i<pos.count;i++){
    const u=uv.getX(i),v=uv.getY(i),dx=u-.5
    if(part==='head'){
     const y=(v-.5)*2.91
     pos.setXYZ(i,dx*5,y,.28+1.05*Math.sqrt(Math.max(0,1-4*dx*dx))-.19*y*y)
     uv.setXY(i,u,1-(1-v)*.406)
    }else{
     let k=(1-v),a=dx*3.65
     pos.setXYZ(i,(1.02+.9*k)*Math.sin(a),.42-3.13*k,(.73+.39*k)*Math.cos(a)+.11*Math.sin(10*a)+.3)
     uv.setXY(i,.5+dx*(.6+.17*k),1-(.407+k*.441))
    }
   }
   g.computeVertexNormals()
   mesh(parent,g,new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.16,side:T.DoubleSide}))
  }
  new T.TextureLoader().load('/devamaria00/nocturne.webp',tex=>{
   skin(tex,head,'head');skin(tex,cape,'coat')
   pet.classList.add('ready');delete pet.dataset.drawn
  })
  canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();pet.classList.remove('ready');paused=true})
  canvas.addEventListener('webglcontextrestored',()=>{paused=false;pet.classList.add('ready')})
  return (t,moving,progress,look,sleep)=>{
   const stride=Math.sin(phase),lift=Math.abs(Math.cos(phase)),amp=moving?Math.min(1,progress*10,(1-progress)*10):0
   actor.rotation.y=side*.98*amp+look*.19*(1-amp)
   head.rotation.y=look*.22
   head.rotation.z=look*-.085+(sleep?.22:0)
   head.rotation.x=sleep?.5:pitch*.135+Math.sin(t*.0016)*.035
   body.position.y=3.1+(moving?lift*.17:Math.sin(t*.0023)*.035)-(sleep?.48:0)
   cape.rotation.x=amp*.27+.035*Math.sin(t*.003)
   tail.rotation.z=.24*Math.sin(t*.003)+amp*.2*stride
   for(const {hip,knee,sign} of legs){
    hip.rotation.x=amp*(sign*stride*.47-.13)
    knee.rotation.x=amp*Math.max(0,sign*Math.cos(phase))*.64
    hip.position.y=2.62+amp*.03*lift
   }
   arms.forEach(({arm,sign})=>{arm.rotation.x=amp*sign*stride*.54})
   renderer.render(scene,camera)
   pet.dataset.drawn="true"
  }
 }
 let px=innerWidth*.5,py=0,look=0,pitch=0,greetings=0
 function greet(){react(['25','44','17'][greetings++%3])}
 document.addEventListener('pointerleave',()=>{px=x+pet.offsetWidth/2;py=y+pet.offsetHeight*.35})
 function animate(t){
  requestAnimationFrame(animate)
  if(off||document.hidden)return
  const moving=rest>t
  if(!backdrop.classList.contains('original')&&t-lastRain>115&&!focus){rain(t);lastRain=t}
  if(t-lastFrame<(moving?15:38)||pet.style.visibility==='hidden')return
  lastFrame=t
  const progress=moving?Math.max(0,(t-start)/(rest-start)):1
  if(moving){
   const p=progress*progress*(3-2*progress)
   x=gx+distance*p;y=gy+(targetY-gy)*p
   phase=p*Math.PI*2*Math.max(1,Math.round(Math.abs(distance)/80))
  }else if(rest){rest=0;x=targetX;y=targetY}
  transform()
  look+=((focus?0:Math.min(1,Math.max(-1,(px-x-pet.offsetWidth/2)/170)))-look)*.24
  pitch+=((focus?0:Math.min(1,Math.max(-1,(py-y-pet.offsetHeight*.35)/280)))-pitch)*.18
  if(!paused&&(!focus||moving||!pet.dataset.drawn))rig?.(t,moving,progress,look,t-lastMove>20000)
 }
 function react(id){
  if(off)return
  clearTimeout(fxTimer);pet.querySelector('video')?.remove();pet.classList.remove('reacting')
  const v=document.createElement('video');v.src='/devamaria00/mini-'+id+'.webm';v.playsInline=true;v.muted=true;v.autoplay=true
  pet.append(v);v.onplaying=()=>{if(v.isConnected)pet.classList.add('reacting')}
  fxTimer=setTimeout(()=>{v.remove();pet.classList.remove('reacting')},1550)
 }
 function sync(){
  document.body.classList.toggle('still',off)
  document.querySelectorAll('video').forEach(v=>{if(off)v.pause();else v.play().catch(()=>{})})
  document.querySelectorAll('.electric').forEach((h,i)=>lightning(h,727+i*57))
  focus=['checkout','pay','admin'].includes(document.body.dataset.page)
  if(!rig&&!off&&document.body.dataset.page!=='admin')try{rig=build()}catch{}
  if(off){pet.querySelector('video')?.remove();pet.classList.remove('reacting')}
 }
 window.addEventListener('pointermove',ev=>{if(ev.pointerType==='mouse'){px=ev.clientX;py=ev.clientY}lastMove=performance.now()},{passive:true})
 window.addEventListener('pointerdown',ev=>{lastMove=performance.now();px=ev.clientX;py=ev.clientY},{passive:true})
 document.addEventListener('focusin',ev=>{if(ev.target instanceof HTMLElement){focus=ev.target.matches('input,textarea,select')||['checkout','pay','admin'].includes(document.body.dataset.page);if(ev.target.matches('a,button')){const rect=ev.target.getBoundingClientRect();px=rect.left+rect.width/2;py=rect.top+rect.height/2}}})
 window.addEventListener('scroll',()=>place(false),{passive:true})
 document.fonts?.ready.then(()=>place(false))
 window.addEventListener('resize',()=>{sizeSky();rain(off?0:performance.now());place(false)})
 document.addEventListener('visibilitychange',()=>place(false))
 system.addEventListener('change',()=>{off=system.matches;sync();place()})
 requestAnimationFrame(animate)
 return {place,react,greet,sync,reduced:()=>off,toggle(){off=!off;try{localStorage.dmReduced=off?'1':'0'}catch{}sync();place()}}
})()

