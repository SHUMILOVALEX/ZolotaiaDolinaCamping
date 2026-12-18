import * as T from 'three'

const paper=document.querySelector('.parchment')
const footer=paper.closest('footer')
const portrait=matchMedia('(max-width:900px),(max-aspect-ratio:1/1)')
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const canvas=document.createElement('canvas')
canvas.setAttribute('aria-hidden','true')
const scene=new T.Scene()
const sun=new T.DirectionalLight(0xfff1de,2.8)
sun.position.set(-5,5,6)
scene.add(sun,new T.HemisphereLight(0xfff9eb,0xe5b78c,1.14))
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
camera.position.z=5
const loader=new T.TextureLoader()
const textures=[]
let renderer,sheet,active=false,frame=0,px=0,py=0

function build(){
  const w=paper.clientWidth,h=paper.clientHeight
  const aspect=h/w
  const index=Number(portrait.matches)
  const map=textures[index]??=loader.load('assets/chart'+index+'.webp',schedule)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  if(sheet){
    scene.remove(sheet)
    sheet.geometry.dispose()
    sheet.material.dispose()
  }
  // Sweep a continuous sheet through two decreasing-radius spirals.
  const nx=288,ny=64
  const geometry=new T.PlaneGeometry(1,1,nx,ny)
  const {position,uv}=geometry.attributes
  const colors=[]
  for(let j=0;j<=ny;j++){
    const v=j/ny,y=(.5-v)*aspect
    for(let i=0;i<=nx;i++){
      const n=j*(nx+1)+i
      const u=(i-64)/160,sign=u<.5?-1:1
      const curl=Math.max(0,-u,u-1)*2.5
      const x=Math.min(1,Math.max(0,u))-.5
      const radius=(index ? .038 : .043)*(1+.12*sign*(v-.5))
      const angle=curl*Math.PI*(2.68+.17*sign+.12*v)
      const r=radius*(1-.39*curl)
      const edge=Math.abs(x)*2
      const wave=.009*Math.sin(10*x+v*3)+.005*Math.sin(23*x-v*5)
      const z=wave+.018*edge**3+radius-r*Math.cos(angle)
      const uneven=.003*Math.sin(22*x+v)+.002*Math.sin(53*x+v*2)+.0009*Math.sin(221*x)
      position.setXYZ(n,x+sign*r*Math.sin(angle),y+uneven+sign*.012*curl+.005*Math.cos(8*v)*edge**2,z)
      // Sample blank parchment on the reverse of the curled margins.
      uv.setXY(n,curl ? .48+.18*curl*sign:u,1-v)
      const shade=curl ? .98-.76*curl**2 : 1-.82*edge**13
      colors.push(shade,shade,shade)
    }
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  sheet=new T.Mesh(geometry,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.92,vertexColors:true}))
  scene.add(sheet)
  camera.left=-.6
  camera.right=.6
  camera.top=.6*aspect
  camera.bottom=-camera.top
  camera.updateProjectionMatrix()
  renderer.setSize(w*1.2,h*1.2,false)
  schedule()
}
function draw(){
  frame=0
  if(!active||!sheet.material.map.image)return
  const progress=reduced.matches?0:Math.min(1,Math.max(0,footer.getBoundingClientRect().top/innerHeight))
  sheet.rotation.set(.37+progress*.25+py*.07,-.12+px*.14,0)
  renderer.render(scene,camera)
  paper.classList.add('modeled')
}
function schedule(){
  if(active&&!frame)frame=requestAnimationFrame(draw)
}
const observer=new IntersectionObserver(([entry])=>{
  active=entry.isIntersecting
  if(!active)return
  if(!renderer){
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
    if(!context){observer.disconnect();return}
    renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
    renderer.setPixelRatio(Math.min(2,devicePixelRatio))
    canvas.addEventListener('webglcontextlost',()=>paper.classList.remove('modeled'))
    canvas.addEventListener('webglcontextrestored',schedule)
    paper.prepend(canvas)
    build()
    new ResizeObserver(build).observe(paper)
    portrait.addEventListener('change',build)
  }
  schedule()
},{rootMargin:'200px'})
observer.observe(footer)
addEventListener('scroll',schedule,{passive:true})
footer.addEventListener('pointermove',e=>{
  if(reduced.matches||e.pointerType!=='mouse')return
  px=e.clientX/innerWidth*2-1
  py=e.clientY/innerHeight*2-1
  schedule()
})
