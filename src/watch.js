import * as T from 'three'
import { createMaterials,metals } from './materials.js'
import { makeHousing,makeCrown,makeBack,makeBezel,makeGlass,makeDial,makeHand } from './case.js'
import { makePlate,makeTrain,makeBridges,makeTourbillon } from './calibre.js'
import { balanceY } from './textures.js'
import { PI, TAU, sin, cos } from './geometry.js'

export const clamp = (x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const mix = (a,b,t)=>a+(b-a)*t
export function smooth(a,b,x) {
  const u = clamp((x-a)/(b-a))
  return u*u*(3-2*u)
}
function track(x,points) {
  for (let i=1;i<points.length;i++) {
    const [b,to]=points[i]
    if (x<=b) {
      const [a,from]=points[i-1]
      return mix(from,to,smooth(a,b,x))
    }
  }
  return points[points.length-1][1]
}

export function createWatch(canvas) {
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.setClearColor(0x000000,0)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(20,1,2,80)
  camera.position.z=18
  const { body,glass,uniforms }=createMaterials()
  const rig=new T.Group(), pivot=new T.Group()
  scene.add(rig)
  rig.add(pivot)
  const caseBody=makeHousing(body),crown=makeCrown(body),back=makeBack(body),backGlass=makeGlass(glass,true)
  const bezel=makeBezel(body),crystal=makeGlass(glass),dial=makeDial(body)
  const hour=makeHand(body,true),minute=makeHand(body,false)
  const plate=makePlate(body),wheels=makeTrain(body),bridges=makeBridges(body)
  const tour=makeTourbillon(body)
  pivot.add(caseBody,crown,back,backGlass,bezel,crystal,dial,hour,minute,plate,bridges,tour.deck,...wheels.map(w=>w.mesh))
  const shadowSize = matchMedia('(pointer: coarse)').matches ? 1024:1536
  const depth = new T.WebGLRenderTarget(shadowSize,shadowSize,{
    depthTexture:new T.DepthTexture(shadowSize,shadowSize,T.UnsignedIntType)
  })
  const depthMaterial = new T.MeshDepthMaterial({side:T.DoubleSide})
  const key = new T.OrthographicCamera(-2.95,2.95,2.95,-2.95,1,25)
  key.position.set(-2.8,4.9,11)
  key.lookAt(0,0,0)
  key.updateMatrixWorld()
  crystal.layers.set(1)
  backGlass.layers.set(1)
  camera.layers.enable(1)
  uniforms.lightProjection.value.multiplyMatrices(key.projectionMatrix,key.matrixWorldInverse)
  uniforms.shadow.value=depth.depthTexture
  let width,height,dpr
  function resize(w,h,density) {
    if (width===w&&height===h&&density===dpr) return
    width=w
    height=h
    dpr=density
    camera.aspect=w/h
    renderer.setPixelRatio(dpr)
    renderer.setSize(w,h,false)
  }

  function render(state) {
    const {p,time,pointerX:mx,pointerY:my,inspect,turn,tilt,zoom,unfold,metal,still,dt}=state
    const mobile=state.portrait
    const aspect=width/height
    const t=still?0:time
    const macro=smooth(2.12,2.94,p)*(1-smooth(3.06,3.48,p))
    const plates=smooth(1.16,1.9,p)*(1-smooth(3.24,3.62,p))
    const spread=track(p,[[0,0],[.19,0],[.93,1],[1.08,1],[1.91,0],[3.08,0],[3.61,.94],[3.99,0]])
    const dist=mobile ? Math.min(aspect*.817,.417) : Math.min(aspect*.447,.747)
    const splitD=mobile?Math.min(aspect*.397,.265):Math.min(aspect*.205,.377)
    const scale=track(p,[[0,dist],[.95,splitD],[1.16,splitD],[2,dist*1.07],[2.12,dist*1.07],[2.95,dist*2.42],[3.06,dist*2.42],[3.61,splitD],[4,dist*.89]])
    const cutaway = smooth(.23,.495,Math.abs(p-Math.round(p)))
    const cx = mobile ? .5 : track(p,[[0,.698],[1,.699],[2,.695],[3,.744],[3.62,.691],[4,.68]]) - .118*cutaway
    const cy = mobile ? track(p,[[0,.33],[1,.345],[2,.338],[3,.33],[4,.325]]) : .508
    const offsetX=mix(cx,.5,inspect)
    const offsetY=mix(cy,mobile?.45:.485,inspect)
    const viewerSize=Math.min(aspect*.838,mobile?.615:.72)*(1-.535*unfold)*zoom
    const diameter=mix(scale,viewerSize,inspect)
    camera.fov=Math.atan(2/(18*diameter))*360/PI
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8]=1-2*offsetX
    camera.projectionMatrix.elements[9]=2*offsetY-1
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()

    const x = track(p,[[0,-.294],[1,-.927],[2,-.205],[3,-.28],[3.62,-.58],[4,-.066]])
    const y = track(p,[[0,-.436],[1,-1.021],[2,-.33],[3,.23],[3.61,-1.137],[4,-.234]])
    const z = track(p,[[0,-.399],[1,-.125],[2,.24],[3,-.513],[3.59,.265],[4,.094]])
    const cursor=1-inspect
    rig.rotation.set(mix(x,tilt-.48*unfold,inspect)+cursor*(my*.061+sin(t*.61)*.009),
      mix(y,turn-.65*unfold,inspect)+cursor*(mx*.11+sin(t*.43)*.018),
      mix(z,0,inspect)+cursor*(sin(t*.36)*.006),'XYZ')
    pivot.position.y=-balanceY*macro*cursor
    pivot.position.z=-.154*macro*cursor
    const separation = mix(spread,unfold,inspect)
    const removed=plates*cursor
    // Layers follow the same axis in the film and in the manual viewer.
    const axis = separation + 4.4*removed
    back.position.z=backGlass.position.z=-3.88*axis
    caseBody.position.z=-2.383*axis
    crown.position.set(1.14*axis,0,caseBody.position.z-.038)
    crown.rotation.x=-.86*axis+.06*sin(t*.59)
    plate.position.z=-.947*separation
    bridges.position.z=.598*separation
    dial.position.z=1.31*axis+9*removed
    hour.position.z=1.904*axis+9*removed
    minute.position.z=2.33*axis+9*removed
    bezel.position.z=2.982*axis+9*removed
    crystal.position.z=3.9*axis+9*removed
    const exit=30*smooth(.21,.99,removed)
    crown.position.x+=exit
    for (const item of [caseBody,back,backGlass]) item.position.x=exit
    for (const item of [crystal,minute,hour,dial,bezel]) item.position.x=-exit
    for (const item of [caseBody,back,backGlass,crown,crystal,minute,hour,dial,bezel]) item.visible=removed<.999
    hour.rotation.z=PI*.306-.24*separation
    minute.rotation.z=-PI*.317+.56*separation
    wheels.forEach((wheel,i)=>{
      wheel.mesh.position.z=((i%3)-1)*.241*separation
      wheel.mesh.rotation.z=wheel.phase+(t*.34+p*2.9+unfold*2.4)*wheel.sign*33/wheel.count
    })
    tour.deck.position.z=.55*separation+.245*macro*cursor
    tour.cage.rotation.z=.455-t*TAU/60-p*1.43
    tour.balance.rotation.z=sin(t*TAU*2.5)*.79
    tour.escapeWheel.rotation.z=t*1.73+p*2.5
    tour.spiral.rotation.z=.21*sin(t*TAU*2.5)
    const lift = .094*separation+.081*macro*cursor
    tour.spiral.scale.setScalar(1+.039*cos(t*TAU*2.5))
    tour.bridge.position.z=lift
    tour.balance.position.z=lift*.36
    tour.spiral.position.z=lift*.44
    uniforms.alloy.value.lerp(metals[metal],still?1:1-Math.exp(-9*dt))
    uniforms.orientation.value.set(rig.rotation.y,rig.rotation.x,rig.rotation.z)
    uniforms.lightAngle.value=mx*.075*cursor+sin(t*.37)*.028+Math.sin(p*.77)*.68*cursor
    uniforms.exposure.value=1+.13*removed+.13*inspect
    uniforms.separate.value=clamp(separation*2+removed)
    uniforms.shadowPower.value=1-smooth(.11,.77,separation)
    if(uniforms.shadowPower.value>.01) {
      renderer.setRenderTarget(depth)
      scene.overrideMaterial=depthMaterial
      renderer.render(scene,key)
      scene.overrideMaterial=null
      renderer.setRenderTarget(null)
    }
    renderer.render(scene,camera)
  }
  return {render,resize}
}
