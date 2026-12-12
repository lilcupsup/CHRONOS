import * as T from 'three'

export const TAU = Math.PI * 2
export const { sin, cos, PI } = Math
export const [GOLD, SATIN, STEEL, RHODIUM, COAL, INK, RUBY, DIAL, SKIN, THREAD, BLUE, BRASS, PLATE, ENGRAVED, BRIDGE] =
  Array.from({ length: 15 }, (_, i) => i)

// The lathe runs along the calibre's axis (Z). Each profile point specifies
// radius, height and whether the surface is tangent across that point.
export function lathe(profile, segments = 128) {
  const vertices = [], normals = [], indices = []
  const slopes = profile.slice(1).map(([r,z],i) => {
    const [r0,z0] = profile[i]
    return new T.Vector2(z-z0,r0-r).normalize()
  })
  let last = -1
  for (let j = 0; j < slopes.length; j++) {
    for (let side = 0; side < 2; side++) {
      const p = j + side
      const [r,z,smooth] = profile[p]
      if (!side && smooth && j !== 0) continue
      const n = smooth && slopes[p-1] && slopes[p] ?
        slopes[p-1].clone().add(slopes[p]).normalize() : slopes[j]
      const row = vertices.length / 3
      for (let s = 0; s < segments; s++) {
        const t = s * TAU / segments
        vertices.push(r*cos(t), r*sin(t), z)
        normals.push(n.x*cos(t), n.x*sin(t), n.y)
        if (side) {
          const k = (s+1) % segments
          indices.push(last+s,last+k,row+s, row+s,last+k,row+k)
        }
      }
      last = row
    }
  }
  return geometry(vertices, indices, normals)
}

export function geometry(pos, index, normals) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos,3))
  g.setIndex(index)
  if (normals) g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  else g.computeVertexNormals()
  return g
}

export function shape(points) {
  return new T.Shape(points.map(([x,y]) => new T.Vector2(x,y)))
}

export function hole(s, x, y, r) {
  const path = new T.Path()
  path.absarc(x,y,r,0,TAU,true)
  s.holes.push(path)
}

export function cut(s, z, thickness, bevel = 0, detail = 12) {
  const b = Math.min(bevel,thickness*.49)
  return new T.ExtrudeGeometry(s,{
    depth:thickness-2*b, curveSegments:detail, steps:1,
    bevelEnabled:b>0, bevelThickness:b, bevelSize:b, bevelSegments:1
  }).translate(0,0,z+b)
}

export function tube(path, r, segments, slices = 8) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p))),segments,r,slices)
}

export function ring(outer, inner, z, h, bevel, n = 96) {
  const b = Math.min(bevel,(outer-inner)*.45,h*.48)
  const l = z+h
  return lathe([
    [outer-b,z],[outer,z+b],[outer,l-b],[outer-b,l],
    [inner+b,l],[inner,l-b],[inner,z+b],[inner+b,z],[outer-b,z]
  ],n)
}

export function disc(r,z,h,b = .005,n = 48) {
  b = Math.min(b,h*.48,r*.45)
  return lathe([[0,z],[r-b,z],[r,z+b],[r,z+h-b],[r-b,z+h],[0,z+h]],n)
}

// Static components on each independently moving assembly share a draw call.
// Preserve the hard normals at machined edges and store the finish per vertex.
export class Assembly {
  constructor() { this.pieces = [] }
  add(g,type = GOLD,brightness = 1,x=0,y=0,angle=0) {
    if (angle) g.rotateZ(angle)
    if (x || y) g.translate(x,y,0)
    this.pieces.push({g,type,brightness})
    return this
  }
  ring(type,outer,inner,z,h,b = .005,br = 1,x=0,y=0,n=96) {
    return this.add(ring(outer,inner,z,h,b,n),type,br,x,y)
  }
  disc(type,r,z,h,b=.005,br=1,x=0,y=0,n=48) {
    return this.add(disc(r,z,h,b,n),type,br,x,y)
  }
  box(type,x,y,z,w,h,d,angle=0,br=1) {
    return this.add(new T.BoxGeometry(w,h,d).translate(0,0,z),type,br,x,y,angle)
  }
  finish(material, name) {
    const count = this.pieces.reduce((v,{g}) => v+g.attributes.position.count,0)
    const pos = new Float32Array(count*3), norm = new Float32Array(count*3)
    const surfaces = new Float32Array(count*2), index = []
    let offset = 0
    for (const {g,type,brightness} of this.pieces) {
      const size = g.attributes.position.count
      pos.set(g.attributes.position.array,offset*3)
      norm.set(g.attributes.normal.array,offset*3)
      for (let i = 0; i < size; i++) {
        surfaces[(offset+i)*2] = type
        surfaces[(offset+i)*2+1] = brightness
      }
      if (g.index) {
        const faces = g.index.array
        for (let i = 0; i < faces.length; i++) index.push(faces[i]+offset)
      } else for (let i = 0; i < size; i++) index.push(i+offset)
      offset += size
      g.dispose()
    }
    const merged = new T.BufferGeometry()
    merged.setAttribute('position',new T.BufferAttribute(pos,3))
    merged.setAttribute('normal',new T.BufferAttribute(norm,3))
    merged.setAttribute('finish',new T.BufferAttribute(surfaces,2))
    merged.setIndex(index)
    this.pieces.length = 0
    const mesh = new T.Mesh(merged,material)
    mesh.name = name
    return mesh
  }
}
