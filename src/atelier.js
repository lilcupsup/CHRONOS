import { drawSeal, drawWallpaper } from './guilloche.js'

const $ = s=>document.querySelector(s)
const $$ = s=>[...document.querySelectorAll(s)]
function select(list,active) {
  list.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===active)))
}

const scenes=[
  ['Ручная сборка','Одно движение пинцета — и ось колеса встаёт на место. Прежде чем закрепить мост, мастер проверяет, свободно ли вращается каждое колесо.',.51,.81],
  ['Установка камней','Крошечный рубин служит опорой для оси. Гладкая поверхность камня уменьшает трение, а в углублении вокруг отверстия держится капля масла.',.72,.43],
  ['Гильоширование','Резец снимает с циферблата тонкую золотую стружку. Мастер чуть смещает инструмент и повторяет проход. Линия за линией возникает узор.',.67,.56]
]

function setupAlbum(reduced) {
  const frame=$('#photo'),photos=$$('#photo img'),thumbs=$$('.thumbnails button')
  const lens=$('.lens'),toggle=$('#magnifier')
  let current=0, zoomed=false, start=null, lx=0,ly=0

  // Reconstruct the object-fit crop to keep the lens centred on the same
  // feature at every aspect ratio, even when the mobile crop is off-axis.
  function crop() {
    const w=frame.clientWidth,h=frame.clientHeight
    const width=Math.max(w,h*2),height=width/2
    const left=(w-width)*scenes[current][2],top=(h-height)*.5
    return {w,h,width,height,left,top}
  }
  function focusAt(x,y) {
    const {w,h,width,height,left,top}=crop()
    const size=lens.clientWidth, r=size/2, m=2.35
    lx=Math.max(r*.58,Math.min(x,w-r*.58))
    ly=Math.max(r*.58,Math.min(y,h-r*.58))
    lens.style.transform='translate3d('+(lx-r)+'px,'+(ly-r)+'px,0)'
    lens.style.backgroundSize=width*m+'px '+height*m+'px'
    lens.style.backgroundPosition=(r-(lx-left)*m)+'px '+(r-(ly-top)*m)+'px'
  }
  function hotspot() {
    const {width,height,left,top}=crop()
    focusAt(left+width*scenes[current][2],top+height*scenes[current][3])
  }
  function zoom(value) {
    zoomed=value
    frame.classList.toggle('inspecting',zoomed)
    toggle.setAttribute('aria-pressed',String(value))
    toggle.querySelector('span').textContent=value?'Убрать лупу':'Рассмотреть'
    if(value) {
      lens.style.backgroundImage='url("'+photos[current].src+'")'
      hotspot()
    }
  }
  function change(index) {
    const previous=current
    const i=current=(index+photos.length)%photos.length
    const [title,copy]=scenes[i]
    photos.forEach((img,j)=>{
      img.classList.toggle('on',i===j)
      img.setAttribute('aria-hidden',String(i!==j))
      img.style.objectPosition=(100*scenes[j][2])+'% center'
    })
    select(thumbs,i)
    $('#photo-index').textContent='0'+(i+1)
    $('#photo-title').textContent=title
    $('#photo-copy').textContent=copy
    if(i!==previous&&!reduced.matches) {
      for(const el of [$('#photo-title'),$('#photo-copy')]) {
        el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
          {duration:480,easing:'cubic-bezier(.21,.77,.24,1)'})
      }
    }
    if(zoomed) zoom(false)
  }
  change(0)
  $('#photo-prev').onclick=()=>change(current-1)
  $('#photo-next').onclick=()=>change(current+1)
  thumbs.forEach((el,i)=>el.onclick=()=>change(i))
  toggle.onclick=()=>zoom(!zoomed)
  frame.addEventListener('pointerdown',e=>{
    if(toggle.contains(e.target)||e.button!==0) return
    start={x:e.clientX,y:e.clientY}
    frame.setPointerCapture(e.pointerId)
  })
  function track(e) {
    const {left,top}=frame.getBoundingClientRect()
    focusAt(e.clientX-left,e.clientY-top)
  }
  frame.addEventListener('pointermove',e=>{
    if(zoomed&&!toggle.contains(e.target)&&(e.pointerType==='mouse'||start)) track(e)
  })
  frame.addEventListener('pointercancel',()=>{start=null})
  frame.addEventListener('pointerup',e=>{
    if(!start)return
    const x=e.clientX-start.x,y=e.clientY-start.y
    start=null
    if(!zoomed&&Math.abs(x)>45&&Math.abs(x)>Math.abs(y)) change(current-Math.sign(x))
    else if(Math.hypot(x,y)<8) {
      zoom(!zoomed)
      if(zoomed) track(e)
    }
  })
  frame.onkeydown=e=>{
    const keys={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
    const step=keys[e.key]
    if(step&&(zoomed||step[0])) {
      e.preventDefault()
      if(zoomed)focusAt(lx+step[0]*25,ly+step[1]*25)
      else change(current+step[0])
    }
    if(e.key==='Escape') zoom(false)
    if((e.key==='Enter'||e.key===' ')&&e.target===frame){
      e.preventDefault()
      zoom(!zoomed)
    }
  }
  new ResizeObserver(()=>{if(zoomed) hotspot()}).observe(frame)
}

function setupClock() {
  const panel=$('#geneva'),screen=$('.screen'),time=$('#hours'),zones=$$('.zones button')
  let timer,visible=false,local=false
  const clockFormats=[{timeZone:'Europe/Zurich'},{}].map(zone=>({
    time:new Intl.DateTimeFormat('en-GB',{...zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}),
    date:new Intl.DateTimeFormat('ru-RU',{...zone,weekday:'long',month:'long',day:'numeric'}),
    offset:new Intl.DateTimeFormat('en-GB',{...zone,timeZoneName:'longOffset'})
  }))
  function update() {
    clearTimeout(timer)
    if(document.hidden) return
    const now=new Date(),format=clockFormats[Number(local)]
    const value=format.time.format(now)
    time.dateTime=value
    value.split(':').forEach((v,i)=>{
      const unit=time.children[[0,2,3][i]]
      if(unit.textContent!==v)unit.textContent=v
    })
    $('#date').textContent=format.date.format(now)
    $('#zone').textContent=format.offset.formatToParts(now).find(p=>p.type==='timeZoneName').value.replace('GMT','UTC')
    if(visible)timer=setTimeout(update,1010-now.getMilliseconds())
  }
  zones.forEach((btn,i)=>btn.onclick=()=>{
    local=i===1
    select(zones,i)
    $('#city').textContent=local?'Местное время':'Женева'
    update()
  })
  function screenState(value) {
    screen.setAttribute('aria-pressed',String(value))
    screen.setAttribute('aria-label',value?'Выйти из полноэкранного режима':'Открыть часы на весь экран')
  }
  function fillWindow(value) {
    panel.classList.toggle('in-window',value)
    for (const el of $$('#prologue,.journal-bar,#atelier,#guilloche,#colophon')) el.inert=value
    screenState(value)
    if(value) screen.focus({preventScroll:true})
  }
  screen.onclick=async()=>{
    if(document.fullscreenElement===panel) await document.exitFullscreen()
    else if(panel.classList.contains('in-window')) fillWindow(false)
    else if(document.fullscreenEnabled&&panel.requestFullscreen) {
      try { await panel.requestFullscreen() } catch { fillWindow(true) }
    } else fillWindow(true)
  }
  document.addEventListener('fullscreenchange',()=>screenState(document.fullscreenElement===panel))
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&panel.classList.contains('in-window'))fillWindow(false)
  })
  document.addEventListener('visibilitychange',update)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(panel)
  $('#year').textContent=new Date().getFullYear()
  update()
}

function setupEngraver(open) {
  const disc=$('#medallion'),motifs=$$('.motifs button'),initials=$('#initials')
  const density=$('#density'),twist=$('#twist')
  const proof=$('#proof'),formats=$$('.formats button'),download=$('#download')
  const config={metal:0,motif:0,density:16,twist:18,initials:''}
  let pending=false,active=false
  const source=document.createElement('canvas')
  function draw() {
    pending=false
    if(!active)return
    // Downsample by an integer factor instead of aliasing fine intersecting
    // lines through the browser compositor on low-density screens.
    const size=Math.min(1600,Math.round(disc.clientWidth*devicePixelRatio))
    const resolution=size*(size<800?2:1)
    if(size!==disc.width||source.width!==resolution) {
      disc.width=disc.height=size
      source.width=source.height=resolution
    }
    drawSeal(source,config)
    const ctx=disc.getContext('2d')
    ctx.clearRect(0,0,size,size)
    ctx.drawImage(source,0,0,size,size)
  }
  function change() {
    for(const range of [density,twist]) {
      const fraction=(range.value-range.min)/(range.max-range.min)
      range.style.setProperty('--fill',fraction*100+'%')
      range.previousElementSibling.textContent=range.value+(range===twist?'°':'')
    }
    config.density=Number(density.value)
    config.twist=Number(twist.value)
    config.initials=initials.value.toLocaleUpperCase('ru').replace(/[^\p{L}]/gu,'').slice(0,3)
    initials.value=config.initials
    select(motifs,config.motif)
    if(!pending&&active) {
      pending=true
      requestAnimationFrame(draw)
    }
  }
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting
    if(active)change()
  },{rootMargin:'380px'}).observe(disc)
  new ResizeObserver(change).observe(disc)
  document.fonts.ready.then(change)
  motifs.forEach((btn,i)=>btn.onclick=()=>{config.motif=i;change()})
  for(const control of [density,twist,initials])control.oninput=change
  $('#shuffle').onclick=()=>{
    config.motif=(config.motif+1+Math.floor(Math.random()*2))%3
    density.value=7+Math.floor(Math.random()*24)
    twist.value=Math.round(Math.random()*160-80)
    change()
  }
  let drag=null
  disc.onpointerdown=e=>{
    if(e.button!==0)return
    disc.setPointerCapture(e.pointerId)
    drag={x:e.clientX,value:Number(twist.value)}
  }
  disc.onpointermove=e=>{
    if(!drag)return
    twist.value=drag.value+180*(e.clientX-drag.x)/disc.clientWidth
    change()
  }
  disc.onlostpointercapture=()=>{drag=null}
  let horizontal=false
  function preview(landscape) {
    horizontal=landscape
    select(formats,Number(landscape))
    $('#pixels').textContent=(horizontal?'3840 × 2160':'2160 × 3840')+'  ·  PNG'
    drawWallpaper(proof,config,horizontal,1280)
  }
  formats.forEach((button,i)=>button.onclick=()=>preview(i===1))
  $('#wallpaper-open').onclick=()=>{
    preview(innerWidth>innerHeight)
    open($('#wallpaper'))
  }
  download.onclick=async()=>{
    download.disabled=true
    download.setAttribute('aria-busy','true')
    const exportCanvas=document.createElement('canvas')
    try {
      await document.fonts.ready
      drawWallpaper(exportCanvas,config,horizontal,3840)
      const blob=await new Promise(resolve=>exportCanvas.toBlob(resolve,'image/png'))
      if(!blob)throw new Error()
      const link=document.createElement('a')
      const url=link.href=URL.createObjectURL(blob)
      link.download='CHRONOS-'+(horizontal?'desktop':'mobile')+'.png'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(url),60000)
    } catch {
      $('#pixels').textContent='Не удалось создать PNG. Попробуйте ещё раз.'
    } finally {
      exportCanvas.width=exportCanvas.height=0
      download.removeAttribute('aria-busy')
      download.disabled=false
    }
  }
  return {setMetal(value){ config.metal=value;change() }}
}

export function createAtelier({open,reduced}) {
  setupAlbum(reduced)
  setupClock()
  const links=$$('.journal-links a, .more a')
  const sections=$$('.journal-section')
  const nav=$('.journal-bar')
  let lastActive
  // The sticky bar adopts the material directly under it.
  function syncBar(){
    const boundary=nav.offsetHeight+4
    const current=sections.filter(el=>el.getBoundingClientRect().top<=boundary).at(-1)||sections[0]
    const id=nav.getBoundingClientRect().top<=1?current.id:null
    if(id===lastActive)return
    lastActive=id
    for(const a of links) {
      const match=id&&a.hash==='#'+id
      if(match&&!a.hasAttribute('aria-current'))a.setAttribute('aria-current','location')
      else if(!match)a.removeAttribute('aria-current')
    }
    nav.classList.toggle('dark',current.id!=='atelier')
  }
  window.addEventListener('scroll',syncBar,{passive:true})
  window.addEventListener('resize',syncBar)
  syncBar()
  return setupEngraver(open)
}
