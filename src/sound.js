// Short damped impulses at the escapement's beat rate, scheduled on the
// audio clock so irregular render frames don't disturb the ticking.
export function escapement() {
  let ctx, master, tick, tock, timer, next, count=0, running=false
  function impulse(frequency,level) {
    const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.078),ctx.sampleRate)
    const channel=buffer.getChannelData(0)
    for (let i=0;i<channel.length;i++) {
      const t=i/ctx.sampleRate
      const hit=(Math.random()-.5)*Math.exp(-t*550)
      const ring=Math.sin(frequency*t*2*Math.PI)*Math.exp(-t*105)
      const click=Math.sin(frequency*t*5.34)*Math.exp(-t*290)
      channel[i]=(hit*.94+ring*.14+click*.27)*level
    }
    return buffer
  }
  function schedule() {
    if (!running||ctx.state!=='running') return
    if(next<ctx.currentTime) next=ctx.currentTime+.015
    while(next<ctx.currentTime+.18) {
      const source=ctx.createBufferSource()
      source.buffer=count%2?tick:tock
      source.playbackRate.value=1+Math.random()*.019
      source.connect(master)
      source.start(next)
      next+=.2
      count++
    }
  }
  async function toggle() {
    if(!ctx) {
      ctx=new AudioContext()
      master=ctx.createGain()
      master.gain.value=0
      master.connect(ctx.destination)
      tick=impulse(2207,.64)
      tock=impulse(1617,.86)
    }
    if(ctx.state!=='running') await ctx.resume()
    running=!running
    master.gain.setTargetAtTime(running?.31:0,ctx.currentTime,.027)
    if(running) {
      next=ctx.currentTime+.04
      schedule()
      timer=setInterval(schedule,85)
    } else clearInterval(timer)
    return running
  }
  document.addEventListener('visibilitychange',()=>{
    if(!ctx||!running)return
    if(document.hidden) ctx.suspend()
    else ctx.resume()
  })
  return toggle
}
