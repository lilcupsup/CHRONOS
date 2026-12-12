import { createWatch,clamp,mix,smooth } from './watch.js'
import { atmosphere } from './atmosphere.js'
import { escapement } from './sound.js'
import { posterView } from './posters.js'
import { createAtelier } from './atelier.js'

const $ = selector=>document.querySelector(selector)
const $$ = selector=>Array.from(document.querySelectorAll(selector))
const chapters=$$('.chapter')
const rail=$$('.rail button')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let canvas=$('#watch')
const stage=$('#stage'),viewer=$('#viewer'), orbit=$('#orbit')
const details=$('#details'), menu=$('#menu'), slider=$('.viewer-foot input')
const next=$('.next')
const prologue=$('#prologue')
const state={p:0,pointerX:0,pointerY:0,inspect:0,unfold:0,turn:-.39,tilt:-.2,metal:0,zoom:1,time:0,dt:0}
const target={pointerX:0,pointerY:0,unfold:0,turn:-.39,tilt:-.2,zoom:1}
let chapter=-1,journey,last=0,activeUntil=0,frame=0,quality=1,slow=0
let watch,staticMode=false
let storyLength,exitPoint

function request() {
  activeUntil=performance.now()+850
  if(!frame) frame=requestAnimationFrame(tick)
}

function resize() {
  const w=stage.clientWidth,h=stage.clientHeight
  exitPoint=prologue.offsetHeight
  storyLength=Math.max(1,exitPoint-h*1.3)
  const portrait=w/h<=1.06
  if (portrait!==state.portrait) atmosphere($('#atmosphere'),portrait)
  state.portrait=portrait
  const density=Math.min(Math.max(devicePixelRatio,1.4),2,Math.sqrt(4400000/(w*h)))
  watch.resize(w,h,Math.max(.75,density*quality))
  request()
}
const progress = ()=>clamp(scrollY/storyLength)*4
function go(ch) {
  closeAll()
  if(location.hash) history.replaceState(null,'',location.pathname+location.search)
  if(ch===5) {
    cancelJourney()
    $('#atelier').scrollIntoView({behavior:reduced.matches?'instant':'smooth'})
    return
  }
  if(scrollY>storyLength+1) {
    cancelJourney()
    scrollTo(0,ch*storyLength/4)
    state.p=ch
    request()
    return
  }
  const from=progress()
  journey={from,to:ch,start:performance.now(),duration:reduced.matches?0:Math.max(700,Math.abs(ch-from)*1000+490)}
  request()
}
function cancelJourney() { journey=null }
function navigate(now) {
  if(!journey) return
  const {from,to,start,duration}=journey
  const fraction=duration?clamp((now-start)/duration):1
  const u=.5-.5*Math.cos(Math.PI*fraction)
  scrollTo(0,storyLength*mix(from,to,u)/4)
  if(fraction>=1) cancelJourney()
}

function open(dialog) {
  closeAll()
  cancelJourney()
  if(dialog===viewer) {
    resetView()
    setSplit(chapter===1||chapter===2?1:0)
    viewer.classList.remove('moved')
  }
  dialog.showModal()
  if (dialog===menu) $$('.menu-trigger').forEach(el=>el.setAttribute('aria-expanded',true))
  if (dialog===viewer) orbit.focus({preventScroll:true})
  request()
}
function closeAll() {
  for(const dialog of $$('dialog[open]')) dialog.close()
}
for(const d of $$('dialog')) {
  d.querySelector('.close').onclick=()=>d.close()
  d.addEventListener('close',()=>{
    $$('.menu-trigger').forEach(el=>el.setAttribute('aria-expanded',menu.open))
    request()
  })
}
details.addEventListener('click',e=>{ if(e.clientX>details.getBoundingClientRect().right) details.close() })
for (const button of $$('[data-go]')) button.onclick=()=>go(Number(button.dataset.go))
for(const trigger of $$('.menu-trigger')) trigger.onclick=()=>open(menu)
for(const link of $$('a[href^="#"]')) link.onclick=()=>{
  cancelJourney()
  closeAll()
}
for(const button of $$('.detail-trigger')) button.onclick=()=>open(details)
for(const button of $$('.inspect-trigger')) button.onclick=()=>open(viewer)
next.onclick=()=>go(chapter+1)

const atelier=createAtelier({open,reduced})
const metalLabels=['Жёлтое золото 18К','Розовое золото 18К','Платина 950']
function metal(value) {
  state.metal=value
  $$('[data-metal]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.metal)===value)))
  $$('.metal-name').forEach(el=>el.textContent=metalLabels[value])
  atelier.setMetal(value)
  request()
}
for(const b of $$('[data-metal]')) b.onclick=()=>metal(Number(b.dataset.metal))
metal(0)
const toggle=escapement()
async function sound() {
  const on=await toggle()
  $$('.sound').forEach(b=>b.setAttribute('aria-pressed',String(on)))
  $('.sound b').textContent=on?'вкл':'выкл'
  $('.sound-focus>span:last-child').textContent=on?'Выключить звук':'Слушать ход'
  document.body.classList.toggle('playing',on)
}
for(const b of $$('.sound, .sound-focus')) b.onclick=sound

function resetView() {
  target.turn=-.39
  target.tilt=-.2
  target.zoom=1
  request()
}
function setSplit(value) {
  target.unfold=clamp(value)
  slider.value=Math.round(target.unfold*100)
  slider.style.setProperty('--fill',slider.value+'%')
  request()
}
function magnify(value) {
  target.zoom=clamp(value,.5,3.4)
  viewer.classList.add('moved')
  request()
}
function rotate(x,y) {
  target.turn+=x
  target.tilt=clamp(target.tilt+y,-Math.PI*.49,Math.PI*.49)
  viewer.classList.add('moved')
  request()
}
$('#closer').onclick=()=>magnify(target.zoom*1.23)
$('#farther').onclick=()=>magnify(target.zoom/1.23)
$('#reset').onclick=resetView
slider.oninput=()=>setSplit(slider.value/100)
$('#assemble').onclick=()=>setSplit(0)
$('#explode').onclick=()=>setSplit(1)
viewer.addEventListener('wheel',e=>{
  e.preventDefault()
  magnify(target.zoom*Math.exp(-e.deltaY*(e.deltaMode===1?.042:.00176)))
},{passive:false})
const fingers=new Map()
function span() {
  const [a,b]=fingers.values()
  return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
}
orbit.addEventListener('pointerdown',e=>{
  orbit.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,e)
})
orbit.addEventListener('pointermove',e=>{
  const previous=fingers.get(e.pointerId)
  if(!previous)return
  const before=fingers.size===2?span():0
  fingers.set(e.pointerId,e)
  if(before) magnify(target.zoom*span()/before)
  else rotate((e.clientX-previous.clientX)*.009,(e.clientY-previous.clientY)*.009)
})
for(const event of ['lostpointercapture','pointercancel','pointerup']) orbit.addEventListener(event,e=>fingers.delete(e.pointerId))
viewer.addEventListener('close',()=>fingers.clear())
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey) return
  if (viewer.open) {
    if(e.target===slider) return
    const action={
      ArrowLeft:()=>rotate(-.16,0),ArrowRight:()=>rotate(.16,0),
      ArrowUp:()=>rotate(0,-.16),ArrowDown:()=>rotate(0,.16),
      '+':()=>magnify(target.zoom*1.2),'=':()=>magnify(target.zoom*1.2),'-':()=>magnify(target.zoom/1.2),
      Home:resetView
    }[e.key]
    if(action){e.preventDefault();action()}
  } else if(!$('dialog[open]')&&!e.defaultPrevented) {
    if([' ','End','Home'].includes(e.key)) cancelJourney()
    if(scrollY>storyLength+1||!prologue.contains(e.target)&&e.target!==document.body) return
    const to={ArrowDown:chapter+1,ArrowUp:chapter-1,PageDown:chapter+1,PageUp:chapter-1,Home:0}[e.key]
    if(to!==undefined) {e.preventDefault();if(!e.repeat) go(clamp(to,0,5))}
  }
})

window.addEventListener('pointermove',e=>{
  if(scrollY>=exitPoint) return
  const x=e.clientX/innerWidth,y=e.clientY/innerHeight
  const hit=Math.hypot((x-(state.portrait?.5:.698))*innerWidth,(y-(state.portrait?.34:.51))*innerHeight)
  stage.classList.toggle('stage-hot',!staticMode&&!state.portrait&&hit<Math.min(.22*innerWidth,.37*innerHeight))
  if(e.pointerType!=='mouse'||viewer.open||menu.open||details.open) return
  target.pointerX=x*2-1
  target.pointerY=y*2-1
  if(!reduced.matches) request()
})
canvas.addEventListener('click',()=>open(viewer))
document.documentElement.addEventListener('pointerleave',()=>{
  target.pointerX=0;target.pointerY=0;request()
})

let previousP=-1
function story() {
  const active=Math.round(state.p)
  if(chapter!==active) {
    chapter=active
    $('#current').textContent='0'+(active+1)
    rail.forEach((b,i)=>b.classList.toggle('visited',i<=active))
    $$('nav [data-go]').forEach(b=>{
      if(Number(b.dataset.go)===active) b.setAttribute('aria-current','step')
      else b.removeAttribute('aria-current')
    })
    next.lastElementChild.textContent=active===4?'В мастерскую':'Листайте вниз'
    next.setAttribute('aria-label',active===4?'Перейти в мастерскую':'Перейти к следующей главе')
    chapters.forEach((s,i)=>{
      s.inert=active!==i
      s.classList.toggle('is-active',i===active)
    })
  }
  if(previousP!==state.p||state.inspect>0) {
    const offset=chapter-state.p
    const fade=1-smooth(.135,.47,Math.abs(offset))
    const elm=chapters[chapter]
    elm.style.opacity=fade
    elm.style.transform='translateY(calc(-49% + '+(reduced.matches?0:offset*98)+'px))'
    const cover=Math.max(smooth(2.47,2.9,state.p)*(1-smooth(3.15,3.7,state.p)),(1-fade)*.41)
    stage.style.setProperty('--cover',cover*(1-state.inspect))
    previousP=state.p
  }
}
function approach(key,to,speed,dt) {
  state[key]=state.still||Math.abs(state[key]-to)<.00015?to:mix(state[key],to,1-Math.exp(-speed*dt))
}
function tick(now) {
  frame=0
  if(document.hidden) return
  if(scrollY>=exitPoint&&!viewer.open&&!journey) {
    state.p=4
    state.inspect=0
    story()
    document.body.classList.add('ready')
    return
  }
  let active=now<activeUntil||journey
  if(!active && now-last<1000/32) {
    frame=requestAnimationFrame(tick)
    return
  }
  const elapsed=(now-last)*.001
  const dt=clamp(elapsed,.001,.09)
  if(elapsed<.12&&active&&elapsed>.029) slow++
  else slow=Math.max(0,slow-1)
  if(slow>16&&quality>.66) {
    slow=0
    quality*=.81
    resize()
  }
  last=now
  state.dt=dt
  state.time+=Math.min(.35,elapsed)
  state.still=reduced.matches||staticMode
  navigate(now)
  const goal=progress()
  approach('p',state.still?Math.round(goal):goal,journey?14:9.7,dt)
  approach('inspect',viewer.open?1:0,7.8,dt)
  for(const key of ['pointerX','pointerY']) approach(key,state.still?0:target[key],4.6,dt)
  approach('unfold',target.unfold,7.2,dt)
  approach('zoom',target.zoom,11.2,dt)
  approach('turn',target.turn,14,dt)
  approach('tilt',target.tilt,14,dt)
  story()
  watch.render(state)
  if(!document.body.classList.contains('ready')) document.body.classList.add('ready')
  if(!state.still||active) {
    if(!frame) frame=requestAnimationFrame(tick)
  }
}
window.addEventListener('resize',resize)
// Mobile browsers can update svh and dvh after dispatching window.resize.
const viewportObserver=new ResizeObserver(resize)
viewportObserver.observe(prologue)
viewportObserver.observe(stage)
window.addEventListener('scroll',request,{passive:true})
window.addEventListener('wheel',cancelJourney,{passive:true})
window.addEventListener('touchstart',cancelJourney,{passive:true})
window.addEventListener('pointerdown',cancelJourney,{passive:true})
document.addEventListener('visibilitychange',request)
reduced.addEventListener('change',request)

function usePosters() {
  if(staticMode)return
  staticMode=true
  closeAll()
  const fresh=canvas.cloneNode()
  canvas.replaceWith(fresh)
  canvas=fresh
  watch=posterView(canvas)
  stage.classList.remove('stage-hot')
  for (const button of $$('.inspect-trigger')) {
    if(button.closest('.chapter')) {
      button.firstElementChild.replaceChildren()
      button.firstElementChild.classList.add('plus')
      button.lastElementChild.textContent='Характеристики'
      button.onclick=()=>open(details)
    } else button.remove()
  }
  resize()
}
try {
  if (canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})) {
    watch=createWatch(canvas)
    canvas.addEventListener('webglcontextlost',usePosters,{once:true})
  } else usePosters()
} catch(error) {
  console.warn('3D rendering unavailable',error)
  usePosters()
}
resize()
state.p=progress()
