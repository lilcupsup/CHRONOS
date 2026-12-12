import * as T from 'three'
import { Assembly, shape, cut, hole, tube, GOLD, SATIN, STEEL, RHODIUM, COAL, INK, RUBY, BLUE, BRASS, PLATE, BRIDGE, TAU, PI, sin, cos } from './geometry.js'
import { balanceY as by } from './textures.js'

// Wheel teeth have a narrow land, a curved flank and clearance at the root.
function cog(r,teeth,bore,depth,z=0) {
  const pitch = 2*r/teeth
  const points=[]
  for (let i=0;i<teeth;i++) {
    for (const [offset,delta] of [[-.48,-1.16],[-.30,-1.16],[-.22,.38],[-.12,.92],[.12,.92],[.22,.38],[.30,-1.16]]) {
      const angle = (i+offset)*TAU/teeth
      const rad = r+delta*pitch
      points.push([rad*cos(angle),rad*sin(angle)])
    }
  }
  const s = shape(points)
  if(bore>0) hole(s,0,0,bore)
  return cut(s,z,depth,Math.min(.0025,pitch*.104),Math.min(44,teeth))
}

function screw(a,x,y,z,r,angle=0,blued=false) {
  a.ring(STEEL,r*1.43,r*1.17,z,.007,.002,.87,x,y,32)
  a.disc(INK,r*1.29,z,.006,.002,.68,x,y,24)
  a.disc(blued?BLUE:RHODIUM,r,z+.003,.013,.004,1.15,x,y,32)
  a.ring(STEEL,r,r*.945,z+.01,.006,.0015,.79,x,y,32)
  a.box(INK,x,y,z+.016,1.69*r,.24*r,.002,angle)
  a.box(RHODIUM,x+sin(angle)*r*.128,y-cos(angle)*r*.128,z+.016,.96*r,.036*r,.002,angle)
}

function jewel(a,x,y,z,r) {
  a.disc(INK,r*1.06,z,.012,.001,.51,x,y,32)
  a.ring(GOLD,r,r*.678,z+.006,.018,.005,1.22,x,y,36)
  a.disc(RUBY,r*.679,z+.007,.02,.007,1,x,y,28)
  a.ring(RUBY,r*.589,r*.435,z+.027,.006,.002,1.24,x,y,32)
  a.disc(STEEL,r*.196,z+.022,.012,.003,1.28,x,y,16)
}

function arm(a,type,start,end,w1,w2,z,depth,t,br=1) {
  const s=shape([[start,-w1],[end,-w2],[end,w2],[start,w1]])
  a.add(cut(s,z,depth,Math.min(.005,depth*.24)),type,br,0,0,t)
}

function wheel(a,r,count,spokes,z,tone=BRASS,h=.037) {
  const inner=r*(count>30?.822:.742)
  a.add(cog(r,count,inner,h,z),tone,1.06)
  a.ring(GOLD,inner*1.035,inner*.981,z+.003,h,.003,.97,0,0,Math.min(96,count*2))
  const w = Math.max(r*.041,.012)
  for(let i=0;i<spokes;i++) arm(a,tone,.108*r,inner*1.017,w*1.38,w,z+.003,h-.006,i*TAU/spokes,1.07)
  a.disc(tone,r*.253,z,h+.002,.003,1.16)
  a.ring(GOLD,r*.214,r*.156,z+h,.008,.002,1.09,0,0,32)
  a.disc(STEEL,r*.123,z+h,.016,.004,1)
}

const train = [
  // Centre coordinates are derived from the common gear module.
  {x:-.654,y:.66,count:64,spokes:6,phase:0},
  {from:0,angle:-.248,count:38,spokes:5},
  {from:1,angle:-.642,count:34,spokes:6},
  {from:2,angle:-1.142,count:27,spokes:5},
  {from:3,angle:-2.05,count:22,spokes:5},
  {from:1,angle:1.352,count:29,spokes:5},
  {from:0,angle:-1.98,count:40,spokes:6},
  {from:6,angle:-1.43,count:26,spokes:5}
]
train.forEach((w,i)=>{
  w.radius = w.count*.0098
  const p = train[w.from]
  if (p) {
    const d = (p.radius+w.radius)
    w.x = p.x+cos(w.angle)*d
    w.y = p.y+sin(w.angle)*d
    w.phase = w.angle+PI+PI/w.count+(w.angle-p.phase)*p.count/w.count
  }
  w.sign = i===0 ? 1 : -p.sign
})

export function makeTrain(mat) {
  return train.map((w,i)=>{
    const a=new Assembly()
    wheel(a,w.radius,w.count,w.spokes,-.115,i===3||i===5?RHODIUM:BRASS,.053)
    a.disc(STEEL,.033,-.187,.213,.005,.72)
    if(i===0||i===1||i===6) {
      a.add(cog(.126,16,.044,.054,-.056),RHODIUM,1.3)
      a.disc(GOLD,.068,-.016,.03,.004,1.1)
      screw(a,0,0,.016,.039,.3,true)
    } else jewel(a,0,0,-.046,.052)
    const mesh=a.finish(mat,'Train wheel '+(i+1))
    mesh.position.set(w.x,w.y,0)
    return {...w,mesh}
  })
}

export function makePlate(mat) {
  const a=new Assembly()
  const s=new T.Shape()
  s.absarc(0,0,1.683,0,TAU,false)
  hole(s,0,by,.493)
  hole(s,-.654,.66,.505)
  hole(s,.418,.396,.297)
  hole(s,-1.018,-.352,.262)
  a.add(cut(s,-.321,.128,.012,42),PLATE,.88)
  a.ring(SATIN,1.739,1.611,-.314,.167,.009,1,0,0,144)
  a.ring(GOLD,1.676,1.66,-.155,.022,.005,.83,0,0,144)
  a.ring(RHODIUM,.518,.482,-.286,.116,.008,.73,0,by,96)
  for(let i=0;i<24;i++) {
    const t = TAU*i/24
    const x = cos(t)*1.526, y = sin(t)*1.526
    if(i%3===0) screw(a,x,y,-.193,.058,4*t)
    else a.disc(INK,.037,-.193,.005,.001,.64,x,y,16)
  }
  for (const w of train) {
    const {x,y,radius:r}=w
    a.ring(GOLD,r*.806,r*.762,-.26,.07,.005,.78,x,y,72)
    a.disc(INK,r*.69,-.296,.041,.006,.82,x,y,72)
    a.disc(COAL,r*.556,-.266,.064,.006,.9,x,y,72)
    a.disc(RHODIUM,.083,-.212,.058,.005,.85,x,y,36)
    a.disc(STEEL,.026,-.385,.245,.003,.79,x,y,16)
    jewel(a,x,y,-.173,.055)
    a.disc(GOLD,.084,-.37,.025,.006,1.13,x,y,36)
  }
  // Sunburst winding drum viewed through the exhibition back.
  a.add(cog(.534,65,.179,.037,-.399),SATIN,1,-.654,.66)
  a.ring(STEEL,.496,.481,-.401,.028,.004,.95,-.654,.66,88)
  a.disc(INK,.116,-.402,.051,.005,.9,-.654,.66)
  a.disc(RHODIUM,.091,-.407,.049,.007,1,-.654,.66)
  a.box(INK,-.654,.66,-.408,.145,.023,.003,.3)
  a.disc(COAL,.493,-.362,.064,.006,1,0,by,96)
  a.ring(GOLD,.469,.443,-.369,.025,.005,1,0,by,96)
  return a.finish(mat,'Perlage main plate & barrel')
}

export function makeBridges(mat) {
  const a=new Assembly()
  const upper=new T.Shape()
  upper.moveTo(-1.429,.55)
  upper.quadraticCurveTo(-1.21,1.21,-.437,1.503)
  upper.quadraticCurveTo(.19,1.659,.756,1.396)
  upper.quadraticCurveTo(1.26,1.08,1.459,.566)
  upper.bezierCurveTo(1.514,.344,1.317,.314,1.256,.446)
  upper.bezierCurveTo(.815,1.391,.52,.201,.195,.283)
  upper.bezierCurveTo(-.165,.355,-.848,1.18,-1.248,.561)
  upper.quadraticCurveTo(-1.38,.414,-1.429,.55)
  hole(upper,-.43,1.208,.116)
  hole(upper,.051,1.25,.185)
  const lower=new T.Shape()
  lower.moveTo(-1.43,-.579)
  lower.bezierCurveTo(-1.134,-1.306,-.585,-1.573,.074,-1.569)
  lower.bezierCurveTo(.853,-1.549,1.38,-1.04,1.529,-.463)
  lower.bezierCurveTo(1.564,-.281,1.407,-.32,1.337,-.451)
  lower.bezierCurveTo(.599,-1.68,.79,-.15,.038,-.157)
  lower.bezierCurveTo(-.85,-.161,-.556,-1.619,-1.29,-.499)
  lower.quadraticCurveTo(-1.49,-.341,-1.43,-.579)
  hole(lower,0,by,.519)
  for (const frame of [upper,lower]) {
    a.add(cut(frame,.039,.054,.016,24),GOLD,.97)
    a.add(cut(frame,.091,.006,.002,24),BRIDGE,1.12)
  }
  a.ring(SATIN,1.695,1.562,.018,.044,.009,.88,0,0,132)
  for(let i=0;i<8;i++) {
    const t = (i+.5)*PI/4
    screw(a,1.629*cos(t),1.629*sin(t),.062,.039,t)
  }
  for (const [x,y,t] of [[-1.26,.772,.27],[1.315,.612,.61],[-1.234,-.746,.9],[.981,-1.053,.42],[.075,-1.45,1.78],[-.831,1.107,1.33]]) {
    screw(a,x,y,.096,.061,t,true)
  }
  for (const i of [1,5]) jewel(a,train[i].x,train[i].y,.094,.082)
  a.ring(GOLD,.552,.544,.097,.004,.001,1.19,0,by,144)
  a.disc(BRASS,.156,-.045,.096,.006,.84)
  a.disc(STEEL,.043,.043,.241,.005,.97)
  a.ring(GOLD,.048,.022,.277,.017,.002,1.15,0,0,36)
  a.disc(INK,.023,.284,.006,.001)
  return a.finish(mat,'Openwork bridges')
}

export function makeTourbillon(mat) {
  const base=new Assembly()
  base.ring(INK,.485,.344,-.174,.189,.003,1)
  base.ring(SATIN,.458,.41,.008,.064,.004,1)
  base.add(cog(.361,54,.27,.051,-.128),BRASS,1.1)
  base.disc(PLATE,.226,-.215,.077,.005,1.46)
  base.ring(RHODIUM,.24,.184,-.129,.036,.005,.98)
  for(let i=0;i<6;i++) {
    const t=i*TAU/6
    screw(base,.43*cos(t),.43*sin(t),.072,.02,t)
  }
  const frame=base.finish(mat,'Fixed fourth wheel')

  const inner = new Assembly()
  inner.add(cog(.401,64,.356,.041,-.021),RHODIUM,1.42)
  inner.ring(GOLD,.389,.355,.011,.02,.004,1.13)
  for(let i=0;i<3;i++) {
    const t=i*TAU/3+.24
    arm(inner,SATIN,.04,.39,.024,.048,.019,.021,t)
    inner.disc(STEEL,.03,.021,.133,.004,1.05,.37*cos(t),.37*sin(t),24)
  }
  const cage=inner.finish(mat,'Revolving carriage')

  const escape=new Assembly()
  wheel(escape,.128,16,5,.038,BRASS,.024)
  jewel(escape,0,0,.066,.044)
  const escapeWheel=escape.finish(mat,'Escape wheel')
  escapeWheel.position.set(.172,-.14,0)
  cage.add(escapeWheel)

  const b = new Assembly()
  b.ring(BRASS,.329,.292,.089,.039,.006,1.13)
  b.ring(GOLD,.321,.303,.126,.007,.002,1.4)
  for(let i=0;i<12;i++) {
    const t=i*TAU/12
    if(i%4===0) arm(b,BRASS,.043,.302,.033,.013,.093,.023,t)
    b.disc(i%2===0?STEEL:SATIN,.018,.117,.03,.004,1.13,.302*cos(t),.302*sin(t),16)
  }
  b.disc(STEEL,.047,.074,.105,.003)
  const balance=b.finish(mat,'Oscillating balance')
  cage.add(balance)

  const spring=new Assembly()
  const points=[]
  for (let i=0;i<=360;i++) {
    const r=.04+i/360*.193,t=i/360*TAU*9
    points.push([r*cos(t),r*sin(t),.145])
  }
  spring.add(tube(points,.004,360,5),RHODIUM,1.45)
  const spiral=spring.finish(mat,'Hairspring')
  cage.add(spiral)

  const top=new Assembly()
  top.ring(STEEL,.111,.067,.174,.035,.005,1.26,0,0,52)
  top.ring(GOLD,.088,.052,.194,.023,.004,1.08,0,0,48)
  for(let i=0;i<3;i++) {
    const t=i*TAU/3+.24
    const x=.373*cos(t), y=.373*sin(t)
    arm(top,STEEL,.086,.365,.033,.013,.173,.028,t,1.2)
    arm(top,RHODIUM,.098,.358,.013,.005,.201,.003,t,1.25)
    top.disc(STEEL,.045,.151,.054,.007,1.3,x,y,28)
    screw(top,x,y,.206,.026,.7*t,true)
  }
  jewel(top,0,0,.21,.068)
  const bridge=top.finish(mat,'Three-arm tourbillon bridge')
  cage.add(bridge)
  const deck = new T.Group()
  deck.name='One-minute tourbillon'
  deck.add(cage,frame)
  deck.position.y=by
  return {deck,cage,escapeWheel,balance,spiral,bridge}
}
