// A seeded point cloud. Coordinates run from the crown (0) to the roots (10).
function grow(canvas){
  let seed=942
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const {sin,cos,pow}=Math
  const points=[]
  function dot(x,y,z,c,size){
    points.push(x,y,z,...c,size)
  }
  const gold=[1,.65,.25],sun=[1,.88,.57],green=[.21,.56,.41],fern=[.46,.75,.49]
  for(let i=0;i<16200;i++){
    const y=rand()*10,a=i*2.4+.22*sin(y*5+i%13),r=(.015+y*.018+.23*pow(y/10,32))*(.8+rand()*.21)
    dot(r*cos(a),y,r*sin(a),rand()<.11?sun:[.54,.31,.14],.45+rand())
  }
  for(let j=0;j<125;j++){
    const y=.04+j*.073,a=j*2.4+rand()*.36
    const length=(.13+Math.min(y,6.6)*.41)*(1-.08*Math.max(0,y-6))*(.6+.55*rand())
    const dip=rand()*.45+.17
    for(let i=0;i<90;i++){
      const t=i/90,r=length*t
      dot(r*cos(a),y+r*(dip-.29*t),r*sin(a),gold,rand()+.32)
    }
    for(let k=0;k<24;k++){
      const t=.14+.85*rand(),r=t*length,angle=a+(k%2?1:-1)*(.35+rand()*.94)
      const l=(.1+.36*rand())*length*(1.16-t),light=rand()
      const cx=r*cos(a),cy=y+r*(dip-.29*t),cz=r*sin(a)
      for(let i=0;i<32;i++){
        const d=l*rand(),f=.018+.115*d
        dot(cx+d*cos(angle)+f*(rand()-.5),cy-d*.25+(rand()-.5)*(.13+.24*d),cz+d*sin(angle)+f*(rand()-.5),
          rand()<.026?gold:light<.24?fern:green,.34+rand()*1.25)
      }
    }
  }
  for(let j=0;j<22;j++){
    const a=2.4*j
    for(let i=0;i<190;i++){
      const t=i/190,r=3.6*t,angle=a+sin(7*t+j)*.22
      dot(r*cos(angle),9.35+.65*(1-Math.exp(-7*t))+.24*t+rand()*.055,r*sin(angle),gold,rand()+.35)
    }
  }
  // Light winds down the crown in a continuous spiral.
  for(let i=0;i<7400;i++){
    const y=rand()*10,a=4.45*y+pow(rand(),5)*.34,r=.23+Math.min(7,y)*.43+pow(rand(),5)*.16
    dot(r*cos(a),y,r*sin(a),rand()<.28?sun:gold,rand()**5*2+.48)
  }
  for(let i=0;i<2400;i++)dot(15*rand()-7.5,rand()*15-2,rand()*5-2.5,rand()<.45?green:sun,.4+rand()**6*2.3)
  const data=new Float32Array(points)
  let gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false})
  if(!gl){
    const ctx=canvas.getContext('2d')
    return (a,y,s,x,h)=>{
      const w=canvas.width,b=canvas.height
      ctx.clearRect(0,0,w,b)
      const c=cos(a),d=sin(a)
      for(let i=0;i<data.length;i+=21){
        const z=data[i]*d+data[i+2]*c,k=b*s/(1-.082*z)
        const py=b*h+(data[i+1]-y)*k
        if(py<0||py>b)continue
        ctx.fillStyle=data[i+3]>.5?'#ffcd76ad':'#75c58dad'
        const r=data[i+6]*1.65
        ctx.fillRect(x*w+(data[i]*c-data[i+2]*d)*k,py,r,r)
      }
    }
  }
  const program=gl.createProgram()
  function shader(type,code){
    const sh=gl.createShader(type)
    gl.shaderSource(sh,code);gl.compileShader(sh);gl.attachShader(program,sh)
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 pos,tint;
    attribute float size;
    uniform vec4 view;
    uniform vec3 screen;
    varying vec3 color;
    void main(){
      float c=cos(view.x),s=sin(view.x);
      float z=pos.x*s+pos.z*c;
      float k=1./(1.-.082*z);
      vec2 p=vec2((pos.x*c-pos.z*s)*screen.x,view.y-pos.y)*k*view.z;
      gl_Position=vec4(p*2.+vec2(view.w*2.-1.,1.-2.*screen.y),0.,1.);
      gl_PointSize=max(1.,size*k*screen.z*(.85+view.z*2.6));
      color=tint*clamp(.53+.145*z,.1,1.)*(.44+.5*size);
    }`)
  shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec3 color;
    void main(){
      float v=max(0.,1.-2.*length(gl_PointCoord-.5));
      gl_FragColor=vec4(color*v, v);
    }`)
  gl.linkProgram(program);gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  for(const [name,n,offset] of [['pos',3,0],['tint',3,12],['size',1,24]]){
    const loc=gl.getAttribLocation(program,name)
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,28,offset)
  }
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
  const view=gl.getUniformLocation(program,'view'),screen=gl.getUniformLocation(program,'screen')
  canvas.addEventListener('webglcontextrestored',()=>{drawTree=grow(canvas);refresh()})
  return (a,y,s,x,h)=>{
    const w=canvas.width,b=canvas.height
    gl.viewport(0,0,w,b);gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform4f(view,a,y,s,x);gl.uniform3f(screen,b/w,h,Math.min(2.4,b/630))
    gl.drawArrays(gl.POINTS,0,data.length/7)
  }
}

const stops=[
 ['about',3,'На берегу Аргази','С мая по октябрь'],
 ['stay',18,'Ночь у озера','От 1 500 ₽ за сутки'],
 ['booking',23,'Выбрать даты','Бронирование через HomeReserve'],
 ['gallery',13,'Жизнь на берегу','Смотреть галерею'],
 ['rest',17,'Баня у воды','Парная на дровах'],
 ['events',5,'Вместе у костра','События в кемпинге'],
 ['map',0,'Карта кемпинга','Исследовать территорию'],
 ['guides',25,'День у воды','Маршруты и легенды'],
 ['reviews',4,'Гости долины','Читать отзывы'],
 ['faq',11,'Перед поездкой','Ответы на вопросы'],
 ['contacts',3,'Как добраться','Адрес и контакты']
]
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const sheet=$('#sheet'),library=$('#library'),tree=$('#pine')
const fmt=i=>String(i).padStart(2,'0')
const cards=stops.map(([id,img,title,label],i)=>{
  const card=document.createElement('a')
  card.className='branch'
  card.href='#'+id
  card.innerHTML='<img alt="" src="assets/'+(img?'editorial/'+img:'territory')+'.webp"><small>'+fmt(i+1)+' &nbsp; / &nbsp; '+destinations[id]+'</small><div><h2>'+title+'</h2><span>'+label+'</span></div><svg class="glyph"><use href="#diagonal"/></svg>'
  $('#grove').append(card)
  return card
})
for(let i=0;i<=cards.length;i++){
  const stop=document.createElement('div')
  stop.className='mark'
  $('#home').append(stop)
}
$('#total').textContent=fmt(cards.length)
let drawTree=grow(tree),pending=false
const clamp=n=>Math.max(0,Math.min(1,n))
function unit(){return ($('#home').offsetHeight-innerHeight)/cards.length}
function move(n){
  const pos=Math.round(scrollY/unit())+n
  scrollTo({top:pos*unit(),behavior:reduceMotion.matches?'instant':'smooth'})
}
$('#begin').onclick=$('#forward').onclick=()=>move(1)
$('#prev').onclick=()=>move(-1)
function refresh(){
  pending=false
  const p=clamp(scrollY/(unit()*cards.length))*cards.length
  const mobile=innerWidth<740&&innerHeight>innerWidth
  const step=Math.round(p)
  const t=reduceMotion.matches?step:p
  const f=clamp(t),ease=f*f*(3-2*f)
  const y=4.8+(2.2-4.8)*ease+.76*Math.max(0,t-1)
  drawTree(reduceMotion.matches?0:t*1.52,y,(mobile?.067:.08)+ease*(mobile?.106:.15),mobile?.5:.716-.216*ease,mobile?.445+.055*ease:.51)
  $('#intro').style.opacity=clamp(1-2*f)
  $('#intro').inert=f>.48
  $('#intro').style.transform='translateY('+(-50-42*f)+'%)'
  $('#sky').style.setProperty('--shift',t/cards.length)
  $('#count').textContent=fmt(step)
  $('.track').style.setProperty('--progress',p/cards.length*100+'%')
  $('#prev').disabled=step===0
  $('#forward').disabled=step===cards.length
  $('#help').hidden=step===0
  cards.forEach((card,i)=>{
    const delta=i+1-t,d=Math.abs(delta)
    const active=step===i+1
    card.inert=!active
    const alpha=reduceMotion.matches?Number(active):clamp((1.28-d)*2.8)*clamp((f-.25)*2)
    card.style.visibility=alpha?'visible':'hidden'
    if(!alpha)return
    const angle=delta*1.49
    const scale=.54+.46*Math.cos(angle)
    const x=Math.sin(angle)*(mobile?73:49)
    card.style.opacity=alpha*(1-.46*clamp(d))
    card.style.zIndex=Math.round(100-d*50)
    card.style.transform='translate(-50%,-50%) translate('+x+'vw,'+delta*19+'vh) perspective(1200px) rotateY('+(-angle*34)+'deg) scale('+scale+')'
  })
}
function resizeJourney(){
  const density=Math.min(devicePixelRatio,2)
  tree.width=Math.round(innerWidth*density);tree.height=Math.round(innerHeight*density)
  refresh()
}
addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(refresh)}},{passive:true})
addEventListener('resize',resizeJourney)
reduceMotion.addEventListener('change',refresh)
resizeJourney()

function release(){
  if(sheet.children[1])library.append(sheet.children[1])
}
function visit(id){
  const dest=document.getElementById(id)
  if(!dest)return
  const part=dest.closest('section,footer')
  if(!part&&id!=='home')return
  for(const d of all('dialog[open]'))if(d!==sheet)d.close()
  if(!part){
    sheet.close()
    scrollTo(0,0)
    return
  }
  release()
  const index=stops.findIndex(item=>item[0]===part.id)
  if(index>=0)scrollTo({top:(index+1)*unit(),behavior:'instant'})
  sheet.append(part)
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
  if(dest.matches('details'))dest.open=true
  if(dest!==part)dest.scrollIntoView({block:'center',behavior:'instant'})
}
sheet.addEventListener('close',()=>{
  if(sheet.open)return
  release()
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)
})
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]')
  if(!a||e.metaKey||e.ctrlKey)return
  e.preventDefault()
  history.replaceState(null,'',a.hash)
  visit(a.hash.slice(1))
})
addEventListener('hashchange',()=>visit(location.hash.slice(1)||'home'))
if(location.hash)visit(location.hash.slice(1))
const infoLink=addLink($('#directory .directory'),'О сайте и cookies','#info')

// A wheel notch must advance even when shorter than half a viewport.
// Touch scrolling and fine trackpad deltas retain native inertia and snapping.
let lastNotch=-Infinity
addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY)||
     document.querySelector('dialog[open],header.open')||!e.cancelable)return
  if(e.deltaMode===0&&Math.abs(e.deltaY)<75)return
  e.preventDefault()
  const now=performance.now()
  if(now-lastNotch>510)move(Math.sign(e.deltaY))
  lastNotch=now
},{passive:false})
