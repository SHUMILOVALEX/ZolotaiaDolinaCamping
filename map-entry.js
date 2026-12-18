// The wooden surface, parchment and text share one camera move.
// Paper is measured in sheet widths. Its printed UVs remain fixed as it winds.
import * as T from 'three'
const footer = document.querySelector('#contacts')
const paper = footer.querySelector('.parchment')
const desk = footer.querySelector('.tabletop')
const ink = paper.querySelector('.ink')
const portrait = matchMedia('(max-width:900px),(max-aspect-ratio:1/1)')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const smooth = value => {
  const x = Math.max(0, Math.min(1, value))
  return x*x*x*(x*(x*6-15)+10)
}
const NX=360, NY=16
function createScroll(canvas, image) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if (!gl) return null
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-.6,.6,.6,-.6,.1,10)
  camera.position.z=3
  const texture=new T.Texture(image)
  texture.colorSpace=T.SRGBColorSpace
  texture.needsUpdate=true
  const geo=new T.PlaneGeometry(1,1,NX,NY)
  const {position,uv}=geo.attributes
  const color=new T.BufferAttribute(new Float32Array(position.count*3),3)
  geo.setAttribute('color',color)
  const material=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,vertexColors:true})
  const mesh=new T.Mesh(geo,material)
  mesh.frustumCulled=false
  scene.add(mesh)
  let aspect, last=-1
  function resize(){
    const w=paper.clientWidth,h=paper.clientHeight
    aspect=h/w
    camera.top=.6*aspect
    camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(1.7,devicePixelRatio,1900/Math.max(w,h)))
    renderer.setSize(1.2*w,1.2*h,false)
    last=-1
  }
  function draw(open){
    if(open===last)return
    last=open
    const flat=.063+.437*open
    const radius=(portrait.matches?.033:.042)+.012*(1-open)
    for(let i=0;i<=NX;i++){
      const u=(i-NX/2)/220, side=Math.sign(u)
      const length=Math.max(0,Math.abs(u)-flat)
      // Integrate an inward spiral with a nearly constant sheet thickness.
      const r=Math.sqrt(Math.max(.00016,radius*radius-.0012*length))
      const angle=(radius-r)/.0006
      const x=side*(Math.min(Math.abs(u),flat)+r*Math.sin(angle))
      const z=radius-r*Math.cos(angle)
      const shadow=1-.53*Math.exp(-Math.abs(Math.abs(u)-flat)/.022)
      const light=length ? (.55+.30*Math.sin(angle)*side-.22*Math.cos(angle))*(r/radius) : shadow
      for(let j=0;j<=NY;j++){
        const v=j/NY,n=j*(NX+1)+i
        const rough=.002*Math.sin(38*u+v)+.0013*Math.cos(87*u-2*v)+.003*Math.sin(13*u)
        const height=z+.003*Math.sin(7*u+v*5)
        position.setXYZ(n,x,(.5-v)*aspect+rough-height*.23,height)
        uv.setXY(n,length ? .45+.14*u : u+.5,1-v)
        const l=Math.max(.08,light*(1-.09*v))
        color.setXYZ(n,l,l*.97,l*.91)
      }
    }
    position.needsUpdate=uv.needsUpdate=color.needsUpdate=true
    renderer.render(scene,camera)
  }
  return {resize,draw,change(img){texture.image=img;texture.needsUpdate=true;resize()}}
}

// In browsers without WebGL the same scene uses a cylindrical cross-section.
function simpleScroll(canvas,image){
  const ctx=canvas.getContext('2d')
  let w,h,last=-1
  function resize(){
    w=canvas.width=Math.round(paper.clientWidth*1.2*1.5)
    h=canvas.height=Math.round(paper.clientHeight*1.2*1.5)
    last=-1
  }
  function draw(open){
    if(last===open)return
    last=open
    const half=(.063+.437*open)*w/1.2, r=(.044+.011*(1-open))*w/1.2
    ctx.clearRect(0,0,w,h)
    ctx.save()
    ctx.beginPath();ctx.rect(w/2-half,h/12,2*half,h/1.2);ctx.clip()
    ctx.drawImage(image,w/12,h/12,w/1.2,h/1.2)
    ctx.restore()
    for(const x of [w/2-half,w/2+half]){
      const grad=ctx.createLinearGradient(x-r,0,x+r,0)
      for(const [k,c] of [[0,'#805027'],[.26,'#edc78d'],[.52,'#dca465'],[1,'#75441e']])grad.addColorStop(k,c)
      ctx.fillStyle=grad
      ctx.fillRect(x-r,h/12,2*r,h/1.2)
      ctx.fillStyle='#704526'
      ctx.beginPath();ctx.ellipse(x,h/12,r,.25*r,0,0,Math.PI*2);ctx.fill()
    }
  }
  return {resize,draw,change(img){image=img;resize()}}
}

let scroll,visible=false,complete=false,frame=0,request=0
function pose(time){
  const approach=smooth(time/1450),open=smooth((time-1150)/1600)
  const scale=.62+.38*approach
  desk.style.transform='scale('+(scale/.62)+')'
  paper.style.transform='scale('+scale+') rotate(-1.25deg)'
  ink.style.opacity=smooth((open-.60)/.4)
  ink.style.pointerEvents=open>.9?'':'none'
  scroll.draw(open)
}
function finish(){
  complete=true
  cancelAnimationFrame(frame)
  frame=0
  if(scroll)pose(2800)
}
function play(){
  if(!scroll||frame||complete||!visible)return
  if(reduce.matches||paper.contains(document.activeElement)){finish();return}
  let start
  function tick(now){
    start??=now
    if(now-start>=2750){finish();return}
    pose(now-start)
    frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
}
function load(){
  const token=++request
  const image=new Image()
  image.onload=()=>{
    if(token!==request)return
    if(scroll)scroll.change(image)
    else {
      const canvas=document.createElement('canvas')
      canvas.setAttribute('aria-hidden','true')
      scroll=createScroll(canvas,image)||simpleScroll(canvas,image)
      canvas.addEventListener('webglcontextlost',()=>{
        cancelAnimationFrame(frame)
        const replacement=document.createElement('canvas')
        replacement.setAttribute('aria-hidden','true')
        canvas.replaceWith(replacement)
        scroll=simpleScroll(replacement,image)
        scroll.resize()
        finish()
      })
      paper.prepend(canvas)
      new ResizeObserver(()=>{
        scroll.resize()
        if(!frame)pose(complete?2800:0)
      }).observe(paper)
    }
    scroll.resize()
    pose(complete||reduce.matches?2800:0)
    paper.classList.add('modeled')
    play()
  }
  image.src='assets/chart'+Number(portrait.matches)+'.webp'
}
new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting){
    visible=complete=false
    cancelAnimationFrame(frame)
    frame=0
    if(scroll)pose(reduce.matches?2800:0)
  }else if(entry.intersectionRatio>=.5){
    visible=true
    play()
  }
},{threshold:[0,.5]}).observe(footer)
footer.addEventListener('focusin',finish)
footer.addEventListener('click',()=>{if(!complete)finish()})
reduce.addEventListener('change',()=>{if(reduce.matches)finish()})
portrait.addEventListener('change',load)
load()
