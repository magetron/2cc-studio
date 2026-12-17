// Colours are authored in sRGB. The preview uses an illustrative daylight model.
const cameraGLSL=`
uniform mat3 basis;
uniform vec3 eye;
uniform vec2 scale;
uniform bool perspective;
const float nearZ=.035,farZ=60.;
`;
const sunGLSL=`
vec3 sunSpace(vec3 p){
  // Oblique daylight, projected onto a 12 m square covering the whole shell.
  return vec3((p.xz+vec2(.64,-.32)*p.y-vec2(4.,4.5))/6.,.86-p.y*.68);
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
  position.y=min(pos.y*shrink+elevate,cut);
  n=normal/resizeMesh;
  n.xz=rot*n.xz;
  if(depthOnly){gl_Position=vec4(sunSpace(position),1.);return;}
  vec3 q=(position-eye)*basis;
  float w=perspective?q.z:1.;
  float z=perspective?((farZ+nearZ)*q.z-2.*nearZ*farZ)/(farZ-nearZ):(2.*q.z-farZ-nearZ)/(farZ-nearZ);
  gl_Position=vec4(q.xy*scale,z,w);
}`;
const meshFS=`#version 300 es
precision highp float;
in vec3 position;
in vec3 rawPoint;
uniform highp sampler2DShadow lightDepth;
uniform float pick;
uniform highp sampler2D silver;
uniform bool reflecting,hasMirror;
uniform float mirrorX;
uniform vec2 mirrorPixel;
uniform vec3 halo;
uniform bool clipping;
uniform vec4 clipBox,clipHole;
${sunGLSL}
float sunlight(vec3 p,vec3 normal){
 vec3 uv=sunSpace(p+.009*normal)*.5+.5;
 float sum=0.;
 for(int i=0;i<12;i++){
    float t=float(i)*2.39996;
    vec2 v=vec2(cos(t),sin(t))*sqrt((float(i)+.5)/12.);
    sum+=texture(lightDepth,vec3(uv.xy+v*.00195,uv.z-.0028));
 }
 return sum/12.;
}
in vec3 n;
uniform vec3 tint;
uniform float cut;
uniform int kind;
uniform bool plan;
${cameraGLSL}
layout(location=0) out vec4 colour;
layout(location=1) out vec4 orientation;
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
void main(){
 vec3 p=position,N=normalize(n),C=tint;
 if(reflecting&&p.x<mirrorX+.002)discard;
 if(clipping){
   // Room studio: keep one room. Faces seen from inside a cut solid read as poché.
   if(p.x<clipBox.x||p.x>clipBox.z||p.z<clipBox.y||p.z>clipBox.w)discard;
   if(p.x>clipHole.x&&p.x<clipHole.z&&p.z>clipHole.y&&p.z<clipHole.w)discard;
   if(!gl_FrontFacing&&kind!=15){
     colour=vec4(.475,.456,.409,1.);
     orientation=vec4((-N*basis)*.5+.5,pick);return;
   }
 }
 vec2 st=abs(N.y)>.6?rawPoint.xz:vec2(abs(N.x)>.6?rawPoint.z:rawPoint.x,rawPoint.y);
 float speck=hash(gl_FragCoord.xy)-.5;
 if(kind==2||kind==10){
  vec2 u=st*vec2(5.45,.56);
  float id=floor(u.x);u.y+=hash(vec2(id,5.3));
  float board=hash(floor(u));
  float grain=noise(vec2(u.x*16.+1.8*noise(u*vec2(4.,1.8)),u.y*3.));
  float fibre=noise(vec2(u.x*61.+4.*grain,u.y*12.));
  C*=.882+.109*board+.11*grain+.044*fibre+.015*speck;
  if(kind==2)C*=1.-.105*seam(u,.006);
 }else if(kind==4||kind==7){
  vec2 xy=st/(kind==4?vec2(.6,.3):vec2(.2,.10));
  C+=.03*(noise(st*6.)-.5)+.015*speck;
  C=mix(C,vec3(.96,.94,.91),.42*seam(xy,.013));
 }else if(kind==11||kind==12){
  float thread=sin(st.x*1450.)*cos(st.y*1450.);
  C+=.036*speck+.022*thread*(1.-smoothstep(.0003,.002,fwidth(st.x)+fwidth(st.y)))+.035*(noise(st*44.)-.5);
  if(kind==12){
   float v=sin(st.x*29.+st.y*29.)*sin(st.y*29.-st.x*29.);
   C+=.075*v+.048*noise(st*20.);
  }
 }else if(kind==18||kind==19||kind==20){
   vec2 tile=st/(kind==19?vec2(.072,.26):kind==18?vec2(.61,.305):vec2(.3,.30));
   float mottle=noise(st*3.+.22*noise(st*13.));
   float tileShade=hash(floor(tile))-.5;
   C+=(mottle-.5)*.058+speck*.018+.022*(noise(st*62.)-.5);
   if(kind==19){
     C+=.076*tileShade+.021*(noise(st*vec2(60.,12.))-.5);
     C=mix(C,vec3(.87,.85,.77),.5*seam(tile,.015));
   }else{
     C+=.022*tileShade+.014*noise(st*vec2(7.,46.));
     C=mix(C,vec3(.59,.55,.48),.45*seam(tile,.006));
   }
 }else if(kind==17){
   C*=.89+.11*smoothstep(-.15,.15,sin(160.*rawPoint.x));
   C+=.039*speck;
 }else if(kind==6)C+=.02*speck;
 else if(kind==1)C+=.009*speck;
 vec3 V=perspective?normalize(eye-p):-basis[2];
 float faceLight=dot(N,normalize(vec3(-.48,.84,.26)));
 float day=exp(-.51*length(vec2(p.x,(p.z-3.7)*.87)))+
           exp(-.5*length(vec2((p.x-5.2)*1.3,p.z-1.18)))+
           exp(-.63*length(vec2(p.x,p.z-7.8)));
 float light=plan?1.:sunlight(p,N);
 float shade=.774+.151*max(0.,faceLight)+.073*N.y+.134*day;
 shade*=.825+.175*light;
 C+=vec3(.043,.029,.011)*light*max(0.,faceLight);
 if(kind==10||kind==16){
   vec3 H=normalize(V+normalize(vec3(-.64,1.,.32)));
   C+=vec3(1.,.95,.84)*pow(max(0.,dot(N,H)),kind==16?58.:29.)*light*(kind==16?.24:.085);
 }
 shade+=.045*clamp(p.y,0.,2.);
 if(perspective && N.y<-.8)shade=.91;
 if(kind==1 && p.y<.23)shade*=.92+.08*smoothstep(0.,.23,p.y);
 if(kind==5||kind==8||kind==9||kind==14){
   vec3 R=reflect(-V,N);
   float shine=.1+.82*pow(max(0.,dot(R,normalize(vec3(-1.,.3,.16)))),8.)+.33*smoothstep(.17,.34,R.y);
   if(kind==8)C*=.68+.55*shine;
   else if(kind==14)C=mix(vec3(.55,.58,.58),vec3(.91,.93,.92),shine);
   else C+=vec3(1,.98,.91)*shine*(kind==5?.08:.14);
 }
 if(perspective&&!plan){
   float pool=smoothstep(1.18,1.46,p.y)*(1.-smoothstep(1.48,1.82,p.y));
   float warm=pool*exp(-1.4*max(0.,p.z-.235*p.x-.5));
   C+=warm*vec3(.085,.063,.022);
 }
 if(p.x>2.586&&p.x<4.317&&p.z>7.33&&p.z<9.161){
   vec3 L=normalize(vec3(3.64,2.38,7.84)-p);
   shade=.82+.12*N.y+.186*max(0.,dot(N,L))+.05*p.y;
   shade*=.936+.064*light;
   if(kind==19||kind==22||kind==8){
     vec3 H=normalize(L+V);
     C+=vec3(1.,.924,.816)*pow(max(0.,dot(H,N)),kind==22?42.:22.)*.23;
     if(kind==19)C+=.053*pow(.5+.5*cos(st.x*87.3),6.);
   }
   if(kind==18&&N.x>.99&&halo.z>0.){
     float r=length(vec2(p.z-7.766,max(0.,abs(p.y-halo.x)-halo.y)));
     C+=vec3(.31,.21,.093)*exp(-19.*abs(r-halo.z));
   }
 }
 C*=shade;
 if(kind==21){
   vec2 uv=gl_FragCoord.xy*mirrorPixel;
   vec3 sky=mix(vec3(.59,.66,.65),vec3(.9,.92,.91),smoothstep(1.10,1.90,p.y+.42*(p.z-7.76)));
   if(hasMirror&&!reflecting&&N.x>.95){
     vec4 sampleColour=texture(silver,uv);
     sky=mix(sky,sampleColour.rgb*vec3(.90,.945,.94),sampleColour.a*.91);
   }
   C=sky+vec3(.044)*smoothstep(.73,.85,cos((p.z-p.y*.57)*8.));
 }
 if(kind==15){
   float edge=pow(1.-abs(dot(N,V)),3.);
   float band=smoothstep(.84,1.,sin((p.x-p.z+.145*p.y)*11.));
   colour=vec4(mix(vec3(.59,.78,.77),vec3(1.),.58*band+edge*.3),.115+.17*edge+.052*band);
   orientation=vec4(0.);return;
 }
 if(kind==3)C=perspective?mix(vec3(.91,.925,.89),vec3(.87,.93,.99),smoothstep(-.3,.24,-V.y)):tint;
 if(kind==13)C=tint;
 if(cut<3.&&N.y>.99&&p.y>=cut-.001)C=plan?vec3(.215,.25,.238):vec3(.475,.456,.409);
 colour=vec4(C,1.);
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
in vec2 uv;
out vec4 result;
float distanceAt(vec2 pt){
 float d=texture(dTex,pt).r;
 return perspective?nearZ*farZ/(farZ-(farZ-nearZ)*d):nearZ+(farZ-nearZ)*d;
}
vec3 point(vec2 pt,float d){
 return vec3((2.*pt-1.)*(perspective?d:1.)/scale,d);
}
void main(){
 float d=distanceAt(uv);
 vec3 col=texture(cTex,uv).rgb;
 float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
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
    for(int i=0;i<28;i++){
       float t=(float(i)+seed)/28.;
       vec2 at=uv+ray*radius*(.014+.54*t*t);
       vec3 v=point(at,distanceAt(at))-p;
       float l=length(v);
       occ+=max(0.,dot(n,v)/max(.0001,l)-.075)*smoothstep(.0,.012,l)*(1.-smoothstep(.12,.75,l));
       ray=turn*ray;
    }
    col*=1.-min(.46,occ*.068);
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
 result=vec4(col,1.);
}`;
