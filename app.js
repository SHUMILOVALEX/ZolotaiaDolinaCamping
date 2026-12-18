const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const scenes = all('.scenes img')
const photos = all('.photos img')
const viewer = $('#viewer')
let scene = 0, photo = 0

function showPhoto(index) {
  photo = (index + photos.length) % photos.length
  $('#viewer img').src = photos[photo].src
  $('#viewer img').alt = photos[photo].alt
  if (!viewer.open) viewer.showModal()
}
function step(n) {
  if (viewer.open) return showPhoto(photo+n)
  scene = (scene+n+scenes.length)%scenes.length
  scenes.forEach((img,i) => img.classList.toggle('active',i===scene))
  $('#count').textContent = '0'+(scene+1)
  $('.track').style.setProperty('--progress', (scene+1)*100/scenes.length+'%')
}
all('[data-step]').forEach(btn=>btn.onclick=()=>step(Number(btn.dataset.step)))
all('.photos button').forEach((btn,i)=>btn.onclick=()=>showPhoto(i))
all('dialog').forEach(dialog=>{
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
})
function menu(open) {
  $('header').classList.toggle('open',open)
  $('#menu').setAttribute('aria-expanded',open)
}
document.addEventListener('click',e=>menu(!!e.target.closest('#menu')&&!$('header').classList.contains('open')))
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') menu(false)
  if(!viewer.open && (scrollY>innerHeight/2 || $('dialog[open]') || e.target.matches('input, select')))return
  if(e.key==='ArrowRight')step(1)
  if(e.key==='ArrowLeft')step(-1)
})
let start
$('#home').ontouchstart=e=>start=e.touches[0]
$('#home').ontouchend=e=>{
  const dx=e.changedTouches[0].clientX-start.clientX
  if(Math.abs(dx)>Math.max(55,Math.abs(e.changedTouches[0].clientY-start.clientY)))step(-Math.sign(dx))
}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries) if(entry.isIntersecting){
      entry.target.animate([{opacity:0,translate:'0 40px'},{opacity:1,translate:'0 0'}],{duration:900,easing:'ease-out'})
      observer.unobserve(entry.target)
    }
  },{threshold:.18})
  all('.story article').forEach(el=>observer.observe(el))
  const hero=$('.scenes')
  addEventListener('scroll',()=>{
    if(scrollY<=innerHeight)hero.style.transform='translateY('+scrollY*.35+'px)'
  },{passive:true})
}
// Filtered noise with overlapping swells, generated locally after user interaction.
let audio
function waves(){
  const ctx=new AudioContext()
  const buffer=ctx.createBuffer(2,ctx.sampleRate*12,ctx.sampleRate)
  for(let c=0;c<2;c++){
    const data=buffer.getChannelData(c)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  for(const [hz,rate] of [[420,.14],[1450,.23]]){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    src.buffer=buffer
    src.loop=true
    filter.frequency.value=hz
    gain.gain.value=.055
    const lfo=ctx.createOscillator(),depth=ctx.createGain()
    depth.gain.value=.035
    lfo.frequency.value=rate
    lfo.connect(depth).connect(gain.gain)
    src.connect(filter).connect(gain).connect(ctx.destination)
    src.start()
    lfo.start()
  }
  return ctx
}
$('#sound').onclick=async function(){
  audio??=waves()
  const on=this.getAttribute('aria-pressed')!=='true'
  await (on?audio.resume():audio.suspend())
  this.setAttribute('aria-pressed',on)
  this.lastChild.textContent=on?'Звук вкл.':'Звук выкл.'
}

const sections = all('#about,#gallery')
function updateScroll(){
  for (const section of sections){
    const rect=section.getBoundingClientRect()
    const distance=rect.height-section.firstElementChild.offsetHeight
    if(distance>0){
      const phase=Math.min(1,Math.max(0,-rect.top/distance))
      section.style.setProperty('--phase',phase)
    }
  }
}
addEventListener('scroll',updateScroll,{passive:true})
addEventListener('resize',updateScroll)
updateScroll()
all('#stay details').forEach(item=>item.addEventListener('toggle',()=>{
  if(item.open){
    $('.stay-image img').src='assets/editorial/'+item.dataset.img+'.webp'
    $('.stay-image img').alt=item.querySelector('summary').firstChild.textContent
  }
  updateScroll()
}))

// Links in the header menu and the travel directory share the same anchors.
const destinations = {
  about:'О кемпинге', stay:'Размещение', booking:'Бронирование', gallery:'Галерея',
  rest:'Баня и отдых', events:'Мероприятия', map:'Карта территории', guides:'Путеводитель',
  legend:'Легенда',reviews:'Отзывы гостей',faq:'Частые вопросы',repeat:'Постоянным гостям',
  route:'Как добраться',contacts:'Контакты'
}
function addLink(host, label, href) {
  const link=document.createElement('a')
  link.textContent=label
  link.href=href
  host.append(link)
  return link
}
for(const host of all('.directory')) {
  for(const [id,title] of Object.entries(destinations)) addLink(host,title,'#'+id)
}
for(const city of ['Челябинска','Екатеринбурга','Уфы']){
  const from={Челябинска:'Челябинск',Екатеринбурга:'Екатеринбург',Уфы:'Уфа'}[city]
  const link=addLink($('#cities'),'Из '+city,'https://yandex.ru/maps/?rtext='+from+'~55.388135,60.470467')
  link.insertAdjacentHTML('beforeend',' <svg class="glyph out" aria-hidden="true"><use href="#diagonal"/></svg>')
  link.target='_blank'
  link.rel='noopener'
}
for(const button of all('[data-panel]')) button.onclick=()=>$('#'+button.dataset.panel).showModal()
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]')
  if(!link)return
  link.closest('dialog')?.close()
  const dest=document.getElementById(link.hash.slice(1))
  if(dest?.matches('details'))dest.open=true
})
for(const el of all('#faq details')) if(location.hash==='#'+el.id)el.open=true
const answers=[
  ['В «Комфорте» есть двуспальная кровать, в «Люксе» — места для 2 + 2 гостей. Можно поставить свою палатку.','stay'],
  ['Детям до 12 лет дневной вход бесплатный. На выходных проходят мастер-классы.','guides'],
  ['Мобильная баня на дровах стоит 1 500 ₽ за час. Время согласуйте по телефону.','rest'],
  ['Золотой бульвар, 60, Аргаяшский округ. Выберите город отправления или постройте маршрут от текущего места.','route']
]
for(const button of all('[data-answer]')) button.onclick=()=>{
  const [text,id]=answers[button.dataset.answer]
  $('#answer').textContent=text
  $('#next').href='#'+id
  $('#next').textContent=destinations[id]
  all('[data-answer]').forEach(el=>el.setAttribute('aria-pressed',el===button))
}
const visibility = new Map()
const helpObserver=new IntersectionObserver(entries=>{
  entries.forEach(e=>visibility.set(e.target,e.isIntersecting))
  $('#help').hidden=[...visibility.values()].some(Boolean)
})
for(const el of all('#home,#contacts'))helpObserver.observe(el)
// Map and legend share the same selection, including in the enlarged view.
const zones=[
  ['Комфорт',42,12,0],['Комфорт с тентом',71,15,1],
  ['Люкс',41,35,2],['Люкс с тентом',84,31,3],
  ['Супер-люкс',41,54,4],['Своя палатка',91,12,5],
  ['Место для костра',63,37,'events','Здесь можно собраться вечером. Перед розжигом уточните у администратора, разрешён ли открытый огонь.'],
  ['Баня у воды',86,58,'rest','Парная на дровах у берега. Стоимость — 1 500 ₽ за час.'],
  ['Берег Аргази',58,73,'guides','Приезжайте на один день или оставайтесь с ночёвкой. Дневной вход — 300 ₽, детям до 12 лет бесплатно.']
]
const atlas=$('#atlas'), modal=$('#mapModal'), viewport=$('.viewport'), aerial=$('.aerial')
let selected=0, zoom=1
function selectZone(i){
  selected=i
  const [name,,,dest,info]=zones[i]
  const stay=typeof dest==='number'?all('#stay details')[dest]:null
  $('#zoneTitle').textContent=(i+1)+'. '+name
  $('#zoneText').textContent=stay?stay.querySelector('p').textContent+' '+stay.querySelector('span').textContent+' за сутки.':info
  $('#zoneLink').href=stay?'#stay':'#'+dest
  $('#zoneLink').textContent=stay?'К размещению':destinations[dest]
  $('#zoneLink').onclick=()=>{if(stay)stay.open=true}
  all('[data-zone]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.zone)===i))
}
zones.forEach(([name,x,y],i)=>{
  for (const host of ['.pins','.places']){
    const b=document.createElement('button')
    b.dataset.zone=i
    b.setAttribute('aria-label',(i+1)+'. '+name)
    b.innerHTML='<span>'+(i+1)+'</span>'
    if(host==='.pins'){
      b.style.left=x+'%'
      b.style.top=y+'%'
      b.title=name
    }else b.append(name)
    b.onclick=()=>{
      selectZone(i)
      if(host==='.places' && zoom>1) centerZone()
    }
    $(host).append(b)
  }
})
function centerZone(){
  const [,x,y]=zones[selected]
  viewport.scrollLeft=x*aerial.offsetWidth/100-viewport.clientWidth/2
  viewport.scrollTop=y*aerial.offsetHeight/100-viewport.clientHeight/2
}
function scaleMap(value){
  zoom=Math.max(1,Math.min(3,value))
  aerial.style.width=zoom*100+'%'
  $('#smaller').disabled=zoom===1
  $('#larger').disabled=zoom===3
  centerZone()
}
$('#smaller').onclick=()=>scaleMap(zoom-.5)
$('#larger').onclick=()=>scaleMap(zoom+.5)
$('#expandMap').onclick=()=>{
  $('#mapSlot').style.height=atlas.offsetHeight+'px'
  modal.append(atlas)
  modal.showModal()
  scaleMap(innerWidth<680?1.5:1)
}
modal.addEventListener('close',()=>{$('#mapSlot').append(atlas);$('#mapSlot').style.height='';scaleMap(1)})
let drag
viewport.onpointerdown=e=>{
  if(zoom===1||e.pointerType!=='mouse'||e.target.closest('button'))return
  viewport.setPointerCapture(e.pointerId)
  drag=[e.clientX+viewport.scrollLeft,e.clientY+viewport.scrollTop]
}
viewport.onpointermove=e=>{
  if(!drag)return
  viewport.scrollLeft=drag[0]-e.clientX
  viewport.scrollTop=drag[1]-e.clientY
}
viewport.onlostpointercapture=()=>{drag=null}
selectZone(0)
scaleMap(1)

// Use civil dates in the campground's time zone, independent of the visitor's location.
const form=$('#search'), arrival=form.elements.begin_date, departure=form.elements.end_date
const adults=form.elements.adults, remember=$('#remember'), key='argazi.trip'
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Yekaterinburg'}).format(new Date())
const addDays=(iso,count)=>new Date(Date.parse(iso)+count*86400000).toISOString().slice(0,10)
function season(day){
  const year=Number(day.slice(0,4))+(day.slice(5)>'10-31'?1:0)
  return day<year+'-05-01'?year+'-05-01':day
}
arrival.min=season(today)
function dates(){
  if(!arrival.value)return
  const start=arrival.value
  arrival.setCustomValidity(start===season(start)?'':'Выберите дату с мая по октябрь.')
  departure.min=addDays(start,1)
  departure.max=start.slice(0,4)+'-11-01'
  if(departure.value<departure.min||departure.value>departure.max)
    departure.value=[addDays(start,2),departure.max].sort()[0]
}
function saveTrip(){
  try{
    if(remember.checked)localStorage.setItem(key,JSON.stringify([arrival.value,departure.value,adults.value]))
    else localStorage.removeItem(key)
  }catch{remember.checked=false;$('#storageStatus').textContent='Браузер заблокировал сохранение.'}
}
arrival.value=arrival.min
try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved){
    remember.checked=true
    if(saved[0]>=arrival.min)[arrival.value,departure.value,adults.value]=saved
  }
}catch{}
dates()
arrival.addEventListener('change',dates)
form.addEventListener('change',()=>{if(remember.checked)saveTrip()})
remember.onchange=saveTrip
for(const button of all('[data-day]'))button.onclick=()=>{
  let day=season(arrival.value>=arrival.min?arrival.value:arrival.min)
  while(new Date(day).getUTCDay()!==Number(button.dataset.day)||day.slice(5)>'10-30')
    day=season(addDays(day,1))
  arrival.value=day
  departure.value=addDays(day,2)
  dates()
  if(remember.checked)saveTrip()
}
