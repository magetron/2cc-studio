// The same rigid transforms drive drawing, floor clearance, walking and export.
// Floor coordinates are metres, measured from the upper left of the plan.
const library=__CATALOGUE__;
const tau=2*Math.PI, rad=Math.PI/180;
const slots=['seat','dine','table','rug','media','bed','work','bedside'];
const stockKeys=Object.keys(library).filter(k=>k.startsWith('stock:'));
const bounds=objects.filter(o=>!o[4].includes(':')||o[4].startsWith('bath:')||o[4].startsWith('fit:'));
const legacyBoxes={};
for(const [l,t,r,b,k] of objects){
 if(library[k]) (legacyBoxes[k]??=[]).push({x:(l+r)/2-library[k].x,z:(t+b)/2-library[k].z,w:r-l,d:b-t});
}
// Default spots for new pieces, by category.
const anchors={Dining:[1.63,2.18],Chairs:[2.25,2.2],Benches:[1.6,3.1],Sofas:[1.41,3.42],Armchairs:[2.55,4.7],Coffee:[1.46,4.58],Side:[2.7,3.51],
 Media:[1.38,5.88],Rugs:[1.41,4.19],Beds:[5.5,3.6],Bedside:[6.42,2.5],Desks:[1.53,8.86],'Office chairs':[1.53,8.3]};
function makePiece(key,x,z,a=0,slot=null){
 const m=library[key];
 return {key,x:x??m.x,z:z??m.z,a,slot};
}
function dimensions(it){
 const m=library[it.key];
 return {w:it.w??m.w,d:it.d??m.d,h:it.h??m.h};
}
// Earlier saves bundled everything in the study under one desk transform.
// Expand that transform exactly once so later edits can move each part freely.
function separateStudy(list){
 for(const desk of [...list]){
   if(!/^work:[012]$/.test(desk.key))continue;
   const i=desk.key.split(':')[1],{turn:[c,s],move:[x,z]}=pose(desk);
   for(const slot of ['studyChair','studyRug',...(i==='0'?['studyBench']:[])]){
     const key=slot+':'+min(1,+i),m=library[key];
     const v=m.z-(i==='2'&&slot==='studyChair'?.18:0);
     if(list.length<MAX_PIECES)list.push(makePiece(key,x+c*m.x-s*v,z+s*m.x+c*v,desk.a,slot));
   }
 }
 return list;
}
function initialLayout(picks){
 return separateStudy(slots.flatMap((slot,i)=>picks[i]<0?[]:[makePiece(slot+':'+picks[i],null,null,0,slot)]));
}
function nordic(){return __OPENING__}
function corners({x,z,w,d,a=0}){
 const c=Math.cos(a*rad),s=Math.sin(a*rad);
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+(i*c*w-j*s*d)/2,z+(i*s*w+j*c*d)/2]);
}
function footprints(it){
 const c=Math.cos(it.a*rad),s=Math.sin(it.a*rad);
 if(legacyBoxes[it.key])return legacyBoxes[it.key].map(b=>({
    ...b,x:it.x+b.x*c-b.z*s,z:it.z+b.x*s+b.z*c,a:it.a
 }));
 return [{x:it.x,z:it.z,a:it.a,...dimensions(it),round:library[it.key].round}];
}
function separation(b,x,z){
 const c=Math.cos(b.a*rad),s=Math.sin(b.a*rad);
 if(b.round)return Math.hypot(x-b.x,z-b.z)-b.w/2;
 const dx=Math.abs((x-b.x)*c+(z-b.z)*s)-b.w/2,dz=Math.abs((z-b.z)*c-(x-b.x)*s)-b.d/2;
 return Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz));
}
function crosses(a,b){
 const dx=b.x-a.x,dz=b.z-a.z;
 if(a.round)return separation(b,a.x,a.z)<a.w/2-.002;
 if(b.round)return separation(a,b.x,b.z)<b.w/2-.002;
 const angle=(a.a-b.a)*rad,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
 for(const [q,p] of [[a,b],[b,a]]){
   const u=Math.cos(q.a*rad),v=Math.sin(q.a*rad);
   if(2*Math.abs(u*dx+v*dz)>=q.w+c*p.w+s*p.d-.004||
      2*Math.abs(u*dz-v*dx)>=q.d+c*p.d+s*p.w-.004)return false;
 }
 return true;
}
// Use the generated wall outline so future plan edits affect placement too.
function inFlat(x,z){
 let inside=false;
 for(let i=0,j=outline.length-1;i<outline.length;j=i++){
   const [x0,z0]=outline[i],[x1,z1]=outline[j];
   if((z0>z)!==(z1>z)&&x<(x1-x0)*(z-z0)/(z1-z0)+x0)inside=!inside;
 }
 return inside;
}
const fixtures=bounds.map(([l,t,r,b,k])=>({x:(l+r)/2,z:(t+b)/2,w:r-l,d:b-t,a:0,k}));
const isRug=p=>p.key.startsWith('rug:')||p.key.startsWith('studyRug:')||library[p.key].category==='Rugs';
// Compress the pile under small items entirely supported by a rug. Leave
// straddling items on the floor so legs on bare boards never hover.
function rugLift(it){
 if(!it||isRug(it))return 0;
 let h=0;
 for(const rug of pieces){
   if(!isRug(rug))continue;
   const b=footprints(rug)[0];
   if(separation(b,it.x,it.z)>=0)continue;
   if(footprints(it).every(p=>corners({...p,w:p.w*.86,d:p.d*.86}).every(([x,z])=>separation(b,x,z)<0)))
     h=max(h,dimensions(rug).h*.8);
 }
 return h;
}
// The living room and kitchen are one open space. split.z is where the kitchen ends, measured
// down the sink wall from the window wall; split.open treats the whole space as one room.
let split={open:false,z:2.88};
const touchScreen=()=>matchMedia('(pointer:coarse)').matches||innerWidth<=800;
// Phones, upright or on their side: the panel starts hidden and slides over the view.
const phoneLayout=()=>innerWidth<=800||matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<=600;
// Phones and iPads skip the path tracer and its light bake (about 370,000 triangles traced
// for 22,632 probes): too much for their graphics chips, and on an iPhone it ended with 3D
// switched off. They use the grids baked into the page instead (loadBakedGrid).
const lightGraphics=()=>phoneLayout()||/iPhone|iPad|iPod/.test(globalThis.navigator?.userAgent||'')||
 globalThis.navigator?.platform==='MacIntel'&&navigator.maxTouchPoints>1;
// Touch wording for the hint line at the foot of the view.
function touchGuide(){
 if(!touchScreen())return;
 const g=$('guide');
 g.textContent=g.textContent.replace('Scroll to zoom','Pinch to zoom').replace('W A S D to move','Hold the arrows to move')
   .replace('Click two points','Tap two points').replace('Click again','Tap again').replace('  ·  Esc to exit','').replace(' · Esc to exit','')
   .replace('Select an item','Tap an item').replace('Select a fitting','Tap a fitting');
}
const roomName=(x,z)=>z>6.22?(x<2.51?'Office':z>7.27&&x<4.4?'Shower':'Hall'):x>6.69?'Wardrobe':x>3.55?'Bedroom':
 split.open?'Living / kitchen':z<split.z?'Kitchen':'Living room';
// Chairs and benches may slide under a dining table.
const seating=it=>['Chairs','Benches'].includes(library[it.key].category);
const tucks=(a,b)=>seating(a)&&library[b.key].category==='Dining'||seating(b)&&library[a.key].category==='Dining';
function conflicts(it,list,storage=true,decor=true,omitSlot=null){
 const boxes=footprints(it);
 for(const b of boxes){
   if(b.round ? !inFlat(b.x,b.z) : corners(b).some(([x,z])=>!inFlat(x,z)))return 'Outside the apartment';
   for(const f of fixtures){
     if(isBath(f.k)&&!bathVisible(f.k,true))continue;
     if(isFit(f.k)){
       const slot=f.k.split(':')[1];
       if(slot===omitSlot)continue;
       const cat=fitSlots[slot].cat;
       if(!fitShown(f.k,true)||(cat==='storage'&&!storage)||(cat==='furniture'&&!decor))continue;
     }
     if((f.k==='storage'&&!storage)||(f.k==='furniture'&&!decor))continue;
     if(Math.abs(b.x-f.x)>b.w+b.d+f.w||Math.abs(b.z-f.z)>b.d+b.w+f.d)continue;
     if(crosses(b,f))return ['walls','doors'].includes(f.k)?'Wall or door':'Fixed furniture';
   }
 }
 if(!isRug(it))for(const p of list){
   if(p===it||isRug(p)||tucks(it,p))continue;
   if(footprints(p).some(b=>boxes.some(a=>crosses(a,b))))return 'Overlaps '+library[p.key].name;
 }
 return '';
}
// Search from the requested spot outwards. Only additions get an automatic position.
function vacant(it,list,storage,decor,radius=3){
 const trial={...it};
 for(let i=0;i<=radius*10;i++){
   const count=i?Math.ceil(i*tau):1;
   for(let j=0;j<count;j++){
     const t=tau*j/count;
     trial.x=Math.round((it.x+i*.1*Math.cos(t))*100)/100;
     trial.z=Math.round((it.z+i*.1*Math.sin(t))*100)/100;
     if(!conflicts(trial,list,storage,decor))return trial;
   }
 }
 return null;
}
function dressingLayer(it){
 if(!styled||it.w)return null;
 if(it.key==='bed:0'&&it.madeUp)return 'dress:bed:0';
 return it.key.startsWith('stock:')?'dress:'+it.key.slice(6):null;
}
function pose(it){
 if(!it)return {move:[0,0],turn:[1,0],size:[1,1,1]};
 const b=library[it.key],c=Math.cos(it.a*rad),s=Math.sin(it.a*rad),{w,h,d}=dimensions(it);
 return {move:[it.x-c*b.x+s*b.z,it.z-s*b.x-c*b.z],turn:[c,s],size:[w/b.w,h/b.h,d/b.d]};
}
