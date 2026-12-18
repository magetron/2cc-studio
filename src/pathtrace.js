// Path-traced HD view. A raster pass supplies the visible surfaces with their
// texture detail (G-buffer). Light transport is traced on the GPU through a
// bounding volume hierarchy of the placed scene: sun through the window frames,
// daylight from the window openings, ceiling lights and three diffuse bounces.
// The result is accumulated, denoised with an edge-aware filter and tone mapped.
var ptCollect=null,ptGBuffer=false,ptGeometryDirty=true;

const pt={ok:false,checked:false,n:0,w:0,h:0,rows:0,timed:0};
// Glazing, bulbs, screens and oven glass let light through or emit it.
const PT_SKIP=new Set([3,13,15,24,28]);
function ptSupported(){
 if(!pt.checked){
   pt.checked=true;
   try{
     let reset=false;try{reset=sessionStorage.getItem('2cc.raster')==='1'}catch{}
     pt.ok=!reset&&!lightGraphics()&&!!gl.getExtension('EXT_color_buffer_float')&&gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS)>=24&&
       !/[?&]raster\b/.test(window.location?.search||'');
     if(pt.ok)ptPrograms();
   }catch(e){console.warn('Path tracing unavailable:',e.message);pt.ok=false}
 }
 return pt.ok;
}
function ptActive(){return hd&&fullSize&&mode==='walk'&&sceneReady&&ptSupported()}
// The baked light grid holds the second bounce and the window and lamp light it
// carries, so the image is clean after about 20 samples.
function ptTarget(){return touchScreen()?16:20}
function ptPixelBudget(){return touchScreen()?1e6:2.4e6}
// Roughness and metalness for each finish. Painted plaster and fabric are matt.
function ptParams(m){
 const k=kindFor(m),pbr=m.pbrMetallicRoughness||{};
 const table={1:[0,.92],2:[0,.38],5:[0,.155],6:[0,.26],7:[0,.18],9:[0,.085],10:[0,.5],11:[0,1],12:[0,1],
   14:[1,.03],17:[0,1],18:[0,.22],19:[0,.2],20:[0,.45],21:[1,.03],22:[0,.12],23:[0,.35]};
 if(table[k])return table[k];
 if(k===8)return [max(.6,pbr.metallicFactor||0),min(.35,pbr.roughnessFactor??.3)];
 if(k===16)return [0,min(.4,pbr.roughnessFactor??.4)];
 return [pbr.metallicFactor||0,pbr.roughnessFactor??.83];
}

const ptCommon=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
`;
// Scene, lights and the baked light grid, shared by the tracer and the bake.
const ptSceneGLSL=`
uniform sampler2D triTex,nodeTex,matTex,garden,probeR,probeG,probeB,probeS,probeVis0,probeVis1;
${exteriorGLSL}
uniform vec3 sunDir,sunLight;
uniform float envGain,envGrey,sunCos;
uniform vec3 envTint;
uniform vec3 lightWeights;
uniform int lampCount;
uniform vec4 lampBox[12],lampSize[12],lampPower[12];
uniform vec3 gridLo,gridStep;
uniform ivec3 gridN;
const float PI=3.14159265;
uint seed;
uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;}
float rnd(){seed=pcg(seed);return float(seed>>8)*(1./16777216.);}
vec4 fetch(sampler2D t,int i){return texelFetch(t,ivec2(i&4095,i>>12),0);}
int hitTri;
float trace(vec3 o,vec3 d,float tmax,bool anyHit){
 vec3 inv=1./mix(d,vec3(1e-9),lessThan(abs(d),vec3(1e-9)));
 int stack[40];int sp=0;int node=0;hitTri=-1;
 for(int it=0;it<8000;it++){
   vec4 a=fetch(nodeTex,2*node),b=fetch(nodeTex,2*node+1);
   vec3 t0=(a.xyz-o)*inv,t1=(b.xyz-o)*inv;
   vec3 lo=min(t0,t1),hi=max(t0,t1);
   float tn=max(max(lo.x,lo.y),max(lo.z,0.)),tf=min(min(hi.x,hi.y),min(hi.z,tmax));
   if(tn<=tf){
     if(b.w>=0.){
       int first=int(a.w),count=int(b.w);
       for(int k=0;k<count;k++){
         int id=first+k;
         vec4 v0=fetch(triTex,3*id);vec3 e1=fetch(triTex,3*id+1).xyz,e2=fetch(triTex,3*id+2).xyz;
         vec3 pv=cross(d,e2);float det=dot(e1,pv);
         if(abs(det)<1e-14)continue;
         float f=1./det;vec3 tv=o-v0.xyz;float u=dot(tv,pv)*f;
         if(u<0.||u>1.)continue;
         vec3 qv=cross(tv,e1);float v=dot(d,qv)*f;
         if(v<0.||u+v>1.)continue;
         float t=dot(e2,qv)*f;
         if(t>1e-5&&t<tmax){tmax=t;hitTri=id;if(anyHit)return t;}
       }
     }else{
       int axis=int(-b.w)-1,right=int(a.w);
       bool back=(axis==0?d.x:axis==1?d.y:d.z)<0.;
       if(sp<40){stack[sp]=back?node+1:right;sp++;}
       node=back?right:node+1;
       continue;
     }
   }
   if(sp==0)break;
   sp--;node=stack[sp];
 }
 return tmax;
}
float hash(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
// Distance along d to the west wall (x=0) or the angled facade (z=0.235x).
vec3 facadeHit(vec3 o,vec3 d){
 float tw=d.x<-1e-4?-o.x/d.x:1e9;
 float den=d.z-.235*d.x;
 float tf=den<-1e-4?-(o.z-.235*o.x)/den:1e9;
 float t=min(tw,tf);
 return o+d*(t>1e8?0.:max(t,0.));
}
// The illustrative garden through a window, from a point on the opening.
vec3 outside(vec3 s,vec3 d){
 vec3 c=exterior(s,d,1.35);c*=c;
 c=mix(c,vec3(lum(c)),envGrey);
 return envGain*envTint*c;
}
// Dappled light: the sun ray crosses the tree canopy outside the opening.
float leaves(vec3 p,vec3 L){
 vec3 h=facadeHit(p,L);
 vec2 w=abs(h.x)<.02?h.zy:h.xy;
 vec2 q=w*vec2(4.9,6.2)+.41;
 float branch=noise(q)+.51*noise(2.77*q)+.26*noise(5.8*q);
 return .16+.84*smoothstep(.55,1.04,branch);
}
vec3 cosine(vec3 n){
 float r=sqrt(rnd()),phi=6.2831853*rnd();
 vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);
 return normalize(t*r*cos(phi)+b*r*sin(phi)+n*sqrt(max(0.,1.-r*r)));
}
// Window openings: corner, two edges. Their normals face into the rooms.
const vec3 PO0=vec3(0.,.70,2.47),PU0=vec3(0,0,2.57),PV0=vec3(0,1.395,0);
const vec3 PO1=vec3(0.,1.06,6.92),PU1=vec3(0,0,1.49),PV1=vec3(0,1.035,0);
const vec3 PO2=vec3(4.13,.65,.97055),PU2=vec3(1.74,0,.4089),PV2=vec3(0,1.445,0);
float portalWeight(vec3 x,vec3 n,vec3 o,vec3 u,vec3 v,out vec3 nP){
 // Into the room: +x for the west windows, away from the angled facade for the bedroom.
 nP=o.x<1.?vec3(1,0,0):vec3(-.2289,0,.9734);
 vec3 c=o+.5*(u+v),d=c-x;
 float l2=dot(d,d),cp=-dot(nP,d),cx=dot(n,d);
 if(cp<=0.)return 0.;
 return length(cross(u,v))*cp*max(cx,.1*sqrt(l2))/(l2*max(l2,.3));
}
// Sunlight enters only through the three window openings. A sun ray that meets
// the outside wall anywhere else is blocked without tracing; the others stop just
// past the opening, which still includes the frames and reveals.
float sunReach(vec3 x,vec3 d){
 if(x.x<.01||x.z-.235*x.x<.01)return 40.;
 float tw=d.x<-1e-4?-x.x/d.x:1e9;
 float den=d.z-.235*d.x;
 float tf=den<-1e-4?-(x.z-.235*x.x)/den:1e9;
 if(tw<tf){
   vec3 h=x+d*tw;
   bool open=h.y>.68&&h.y<2.115&&h.z>2.45&&h.z<5.06||h.y>1.04&&h.y<2.115&&h.z>6.9&&h.z<8.43;
   return open?tw+.6:-1.;
 }
 if(tf>1e8)return -1.;
 vec3 h=x+d*tf;
 return h.y>.63&&h.y<2.115&&h.x>4.11&&h.x<5.89?tf+.6:-1.;
}
// One light sample. Returns incident radiance over pdf; dir and the ray length.
vec3 sampleLight(int cat,vec3 x,vec3 n,out vec3 dir,out float dist){
 dir=n;dist=0.;
 if(cat==0){
   if(sunLight.r<=0.)return vec3(0);
   float z=mix(sunCos,1.,rnd()),r=sqrt(max(0.,1.-z*z)),phi=6.2831853*rnd();
   vec3 t=normalize(cross(sunDir,vec3(0,1,0))),b=cross(sunDir,t);
   dir=normalize(t*r*cos(phi)+b*r*sin(phi)+sunDir*z);
   dist=sunReach(x,dir);
   return dist<0.?vec3(0):sunLight*leaves(x,dir);
 }
 if(cat==1){
   vec3 n0,n1,n2;
   float w0=portalWeight(x,n,PO0,PU0,PV0,n0),w1=portalWeight(x,n,PO1,PU1,PV1,n1),w2=portalWeight(x,n,PO2,PU2,PV2,n2);
   float total=w0+w1+w2;
   if(total<=0.)return vec3(0);
   float pick=rnd()*total;
   vec3 o=PO0,u=PU0,v=PV0,nP=n0;float w=w0;
   if(pick>=w0+w1){o=PO2;u=PU2;v=PV2;nP=n2;w=w2;}
   else if(pick>=w0){o=PO1;u=PU1;v=PV1;nP=n1;w=w1;}
   vec3 s=o+rnd()*u+rnd()*v,d=s-x;
   float l=length(d);dir=d/l;dist=l+.6;
   float cp=-dot(nP,dir);
   if(cp<=0.)return vec3(0);
   return outside(s,dir)*cp*length(cross(u,v))*total/(l*l*w);
 }
 if(lampCount==0)return vec3(0);
 float weights[12];float total=0.;
 for(int i=0;i<12;i++){
   if(i>=lampCount){weights[i]=0.;continue;}
   vec3 d=lampBox[i].xyz-x;
   weights[i]=lum(lampPower[i].rgb)/(dot(d,d)+.05);
   total+=weights[i];
 }
 float pick=rnd()*total;int j=lampCount-1;
 for(int i=0;i<12;i++){if(i>=lampCount)break;if(pick<weights[i]){j=i;break;}pick-=weights[i];}
 vec3 jitter=vec3(rnd(),rnd(),rnd())-.5;
 vec3 s=lampBox[j].xyz+lampSize[j].xyz*jitter;
 if(lampSize[j].w>.5){
   // Scatter rays over the actual bulbs, leaving the centre of the fixture dark.
   int k=int(rnd()*6.);
   float angle=float(k)*PI/3.+.24;
   s=lampBox[j].xyz+vec3(.401*cos(angle),.026*(1.-float(k%3)),.401*sin(angle))+.048*jitter;
 }
 vec3 d=s-x;
 // Stop a few centimetres short of the bulb, so the ray skips the fitting's own arms.
 float l2=dot(d,d),l=sqrt(l2);dir=d/l;dist=max(.001,l-lampBox[j].w-.04);
 return lampPower[j].rgb*total/(weights[j]*(l2+.01));
}
// Light from the room's surfaces, the windows and the lamps, but not straight from
// the sun: that is the fraction of the sun the nearby probes see, in sun. Interpolated
// from the baked probes that can see the point: each stores how far it sees along each axis.
vec3 cached(vec3 p,vec3 n,out float sun){
 vec3 q=p+n*.07,g=(q-gridLo)/gridStep-.5;
 ivec3 b=ivec3(floor(g));vec3 f=g-vec3(b);
 vec3 sum=vec3(0);float ws=0.;sun=0.;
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
   sum+=max(vec3(r.x+2.*dot(r.yzw,n),gg.x+2.*dot(gg.yzw,n),bb.x+2.*dot(bb.yzw,n)),vec3(0))*w;ws+=w;
   sun+=texelFetch(probeS,t,0).x*w;
 }
 sun=ws>0.?sun/ws:0.;
 return ws>0.?PI*sum/ws:vec3(0);
}
vec3 capped(vec3 c,float m){float l=lum(c);return l>m?c*(m/l):c;}
vec3 sphere(){float z=1.-2.*rnd(),r=sqrt(max(0.,1.-z*z)),phi=6.2831853*rnd();return vec3(r*cos(phi),z,r*sin(phi));}
vec3 hitNormal(int id,vec3 d,out bool back){
 vec3 e1=fetch(triTex,3*id+1).xyz,e2=fetch(triTex,3*id+2).xyz,n=normalize(cross(e1,e2));
 back=dot(n,d)>0.;return back?-n:n;
}
`;
const ptTraceFS=ptCommon+ptSceneGLSL+`
uniform sampler2D gAlbedo,gNormal,gPlace;
uniform vec3 eye;
uniform float frameIndex;
uniform bool useCache;
uniform float lampPick;
layout(location=0) out vec4 outDiffuse;
layout(location=1) out vec4 outSpecular;
layout(location=2) out vec4 outAlbedo;
float G1(float c,float a2){return 2.*c/(c+sqrt(a2+(1.-a2)*c*c));}
vec3 ggx(vec3 N,vec3 V,vec3 L,vec3 F0,float a){
 vec3 H=normalize(V+L);
 float a2=a*a,nh=max(dot(N,H),0.),nv=max(dot(N,V),1e-4),nl=max(dot(N,L),1e-4);
 float q=nh*nh*(a2-1.)+1.;
 float D=a2/(PI*q*q);
 vec3 F=F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.);
 return D*G1(nv,a2)*G1(nl,a2)*F/(4.*nv*nl);
}
vec3 vndf(vec3 N,vec3 V,float a){
 vec3 t=normalize(abs(N.y)<.9?cross(N,vec3(0,1,0)):cross(N,vec3(1,0,0))),b=cross(N,t);
 vec3 v=vec3(dot(V,t),dot(V,b),dot(V,N));
 vec3 vh=normalize(vec3(a*v.x,a*v.y,v.z));
 float l2=vh.x*vh.x+vh.y*vh.y;
 vec3 T1=l2>0.?vec3(-vh.y,vh.x,0)*inversesqrt(l2):vec3(1,0,0),T2=cross(vh,T1);
 float r=sqrt(rnd()),phi=6.2831853*rnd(),t1=r*cos(phi),t2=r*sin(phi),s=.5*(1.+vh.z);
 t2=(1.-s)*sqrt(max(0.,1.-t1*t1))+s*t2;
 vec3 nh=t1*T1+t2*T2+sqrt(max(0.,1.-t1*t1-t2*t2))*vh;
 vec3 h=normalize(vec3(a*nh.x,a*nh.y,max(0.,nh.z)));
 return normalize(t*h.x+b*h.y+N*h.z);
}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);
 seed=pcg(uint(px.x)*1973u+pcg(uint(px.y)*9277u+pcg(uint(frameIndex)*26699u+7u)));
 vec4 g0=texelFetch(gAlbedo,px,0),g1=texelFetch(gNormal,px,0),g2=texelFetch(gPlace,px,0);
 outDiffuse=vec4(0);outSpecular=vec4(0);outAlbedo=vec4(0);
 if(g2.w<-.5)return;
 vec3 P=g2.xyz,N=normalize(g1.xyz),V=normalize(eye-P);
 if(g0.a>2.5){
   // Two ray paths through the nearest pane. Clear display glass and
   // smoked appliance doors have different transmission and reflectance.
   bool clearPane=g0.a>3.5;
   if(dot(N,V)<0.)N=-N;
   vec3 col=vec3(0);
   float fresnel=(clearPane?.047:.086)+.74*pow(1.-abs(dot(N,V)),5.);
   for(int i=0;i<2;i++){
     vec3 d=i==0?-V:reflect(-V,N);
     vec3 o=P+(i==0?-.002:.002)*N;
     float t=trace(o,d,1e4,false);
     vec3 L;
     if(hitTri<0)L=outside(facadeHit(o,d),d);
     else{
       vec4 tri=fetch(triTex,3*hitTri);
       vec3 n=normalize(cross(fetch(triTex,3*hitTri+1).xyz,fetch(triTex,3*hitTri+2).xyz));
       if(dot(d,n)>0.)n=-n;
       vec3 x=o+d*t+.003*n;
       float sun;
       vec3 E=cached(x,n,sun)+sun*sunLight*max(0.,dot(n,sunDir));
       vec4 finish=texelFetch(matTex,ivec2(int(tri.w),0),0);
       L=finish.rgb*(E/PI+(i==0&&finish.w==8.?.24:0.));
     }
     vec3 transmission=clearPane?vec3(.93,.976,.962):vec3(.46);
     col+=L*(i==0?transmission*(1.-fresnel):vec3(fresnel));
   }
   outSpecular=vec4(col,0);return;
 }
 if(g0.a>1.5){outSpecular=vec4(g0.rgb,0);return;}
 if(g0.a>.5){
   // Keep the visible garden sharper and more chromatic than its diffuse
   // contribution to indirect lighting.
   vec3 window=exterior(P,-V,.14);
   vec3 sky=window*window;
   outSpecular=vec4(envGain*envTint*mix(sky,vec3(lum(sky)),.41*envGrey),1);
   return;
 }
 vec3 albedo=g0.rgb;float rough=g1.w,metal=g2.w;
 float nv=max(dot(N,V),1e-4);
 vec3 F0=mix(vec3(.04),albedo,metal);
 vec3 Fv=F0+(1.-F0)*pow(1.-nv,5.)*(1.-.7*rough);
 // Give glossy lacquer and hob glass enough samples to resolve the windows.
 float pSpec=metal>.5?1.:rough<.7?clamp(2.2*lum(Fv),rough<.21?.29:.08,.5):0.;
 vec3 diffuseAlbedo=albedo*(1.-metal);
 float kd=(1.-lum(Fv))/max(1e-3,1.-pSpec);
 // Stratify over time. Independent coin flips leave some polished pixels
 // without a single reflection even after the last denoising pass.
 bool glossy=fract(hash(vec2(px)+.37)+float(frameIndex)*.618033989)<pSpec;
 float a=max(rough*rough,.003);
 vec3 acc=vec3(0),thr=vec3(1),o=P+N*.002,n=N,d;
 bool open=false;
 for(int bounce=0;bounce<4;bounce++){
   if(useCache&&bounce==1){
     float sun;vec3 E=cached(o,n,sun)+sunLight*sun*max(0.,dot(n,sunDir));
     acc+=capped(thr*E/PI,4.);break;
   }
   int cats=bounce==0?3:1;
   float total=lightWeights.x+lightWeights.y+lightWeights.z;
   for(int c=0;c<3;c++){
     if(c>=cats)break;
     int cat=c;float pc=1.;
     if(bounce>0){
       float pick=rnd()*total;
       cat=pick<lightWeights.x?0:pick<lightWeights.x+lightWeights.y?1:2;
       pc=lightWeights[cat]/total;
     }
     if(bounce==0&&glossy&&cat==1)continue;
     // In daylight the lamps add little, so they are sampled on every third image only.
     // The whole image makes the same choice: neighbouring pixels run in lockstep.
     if(bounce==0&&cat==2){if(lampPick<=0.)continue;pc=lampPick;}
     vec3 dir;float dist;
     vec3 Li=sampleLight(cat,o,n,dir,dist);
     float cl=dot(n,dir);
     if(cl<=0.||max(Li.r,max(Li.g,Li.b))<=0.)continue;
     vec3 f=(bounce==0&&glossy?ggx(N,V,dir,F0,a)*cl/pSpec:vec3(cl/PI*(bounce==0?kd:1.)))/pc;
     trace(o,dir,dist,true);
     if(hitTri<0)acc+=capped(thr*f*Li,bounce==0?(glossy?40.:1e3):4.);
   }
   if(bounce==3)break;
   if(bounce==0){
     if(glossy){
       d=reflect(-V,vndf(N,V,a));
       float nl=dot(N,d);
       if(nl<=0.)break;
       vec3 H=normalize(V+d);
       thr*=(F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.))*G1(nl,a*a)/pSpec;
       open=true;
     }else{d=cosine(N);thr*=kd;}
   }else d=cosine(n);
   float t=trace(o,d,1e4,false);
   // The 20 cm light probes smooth over close contact. The first diffuse ray
   // already measures this gap, so retain the shadow without a second trace.
   if(bounce==0&&!glossy&&useCache&&hitTri>=0){
     float gap=1.-smoothstep(.002,.19,t);
     thr*=1.-.74*gap;
     acc*=1.-.31*gap;
   }
   // Bulbs are transparent to shadow rays. Include the six actual filaments
   // in a polished reflection, cut off at the first opaque surface.
   if(open&&rough<.225&&d.y>0.){
     vec3 refl=reflect(-V,N);
     for(int i=0;i<12;i++){
       if(i>=lampCount)break;
       if(lampSize[i].w<.5)continue;
       vec3 toLamp=lampBox[i].xyz-o;
       float along=dot(toLamp,refl);
       if(along<0.||along>t+.46||length(toLamp-refl*along)>.72)continue;
       for(int k=0;k<6;k++){
         float angle=float(k)*PI/3.+.24;
         vec3 l=toLamp+vec3(.401*cos(angle),.026*(1.-float(k%3)),.401*sin(angle));
         float h=dot(l,refl);
         if(h<=0.||h>t+.035)continue;
         float r2=.00094+.46*a*a*h*h;
         vec3 e=l-refl*h;
         float spot=.00094/r2*exp(-dot(e,e)/r2);
         acc+=thr*vec3(1.,.81,.57)*spot*29.;
       }
     }
   }
   if(hitTri<0){if(open)acc+=capped(thr*outside(facadeHit(o,d),d),12.);break;}
   open=false;
   vec4 v0=fetch(triTex,3*hitTri);
   vec3 e1=fetch(triTex,3*hitTri+1).xyz,e2=fetch(triTex,3*hitTri+2).xyz;
   n=normalize(cross(e1,e2));if(dot(n,d)>0.)n=-n;
   vec3 mat=texelFetch(matTex,ivec2(int(v0.w),0),0).rgb;
   thr*=mat;o=o+d*t+n*.002;
   if(bounce>=1){
     float q=min(.95,max(thr.r,max(thr.g,thr.b)));
     if(rnd()>q)break;
     thr/=q;
   }
 }
 if(any(isnan(acc))||any(isinf(acc)))acc=vec3(0);
 if(glossy){outSpecular=vec4(acc,0);outAlbedo=vec4(diffuseAlbedo,1);}
 else{vec3 c=diffuseAlbedo*acc;outDiffuse=vec4(c,lum(c)*lum(c));outAlbedo=vec4(diffuseAlbedo,1);}
}`;
// Probe visibility, from the placed geometry alone: the free distance along each
// axis, and whether the probe sits inside a wall or a piece of furniture.
const ptProbeFS=ptCommon+ptSceneGLSL+`
layout(location=0) out vec4 outVis0;
layout(location=1) out vec4 outVis1;
void main(){
 ivec2 t=ivec2(gl_FragCoord.xy);
 vec3 P=gridLo+(vec3(t.x,t.y%gridN.y,t.y/gridN.y)+.5)*gridStep;
 seed=pcg(uint(t.x)*1973u+pcg(uint(t.y)*9277u+5u));
 float reach[6];
 for(int a=0;a<6;a++){
   vec3 axis=vec3(0);axis[a>>1]=(a&1)==1?1.:-1.;
   float best=2.;
   for(int k=0;k<3;k++){
     vec3 d=normalize(axis+.14*(vec3(rnd(),rnd(),rnd())-.5));
     float th=trace(P,d,2.,false);
     if(hitTri>=0)best=min(best,th*abs(dot(d,axis)));
   }
   reach[a]=best;
 }
 int back=0,escape=0;
 for(int k=0;k<48;k++){
   vec3 d=sphere();bool b;
   trace(P,d,1e4,false);
   if(hitTri<0){escape++;continue;}
   hitNormal(hitTri,d,b);if(b)back++;
 }
 bool inside=P.x>0.&&P.z>.235*P.x+.02&&back<12&&escape<29;
 outVis0=vec4(reach[0],reach[1],reach[4],reach[5]);
 outVis1=vec4(reach[2],reach[3],inside?1.:0.,0);
}`;
// One pass of the light bake. Each probe gathers light reflected towards it,
// using the previous pass for the light those surfaces receive from the room.
const ptBakeFS=ptCommon+ptSceneGLSL+`
uniform float blend,passIndex;
uniform int rays;
layout(location=0) out vec4 outR;
layout(location=1) out vec4 outG;
layout(location=2) out vec4 outB;
layout(location=3) out vec4 outS;
void main(){
 ivec2 t=ivec2(gl_FragCoord.xy);
 vec4 pr=texelFetch(probeR,t,0),pg=texelFetch(probeG,t,0),pb=texelFetch(probeB,t,0),ps=texelFetch(probeS,t,0);
 outR=pr;outG=pg;outB=pb;outS=ps;
 if(texelFetch(probeVis1,t,0).z<.5)return;
 vec3 P=gridLo+(vec3(t.x,t.y%gridN.y,t.y/gridN.y)+.5)*gridStep;
 seed=pcg(uint(t.x)*1973u+pcg(uint(t.y)*9277u+pcg(uint(passIndex)*26699u+11u)));
 vec3 m0=vec3(0),mx=vec3(0),my=vec3(0),mz=vec3(0);
 for(int k=0;k<64;k++){
   if(k>=rays)break;
   vec3 d=sphere();
   float th=trace(P,d,1e4,false);
   if(hitTri<0)continue;
   bool b;vec3 n=hitNormal(hitTri,d,b);
   vec3 albedo=texelFetch(matTex,ivec2(int(fetch(triTex,3*hitTri).w),0),0).rgb;
   // The sun is traced exactly; window and lamp light come from the grid itself.
   float sun;vec3 x=P+d*th+n*.002,E=cached(x,n,sun),dir;float dist;
   vec3 Li=sampleLight(0,x,n,dir,dist);
   float cl=dot(n,dir);
   if(cl>0.&&Li.r>0.){trace(x,dir,dist,true);if(hitTri<0)E+=min(Li,vec3(200))*cl;}
   vec3 L=albedo*E/PI;
   m0+=L;mx+=L*d.x;my+=L*d.y;mz+=L*d.z;
 }
 float s=1./float(rays);
 m0*=s;mx*=s;my*=s;mz*=s;
 // Light straight from the windows and the lamps.
 const int K=8;
 for(int k=0;k<2*K;k++){
   vec3 dir;float dist;
   vec3 Li=sampleLight(1+k/K,P,vec3(0),dir,dist);
   if(max(Li.r,max(Li.g,Li.b))<=0.)continue;
   trace(P,dir,dist,true);
   if(hitTri>=0)continue;
   Li=capped(Li,300.)/(4.*PI*float(K));
   m0+=Li;mx+=Li*dir.x;my+=Li*dir.y;mz+=Li*dir.z;
 }
 // How much of the sun the probe sees, through the window frames and the leaves.
 float sv=0.;
 if(sunLight.r>0.)for(int k=0;k<4;k++){
   vec3 dir;float dist;
   vec3 Li=sampleLight(0,P,vec3(0),dir,dist);
   if(Li.r<=0.)continue;
   trace(P,dir,dist,true);
   if(hitTri<0)sv+=.25*Li.r/sunLight.r;
 }
 outR=mix(pr,vec4(m0.r,mx.r,my.r,mz.r),blend);
 outG=mix(pg,vec4(m0.g,mx.g,my.g,mz.g),blend);
 outB=mix(pb,vec4(m0.b,mx.b,my.b,mz.b),blend);
 outS=mix(ps,vec4(sv,0,0,0),blend);
}`;
// Demodulate, then filter with an edge-aware a-trous wavelet guided by the G-buffer.
const ptPrepFS=ptCommon+`
uniform sampler2D accDiffuse,accAlbedo;
uniform float count;
out vec4 result;
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);
 vec4 c=texelFetch(accDiffuse,p,0);vec3 a=texelFetch(accAlbedo,p,0).rgb;
 float la=lum(a);
 if(la<.004){result=vec4(0,0,0,-1);return;}
 vec3 E=c.rgb/max(a,vec3(.004));
 float v=max(0.,c.a-lum(c.rgb)*lum(c.rgb))/(max(count,1.)*la*la);
 result=vec4(E,v);
}`;
const ptFilterFS=ptCommon+`
uniform sampler2D src,gNormal,gPlace;
uniform int stride;
uniform float pixelAngle;
uniform vec3 eye;
out vec4 result;
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy),size=textureSize(src,0);
 vec4 c=texelFetch(src,p,0);
 if(c.a<0.){result=c;return;}
 vec3 n=texelFetch(gNormal,p,0).xyz,P=texelFetch(gPlace,p,0).xyz;
 float footprint=pixelAngle*length(P-eye)*float(stride);
 // Noise estimate from a 3x3 neighbourhood, so isolated dark samples do not lock the filter.
 float spread=0.,taps=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec4 s=texelFetch(src,clamp(p+ivec2(i,j),ivec2(0),size-1),0);
   if(s.a>=0.){spread+=s.a;taps+=1.;}
 }
 float l=lum(c.rgb),sigma=4.*sqrt(max(spread/max(taps,1.),0.))+.002+.02*l;
 const float k[3]=float[3](.375,.25,.0625);
 vec3 sum=vec3(0);float ws=0.,vs=0.;
 for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
   ivec2 q=p+ivec2(i,j)*stride;
   if(q.x<0||q.y<0||q.x>=size.x||q.y>=size.y)continue;
   vec4 s=texelFetch(src,q,0);
   if(s.a<0.)continue;
   vec4 Q=texelFetch(gPlace,q,0);
   if(Q.w<-.5)continue;
   vec3 nq=texelFetch(gNormal,q,0).xyz;
   float wn=pow(max(0.,dot(n,nq)),48.);
   float wp=exp(-abs(dot(n,Q.xyz-P))/(.004+.6*footprint));
   float wl=exp(-abs(lum(s.rgb)-l)/sigma);
   float w=k[abs(i)]*k[abs(j)]*wn*wp*wl;
   sum+=s.rgb*w;vs+=s.a*w*w;ws+=w;
 }
 result=ws>0.?vec4(sum/ws,vs/(ws*ws)):c;
}`;
// Glossy reflections: a smaller geometry-guided blur that leaves mirrors, glass and bulbs sharp.
const ptGlossFS=ptCommon+`
uniform sampler2D src,gAlbedo,gNormal,gPlace;
uniform int stride;
uniform float pixelAngle,threshold;
uniform vec3 eye;
out vec4 result;
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy),size=textureSize(src,0);
 vec4 c=texelFetch(src,p,0),N=texelFetch(gNormal,p,0),P=texelFetch(gPlace,p,0);
 if(c.a>0.||P.w<-.5||texelFetch(gAlbedo,p,0).a>.5||N.w<threshold){result=c;return;}
 float footprint=pixelAngle*length(P.xyz-eye)*float(stride);
 const float k[3]=float[3](.375,.25,.0625);
 vec3 sum=vec3(0);float ws=0.;
 for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
   ivec2 q=p+ivec2(i,j)*stride;
   if(q.x<0||q.y<0||q.x>=size.x||q.y>=size.y)continue;
   vec4 s=texelFetch(src,q,0),Q=texelFetch(gPlace,q,0),M=texelFetch(gNormal,q,0);
   if(s.a>0.||Q.w<-.5||texelFetch(gAlbedo,q,0).a>.5)continue;
   float w=k[abs(i)]*k[abs(j)]*pow(max(0.,dot(N.xyz,M.xyz)),64.)*exp(-abs(dot(N.xyz,Q.xyz-P.xyz))/(.003+.5*footprint))
     *exp(-abs(M.w-N.w)*8.)*exp(-abs(Q.w-P.w)*8.);
   sum+=s.rgb*w;ws+=w;
 }
 result=vec4(ws>0.?sum/ws:c.rgb,c.a);
}`;
// Average log luminance and colour of the interior, for exposure and white balance.
const ptMeterFS=ptCommon+`
uniform sampler2D accDiffuse,accSpecular,gPlace;
in vec2 uv;
out vec4 result;
void main(){
 vec4 s=texture(accSpecular,uv);
 float bg=texture(gPlace,uv).w<-.5?0.:1.;
 float w=(1.-s.a)*bg;
 vec3 c=texture(accDiffuse,uv).rgb+s.rgb*(1.-s.a);
 float l=max(lum(c),1e-4);
 result=vec4(c/l*w,log(l)*w);
}`;
const ptLookGLSL=`
uniform sampler2D meter;
uniform float key,windowGain,neutral;
// Exposure from the average log luminance. White balance pulls the interior
// part of the way towards neutral, as a camera would.
float exposureOf(out vec3 wb){
 vec4 m=textureLod(meter,vec2(.5),12.);
 float W=max(lum(m.rgb),1e-5);
 vec3 chroma=max(m.rgb/W,vec3(.05));
 wb=mix(vec3(1),1./chroma,neutral);wb/=lum(wb);
 return key/clamp(exp(m.a/W),1e-4,1e3);
}
vec3 radiance(vec4 E,vec3 a,vec4 s,float exposure){
 return (a*max(E.rgb,vec3(0))*step(0.,E.a)+s.rgb*(1.-s.a))*exposure+s.rgb*s.a*min(exposure,windowGain);
}`;
// A quarter-size copy of the exposed image. Its mipmaps make the glow around bright lights.
const ptGlowFS=ptCommon+ptLookGLSL+`
uniform sampler2D filtered,accAlbedo,accSpecular;
in vec2 uv;
out vec4 result;
void main(){
 vec3 wb;float exposure=exposureOf(wb);
 vec3 c=vec3(0);
 for(int i=0;i<4;i++){
   vec2 q=uv+(vec2(i&1,i>>1)-.5)*.5/vec2(textureSize(accAlbedo,0))*4.;
   c+=radiance(texture(filtered,q),texture(accAlbedo,q).rgb,texture(accSpecular,q),exposure);
 }
 result=vec4(min(c/4.,vec3(64.)),1);
}`;
const ptComposeFS=ptCommon+ptLookGLSL+`
uniform sampler2D filtered,accAlbedo,accSpecular,glow,gPlace;
uniform vec3 balance;
uniform float bloom;
in vec2 uv;
out vec4 result;
// AgX base curve (Troy Sobotka), polynomial fit, with a slightly punchier look.
vec3 agx(vec3 v){
 const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
 const mat3 mi=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 const float lo=-12.47393,hi=4.026069;
 v=clamp((log2(max(m*v,vec3(1e-10)))-lo)/(hi-lo),0.,1.);
 vec3 x2=v*v,x4=x2*x2;
 v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
 float y=lum(v);
 v=pow(max(v,vec3(0)),vec3(1.1));
 v=y+1.18*(v-y);
 return clamp(mi*v,0.,1.);
}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);
 vec3 wb;float exposure=exposureOf(wb);
 vec3 hdr=radiance(texelFetch(filtered,p,0),texelFetch(accAlbedo,p,0).rgb,texelFetch(accSpecular,p,0),exposure);
 if(texelFetch(gPlace,p,0).w<-.5)hdr=vec3(.9*exposure);
 vec3 halo=(.36*textureLod(glow,uv,1.)+.28*textureLod(glow,uv,2.)+.2*textureLod(glow,uv,3.)+.16*textureLod(glow,uv,4.5)).rgb;
 // Keep dark seams and small metal edges in focus. The low mip estimates
 // local brightness, with a tight limit across a window or a bright bulb.
 float ratio=log2((lum(hdr)+.055)/(lum(textureLod(glow,uv,0.).rgb)+.055));
 hdr*=exp2(.23*clamp(ratio,-.76,.76));
 hdr=mix(hdr,halo,bloom);
 vec3 c=agx(hdr*wb*balance);
 // A modest S curve for soft daylight, preserving detail in bright plaster.
 if(key>.6){
   float mid=lum(c);
   c+=.88*mid*(1.-mid)*(mid-.697);
   c=clamp(c,0.,1.);
 }
 float v=dot(uv-.5,uv-.5);
 result=vec4(c*(1.-.16*v),1);
}`;
function ptPrograms(){
 pt.trace=program(postVS,ptTraceFS);pt.prep=program(postVS,ptPrepFS);pt.filter=program(postVS,ptFilterFS);pt.gloss=program(postVS,ptGlossFS);
 pt.meter=program(postVS,ptMeterFS);pt.glow=program(postVS,ptGlowFS);pt.compose=program(postVS,ptComposeFS);
 pt.probe=program(postVS,ptProbeFS);pt.bake=program(postVS,ptBakeFS);
}
// Release the image buffers (about 90 bytes a pixel) when leaving the HD view.
function ptRelease(){
 if(!pt.gFbo)return;
 for(const k of ['gTex','aTex','fTex','sTex'])(pt[k]||[]).forEach(t=>gl.deleteTexture(t));
 for(const k of ['gFbo','aFbo','fFbo0','fFbo1','sFbo0','sFbo1','mFbo','glowFbo'])if(pt[k])gl.deleteFramebuffer(pt[k]);
 for(const k of ['mTex','glowTex'])if(pt[k])gl.deleteTexture(pt[k]);
 gl.deleteRenderbuffer(pt.depth);
 for(const k of ['gTex','aTex','fTex','sTex','gFbo','aFbo','fFbo0','fFbo1','sFbo0','sFbo1','mFbo','glowFbo','mTex','glowTex','depth'])pt[k]=null;
 pt.w=pt.h=0;
}
function ptTexture(unit,format,w,h,levels=1){
 const t=gl.createTexture();
 gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
 gl.texStorage2D(gl.TEXTURE_2D,levels,format,w,h);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,levels>1?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,levels>1?gl.LINEAR:gl.NEAREST);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 return t;
}
function ptFramebuffer(textures,depth){
 const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
 textures.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));
 if(depth)gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 gl.drawBuffers(textures.map((_,i)=>gl.COLOR_ATTACHMENT0+i));
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Path tracing buffer unavailable');
 return f;
}
// Texture units 9-20 belong to the path tracer; the raster passes use 0-8.
const PTU={albedo:9,normal:10,place:11,tri:12,node:13,mat:14,diffuse:15,specular:16,accAlbedo:17,ping:18,pong:19,meter:20,glow:21,gloss0:22,gloss1:23,
 probeR:24,probeG:25,probeB:26,vis0:27,vis1:28,probeS:23};
function ptTargets(w,h){
 for(const k of ['gTex','aTex','fTex','sTex'])(pt[k]||[]).forEach(t=>gl.deleteTexture(t));
 for(const k of ['gFbo','aFbo','fFbo0','fFbo1','sFbo0','sFbo1','mFbo','glowFbo'])if(pt[k])gl.deleteFramebuffer(pt[k]);
 if(pt.depth)gl.deleteRenderbuffer(pt.depth);
 if(pt.mTex)gl.deleteTexture(pt.mTex);
 if(pt.glowTex)gl.deleteTexture(pt.glowTex);
 pt.gTex=[ptTexture(PTU.albedo,gl.RGBA16F,w,h),ptTexture(PTU.normal,gl.RGBA16F,w,h),ptTexture(PTU.place,gl.RGBA32F,w,h)];
 pt.depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,pt.depth);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
 pt.gFbo=ptFramebuffer(pt.gTex,pt.depth);
 pt.aTex=[ptTexture(PTU.diffuse,gl.RGBA16F,w,h),ptTexture(PTU.specular,gl.RGBA16F,w,h),ptTexture(PTU.accAlbedo,gl.RGBA16F,w,h)];
 pt.aFbo=ptFramebuffer(pt.aTex);
 pt.fTex=[ptTexture(PTU.ping,gl.RGBA16F,w,h),ptTexture(PTU.pong,gl.RGBA16F,w,h)];
 pt.fFbo0=ptFramebuffer([pt.fTex[0]]);pt.fFbo1=ptFramebuffer([pt.fTex[1]]);
 pt.sTex=[ptTexture(PTU.gloss0,gl.RGBA16F,w,h),ptTexture(PTU.gloss1,gl.RGBA16F,w,h)];
 pt.sFbo0=ptFramebuffer([pt.sTex[0]]);pt.sFbo1=ptFramebuffer([pt.sTex[1]]);
 pt.mTex=ptTexture(PTU.meter,gl.RGBA16F,128,128,8);
 pt.mFbo=ptFramebuffer([pt.mTex]);
 pt.gw=Math.ceil(w/4);pt.gh=Math.ceil(h/4);
 pt.glowTex=ptTexture(PTU.glow,gl.RGBA16F,pt.gw,pt.gh,6);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.MIRRORED_REPEAT);
 pt.glowFbo=ptFramebuffer([pt.glowTex]);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);
 pt.w=w;pt.h=h;pt.rows=h;pt.timed=0;
}
function ptDataTexture(unit,data,texels,old){
 if(old)gl.deleteTexture(old);
 const rows=Math.max(1,Math.ceil(texels/4096)),padded=new Float32Array(4096*rows*4);padded.set(data);
 const t=ptTexture(unit,gl.RGBA32F,4096,rows);
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4096,rows,gl.RGBA,gl.FLOAT,padded);
 return t;
}
// The placed geometry, as the walk view shows it, whatever the current view.
function ptPlaced(){
 const was=mode;mode='walk';ptCollect=[];
 try{drawMeshes({},10,false)}finally{var list=ptCollect;ptCollect=null;mode=was}
 const key=list.map(e=>[e.item.start,e.item.material,e.move,e.turn,e.size,e.elevate,e.top,e.shrink].join()).join(';');
 return {list,key};
}
// Transform every visible part exactly as the vertex shader does.
function ptArrays(list){
 let n=0;
 const lamps=[];
 for(const e of list){
   const k=kindFor(materials[e.item.material]);
   if(k===13)lamps.push(e);
   if(!PT_SKIP.has(k))n+=e.item.count/3;
 }
 const tri=new Float32Array(n*9),mat=new Float32Array(n),buf=bin.buffer,base=bin.byteOffset;
 let t=0;
 const place=(e,cb)=>{
   const it=e.item,idx=new Uint32Array(buf,base+it.start,it.count),pos=new Float32Array(buf,base+it.pos,it.vertices*3);
   const [tx,tz]=e.move,[c,s]=e.turn,[sx,sy,sz]=e.size;
   for(let i=0;i<it.count;i++){
     const v=idx[i]*3,x=pos[v]*sx,z=pos[v+2]*sz;
     cb(c*x-s*z+tx,min(pos[v+1]*sy*e.shrink+e.elevate,e.top),s*x+c*z+tz);
   }
 };
 for(const e of list){
   const m=e.item.material;
   if(PT_SKIP.has(kindFor(materials[m])))continue;
   let j=t*9;
   place(e,(x,y,z)=>{tri[j++]=x;tri[j++]=y;tri[j++]=z});
   mat.fill(m,t,t+e.item.count/3);t+=e.item.count/3;
 }
 // Lamps: the bounding box of each lit fitting's bulbs.
 const boxes=lamps.map(e=>{
   const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
   place(e,(...p)=>p.forEach((v,i)=>{lo[i]=min(lo[i],v);hi[i]=max(hi[i],v)}));
   return {category:e.item.category,lo,hi};
 });
 return {tri,mat,n,lamps:boxes};
}
// BVH plus the triangle records the shader reads: first vertex and material, then two edges.
function ptPack(tri,mat,n){
 const built=ptBVH(tri,n),data=new Float32Array(n*12);
 for(let k=0;k<n;k++){
   const i=built.order[k]*9,o=k*12;
   data[o]=tri[i];data[o+1]=tri[i+1];data[o+2]=tri[i+2];data[o+3]=mat[built.order[k]];
   for(let a=0;a<3;a++){data[o+4+a]=tri[i+3+a]-tri[i+a];data[o+8+a]=tri[i+6+a]-tri[i+a]}
 }
 return {data,nodes:built.nodes.slice(0,built.count*8),count:built.count};
}
function ptUpload(key,lamps,n,packed){
 pt.triTex=ptDataTexture(PTU.tri,packed.data,n*3,pt.triTex);
 pt.nodeTex=ptDataTexture(PTU.node,packed.nodes,packed.count*2,pt.nodeTex);
 pt.lamps=lamps;pt.triangles=n;pt.nodes=packed.count;pt.sceneKey=key;
 gl.activeTexture(gl.TEXTURE0);
}
// Building the BVH takes most of a second, so it runs off the main thread when it can.
let ptWorker=null;
function ptPackAsync(arrays){
 if(ptWorker===null){
   try{
     const src='const {min,max}=Math;'+ptBVH+'\n'+ptPack+
       '\nonmessage=e=>{const r=ptPack(e.data.tri,e.data.mat,e.data.n);postMessage(r,[r.data.buffer,r.nodes.buffer])}';
     ptWorker=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
   }catch{ptWorker=false}
 }
 if(!ptWorker)return Promise.resolve(ptPack(arrays.tri,arrays.mat,arrays.n));
 return new Promise((done,fail)=>{
   ptWorker.onmessage=e=>done(e.data);
   ptWorker.onerror=e=>{e.preventDefault();ptWorker.terminate();ptWorker=false;fail(e)};
   ptWorker.postMessage({tri:arrays.tri,mat:arrays.mat,n:arrays.n},[arrays.tri.buffer,arrays.mat.buffer]);
 });
}
// Make the traced scene match the layout. Returns false while a background build runs.
function ptEnsureScene(now){
 if(ptGeometryDirty||!pt.want){pt.want=ptPlaced();ptGeometryDirty=false}
 const {key,list}=pt.want;
 if(key===pt.sceneKey&&pt.triTex)return true;
 if(now){
   // Do not clear the worker's slot. Its current message must still go to
   // the matching callback, even if HD builds a newer layout synchronously.
   const a=ptArrays(list);
   ptUpload(key,a.lamps,a.n,ptPack(a.tri,a.mat,a.n));
   return true;
 }
 // One worker has one onmessage handler. Coalesce edits until it replies,
 // otherwise an old mesh can arrive with the new layout's triangle count.
 if(pt.pending!=null)return false;
 pt.pending=key;
 const a=ptArrays(list);
 ptPackAsync(a).then(packed=>{
   pt.pending=null;
   if(!ptGeometryDirty&&pt.want?.key===key&&key!==pt.sceneKey)ptUpload(key,a.lamps,a.n,packed);
   ptSchedule(0);
 },()=>{pt.pending=null;ptSchedule(0)});
 return false;
}
// Binned surface-area-heuristic BVH. Left child follows its parent; leaves hold 1-8 triangles.
function ptBVH(tri,n){
 const lo=new Float32Array(n*3),hi=new Float32Array(n*3),cen=new Float32Array(n*3);
 for(let t=0;t<n;t++)for(let a=0;a<3;a++){
   const x=tri[t*9+a],y=tri[t*9+3+a],z=tri[t*9+6+a];
   lo[t*3+a]=min(x,y,z);hi[t*3+a]=max(x,y,z);cen[t*3+a]=(lo[t*3+a]+hi[t*3+a])/2;
 }
 const order=new Uint32Array(n);for(let i=0;i<n;i++)order[i]=i;
 const nodes=new Float32Array(Math.max(1,2*n)*8),B=16;
 const bc=new Uint32Array(B),bb=new Float32Array(B*6),rightArea=new Float32Array(B),rightCount=new Uint32Array(B);
 let count=0;
 const area=(a,b,c,d,e,f)=>{const x=d-a,y=e-b,z=f-c;return x<0?0:x*y+y*z+z*x};
 function build(start,end,depth){
   const id=count++,o=id*8;
   let a0=1e30,a1=1e30,a2=1e30,b0=-1e30,b1=-1e30,b2=-1e30,c0=1e30,c1=1e30,c2=1e30,d0=-1e30,d1=-1e30,d2=-1e30;
   for(let i=start;i<end;i++){
     const t=order[i]*3;
     a0=min(a0,lo[t]);a1=min(a1,lo[t+1]);a2=min(a2,lo[t+2]);b0=max(b0,hi[t]);b1=max(b1,hi[t+1]);b2=max(b2,hi[t+2]);
     c0=min(c0,cen[t]);c1=min(c1,cen[t+1]);c2=min(c2,cen[t+2]);d0=max(d0,cen[t]);d1=max(d1,cen[t+1]);d2=max(d2,cen[t+2]);
   }
   nodes[o]=a0;nodes[o+1]=a1;nodes[o+2]=a2;nodes[o+4]=b0;nodes[o+5]=b1;nodes[o+6]=b2;
   const m=end-start;
   const leaf=()=>{nodes[o+3]=start;nodes[o+7]=m;return id};
   if(m<=2||depth>36)return leaf();
   const cmin=[c0,c1,c2],cext=[d0-c0,d1-c1,d2-c2];
   let best=1e30,axis=-1,split=0;
   for(let ax=0;ax<3;ax++){
     if(cext[ax]<1e-7)continue;
     bc.fill(0);
     for(let b=0;b<B;b++){bb[b*6]=bb[b*6+1]=bb[b*6+2]=1e30;bb[b*6+3]=bb[b*6+4]=bb[b*6+5]=-1e30}
     const scale=B/cext[ax];
     for(let i=start;i<end;i++){
       const t=order[i]*3;
       const b=min(B-1,((cen[t+ax]-cmin[ax])*scale)|0),q=b*6;
       bc[b]++;
       bb[q]=min(bb[q],lo[t]);bb[q+1]=min(bb[q+1],lo[t+1]);bb[q+2]=min(bb[q+2],lo[t+2]);
       bb[q+3]=max(bb[q+3],hi[t]);bb[q+4]=max(bb[q+4],hi[t+1]);bb[q+5]=max(bb[q+5],hi[t+2]);
     }
     let r0=1e30,r1=1e30,r2=1e30,s0=-1e30,s1=-1e30,s2=-1e30,rc=0;
     for(let b=B-1;b>0;b--){
       const q=b*6;rc+=bc[b];
       r0=min(r0,bb[q]);r1=min(r1,bb[q+1]);r2=min(r2,bb[q+2]);s0=max(s0,bb[q+3]);s1=max(s1,bb[q+4]);s2=max(s2,bb[q+5]);
       rightArea[b]=area(r0,r1,r2,s0,s1,s2);rightCount[b]=rc;
     }
     let l0=1e30,l1=1e30,l2=1e30,k0=-1e30,k1=-1e30,k2=-1e30,lc=0;
     for(let b=0;b<B-1;b++){
       const q=b*6;lc+=bc[b];
       l0=min(l0,bb[q]);l1=min(l1,bb[q+1]);l2=min(l2,bb[q+2]);k0=max(k0,bb[q+3]);k1=max(k1,bb[q+4]);k2=max(k2,bb[q+5]);
       if(!lc||!rightCount[b+1])continue;
       const cost=lc*area(l0,l1,l2,k0,k1,k2)+rightCount[b+1]*rightArea[b+1];
       if(cost<best){best=cost;axis=ax;split=b+1}
     }
   }
   const parent=area(a0,a1,a2,b0,b1,b2);
   if(axis<0){
     if(m<=8)return leaf();
     axis=cext.indexOf(max(...cext));split=-1;
   }else if(m<=8&&.5+best/max(parent,1e-12)>=m)return leaf();
   let mid=start;
   if(split>=0){
     const scale=B/cext[axis];
     let j=end-1;
     while(mid<=j){
       const b=min(B-1,((cen[order[mid]*3+axis]-cmin[axis])*scale)|0);
       if(b<split)mid++;else{const t=order[mid];order[mid]=order[j];order[j]=t;j--}
     }
   }
   if(mid<=start||mid>=end)mid=(start+end)>>1;
   build(start,mid,depth+1);
   const right=build(mid,end,depth+1);
   nodes[o+3]=right;nodes[o+7]=-(axis+1);
   return id;
 }
 build(0,n,0);
 return {order,nodes,count};
}
function ptMaterials(){
 const data=new Float32Array(materials.length*4);
 materials.forEach((m,i)=>{
   const rgb=rgbFor(m),k=kindFor(m),warm=k===2?[1.023,.952,.865]:[1,1,1];
   for(let c=0;c<3;c++)data[i*4+c]=min(.92,(rgb[c]*warm[c])**2);
   data[i*4+3]=k;
 });
 const key=data.join();
 if(key===pt.matKey&&pt.matTex)return;
 if(pt.matTex)gl.deleteTexture(pt.matTex);
 pt.matTex=ptTexture(PTU.mat,gl.RGBA32F,materials.length,1);
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,materials.length,1,gl.RGBA,gl.FLOAT,data);
 gl.activeTexture(gl.TEXTURE0);pt.matKey=key;
}
// The light grid: probes about 20 cm apart over the whole flat, baked from the same
// scene and lights as the HD view. It holds the light that bounces between surfaces.
const PTG={lo:[0,0,0],n:[41,12,46]};
PTG.step=[8.1/41,2.36/12,9.2/46];
const PT_PASSES=10;
function ptGridTargets(){
 if(pt.gridFbo)return;
 const w=PTG.n[0],h=PTG.n[1]*PTG.n[2],tex=()=>ptTexture(PTU.probeR,gl.RGBA16F,w,h);
 pt.grid=[[tex(),tex(),tex(),tex()],[tex(),tex(),tex(),tex()]];pt.vis=[tex(),tex()];
 pt.gridFbo=pt.grid.map(set=>ptFramebuffer(set));pt.visFbo=ptFramebuffer(pt.vis);
 // The last finished grid, for the other views: they keep it while a new one bakes.
 pt.show=[tex(),tex(),tex(),tex(),tex()];pt.showFbo=gl.createFramebuffer();
 pt.cur=0;pt.bakeRows=32;pt.bakeTimed=false;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);
}
// Scene textures, lights and grid for the trace, probe and bake programs.
function ptSceneUniforms(prog,light,grid){
 const u=prog.u,set=pt.grid[pt.cur];
 [['triTex',PTU.tri,pt.triTex],['nodeTex',PTU.node,pt.nodeTex],['matTex',PTU.mat,pt.matTex],['garden',6,garden],
  ['probeR',PTU.probeR,grid&&set[0]],['probeG',PTU.probeG,grid&&set[1]],['probeB',PTU.probeB,grid&&set[2]],['probeS',PTU.probeS,grid&&set[3]],
  ['probeVis0',PTU.vis0,grid&&pt.vis[0]],['probeVis1',PTU.vis1,grid&&pt.vis[1]]]
   .forEach(([k,unit,t])=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t||null);if(u[k])gl.uniform1i(u[k],unit)});
 gl.uniform3fv(u.sunDir,light.sunDir);gl.uniform3fv(u.sunLight,light.sunLight);gl.uniform1f(u.sunCos,Math.cos(.012));
 gl.uniform1f(u.envGain,light.envGain);gl.uniform1f(u.envGrey,light.envGrey);gl.uniform3fv(u.envTint,light.envTint);
 gl.uniform3fv(u.lightWeights,light.weights);gl.uniform1i(u.lampCount,light.lamps.length);
 const pack=f=>{const a=new Float32Array(48);light.lamps.forEach((l,i)=>a.set(f(l),i*4));return a};
 gl.uniform4fv(u['lampBox[0]'],pack(l=>[...l.centre,min(...l.size)/2]));
 gl.uniform4fv(u['lampSize[0]'],pack(l=>[...l.size,l.sixArm?1:0]));
 gl.uniform4fv(u['lampPower[0]'],pack(l=>[...l.power,0]));
 gl.uniform3fv(u.gridLo,PTG.lo);gl.uniform3fv(u.gridStep,PTG.step);gl.uniform3iv(u.gridN,PTG.n);
}
function ptBakeKey(light){
 return pt.sceneKey+'|'+pt.matKey+'|'+JSON.stringify([light.sunDir,light.sunLight,light.envGain,light.envGrey,light.envTint,light.weights,light.lamps]);
}
function ptBakeStart(key){
 ptGridTargets();
 pt.bakeKey=key;pt.bakePass=0;pt.bakeRow=0;pt.cur=0;
 const W=PTG.n[0],H=PTG.n[1]*PTG.n[2];
 gl.bindFramebuffer(gl.FRAMEBUFFER,pt.gridFbo[0]);gl.viewport(0,0,W,H);
 for(let i=0;i<4;i++)gl.clearBufferfv(gl.COLOR,i,[0,0,0,0]);
 if(pt.visKey!==pt.sceneKey){
   gl.useProgram(pt.probe.p);ptSceneUniforms(pt.probe,ptLighting([0,0,0]),false);
   gl.bindFramebuffer(gl.FRAMEBUFFER,pt.visFbo);gl.drawArrays(gl.TRIANGLES,0,3);
   pt.visKey=pt.sceneKey;
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
const ptBakeReady=()=>pt.bakePass>=PT_PASSES;
// The lighting a grid was baked for, without the layout: the views keep using a grid
// after furniture moves, but not after the lighting or the sun's direction changes.
const ptLightKey=light=>JSON.stringify([light.sunDir,light.sunLight,light.envGain,light.envGrey,light.envTint,light.weights]);
// Copy the finished grid for the views, with an exposure and white balance for them
// estimated from the probes around the room, as the HD view meters its image.
function ptShowBake(light){
 const W=PTG.n[0],H=PTG.n[1]*PTG.n[2];
 const sources=[[pt.gridFbo[pt.cur],0],[pt.gridFbo[pt.cur],1],[pt.gridFbo[pt.cur],2],[pt.visFbo,0],[pt.visFbo,1]];
 const data=sources.map(([fbo,i],k)=>{
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fbo);gl.readBuffer(gl.COLOR_ATTACHMENT0+i);
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,pt.showFbo);
   gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,pt.show[k],0);
   gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
   gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
   const a=new Float32Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.FLOAT,a);return a;
 });
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,pt.gridFbo[pt.cur]);gl.readBuffer(gl.COLOR_ATTACHMENT3);
 const sun=new Float32Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.FLOAT,sun);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const [R,G,B,vis0,vis]=data,eye=ptEye(),[nx,ny,nz]=PTG.n,lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
 // Probes in the gaps outside the flat's walls see no light and would darken the
 // outside faces of those walls. Keep only probes reachable from a room through free space.
 const at=(x,y,z)=>x+(y+ny*z)*nx,reach=new Uint8Array(nx*ny*nz),queue=[];
 for(const r of rooms){
   const c=[r[2],1.6,r[3]].map((v,j)=>Math.round((v-PTG.lo[j])/PTG.step[j]-.5)),i=at(...c);
   if(vis[i*4+2]>.5&&!reach[i]){reach[i]=1;queue.push(c)}
 }
 // Free distance towards each neighbour: vis0 holds −x, +x, −z, +z and vis −y, +y.
 const links=[[0,-1,vis0,0],[0,1,vis0,1],[1,-1,vis,0],[1,1,vis,1],[2,-1,vis0,2],[2,1,vis0,3]];
 while(queue.length){
   const c=queue.pop(),i=at(...c);
   for(const [axis,dir,v,channel] of links){
     if(v[i*4+channel]<.9*PTG.step[axis])continue;
     const n=c.slice();n[axis]+=dir;
     if(n[axis]<0||n[axis]>=PTG.n[axis])continue;
     const j=at(...n);
     if(reach[j]||vis[j*4+2]<.5)continue;
     reach[j]=1;queue.push(n);
   }
 }
 for(let i=0;i<nx*ny*nz;i++)if(!reach[i])vis[i*4+2]=0;
 gl.activeTexture(gl.TEXTURE0+PTU.vis1);gl.bindTexture(gl.TEXTURE_2D,pt.show[4]);
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W,H,gl.RGBA,gl.FLOAT,vis);gl.activeTexture(gl.TEXTURE0);
 const RGB=[R,G,B];
 pt.raster={key:ptLightKey(light),...ptMeter((k,c)=>k<3?RGB[k][c*4]:k===3?vis[c*4+2]:sun[c*4],light,eye)};
 pt.shownKey=pt.bakeKey;
}
// Exposure and white balance for the views, from the probes within 2.4 m of the eye.
// The HD meter averages log brightness and colour per pixel; here per probe.
// get(k,probe): k 0-2 the red, green and blue grid term, 3 inside the flat, 4 sun seen.
function ptMeter(get,light,eye){
 const [nx,ny,nz]=PTG.n,lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
 let logs=0,count=0;const mean=[0,0,0];
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const c=x+(y+ny*z)*nx,px=(x+.5)*PTG.step[0],py=(y+.5)*PTG.step[1],pz=(z+.5)*PTG.step[2];
   if(get(3,c)<.5||py<.3||py>2.1||hypot(px-eye[0],pz-eye[2])>2.4)continue;
   // Average irradiance over all facings: the grid term, and a quarter of the sun it sees.
   const s=get(4,c),E=[0,1,2].map(k=>PI*get(k,c)+.25*light.sunLight[k]*s);
   const l=max(1e-5,lum(E));
   logs+=Math.log(.45*l/PI);E.forEach((v,k)=>mean[k]+=.7*v/l+.3);count++;
 }
 const W0=max(1e-5,lum(mean)),wb=mean.map(v=>1+light.neutral*(W0/max(v,1e-5)-1)),wl=lum(wb);
 return {exposure:count?light.key/Math.exp(logs/count):1,balance:wb.map((v,k)=>v/wl*light.balance[k]),sun:light.sunLight};
}
// Light grids baked on a desktop for the default layout (tools/bake-grid.js): phones and
// iPads light the views from these instead of baking, and a desktop uses them until its
// own bake is ready. One grid per lighting; sunlight has one per window the sun comes in by.
let bakedGrid=null;
const halfFloat=h=>{const e=h>>10&31,m=h&1023,s=h>>15?-1:1;return e?e===31?(m?NaN:s*Infinity):s*2**(e-15)*(1+m/1024):s*m*5.960464477539063e-8};
async function loadBakedGrid(b64){
 if(!b64)return;
 const zipped=Uint8Array.from(atob(b64),x=>x.charCodeAt(0));
 const bytes=new Uint8Array(await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 const n=new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+n)));
 if(meta.n.join()!==PTG.n.join())throw Error('grid size differs');
 const planes=bytes.subarray(4+n),count=planes.length/2,u=new Uint16Array(count);
 for(let i=0;i<count;i++)u[i]=planes[i]|planes[count+i]<<8;
 const cells=PTG.n[0]*PTG.n[1]*PTG.n[2],W=PTG.n[0],H=PTG.n[1]*PTG.n[2];
 let at=0;const take=k=>u.subarray(at,at+=k);
 const grid={vis0:take(cells*4),vis:take(cells*4),setups:meta.setups.map(s=>({...s,R:take(cells*4),G:take(cells*4),B:take(cells*4),sun:take(cells)})),current:-1};
 if(at!==count)throw Error('grid data size differs');
 grid.tex=[0,1,2,3,4].map(()=>{
   const t=ptTexture(PTU.probeR,gl.RGBA16F,W,H);return t;
 });
 const upload=(t,data)=>{gl.activeTexture(gl.TEXTURE0+PTU.probeR);gl.bindTexture(gl.TEXTURE_2D,t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W,H,gl.RGBA,gl.HALF_FLOAT,data)};
 upload(grid.tex[3],grid.vis0);upload(grid.tex[4],grid.vis);
 grid.upload=upload;gl.activeTexture(gl.TEXTURE0);
 bakedGrid=grid;
}
function bakedRaster(){
 const g=bakedGrid;if(!g)return null;
 const eye=ptEye(),choice=$('lighting').selectedIndex,bed=eye[0]>3.55&&eye[2]<6.21;
 const s=g.setups.findIndex(x=>x.choice===choice&&(choice!==0||x.bed===bed));
 if(s<0)return null;
 const S=g.setups[s],RGB=[S.R,S.G,S.B];
 if(g.current!==s){RGB.forEach((d,k)=>g.upload(g.tex[k],d));gl.activeTexture(gl.TEXTURE0);g.current=s;g.meterKey=null}
 // Meter at the centre of the room the eye is in, so walking keeps one exposure per room.
 const r=walkRooms[roomName(eye[0],eye[2])],spot=r!=null?[rooms[r][2],1.6,rooms[r][3]]:eye,key=s+'|'+spot.join();
 if(g.meterKey!==key){
   g.meterKey=key;
   g.raster=ptMeter((k,c)=>halfFloat(k<3?RGB[k][c*4]:k===3?g.vis[c*4+2]:S.sun[c]),ptLighting(spot),spot);
 }
 return {tex:g.tex,raster:g.raster};
}
// The views: grid, exposure and white balance, when a grid for this lighting is ready.
function ptRasterLight(u,plan){
 const units=[['probeR',PTU.probeR],['probeG',PTU.probeG],['probeB',PTU.probeB],['probeVis0',PTU.vis0],['probeVis1',PTU.vis1]];
 // Point the grid samplers at their own units even when unused: left on unit 0 they
 // would share it with a sampler of another type, and WebGL would refuse to draw.
 units.forEach(([k,unit])=>gl.uniform1i(u[k],unit));
 // This device's own bake for the current lighting, otherwise the baked-in grid.
 let src=null;
 if(!plan){
   if(pt.raster&&pt.ok&&ptLightKey(ptLighting(ptEye()))===pt.raster.key)src={tex:pt.show,raster:pt.raster};
   else src=bakedRaster();
 }
 gl.uniform1i(u.probeLight,!!src);
 if(!src)return false;
 units.forEach(([,unit],i)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,src.tex[i])});
 gl.uniform3fv(u.gridLo,PTG.lo);gl.uniform3fv(u.gridStep,PTG.step);gl.uniform3iv(u.gridN,PTG.n);
 gl.uniform3fv(u.sunColour,src.raster.sun);gl.uniform1f(u.rasterExposure,src.raster.exposure);gl.uniform3fv(u.rasterBalance,src.raster.balance);
 gl.activeTexture(gl.TEXTURE0);
 return true;
}
// Run bake passes in bands of probe rows. In the background, one band about 8 ms long
// at a time; when the HD view needs it, all the remaining bands at once.
function ptBakeStep(light,all){
 const W=PTG.n[0],H=PTG.n[1]*PTG.n[2],{p,u}=pt.bake;
 gl.useProgram(p);ptSceneUniforms(pt.bake,light,true);gl.uniform1i(u.rays,touchScreen()?32:64);
 gl.viewport(0,0,W,H);gl.enable(gl.SCISSOR_TEST);
 const px=new Float32Array(4);
 do{
   const k=pt.bakePass,rows=min(pt.bakeRows,H-pt.bakeRow),timing=!pt.bakeTimed&&k===1&&pt.bakeRow===0;
   gl.uniform1f(u.blend,k<3?1:1/(k-1));gl.uniform1f(u.passIndex,k);
   gl.bindFramebuffer(gl.FRAMEBUFFER,pt.gridFbo[1-pt.cur]);
   if(timing)gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);
   const t0=performance.now();
   gl.scissor(0,pt.bakeRow,W,rows);gl.drawArrays(gl.TRIANGLES,0,3);
   if(timing){
     gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);
     pt.bakeRows=Math.max(4,min(H,Math.floor(rows*8/max(1,performance.now()-t0))));pt.bakeTimed=true;
   }
   pt.bakeRow+=rows;
   if(pt.bakeRow>=H){
     pt.bakeRow=0;pt.bakePass++;pt.cur=1-pt.cur;
     ptSceneUniforms(pt.bake,light,true);
   }
 }while(all&&!ptBakeReady());
 gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);
 if(ptBakeReady()&&pt.shownKey!==pt.bakeKey)ptShowBake(light);
 return ptBakeReady();
}
// Prepare the light grid in the background, for the room on screen. The HD view
// traces with it and the other views are lit from it.
let ptIdleTimer=0;
function ptSchedule(delay=600){
 clearTimeout(ptIdleTimer);
 if(sceneReady&&(!pt.checked||pt.ok))ptIdleTimer=setTimeout(ptIdle,delay);
}
// The room the lighting is set up for: where the walk is, the room in Rooms, otherwise
// the living room. The sun comes through the bedroom window when this is in the bedroom.
function ptEye(){
 const i=mode==='walk'?-1:mode==='room'?({living:0,open:0,kitchen:1,bedroom:2,walkin:3,office:4,shower:5,hall:6})[studioRoom]??0:0;
 return i<0?[walkPos[0],1.6,walkPos[1]]:[rooms[i][2],1.6,rooms[i][3]];
}
function bedroomSun(){const [x,,z]=ptEye();return x>3.55&&z<6.21}
function ptIdle(){
 ptIdleTimer=0;
 if(!sceneReady||hd||!ptSupported())return;
 if(drag||keys.size||frame)return ptSchedule(300);
 try{
   if(!ptEnsureScene(false))return;
   ptMaterials();
   const light=ptLighting(ptEye()),key=ptBakeKey(light);
   if(pt.bakeKey!==key)ptBakeStart(key);
   const shown=pt.shownKey;
   if(!ptBakeStep(light,false))ptIdleTimer=setTimeout(ptIdle,24);
   else if(pt.shownKey!==shown)update();
 }catch(e){console.warn('HD preparation stopped:',e.message)}
}
// Lights for the current lighting choice: a sun, the sky through the windows and the fittings.
function ptLighting(eye){
 const choice=$('lighting').selectedIndex,night=choice===2,soft=choice===1;
 const bed=eye[0]>3.55&&eye[2]<6.21,slope=bed?[.33,2.14]:[2.55,-.656];
 const l=hypot(slope[0],1,slope[1]);
 const lamps=[];
 for(const f of pt.lamps||[]){
   const c=f.category,centre=f.lo.map((v,i)=>(v+f.hi[i])/2),size=f.lo.map((v,i)=>max(.02,f.hi[i]-v));
   const sconce=/sconce|wall light/i.test(c)||centre[1]<1.9;
   const watts=c==='upper'?.014:centre[1]<1?.008:sconce?(soft?.063:.014):soft?.30:.05;
   lamps.push({centre,size,power:watts,sixArm:/^fit:light-.*:listed$/.test(c)});
 }
 // Rooms without a bulb in the model keep the ceiling lights of the raster view.
 const has=(x0,z0,x1,z1)=>lamps.some(({centre:[x,,z]})=>x>x0&&x<x1&&z>z0&&z<z1);
 for(const [x,y,z,w,zone] of [[4.65,2.28,6.78,.035,[2.6,6.21,6.7,8.1]],[3.64,2.3,7.84,.035,[2.59,7.34,4.4,9.2]],[5.2,2.2,3.6,.035,[3.55,0,6.7,6.21]]])
   if(!has(...zone))lamps.push({centre:[x,y,z],size:[.25,.04,.25],power:w});
 const warm=[1,.74,.46];
 return {
   sunDir:[-slope[0]/l,1/l,-slope[1]/l],
   sunLight:soft||night?[0,0,0]:[1,.86,.69].map(v=>v*20),
   envGain:night?.035:soft?5.3:4,envGrey:soft?.53:night?.3:0,
   envTint:night?[.45,.6,1]:soft?[.97,1,1.04]:[1,1,1],
   weights:[soft||night?0:1,night?.25:1,lamps.length?night?1.5:soft?1:.25:0],
   lamps:lamps.slice(0,12).map(f=>({...f,power:warm.map(v=>v*f.power*(night?1:.85))})),
   key:night?.16:soft?.836:.34,windowGain:night?2:soft?.61:.36,neutral:night?.35:soft?.65:.55,balance:night?[1.03,1,.95]:soft?[1.104,1,.91]:[1.045,1,.94]
 };
}
function ptRender(sample,eye,use){
 const W=view.width,H=view.height;
 // Anything the background preparation has not finished is done now.
 const prep=performance.now();
 if(sample===0){
   if(pt.w!==W||pt.h!==H||!pt.gFbo)ptTargets(W,H);
   ptEnsureScene(true);ptMaterials();
 }
 const light=ptLighting(eye);
 if(sample===0){
   const key=ptBakeKey(light);
   if(pt.bakeKey!==key)ptBakeStart(key);
   if(!ptBakeReady())ptBakeStep(light,true);
   pt.prepTime=performance.now()-prep;pt.n=0;
 }
 // 1. G-buffer at a new subpixel offset, so edges and texture detail antialias as samples accumulate.
 gl.bindFramebuffer(gl.FRAMEBUFFER,pt.gFbo);gl.viewport(0,0,W,H);
 gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);gl.clearBufferfv(gl.COLOR,1,[0,1,0,1]);gl.clearBufferfv(gl.COLOR,2,[0,0,0,-1]);
 gl.clearBufferfv(gl.DEPTH,0,[1]);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
 use(mesh);
 const jx=(.5+sample*.7548776662)%1-.5,jy=(.5+sample*.5698402910)%1-.5;
 gl.uniform2f(mesh.u.subpixel,2*jx/W,2*jy/H);
 gl.uniform1i(mesh.u.gbuffer,1);gl.uniform1i(mesh.u.plan,0);gl.uniform1i(mesh.u.fromArea,0);
 gl.uniform1i(mesh.u.clipping,0);gl.uniform1i(mesh.u.reflecting,0);gl.uniform1i(mesh.u.hasMirror,0);
 gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,garden);gl.uniform1i(mesh.u.garden,6);
 gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,surfaces);gl.uniform1i(mesh.u.surfaces,8);
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,skyDepth.texture);gl.uniform1i(mesh.u.lightDepth,3);
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,floorDepth.texture);gl.uniform1i(mesh.u.floorDepth,5);
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,areaDepth.texture);gl.uniform1i(mesh.u.areaDepth,7);
 ptGBuffer=true;
 try{drawMeshes(mesh.u,10,false)}finally{ptGBuffer=false}
 gl.uniform1i(mesh.u.gbuffer,0);
 gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 // 2. One path per pixel, blended into the running means.
 const {p:tp,u:tu}=pt.trace;
 gl.useProgram(tp);
 ptSceneUniforms(pt.trace,light,true);
 [['gAlbedo',PTU.albedo,pt.gTex[0]],['gNormal',PTU.normal,pt.gTex[1]],['gPlace',PTU.place,pt.gTex[2]]]
   .forEach(([k,unit,t])=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(tu[k],unit)});
 gl.uniform3fv(tu.eye,eye);gl.uniform1f(tu.frameIndex,sample);gl.uniform1i(tu.useCache,pt.useCache===false?0:1);
 gl.uniform1f(tu.lampPick,light.weights[2]>=light.weights[1]?1:sample%3===0?1/3:0);
 gl.bindFramebuffer(gl.FRAMEBUFFER,pt.aFbo);gl.viewport(0,0,W,H);
 gl.enable(gl.BLEND);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);gl.blendColor(0,0,0,1/(pt.n+1));
 gl.enable(gl.SCISSOR_TEST);
 // Time the first band of samples 1 and 2 (sample 0 includes shader compilation),
 // then size the bands so no single draw keeps the GPU busy for long.
 const timing=pt.timed<2&&pt.n>0,px=new Float32Array(4);
 if(timing)gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);
 const t0=performance.now();
 for(let y=0;y<H;y+=pt.rows){
   const rows=min(pt.rows,H-y);
   gl.scissor(0,y,W,rows);gl.drawArrays(gl.TRIANGLES,0,3);
   if(timing&&y===0){
     gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);
     const ms=performance.now()-t0;pt.timed++;
     pt.rows=Math.max(16,min(H,Math.floor(rows*(ms>120?90/ms:1))));
   }
 }
 gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);
 pt.n++;
 // Denoising and display take a third of a sample, so after the first few samples
 // the image is refreshed every fourth one, and always for the last.
 if(pt.n<=4||pt.n%4===0||pt.n>=ptTarget())ptPresent(light,eye);
}
function ptPresent(light,eye){
 const W=pt.w,H=pt.h;
 const bind=(prog,list)=>{gl.useProgram(prog.p);list.forEach(([k,unit,t])=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(prog.u[k],unit)})};
 const acc=[['accDiffuse',PTU.diffuse,pt.aTex[0]],['accSpecular',PTU.specular,pt.aTex[1]],['accAlbedo',PTU.accAlbedo,pt.aTex[2]]];
 // Demodulate into ping, then five filter passes alternating ping and pong.
 bind(pt.prep,acc);gl.uniform1f(pt.prep.u.count,pt.n);
 gl.bindFramebuffer(gl.FRAMEBUFFER,pt.fFbo0);gl.viewport(0,0,W,H);gl.drawArrays(gl.TRIANGLES,0,3);
 const passes=pt.n<64?5:pt.n<192?4:3;
 const pixelAngle=2*Math.tan(PI*.19)/H/zoom/photoLensFit(W/H);
 let from=0;
 for(let i=0;i<passes;i++){
   bind(pt.filter,[['src',from?PTU.pong:PTU.ping,pt.fTex[from]],['gNormal',PTU.normal,pt.gTex[1]],['gPlace',PTU.place,pt.gTex[2]]]);
   gl.uniform1i(pt.filter.u.stride,1<<i);gl.uniform1f(pt.filter.u.pixelAngle,pixelAngle);gl.uniform3fv(pt.filter.u.eye,eye);
   gl.bindFramebuffer(gl.FRAMEBUFFER,from?pt.fFbo0:pt.fFbo1);gl.drawArrays(gl.TRIANGLES,0,3);
   from=1-from;
 }
 // Glossy reflections: three short passes, wider only on rougher finishes.
 let gloss=['src',PTU.specular,pt.aTex[1]];
 [[1,.1],[2,.18],[4,.3]].forEach(([stride,threshold],i)=>{
   bind(pt.gloss,[gloss,['gAlbedo',PTU.albedo,pt.gTex[0]],['gNormal',PTU.normal,pt.gTex[1]],['gPlace',PTU.place,pt.gTex[2]]]);
   gl.uniform1i(pt.gloss.u.stride,stride);gl.uniform1f(pt.gloss.u.threshold,threshold);
   gl.uniform1f(pt.gloss.u.pixelAngle,pixelAngle);gl.uniform3fv(pt.gloss.u.eye,eye);
   gl.bindFramebuffer(gl.FRAMEBUFFER,i%2?pt.sFbo1:pt.sFbo0);gl.drawArrays(gl.TRIANGLES,0,3);
   gloss=['src',i%2?PTU.gloss1:PTU.gloss0,pt.sTex[i%2]];
 });
 const specular=['accSpecular',gloss[1],gloss[2]];
 // Exposure from the interior, ignoring the view through the windows.
 bind(pt.meter,[acc[0],acc[1],['gPlace',PTU.place,pt.gTex[2]]]);
 gl.bindFramebuffer(gl.FRAMEBUFFER,pt.mFbo);gl.viewport(0,0,128,128);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.activeTexture(gl.TEXTURE0+PTU.meter);gl.bindTexture(gl.TEXTURE_2D,pt.mTex);gl.generateMipmap(gl.TEXTURE_2D);
 const filtered=['filtered',from?PTU.pong:PTU.ping,pt.fTex[from]],meter=['meter',PTU.meter,pt.mTex];
 const look=prog=>{gl.uniform1f(prog.u.key,light.key);gl.uniform1f(prog.u.windowGain,light.windowGain);gl.uniform1f(prog.u.neutral,light.neutral)};
 bind(pt.glow,[filtered,acc[2],specular,meter]);look(pt.glow);
 gl.bindFramebuffer(gl.FRAMEBUFFER,pt.glowFbo);gl.viewport(0,0,pt.gw,pt.gh);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.activeTexture(gl.TEXTURE0+PTU.glow);gl.bindTexture(gl.TEXTURE_2D,pt.glowTex);gl.generateMipmap(gl.TEXTURE_2D);
 bind(pt.compose,[filtered,acc[2],specular,meter,['glow',PTU.glow,pt.glowTex],['gPlace',PTU.place,pt.gTex[2]]]);look(pt.compose);
 gl.uniform3fv(pt.compose.u.balance,light.balance);gl.uniform1f(pt.compose.u.bloom,.027);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.activeTexture(gl.TEXTURE0);
}
// If the graphics card resets, reload in the simpler lighting (no path tracer, no light
// grid) and keep the current layout. The background bake counts as well as the HD view,
// otherwise the reload would bake again and reset again. Reload once a session at most.
view.addEventListener('webglcontextlost',e=>{
 e.preventDefault();
 let again=false;
 try{
   again=sessionStorage.getItem('2cc.lost')==='1';sessionStorage.setItem('2cc.lost','1');
   sessionStorage.setItem('2cc.recover',JSON.stringify({state:snapshot(),raster:pt.ok}));
 }catch{}
 if(again)return fail(Error('The 3D view stopped again. Close the browser fully (swipe it away in the app switcher) and open the page again.'));
 setTimeout(()=>location.reload(),200);
});
function ptRecover(){
 let saved=null;
 try{saved=JSON.parse(sessionStorage.getItem('2cc.recover'));sessionStorage.removeItem('2cc.recover')}catch{}
 if(!saved)return;
 try{
   if(saved.raster)sessionStorage.setItem('2cc.raster','1');
   restore(saved.state);
 }catch{}
 if(saved.raster)setTimeout(()=>toast('The graphics card reset, so HD view now uses simpler lighting.'),1500);
 return true;
}
