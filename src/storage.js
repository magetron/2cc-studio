// Storage can replace a fitted run, or stand independently against a clear wall.
// Wall segments are [axis, fixed coordinate, start, end, facing degrees] in plan metres.
const storageKeys=stockKeys.filter(k=>library[k].storage);
const storageTypes=[...new Set(storageKeys.map(k=>library[k].category))];
const stored=p=>!!(p&&library[p.key]?.storage);
const niches={
 hallstore:[5.56,8.095,180,2.17,.905],officestore:[.303,9.155,180,.595,.60],
 wardrobe:[5.671,6.125,180,1.948,.617],walkin:[8.07,2.58,90,1.16,.4],
 shelves:[.016,5.866,270,.5,.46]
};
const wallRuns={
 office:[['x',2.42,7.12,9.14,90],['x',.02,6.31,8.54,270],['z',6.30,.02,1.76,0],['z',9.138,.02,2.42,180]],
 bedroom:[['x',3.65,.95,5.39,270],['x',6.625,3.23,6.10,90],['z',6.108,4.7,6.63,180]],
 walkin:[['x',8.06,1.98,3.16,90],['z',3.16,6.85,8.06,180]],
 hall:[['z',8.078,4.49,6.62,180],['z',7.17,2.62,3.55,180],['z',6.30,4.59,6.58,0]],
 living:[['x',3.46,1.53,5.39,90],['z',6.11,.02,2.50,180],['x',.02,4.82,6.10,270]],
 kitchen:[['x',3.46,1.53,5.39,90],['x',.02,2.46,2.77,270]]
};
wallRuns.open=[...wallRuns.living,wallRuns.kitchen[1]];
const homeRoom={Bookcases:'office',Cubes:'office',Wardrobes:'bedroom',Drawers:'bedroom',
 'Office storage':'office','Kitchen units':'kitchen','Shoe storage':'hall',Shelving:'office',Boxes:'office'};
const matches=(s,q)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(
 q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase());
const storeSize=m=>[m.w,m.d,m.h].map(x=>Math.round(x*1000)/10).join(' × ')+' cm';
function atBack(key,x,z,a){
 const v=frontOf(a),d=library[key].d/2;
 return makePiece(key,x+v[0]*d,z+v[1]*d,a);
}
function alongWall(key,room,list){
 const w=library[key].w;
 for(const [axis,fixed,start,end,a] of wallRuns[room]||[]){
   let lo=start+w/2,hi=end-w/2;
   if(axis==='x'&&room==='living')lo=Math.max(lo,split.z+w/2);
   if(axis==='x'&&room==='kitchen')hi=Math.min(hi,split.z-w/2);
   if(hi<lo)continue;
   const steps=Math.ceil((hi-lo)/.045);
   for(let j=0;j<=steps;j++){
     const u=lo+(hi-lo)*j/Math.max(1,steps);
     if(room==='office'&&axis==='x'&&fixed<.1&&library[key].h>1.05&&u+w/2>6.92&&u-w/2<8.41)continue;
     const p=atBack(key,axis==='x'?fixed:u,axis==='x'?u:fixed,a);
     if(!conflicts(p,list,storage,activeFurniture&&decor))return p;
   }
 }
 return null;
}
let storeOpen=false,storeTarget='add';
function stockStorage(key){
 const room=resolveRoom(homeRoom[library[key].category]||'living');
 const [x0,z0,x1,z1]=roomBox(room);
 return alongWall(key,room,activeFurniture?pieces:[])||makePiece(key,(x0+x1)/2,(z0+z1)/2);
}
function storageTrial(key){
 const m=library[key];
 if(storeTarget==='add'){
   const p=alongWall(key,studioRoom,activeFurniture?pieces:[]);
   return p?{p}:{error:'No clear wall found'};
 }
 if(storeTarget==='piece'){
   const p=swapPose(current,key);
   p.replaces=current.replaces;
   const niche=niches[current.replaces];
   if(niche&&m.w>niche[3]+.002)return {error:'Too wide for recess'};
   if(niche&&m.d>niche[4]+.002)return {error:'Too deep for recess'};
   const error=conflicts(p,pieces.filter(q=>q!==current),storage,decor);
   return {p,error};
 }
 const [x,z,a,width,depth]=niches[storeTarget];
 if(m.w>width+.002)return {error:'Too wide for recess'};
 if(m.d>depth+.002)return {error:'Too deep for recess'};
 const p=atBack(key,x,z,a);
 p.replaces=storeTarget;
 const error=conflicts(p,pieces.filter(q=>q.replaces!==storeTarget),storage,decor,storeTarget);
 return {p,error};
}
function chooseStorage(key){
 const {p,error}=storageTrial(key);
 if(error)return toast(error);
 const slot=storeTarget;
 const old=slot==='piece'?current:slot==='add'?null:pieces.find(q=>q.replaces===slot);
 if(!old&&pieces.length>=MAX_PIECES)return toast('Remove a piece before adding another.');
 if(!activeFurniture&&slot==='add'){
    storeTarget='piece';place(p,false,true);return;
 }
 storeTarget='piece';
 commit(()=>{
   if(!activeFurniture){pieces=[];decor=false}
   if(niches[slot])fit={...fit,[slot]:'off'};
   if(old&&pieces.includes(old))pieces[pieces.indexOf(old)]=p;
   else pieces.push(p);
   current=p;roomSel='piece';showFocus=activeFurniture=true;
 });
 toast(library[key].name+' · '+storeSize(library[key]));
}
function storeSelection(){
 const k=roomSel?.startsWith('fit:')&&roomSel.slice(4);
 return niches[k]?k:roomSel==='piece'&&stored(current)?'piece':'add';
}
function toggleStore(open,target=storeSelection()){
 storeOpen=open&&!inBath();storeTarget=target;
 if(open&&inBath()){chooseItem('bath:unit');$('itemTitle').scrollIntoView?.({block:'start'});return}
 $('sidebar').scrollTop=0;
 roomRefresh();
}
function storagePanel(){
 const open=storeOpen&&!inBath();
 $('roomDetails').hidden=open;$('storeBrowser').hidden=!open;
 $('storageTab').textContent=inBath()?'Wall storage':'IKEA storage';
 pressed('storageTab',open);pressed('detailsTab',!open);
 $('moreStorage').hidden=inBath()||storeSelection()==='add';
 const movable=roomSel==='piece'&&activeFurniture&&stored(current);
 $('storeActions').hidden=!movable;
 if(!open)return;
 $('caseEdit').hidden=!movable;
 if(movable){
   const m=dimensions(current);
   for(const k of ['W','D','H'])$('case'+k).value=Math.round(m[k.toLowerCase()]*1000)/10;
   $('storeMessage').textContent=warning()||storeSize(m)+(current.w?' · custom size':'');
 }
 const select=$('storeTarget');
 select.replaceChildren(new Option('Add a new piece','add'));
 if(movable)select.add(new Option('Swap '+pieceName(current),'piece'));
 for(const [k,niche] of Object.entries(niches)){
   if(fitRoom(fitSlots[k])===studioRoom)
     select.add(new Option('Replace '+fitSlots[k].name.toLowerCase()+' · '+Math.round(niche[3]*1000)/10+' cm',k));
 }
 if(![...select.options].some(o=>o.value===storeTarget))storeTarget='add';
 select.value=storeTarget;
 renderStorage();
}
function renderStorage(){
 const q=$('storeQuery').value,cat=$('storeCategory').value;
 const limit=['storeWidth','storeDepth','storeHeight'].map(id=>+$(id).value||Infinity);
 const items=[];
 for(const k of storageKeys){
   const m=library[k];
   if(cat&&cat!==m.category||!matches([m.name,m.category,m.finish,m.url.split('/').at(-2)].join(' '),q))continue;
   if([m.w,m.d,m.h].some((v,i)=>100*v>limit[i]+.001))continue;
   const {error}=storageTrial(k);
   if(error&&$('clearOnly').checked)continue;
   items.push({k,m,error});
 }
 const sort=$('storeOrder').value;
 const score=m=>sort==='price'?parseFloat(m.price.slice(1)):sort==='width'?m.w:sort==='depth'?m.d:0;
 items.sort((a,b)=>Number(!!a.error)-Number(!!b.error)||score(a.m)-score(b.m));
 const total=items.filter(i=>!i.error).length;
 $('storeSummary').textContent=items.length?total+' clear · '+items.length+' shown · W × D × H':
   'No matches. Clear the filters or choose another wall.';
 const niche=niches[storeTarget];
 $('storeHint').textContent=niche?'Recess about '+Math.round(niche[3]*1000)/10+' × '+Math.round(niche[4]*1000)/10+' cm. Swapping clears the built-in.':
    storeTarget==='piece'?'Swaps keep the back edge in place. Choose Add for another piece.':
    'Finds a clear wall in this room. Choose a cupboard above to replace it.';
 $('storeGrid').replaceChildren(...items.map(({k,m,error})=>{
   const same=storeTarget==='piece'&&current.key===k&&!current.w;
   const b=optionCard({key:k,name:m.name,thumb:m.thumb,size:m.finish+' · '+storeSize(m),
     price:m.price,label:same?'In use':error||(storeTarget==='add'?'+ Add':'Swap in'),click:()=>chooseStorage(k)});
   b.children[b.children.length-1].disabled=same||!!error;
   b.classList.toggle('selected',same);
   const link=document.createElement('a');link.textContent='IKEA UK ↗';link.href=m.url;
   link.target='_blank';link.rel='noopener noreferrer';b.appendChild(link);
   return b;
 }));
}
function sizeStorage(e){
 e.preventDefault();
 if(!stored(current))return;
 const [w,d,h]=['caseW','caseD','caseH'].map(k=>+$(k).value/100);
 if(![w,d,h].every(n=>Number.isFinite(n)&&n>=.1)||w>4||d>2||h>2.36)return toast('Check the cabinet dimensions.');
 const v=frontOf(current.a),shift=(d-dimensions(current).d)/2;
 const test={...current,w,d,h,x:current.x+v[0]*shift,z:current.z+v[1]*shift};
 const reason=conflicts(test,pieces.filter(q=>q!==current),storage,decor);
 if(reason)return toast(reason+' · try a smaller size or move the unit');
 commit(()=>Object.assign(current,test));
 toast('Custom size · '+storeSize(test));
}
function setupStorage(){
 $('caseForm').onsubmit=sizeStorage;
 $('category').add(new Option('All storage','Storage'));
 for(const c of storageTypes){
    $('category').add(new Option(c,c));$('storeCategory').add(new Option(c,c));
 }
 $('detailsTab').onclick=()=>toggleStore(false);
 $('storageTab').onclick=$('moreStorage').onclick=()=>toggleStore(true);
 $('storeTarget').onchange=()=>{storeTarget=$('storeTarget').value;renderStorage()};
 for(const k of ['storeWidth','storeDepth','storeHeight','storeQuery'])$(k).oninput=renderStorage;
 for(const k of ['storeOrder','storeCategory','clearOnly'])$(k).onchange=renderStorage;
 $('storeClear').onclick=()=>{
   for(const k of ['storeWidth','storeDepth','storeHeight','storeQuery','storeCategory','storeOrder'])$(k).value='';
   $('clearOnly').checked=false;renderStorage();
 };
 $('storeTurn').onclick=()=>$('rotate').click();
 $('storeRemove').onclick=()=>swapPiece('off');
 $('storeCopy').onclick=()=>{
   if(current.w)return $('duplicate').click();
   storeTarget='add';chooseStorage(current.key);storagePanel();
 };
}
