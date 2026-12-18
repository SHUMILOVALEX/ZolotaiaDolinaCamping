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
  if(!viewer.open && (scrollY>innerHeight/2))return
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
  all('.story article,footer h2').forEach(el=>observer.observe(el))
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
all('details').forEach(item=>item.addEventListener('toggle',()=>{
  if(item.open){
    $('.stay-image img').src=photoPath()+item.dataset.img+'.webp'
    $('.stay-image img').alt=item.querySelector('summary').firstChild.textContent
  }
  updateScroll()
}))

function photoPath(){
  return document.body.classList.contains('originals') ? 'assets/' : 'assets/editorial/'
}
const modes = all('.photo-mode')
modes.forEach(button => button.addEventListener('click', () => {
  const originals = document.body.classList.toggle('originals')
  for (const img of all('img[src$=".webp"]:not(footer img)')) {
    img.src = photoPath() + img.src.split('/').pop()
  }
  modes.forEach(toggle => {
    toggle.setAttribute('aria-pressed', originals)
    toggle.textContent = originals ? 'Фото кемпинга · Показать ИИ-версию' : 'ИИ-визуализация · Показать фото'
  })
}))
