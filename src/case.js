import * as T from 'three'
import { Assembly, lathe, shape, cut, hole, geometry, ring, tube, GOLD, SATIN, STEEL, COAL, INK, DIAL, SKIN, THREAD, ENGRAVED, TAU, PI, sin, cos } from './geometry.js'
import { balanceY } from './textures.js'

function lug(xSide,ySide) {
  // Sections along a curved horn. The facets roll over the edge into a narrow bevel.
  const sections = [
    [1.418,1.111,1.383,.204,-.278],
    [1.518,.96,1.395,.228,-.305],
    [1.63,.96,1.362,.203,-.344],
    [1.82,.96,1.301,.145,-.39],
    [2.06,.96,1.239,.042,-.466],
    [2.24,.96,1.218,-.072,-.515],
    [2.326,.96,1.207,-.137,-.521],
    [2.346,.973,1.195,-.163,-.5]
  ]
  const pos=[],idx=[]
  for(let i=0; i<sections.length; i++) {
    const [y,a,b,z,d]=sections[i]
    const cross=[[a,z-.041],[a+.022,z-.012],[a+.056,z],[b-.065,z-.034],
      [b-.017,z-.078],[b,z-.133],[b-.003,d+.034],[b-.035,d],[a+.022,d],[a,d+.027]]
    cross.forEach(([x,h],j)=>{
      pos.push(x*xSide,y*ySide,h)
      const k = i*10+j, l=i*10+(j+1)%10
      if (i) idx.push(k-10,k,l,l,l-10,k-10)
    })
  }
  const base=pos.length/3-10
  for (let j=1; j<9; j++) idx.push(base,base+j,base+j+1)
  if(xSide*ySide>0) idx.reverse()
  return geometry(pos,idx)
}

function strapPoint(x,y) {
  const t = y-1.939
  const w = .963-.105*Math.min(t/1.8,1)
  const ax = Math.abs(x)
  const bend = -.105-.22*t-.197*t*t
  const pad = .174*(1-Math.pow(ax,5.7))-.039*Math.exp(-((ax-.817)**2)*280)
  const roll = Math.max(0,.15-t)
  return [x*w,y,bend+pad-.013-Math.sqrt(roll)*.35]
}

function strap(side) {
  const cols=44, rows=44
  const idx=[], pos=[]
  const width=cols+1
  for(let layer=0; layer<2; layer++) {
    for(let i=0; i<=rows;i++) {
      const y=1.94+3.77*(i/rows)**1.35
      for(let j=0; j<=cols; j++) {
        const [x,py,h]=strapPoint(j/cols*2-1,y)
        const id=pos.length/3
        pos.push(x,py*side,layer ? -.35-.22*(y-1.939)-.197*(y-1.939)**2 : h)
        if(j&&i) {
          const face=[id-width-1,id-width,id,id,id-1,id-width-1]
          if(layer) face.reverse()
          idx.push(...face)
        }
        if(layer) {
          const o = (rows+1)*width
          if(i&&(j===0||j===cols)) idx.push(id-o,id,id-width,id-width,id-width-o,id-o)
          if(j&&(i===0||i===rows)) idx.push(id-o,id,id-1,id-1,id-1-o,id-o)
        }
      }
    }
  }
  if(side<0) idx.reverse()
  return geometry(pos,idx)
}

export function makeHousing(mat) {
  const a=new Assembly()
  a.add(lathe([
    [1.78,-.334],[1.88,-.36],[1.94,-.35,1],[1.977,-.316,1],
    [1.998,-.27,1],[2.007,-.243],[2.012,-.205,1],[2.013,.095,1],
    [2,.159,1],[1.986,.204,1],[1.953,.22],[1.78,.22],[1.78,-.334]
  ],224),GOLD)
  a.add(lathe([[2.009,-.20],[2.014,-.176,1],[2.015,.069,1],[2.012,.103]],224),SATIN,.84)
  a.ring(INK,1.97,1.776,.204,.027,.003,.82,0,0,192)
  a.ring(SATIN,1.79,1.729,.13,.086,.01,.71,0,0,192)
  for(const side of [-1,1]) {
    for(const x of [-1,1]) a.add(lug(x,side),GOLD)
    a.add(ring(.043,.018,-1.11,2.22,.007,24).rotateY(PI/2).translate(0,0,-.214),STEEL,.6,0,side*2.13)
    a.add(strap(side),SKIN)
    for(const x of [-1,1]) {
      for(let j=0;j<20;j++) {
        const y=2.079+j*.157
        const pts = [0,.2,.8,1].map(f=>{
          const [px,py,h]=strapPoint(x*(.846-.013*f),y+f*.128)
          return [px,side*py,h+(f===0||f===1?-.015:.004)]
        })
        a.add(tube(pts,.009,4,5),THREAD,.88)
      }
    }
  }
  return a.finish(mat,'Carrure, lugs & hand-sewn straps')
}

export function makeCrown(mat) {
  const a=new Assembly()
  a.disc(STEEL,.045,1.48,.65,.007,.72)
  a.add(lathe([
    [0,1.97],[.171,1.97],[.197,2.004,1],[.193,2.042],
    [.155,2.062],[.163,2.087,1],[.234,2.113],[.261,2.154,1],
    [.261,2.31,1],[.238,2.357,1],[.208,2.386],[.184,2.39],
    [.172,2.382],[.144,2.395,1],[.092,2.413,1],[0,2.421]
  ],96),GOLD)
  a.ring(INK,.18,.163,2.375,.016,.002)
  for(let i=0;i<56;i++) {
    const t=TAU*i/56
    const g=cut(shape([[-.006,.23],[.006,.23],[.013,.259],[.007,.274],[-.007,.274],[-.013,.259]]),2.136,.196,.002)
    a.add(g,GOLD,1,0,0,t)
  }
  const mesh=a.finish(mat,'Fluted crown')
  mesh.rotation.y=PI/2
  return mesh
}

export function makeBack(mat) {
  const a=new Assembly()
  a.add(lathe([
    [1.621,-.44],[1.654,-.496,1],[1.7,-.518],[1.864,-.514],
    [1.92,-.482,1],[1.967,-.409,1],[1.968,-.374],[1.929,-.344],[1.62,-.344],[1.621,-.44]
  ],192),GOLD)
  a.ring(ENGRAVED,1.881,1.691,-.521,.016,.004,1.13,0,0,192)
  a.ring(INK,1.935,1.616,-.352,.021,.003,.7,0,0,192)
  a.ring(SATIN,1.627,1.582,-.453,.1,.007,1,0,0,192)
  for(let i=0;i<6;i++) {
    const t=(i+.5)*TAU/6
    const x=1.786*cos(t),y=1.786*sin(t)
    a.disc(INK,.06,-.523,.018,.003,.8,x,y,24)
    a.disc(STEEL,.053,-.526,.021,.004,.94,x,y,24)
    a.box(INK,x,y,-.527,.09,.012,.002,t*2.7)
  }
  return a.finish(mat,'Exhibition case back')
}

export function makeBezel(mat) {
  const a = new Assembly()
  a.add(lathe([
    [1.748,.221],[1.954,.221],[1.99,.239,1],[2.004,.266,1],[2,.29,1],
    [1.987,.309],[1.969,.318],[1.969,.334],[1.956,.354,1],
    [1.912,.402,1],[1.863,.445,1],[1.824,.469,1],[1.793,.48,1],
    [1.752,.481],[1.735,.469],[1.73,.432],[1.732,.316],
    [1.748,.221]
  ],256),GOLD)
  a.ring(INK,1.971,1.964,.316,.009,.003,.9,0,0,256)
  a.add(lathe([[1.727,.441],[1.716,.422],[1.688,.239],[1.681,.221]],224),SATIN,.71)
  a.ring(GOLD,1.735,1.689,.226,.02,.007,1.17,0,0,224)
  return a.finish(mat,'Polished stepped bezel')
}

export function makeGlass(mat,back=false) {
  const a=new Assembly()
  const profile = back ? [[1.62,-.428],[0,-.447]] : [
    [1.747,.458],[1.751,.49,1],[1.739,.51,1],[1.714,.523,1],[1.52,.538,1],[1.1,.552,1],[.7,.562,1],[.3,.569,1],[0,.57]
  ]
  a.add(lathe(profile,192),STEEL)
  return a.finish(mat,back?'Back crystal':'Domed sapphire')
}

function indexGeometry(width, length, z, depth) {
  const w = width/2,l=length/2
  const prism = new T.BufferGeometry()
  const A=[-w*.56,-l,z],B=[w*.56,-l,z],C=[w,l,z],D=[-w,l,z],E=[0,-l+.035,z+depth],F=[0,l-.023,z+depth]
  prism.setAttribute('position',new T.Float32BufferAttribute([A,B,E,B,C,F,F,E,B,C,D,F,D,A,E,E,F,D].flat(),3))
  prism.computeVertexNormals()
  return prism
}

export function makeDial(mat) {
  const a = new Assembly()
  const circle=new T.Shape()
  circle.absarc(0,0,1.737,0,TAU,false)
  hole(circle,0,balanceY,.465)
  hole(circle,0,0,.05)
  a.add(cut(circle,.136,.061,.002,96),COAL)
  const ink = new T.ShapeGeometry(circle,96).translate(0,0,.19775)
  a.add(ink,DIAL)
  a.ring(GOLD,1.185,1.177,.197,.004,.001,.98,0,0,192)
  a.ring(SATIN,1.174,1.168,.197,.004,.001,.5,0,0,192)
  a.ring(GOLD,1.528,1.519,.197,.008,.002,.98,0,0,192)
  for(let i=0;i<12;i++) {
    if (i===6) continue
    const t = -i*PI/6
    const count = i===0?2:1
    for(let j=0;j<count;j++) {
      const u = i===0 ? .056*(2*j-1) : 0
      const x = u*cos(t)-1.358*sin(t)
      const y = u*sin(t)+1.358*cos(t)
      const w= i%3===0&&i!==0?.109:.084
      const h= i%3===0?.348:.317
      a.box(SATIN,x,y,.216,w*.89,h*.986,.031,t,1.1)
      a.add(indexGeometry(w,h,.227,.037),GOLD,1.29,x,y,t)
    }
  }
  a.ring(GOLD,.57,.548,.197,.014,.004,1.2,0,balanceY,128)
  a.ring(GOLD,.488,.46,.151,.062,.006,1,0,balanceY,128)
  a.ring(INK,.463,.454,.138,.059,.002,.7,0,balanceY,128)
  return a.finish(mat,'Guilloché dial & applied hour indices')
}

export function makeHand(mat, hour) {
  const a=new Assembly()
  const z = hour?.301:.362
  const l = hour?1.054:1.477
  const w = hour?.079:.053
  const s = shape([[-w*.52,-.179],[-w,.164],[0,l],[w,.164],[w*.52,-.179]])
  a.add(cut(s,z,.025,.006),GOLD,1.02)
  a.add(cut(shape([[0,-.172],[-w+.002,.164],[0,l-.017]]),z+.025,.004),SATIN,1.26)
  a.add(cut(shape([[0,-.172],[w-.002,.164],[0,l-.017]]),z+.025,.004),GOLD,.82)
  const strip = shape([[-w*.4,.186],[0,.826*l],[w*.4,.186]])
  a.add(cut(strip,z+.03,.002),COAL,.33)
  a.disc(GOLD,hour?.121:.103,z-.007,.044,.012,1.2)
  if(!hour) {
    a.ring(GOLD,.084,.047,z+.035,.028,.006,1.24)
    a.disc(INK,.061,z+.037,.019,.003)
    a.disc(STEEL,.039,z+.052,.016,.006,.92)
  }
  return a.finish(mat,hour?'Hour hand':'Minute hand')
}
