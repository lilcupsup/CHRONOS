// Only requested if a device cannot create a WebGL2 context. Each still is
// rendered from the same assemblies by scripts/posters.mjs.
export function posterView(canvas) {
  const ctx=canvas.getContext('2d')
  const frames=[]
  let scene=-1
  let width,height,portrait
  function load(i) {
    if(frames[i]) return
    const img=frames[i]=new Image()
    img.onload=()=>{ if(i===scene) paint() }
    img.src=new URL('./posters/'+i+'.webp',document.baseURI).href
  }
  function paint() {
    const img=frames[scene]
    if(!img?.naturalWidth)return
    const p=Math.min(scene,4)
    const size=p===1?
      (portrait?Math.min(width*.98,height*.64):Math.min(width*.51,height*.92)):
      (portrait?Math.min(width*1.29,height*.66):Math.min(width*.71,height*1.18))
    const x=(portrait?.5:[.698,.699,.695,.737,.68][p])*width
    const y=(portrait?.337:.508)*height
    ctx.clearRect(0,0,width,height)
    ctx.drawImage(img,x-size/2,y-size/2,size,size)
    ctx.globalCompositeOperation='destination-in'
    const fade=ctx.createRadialGradient(x,y,size*.32,x,y,size*.5)
    fade.addColorStop(0,'white')
    fade.addColorStop(1,'transparent')
    ctx.fillStyle=fade
    ctx.fillRect(0,0,width,height)
    ctx.globalCompositeOperation='source-over'
    if(p<4)load(p+1)
  }
  return {
    resize(w,h,dpr) {
      width=canvas.width=Math.floor(w*dpr)
      height=canvas.height=Math.floor(h*dpr)
      scene=-1
    },
    render(state) {
      portrait=state.portrait
      const p=Math.round(state.p)
      const next=p===4?4+state.metal:p
      if(next!==scene){
        scene=next
        load(scene)
        paint()
      }
    }
  }
}
