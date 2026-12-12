// Every impression is plotted from the same curves, in a 1,000 unit square.
// Preview and 4K prints share the geometry without scaling a raster image.
import { mark } from './textures.js'

const tau=2*Math.PI
const {cos,sin}=Math
const gold=['#79502c','#e7b878','#fff0c8','#af7743','#efc792']
const rose=['#804630','#e39b79','#ffe2cf','#b96e50','#f8b597']
const platinum=['#5e626b','#c0c8cf','#ffffff','#95979a','#d5dade']
const metals=[gold,rose,platinum]
const symbol=new Path2D(mark)

function strokeGradient(ctx,palette) {
  const g=ctx.createConicGradient(-1,0,0)
  const stops=[0,1,2,1,3,4,2,1,0,1,3,2,4,0]
  stops.forEach((index,i)=>g.addColorStop(i/(stops.length-1),palette[index]))
  return g
}

function circle(ctx,r,width,color,fill=false) {
  ctx.beginPath()
  ctx.arc(0,0,r,0,tau)
  if(fill){ctx.fillStyle=color;ctx.fill()}
  else {ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()}
}
function logo(ctx,size,y,ink) {
  ctx.save()
  ctx.translate(-size/2,y-size/2)
  ctx.scale(size/32,size/32)
  ctx.lineWidth=1.15
  ctx.strokeStyle=ink
  ctx.stroke(symbol)
  ctx.restore()
}
function cut(ctx,path,ink,width=1.05) {
  ctx.strokeStyle=ink
  ctx.lineWidth=width
  ctx.stroke(path)
}

function petals(n,twist) {
  const path=new Path2D(),step=tau/n
  // One closed eccentric loop per petal, with successive smaller passes.
  const passes=Math.ceil(92/Math.sqrt(n))
  for(let j=0;j<n;j++)for(let line=0;line<passes;line++) {
    const k=line/passes
    for(let i=0;i<=152;i++) {
      const t=tau*i/152
      const v=.5+(.5-.433*k)*cos(t)
      const r=89+339*v
      const a=step*(j+(.995-.933*k)*sin(t)) + twist*v
      if(i===0)path.moveTo(r*cos(a),r*sin(a))
      else path.lineTo(r*cos(a),r*sin(a))
    }
    path.closePath()
  }
  return path
}

function waves(n,twist) {
  const path=new Path2D(),steps=n*28
  for(let j=0;j<94;j++) {
    const f=j/93
    const base=92+336*f
    for(let i=0;i<=steps;i++) {
      const a=i/steps*tau
      const r=base+Math.sin(Math.PI*f)*19*sin(n*(a+twist*f)+f*10)
      if(i===0) path.moveTo(r*cos(a),r*sin(a))
      else path.lineTo(r*cos(a),r*sin(a))
    }
    path.closePath()
  }
  return path
}

function rays(n,twist) {
  const path=new Path2D()
  const passes=Math.ceil(510/n)
  for(let j=0;j<n;j++)for(let line=0;line<passes;line++) {
    for(let i=0;i<=80;i++) {
      const t=i/80
      const r=87+342*t
      const a=(j+line/passes*(.3+.67*t)+.56*sin(t*Math.PI))*tau/n+twist*t
      if(i===0) path.moveTo(r*cos(a),r*sin(a))
      else path.lineTo(r*cos(a),r*sin(a))
    }
  }
  return path
}

// Cache the current motif so changing the metal or the inscription is cheap.
let key,plate
function pattern({motif,density,twist}) {
  const nextKey=[motif,density,twist].join()
  if(key!==nextKey) {
    key=nextKey
    plate=[petals,waves,rays][motif](density,twist*Math.PI/180)
  }
  return plate
}
function impression(ctx,config) {
  const {metal,initials,motif}=config
  const tint=metals[metal]
  const ink=strokeGradient(ctx,tint)
  const background=ctx.createRadialGradient(0,0,18,0,0,464)
  background.addColorStop(0,'#0d0c0a')
  background.addColorStop(.69,'#191817')
  background.addColorStop(1,'#0d0d0d')
  circle(ctx,464,0,background,true)
  circle(ctx,484,.78,tint[0])
  circle(ctx,467,1.2,ink)
  circle(ctx,462,4.2,ink)
  circle(ctx,457,1,ink)
  circle(ctx,435,1.4,ink)
  circle(ctx,430,1.25,ink)
  ctx.save()
  for(let i=0;i<360;i++) {
    const major=i%30===0
    ctx.fillStyle=major?tint[2]:tint[1]
    ctx.globalAlpha=i%5===0?1:.56
    ctx.fillRect(major?-1.6:-.55,-452,major?3.2:1.1,major?13:i%5?4:8)
    if(major){
      ctx.beginPath()
      ctx.moveTo(0,-477)
      ctx.lineTo(3,-484)
      ctx.lineTo(0,-491)
      ctx.lineTo(-3,-484)
      ctx.fill()
    }
    ctx.rotate(tau/360)
  }
  ctx.restore()
  ctx.save()
  ctx.globalAlpha=.31
  for(let i=98;i<430;i+=9)circle(ctx,i,.68,ink)
  ctx.restore()
  ctx.lineJoin='round'
  ctx.lineCap='round'
  cut(ctx,pattern(config),ink,motif===0?1.12:1.56)
  circle(ctx,97,0,'#151412',true)
  circle(ctx,98,3,ink)
  circle(ctx,92,1.4,ink)
  circle(ctx,84,.86,tint[3])
  if(initials){
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font='italic 400 76px "Cormorant Garamond",serif'
    ctx.fillStyle=tint[4]
    ctx.fillText(initials,-2,4,141)
  } else logo(ctx,76,0,ink)
}

export function drawSeal(canvas,config) {
  const ctx=canvas.getContext('2d')
  ctx.clearRect(0,0,canvas.width,canvas.height)
  const scale=canvas.width/1000
  ctx.save()
  ctx.translate(canvas.width/2,canvas.height/2)
  ctx.scale(scale,scale)
  impression(ctx,config)
  ctx.restore()
}

export function drawWallpaper(canvas,config,horizontal,longSide) {
  const w=canvas.width=horizontal?longSide:longSide*9/16
  const h=canvas.height=horizontal?longSide*9/16:longSide
  const ctx=canvas.getContext('2d')
  const tint=metals[config.metal]
  const d=Math.min(w,h)*(horizontal?.72:.924)
  ctx.save()
  ctx.translate(w*.5,h*(horizontal?.47:.534))
  const bg=ctx.createRadialGradient(0,0,0,0,0,d)
  bg.addColorStop(0,'#1c1b18')
  bg.addColorStop(.72,'#0c0c0c')
  bg.addColorStop(1,'#060606')
  ctx.fillStyle=bg
  ctx.fillRect(-w,-h,w*2,h*2)
  ctx.scale(d/1000,d/1000)
  // Large ghost engraving under the medallion, like the watermark on a print.
  ctx.save()
  ctx.scale(2.45,2.45)
  ctx.globalAlpha=.105
  cut(ctx,pattern(config),tint[4],.43)
  ctx.restore()
  impression(ctx,config)
  ctx.restore()
  ctx.save()
  ctx.translate(w/2,h*(horizontal?.909:.853))
  const size=Math.min(w,h)*.031
  ctx.font='500 '+size+'px "Manrope Variable", sans-serif'
  ctx.letterSpacing=size*.38+'px'
  ctx.fillStyle=tint[4]
  ctx.textAlign='center'
  ctx.fillText('CHRONOS',.19*size,0)
  ctx.restore()
}
