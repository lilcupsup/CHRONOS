import * as T from 'three'
import { TAU, PI, cos, sin } from './geometry.js'

export const mark = 'M3 2H29L19 13V19L29 30H3L13 19V13ZM8 2L16 11L24 2M8 30L16 21L24 30'
export const balanceY = -.824
const gold = '#ff0000', white = '#00ff00', shade = '#0000ff'

function map(size, width, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0,0,size,size)
  ctx.translate(size/2,size/2)
  ctx.scale(size/width,size/width)
  draw(ctx)
  const texture = new T.CanvasTexture(canvas)
  texture.anisotropy = 4
  return texture
}
function print(ctx,str,x,y,h,track,color,face='Times New Roman',weight=400) {
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(.001,.001)
  ctx.fillStyle = color
  ctx.font = weight+' '+(h*1000)+'px "'+face+'", serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.letterSpacing = (track*1000)+'px'
  ctx.fillText(str,track*500,0)
  ctx.restore()
}
function circular(ctx, text, radius, angle, spacing, h, invert = false, color=gold) {
  ctx.save()
  ctx.rotate(angle-spacing*(text.length-1)*.5*(invert?-1:1))
  for (const char of text) {
    ctx.save()
    ctx.translate(0,-radius)
    if (invert) ctx.rotate(PI)
    print(ctx,char,0,0,h,0,color,'Arial')
    ctx.restore()
    ctx.rotate(spacing*(invert?-1:1))
  }
  ctx.restore()
}
function ticks(ctx,n,r,l,w,color) {
  ctx.fillStyle = color
  for (let i=0;i<n;i++) {
    ctx.fillRect(-w*.5,-r,w,l)
    ctx.rotate(TAU/n)
  }
}
function circle(ctx,r,t,color) {
  ctx.beginPath()
  ctx.arc(0,0,r,0,TAU)
  ctx.lineWidth=t
  ctx.strokeStyle=color
  ctx.stroke()
}
function logo(ctx,y,size) {
  ctx.save()
  ctx.translate(-size*.5,y-size*.5)
  ctx.scale(size/32,size/32)
  ctx.lineWidth = 1.65
  ctx.lineJoin = 'round'
  ctx.strokeStyle = gold
  ctx.stroke(new Path2D(mark))
  ctx.restore()
}

export function dialTexture() {
  return map(2048,4,ctx=>{
    // Independent colour channels for metallic print, light paint and contact shadows.
    for(let i=0;i<12;i++) {
      ctx.save()
      ctx.rotate(i*PI/6)
      if (i!==6) {
        ctx.shadowColor=shade
        ctx.shadowOffsetY=9
        ctx.shadowOffsetX=4
        ctx.shadowBlur=10
        ctx.fillStyle=shade
        ctx.fillRect(i===0?-.068:-.031,-1.506,i===0?.136:.062,.28)
      }
      ctx.restore()
    }
    circle(ctx,1.535,.004,gold)
    circle(ctx,1.704,.006,gold)
    ticks(ctx,300,1.61,.024,.0035,white)
    ticks(ctx,60,1.61,.067,.008,white)
    ticks(ctx,12,1.611,.075,.022,gold)
    for(let i=0;i<12;i++) {
      ctx.save()
      ctx.rotate(i*PI/6)
      print(ctx,i===0?'60':String(i*5).padStart(2,'0'),0,-1.656,.073,.005,gold,'Arial',500)
      ctx.restore()
    }
    logo(ctx,-.922,.171)
    print(ctx,'CHRONOS',0,-.688,.167,.022,gold)
    print(ctx,'GENÈVE',0,-.53,.067,.021,white,'Arial')
    circular(ctx,'SWISS',1.45,PI+.18,.045,.06,true,white)
    circular(ctx,'MADE',1.45,PI-.18,.045,.06,true,white)
    ctx.translate(0,-balanceY)
    circle(ctx,.542,.004,gold)
    ticks(ctx,60,.535,.022,.0055,white)
    ticks(ctx,12,.537,.046,.011,gold)
  })
}

export function bridgeTexture() {
  return map(1536,4,ctx=>{
    circular(ctx,'A E T E R N U M',1.799,0,.068,.108)
    circular(ctx,'C H R O N O S',1.799,PI,.078,.108,true)
    circular(ctx,'N° 01 / 50',1.799,-PI/2,.063,.081)
    circular(ctx,'41 MM',1.799,PI/2,.065,.083)
    circle(ctx,1.697,.004,gold)
    circle(ctx,1.895,.006,gold)
    print(ctx,'CHRONOS',-.546,-.962,.101,.014,white)
    ctx.save()
    ctx.translate(.802,-1.037)
    ctx.rotate(.536)
    print(ctx,'CH–01',0,0,.089,.014,white,'Arial')
    ctx.restore()
    ctx.translate(0,-balanceY)
    circular(ctx,'T O U R B I L L O N',.6,0,.072,.055,false,white)
    circular(ctx,'GENÈVE',.61,PI+.527,.116,.06,true,white)
  })
}

// A tileable height field. Large, uneven scales carry a second layer of pores.
export function leatherTexture() {
  const size = 512
  const height = new Float32Array(size*size)
  const pixels = new Uint8Array(size*size*4)
  let seed = 90881
  const random = ()=> (seed = 48271*seed%2147483647)/2147483647
  const grid = new Float32Array(size*size).map(random)
  const index = (x,y)=> (y&511)*size + (x&511)
  function noise(x,y,freq) {
    x*=freq
    y*=freq
    const ix=Math.floor(x),iy=Math.floor(y)
    const u=x-ix,v=y-iy
    const a=u*u*(3-2*u),b=v*v*(3-2*v)
    const mask=freq-1
    const at = (i,j)=>grid[index((ix+i)&mask,(iy+j)&mask)]
    return (at(0,0)*(1-a)+at(1,0)*a)*(1-b)+(at(0,1)*(1-a)+at(1,1)*a)*b
  }
  for(let y=0; y<size; y++) {
    for(let x=0; x<size; x++) {
      const u=x/size, v=y/size
      const n = noise(u,v,64)-.5, m = noise(u,v,128)-.5
      const jitter = .003*n + .002*m
      const a = u + .041*noise(u,v,4)+.008*noise(u,v,16)+jitter
      const b = v + .038*noise(u,v,4)+.005*noise(u,v,16)+jitter
      const yy = b*4+.05, line = Math.floor(yy)
      const xx = a*3+.1+.25*cos(line*PI*.5)
      const dx = Math.abs(xx-Math.floor(xx)-.5)
      const dy = Math.abs(yy-line-.5)
      const k = Math.pow((dx**6+dy**6),1/6)*2
      const crease = Math.exp(-((1-k)**2)*220)
      height[index(x,y)] = -.75*crease - k*k*.61 + .11*n + .087*m + .104*random() + noise(u,v,256)*.12
    }
  }
  for(let y=0; y<size; y++) for(let x=0; x<size; x++) {
    const i=index(x,y)
    pixels[i*4]=Math.min(255,Math.max(0,128+235*(height[index(x-1,y)]-height[index(x+1,y)])))
    pixels[i*4+1]=Math.min(255,Math.max(0,128+235*(height[index(x,y-1)]-height[index(x,y+1)])))
    pixels[i*4+2]=Math.max(0,Math.min(255,174+height[i]*110))
    pixels[i*4+3]=255
  }
  const texture = new T.DataTexture(pixels,size,size)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.minFilter=T.LinearMipMapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}
