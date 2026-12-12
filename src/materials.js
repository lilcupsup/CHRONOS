import * as T from 'three'
import { dialTexture, bridgeTexture, leatherTexture } from './textures.js'

const vertexShader = /* glsl */ `
  attribute vec2 finish;
  uniform mat4 lightProjection;
  varying vec3 shadowCoord;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vLocal;
  varying vec2 vFinish;
  void main() {
    vLocal = position;
    vNormal = normalMatrix * normal;
    vFinish = finish;
    vec4 view = modelViewMatrix * vec4(position,1.);
    shadowCoord = (lightProjection * modelMatrix * vec4(position,1.)).xyz*.5+.5;
    vPosition = view.xyz;
    gl_Position = projectionMatrix * view;
  }
`

const fragmentShader = /* glsl */ `
  varying vec3 shadowCoord;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vLocal;
  varying vec2 vFinish;
  uniform sampler2D face;
  uniform sampler2D leather;
  uniform sampler2D engravings;
  uniform vec3 alloy;
  uniform vec3 orientation;
  uniform float separate;
  uniform float lightAngle;
  uniform float exposure;
  uniform sampler2D shadow;
  uniform float shadowPower;

  float hash(vec2 p) {
    vec3 p3 = fract(p.xyx * .1031);
    p3 += dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float panel(float d, float a, float b, float f) {
    return smoothstep(a-f,a+f,d)*(1.-smoothstep(b-f,b+f,d));
  }
  float occlusion(float noise, vec3 normal) {
    if (shadowPower<.01 || max(abs(shadowCoord.x-.5),abs(shadowCoord.y-.5))>.49) return 1.;
    vec2 v = vec2(cos(noise*6.28),sin(noise*6.28));
    float slope = 1.-abs(dot(normal,vec3(-.225,.396,.89)));
    float centerZ=shadowCoord.z-.000102-.00029*slope;
    float occluded=0.;
    for(int i=0;i<16;i++) {
      float radius = .00038+float(i)*.000375;
      vec2 uv = shadowCoord.xy + v*radius;
      float diff = (centerZ-texture2D(shadow,uv).r)*24.;
      occluded+=smoothstep(radius*(1.15+slope*4.),radius*(2.7+slope*12.),diff);
      v=mat2(-.73737,.67549,-.67549,-.73737)*v;
    }
    return 1.-occluded*.043*shadowPower;
  }

  // A virtual studio of long, narrow softboxes and black flags. The hard and
  // satin finishes share the same reflection field but differ in angular blur.
  float studio(vec3 r, float blur) {
    float x=r.x, y=r.y, z=r.z;
    float a = x*.87+y*.48;
    float b = y*.96-x*.28;
    float d = z-.23*x+.19*y;
    float l = .041 + .056*(y*.5+.5);
    l += smoothstep(.04,.87,y)*.32;
    l += smoothstep(.05,.95,z)*.12;
    l += panel(a,-.92,-.45,.022+blur)*(.17+.63*(1.-smoothstep(-.91,-.45,a)))*(.56+.44*z);
    l += panel(a,-.418,-.372,.012+blur*.35)*.71*smoothstep(-.5,.05,z);
    l += panel(b,.48,.87,.023+blur)*(.34+.63*(1.-smoothstep(.48,.89,b)));
    l += panel(b,.876,.91,.009+blur*.45)*.61;
    l += panel(y+.46*x,-.88,-.67,.02+blur)*(.44+.43*x);
    l += panel(y+.46*x,-.98,-.926,.01+blur*.35)*.48;
    l += panel(x-.31*y,.53,.89,.03+blur)*(.47+.18*y+.36*z);
    l += panel(x-.31*y,.916,.958,.01+blur*.32)*.92;
    l += panel(d,-.47,-.19,.035+blur)*(.28+.64*smoothstep(-.47,-.19,d));
    l += panel(d,-.67,-.6,.012+blur*.25)*.45;
    l += panel(z+.41*x,.65,.85,.023+blur)*.28;
    l += 1.24*pow(max(0.,dot(r,normalize(vec3(-.85,.51,.23)))),45.);
    l += .77*pow(max(0.,dot(r,normalize(vec3(.61,-.48,.31)))),24.);
    return max(.022,l*.81-.051);
  }
  vec3 metal(float l,vec3 tint) {
    l = max(l,0.);
    vec3 color = vec3(l)*tint;
    color += (1.-tint)*max(0.,l-.87)*1.15;
    return mix(color,1.-.2*exp(-max(color-.80,0.)*5.),step(.80,color));
  }

  vec3 dial(vec2 p,vec3 norm,vec3 v,float grain,float r) {
    float a = atan(p.y,p.x);
    vec2 polar = p/max(r,.0001);
    vec2 axis = normalize(vec2(-.37,.73)+orientation.xy);
    float shine = abs(dot(axis,polar));
    float spec = pow(shine,8.)*.6+pow(shine,52.)*.4;
    float inner = 1.-smoothstep(1.17,1.178,r);
    float groove = r*535.;
    float pattern = sin(a*112. + r*17. + 1.8*cos(r*12.)) *
                    sin(a*112. - r*17. - 1.8*cos(r*12.));
    float moire = sin(a*157.+r*19.)*.32+cos(a*301.-r*27.)*.4;
    float diffuse = .071+.075*shine+.049*spec+.013*sin(groove) + grain*.039;
    diffuse += inner*(.041*pattern+.029*moire-.011 + .011*cos(a*62.+r*8.));
    diffuse -= smoothstep(1.515,1.523,r)*.036;
    diffuse *= .78+.27*smoothstep(-1.4,1.45,p.y-.5*p.x);
    float holeR = length(p-vec2(0.,-.824));
    diffuse *= .31+.69*smoothstep(.55,.563,holeR);
    vec3 ink = texture2D(face,p/4.+.5).rgb;
    vec3 base = diffuse*vec3(.96,.99,1.046)*(1.-ink.b*.97);
    base *= 1.-.88*smoothstep(1.58,1.76,r)*(1.-separate);
    vec3 foil=metal((.85+.19*spec+.15*sin(a*2.+.2))*1.14,alloy);
    if (p.y>.38&&p.y<1.04&&abs(p.x)<.64) {
      base *= .78+.22*smoothstep(.37,.62,max(abs(p.x),abs(p.y-.7)*1.43));
    }
    return mix(mix(base,foil,ink.r),vec3(.95,.92,.84),ink.g);
  }

  void main() {
    int f = int(vFinish.x+.5);
    vec3 p = vLocal;
    vec3 n = normalize(vNormal);
    vec3 v = -normalize(vPosition);
    if (!gl_FrontFacing) n = -n;
    vec3 ref = reflect(-v,n);
    float radius = length(p.xy);
    float grain = hash(gl_FragCoord.xy)-.5;
    float incidence=max(dot(n,v),0.);
    float rim = pow(1.-min(incidence,1.),3.);
    float rough = f==1||f==3||f==4||f==11||f==12||f==13 ? 1.:0.;
    float turn = lightAngle + grain*(.002+.019*rough);
    ref.xy = mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*ref.xy;
    float env = studio(ref,.023+rough*.143);
    float key = dot(n,normalize(vec3(-.56,.8,.48)));
    vec3 c;
    if (f==7) {
      c = dial(p.xy,n,v,grain,radius);
    } else if (f==8) {
      vec3 tex = texture2D(leather,p.xy*vec2(.527,.63)+.5).rgb;
      vec3 surface = normalize(n+vec3((tex.rg-.5)*.81,0.));
      float k = dot(surface,normalize(vec3(-.46,.72,.53)));
      float s = pow(max(0.,dot(surface,normalize(vec3(-.48,.55,.74)))),9.);
      float value = .023+.065*max(k,0.)+.168*s+.035*rim;
      value *= .14+1.07*tex.b;
      value += (.012+tex.b*.04)*grain;
      value *= mix(.31,1.,smoothstep(1.93,2.73,abs(p.y))+.38*separate);
      c = vec3(value)*vec3(1.02,.995,.963);
    } else if(f==9) {
      c = vec3(.29,.245,.19)*(.86+.48*key+.25*grain);
    } else if(f==5) {
      c = vec3(.018,.017,.016)+.03*env;
    } else if(f==6) {
      float glint = pow(max(0.,dot(ref,normalize(vec3(-.4,.38,.65)))),22.);
      c = mix(vec3(.16,.006,.03),vec3(.71,.04,.23),.43*env+rim*.42)+glint;
    } else if(f==10) {
      c = vec3(.025,.073,.15)*(.5+env*2.)+vec3(.4,.54,.63)*pow(max(env*.65,0.),7.);
    } else if(f==14) {
      float wave = p.x*4.+.42*p.y;
      float stripe = fract(wave);
      float tool = cos(length(vec2(stripe-.5,p.y+3.))*640.);
      float grey = .121+.028*key+.06*env+.047*grain+.011*tool;
      grey += .056*pow(stripe,1.6) + .019*cos(9.4*wave+orientation.y);
      grey -= .061*pow(abs(p.y),1.8);
      float letters=texture2D(engravings,p.xy/4.+.5).g;
      c=mix(vec3(.901,.947,1.)*grey,metal(.9+.13*sin(p.x*7.3),alloy),letters);
    } else {
      vec3 tint = alloy;
      float l = env;
      // The shallow radial and linear machining marks stay in object space.
      float angle=atan(p.y,p.x);
      float spec = pow(abs(dot(normalize(p.xy+.0001),normalize(vec2(-.78,.27)+orientation.xy))),6.);
      float brushed = grain*.073+.021*sin(877.*radius+grain*.6);
      if (f==1||f==3||f==11||f==12||f==13) {
        l = .239 + .32*env+.18*key+.25*spec+.091*sin(2.*angle+orientation.z*3.) + brushed;
      }
      if (f==2||f==3) tint = vec3(.93,.962,1.);
      if (f==4||f==12) {
        tint = vec3(.83,.88,.948);
        l = .025+.159*l+.038*key+grain*.038;
      }
      if(f==11) tint = vec3(1.045,.757,.41);
      if(f==12) {
        vec2 u = p.xy*7.;
        u.x+=.5*mod(floor(u.y),2.);
        vec2 dp = fract(u)-.5;
        float swirl = sin(atan(dp.y,dp.x)*2.+length(dp)*7.);
        l += .045*swirl + .023*cos(length(dp)*80.);
      }
      if(f==13) {
        vec3 text = texture2D(engravings,vec2(-p.x,p.y)/4.+.5).rgb;
        l *= 1.-text.r*.84;
      }
      if(f==0||f==2) {
        l += .033*grain;
        l += .07*pow(abs(sin(angle*2.-.7)),4.);
      }
      c = metal(l,tint);
    }
    float light=occlusion(grain,n);
    float flag = dot(vPosition.xy,vec2(-.6,.8));
    float falloff = .81+.17*smoothstep(-1.36,1.22,flag)+.052*sin(vPosition.x*3.+vPosition.y*3.7);
    float edge = smoothstep(1.39,2.5,radius);
    if(f==8) falloff*=.84;
    if(f==0||f==2||f==1||f==11) {
      falloff *= .87+.12*sin(vPosition.x*3.1+vPosition.y*2.36+1.92);
      falloff += .14*pow(max(0.,dot(ref,vec3(-.7,.69,.1))),18.);
      falloff+=max(0.,env-.72)*.28;
    }
    if(f!=7 && f!=8 && f!=9) c*=mix(.94,1.03,edge);
    c *= vFinish.y * exposure * mix(1.,falloff,.89) * light;
    gl_FragColor = vec4(c,1.);
  }
`

const crystalFragment = /* glsl */ `
  varying vec3 vPosition;
  varying vec3 vNormal;
  varying vec3 vLocal;
  uniform vec3 orientation;
  uniform float separate;
  void main() {
    vec3 v = -normalize(vPosition);
    vec3 n = normalize(vNormal);
    float f = pow(1.-abs(dot(n,v)),3.);
    float s = dot(vLocal.xy,normalize(vec2(-.64,.79)+orientation.xy*.39));
    s += dot(orientation.xy,vec2(.63,-.74))*.58;
    float reflectance = smoothstep(.23,1.92,s)*.128 + .009;
    reflectance += smoothstep(1.31,1.33,s)*.038;
    reflectance += smoothstep(1.529,1.56,s)*.08;
    reflectance += smoothstep(.64,1.92,-s)*.037;
    reflectance += f*.37+separate*.052;
    gl_FragColor=vec4(.779,.85,.94,reflectance);
  }
`

export const metals = [
  new T.Vector3(1.12,.827,.502),
  new T.Vector3(1.11,.689,.491),
  new T.Vector3(.941,.954,.984)
]

export function createMaterials() {
  const uniforms = {
    lightProjection:{value:new T.Matrix4()},shadow:{value:null},shadowPower:{value:1},
    face:{value:dialTexture()}, engravings:{value:bridgeTexture()}, leather:{value:leatherTexture()},
    alloy:{value:metals[0].clone()}, orientation:{value:new T.Vector3()},
    lightAngle:{value:0}, separate:{value:0}, exposure:{value:1}
  }
  const body = new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide})
  const glass = new T.ShaderMaterial({vertexShader,fragmentShader:crystalFragment,uniforms,
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
  return { body, glass, uniforms }
}
