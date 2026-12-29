'use strict'
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s))
const stage=$('#stage'), modal=$('#modal')
const e=x=>String(x??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'})[k])
const img=(name,alt='',cls='',eager=false)=>'<img src="'+(name.startsWith('/')?e(name.replace(/^\/media\//, '/devamaria00/')):'/devamaria00/'+name+'.webp')+'" alt="'+e(alt)+'" class="'+cls+'" '+(eager?'':'loading="lazy"')+' draggable="false">'
const webm=(id,alt='')=>'<video poster="/devamaria00/nocturne.webp" muted playsinline autoplay loop disablepictureinpicture aria-label="'+e(alt)+'" src="/devamaria00/mini-'+id+'.webm"></video>'
const icon=(k)=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55" aria-hidden="true"><path d="'+({bag:'M4 7H20L21 21H3ZM8 10V6A4 4 0 0 1 16 6V10',right:'M3 12H21M14 5L21 12L14 19',left:'M21 12H3M10 5L3 12L10 19',close:'M5 5L19 19M5 19L19 5',up:'M12 22V2M5 10L12 2L19 10',zoom:'M17 17L22 22M6 11H16M11 6V16M20 11A9 9 0 1 0 2 11A9 9 0 1 0 20 11',ig:'M7 3H17Q21 3 21 7V17Q21 21 17 21H7Q3 21 3 17V7Q3 3 7 3M16 12A4 4 0 1 0 8 12A4 4 0 1 0 16 12M18 6H17',tg:'M2 11L22 3L18 21L11 15L7 18L8 13L18 6L7 12Z'})[k]+'"/></svg>'
const act=(a,t,c='')=>'<button type="button" class="'+c+'" data-do="'+e(a)+'">'+t+'</button>'
const link=(url,t,cls='')=>'<a '+(url.startsWith('https:')?'target="_blank" rel="noopener" ':'')+'href="'+e(webURL(url))+'" class="'+cls+'">'+t+'</a>'
const btn=(url,t)=>link(url,t,'btn')
const field=(label,key,value='',options='')=>'<label class="field">'+label+'<input name="'+key+'" value="'+e(value)+'" maxlength="120" '+options+'></label>'
const area=(label,key,value='',opt='')=>'<label class="field">'+label+'<textarea name="'+key+'" maxlength="1000" '+opt+'>'+e(value)+'</textarea></label>'
const formEnd=text=>'<div class="error" role="alert"></div><button class="btn solid" type="submit">'+text+icon('right')+'</button>'
const heading=(t,sub='')=>'<div class="heading"><h1>'+t+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div>'
const empty=(title,desc,cta='',emoji='17')=>'<div class="empty">'+webm(emoji)+heading(title,desc)+cta+'</div>'
const store={get(k,d){try{return JSON.parse(localStorage.getItem('dm-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('dm-'+k,JSON.stringify(v))}catch{}}}
const fmt=(t,opt={day:'numeric',month:'long'})=>new Date(t*1000).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',...opt})
const hour=t=>fmt(t,{hour:'2-digit',minute:'2-digit'}),longDate=t=>fmt(t,{day:'numeric',month:'long',year:'numeric'})+' · '+hour(t)
const social={tg:'https://t.me/devamaria00',ig:'https://instagram.com/gothamdrive3g',artist:'https://t.me/angelrlgn'}
let catalog,cart=store.get('cart',[]),chosen=store.get('chosen',{}),undo=null
let toastTimer,serial=0,delta=0,activePath='',locked=false,zoomed=false,photo=0,lightbox=null
const time=()=>Math.floor(Date.now()/1000)+delta
const loadCatalog=async()=>{catalog=window.dmCatalog}
function toast(text,action=''){
 clearTimeout(toastTimer)
 const b=$('#toast');b.innerHTML=e(text)+action;b.hidden=false
 toastTimer=setTimeout(()=>b.hidden=true,action?5600:3000)
}
const menu=[['/shop','Products','Одежда'],['/archive','Archive','Архив'],['/tattoo','Tattoo','Тату'],['/contact','Contact','Контакты'],['/cart','Cart','Корзина']]
const folio=(label,title,sub='')=>'<div class="heading"><h1 aria-label="'+e(title)+'" lang="en">'+label+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div>'
const noticeText='悪魔に魂を売ったって…構わない…'
function header(){
 const path=route()
 const active=path==='/booking'?'/tattoo':'/'+path.split('/')[1]
 const count=cart.reduce((n,l)=>n+l.qty,0)
 const links=full=>menu.filter(([url])=>full||url!=='/tattoo').map(([url,name,ru])=>{
  const label=name+(url==='/cart'&&count?' ('+count+')':'')
  return '<a href="'+webURL(url)+'" title="'+ru+'" aria-label="'+label+' · '+ru+'" '+(active===url?'aria-current="page"':'')+' class="nav-'+url.slice(1)+'" lang="en">'+label+'</a>'
 }).join('')
 const notice=store.get('noticeClosed')===noticeText?'':'<div class="notice"><a href="'+webURL('/tattoo')+'" title="Тату" aria-label="Тату"><span lang="ja">'+e(noticeText)+'</span></a>'+act('hideNotice',icon('close')+'<span class="sr">Закрыть объявление</span>','hideNotice')+'</div>'
 $('#top').innerHTML=notice+'<div class="mast"><nav aria-label="Разделы">'+(path==='/'?'':link('/','Home','nav-home'))+links(false)+act('more','More','more')+'</nav><a href="'+webURL('/')+'" class="homeLink" aria-label="DEVAMARIA00 · Главная"><img src="/devamaria00/digital.svg?v=3.3" alt="DEVAMARIA00" width="450" height="225"></a></div>'
 if(typeof matrixLogo!=='undefined')matrixLogo.mount($('#top .homeLink'))
 const replay=path==='/'?act('relock',img('key','Снова открыть замок'),'relock'):' · '
 $('#foot').innerHTML='<nav aria-label="Все разделы"><a href="'+webURL('/')+'" '+(active==='/'?'aria-current="page"':'')+'>Home</a>'+links(true)+'</nav><div class="socials">'+link(social.ig,icon('ig')+'<span class="sr">Instagram</span>')+link(social.tg,icon('tg')+'<span class="sr">Telegram</span>')+'</div>'+'<div class="colophon">DEVAMARIA00'+replay+act('motion',motionLabel())+'</div>'
}
function motionLabel(){return world.reduced()?'Play':'Pause'}
function updateCount(){header();world.place(false)}
function glints(n=4){return Array.from({length:n},(_,i)=>'<i class="glint f'+i+'"></i>').join('')}
const product=id=>catalog.products.find(p=>p.id===id)
const sold=p=>!Object.values(p.stock).some(n=>n>0)
// Three editorial thumbnails from the same photographs as the product pages.
function printPanel(p){
 const art=(inner,cls='')=>'<div class="garment print '+cls+'" aria-hidden="true">'+inner+'</div>'
 const sparks='<div class="electric"></div>'+glints(4)
 if(p.id==='spiral')return art(sparks+img(p.images[1],'','rear')+img(p.images[0],'','cover')+img('star','','foil')+img('drop','','jewel')+'<b>スパイラル</b><i>Spiral Zip</i>','polar')
 const leather=p.id==='mountain'
 const coords=leather?'178 145 24 24':'195 186 21 21'
 const [x,y,w,h]=coords.split(' ').map(Number)
 const window=leather?'17 108 55 55':'248 102 59 59'
 const [u,v,a,b]=window.split(' ').map(Number)
 const trace='<svg class="trace" viewBox="0 0 328 328" stroke="currentColor" fill="none" stroke-width="1">'+
  '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/><path d="M'+(leather?x:x+w)+' '+(y+h/2)+'H'+(leather?103:245)+'L'+(leather?u+a:u)+' '+(v+b/2)+'"/>'+
  '<path d="M18 281H70L82 267H130L139 258H156 M196 59V39L210 25H235 M267 249H310V286H279L255 306H181"/><path stroke-width="2" d="M102 302H130V295H172 M275 270L290 245L305 270Z"/></svg>'
 return art(img(p.images[0],'','cover')+trace+img(p.images[leather?2:3],'','inset')+
  '<b>'+e(p.brand)+'</b><i>'+(leather?'マウンテン':'スネーク')+'</i>'+
  '<small>'+(leather?'MOUNTAIN<br>AW 2012':'SNAKESKIN<br>BLACK DENIM')+'</small>'+
  img(leather?'bat':'portrait','','stamp')+img('drop','','jewel')+
  '<span>DEVAMARIA00 / '+e(p.name.toUpperCase())+'</span>'+glints(3),leather?'metal':'skin')
}
// Only the original archive cutouts are known to be matching front/back pairs.
function garment(p,i){
 const pair=p.images.length>1&&p.images.slice(0,2).every(url=>/^\/media\/p\d+-[023]\.webp$/.test(url))
 if(pair&&p.version===1&&['spiral','mountain','snake'].includes(p.id))return printPanel(p)
 return '<div class="garment'+(pair?' pair':'')+'">'+(pair?img(p.images[1],'','reverse',i<3):'')+img(p.images[0],p.name,'primary',i<3)+'</div>'
}
const titleOf=p=>e([p.brand,p.name].filter(Boolean).join(' '))
function tile(p,i){
 return '<a class="piece" href="'+webURL('/shop/'+p.id)+'" data-id="'+p.id+'">'+garment(p,i)+'<div class="caption"><div><h2>'+titleOf(p)+'</h2></div></div></a>'
}
const grid=()=>catalog.products.length?'<div class="grid">'+catalog.products.map(tile).join('')+'</div>':empty('Коллекция закрыта','Вещи появятся позже',btn('/archive','К архиву'))

const docked=matchMedia('(max-width:767px), (pointer:coarse) and (max-height:520px)')
const portals=document.createElement('nav')
portals.className='portals'
portals.setAttribute('aria-label','Коллекции и работы')
portals.innerHTML=[['shop','key','Products'],['tattoo','heart','Tattoo'],['archive','star','Archive']]
 .map(([url,cls,title])=>link('/'+url,'<i aria-hidden="true"></i>'+title,cls)).join('')
function placePortals(){
 const reel=$('.reel'),part=route().split('/')[1]
 for(const a of portals.children){
  if(route(a.pathname)==='/'+(part==='booking'?'tattoo':part))a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
 if(docked.matches&&part!=='admin'){
  if(portals.parentNode!==document.body)stage.before(portals)
 }else if(reel)reel.after(portals)
 else portals.remove()
}
docked.addEventListener('change',()=>{placePortals();orbit.sync();world.place()})
function home(){
 return '<a class="reel" draggable="false" href="'+webURL('/shop')+'" aria-label="Products · Потяни для вращения, нажми для перехода в каталог"><img draggable="false" src="/devamaria00/code-blood.webp?v=4.2" alt="" width="637" height="535"></a>'+grid()
}
const stories=[['gimp','mountain','Night Shift','wing'],['snake','flare','Snake Skin','rose'],['thrashed','spiral','Black Mass','heart']]
function poster(i,view=false){
 const [a,b,t,art]=stories[i],first=product(a),second=product(b)
 if(!first&&!second)return ''
 const pieces=[second,first].filter(Boolean)
 const direct=pieces.length===1
 const open=direct?'/shop/'+pieces[0].id:'/archive/'+(i+1)
 return '<article class="poster poster'+i+'">'+(view?'':link(open,'<span class="sr">Открыть '+t+'</span>','posterOpen'))+'<div class="electric"></div>'+img(art,'','art')+img('star','','metal')+img('logo','Devamaria','smLogo')+'<b>'+t+'</b>'+
 [second,first].map((p,j)=>p?img(p.images[0],p.name,j?'pfront':'pback',view):'').join('')+img(i===1?'portrait':i===2?'teeth':'nocturne','','demon')+img('key','','sticker')+glints(5)+
 '<div class="posterLinks">'+[first,second].filter(Boolean).map(p=>link('/shop/'+p.id,e(p.name))).join('')+'</div></article>'
}
function archive(slug){
 if(slug){
  const i=Number(slug)-1
  if(!stories[i]||!poster(i))return missing()
  const siblings=stories.map((_,k)=>poster(k)?k:-1).filter(k=>k>=0),idx=siblings.indexOf(i)
  const arrow=(n,txt)=>siblings[idx+n]!==undefined?link('/archive/'+(siblings[idx+n]+1),icon(txt)+'<span class="sr">'+(n<0?'Назад':'Вперёд')+'</span>','arrow'):'<button disabled class="arrow">'+icon(txt)+'</button>'
  return '<div class="posterView">'+link('/archive',icon('close')+' Закрыть','back')+poster(i,true)+'<div class="picbar">'+arrow(-1,'left')+(idx+1)+' / '+siblings.length+arrow(1,'right')+'</div></div>'
 }
 return folio('-archive-','Архив')+'<div class="archive">'+(stories.map((_,i)=>poster(i)).join('')||empty('Архив пуст','',btn('/shop','К вещам')))+'</div>'}
function gallery(images,title){
 return '<div class="gallery">'+act('zoom',img(images[photo],title,'',true)+icon('zoom'),'mainpic')+photoBar(images)+'</div>'
}
function photoBar(images){
 return images.length===1?'':'<div class="picbar">'+act('prev',icon('left')+'<span class="sr">Предыдущая фотография</span>','arrow')+'<span>'+(photo+1)+' / '+images.length+'</span>'+act('next',icon('right')+'<span class="sr">Следующая фотография</span>','arrow')+'</div>'
}
let viewer
function detail(id){
 let p=product(id)
 if(!p)return missing()
 viewer={images:p.images,name:p.name}
 photo=Math.min(photo,p.images.length-1)
 const i=catalog.products.indexOf(p),side=(p,rev)=>p?link('/shop/'+p.id,rev?'← Предыдущая':'Следующая →'):'<span></span>'
 return '<div class="detail"><div class="productHeading"><h1>'+titleOf(p)+'</h1></div><div class="details"><p>'+e(p.description)+'</p>'+
 (sold(p)?'<h3>Распродано</h3>'+btn('/shop','Другие вещи'):'<div class="sizes" role="group" aria-label="Размер">'+Object.entries(p.stock).map(([s,n])=>'<button type="button" data-do="size" data-size="'+e(s)+'" '+(!n?'disabled':'')+' aria-pressed="'+(s===chosen[id]&&n>0)+'">'+e(s)+'</button>').join('')+'</div><div class="error" role="alert"></div>'+act('add','в корзину','btn solid'))+
 [['Состав',p.fabric],['Посадка',p.fit],['Уход',p.care]].filter(([,text])=>text).map(([label,text])=>'<details><summary>'+label+'</summary><p>'+e(text)+'</p></details>').join('')+'</div>'+gallery(p.images,p.name)+'</div><div class="siblings">'+side(catalog.products[i-1],true)+link('/shop','Все вещи')+side(catalog.products[i+1])+'</div>'
}
function selectSize(s){chosen[route().split('/')[2]]=s;store.set('chosen',chosen);$$('.sizes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.size===s)));$('.details .error').textContent='';world.react('06')}
function saveCart(){store.set('cart',cart);updateCount()}
function add(){
 const p=product(route().split('/')[2]),size=chosen[p.id]
 if(!p.stock[size]){$('.details .error').textContent='Выбери размер';$('.sizes button:not(:disabled)')?.focus();return}
 let l=cart.find(x=>x.id===p.id&&x.size===size)
 if(l&&(l.qty>=p.stock[size]||l.version!==p.version))return toast('Проверь количество в корзине',link('/cart','Открыть'))
 if(l)l.qty++
 else cart.push({id:p.id,name:p.name,size,qty:1,version:p.version})
 saveCart();world.react('37');toast('В корзине',link('/cart','открыть →'))
}
const validLine=l=>{let p=product(l.id);return p&&p.stock[l.size]>=l.qty&&l.version===p.version}
function cartPage(){
 if(!cart.length)return folio('Cart','Корзина')+'<p class="emptyCart">В корзине пусто. '+link('/shop','Посмотреть вещи')+'?</p>' 
 const query='Привет! Подскажи, есть ли в наличии?\n'+cart.map(l=>[product(l.id)?.name||l.name,l.size,'×'+l.qty].join(' · ')).join('\n')
 return folio('Cart','Корзина')+'<section class="narrow">'+cart.map((l,i)=>{
 const p=product(l.id)
 return '<div class="cartLine" data-index="'+i+'">'+(p?link('/shop/'+p.id,img(p.images[0],p.name)):'<div></div>')+'<div><h3>'+(p?link('/shop/'+p.id,e(p.name)):e(l.name))+'</h3><br>'+
 (p?'<select aria-label="Размер" name="resize">'+Object.entries(p.stock).map(([s,n])=>'<option '+(s===l.size?'selected ':'')+(n<l.qty?'disabled':'')+'>'+e(s)+'</option>').join('')+'</select>':'')+'<div class="qty">'+'<button type="button" data-do="minus" aria-label="Уменьшить количество" '+(l.qty<2?'disabled':'')+'>−</button><span aria-live="polite">'+l.qty+'</span><button type="button" data-do="plus" aria-label="Добавить ещё">+</button>'+'</div></div><div>'+act('remove','Убрать','under')+'</div>'+
 (validLine(l)?'':'<div class="error">Обнови размер или убери вещь.</div>')+'</div>'}).join('')+
 '<div class="actions">'+link('/shop','← К вещам')+(cart.every(validLine)?link(social.artist+'?text='+encodeURIComponent(query),'Наличие ↗','under'):'')+'</div></section>'
}
function changeLine(i,action,size){
 const l=cart[i],p=product(l.id)
 if(action==='remove'){undo=cart.splice(i,1)[0];toast('Убрано',act('undo','Вернуть'))}
 if(action==='minus'&&l.qty>1)l.qty--
 if(action==='plus'){if(!p||l.qty>=p.stock[l.size])return toast('Больше нет в наличии');l.qty++}
 if(action==='resize'){
  const dest=cart.find(o=>o.id===l.id&&o.size===size&&o!==l)
  if(dest&&dest.qty+l.qty>p.stock[size])toast('Недостаточно вещей этого размера')
  else if(dest){dest.qty+=l.qty;cart.splice(i,1)}
  else l.size=size
 }
 saveCart();stage.innerHTML=cartPage();world.sync()
}
const dateKey=sec=>new Date((sec+10800)*1000).toISOString().slice(0,10)
const openSlot=s=>s&&!s.booked&&!s.closed&&s.start>time()+900
const clock=s=>hour(s.start)+' – '+hour(s.end)

function tattoo(){
 return '<section class="vault">'+folio('Tattoo','Тату')+
  '<form id="vault" autocomplete="off"><input type="password" aria-label="Password" placeholder="Password" autocomplete="new-password" maxlength="64" spellcheck="false"><button aria-label="Войти">'+icon('right')+'</button></form><p role="status" aria-live="polite"></p></section>'
}
function contact(){
 return folio('Contact','Контакты')+'<div class="contact"><div class="stack">'+link(social.ig,'Instagram')+link(social.tg,'Telegram')+link(social.artist,'@angelrlgn')+'</div></div>'
}
function missing(){return empty('4 0 4','Здесь осталась только тень.',btn('/shop','К вещам')+link('/tattoo','Тату','under')+(history.state?.from?act('return','Назад','under'):''),'44')}
function show(content,cls=''){
 modal.className=cls
 modal.innerHTML=act('dismiss',icon('close')+'<span class="sr">Закрыть</span>','close')+content
 if(!modal.open)modal.showModal()
 world.place()
 document.body.classList.add('inDialog')
}
function closeDialog(){
 if(!modal.open)return
 if(lightbox&&history.state?.preview){history.back();return}
 modal.close();modal.innerHTML=''
 document.body.classList.remove('inDialog')
 zoomed=false;lightbox=null;world.place()
}
function showPhoto(){
 if(!lightbox){
  lightbox=viewer
  if(!history.state?.preview)history.pushState({...history.state,preview:true,scroll:scrollY},'')
 }
 show('<div class="bigimg">'+act('magnify',img(viewer.images[photo],viewer.name,'',true))+'</div>'+photoBar(viewer.images),'viewer')
 disableEdges()
}
function disableEdges(){
 for(const b of $$('[data-do="prev"],[data-do="next"]'))b.disabled=b.dataset.do==='prev'?photo===0:photo===viewer.images.length-1
}
function step(n){
 if(!viewer)return
 photo=Math.min(viewer.images.length-1,Math.max(0,photo+n))
 zoomed=false
 history.replaceState({...history.state,photo},'')
 $('.gallery').outerHTML=gallery(viewer.images,viewer.name)
 if(lightbox)showPhoto()
 else disableEdges()
}
async function render(keep=false){
 const id=++serial
 $('#toast').hidden=true
 const path=route(),[,part='',slug]=path.split('/')
 const previous=activePath;activePath=path
 viewer=null
 if(!keep)photo=history.state?.photo||0
 document.body.dataset.page=part||'home'
 document.body.classList.toggle('productPage',part==='shop'&&!!slug)
 try{
  if(part==='admin'&&typeof adminView==='function'){
   let html=await adminView()
   if(id!==serial)return
   stage.innerHTML=html;header()
  }else{
   if(part!=='tattoo'&&part!=='booking')await loadCatalog()
   if(id!==serial)return
   header()
   let html
   if(path==='/')html=home()
   else if(part==='shop')html=slug?detail(slug):folio('Products','Одежда')+grid()
   else if(part==='archive')html=archive(slug)
   else if(part==='cart')html=cartPage()
   else if(part==='tattoo'||part==='booking')html=tattoo()
   else if(part==='contact')html=contact()
   else html=missing()
   stage.innerHTML=html
   if(viewer){photo=Math.min(photo,viewer.images.length-1);step(0);if(history.state?.preview)showPhoto()}
  }
  const title=({shop:part==='shop'&&slug?product(slug)?.name||'Products':'Products',tattoo:'Tattoo',booking:'Tattoo',archive:'Archive',cart:'Cart',contact:'Contact',admin:'Studio','':'Clothing'})[part]||'404'
  document.title=title+'. DEVAMARIA00'
  $('meta[name=description]').content=document.title
  $('meta[name=robots]').content=['cart','booking','tattoo','admin'].includes(part)||title==='404'?'noindex':'index,follow'
 }catch(err){
  if(id!==serial)return
  header();stage.innerHTML=err.status===404?missing():empty('Не удалось загрузить',e(err.message),act('reload','Повторить','btn'),'16')
 }
 placePortals()
 if(!keep){window.scrollTo(0,0);if(!world.reduced())stage.animate?.([{opacity:0},{opacity:1}],{duration:700,easing:'ease-in'})}
 world.sync();world.place(!!previous&&path!==previous);orbit.sync()
 if(part==='tattoo'&&!slug&&previous&&!previous.includes('tattoo'))world.react('43')
}
async function go(url,replace=false){
 if(modal.open)closeDialog()
 if(route()+location.search===url&&!replace){window.scrollTo({top:0,behavior:world.reduced()?'auto':'smooth'});return}
 const from=route()
 const leaf=route().startsWith('/archive/')&&url.startsWith('/archive/')
 if(leaf)replace=true
 if(!replace)history.replaceState({...history.state,scroll:scrollY,focus:document.activeElement?.getAttribute('href')},'')
 history[replace?'replaceState':'pushState']({from:leaf?history.state?.from:from},'',webURL(url))
 await render()
 stage.focus({preventScroll:true})
}
history.scrollRestoration='manual'
window.onpopstate=async ev=>{
 if(lightbox){
  lightbox=null
  closeDialog()
  history.replaceState({...ev.state,photo},'')
  $('.mainpic')?.focus({preventScroll:true})
  return
 }
 closeDialog();await render()
 if(ev.state?.focus)$$('main a').find(a=>a.getAttribute('href')===ev.state.focus)?.focus({preventScroll:true})
 window.scrollTo(0,ev.state?.scroll||0)
}
modal.oncancel=ev=>{ev.preventDefault();closeDialog()}
function fail(err){
 const errbox=modal.open?$('.error',modal):$('.error',stage)
 if(errbox){errbox.textContent=err.message;errbox.scrollIntoView({block:'nearest'})}
 else toast(err.message)
}
async function exclusive(button,fn){
 if(locked)return
 locked=true
 if(button){button.disabled=true;button.setAttribute('aria-busy','true')}
 try{await fn()}catch(err){
  if(err.status===401&&route()==='/admin'&&desk){closeDialog();desk=null;await render();toast('Войди заново')}
  else fail(err)
 }finally{
  locked=false
  if(button){button.disabled=false;button.removeAttribute('aria-busy')}
 }
}
function fileURL(file){
 if(!file)return ''
 if(file.size>7000000)throw Error('Фото должно быть меньше 7 МБ')
 return new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>no(Error('Не удалось прочитать файл'));reader.readAsDataURL(file)})
}
document.addEventListener('change',async ev=>{
 const b=ev.target
 if(b.name==='resize')changeLine(+b.closest('.cartLine').dataset.index,'resize',b.value)
})
document.addEventListener('submit',ev=>{
 ev.preventDefault()
 const form=ev.target
 if(form.id==='vault'){
  form.reset()
  const status=$('.vault [role=status]')
  status.textContent='Locked'
  if(!world.reduced())status.animate([{opacity:.15,letterSpacing:'.38em'},{opacity:1,letterSpacing:'.12em'}],{duration:280,easing:'steps(6)'})
  return
 }
 if(typeof adminSubmit==='function')exclusive(ev.submitter,()=>adminSubmit(form))
})
document.addEventListener('click',async ev=>{
 const anchor=ev.target.closest('a')
 if(anchor?.href.startsWith('https://t.me/'))world.react('16')
 if(anchor&&!anchor.target&&!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey&&!ev.altKey&&anchor.origin===location.origin){
  ev.preventDefault()
  if(anchor.classList.contains('back')&&history.state?.from?.startsWith(route(anchor.pathname))){history.back();return}
  return go(route(anchor.pathname)+anchor.search)
 }
 const b=ev.target.closest('[data-do]'),a=b?.dataset.do
 if(!a){
  if(ev.target===modal){const r=modal.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)closeDialog()}
  return
 }
 if(a==='dismiss')return closeDialog()
 if(a==='pet')return world.greet()
 if(a==='hideNotice'){store.set('noticeClosed',noticeText);$('.notice')?.remove();world.place();return}
 if(a==='more'){$('#foot nav a').focus({preventScroll:true});$('#foot').scrollIntoView({behavior:world.reduced()?'instant':'smooth'});return}
 if(a==='motion'){world.toggle();orbit.sync();b.textContent=motionLabel();return}
 if(a==='relock')return entrance.show(b)
 if(a==='reload')return render(true)
 if(a==='return')return history.state?.from?history.back():go('/')
 if(a==='size')return selectSize(b.dataset.size)
 if(a==='add'){if(ev.detail<=1)add();return}
 if(a==='zoom')return showPhoto()
 if(a==='magnify'){zoomed=!zoomed;const pane=$('.bigimg'),r=pane.getBoundingClientRect();pane.classList.toggle('magnified',zoomed);if(zoomed)pane.scrollTo(ev.clientX-r.left,ev.clientY-r.top);return}
 if(a==='prev'||a==='next')return step(a==='next'?1:-1)
 if(b.closest('.cartLine'))return changeLine(+b.closest('.cartLine').dataset.index,a)
 if(a==='undo'&&undo){const l=cart.find(x=>x.id===undo.id&&x.size===undo.size);if(l)l.qty+=undo.qty;else cart.push(undo);undo=null;saveCart();return render(true)}
 if(a==='copy'||a==='copyContact'){
  const str=a==='copy'?location.href:'@angelrlgn'
  try{await navigator.clipboard.writeText(str);toast('Скопировано')}catch{show('<p>Скопируй текст</p><input readonly value="'+e(str)+'">');$('input',modal).select()}
  return
 }
 if(a==='retryimg'){b.replaceWith(Object.assign(new Image(),{src:b.dataset.src,alt:b.dataset.alt}));return}
 if(a.startsWith('admin'))return exclusive(b,()=>adminAction(a,b))
})
document.addEventListener('error',ev=>{
 const el=ev.target
 if(el.tagName==='IMG'&&el.alt&&el.parentElement&&!el.closest('#pet')){
  const span=document.createElement('span');span.className='broken';span.textContent=el.alt+' · Фото недоступно'
  if(!el.closest('a,button')){span.insertAdjacentHTML('beforeend',act('retryimg','Повторить'));Object.assign($('button',span).dataset,{src:el.src,alt:el.alt})}
  el.replaceWith(span)
 }
},true)
let finger=null
document.addEventListener('touchstart',ev=>{
 finger=ev.touches.length===1&&ev.target.closest('.mainpic,.bigimg,.posterView .poster')&&!zoomed?ev.touches[0]:null
},{passive:true})
document.addEventListener('touchend',ev=>{
 if(!finger)return
 const dx=ev.changedTouches[0].clientX-finger.clientX,dy=ev.changedTouches[0].clientY-finger.clientY
 if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3){
  if($('.posterView'))$$('.posterView .arrow')[dx<0?1:0]?.click()
  else step(dx<0?1:-1)
 }
 finger=null
},{passive:true})
document.addEventListener('touchcancel',()=>finger=null)
document.addEventListener('keydown',ev=>{
 const arrows={ArrowRight:1,ArrowLeft:-1,ArrowDown:7,ArrowUp:-7}
 if($('.posterView')){
  if(ev.key==='Escape')$('.posterView .back').click()
  if(['ArrowRight','ArrowLeft'].includes(ev.key))$$('.posterView .arrow')[ev.key==='ArrowRight'?1:0].click()
 }
 if(viewer&&!zoomed&&['ArrowLeft','ArrowRight'].includes(ev.key))step(arrows[ev.key])
})
window.addEventListener('DOMContentLoaded',()=>render())
