const view=$('view'),overlay=$('overlay'),ctx=overlay.getContext('2d'),mini=$('map').getContext('2d');
const gl=view.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
if(!gl)throw Error('WebGL 2 is unavailable. Open the file in Chrome or Edge with graphics acceleration enabled.');
const {sin,cos,min,max,PI,hypot}=Math,clamp=(x,a,b)=>max(a,min(x,b));
const choices=__CHOICES__;
const schemes=[
 {pick:[0,0,0,0,0,0,0,0],palette:0,note:'Grey sofa, breakfast bar, king bed and desk. The furniture is estimated from listing photos.'},
 {pick:[1,2,2,0,2,1,1,0],palette:1,note:'Try this first for more room to move. A loveseat, small bistro table and nesting tables keep the centre open.'},
 {pick:[2,1,1,1,1,2,0,0],palette:2,note:'For evenings together. A longer olive sofa faces the TV, with a round oak table and softer warm finishes.'},
 {pick:[3,3,3,0,0,0,2,0],palette:3,note:'A wider work surface, two dining chairs and an upholstered footrest. The main bedroom keeps its king bed.'},
 {pick:[4,0,1,2,1,1,3,0],palette:1,note:'A single bed replaces the desk for overnight visitors. Two lounge chairs leave a gap between seats.'},
 {palette:0,note:'LISABO dining table and two ash chairs, a sage LANDSKRONA sofa and a dark oak coffee table. Select a piece to change it.'}
];
const favouritesKey='2cc.studio.saved.2';
let favourite=null;
try{favourite=JSON.parse(localStorage.getItem(favouritesKey)||localStorage.getItem('2cc.study.favourite.1'))}catch{}
$('recall').disabled=!favourite;
const rooms=[
 ['Living room','5.38 × 3.48',2.98,5.57,-.46,.17],
 ['Kitchen','L-shaped',2.84,3.46,-.58,.23],
 ['Main bedroom','5.28 × 3.02',4.16,5.34,.42,.19],
 ['Walk-in wardrobe','Off bedroom',5.22,2.41,1.56,.10],
 ['Office / bed 2','2.87 × 2.44',2.13,6.64,-2.46,.24],
 ['Shower room','',3.94,7.62,-2.67,.25],
 ['Entrance hall','',6.22,6.73,-PI/2,.08]
];
const swatches=['Plaster','Floor','Cabinets'];
// Palette 0 follows the listing photos: off-white walls, pale oak boards, latte kitchen.
const palettes=[['#eeece6','#d8cbb6','#d2c3b3'],['#e7e6d9','#c5a380','#768577'],['#eed9cb','#936d51','#a96149'],['#f1f1ec','#dbcdb8','#354d58']];
let mode='orbit',yaw,pitch,centre,zoom,walkPos,walkIndex=0,activeFurniture=true,measuring=false,
    points=[],pointer,drag,frame=0,last=0,sceneReady=false,ratio=1,width=1,height=1,span=10,
    parts=[],materials=[],targets=[],keys=new Set();
const pressed=(id,x)=>$(id).setAttribute('aria-pressed',String(x));
function program(v,f){
 const p=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);
 }
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const u={};
 for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
  const k=gl.getActiveUniform(p,i).name;u[k]=gl.getUniformLocation(p,k);
 }
 return {p,u};
}
const mesh=program(meshVS,meshFS),post=program(postVS,postFS),fbo=gl.createFramebuffer();
const byLayer={};
// One VAO per shared primitive. The depth pass is reused while orbiting.
const shadow=program(meshVS,shadowFS), lightBuffer=gl.createFramebuffer(),lightTex=gl.createTexture();
const shadowSize=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
gl.bindTexture(gl.TEXTURE_2D,lightTex);
gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,shadowSize,shadowSize);
for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
gl.bindFramebuffer(gl.FRAMEBUFFER,lightBuffer);
gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,lightTex,0);
gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Daylight depth buffer unavailable');
gl.bindFramebuffer(gl.FRAMEBUFFER,null);
gl.bindTexture(gl.TEXTURE_2D,null);
let dirtyLight=true,doc,bin;
function changed(){dirtyLight=true;update()}
function rgbFor(m){
 const tone=bathMaterial(m)||fitMaterial(m)?.colour;
 if(tone)return [1,3,5].map(i=>parseInt(tone.slice(i,i+2),16)/255);
 const i=swatches.indexOf(m.name);
 if(i<0)return m.extras.srgb;
 const hex=$('col'+i).value;
 return [1,3,5].map(j=>parseInt(hex.slice(j,j+2),16)/255);
}
function drawMeshes(u,cut,depthOnly,reflection=false){
 gl.uniform1i(u.depthOnly,depthOnly);
 const room=mode==='room'&&!inBath(),near=depthOnly?new Set():nearWalls();
 function drawPart(item,it=null,id=0){
   const c=item.category;
   // Fittings follow the rules of the layer they stand in for (storage, upper, ...).
   const rule=isFit(c)?fitSlots[c.split(':')[1]].cat:c;
   if(depthOnly&&['ceiling','overhead','windows','sills'].includes(rule))return;
   let low=10;
   if(near.has(item.side)){
     // The wall nearest the camera is cut away; anything above the cut goes with it.
     if(hideNear.includes(rule)||item.minY>NEAR_CUT)return;
     low=NEAR_CUT;
   }
   const {move,turn,size}=pose(it);
   gl.uniform2fv(u.translation,move);gl.uniform2fv(u.rotation,turn);gl.uniform3fv(u.resizeMesh,size);
   if(!depthOnly){
     const m=materials[item.material];
     gl.uniform1f(u.pick,id/255);
     gl.uniform3fv(u.tint,rgbFor(m));gl.uniform1i(u.kind,kindFor(m));
   }
   gl.uniform1f(u.elevate,bathOffset(c));
   gl.uniform1f(u.cut,room?low:(c==='walls'||(c.startsWith('bath:shell:')&&!c.endsWith('floor')))&&cut<2.36?cut:10);
   gl.uniform1f(u.shrink,cut<2.36&&['storage','doors','trim','tall'].includes(rule)?(rule==='trim'?cut/2.42:rule==='doors'?cut/2.7:max(.32,cut/2.36)):1);
   gl.bindVertexArray(item.vao);gl.drawElements(gl.TRIANGLES,item.count,gl.UNSIGNED_INT,item.start);
 }
 const glass=[];
 for(const item of parts){
   const k=item.category;
   if(isBath(k)){
     if(room)continue;
     if(!bathVisible(k)&&!(reflection&&k==='bath:shell:return'))continue;
     if(k.endsWith(':glass')){if(!depthOnly&&!reflection)glass.push(item);continue}
     const slot=k.split(':')[1];
     const id=inBath()?bathSlots.indexOf(slot)+1:255;
     drawPart(item,null,id);
   }else if(isFit(k)){
     if(!inBath()&&!reflection&&fitShown(k))drawPart(item,null,181+fitOrder.indexOf(k.split(':')[1]));
   }else if(!inBath()&&!reflection&&!k.includes(':')&&visible(k))drawPart(item);
 }
 if(!inBath()&&!reflection&&activeFurniture)pieces.forEach((it,j)=>{
    for(const p of byLayer[it.key])drawPart(p,it,j+1);
    if(styled&&!it.w&&it.key.startsWith('stock:'))for(const p of byLayer['dress:'+it.key.slice(6)]||[])drawPart(p,it,j+1);
 });
 if(glass.length){
    // Blend after all opaque geometry. Keep the selection buffer readable through the screen.
    gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.NONE]);
    gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    for(const p of glass)drawPart(p);
    gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);gl.depthMask(true);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
 }
}
function pickAt(ev){
 if(!sceneReady||mode==='walk'||measuring)return null;
 const r=view.getBoundingClientRect(),p=new Uint8Array(4);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fbo);
 gl.readBuffer(gl.COLOR_ATTACHMENT1);
 gl.readPixels(clamp(Math.floor((ev.clientX-r.left)*ratio),0,view.width-1),
    clamp(view.height-1-Math.floor((ev.clientY-r.top)*ratio),0,view.height-1),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
 gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
 if(inBath())return p[3]?{bathSlot:bathSlots[p[3]-1]}:null;
 if(p[3]===255)return {bathSlot:'mirror'};
 if(p[3]>180)return fitOrder[p[3]-181]?{fitSlot:fitOrder[p[3]-181]}:null;
 return activeFurniture?pieces[p[3]-1]||null:null;
}
function canStand(x,z){
 if(!inFlat(x,z))return false;
 if(fixtures.some(b=>visible(b.k)&&separation(b,x,z)<.145))return false;
 return !activeFurniture||!pieces.some(it=>!isRug(it)&&footprints(it).some(b=>separation(b,x,z)<.145));
}
function ensureStanding(){
 if(mode!=='walk'||canStand(...walkPos))return;
 for(let r=.05;r<2.5;r+=.05)for(let i=0;i<36;i++){
   const x=walkPos[0]+r*cos(i*PI/18),z=walkPos[1]+r*sin(i*PI/18);
   if(roomName(x,z)===roomName(...walkPos)&&canStand(x,z)){walkPos=[x,z];return}
 }
}

async function loadScene(){
 const stream=new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'));
 const raw=await new Response(stream).arrayBuffer();
 const n=new DataView(raw).getUint32(12,true);
 const data=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,n)));
 const chunk=new Uint8Array(raw,n+28);doc=data;bin=chunk;
 const buf=target=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,chunk,gl.STATIC_DRAW);return b};
 const attr=buf(gl.ARRAY_BUFFER),index=buf(gl.ELEMENT_ARRAY_BUFFER);
 const offset=id=>data.bufferViews[data.accessors[id].bufferView].byteOffset;
 materials=data.materials;
 for(const item of data.meshes)for(const p of item.primitives){
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,attr);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
   [p.attributes.POSITION,p.attributes.NORMAL].forEach((id,i)=>{
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,offset(id))
   });
   const layer=item.extras.layer;
   parts.push({category:layer,material:p.material,vao,count:data.accessors[p.indices].count,start:offset(p.indices),
     side:sideOf(item.name||'',layer),minY:data.accessors[p.attributes.POSITION].min?.[1]??0});
 }
 for(const p of parts)(byLayer[p.category]??=[]).push(p);
 gl.bindVertexArray(null);sceneReady=true;resize();$('msg').hidden=true;
}
// A second camera reflected about the plane of the selected mirror.
const mirrorFbo=gl.createFramebuffer(),mirrorDepth=gl.createRenderbuffer();
let mirrorTex;
function sizeMirror(){
 const w=Math.ceil(view.width/2),h=Math.ceil(view.height/2);
 gl.bindFramebuffer(gl.FRAMEBUFFER,mirrorFbo);
 if(mirrorTex)gl.deleteTexture(mirrorTex);
 mirrorTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,mirrorTex);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirrorTex,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,mirrorDepth);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,mirrorDepth);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Mirror buffer unavailable');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
function resize(){
 if(!sceneReady)return;
 width=view.clientWidth;height=view.clientHeight;
 if(width<1||height<1)return;
 ratio=min(max(1.4,devicePixelRatio),2,Math.sqrt(4200000/(width*height)));
 view.width=overlay.width=Math.round(width*ratio);view.height=overlay.height=Math.round(height*ratio);
 ctx.setTransform(ratio,0,0,ratio,0,0);sizeMirror();
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 targets.forEach(t=>gl.deleteTexture(t));
 targets=[0,1,2].map(i=>{
   const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
   gl.texStorage2D(gl.TEXTURE_2D,1,i===2?gl.DEPTH_COMPONENT24:gl.RGBA8,view.width,view.height);
   for(let k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
   for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,i===2?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0);
   return t;
 });
 gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Graphics buffer unavailable');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);update();
}
function update(){if(!frame&&sceneReady)frame=requestAnimationFrame(draw)}
function visible(c){
 if(isBath(c))return bathVisible(c);
 if(isFit(c))return fitShown(c);
 if(['furniture','highDecor','accessory'].includes(c)&&(!activeFurniture||!decor))return false;
 if(c==='storage'&&!$('storage').checked)return false;
 if(mode==='room')return !['ceiling','sills'].includes(c)&&!(c==='overhead'&&roomView==='above');
 const cut=mode==='plan'||(mode==='orbit'&&+$('walls').value<2.36);
 if(c==='sills')return cut;
 if(c==='ceiling'||c==='overhead')return mode==='walk';
 if(cut&&['windows','lintel','highDecor','wallArt','upper','accessory'].includes(c))return false;
 return true;
}
function draw(now){
 frame=0;
 const walk=mode==='walk',plan=mode==='plan',cut=walk||mode==='room'?10:plan?.21:+$('walls').value;
 if(walk&&keys.size){
   const dt=clamp((now-last)/1000,.001,.05);
   const key=(...names)=>Number(names.some(k=>keys.has(k)));
   yaw+=dt*1.6*(key('arrowright')-key('arrowleft'));
   const fw=key('w','arrowup')-key('s','arrowdown'),side=key('d')-key('a');
   const step=dt*1.57/max(1,hypot(fw,side));
   move((sin(yaw)*fw+cos(yaw)*side)*step,(-cos(yaw)*fw+sin(yaw)*side)*step);
   update();
 }
 last=now;
 const R=[cos(yaw),0,sin(yaw)],U=[sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)],F=[sin(yaw)*cos(pitch),-sin(pitch),-cos(yaw)*cos(pitch)];
 const eye=walk?[walkPos[0],1.55,walkPos[1]]:centre.map((v,i)=>v-17*F[i]);
 const aspect=width/height;
 span=mode==='room'?max(roomSpan[0],roomSpan[1]/aspect)/zoom:(plan?10.6:10.95)*max(1,.98/aspect)/zoom;
 const sy=walk?zoom/Math.tan(PI*.19):2/span;
 function use({p,u}){
  gl.useProgram(p);gl.uniform3fv(u.eye,eye);gl.uniformMatrix3fv(u.basis,false,[...R,...U,...F]);
  gl.uniform1i(u.perspective,walk);gl.uniform2f(u.scale,sy/aspect,sy);
 }
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
 if(dirtyLight){
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,null);
    gl.viewport(0,0,shadowSize,shadowSize);gl.bindFramebuffer(gl.FRAMEBUFFER,lightBuffer);
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.cullFace(gl.FRONT);use(shadow);drawMeshes(shadow.u,cut,true);gl.cullFace(gl.BACK);
    dirtyLight=false;
 }
 gl.viewport(0,0,view.width,view.height);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 use(mesh);
 gl.uniform1i(mesh.u.plan,plan);
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,lightTex);gl.uniform1i(mesh.u.lightDepth,3);
 const reflect=(inBath()||(walk&&roomName(...walkPos)==='Shower'))&&bath.mirror!=='off';
 const plane=2.604+({halo:.046,pill:.036,lettan:.01,enhet:.166,hemnes:.163,original:.14}[bath.mirror]||0);
 const lift=bathOffset('bath:mirror:');
 gl.uniform3f(mesh.u.halo,1.55+lift,bath.mirror==='pill'?.18:0,bath.mirror==='halo'?.34:bath.mirror==='pill'?.24:0);
 gl.uniform1f(mesh.u.mirrorX,plane);gl.uniform1i(mesh.u.hasMirror,reflect);
 gl.uniform2f(mesh.u.mirrorPixel,1/view.width,1/view.height);
 gl.activeTexture(gl.TEXTURE4);gl.uniform1i(mesh.u.silver,4);
 if(reflect){
   // A complete spare texture prevents sampling from the active colour attachment.
   gl.bindTexture(gl.TEXTURE_2D,targets[0]);
   gl.bindFramebuffer(gl.FRAMEBUFFER,mirrorFbo);gl.viewport(0,0,Math.ceil(view.width/2),Math.ceil(view.height/2));
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform1i(mesh.u.reflecting,1);gl.cullFace(gl.FRONT);
   gl.uniform3f(mesh.u.eye,2*plane-eye[0],eye[1],eye[2]);
   gl.uniformMatrix3fv(mesh.u.basis,false,[...R,...U,...F].map((v,i)=>i%3?v:-v));
   drawMeshes(mesh.u,10,false,true);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,view.width,view.height);
   gl.cullFace(gl.BACK);use(mesh);
 }
 gl.uniform1i(mesh.u.reflecting,0);gl.bindTexture(gl.TEXTURE_2D,mirrorTex);
 const clip=roomClip();
 gl.uniform1i(mesh.u.clipping,!!clip);
 if(clip){gl.uniform4fv(mesh.u.clipBox,clip.box);gl.uniform4fv(mesh.u.clipHole,clip.hole);gl.disable(gl.CULL_FACE)}
 drawMeshes(mesh.u,cut,false);
 gl.uniform1i(mesh.u.clipping,0);
 gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);use(post);
 const fitMarked=mode==='room'&&showFocus&&roomSel?.startsWith('fit:');
 const pieceMarked=!walk&&!measuring&&activeFurniture&&current&&(mode!=='room'||roomSel==='piece');
 const selectedIndex=inBath()?(showFocus?bathSlots.indexOf(bathSlot)+1:0):fitMarked?181+fitOrder.indexOf(roomSel.slice(4)):
   pieceMarked?pieces.indexOf(current)+1:0;
 gl.uniform1f(post.u.marked,selectedIndex/255);
 gl.uniform3fv(post.u.accent,pieceMarked&&!fitMarked&&!inBath()&&warning()?[.88,.28,.12]:[.045,.49,.39]);
 gl.uniform2f(post.u.pixel,1/view.width,1/view.height);
 targets.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(post.u[['cTex','nTex','dTex'][i]],i)});
 gl.drawArrays(gl.TRIANGLES,0,3);
 ctx.clearRect(0,0,width,height);
 if(plan)annotate();
 if(walk)map();
}
function move(dx,dz){
 const clear=canStand;
 let [x,z]=walkPos;
 if(clear(x+dx,z))x+=dx;
 if(clear(x,z+dz))z+=dz;
 walkPos=[x,z];
}
function map(){
 mini.setTransform(1,0,0,1,0,0);mini.clearRect(0,0,220,258);
 mini.setTransform(23,0,0,23,17,24);
 mini.fillStyle='#e3e3da';mini.beginPath();outline.forEach(([x,z])=>mini.lineTo(x,z));mini.closePath();mini.fill();
 for(const [a,b,c,d,k] of bounds)if(visible(k)){mini.fillStyle=k==='walls'?'#47544d':'#c2b9a8';mini.fillRect(a,b,c-a,d-b)}
 if(activeFurniture)for(const it of pieces)if(!isRug(it))for(const b of footprints(it)){
   mini.fillStyle='#b59f81';mini.beginPath();
   if(b.round)mini.arc(b.x,b.z,b.w/2,0,tau);
   else corners(b).forEach(([x,z])=>mini.lineTo(x,z));
   mini.closePath();mini.fill();
 }
 mini.translate(...walkPos);mini.rotate(yaw);mini.fillStyle='#be5c35';mini.beginPath();mini.moveTo(0,-.49);mini.lineTo(.28,.26);mini.lineTo(0,.16);mini.lineTo(-.28,.26);mini.closePath();mini.fill();
}
function project([x,z]){return [width/2+(x-centre[0])*height/span,height/2+(z-centre[2])*height/span]}
function point(ev){
 const r=view.getBoundingClientRect();
 return [centre[0]+(ev.clientX-r.left-width/2)*span/height,centre[2]+(ev.clientY-r.top-height/2)*span/height];
}
function tag(pt,title,sub){
 const [x,y]=project(pt);ctx.font='600 13px Segoe UI, sans-serif';ctx.textAlign='center';
 const w=max(ctx.measureText(title).width,sub?91:0)+18,h=sub?43:26;
 ctx.fillStyle='#fffef8ea';ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,6);ctx.fill();
 ctx.fillStyle='#263b33';ctx.fillText(title,x,y+(sub?-3:4));if(sub){ctx.font='12px Segoe UI, sans-serif';ctx.fillText(sub,x,y+13)}
}
function annotate(){
 if($('labels').checked&&!measuring){
  const big=height/span>50;
  tag([1.76,3.45],'Living / kitchen',big?'5.38 × 3.48 m':'');tag([5.13,3.58],'Main bedroom',big?'5.28 × 3.02 m':'');
  tag([1.2,7.7],'Office',big?'2.87 × 2.44 m':'');tag([3.45,8.23],'Shower');
  if(big){tag([7.41,2.48],'Walk-in');tag([5.27,6.73],'Hall')}
 }
 if(!measuring||!points.length)return;
 const a=points[0],b=points[1]||pointer||a;
 ctx.beginPath();ctx.lineWidth=3;ctx.strokeStyle='#ac4520';ctx.moveTo(...project(a));ctx.lineTo(...project(b));ctx.stroke();
 for(let v of [a,b]){ctx.beginPath();ctx.fillStyle='#b0411b';ctx.arc(...project(v),5,0,PI*2);ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.4;ctx.stroke()}
 tag([(a[0]+b[0])/2,(a[1]+b[1])/2-22*span/height],'≈ '+hypot(a[0]-b[0],a[1]-b[1]).toFixed(2)+' m');
}

function reset(next=mode,i=walkIndex,ruler=false){
 mode=next;walkIndex=i;measuring=ruler;points=[];keys.clear();drag=null;zoom=1;
 const r=rooms[i],walk=mode==='walk',plan=mode==='plan';
 for(let id of ['orbit','plan','walk'])pressed(id,id===mode);
 pressed('roomsTab',mode==='room');
 $('map').hidden=!walk;$('labelRow').hidden=!plan;$('wallRow').hidden=walk||plan||mode==='room';
 $('stamp').textContent=walk?r[0]:plan?'Plan   /   Approximate':'First floor   /   3D';
 view.style.cursor=ruler?'crosshair':walk?'move':'grab';
 $('guide').textContent=walk?'W A S D to move  ·  Drag to look  ·  Esc to exit':ruler?'Click two points  ·  Click again to restart  ·  Esc to exit':plan?'Drag furniture to move · Drag floor to pan':'Drag furniture to move · Drag floor to orbit · Scroll to zoom';
 $('ruler').textContent=ruler?'Finish measuring':'Measure on plan';pressed('ruler',ruler);
 centre=[plan?4.04:3.5,.48,plan?4.58:4.82];yaw=plan?0:walk?r[4]:.41;pitch=plan?PI/2:walk?r[5]:.98;walkPos=[r[2],r[3]];
 if(innerWidth<=800)panel(false);
 else if($('sidebar').hidden)panel(false);
 setRoomMode();
 $('pad').hidden=!walk||!touchScreen();
 ensureStanding();changed();
}
