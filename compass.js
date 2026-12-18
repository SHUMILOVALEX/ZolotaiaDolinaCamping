import './map-entry.js'

import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const host=document.querySelector('.compass')
const section=document.querySelector('#about')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const tau=Math.PI*2
const canvas=document.createElement("canvas")
const context=canvas.getContext("webgl2",{antialias:true,alpha:true})
if(context){
const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true})
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(33,1,.1,30)
camera.position.z=5
const studio=new RoomEnvironment()
const pmrem=new T.PMREMGenerator(renderer)
scene.environment=pmrem.fromScene(studio).texture
scene.environmentIntensity=1.5
studio.dispose()
pmrem.dispose()
const body=new T.Group()
scene.add(body)
const gold=new T.MeshStandardMaterial({color:0xe9b572,metalness:.95,roughness:.22})
const black=new T.MeshStandardMaterial({color:0x192527,metalness:.72,roughness:.35})
function mesh(geometry,material,x,y,z,parent=body){
  const object=new T.Mesh(geometry,material)
  object.position.set(x,y,z)
  parent.add(object)
  return object
}
function drum(radius,depth,z,material){
  const disk=mesh(new T.CylinderGeometry(radius,radius,depth,128),material,0,0,z)
  disk.rotation.x=Math.PI/2
  return disk
}
function rim(radius,tube,z,material){
  return mesh(new T.TorusGeometry(radius,tube,16,144),material,0,0,z)
}
// Fluted pocket-watch case with a bail and winding crown.
drum(1,.26,0,black)
for(const z of [-.13,.13])rim(.98,.045,z,gold)
const flutes=new T.InstancedMesh(new T.BoxGeometry(.016,.03,.19),gold,192)
const placement=new T.Object3D()
for(let i=0;i<flutes.count;i++){
  const angle=i*tau/flutes.count
  placement.rotation.z=angle
  placement.position.set(-Math.sin(angle),Math.cos(angle),0)
  placement.updateMatrix()
  flutes.setMatrixAt(i,placement.matrix)
}
body.add(flutes)
drum(.98,.03,.137,gold)
rim(.939,.018,.185,black)
rim(.91,.028,.189,gold)
rim(.885,.014,.177,black)
const bail=rim(.149,.031,0,gold)
bail.position.y=1.212
mesh(new T.CylinderGeometry(.094,.075,.15,36),gold,0,1.04,0)
for(let i=0;i<4;i++)mesh(new T.CylinderGeometry(.097,.097,.012,36),black,0,1.023+i*.023,0)

// The engraved scale and compass rose share a single dial texture.
const dial=document.createElement('canvas')
dial.width=dial.height=1536
const ctx=dial.getContext('2d')
ctx.translate(768,768)
const paper=ctx.createRadialGradient(-100,-100,0,0,0,768)
paper.addColorStop(0,'#fff9e9')
paper.addColorStop(.9,'#efdbb2')
paper.addColorStop(1,'#ab8656')
ctx.fillStyle=paper
ctx.fillRect(-768,-768,1536,1536)
const ink='#152629'
ctx.strokeStyle=ink
for(const radius of [735,661,650,475,462,295,280,112]){
  ctx.beginPath()
  ctx.arc(0,0,radius,0,tau)
  ctx.lineWidth=radius===661?6:2
  ctx.stroke()
}
ctx.textAlign='center'
for(let i=0;i<360;i++){
  ctx.fillStyle=i===0?'#ab3214':ink
  const major=i%10===0
  ctx.fillRect(-2,-730,major?7:3,major?64:i%5===0?44:23)
  if(i%15===0&&i%45){
    ctx.font='bold 34px Georgia'
    ctx.fillText(i,0,-590)
  }
  ctx.rotate(tau/360)
}
for(let i=0;i<16;i++){
  const length=i%2?277:i%4?398:456
  for(const sign of [-1,1]){
    ctx.beginPath()
    ctx.moveTo(0,-length)
    ctx.lineTo(sign*57,-47)
    ctx.lineTo(0,0)
    ctx.closePath()
    ctx.fillStyle=sign===1?ink:'#bc9355'
    ctx.fill()
    ctx.stroke()
  }
  if(i%2===0){
    ctx.fillStyle=i===0?'#ad3419':ink
    ctx.font=i%4?'bold 57px Georgia':'bold 143px Georgia'
    ctx.fillText(['N','NE','E','SE','S','SW','W','NW'][i/2],0,i%4?-533:-497)
  }
  ctx.rotate(tau/16)
}
const texture=new T.CanvasTexture(dial)
texture.colorSpace=T.SRGBColorSpace
texture.anisotropy=4
mesh(new T.CircleGeometry(.885,128),new T.MeshBasicMaterial({map:texture}),0,0,.165)
const needle=new T.Group()
body.add(needle)
for(const sign of [1,-1]){
  const half=new T.ConeGeometry(.083,.738,4)
  const tip=mesh(half,new T.MeshStandardMaterial({color:sign===1?0xc22113:0x34434b,metalness:.45,roughness:.27,flatShading:true}),0,sign*.358,.232,needle)
  if(sign<0)tip.rotation.z=Math.PI
}
rim(.085,.021,.274,gold)
mesh(new T.SphereGeometry(.081,32,20),black,0,0,.273)
mesh(new T.SphereGeometry(.038,24,16),gold,0,0,.342)
const glass=mesh(new T.SphereGeometry(.88,80,40,0,tau,0,Math.PI/2),
  new T.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.08,roughness:.08,clearcoat:1,depthWrite:false}),0,0,.205)
glass.rotation.x=Math.PI/2
glass.scale.y=.21
const key=new T.DirectionalLight(0xffefd7,2.1)
key.position.set(-4,6,3)
scene.add(key)
body.position.y=-.065
let frame=0,visible=false,dx=0,dy=0
function render(){
  frame=0
  const p=reduced.matches ? .5 : Number(section.style.getPropertyValue('--phase')||0)
  body.rotation.set(-.42+dy*.17+.21*Math.sin(p*tau),-.28+dx*.2+.53*Math.cos(p*Math.PI),.78-p*1.95)
  needle.rotation.z=-body.rotation.z-.46+.22*Math.sin(p*8)
  renderer.render(scene,camera)
  if(!host.contains(renderer.domElement))host.replaceChildren(renderer.domElement)
}
function request(){
  if(visible&&!frame)frame=requestAnimationFrame(render)
}
new ResizeObserver(()=>{
  const size=Math.min(1280,Math.ceil(host.clientWidth*Math.max(1.5,devicePixelRatio)))
  renderer.setSize(size,size,false)
  request()
}).observe(host)
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  request()
}).observe(host)
addEventListener('scroll',request,{passive:true})
section.addEventListener('pointermove',event=>{
  if(reduced.matches||event.pointerType!=='mouse')return
  dx=2*event.clientX/innerWidth-1
  dy=2*event.clientY/innerHeight-1
  request()
})

}
