// Offscreen, seeded film texture. Render once for each layout orientation.
export function atmosphere(canvas,portrait) {
  const w = canvas.width = portrait?960:1920
  const h = canvas.height = portrait?1600:1080
  const ctx = canvas.getContext('2d',{alpha:false})
  const pixels = ctx.createImageData(w,h)
  let seed = 48115
  const random = ()=> (seed = 48271*seed%2147483647)/2147483647
  const noise = new Float32Array(65536).map(random)
  function clouds(x,y) {
    const i=Math.floor(x),j=Math.floor(y)
    const dx=x-i,dy=y-j
    const a=dx*dx*(3-2*dx),b=dy*dy*(3-2*dy)
    const k=(i+256*j)&65535
    return (noise[k]*(1-a)+noise[(k+1)&65535]*a)*(1-b)+(noise[(k+256)&65535]*(1-a)+noise[(k+257)&65535]*a)*b
  }
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const x=i/w,y=j/h
    const dx=(x-(portrait?.57:.723))*(w/h)
    const dy=y-(portrait?.34:.431)
    const u=dx+.58*dy,v=dy-.58*dx
    const halo = Math.exp(-(u*u*3.5+v*v*2.52))
    const mist = clouds(u*4,v*4)*.46+clouds(u*11,v*11)*.27+clouds(u*26,v*26)*.14+clouds(u*61,v*61)*.08+clouds(u*123,v*123)*.05
    const light = halo*(19+mist*50)+6*mist
    const g = (random()+random()-1)*(4+halo*7)
    const k = 4*(j*w+i)
    pixels.data[k] = 6+light*1.1+g
    pixels.data[k+1] = 6+light*.947+g
    pixels.data[k+2] = 6+light*.795+g
    pixels.data[k+3] = 255
  }
  ctx.putImageData(pixels,0,0)
  for(let i=0;i<620;i++) {
    const x=random()*w,y=random()*h
    const k = Math.exp(-(((x/w-.64)**2+(y/h-.52)**2)*6))
    const size = .15+random()**6*1.62
    ctx.beginPath()
    ctx.arc(x,y,size,0,Math.PI*2)
    ctx.fillStyle = 'rgba(244,215,163,'+(.36*k*random())+')'
    ctx.fill()
  }
}
