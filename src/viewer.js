const view=$('view'),overlay=$('overlay'),ctx=overlay.getContext('2d'),mini=$('map').getContext('2d');
// If the browser takes the 3D context away before the flat has loaded and then gives it
// back, reload once.
view.addEventListener('webglcontextlost',e=>e.preventDefault());
view.addEventListener('webglcontextrestored',()=>{
 if(startError&&!sessionStorage.getItem('2cc.glRetry')){sessionStorage.setItem('2cc.glRetry','1');location.reload()}
});
const gl=view.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
try{
 const info=gl.getExtension('WEBGL_debug_renderer_info');
 glChip=gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||(gl.isContextLost()?'context already lost when the page opened':'');
}catch{}
if(gl?.isContextLost())throw Error('The browser started 3D graphics and stopped them at once, before the studio drew anything. '+
 'Close the browser fully (swipe it away in the app switcher) and open the page again. If it still fails, try Safari or restart the phone.');
if(!gl)throw Error('This browser did not give the page 3D graphics (WebGL 2). If the page crashed earlier, close the browser completely, including from the recent apps list, and open the page again.');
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
 ['Office / bed 2','2.88 × 2.44',2.13,6.64,-2.46,.24],
 ['Shower room','',3.94,7.62,-2.67,.25],
 ['Entrance hall','',6.22,6.73,-PI/2,.08]
];
// Approximate lens fits to corners of windows, worktops, cabinetry and furniture.
// Room, x, eye height, z, yaw, vertical shift as an angle, focal length in a 626 px frame.
const photoAngles=[
 [0,2.92,1.12,5.51,-.865,.008,267],
 [0,3.30,1.14,2.855,-2.414,.001,451],
 [1,3.14,1.20,2.16,-.87,.032,321],
 [1,2.564,1.26,1.70,-1.632,.042,294],
 [2,4.15,1.41,5.20,.832,.086,284],
 [4,2.08,1.223,6.49,-2.493,.057,385],
 [0,1.575,1.015,5.599,-.012,-.079,416]
];
let photoIndex=-1,eyeHeight=1.55;
function photoLensFit(aspect){
 return photoIndex<0?1:clamp(aspect/(858/626),.76,1.24);
}
function photoView(i){
 if(i<0){reset('walk',walkIndex);view.focus();return}
 const [room,x,y,z,angle,shift,lens]=photoAngles[i];
 reset('walk',room);
 photoIndex=i;$('photoAngle').selectedIndex=i+1;closeHDSwap();
 walkPos=[x,z];eyeHeight=y;yaw=angle;pitch=shift;
 zoom=lens*Math.tan(PI*.19)/313;
 ensureStanding();
 if(!hd)setHD(true);
 update();view.focus();
}
$('photoAngle').onchange=()=>photoView($('photoAngle').selectedIndex-1);
const swatches=['Plaster','Floor','Cabinets'];
// Palette 0 follows the listing photos: off-white walls, pale oak boards, latte kitchen.
const palettes=[['#eeece6','#d8cbb6','#c7afa0'],['#e7e6d9','#c5a380','#768577'],['#eed9cb','#936d51','#a96149'],['#f1f1ec','#dbcdb8','#354d58']];
let mode='orbit',yaw,pitch,centre,zoom,walkPos,walkIndex=0,activeFurniture=true,measuring=false,
    points=[],pointer,drag,frame=0,last=0,sceneReady=false,ratio=1,width=1,height=1,span=10,
    parts=[],materials=[],targets=[],keys=new Set();
const pressed=(id,x)=>$(id).setAttribute('aria-pressed',String(x));
function program(v,f,name='HD'){
 const p=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(name+(type===gl.VERTEX_SHADER?' vertex':' fragment')+' shader failed: '+
    (gl.isContextLost()?'graphics context lost':gl.getShaderInfoLog(s)||'no details'));
  gl.attachShader(p,s);
 }
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(name+' shader link failed: '+
   (gl.isContextLost()?'graphics context lost':gl.getProgramInfoLog(p)||'no details'));
 const u={};
 for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
  const k=gl.getActiveUniform(p,i).name;u[k]=gl.getUniformLocation(p,k);
 }
 return {p,u};
}
const mesh=program(meshVS,meshFS,'Main'),post=program(postVS,postFS,'Finishing'),fbo=gl.createFramebuffer();
const byLayer={};
// One VAO per shared primitive. The depth pass is reused while orbiting.
const shadow=program(meshVS,shadowFS,'Shadow');
function depthMap(size){
 const buffer=gl.createFramebuffer(),texture=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
 gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,texture,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Daylight depth buffer unavailable');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.bindTexture(gl.TEXTURE_2D,null);
 return {texture,buffer,size};
}
const skyDepth=depthMap(min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE))),floorDepth=depthMap(1024);
const areaDepth=depthMap(1024),garden=gl.createTexture(),surfaces=gl.createTexture();
let dirtyLight=true,hd=false,fullSize=false,bedSun=false;
function changed(){dirtyLight=true;ptGeometryDirty=true;update()}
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
 if(missingLayers.size)requestLayers();
 const room=mode==='room'&&!inBath(),near=depthOnly?new Set():nearWalls();
 function drawPart(item,it=null,id=0){
   const c=item.category;
   // Fittings follow the rules of the layer they stand in for (storage, upper, ...).
   const rule=isFit(c)?fitSlots[c.split(':')[1]].cat:c;
   if(depthOnly&&['ceiling','overhead','windows','sills'].includes(rule))return;
   let low=10;
   if(item.hanging==='tv'&&tvWall==='off')return;
   const hanging=hangingPose(item.hanging);
   if(near.has(hanging?.side||item.side)){
     // The wall nearest the camera is cut away; anything above the cut goes with it.
     if(hideNear.includes(rule)||item.minY>NEAR_CUT)return;
     low=NEAR_CUT;
   }
   const {move,turn,size}=hanging||pose(it);
   const elevate=bathOffset(c)+rugLift(it),top=room?low:(c==='walls'||(c.startsWith('bath:shell:')&&!c.endsWith('floor')))&&cut<2.36?cut:10;
   const shrink=cut<2.36&&['storage','doors','trim','tall'].includes(rule)?(rule==='trim'?cut/2.42:rule==='doors'?cut/2.7:max(.32,cut/2.36)):1;
   // The path tracer collects the same placed geometry instead of drawing it.
   if(ptCollect){ptCollect.push({item,move,turn,size,elevate,top,shrink});return}
   gl.uniform2fv(u.translation,move);gl.uniform2fv(u.rotation,turn);gl.uniform3fv(u.resizeMesh,size);
   if(!depthOnly){
     const m=materials[item.material];
     gl.uniform1f(u.pick,id/255);
     gl.uniform3fv(u.tint,rgbFor(m));gl.uniform1i(u.kind,kindFor(m));gl.uniform1i(u.finish,finishFor(m,rule));
     if(ptGBuffer)gl.uniform2fv(u.surfaceParams,ptParams(m));
   }
   gl.uniform1f(u.elevate,elevate);gl.uniform1f(u.cut,top);gl.uniform1f(u.shrink,shrink);
   gl.bindVertexArray(item.vao);gl.drawElements(gl.TRIANGLES,item.count,gl.UNSIGNED_INT,item.drawAt);
 }
 const glass=[];
 for(const item of parts){
   const k=item.category;
   if(isBath(k)){
     if(room)continue;
     if(!bathVisible(k)&&!(reflection&&k==='bath:shell:return'))continue;
     if(k.endsWith(':glass')){if(!depthOnly&&!reflection)glass.push([item,null]);continue}
     const slot=k.split(':')[1];
     const id=inBath()?bathSlots.indexOf(slot)+1:255;
     drawPart(item,null,id);
   }else if(isFit(k)){
     if(!inBath()&&!reflection&&fitShown(k))drawPart(item,null,181+fitOrder.indexOf(k.split(':')[1]));
   }else if(!inBath()&&!reflection&&!k.includes(':')&&visible(k)){
     if(materials[item.material].extras.surface===24){
       if(!depthOnly)glass.push([item,null]);
     }else drawPart(item);
   }
 }
 if(!inBath()&&!reflection&&activeFurniture)pieces.forEach((it,j)=>{
    for(const p of byLayer[it.key]||[]){
      if(materials[p.material].extras.surface===15){
        if(!depthOnly)glass.push([p,it]);
      }else drawPart(p,it,j+1);
    }
    for(const p of byLayer[dressingLayer(it)]||[])drawPart(p,it,j+1);
 });
 if(ptGBuffer&&glass.length){
    // Resolve the closest pane in the trace pass. Keep the instance transform
    // for every cupboard and show both sides of frameless glass.
    gl.disable(gl.CULL_FACE);
    for(const [p,it] of glass)drawPart(p,it);
    gl.enable(gl.CULL_FACE);
 }
 if(glass.length&&!ptCollect&&!ptGBuffer){
    // Blend after all opaque geometry. Keep the selection buffer readable through the screen.
    gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.NONE]);
    gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    for(const [p,it] of glass)drawPart(p,it);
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

// Photo-scanned finishes from Poly Haven (CC0): oak, ash, linen and a woven upholstery.
// Units 29-31 stay bound to them for every surface pass.
const scanUnits={floorOak:29,pbr:30,pbrRough:31};
// The textures, light grids and model come from files in data/ (see build.py). Each
// file is a script that calls dataArrived, so the page also opens from a folder. The
// model comes in pieces, one per layer, and the page fetches only the pieces in use.
const DATA=__DATA__,MODELS=__MODELS__;
const dataWaiting={},dataLoads={},loadProgress={want:0,done:0};
function dataFile(name,[version,size]){
 return dataLoads[name]??=new Promise((resolve,reject)=>{
   const s=document.createElement('script');
   dataWaiting[name]=payload=>{s.remove();loadProgress.done+=size;showProgress();resolve(payload)};
   s.onerror=()=>{s.remove();delete dataLoads[name];delete dataWaiting[name];
     reject(Error('Could not download the '+name.replace('models/','')+' data. Check the connection and reload the page.'))};
   s.src='data/'+name+'.js?v='+version;loadProgress.want+=size;document.head.append(s);
 });
}
function dataArrived(name,payload){const done=dataWaiting[name];delete dataWaiting[name];done?.(payload)}
function showProgress(){
 if(!sceneReady&&!startError&&loadProgress.want)$('msg').textContent='Loading the flat… '+Math.floor(99*loadProgress.done/loadProgress.want)+'%';
}
async function gunzip64(text){
 let bytes;
 if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(text);
 else{const s=atob(text);bytes=new Uint8Array(s.length);for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i)}
 return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
const layerFiles=MODELS.layers,modelLoads={},models=[];
const missingLayers=new Set(Object.keys(layerFiles));
// Fetch the file that holds a layer, once. A failed download may be tried again later.
function needLayer(k){
 const f=layerFiles[k];
 if(!f)return null;
 if(!modelLoads[f]){
   const same=Object.keys(layerFiles).filter(layer=>layerFiles[layer]===f);
   same.forEach(layer=>missingLayers.delete(layer));
   const load=modelLoads[f]=dataFile('models/'+f,MODELS.files[f]).then(gunzip64).then(addModel);
   load.then(()=>{if(sceneReady)changed()},e=>{
     console.warn(e.message);
     setTimeout(()=>{delete modelLoads[f];same.forEach(layer=>missingLayers.add(layer))},15000);
   });
 }
 return modelLoads[f];
}
// Layers the current layout uses: the shell, the chosen fittings and shower-room parts,
// and every piece with its styling.
function layerInUse(k){
 if(!k.includes(':'))return true;
 const [,slot,key]=k.split(':');
 if(isBath(k))return slot==='shell'||bath[slot]===key;
 if(isFit(k))return fit[slot]===key;
 return false;
}
function requestLayers(){
 if(!missingLayers.size)return [];
 const want=[...missingLayers].filter(layerInUse);
 if(activeFurniture)for(const it of pieces)want.push(it.key,dressingLayer(it));
 return [...new Set(want)].filter(k=>k&&missingLayers.has(k)).map(needLayer);
}
// Reverse the packing in build.py (pack_models): rejoin the byte planes, add up the
// differences, turn the octahedral normals back into vectors, and lay out all vertex
// data first and all indices after it, so the two halves go to the graphics card as
// separate buffers.
function unpackModel(bytes){
 const n=new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0,true);
 const data=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+n)));
 const planes=bytes.subarray(4+n),count=planes.length/4;
 const p0=planes.subarray(0,count),p1=planes.subarray(count,2*count),p2=planes.subarray(2*count,3*count),p3=planes.subarray(3*count);
 const views=data.bufferViews;
 let total=0,vertexBytes=0;for(const v of views){total+=v.byteLength;if(v.kind!=='i')vertexBytes+=v.byteLength}
 const chunk=new Uint8Array(total),f32=new Float32Array(chunk.buffer),u32=new Uint32Array(chunk.buffer);
 let r=0,vertexAt=0,indexAt=vertexBytes;
 for(const v of views){
   const len=v.byteLength/4;
   v.byteOffset=v.kind==='i'?indexAt:vertexAt;
   const at=v.byteOffset/4;
   if(v.kind==='p'){
     const third=len/3,step=1/2048;
     for(let c=0;c<3;c++){let sum=0;for(let j=0;j<third;j++,r++){sum+=p0[r]|p1[r]<<8|p2[r]<<16|p3[r]<<24;f32[at+j*3+c]=sum*step}}
     vertexAt+=v.byteLength;
   }else if(v.kind==='n'){
     const n=len/3,u=new Int32Array(n),q=2047;
     let sum=0;for(let j=0;j<n;j++,r++){sum+=p0[r]|p1[r]<<8|p2[r]<<16|p3[r]<<24;u[j]=sum}
     sum=0;
     for(let j=0;j<n;j++,r++){
       sum+=p0[r]|p1[r]<<8|p2[r]<<16|p3[r]<<24;
       let x=u[j]/q,y=sum/q;const z=1-Math.abs(x)-Math.abs(y);
       if(z<0){const t=x;x=(1-Math.abs(y))*(t>=0?1:-1);y=(1-Math.abs(t))*(y>=0?1:-1)}
       const l=Math.hypot(x,y,z),o=at+j*3;f32[o]=x/l;f32[o+1]=y/l;f32[o+2]=z/l;
     }
     vertexAt+=v.byteLength;
   }else{
     let sum=0;for(let j=0;j<len;j++,r++){sum+=p0[r]|p1[r]<<8|p2[r]<<16|p3[r]<<24;u32[at+j]=sum}
     indexAt+=v.byteLength;
   }
 }
 return {data,chunk,vertexBytes};
}
async function loadScans(scans,small){
 const img=async name=>{const i=new Image();i.src='data:image/jpeg;base64,'+scans[name];await i.decode();return i};
 const names=['oak','ash','linen','hessian'];
 const [colours,heights,roughs]=await Promise.all([names.map(img),['linen-height','hessian-height'].map(img),names.map(n=>img(n+'-rough'))].map(a=>Promise.all(a)));
 const canvas=document.createElement('canvas'),c2=canvas.getContext('2d',{willReadFrequently:true});
 // Colour in rgb and relief in alpha: the height map for fabrics, the grain tone for wood.
 const pack=(colour,size,height)=>{
   canvas.width=canvas.height=size;c2.imageSmoothingQuality='high';
   c2.drawImage(colour,0,0,size,size);const rgba=c2.getImageData(0,0,size,size).data;
   if(height){c2.drawImage(height,0,0,size,size);const h=c2.getImageData(0,0,size,size).data;for(let i=3;i<rgba.length;i+=4)rgba[i]=h[i-3]}
   else{
     const lum=i=>.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2],hist=new Uint32Array(256);
     for(let i=0;i<rgba.length;i+=4)hist[lum(i)|0]++;
     let lo=0,hi=255,sum=0;const n=rgba.length/4;
     for(let v=0;v<256;v++){sum+=hist[v];if(sum<n*.02)lo=v;if(sum<n*.98)hi=v+1}
     for(let i=0;i<rgba.length;i+=4)rgba[i+3]=clamp((lum(i)-lo)*255/max(1,hi-lo),0,255);
   }
   return rgba;
 };
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const params=target=>{
   gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(target,k,gl.REPEAT);
   if(aniso)gl.texParameterf(target,aniso.TEXTURE_MAX_ANISOTROPY_EXT,min(16,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
   gl.generateMipmap(target);
 };
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 // Half size on phones: a quarter of the graphics memory, and the screen is small.
 const oak=small?1024:2048,cloth=oak/2;
 gl.activeTexture(gl.TEXTURE0+scanUnits.floorOak);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,oak,oak,0,gl.RGBA,gl.UNSIGNED_BYTE,pack(colours[0],oak));params(gl.TEXTURE_2D);
 gl.activeTexture(gl.TEXTURE0+scanUnits.pbr);gl.bindTexture(gl.TEXTURE_2D_ARRAY,gl.createTexture());
 gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(cloth)+1,gl.RGBA8,cloth,cloth,4);
 colours.forEach((c,i)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,cloth,cloth,1,gl.RGBA,gl.UNSIGNED_BYTE,pack(c,cloth,heights[i-2])));
 params(gl.TEXTURE_2D_ARRAY);
 gl.activeTexture(gl.TEXTURE0+scanUnits.pbrRough);gl.bindTexture(gl.TEXTURE_2D_ARRAY,gl.createTexture());
 gl.texStorage3D(gl.TEXTURE_2D_ARRAY,10,gl.R8,512,512,4);
 roughs.forEach((r,i)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,512,512,1,gl.RED,gl.UNSIGNED_BYTE,r));
 params(gl.TEXTURE_2D_ARRAY);
 gl.activeTexture(gl.TEXTURE0);
 gl.useProgram(mesh.p);for(const [k,unit] of Object.entries(scanUnits))gl.uniform1i(mesh.u[k],unit);
}
// Which scanned finish a material uses: 1 oak, 2 ash, 3 linen, 4 woven upholstery, 0 none.
const scanFinish=new Map();
function finishFor(m,rule){
 const key=m.name+'|'+(rule==='seat');
 if(!scanFinish.has(key)){
   const k=kindFor(m),n=m.name;let f=0;
   if(k===10&&!/rattan|wicker|bamboo/i.test(n))f=/ash|birch|beech|pine|white|kallax/i.test(n)&&!/black/i.test(n)?2:1;
   else if((k===11||k===17)&&!/mesh/i.test(n))
     f=/gunnared|hakebo|knisa|nordvalla|vissle|faringe|kilanda|tresund|murum|upholstery|felt/i.test(n)||rule==='seat'&&!/cushion|chalk|piping|linen/i.test(n)?4:3;
   scanFinish.set(key,f);
 }
 return scanFinish.get(key);
}
// One file of the model: its meshes go to the graphics card as one vertex buffer and
// one index buffer, with an array object per mesh part.
function addModel(bytes){
 const {data,chunk,vertexBytes}=unpackModel(bytes);
 const vaoWas=gl.getParameter(gl.VERTEX_ARRAY_BINDING),bufferWas=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
 gl.bindVertexArray(null);
 const buf=(target,part)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,part,gl.STATIC_DRAW);return b};
 const attr=buf(gl.ARRAY_BUFFER,chunk.subarray(0,vertexBytes)),index=buf(gl.ELEMENT_ARRAY_BUFFER,chunk.subarray(vertexBytes));
 const offset=id=>data.bufferViews[data.accessors[id].bufferView].byteOffset;
 const added=[];
 for(const item of data.meshes)for(const p of item.primitives){
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,attr);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
   [p.attributes.POSITION,p.attributes.NORMAL].forEach((id,i)=>{
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,offset(id))
   });
   const layer=item.extras.layer;
   added.push({category:layer,hanging:wallHanging(item.name),material:p.material,vao,count:data.accessors[p.indices].count,start:offset(p.indices),drawAt:offset(p.indices)-vertexBytes,
     pos:offset(p.attributes.POSITION),vertices:data.accessors[p.attributes.POSITION].count,bin:chunk,
     side:sideOf(item.name||'',layer),minY:data.accessors[p.attributes.POSITION].min?.[1]??0});
 }
 gl.bindVertexArray(vaoWas);gl.bindBuffer(gl.ARRAY_BUFFER,bufferWas);
 parts.push(...added);
 for(const p of added)(byLayer[p.category]??=[]).push(p);
 models.push({data,chunk});
}
async function loadScene(){
 materials=MODELS.materials;
 // Phones draw the large images at half size, so they download half-size copies.
 const small=phoneLayout(),images=small?'images-phone':'images';
 const layersLoaded=Promise.all(requestLayers()),pictures=dataFile(images,DATA[images]);
 layersLoaded.catch(()=>{});
 const grid=DATA.grid?dataFile('grid',DATA.grid).catch(e=>{console.warn(e.message);return ''}):'';
 const {garden:gardenJpeg,surfaces:surfacesJpeg,scans}=await pictures;
 const landscape=new Image();
 landscape.src='data:image/jpeg;base64,'+gardenJpeg;
 const finishes=new Image();
 finishes.src='data:image/jpeg;base64,'+surfacesJpeg;
 await Promise.all([landscape.decode(),finishes.decode(),loadScans(scans,small)]);
 for(const [img,tex,unit] of [[landscape,garden,6],[finishes,surfaces,8]]){
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.MIRRORED_REPEAT);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.generateMipmap(gl.TEXTURE_2D);
 }
 gl.activeTexture(gl.TEXTURE0);
 await layersLoaded;
 // Baked light for the views; the flat still opens without it.
 try{await loadBakedGrid(await grid)}catch(e){console.warn('Baked light grid unavailable:',e.message)}
 sceneReady=true;resize();$('msg').hidden=true;view.style.visibility='';sessionStorage.removeItem('2cc.glRetry');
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
function resize(full=false){
 if(!sceneReady)return;
 width=view.clientWidth;height=view.clientHeight;
 if(width<1||height<1)return;
 fullSize=hd&&full===true;
 const maxSide=min(2560,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
 ratio=fullSize?min(maxSide/max(width,height),Math.sqrt((ptSupported()?ptPixelBudget():4608000)/(width*height))):
   hd?min(1.15,Math.sqrt(1500000/(width*height))):min(max(1.4,devicePixelRatio),2,Math.sqrt(4200000/(width*height)));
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
// Draw immediately on input, then accumulate subpixel samples on the retained canvas.
// Moving, dragging or resizing invalidates the remaining samples.
const samples=[[0,0],[.33,.12],[-.33,-.12],[-.12,.33],[.12,-.33],[-.39,.38],[.39,-.38],[.19,.39],[-.19,-.39]];
for(let i=samples.length;i<17;i++)samples.push([i*.754877666%1-.5,i*.569840296%1-.5]);
let refineTimer=0,nextSample=0;
function setHD(on){
 hd=on;
 $('stage').classList.toggle('photograph',hd);pressed('hd',hd);
 $('saveHD').hidden=$('photoTools').hidden=!hd;
 closeHDSwap();
 if(!hd&&photoIndex>=0){
   photoIndex=-1;eyeHeight=1.55;zoom=1;$('photoAngle').selectedIndex=0;
 }
 if(hd)panel(false);
 else ptRelease();
 resize();
}
function photoProgress(complete,share=0){
 const b=$('saveHD');
 b.disabled=!complete;
 b.textContent=complete?'Save PNG':share>0?'Rendering '+Math.floor(100*share)+'%':'Rendering…';
 b.title=complete?'Save '+view.width+' × '+view.height+' pixels':'Hold the camera still for the final image';
}
$('hd').onclick=()=>{
 if(mode!=='walk')reset('walk',mode==='room'?({living:0,open:0,kitchen:1,bedroom:2,walkin:3,office:4,shower:5,hall:6})[studioRoom]??0:walkIndex);
 setHD(!hd);view.focus();
};
$('saveHD').onclick=()=>{
 if(!hd||!fullSize||$('saveHD').disabled)return;
 const filename='2cc-'+rooms[walkIndex][0].toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png';
 view.toBlob(blob=>{
   if(!blob)return toast('Could not save this image.');
   const a=document.createElement('a');
   a.href=URL.createObjectURL(blob);a.download=filename;a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 },'image/png');
};
function update(){
 clearTimeout(refineTimer);nextSample=0;ptSchedule();
 if(hd)photoProgress(false);
 if(fullSize&&(!hd||keys.size||drag))return resize();
 if(!frame&&sceneReady)frame=requestAnimationFrame(draw);
}
function refine(i){
 if(mode==='plan'||frame||drag||keys.size)return;
 if(hd&&!fullSize){
   refineTimer=setTimeout(()=>{if(hd&&!frame&&!drag&&!keys.size)resize(true)},180);
   return;
 }
 const traced=ptActive(),total=traced?ptTarget():hd?samples.length:touchScreen()?5:9;
 if(i+1>=total){
   if(hd)photoProgress(true);
   return;
 }
 if(traced)photoProgress(false,(i+1)/total);
 refineTimer=setTimeout(()=>{
   if(!frame&&!drag&&!keys.size){nextSample=i+1;frame=requestAnimationFrame(draw)}
 },traced?0:i?12:150);
}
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
// Low-discrepancy source points on a window or a ceiling light.
function lightSample(i,eye){
 const x=(.5+i*.754877666)%1,y=(.5+i*.569840296)%1;
 const [u,,v]=eye,office=v>6.21&&u<2.52,bed=u>3.55&&v<6.21;
 const bath=u>2.586&&u<4.317&&v>7.33,hall=v>6.21&&u>2.52&&!bath;
 if($('lighting').selectedIndex===2||hall||bath){
   const [a,b]=bath?[3.64,7.84]:hall?[4.65,6.78]:office?[1.215,7.725]:bed?[5.2,3.6]:v<3?[1.72,1.91]:[1.69,4.503];
   return [[a+.68*(x-.5),2.19,b+.68*(y-.5)],[0,-1,0]];
 }
 if(office)return [[.11,1.14+.86*y,7.+1.33*x],[1,0,0]];
 if(bed)return [[4.2+1.6*x,.77+1.23*y,.235*(4.2+1.6*x)+.13],[-.229,0,.973]];
 return [[.11,.84+1.16*y,2.55+2.41*x],[1,0,0]];
}
function draw(now){
 const sample=nextSample;nextSample=0;frame=0;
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
 // Architectural shift lens. Keep verticals parallel near eye level and let
 // the camera pitch naturally when the viewer looks up or down further.
 const shift=walk&&hd?clamp(pitch,-.24,.24):0;
 const tilt=pitch-shift;
 const R=[cos(yaw),0,sin(yaw)],U=[sin(yaw)*sin(tilt),cos(tilt),-cos(yaw)*sin(tilt)],F=[sin(yaw)*cos(tilt),-sin(tilt),-cos(yaw)*cos(tilt)];
 const eye=walk?[walkPos[0],eyeHeight,walkPos[1]]:centre.map((v,i)=>v-17*F[i]);
 const aspect=width/height;
 span=mode==='room'?max(roomSpan[0],roomSpan[1]/aspect)/zoom:(plan?10.6:10.95)*max(1,.98/aspect)/zoom;
 // Preserve the horizontal framing of the source on wider displays.
 const lensFit=photoLensFit(aspect);
 const sy=walk?zoom*lensFit/Math.tan(PI*.19):2/span;
 function use({p,u}){
  gl.useProgram(p);gl.uniform3fv(u.eye,eye);gl.uniformMatrix3fv(u.basis,false,[...R,...U,...F]);
  gl.uniform1i(u.perspective,walk);gl.uniform2f(u.scale,sy/aspect,sy);
  if(p!==shadow.p){
    gl.uniform1f(u.passIndex,sample);
    gl.uniform1f(u.lensShift,Math.tan(shift)*sy);
  }
  if(u.bedroomSun)gl.uniform1i(u.bedroomSun,bedSun);
  if(p===mesh.p){
    gl.uniform1i(u.lightMode,$('lighting').selectedIndex);
    gl.uniform4f(u.lamps,...['light-living','light-kitchen','light-office','sconces'].map(k=>fit[k]==='off'?0:1));
    const jitter=samples[sample%samples.length];
    gl.uniform2f(u.subpixel,2*jitter[0]/view.width,2*jitter[1]/view.height);
  }
 }
 if(ptActive()){
   // Path-traced HD image: accumulate one more light sample, denoise and display.
   ptRender(sample,eye,use);
   refine(sample);ctx.clearRect(0,0,width,height);
   return;
 }
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
 const bedroom=bedroomSun();
 if(dirtyLight||bedSun!==bedroom){
    bedSun=bedroom;
    gl.cullFace(gl.FRONT);use(shadow);gl.uniform1i(shadow.u.fromArea,0);
    for(const [map,unit,overhead] of [[skyDepth,3,false],[floorDepth,5,true]]){
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,null);
      gl.viewport(0,0,map.size,map.size);gl.bindFramebuffer(gl.FRAMEBUFFER,map.buffer);
      gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1i(shadow.u.overhead,overhead);drawMeshes(shadow.u,cut,true);
    }
    gl.cullFace(gl.BACK);dirtyLight=false;
 }
 const detailed=walk&&hd&&fullSize;
 const [source,axis]=lightSample(sample,eye);
 if(detailed){
   gl.cullFace(gl.FRONT);use(shadow);
   gl.uniform1i(shadow.u.fromArea,1);gl.uniform3fv(shadow.u.emitter,source);gl.uniform3fv(shadow.u.emitAxis,axis);
   gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,null);
   gl.viewport(0,0,areaDepth.size,areaDepth.size);gl.bindFramebuffer(gl.FRAMEBUFFER,areaDepth.buffer);
   gl.clear(gl.DEPTH_BUFFER_BIT);drawMeshes(shadow.u,cut,true);gl.cullFace(gl.BACK);
 }
 gl.viewport(0,0,view.width,view.height);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 use(mesh);
 gl.uniform1i(mesh.u.plan,plan);
 const probeLit=ptRasterLight(mesh.u,plan);
 gl.uniform1i(mesh.u.fromArea,detailed);gl.uniform3fv(mesh.u.emitter,source);gl.uniform3fv(mesh.u.emitAxis,axis);
 gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,garden);gl.uniform1i(mesh.u.garden,6);
 gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,surfaces);gl.uniform1i(mesh.u.surfaces,8);
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,areaDepth.texture);gl.uniform1i(mesh.u.areaDepth,7);
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,skyDepth.texture);gl.uniform1i(mesh.u.lightDepth,3);
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,floorDepth.texture);gl.uniform1i(mesh.u.floorDepth,5);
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
 gl.uniform1f(post.u.marked,selectedIndex/255);gl.uniform1i(post.u.probeLit,probeLit);
 gl.uniform3fv(post.u.accent,pieceMarked&&!fitMarked&&!inBath()&&warning()?[.88,.28,.12]:[.045,.49,.39]);
 gl.uniform2f(post.u.pixel,1/view.width,1/view.height);
 targets.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(post.u[['cTex','nTex','dTex'][i]],i)});
 if(sample){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
 gl.drawArrays(gl.TRIANGLES,0,3);
 gl.disable(gl.BLEND);refine(sample);
 ctx.clearRect(0,0,width,height);
 if(plan)annotate();
 if(ideasOpen&&caseTab){
   $('caseHelp').hidden=!checkingSpace()||$('ideaMeasure').hidden;
   $('ideaMeasure').textContent=checkingSpace()?'Back to 3D':'Check space';
 }
 if(ideasOpen&&checkingSpace()){
   if(caseTab)drawCabinetGaps();
   else if(studioRoom==='office')studyDimensions();
 }
 if(walk&&!hd)map();
}
function move(dx,dz){
 const clear=canStand;
 let [x,z]=walkPos;
 if(clear(x+dx,z))x+=dx;
 if(clear(x,z+dz))z+=dz;
 walkPos=[x,z];
}
// The room picker follows the walker from room to room.
const walkRooms={'Living room':0,'Living / kitchen':0,Kitchen:1,Bedroom:2,Wardrobe:3,Office:4,Shower:5,Hall:6};
function map(){
 const here=walkRooms[roomName(...walkPos)];
 if(here!=null&&$('walkRoom').value!==String(here))$('walkRoom').value=here;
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
  tag([1.2,7.7],'Office',big?'2.88 × 2.44 m':'');tag([3.45,8.23],'Shower');
  if(big){tag([7.41,2.48],'Walk-in');tag([5.27,6.73],'Hall')}
 }
 if(!measuring||!points.length)return;
 const a=points[0],b=points[1]||pointer||a;
 ctx.beginPath();ctx.lineWidth=3;ctx.strokeStyle='#ac4520';ctx.moveTo(...project(a));ctx.lineTo(...project(b));ctx.stroke();
 for(let v of [a,b]){ctx.beginPath();ctx.fillStyle='#b0411b';ctx.arc(...project(v),5,0,PI*2);ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.4;ctx.stroke()}
 tag([(a[0]+b[0])/2,(a[1]+b[1])/2-22*span/height],'≈ '+hypot(a[0]-b[0],a[1]-b[1]).toFixed(2)+' m');
}

function reset(next=mode,i=walkIndex,ruler=false){
 hideIdeas();
 closeHDSwap();
 if(hd&&next!=='walk')setHD(false);
 mode=next;walkIndex=i;measuring=ruler;points=[];keys.clear();drag=null;zoom=1;
 photoIndex=-1;eyeHeight=1.55;$('photoAngle').selectedIndex=0;
 const r=rooms[i],walk=mode==='walk',plan=mode==='plan';
 for(let id of ['orbit','plan','walk'])pressed(id,id===mode);
 pressed('roomsTab',mode==='room');
 $('lighting').hidden=plan;$('map').hidden=!walk;$('labelRow').hidden=!plan;$('wallRow').hidden=walk||plan||mode==='room';
 $('stamp').textContent=walk?r[0]:plan?'Plan   /   Approximate':'First floor   /   3D';
 $('stamp').hidden=walk;$('walkRoom').hidden=!walk;$('walkRoom').value=i;
 view.style.cursor=ruler?'crosshair':walk?'move':'grab';
 $('guide').textContent=walk?'W A S D to move  ·  Drag to look  ·  Esc to exit':ruler?'Click two points  ·  Click again to restart  ·  Esc to exit':plan?'Drag furniture to move · Drag floor to pan':'Drag furniture to move · Drag floor to orbit · Scroll to zoom';
 $('ruler').textContent=ruler?'Finish measuring':'Measure on plan';pressed('ruler',ruler);
 centre=[plan?4.04:3.5,.48,plan?4.58:4.82];yaw=plan?0:walk?r[4]:.41;pitch=plan?PI/2:walk?r[5]:.98;walkPos=[r[2],r[3]];
 if(phoneLayout()||$('sidebar').hidden)panel(false);
 setRoomMode();
 $('pad').hidden=!walk||!touchScreen();
 ensureStanding();changed();
}
