// Re-render the non-WebGL fallback from the live model after a design change.
import { writeFile, mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'

await mkdir('public/posters',{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5200,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage()
  await page.route(server.resolvedUrls.local[0],route=>route.fulfill({contentType:'text/html',body:'<!doctype html><canvas></canvas>'}))
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async()=>{
    const { createWatch }=await import('/src/watch.js')
    const canvas=document.querySelector('canvas')
    const model=createWatch(canvas)
    model.resize(1900,2400,1)
    const out=document.createElement('canvas')
    out.width=out.height=1320
    const ctx=out.getContext('2d')
    window.drawPoster=i=>{
      const p=Math.min(4,i)
      model.render({p,portrait:true,still:true,time:0,pointerX:0,pointerY:0,inspect:0,unfold:0,turn:0,tilt:0,zoom:1,metal:i-p,dt:1})
      const center=[.33,.345,.338,.33,.325][p]*canvas.height
      ctx.clearRect(0,0,out.width,out.height)
      ctx.drawImage(canvas,canvas.width/2-792,center-792,1584,1584,0,0,out.width,out.height)
      return out.toDataURL('image/webp',.891).split(',')[1]
    }
  })
  for(let i=0;i<7;i++){
    const bytes=Buffer.from(await page.evaluate(i=>window.drawPoster(i),i),'base64')
    await writeFile('public/posters/'+i+'.webp',bytes)
    console.log('View',i,bytes.byteLength)
  }
} finally {
  await browser.close()
  await server.close()
}
