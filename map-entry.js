// Entrance to the contact map. Keep the existing 3D map and links intact.
const footer = document.querySelector('#contacts')
const paper = footer.querySelector('.parchment')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const portrait = matchMedia('(max-width:900px),(max-aspect-ratio:1/1)')
const scene = document.createElement('div')
scene.setAttribute('aria-hidden', 'true')
scene.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'
footer.style.position = 'relative'
footer.prepend(scene)

function layer(parent, css) {
  const el = document.createElement('div')
  el.style.cssText = 'position:absolute;inset:0;' + css
  parent.append(el)
  return el
}
const camp = layer(scene, 'background:var(--camp) center/cover')
const shade = layer(scene, 'background:radial-gradient(ellipse,#170c010d 15%,#120c04aa 95%)')
const scroll = layer(scene, 'margin:auto;filter:drop-shadow(1px 5px 3px #24100299) drop-shadow(4px 14px 14px #1c0c0180)')
const skin = 'background:var(--map) center/100% 100% no-repeat'
const center = layer(scroll, skin)
const left = layer(scroll, skin)
const right = layer(scroll, skin)
const animations = []
let entered = false
let ready = false
let visible = false
let run = 0

function reset() {
  run++
  for (const animation of animations) animation.cancel()
  animations.length = 0
  scene.hidden = true
  paper.style.removeProperty('opacity')
  paper.style.removeProperty('pointer-events')
}
function prepare() {
  reset()
  if (!ready || reduced.matches || paper.contains(document.activeElement)) return
  const w = footer.clientWidth, h = footer.clientHeight
  const original = document.body.classList.contains('originals')
  const cover = Math.max(w, h * (original ? 4/3 : 1672/941))
  const x = original ? 0 : cover * .047
  const y = cover * (original ? .035 : .039)
  const width = paper.offsetWidth * 1.2, height = paper.offsetHeight * 1.2
  scroll.style.width = width + 'px'
  scroll.style.height = height + 'px'
  const scale = Math.min(cover * .195, w * .56) / height
  const tilt = portrait.matches ? 37 : 61
  // The split is just inside each rolled margin of the original artwork.
  const [a,b] = portrait.matches ? [10,88] : [10.8,87.6]
  const gap = portrait.matches ? 3.8 : 4.8
  const zoom = Math.min(4.5, Math.max(2.4, .87 / scale))
  const ease = 'cubic-bezier(.45,0,.2,1)'
  function motion(el, frames, duration, delay=0, easing=ease) {
    const animation = el.animate(frames, {duration,delay,easing,fill:'both'})
    animation.pause()
    animations.push(animation)
  }
  scene.hidden = false
  paper.style.pointerEvents = 'none'
  camp.style.transformOrigin = 'calc(50% + '+x+'px) calc(50% + '+y+'px)'
  motion(camp, [{transform:'none'}, {transform:'translate('+(-x)+'px,'+(-y)+'px) scale('+zoom+')'}], 1220, 340)
  motion(shade, [{opacity:.4},{opacity:1}], 1250, 340)
  motion(scroll, [
    {transform:'translate('+x+'px,'+y+'px) rotateX('+tilt+'deg) rotateZ(100deg) scale('+scale+')'},
    {transform:'translate(0px,0px) rotateX(0deg) rotateZ(-1.25deg) scale(1)'}
  ], 1220, 340)
  // Move both rolls outwards while revealing the full-size print between them.
  left.style.clipPath = 'inset(0 '+(100-a)+'% 0 0)'
  right.style.clipPath = 'inset(0 0 0 '+b+'%)'
  motion(left,[{transform:'translateX('+(50-gap-a)+'%)'},{transform:'translateX(0%)'}],1240,1560)
  motion(right,[{transform:'translateX('+(50+gap-b)+'%)'},{transform:'translateX(0%)'}],1240,1560)
  motion(center,[
    {clipPath:'inset(0 '+(50-gap-1.6)+'%)'},
    {clipPath:'inset(0 '+(100-b-1.6)+'% 0 '+(a-1.6)+'%)'}
  ],1240,1560)
  motion(camp,[{opacity:1},{opacity:0}],1040,2040)
  motion(shade,[{opacity:1},{opacity:0}],1040,2040)
  motion(scroll,[{opacity:1},{opacity:0}],440,2720)
  motion(paper,[{opacity:0},{opacity:1}],440,2650)
  if (visible) play()
}
function play() {
  if (!animations.length || entered) return
  entered = true
  const id = run
  for (const animation of animations) animation.play()
  animations.at(-1).onfinish = () => { if (id === run) reset() }
}
function loadMap() {
  const url = 'assets/scroll'+Number(portrait.matches)+'.webp'
  const img = new Image()
  img.onload = () => {
    if (url !== 'assets/scroll'+Number(portrait.matches)+'.webp') return
    scroll.style.setProperty('--map','url('+url+')')
    ready = true
    if (!entered) prepare()
  }
  img.src = url
}
scene.hidden = true
const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) {
    entered = visible = false
    prepare()
  } else if (entry.intersectionRatio >= .45) {
    visible = true
    play()
  }
}, {threshold:[0,.45]})
observer.observe(footer)
footer.addEventListener('focusin', () => { entered = true; reset() })
footer.addEventListener('click', () => { if (entered) reset() })
reduced.addEventListener('change', () => reduced.matches ? reset() : !entered && prepare())
portrait.addEventListener('change', () => { ready = false; reset(); loadMap() })
new ResizeObserver(() => { if (!entered) prepare() }).observe(footer)
new MutationObserver(() => { if (!entered) prepare() }).observe(document.body,{attributes:true,attributeFilter:['class']})
loadMap()
