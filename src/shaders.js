// Colours are authored in sRGB. The preview uses an illustrative daylight model.
const cameraGLSL=`
uniform mat3 basis;
uniform vec3 eye;
uniform vec2 scale;
uniform bool perspective;
uniform int lightMode;
uniform float passIndex,lensShift;
const float nearZ=.035,farZ=60.;
`;
const sunGLSL=`
uniform bool overhead,fromArea,bedroomSun;
// The west rooms receive low afternoon sun. The angled bedroom facade
// uses its own daylight direction so the opening illuminates the room.
vec2 slope(){
 return bedroomSun?vec2(.33,2.14):vec2(2.55,-.656);
}
uniform vec3 emitter,emitAxis;
vec4 areaSpace(vec3 p){
  vec3 d=p-emitter;
  float w=dot(d,emitAxis);
  vec3 up=abs(emitAxis.y)>.9?vec3(0,0,1):vec3(0,1,0);
  return vec4(.46*dot(d,cross(emitAxis,up)),.46*dot(d,up),1.005*w-.0702,w);
}
vec3 sunSpace(vec3 p){
  if(overhead)return vec3((p.xz-vec2(4.,4.5))/5.,.86-p.y*.68);
  return vec3((p.xz+slope()*p.y-vec2(6.6,4.6))/vec2(7.8,6.7),.86-p.y*.68);
}
`;
const shadowFS=`#version 300 es
precision highp float;
void main(){}
`;
const meshVS=`#version 300 es
precision highp float;
${cameraGLSL}
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
uniform float cut;
uniform float shrink, elevate;
uniform vec2 subpixel;
uniform vec2 translation, rotation;
uniform vec3 resizeMesh;
uniform bool depthOnly;
${sunGLSL}
out vec3 rawPoint;
out vec3 position;
out vec3 n;
void main(){
  mat2 rot=mat2(rotation.x,rotation.y,-rotation.y,rotation.x);
  position=pos*resizeMesh;
  rawPoint=position;
  position.xz=rot*position.xz+translation;
  position.y=min(position.y*shrink+elevate,cut);
  n=normal/resizeMesh;
  n.xz=rot*n.xz;
  if(depthOnly){gl_Position=fromArea?areaSpace(position):vec4(sunSpace(position),1.);return;}
  vec3 q=(position-eye)*basis;
  float w=perspective?q.z:1.;
  float z=perspective?((farZ+nearZ)*q.z-2.*nearZ*farZ)/(farZ-nearZ):(2.*q.z-farZ-nearZ)/(farZ-nearZ);
  gl_Position=vec4(q.xy*scale+(subpixel+vec2(0.,lensShift))*w,z,w);
}`;
// A distant row of houses behind the trees. Use angular coordinates so the
// same view lines up in the glass, in reflections and on the light probes.
const exteriorGLSL=`
vec3 exterior(vec3 p,vec3 d,float lod){
 bool west=p.x<1.;
 float offset=west?p.z-(p.z>6.?7.665:3.755):p.x-5.;
 float pan=west?atan(-d.z,max(.001,-d.x)):atan(d.x,max(.001,-d.z));
 vec2 uv=vec2((west?.55:.43)+pan*.233+(west?-.021:.021)*offset,
              .47-.49*asin(clamp(d.y,-1.,1.))-.044*(p.y-1.35));
 vec3 scene=textureLod(garden,clamp(uv,.005,.995),lod).rgb;
 // The bedroom has a translucent privacy pane below the meeting rail.
 if(!west&&p.y<1.459)scene=mix(textureLod(garden,uv,6.).rgb,vec3(.915,.933,.94),.84);
 return scene;
}
`;
const meshFS=`#version 300 es
precision highp float;
in vec3 position;
in vec3 rawPoint;
uniform highp sampler2DShadow lightDepth, floorDepth, areaDepth;
uniform highp sampler2D garden,surfaces;
${exteriorGLSL}
uniform vec2 rotation;
uniform float pick;
uniform highp sampler2D silver;
uniform bool reflecting,hasMirror;
uniform float mirrorX;
uniform vec2 mirrorPixel;
uniform vec3 halo;
uniform vec4 lamps;
uniform bool clipping;
uniform vec4 clipBox,clipHole;
${cameraGLSL}
${sunGLSL}
float sunlight(vec3 p,vec3 normal){
 vec3 uv=sunSpace(p+.009*normal)*.5+.5;
 float sum=0.;
 for(int i=0;i<12;i++){
    float t=float(i)*2.39996+passIndex*1.73;
    vec2 v=vec2(cos(t),sin(t))*sqrt((float(i)+.5)/12.);
    sum+=texture(lightDepth,vec3(uv.xy+v*.00142,uv.z-.0025));
 }
 return sum/12.;
}
in vec3 n;
uniform vec3 tint;
uniform float cut;
uniform int kind;
uniform bool plan;
layout(location=0) out vec4 colour;
layout(location=1) out vec4 orientation;
// G-buffer for the path-traced HD view: linear albedo, world normal and position.
layout(location=2) out vec4 place;
uniform bool gbuffer;
uniform vec2 surfaceParams;
// Photo-scanned finishes (Poly Haven, CC0). Layers: oak, ash, linen, woven upholstery.
// Colour in rgb, relief in alpha; roughness in its own array. The floor has a 2K oak.
uniform highp sampler2D floorOak;
uniform highp sampler2DArray pbr,pbrRough;
uniform int finish;
float lumOf(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// The light grid baked for the HD view: light from the windows, the lamps and the
// room's surfaces at probes about 20 cm apart, with how far each probe sees along
// each axis. The views add the sun from their own shadow maps.
uniform bool probeLight;
uniform highp sampler2D probeR,probeG,probeB,probeVis0,probeVis1;
uniform vec3 gridLo,gridStep,sunColour,rasterBalance;
uniform ivec3 gridN;
uniform float rasterExposure;
// Returns irradiance, and in w how much of it comes from probes that see the point.
// Direction changes brightness only: colour follows each probe's average, so light
// arriving from one side cannot split into coloured fringes.
vec4 probeIrradiance(vec3 p,vec3 n){
 vec3 q=p+n*.07,g=(q-gridLo)/gridStep-.5;
 ivec3 b=ivec3(floor(g));vec3 f=g-vec3(b);
 vec3 sum=vec3(0);float ws=0.,sure=0.;
 for(int i=0;i<8;i++){
   ivec3 o=ivec3(i&1,(i>>1)&1,i>>2),c=clamp(b+o,ivec3(0),gridN-1);
   ivec2 t=ivec2(c.x,c.y+gridN.y*c.z);
   vec4 v1=texelFetch(probeVis1,t,0);
   if(v1.z<.5)continue;
   vec4 v0=texelFetch(probeVis0,t,0);
   vec3 e=q-(gridLo+(vec3(c)+.5)*gridStep),w3=mix(1.-f,f,vec3(o));
   bool seen=e.x>-v0.x-.03&&e.x<v0.y+.03&&e.y>-v1.x-.03&&e.y<v1.y+.03&&e.z>-v0.z-.03&&e.z<v0.w+.03;
   float front=.5-.5*dot(e,n)/max(length(e),1e-4);
   float w=(w3.x*w3.y*w3.z+1e-4)*(seen?1.:.01)*(front*front+.02);
   vec4 r=texelFetch(probeR,t,0),gg=texelFetch(probeG,t,0),bb=texelFetch(probeB,t,0);
   vec3 m0=vec3(r.x,gg.x,bb.x);
   float l0=lumOf(m0),l=max(0.,l0+2.*dot(.2126*r.yzw+.7152*gg.yzw+.0722*bb.yzw,n));
   // Eyes adapt to each room: tint from the garden or a lamp shows at 70% strength.
   sum+=mix(m0/max(l0,1e-6),vec3(1),.3)*l*w;ws+=w;
   if(seen)sure+=w3.x*w3.y*w3.z;
 }
 return vec4(ws>0.?3.14159265*sum/ws:vec3(0),sure);
}
// AgX base curve (Troy Sobotka), polynomial fit, as in the HD view.
vec3 agx(vec3 v){
 const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
 const mat3 mi=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 const float lo=-12.47393,hi=4.026069;
 v=clamp((log2(max(m*v,vec3(1e-10)))-lo)/(hi-lo),0.,1.);
 vec3 x2=v*v,x4=x2*x2;
 v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
 float y=lumOf(v);
 v=pow(max(v,vec3(0)),vec3(1.1));
 v=y+1.18*(v-y);
 return clamp(mi*v,0.,1.);
}
float hash(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 a=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float seam(vec2 uv,float w){
 vec2 a=abs(fract(uv+.5)-.5);vec2 b=smoothstep(vec2(0),max(fwidth(uv),vec2(w)),a);
 return 1.-min(b.x,b.y);
}

// The four neutral material swatches are packed in one offline atlas. Use
// derivatives from the unfolded coordinates for continuous filtering at repeats.
float swatch(vec2 uv,vec2 quadrant,float reference){
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 vec2 folded=1.-abs(mod(uv,2.)-1.);
 vec2 at=.5*quadrant+.021+.458*folded;
 float f=max(length(dx),length(dy));
 float value=dot(textureGrad(surfaces,at,.35*dx,.35*dy).rgb,vec3(.24,.64,.12));
 return (value-reference)*(1.-smoothstep(.045,.14,f));
}
// Recover small relief in metres from the material height using the local
// screen-space surface gradient. The geometry still controls the silhouette.
vec3 relief(vec3 p,vec3 n,float height){
 vec3 a=dFdx(p),b=dFdy(p),u=cross(b,n),v=cross(n,a);
 float det=dot(a,u);
 vec3 g=sign(det)*(dFdx(height)*u+dFdy(height)*v)/max(abs(det),1e-10);
 return normalize(n-g*min(1.,.31/max(length(g),.001)));
}
// A second, downward-looking depth map anchors even objects whose bases are hidden.
float floorShadow(vec3 p){
 vec2 uv=(p.xz-vec2(4.,4.5))*.10+.5;
 float sum=0.;
 float ref=.93-(p.y+.026)*.34;
 float spin=passIndex*2.4;
 for(int i=0;i<16;i++){
   float t=(float(i)+.5)/16.;
   float angle=float(i)*2.4+spin;
   vec2 at=uv+(.0004+.028*t*t*t)*vec2(cos(angle),sin(angle));
   sum+=texture(floorDepth,vec3(at,ref));
 }
 return sum/16.;
}
// Project the west-facing sash windows and the angled bedroom opening into the room.
float spanMask(float p,float a,float b,float feather){
 return smoothstep(a-feather,a+feather,p)*(1.-smoothstep(b-feather,b+feather,p));
}
float opening(vec2 hit,float start,float width,float sill,float penumbra){
 float edge=spanMask(hit.x,start+.05,start+width-.05,penumbra)
           *spanMask(hit.y,sill+.05,2.045,penumbra);
 float bar=abs(hit.y-mix(sill,2.095,.56));
 if(width!=1.74)bar=min(bar,abs(hit.x-start-width*.5));
 return edge*mix(.09,1.,smoothstep(.008,.039+penumbra,bar));
}
float sunPatch(vec3 p){
 vec2 travel=slope();
 float y=p.x/travel.x;
 vec2 west=vec2(p.z-y*travel.y,p.y+y);
 float lounge=opening(west,2.47,2.57,.70,.011+.014*y);
 float study=opening(west,6.92,1.49,1.06,.012+.015*y);
 float front=(p.z-.235*p.x)/(travel.y-.235*travel.x);
 vec2 bed=vec2(p.x-front*travel.x,p.y+front);
 float sun=clamp(lounge+study+(front>0.?opening(bed,4.13,1.74,.65,.012+.016*front):0.),0.,1.);
 // Filtered leaf shadows. Evaluation on the plane of the opening keeps
 // the pattern continuous from the upholstery onto the boards behind it.
 vec2 q=west*vec2(4.9,6.2)+.41;
 float branch=noise(q)+.51*noise(2.77*q)+.26*noise(5.8*q);
 float leaves=smoothstep(.59,1.04,branch);
 return sun*(.12+.88*leaves);
}
float areaLight(vec3 p,vec3 N,vec3 pos,float scale){
 vec3 to=pos-p;
 float l2=dot(to,to);
 return (.18+.82*max(0.,dot(N,to*inversesqrt(l2+.02))))*scale/(scale+l2);
}
// Soft window reflections, including mullions, in the reflected viewing direction.
float windowShine(vec3 p,vec3 ray,float blur){
 float t=-p.x/min(-.01,ray.x);
 vec2 hit=p.zy+ray.zy*t;
 float f=blur*(1.+.28*max(0.,t));
 float v=max(opening(hit,2.47,2.57,.70,f),opening(hit,6.92,1.49,1.06,f));
 float z=(.235*p.x-p.z)/min(-.01,ray.z-.235*ray.x);
 return max(v*smoothstep(.02,.35,-ray.x),opening(p.xy+ray.xy*z,4.13,1.74,.65,blur*(1.+.25*max(0.,z)))*smoothstep(.0,.4,.235*ray.x-ray.z));
}
// One point on the area source per subsample. Reproject into its own depth map.
float areaVisibility(vec3 p,vec3 N){
 vec4 q=areaSpace(p+.008*N);
 if(q.w<=.035)return 1.;
 vec3 tc=q.xyz/q.w*.5+.5;
 float edge=max(abs(tc.x-.5),abs(tc.y-.5));
 if(edge>.5)return 1.;
 float bias=.000045/max(.2,q.w);
 float visible=0.;
 for(int j=0;j<6;j++){
   float theta=float(j)*1.0472+passIndex*2.4;
   visible+=texture(areaDepth,vec3(tc.xy+.0017*vec2(cos(theta),sin(theta)),tc.z-bias));
 }
 return mix(visible/6.,1.,smoothstep(.41,.5,edge));
}
// Illustrative garden, projected by viewing direction and the physical sash position.
vec3 windowSky(vec3 p,vec3 V){
 vec3 scene=exterior(p,-V,.65);
 float mist=smoothstep(.12,.85,1.-abs(dot(normalize(n),V)));
 if(lightMode==2)return vec3(.048,.082,.135)+scene*vec3(.16,.198,.265)+.09*mist;
 vec3 lit=scene*vec3(.97,.956,.935)+vec3(.096,.103,.122);
 return mix(lit,vec3(.953,.978,.99),(lightMode==1?.45:.176)+mist*.23);
}
void main(){
 vec3 p=position,N=normalize(n),C=tint;
 if(reflecting&&p.x<mirrorX+.002)discard;
 if(clipping){
   // Room studio: keep one room. Faces seen from inside a cut solid read as poché.
   if(p.x<clipBox.x||p.x>clipBox.z||p.z<clipBox.y||p.z>clipBox.w)discard;
   if(p.x>clipHole.x&&p.x<clipHole.z&&p.z>clipHole.y&&p.z<clipHole.w)discard;
   if(!gl_FrontFacing&&kind!=15&&kind!=24){
     colour=vec4(.475,.456,.409,1.);
     orientation=vec4((-N*basis)*.5+.5,pick);return;
   }
 }
 // Piece-local texture coordinates rotate with a replacement or moved item.
 vec3 localN=N;
 localN.xz=mat2(rotation.x,-rotation.y,rotation.y,rotation.x)*N.xz;
 vec3 an=abs(localN);
 vec2 st=an.y>max(an.x,an.z)?rawPoint.xz:vec2(an.x>an.z?rawPoint.z:rawPoint.x,rawPoint.y);
 float speck=hash(gl_FragCoord.xy)-.5;
 float height=0.,roughMod=1.;
 if(kind==2||kind==10&&finish>0){
   // Boards about 18 cm wide and 1.8 m long. Each shows its own part of the scanned
   // veneer, so neighbouring boards differ in figure and tone, grain along the board.
   vec2 board=st*vec2(5.45,.56);
   vec2 plank=board+vec2(0.,hash(vec2(floor(board.x),5.3)));
   float id=hash(floor(plank)),id2=hash(floor(plank)+7.13);
   float layer=float(finish-1);
   // Lay veneer along horizontal boards and up the uprights.
   float cutDepth=an.y>max(an.x,an.z)?rawPoint.y:an.x>an.z?rawPoint.x:rawPoint.z;
   vec2 veneer=an.y>max(an.x,an.z)?st.yx:st;
   vec2 uv=kind==2?st/1.83+vec2(3.7*id,5.3*id2):veneer/(finish==2?.91:1.19)+cutDepth*vec2(.41,.27);
   uv.x+=.004*noise(st*vec2(4.,1.3));
   vec4 w=kind==2?texture(floorOak,uv):texture(pbr,vec3(uv,layer));
   vec3 mean=kind==2?textureLod(floorOak,vec2(.5),11.).rgb:textureLod(pbr,vec3(.5,.5,layer),10.).rgb;
   C*=mix(vec3(1),w.rgb/max(mean,vec3(.03)),kind==2?.62:.78);
   // Fade the relief once grain lines are smaller than a pixel, so it cannot shimmer.
   float fp=max(length(dFdx(uv)),length(dFdy(uv)));
   height=.0011*(w.a-.5)*(1.-smoothstep(.0015,.006,fp));
   float r=texture(pbrRough,vec3(uv,kind==2?0.:layer)).r,rm=textureLod(pbrRough,vec3(.5,.5,kind==2?0.:layer),9.).r;
   roughMod=clamp(r/max(rm,.05),.6,1.5);
   if(kind==2){
     float joint=seam(plank,.005);
     C*=vec3(1.023,.952,.865)*(.95+.114*id-.2*joint);
     height-=.0008*joint;
   }
 }else if(kind==10){
   vec2 board=st*vec2(5.45,.56);
   vec2 plank=board+vec2(0.,hash(vec2(floor(board.x),5.3)));
   float id=hash(floor(plank));
   vec2 grain=st*vec2(2.05,.88)+vec2(.314,.639);
   if(kind==2)grain+=vec2(2.4,3.6)*id;
   grain.x+=.027*noise(st*vec2(4.,1.3));
   float oak=swatch(grain,vec2(0),.612);
   float fibre=swatch(grain*vec2(2.7,2.1)+.4,vec2(0),.612);
   float pores=noise(grain*vec2(90.,7.))-.5;
   C*=1.+1.24*oak+.54*fibre+.034*pores;
   height=.00185*oak+.00075*fibre;
   if(kind==2){
     float joint=seam(plank,.005);
     C*=vec3(1.023,.952,.865)*(.95+.114*id-.122*joint);
     height-=.00055*joint;
   }
 }else if(kind==4||kind==7){
   vec2 xy=st/(kind==4?vec2(.6,.3):vec2(.215,.099));
   float joint=seam(xy,kind==7?.023:.014);
   float pattern=swatch(st*1.4+.5*hash(floor(xy)),vec2(1),.79);
   C+=pattern*.91+.053*(hash(floor(xy))-.5);
   C=mix(C,vec3(.89,.86,.81),.96*joint);
   height=.0006*pattern-joint*.00145;
 }else if(kind==25||kind==26){
   // The two rugs use different knots and repeat sizes. The pattern lives in
   // raw mesh space, so it stays on the weave when a rug is moved or rotated.
   float pile=swatch(st*4.13+.06*noise(st*5.),vec2(0,1),.633);
   vec2 q=st+.004*vec2(noise(st*103.),noise(st.yx*67.));
   float dye=0.;
   if(kind==25){
     vec2 edge=vec2(.85,1.05)-abs(q-vec2(1.407,4.187));
     float t=min(edge.x,edge.y);
     vec2 f=fract(q*vec2(4.,3.6))-.5;
     float r=length(f),a=atan(f.y,f.x+.00001);
     float petal=cos(8.*a+2.*sin(4.*a));
     float bud=1.-smoothstep(.024,.048,abs(r-.225-.09*petal));
     float vine=1.-smoothstep(.025,.055,abs(r-.485-.055*cos(4.*a)));
     float border=1.-smoothstep(.003,.007,min(abs(t-.019),abs(t-.137)));
     float band=1.-smoothstep(.011,.021,abs(t-.076-.026*sin(101.*(edge.x+edge.y))));
     float motif=t<.134?max(border,band):max(max(bud,vine),1.-smoothstep(.07,.09,r));
     float wear=noise(q*9.)*.62+noise(q*46.)*.38;
     dye=motif*(.055+.34*smoothstep(.28,.72,wear));
   }else{
     float ridge=abs(fract((q.x+q.y)*5.)-.5);
     float diamond=min(ridge,abs(fract((q.x-q.y)*5.)-.5));
     dye=.40*(1.-smoothstep(.011,.034,diamond));
   }
   C*=1.+pile-dye+.039*speck;
   height=.0036*pile-.001*dye;
 }else if(kind==29){
   // Dry brush and broken washes on the framed living room canvas.
   vec2 q=st-vec2(3.35,1.467);
   float tooth=noise(q*285.)-.5;
   vec2 drift=vec2(noise(q*7.),noise(q*11.+7.))-.5;
   q+=.076*drift+.032*(noise(q*49.)-.5)+.017*tooth;
   float wash=noise(q*13.)+.5*noise(q*53.);
   float bloom=length((q-vec2(-.24,.18))*vec2(.85,1.4));
   float rust=length((q-vec2(.22,-.28))*vec2(.75,1.5));
   C=mix(C,vec3(.48,.76,.65),smoothstep(.22,.45,.51-bloom+.18*(wash-.75))*.76);
   C=mix(C,vec3(.86,.38,.14),smoothstep(.07,.18,.29-rust+.16*(wash-.75))*.84);
   float h1=abs(q.y-.22-.09*sin(q.x*5.))+.49*max(0.,abs(q.x-.05)-.32);
   float h2=abs(q.y+.21-.046*sin(q.x*18.))+.73*max(0.,abs(q.x+.231)-.174);
   float h3=abs(q.x+.213-.09*sin(q.y*10.))+.64*max(0.,abs(q.y)-.17);
   float pigment=min(min(h1,h2),h3)+.046*(wash-.81);
   C=mix(C,vec3(.82,.34,.125),smoothstep(.076,.11,.18-pigment)*smoothstep(.59,1.,wash));
   C=mix(C,mix(vec3(.025,.051,.086),vec3(.028,.28,.43),wash*.66),1.-smoothstep(.031,.081,pigment));
   C*=.98+.115*tooth+.037*wash;
   height=.0006*tooth;
 }else if(kind==28){
   // Open knitted chair backs. Resolve sub-pixel gaps across the HD samples.
   vec2 cell=rawPoint.xy*vec2(202.,289.);
   float thread=max(abs(fract(cell.x)-.5),abs(fract(cell.y+.21*sin(3.14159*cell.x))-.5));
   float blend=smoothstep(.28,.76,max(fwidth(cell.x),fwidth(cell.y)));
   float coverage=mix(smoothstep(.296,.355,thread),.59,blend);
   if(hash(gl_FragCoord.xy+vec2(71.,23.)*passIndex)>coverage)discard;
   C*=.85+.31*thread;
 }else if(kind==11||kind==12||kind==17){
   float fold=noise(st*vec2(22.,8.)+.48*noise(st*10.))-.5;
   if(kind!=12&&finish>=3){
     // Scanned linen or upholstery weave at its true scale (about 27 cm a repeat).
     float layer=float(finish-1);
     vec2 uv=st/(finish==3?.271:.268)+.006*fold;
     vec4 w=texture(pbr,vec3(uv,layer));
     vec3 mean=textureLod(pbr,vec3(.5,.5,layer),10.).rgb;
     // Slubs and soft creases: the same scan at about 1.5 m a repeat, visible from across a room.
     // Blurred well past the threads, so only the uneven slubs remain at the larger scale.
     vec4 big=textureLod(pbr,vec3(uv*.18+.37,layer),4.);
     float slub=lumOf(big.rgb)/max(lumOf(mean),.03)-1.;
     C*=(1.+(lumOf(w.rgb)/max(lumOf(mean),.03)-1.)*(finish==3?.88:1.07))*(1.+.043*fold)*(1.+(finish==3?.39:.34)*slub);
     // Threads finer than a pixel: keep their colour, drop their relief, or it turns to moire.
     float fp=max(length(dFdx(uv)),length(dFdy(uv)));
     height=(finish==3?.0006:.001)*(w.a-.5)*(1.-smoothstep(.0007,.0024,fp))+.0016*(big.a-.5);
     roughMod=clamp(texture(pbrRough,vec3(uv,layer)).r/max(textureLod(pbrRough,vec3(.5,.5,layer),9.).r,.05),.7,1.3);
   }else{
     float cloth=swatch(st*vec2(6.25,6.45)+.017*fold,vec2(1,0),.572);
     float slub=swatch(st*vec2(3.9,3.6)+.03*fold,vec2(1,0),.572);
     C*=1.+.73*cloth+.21*slub+.034*fold;
     height=.00092*cloth+.00046*slub;
   }
   if(kind==12){
     float tuft=swatch(st*4.13+.067*noise(st*5.),vec2(0,1),.633);
     C*=1.+tuft+.042*(noise(st*vec2(150.,12.))-.5);
     height=.0036*tuft;
   }
   if(kind==17){
     float band=cos(160.*rawPoint.x+fold*.24);
     C*=.834+.158*smoothstep(-.15,.15,band);
   }
 }else if(kind==18||kind==19||kind==20){
   vec2 tile=st/(kind==19?vec2(.072,.26):kind==18?vec2(.61,.305):vec2(.3,.30));
   float material=swatch(st*1.46+.135*hash(floor(tile)),vec2(1),.79);
   float mottle=noise(st*3.+.22*noise(st*13.));
   C+=material*.94;
   height=.0012*material-.0014*seam(tile,.009);
   float tileShade=hash(floor(tile))-.5;
   C+=(mottle-.5)*.058+speck*.018+.022*(noise(st*62.)-.5);
   if(kind==19){
     C+=.076*tileShade+.021*(noise(st*vec2(60.,12.))-.5);
     C=mix(C,vec3(.87,.85,.77),.5*seam(tile,.015));
   }else{
     C+=.022*tileShade+.014*noise(st*vec2(7.,46.));
     C=mix(C,vec3(.59,.55,.48),.45*seam(tile,.006));
   }
 }else if(kind==23){
   float blush=noise(st*80.)-.5;
   C+=vec3(.17,.095,.022)*blush+vec3(.028,.017,.003)*speck;
 }else if(kind==6){
   float stone=swatch(st*1.34,vec2(1),.79);
   C+=stone*.74+.014*speck;
   height=.00052*stone;
 }else if(kind==1||kind==5){
   float plaster=swatch(st*2.48+.1,vec2(1),.79);
   C+=.009*speck+.014*(noise(st*4.)-.5)+(kind==1?.25:.085)*plaster;
   height=kind==1?.0013*plaster:.00024*plaster;
 }
 if(perspective)N=relief(p,N,height);
 vec3 V=perspective?normalize(eye-p):-basis[2];
 vec3 R=reflect(-V,N);
 bool night=lightMode==2&&!plan;
 bool soft=lightMode==1&&!plan;
 bool bathZone=p.x>2.586&&p.x<4.317&&p.z>7.33&&p.z<9.161;
 bool office=p.z>6.21&&p.x<2.52;
 bool mainBed=p.x>3.55&&p.z<6.21;
 bool hall=p.z>6.21&&p.x>2.52&&!bathZone;
 if(gbuffer){
   // Flag 1: glazing, the tracer looks outside. Flag 2: a lit bulb, radiance in rgb.
   vec3 albedo=C*C;
   float flag=kind==3?1.:kind==24?3.:kind==15?4.:0.;
   if(kind==11||kind==17){
     // Grazing fibres catch a broad, lightly tinted sheen over the weave.
     float rim=pow(1.-abs(dot(N,V)),3.);
     albedo+=rim*(.058+.17*albedo);
   }
   if(kind==13){
     float on=office?lamps.z:mainBed||hall||bathZone||p.y<1.55?1.:p.z>3.?lamps.x:lamps.y;
     if(on>.5){albedo=vec3(1.,.74,.425)*(soft?14.:9.);flag=2.;}
     else albedo=vec3(.8);
   }
   if(kind==14||kind==21)albedo=vec3(.9,.91,.92);
   if(dot(N,V)<0.&&flag<.5)N=-N;
   colour=vec4(albedo,flag);
   orientation=vec4(N,min(1.,surfaceParams.y*roughMod));
   place=vec4(p,surfaceParams.x);
   return;
 }
 vec3 aperture=office?vec3(-.22,1.82,7.665):mainBed?vec3(5.,1.72,1.04):vec3(-.24,1.68,3.755);
 vec3 key=normalize(vec3(-slope().x,1.,-slope().y));
 float diffuse=max(0.,dot(N,key));
 float facing=dot(N,normalize(aperture-p));
 float day=hall?.09:areaLight(p,N,aperture,4.2)+.15*max(0.,facing);
 float visibility=plan?1.:sunlight(p,N);
 float patchLight=soft||night||plan?0.:sunPatch(p)*visibility;
 float top=max(0.,N.y);
 float rise=smoothstep(0.,2.36,p.y);
 float roomGlow=areaLight(p,N,vec3(1.69,2.14,4.503),1.72)*lamps.x+
                areaLight(p,N,vec3(1.72,2.14,1.91),1.43)*lamps.y;
 if(office)roomGlow=areaLight(p,N,vec3(1.215,2.15,7.725),1.74)*lamps.z;
 if(mainBed)roomGlow=.56*areaLight(p,N,vec3(5.2,2.22,3.6),2.24)+
     lamps.w*(areaLight(p,N,vec3(6.36,1.72,3.535),.58)+areaLight(p,N,vec3(3.89,1.72,2.68),.58));
 if(hall)roomGlow=areaLight(p,N,vec3(4.65,2.28,6.78),2.94);
 // Work in approximate linear light. Sky fill, ground bounce and warm lamps have separate tints.
 vec3 base=C*C;
 vec3 bounce=mix(vec3(1.135,.898,.695),vec3(1.02,.969,.945),.56+.39*N.y);
 float floorFill=.16*max(0.,-N.y)*smoothstep(0.,1.,p.y);
 vec3 ambient=bounce*(.296+.068*rise+.118*top+floorFill);
 vec3 skylight=vec3(.965,.997,1.046)*day*(soft?1.15:1.08);
 vec3 direct=vec3(1.25,1.0,.751)*diffuse*patchLight*3.46;
 vec3 lamp=vec3(1.,.681,.386)*roomGlow;
 float vis=fromArea?areaVisibility(p,N):1.;
 if(fromArea){
   // Occluded faces retain indirect light from the room.
   float nearGlass=1.-smoothstep(.3,4.3,length(aperture-p));
   ambient*=.63+.27*vis+(night||hall||bathZone?.0:.215*nearGlass);
   if(!night&&!hall&&!bathZone){
     // Cool light along the sill and a warmer second bounce off the floor.
     ambient+=vec3(.055,.038,.017)*max(0.,.6-N.y)*nearGlass;
     direct*=1.16;
   }
   if(night||hall)lamp*=.42+.76*vis;
   else skylight*=.115+1.48*vis;
 }
 vec3 illum=ambient+skylight+direct+lamp*.44;
 if(night)illum=ambient*vec3(.4,.385,.47)+skylight*vec3(.14,.21,.36)+lamp*2.12;
 if(plan)illum=vec3(.72+.28*top);
 if(!perspective&&!plan)illum+=vec3(.085+.13*visibility*diffuse);
 if(!plan&&!perspective)illum*=.94+.06*visibility;
 // With the light grid baked, every view is lit like the HD image: the grid for light
 // from the windows, lamps and surfaces, and the shadow-mapped sun.
 bool baked=probeLight&&!plan;
 float gridMix=0.;
 if(baked){
   // Faces outside the rooms, such as wall tops and the outside of the flat, keep the
   // illustrative light and tone: no probe there sees them.
   vec4 grid=probeIrradiance(p,N);
   gridMix=smoothstep(.03,.3,grid.a);
   illum=mix(illum,(grid.rgb+sunColour*patchLight*diffuse)/3.14159265*rasterExposure,gridMix);
 }
 if(!plan&&top>.7&&p.y<.084){
   float occ=floorShadow(p);
   illum*=mix(.51,1.,occ);
 }
 // Grazing highlights and reflection shapes depend on finish and roughness.
 float grazing=pow(clamp(1.-dot(N,V),0.,1.),4.);
 float sheen=windowShine(p,R,kind==8||kind==9?.044:.24)*(night?.24:1.);
 vec3 spec=vec3(0.);
 if(kind==2||kind==10||kind==5||kind==6||kind==16||kind==22||kind==18||kind==19){
   float gloss=kind==5?.19:kind==2?.14:kind==10?.058:kind==16?.12:.18;
   float lobe=pow(max(0.,dot(R,key)),kind==2?23.:62.);
   spec+=(.18+grazing)*gloss*vec3(.82,.924,1.)*sheen;
   spec+=vec3(1.,.91,.76)*gloss*lobe*patchLight;
   if(kind==2)spec+=.021*top*day;
   if(kind==10){
     spec+=vec3(1.,.78,.51)*pow(max(0.,dot(R,key)),8.)*patchLight*.19;
     spec+=(.016+.195*grazing)*vec3(1.,.9,.76)*sheen;
   }
   if(kind==5)spec+=vec3(.95,.9,.75)*.045*roomGlow;
 }
 if(kind==11||kind==17)spec+=mix(base,vec3(.68),.29)*.34*grazing*(.42+day);
 if(kind==8)spec+=max(0.,.012*speck+.028*(noise(st*vec2(7.,540.))-.5));
 if(kind==23)spec+=vec3(.14,.145,.15)*sheen+.152*pow(max(0.,dot(R,key)),24.)+.03*grazing;
 if(kind==8||kind==9||kind==14||kind==27){
   float env=.11+.48*smoothstep(-.25,.55,R.y)+.27*pow(max(0.,dot(R,key)),21.)+
      .32*exp(-45.*abs(R.y-.015));
   if(kind==8){
     float reflectedRoom=.16+.82*smoothstep(-.08,.28,R.y)+.15*sin(R.y*8.);
     illum=illum*.24+env*.32+.56*reflectedRoom;
     spec+=sheen*mix(base,vec3(1.),.34)*.97+.28*pow(max(0.,R.y),22.);
     spec+=vec3(.29,.235,.159)*pow(max(0.,dot(R,key)),38.);
   }else if(kind==14)base=mix(vec3(.24,.29,.30),vec3(.91,.922,.93),env);
   else{
     vec3 sky=windowSky(p,-R);
     spec+=(.032+.22*sky*sky)*sheen+.022*env;
   }
 }
 spec*=clamp(1.7-.7*roughMod,.55,1.45);
 if(perspective){
    // Rectilinear fascias pick up a soft reflected band from the worktop.
    if(kind==5&&abs(N.y)<.12)illum+=vec3(1.,.85,.68)*.074*exp(-3.5*abs(p.y-1.09));
    if(kind==1&&N.y<-.9&&p.y>2.28&&!bathZone&&!baked){
      vec2 offset=office?p.xz-vec2(1.215,7.725):p.xz-(p.z>3.?vec2(1.69,4.503):vec2(1.72,1.91));
      float on=office?lamps.z:p.z>3.?lamps.x:lamps.y;
      if(!mainBed&&!hall&&on>.5){
        float pool=0.;
        for(int i=0;i<6;i++){
          float a=float(i)*1.04719755+.24;
          vec2 d=offset-.405*vec2(cos(a),sin(a));
          pool+=.036/(.044+dot(d,d));
        }
        illum+=vec3(1.,.623,.322)*pool*(night?.42:.108);
      }
    }
 }
 if(!plan&&!baked&&p.x<3.5&&p.y>.83&&p.y<1.65&&p.z<2.74){
    float strip=exp(-3.8*abs(p.z-.235*p.x-.29))*spanMask(p.x,.59,2.32,.16);
    illum+=vec3(1.,.78,.47)*strip*(night?1.33:.32)*smoothstep(.83,1.18,p.y)*(1.-smoothstep(1.28,1.57,p.y));
 }
 if(bathZone){
   vec3 L=normalize(vec3(3.64,2.38,7.84)-p);
   if(!baked){
     illum=vec3(.53+.16*top+.43*max(0.,dot(N,L))+.058*p.y)*(.925+.075*visibility);
     if(fromArea)illum*=.66+.39*vis;
     if(night)illum*=vec3(.94,.776,.585);
   }
   if(kind==19||kind==22||kind==8||kind==18){
     spec+=vec3(1.,.89,.724)*pow(max(0.,dot(normalize(L+V),N)),kind==22?42.:22.)*.42;
     if(kind==19)spec+=.024*pow(.5+.5*cos(st.x*87.3),6.);
   }
   if(kind==18&&N.x>.99&&halo.z>0.){
     float r=length(vec2(p.z-7.766,max(0.,abs(p.y-halo.x)-halo.y)));
     spec+=vec3(1.,.68,.28)*exp(-16.*abs(r-halo.z));
   }
 }
 vec3 radiance=max(vec3(.0001),base*illum+spec);
 // Roll bright whites off gently while keeping surface variations in sunlit fabric.
 vec3 bright=max(vec3(0),radiance-.52);
 C=sqrt(min(radiance,vec3(.52))+.5*bright/(bright+.5));
 if(baked)C=mix(C,agx(radiance*rasterBalance),gridMix);
 if(kind==21){
   vec2 uv=gl_FragCoord.xy*mirrorPixel;
   vec3 sky=mix(vec3(.59,.66,.65),vec3(.9,.92,.91),smoothstep(1.10,1.90,p.y+.42*(p.z-7.76)));
   if(hasMirror&&!reflecting&&N.x>.95){
     vec4 sampleColour=texture(silver,uv);
     sky=mix(sky,sampleColour.rgb*vec3(.90,.945,.94),sampleColour.a*.91);
   }
   C=sky+vec3(.044)*smoothstep(.73,.85,cos((p.z-p.y*.57)*8.));
 }
 if(kind==24){
    float stripe=pow(max(0.,1.-abs(.16-R.y)),8.);
    vec3 reflection=.068*vec3(.93,.926,.94)+vec3(.046*stripe+.065*grazing);
    reflection+=.46*sheen*windowSky(p,-R);
    colour=vec4(reflection,.74);
    orientation=vec4(0.);return;
 }
 if(kind==15){
   float edge=pow(1.-abs(dot(N,V)),3.);
   float band=smoothstep(.84,1.,sin((p.x-p.z+.145*p.y)*11.));
   colour=vec4(mix(vec3(.59,.78,.77),vec3(1.),.58*band+edge*.3),.115+.17*edge+.052*band);
   orientation=vec4(0.);return;
 }
 if(kind==3)C=plan?tint:windowSky(p,V);
 if(kind==13){
   float glow=smoothstep(.06,.83,max(0.,dot(V,N)));
   C=mix(vec3(1.,.725,.389),vec3(1.,.998,.886),glow);
 }
 if(cut<3.&&N.y>.99&&p.y>=cut-.001)C=plan?vec3(.215,.25,.238):vec3(.475,.456,.409);
 // Reserve alpha for the indirect glossy pass. Mirror rendering needs opacity.
 float gloss=kind==27?.43:kind==9?.38:kind==8?.122:kind==2?.095:kind==6?.108:kind==5?.095:kind==22?.125:0.;
 colour=vec4(C,reflecting||!fromArea?1.:gloss);
 orientation=vec4((N*basis)*.5+.5,pick);
}`;
const postVS=`#version 300 es
out vec2 uv;
void main(){
 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,0,1);
}`;
const postFS=`#version 300 es
precision highp float;
precision highp sampler2D;
${cameraGLSL}
uniform sampler2D cTex,nTex,dTex;
uniform vec2 pixel;
uniform float marked;
uniform vec3 accent;
uniform bool probeLit;
in vec2 uv;
out vec4 result;
float distanceAt(vec2 pt){
 float d=texture(dTex,pt).r;
 return perspective?nearZ*farZ/(farZ-(farZ-nearZ)*d):nearZ+(farZ-nearZ)*d;
}
vec3 point(vec2 pt,float d){
 return vec3((2.*pt-1.-vec2(0.,lensShift))*(perspective?d:1.)/scale,d);
}
// Trace visible reflected surfaces in camera space. Fade at the viewport boundary.
vec3 glossy(vec3 col,vec3 p,vec3 n,float strength,float seed){
 vec3 r=reflect(normalize(p),n);
 float fuzz=(.003+.032*(1.-smoothstep(.11,.36,strength)))*sqrt(seed);
 r.xy+=vec2(cos(197.*seed),sin(197.*seed))*fuzz;
 float t=.03;
 for(int i=0;i<26;i++){
   float stepSize=.028+.145*t;
   t+=stepSize;
   vec3 q=p+.018*n+t*r;
   if(q.z<nearZ)break;
   vec2 at=.5+.5*(scale*q.xy/q.z+vec2(0.,lensShift));
   float edge=max(abs(at.x-.5),abs(at.y-.5));
   if(edge>.5)break;
   float dz=q.z-distanceAt(at);
   if(dz>0.&&dz<stepSize+.06){
     vec3 light=texture(cTex,at).rgb;
     float weight=(1.-smoothstep(.37,.5,edge))*(1.-smoothstep(3.,7.,t));
     return mix(col,light,strength*weight);
   }
 }
 return col;
}
void main(){
 float d=distanceAt(uv);
 vec3 col=texture(cTex,uv).rgb;
 float seed=fract(passIndex*.618034+52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 vec2 ray=vec2(cos(6.283*seed),sin(6.283*seed));
 mat2 turn=mat2(-.737,.675,-.675,-.737);
 if(d>59.5){
    col=mix(vec3(.952,.946,.927),vec3(.886,.876,.842),.65*length(uv-.5));
    float shadow=0.;
    for(int i=0;i<18;i++){
      vec2 v=uv+pixel*(vec2(-4.,10.)+ray*float(i)*1.65);
      shadow+=1.-texture(dTex,v).r;
      ray=turn*ray;
    }
    col*=1.-.016*shadow;
 }else{
    vec3 p=point(uv,d);
    vec3 n=normalize(texture(nTex,uv).xyz*2.-1.);
    vec2 radius=.5*scale/(perspective?d:1.);
    float occ=0.;
    vec3 bounce=vec3(0.),bloom=vec3(0.);
    for(int i=0;i<28;i++){
       float t=(float(i)+seed)/28.;
       vec2 at=uv+ray*radius*(.014+.54*t*t);
       vec3 v=point(at,distanceAt(at))-p;
       float l=length(v);
       float facing=max(0.,dot(n,v)/max(.0001,l)-.075);
       occ+=facing*smoothstep(.0,.012,l)*(1.-smoothstep(.12,.75,l));
       if(perspective&&i<14){
         // Gather a single diffuse bounce from mutually facing visible surfaces.
         // Reject samples outside the view and use actual camera-space distances.
         vec2 q=uv+ray*radius*(.055+8.*t*t);
         vec3 delta=point(q,distanceAt(q))-p;
         float len=length(delta);
         vec3 dir=delta/max(.001,len);
         vec3 other=texture(nTex,q).xyz*2.-1.;
         float form=max(0.,dot(n,dir))*max(0.,-dot(other,dir));
         form*=(1.-smoothstep(1.,2.65,len))*smoothstep(0.,.036,len);
         vec3 src=texture(cTex,q).rgb;
         if(all(lessThan(abs(q-.5),vec2(.5))))bounce+=form*src*src;
         vec3 glow=texture(cTex,uv+ray*(.001+.127*t*t)*vec2(pixel.x/pixel.y,1.)).rgb;
         bloom+=glow*smoothstep(.79,1.,dot(glow,vec3(.24,.69,.07)));
       }
       ray=turn*ray;
    }
    // The light grid already darkens corners at its own scale; keep the finer contact shadows.
    float ao=min(.46,occ*.061)*(probeLit?.6:1.);
    col*=vec3(1.)-ao*vec3(.94,.985,1.046);
    if(perspective){
      if(!probeLit)col*=sqrt(1.+.087*bounce);
      col+=.0061*bloom*(1.-.57*col);
      float gloss=texture(cTex,uv).a;
      if(gloss>.01&&gloss<.48)col=glossy(col,p,n,gloss,seed);
      float v=dot(uv-.5,uv-.5);
      if(probeLit)col*=1.-.16*v;
      else{
        col*=vec3(1.027,1.003,.982)*(1.-.237*v);
        col=mix(col,smoothstep(vec3(0.),vec3(1.),col),.236);
      }
    }
 }
 if(marked>0.){
   float here=texture(nTex,uv).a;
   if(abs(here-marked)>.001){
     for(int j=0;j<8;j++){
       float t=float(j)*.785398;
       if(abs(texture(nTex,uv+vec2(cos(t),sin(t))*pixel*2.7).a-marked)<.001){
         col=mix(col,accent,.96);break;
       }
     }
   }
 }
 result=vec4(col,1./(1.+passIndex));
}`;
