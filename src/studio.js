// The editor stores only layout data. Meshes and thumbnails stay shared.
// Selection ids 1-180 are furniture, 181 onwards are room fittings and 255 the shower room.
const MAX_PIECES=180;
let pieces=nordic(),current=pieces.find(p=>p.slot==='dine'),scheme=5,palette=0;
let colours=palettes[0].slice(),storage=true,styled=true,decor=true,previous=[],future=[],messageTimer;
const copy=data=>JSON.parse(JSON.stringify(data));
const cm=x=>Math.round(x*100);
const warning=()=>current?conflicts(current,pieces,storage,decor):'';
const sizeText=(m,round=false)=>(round?'Ø '+cm(m.w):cm(m.w)+' × '+cm(m.d))+' × '+cm(m.h)+' cm';
function toast(text){
 $('toast').textContent=text;clearTimeout(messageTimer);
 messageTimer=setTimeout(()=>$('toast').textContent='',3600);
}
function snapshot(){
 return copy({separateStudy:true,tvWall,lighting:$('lighting').selectedIndex,bath,fit,split,pieces,index:pieces.indexOf(current),scheme,palette,colours,storage,decor,styled,furniture:activeFurniture});
}
function restore(s){
 if(s.pick){s={...s,pieces:initialLayout(s.pick),separateStudy:true,decor:true,index:0,scheme:s.scheme===5?6:s.scheme}}
 if(!Array.isArray(s.pieces)||s.pieces.length>MAX_PIECES||!s.pieces.every(p=>Object.hasOwn(library,p.key)&&
   [p.x,p.z,p.a].every(Number.isFinite))||s.colours.length!==3)throw Error('Invalid layout');
 $('lighting').selectedIndex=[0,1,2].includes(s.lighting)?s.lighting:0;
 tvWall=['end','side','off'].includes(s.tvWall)?s.tvWall:'end';
 const saved=s.bath;
 if(saved&&bathSlots.every(k=>bathOptions[k].some(m=>m.key===saved[k]))&&bathTiles[saved.tile]&&bathMetals[saved.metal])bath=copy(saved);
 else bath={...bathStyles[0],lift:0};
 split={open:s.split?.open===true,z:clamp(Number(s.split?.z)||2.88,SPLIT_MIN,SPLIT_MAX)};
 fit=Object.fromEntries(fitOrder.map(k=>[k,fitSlots[k].options.some(o=>o.key===s.fit?.[k])?s.fit[k]:'listed']));
 mountPreview=null;
 pieces=copy(s.pieces);if(!s.separateStudy)separateStudy(pieces);
 current=pieces[s.index]||null;scheme=s.scheme;palette=s.palette;
 colours=s.colours.slice();storage=s.storage;decor=s.decor;styled=s.styled!==false;activeFurniture=s.furniture;
 sync();
}
function record(before){
 previous.push(before);if(previous.length>80)previous.shift();future=[];
}
function commit(action,custom=true){
 const before=snapshot();
 action();if(custom)scheme=6;record(before);sync();
}
function historyStep(from,to){
 if(!from.length||drag)return;
 to.push(snapshot());restore(from.pop());
}
$('undo').onclick=()=>historyStep(previous,future);
$('redo').onclick=()=>historyStep(future,previous);
function panel(show){
 $('sidebar').hidden=!show;$('panel').textContent=show?'Hide panel':'Show panel';
 $('panel').setAttribute('aria-expanded',String(show));
}
// One panel with three tabs. Furniture shows the room's items in the Rooms view and the catalogue elsewhere.
var paneTab='furniture';
function showTab(t){
 if(t!=='ideas'&&ideasOpen){ideasOpen=false;update()}
 paneTab=t;
 const room=mode==='room';
 $('ideasPane').hidden=t!=='ideas';
 $('roomPane').hidden=t!=='furniture'||!room;
 $('furniture').hidden=t!=='furniture'||room;
 $('layout').hidden=t!=='style';
 pressed('ideas',t==='ideas');pressed('browse',t==='furniture');pressed('settings',t==='style');
 $('sidebar').scrollTop=0;
}
const tab=furniture=>showTab(furniture?'furniture':'style');
$('browse').onclick=()=>showTab('furniture');$('settings').onclick=()=>showTab('style');
$('panel').onclick=()=>panel($('sidebar').hidden);
$('done').onclick=()=>panel(false);
function refreshStatus(){
 if(!current)return;
 const p=current,b=library[p.key];
 $('readout').textContent=sizeText(dimensions(p),b.round)+' · '+roomName(p.x,p.z);
 const reason=warning();
 $('warning').textContent=reason?reason+' · move the piece to clear it.':'';
 $('posX').value=cm(p.x);$('posZ').value=cm(p.z);$('angle').value=Math.round(p.a);
}
const pieceName=p=>p.w?(stored(p)?'Custom storage':'Custom table'):library[p.key].name;
function inspector(){
 const sel=$('selection');sel.replaceChildren(new Option('Choose a piece',-1));
 pieces.forEach((p,j)=>sel.add(new Option((j+1)+'. '+pieceName(p)+' · '+roomName(p.x,p.z),j)));
 sel.value=pieces.indexOf(current);
 $('inspector').hidden=!current;$('pickHelp').hidden=!!current;
 $('customSwap').disabled=!current;
 if(current){
   const meta=library[current.key];
   $('title').textContent=pieceName(current);
   $('source').hidden=!meta.url||!!current.w;
   if(meta.url)$('source').href=meta.url;
   refreshStatus();
 }
 for(const card of $('products').children){
   const same=!!current&&!current.w&&card.dataset.key===current.key;
   card.classList.toggle('current',same);
   const button=card.querySelector('.replace');
   button.disabled=!current||same;
   button.textContent=same?'In use':'Swap';
   button.title=current?'Replace '+pieceName(current):'Select a piece first';
 }
}
let beforeListing=null;
function sync(){
 $('tvPosition').value=tvWall;renderIdeas();
 closeHDSwap();
 const comparing=beforeListing&&previous.at(-1)===beforeListing;
 $('listedLayout').textContent=comparing?'My layout':'Use listed layout';
 $('listedLayout').title=comparing?'Return to your previous design':'Load the advertised furniture, finishes and lighting';
 $('undo').disabled=!previous.length;$('redo').disabled=!future.length;
 $('storage').checked=storage;$('styling').checked=styled;
 $('scheme').selectedIndex=scheme;$('palette').selectedIndex=palette;
 $('notes').textContent=schemes[scheme]?.note||'Your layout. Use Save to keep a copy in this browser.';
 swatches.forEach((_,i)=>$('col'+i).value=colours[i]);
 pressed('furnished',activeFurniture);pressed('empty',!activeFurniture);
 for(const k of Object.keys(choices)){
   const item=pieces.find(p=>p.slot===k);
   const sel=$('pick-'+k),value=item?.key.split(':');
   sel.value=!item?-1:value[0]===k?value[1]:-2;
   sel.options[sel.options.length-1].text=item?pieceName(item):'Catalogue';
 }
 inspector();roomRefresh();ensureStanding();changed();
}
function select(it,fromView=false){
 if(it&&!activeFurniture)dirtyLight=true;
 current=it;
 if(it)activeFurniture=true;
 if(mode==='room'){if(storeOpen)storeTarget=stored(it)?'piece':'add';roomSel=it?'piece':null;showFocus=!!it;roomRefresh()}
 else if(fromView&&it){
   tab(true);
   if(!phoneLayout()&&$('sidebar').hidden)toast(pieceName(it)+' selected · Show panel to swap it');
 }
 inspector();pressed('furnished',activeFurniture);pressed('empty',!activeFurniture);update();
}
$('selection').onchange=()=>{select(pieces[+$('selection').value]||null);if(mode==='walk')reset('orbit')};
function focusSelection(){
 if(!current)return;
 if(mode==='walk'||measuring)reset('orbit');
 const {w,d,h}=dimensions(current);
 centre=[current.x,mode==='plan'?.48:h*.47,current.z];
 zoom=clamp(10.6/(max(w,d)+2.16),1,4);
 if(phoneLayout())panel(false);
 update();
}
$('focusPiece').onclick=focusSelection;
function editView(){
 if(measuring||mode==='walk')reset(mode==='walk'?'orbit':'plan');
 if(phoneLayout()&&mode!=='room')panel(false);
}
function place(p,replace=false,exact=false){
 if(replace&&!current)return;
 if(!replace&&pieces.length>=MAX_PIECES)return toast('Remove a piece before adding another.');
 if(!activeFurniture&&!replace){
   // Empty is normally just a view. The first edit there starts a reversible blank layout.
   const before=snapshot();
   const first=exact?p:vacant(p,[],storage,false);
   if(!first||!inFlat(first.x,first.z))return toast('Choose a spot inside the apartment.');
   pieces=[first];current=first;activeFurniture=true;if(mode==='room')roomSel='piece';decor=false;scheme=6;record(before);
   editView();sync();toast('Started an empty layout. Undo to restore your furniture.');return;
 }
 if(replace){
   if(!p.w&&(stored(p)&&stored(current)||pieceChoices(current).includes(p.key)))p=swapPose(current,p.key);
   else Object.assign(p,{x:current.x,z:current.z,a:current.a,slot:current.slot,moved:current.moved});
 }else if(!exact){
   p=vacant(p,pieces,storage,decor);
   if(!p)return toast('No clear spot nearby. Swap a piece or drag onto the floor.');
 }
 if(!inFlat(p.x,p.z))return toast('Place the centre inside the apartment.');
 const replacing=replace?pieceName(current):'';
 commit(()=>{
   if(replace)pieces[pieces.indexOf(current)]=p;else pieces.push(p);
   current=p;activeFurniture=true;
   if(mode==='room'){roomSel='piece';showFocus=true}
 });
 editView();
 if(!exact&&!replace&&mode!=='room'){
   const dx=p.x-centre[0],dz=p.z-centre[2];
   if(zoom>1.3||Math.abs(dx*cos(yaw)+dz*sin(yaw))>span*width/height*.43||
      Math.abs(dx*sin(yaw)-dz*cos(yaw))*sin(pitch)>span*.42)focusSelection();
 }
 const reason=warning();
 toast(reason?reason+' · drag to adjust':(replace?replacing+' → ':'Added ')+pieceName(p));
}
function stockPiece(key){
 if(library[key].storage)return stockStorage(key);
 const b=library[key],spot=anchors[b.category];
 return makePiece(key,...spot,stockAngle(b.category));
}
function movePiece(x,z,a=current.a){
 if(!inFlat(x,z))return toast('Keep the centre inside the apartment.');
 commit(()=>Object.assign(current,{x,z,a:(a%360+360)%360,moved:true}));
}
$('rotate').onclick=()=>movePiece(current.x,current.z,current.a+90);
$('duplicate').onclick=()=>place({...current,slot:null,replaces:undefined});
$('remove').onclick=()=>{if(current)commit(()=>{pieces.splice(pieces.indexOf(current),1);current=null})};
for(const id of ['posX','posZ','angle'])$(id).onchange=()=>{
 if(!current)return;
 const v=['posX','posZ','angle'].map(k=>$(k).valueAsNumber);
 if(v.every(Number.isFinite))movePiece(v[0]/100,v[1]/100,v[2]);
 refreshStatus();
};
function renderCards(){
 const grid=$('products');grid.replaceChildren();
 const term=$('query').value.toLowerCase().trim(),category=$('category').value;
 const order=Object.keys(singular),rank=k=>order.indexOf(library[k].category)*1000+stockKeys.indexOf(k);
 for(const key of stockKeys.slice().sort((a,b)=>rank(a)-rank(b))){
   const m=library[key];
   if(category!=='All pieces'&&m.category!==category&&!(category==='Storage'&&m.storage))continue;
   if(!matches([m.name,m.category,m.finish,sizeText(m,m.round),m.storage?'storage':''].join(' '),term))continue;
   const card=document.createElement('article');
   card.className='card';card.dataset.key=key;
   card.innerHTML='<a target="_blank" rel="noopener noreferrer"></a><span></span><span></span><div class="actions"><button>+ Add</button><button class="replace">Swap</button></div>';
   const a=card.querySelector('a');a.textContent=m.name+' ↗';a.href=m.url;
   a.title='View '+m.name+' on IKEA UK';
   const info=card.querySelectorAll('span');
   info[0].textContent=m.finish;info[1].textContent=m.storage?storeSize(m)+' · '+m.price:sizeText(m,m.round);
   const img=document.createElement('img');img.alt=m.name+' '+m.finish;img.loading='lazy';img.src=m.thumb;
   img.draggable=true;img.title='Drag onto the floor to place';
   img.ondragstart=e=>{e.dataTransfer.setData('application/x-2cc-piece',key);e.dataTransfer.effectAllowed='copy';$('stage').classList.add('dragging')};
   img.ondragend=()=>$('stage').classList.remove('dragging');
   card.prepend(img);
   const buttons=card.querySelectorAll('button');
   buttons[0].onclick=()=>place(stockPiece(key));buttons[1].onclick=()=>place(stockPiece(key),true);
   grid.appendChild(card);
 }
 $('noProducts').hidden=!!grid.children.length;inspector();
}
$('query').oninput=$('category').onchange=renderCards;
$('customTable').onclick=()=>{$('tableForm').hidden=!$('tableForm').hidden};
$('shape').onchange=()=>{
 const round=$('shape').selectedIndex===1;
 $('customD').disabled=round;$('widthName').textContent=round?'Diameter':'Width';
};
$('tableForm').onsubmit=e=>{
 e.preventDefault();const round=$('shape').selectedIndex===1;
 const key=(round?['stock:ash','stock:ebony']:['stock:oak','stock:long'])[$('finish').selectedIndex];
 const w=+$('customW').value/100,d=round?w:+$('customD').value/100;
 place({...stockPiece(key),w,d,h:+$('customH').value/100},e.submitter===$('customSwap'));
};

function loadScheme(i,listing=false,uncovered=false){
 const s=schemes[i];
 commit(()=>{
   if(listing){
     fit={...fitDefault};if(uncovered)fit.plantstand='window';
     mountPreview=null;storage=true;$('lighting').selectedIndex=1;
   }
   tvWall='end';scheme=i;pieces=i===5?nordic():initialLayout(uncovered?[6,...s.pick.slice(1)]:s.pick);
   current=pieces.find(p=>p.slot==='dine')||null;
   activeFurniture=decor=true;
   palette=s.palette;colours=palettes[palette].slice();
 },false);
}
$('scheme').onchange=()=>loadScheme($('scheme').selectedIndex);
function viewListing(i=0){
 // One history step keeps the user's layout, including colours and custom fittings.
 if(!beforeListing||previous.at(-1)!==beforeListing){
   loadScheme(0,true,i===6);
   beforeListing=previous.at(-1);
   sync();
 }
 photoView(i);
}
$('tour').onclick=()=>viewListing();
$('listedLayout').onclick=()=>{
 const i=photoIndex<0?max(0,photoAngles.findIndex(([room])=>room===walkIndex)):photoIndex;
 if(beforeListing&&previous.at(-1)===beforeListing){
   historyStep(previous,future);photoView(i);
 }else viewListing(i);
};
$('saveMix').onclick=()=>{
 favourite=snapshot();$('recall').disabled=false;
 try{localStorage.setItem(favouritesKey,JSON.stringify(favourite));toast('Saved in this browser')}
 catch{toast('Saved for this session only')}
};
$('recall').onclick=()=>{
 if(!favourite)return;
 const before=snapshot();
 try{restore(favourite);record(before);sync();toast('Saved layout restored')}
 catch{restore(before);toast('That layout could not be read.')}
};
for(const [key,{title,items}] of Object.entries(choices)){
 const label=document.createElement('label');label.textContent=title;
 const sel=document.createElement('select');sel.id='pick-'+key;
 items.forEach((text,i)=>sel.add(new Option(text,i)));sel.add(new Option('None',-1));
 const extra=new Option('Catalogue',-2);extra.disabled=true;sel.add(extra);
 label.appendChild(sel);$('catalog').appendChild(label);
 sel.onchange=()=>commit(()=>{
   const old=pieces.find(p=>p.slot===key);
   const next=key+':'+sel.value;
   const it=+sel.value<0?null:old?swapPose(old,next):makePiece(next,null,null,0,key);
   if(old)pieces.splice(pieces.indexOf(old),1);
   if(it)pieces.push(it);
   current=it;activeFurniture=true;
 });
}
$('lighting').onchange=update;
$('walls').oninput=changed;$('labels').oninput=update;
$('styling').onchange=()=>commit(()=>styled=$('styling').checked,false);
$('storage').onchange=()=>commit(()=>storage=$('storage').checked,false);
for(const id of ['furnished','empty'])$(id).onclick=()=>commit(()=>{
 activeFurniture=id==='furnished';if(!activeFurniture)current=null;
},false);
for(let id of ['orbit','plan','walk'])$(id).onclick=()=>reset(id);
$('ruler').onclick=()=>reset('plan',walkIndex,!measuring);
$('fit').onclick=()=>photoIndex>=0?photoView(photoIndex):reset(mode,walkIndex,measuring);
function changeZoom(f){zoom=clamp(zoom*f,photoIndex>=0?.45:mode==='walk'?.7:.62,mode==='walk'?1.95:6);update()}
$('plus').onclick=()=>changeZoom(1.18);$('minus').onclick=()=>changeZoom(1/1.18);
rooms.forEach(([title],i)=>$('walkRoom').add(new Option(title,i)));
$('walkRoom').onchange=()=>{reset('walk',+$('walkRoom').value);view.focus()};
swatches.forEach((s,i)=>{
 const label=document.createElement('label');label.style='display:grid;justify-items:center;gap:3px;font-size:12px';
 label.innerHTML='<input type="color" id="col'+i+'" aria-label="'+s+' colour" value="'+palettes[0][i]+'">'+['Walls','Boards','Kitchen'][i];
 $('swatches').appendChild(label);
 $('col'+i).oninput=update;
 $('col'+i).onchange=()=>commit(()=>{palette=4;colours[i]=$('col'+i).value});
});
$('palette').onchange=()=>commit(()=>{palette=$('palette').selectedIndex;colours=palettes[palette].slice()});

// Invert the orthographic projection on the floor, maintaining the original grab offset.
function floorPoint(e){
 const r=view.getBoundingClientRect(),u=(e.clientX-r.left-width/2)*span/height;
 const v=((e.clientY-r.top-height/2)*span/height-centre[1]*cos(pitch))/max(.08,sin(pitch));
 return [centre[0]+u*cos(yaw)-v*sin(yaw),centre[2]+u*sin(yaw)+v*cos(yaw)];
}
view.ondragover=e=>{
 if(e.dataTransfer.types.includes('application/x-2cc-piece')){
    e.preventDefault();e.dataTransfer.dropEffect='copy';
 }
};
view.ondrop=e=>{
 e.preventDefault();$('stage').classList.remove('dragging');
 const key=e.dataTransfer.getData('application/x-2cc-piece');
 if(!stockKeys.includes(key))return;
 if(mode==='walk'||inBath())return toast('Use Plan, 3D or a room view to drop a piece.');
 const [x,z]=floorPoint(e);
 place({...stockPiece(key),x:cm(x)/100,z:cm(z)/100},false,true);
};
view.oncontextmenu=e=>e.preventDefault();
view.onpointerdown=e=>{
 if(!sceneReady||drag||!e.isPrimary)return;
 view.focus();view.setPointerCapture(e.pointerId);
 if(measuring&&!e.shiftKey&&e.button===0){
   if(points.length===2)points=[];pointer=point(e);points.push(pointer);update();return;
 }
 const pan=e.shiftKey||e.button!==0;
 let item=pan||e.altKey?null:pickAt(e);
 if(inBath()||item?.bathSlot){
   drag={bathSlot:item?.bathSlot};
 }else if(item?.fitSlot){
   drag={fitSlot:item.fitSlot};
 }else if(item&&isRug(item)&&item!==current&&mode==='orbit'&&e.pointerType!=='touch'){
   // A rug under the pointer still allows orbit on a drag. A click selects it.
   drag={rug:item};
 }else if(item){
   select(item,true);drag={item,start:floorPoint(e),x:item.x,z:item.z,before:snapshot()};
 }else drag={};
 Object.assign(drag,{id:e.pointerId,px:e.clientX,py:e.clientY,pan:pan||mode==='plan',moved:false});
};
view.onpointermove=e=>{
 if(measuring){pointer=point(e);update()}
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.px,dy=e.clientY-drag.py;
 if(!drag.moved&&hypot(dx,dy)<3)return;
 drag.px=e.clientX;drag.py=e.clientY;drag.moved=true;
 if(drag.item){
   const [x,z]=floorPoint(e);
   const qx=cm(drag.x+x-drag.start[0])/100,qz=cm(drag.z+z-drag.start[1])/100;
   if(inFlat(qx,qz)){
     drag.item.x=qx;drag.item.z=qz;drag.item.moved=true;
     refreshStatus();changed();
   }
   return;
 }
 if(mode==='walk'){yaw+=dx*.004;pitch=clamp(pitch+dy*.004,-1.33,1.42)}
 else if(drag.pan){
   const a=dx*span/height,b=dy*span/(height*max(.25,sin(pitch)));
   centre[0]+=-a*cos(yaw)+b*sin(yaw);centre[2]+=-a*sin(yaw)-b*cos(yaw);
 }else{yaw+=dx*.007;pitch=clamp(pitch+dy*.006,.08,PI/2)}
 update();
};
function finishDrag(cancel=false){
 const d=drag;drag=null;
 if(!d)return;
 update();
 if(!cancel&&!d.moved&&d.bathSlot){
   if(inBath())chooseItem('bath:'+d.bathSlot);
   else enterRoom('shower','bath:'+d.bathSlot);
   return;
 }
 if(!cancel&&!d.moved&&d.fitSlot){
   const room=resolveRoom(fitRoom(fitSlots[d.fitSlot]));
   if(mode==='room'&&studioRoom===room)chooseItem('fit:'+d.fitSlot);
   else enterRoom(room,'fit:'+d.fitSlot);
   return;
 }
 if(inBath())return;
 if(d.item&&d.moved){
    if(cancel){restore(d.before);return}
    record(d.before);scheme=6;sync();
    if(warning())toast(warning()+' · drag to adjust');
 }else if(!cancel&&!d.moved&&!d.item&&!measuring&&mode!=='walk'&&(!d.pan||mode==='plan'))select(d.rug||null,!!d.rug);
}
view.onpointercancel=()=>finishDrag(true);
view.onpointerup=view.onlostpointercapture=()=>finishDrag();
// Two fingers pinch to zoom; the first finger's drag stops while they do.
const touches=new Map();let pinch=null;
const spread=()=>{const [a,b]=[...touches.values()];return hypot(a[0]-b[0],a[1]-b[1])};
view.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return;
 touches.set(e.pointerId,[e.clientX,e.clientY]);
 if(touches.size===2){finishDrag(true);pinch={d:max(1,spread()),zoom}}
});
view.addEventListener('pointermove',e=>{
 if(!touches.has(e.pointerId))return;
 touches.set(e.pointerId,[e.clientX,e.clientY]);
 if(pinch&&touches.size===2){
   zoom=clamp(pinch.zoom*spread()/pinch.d,mode==='walk'?.7:.62,mode==='walk'?1.95:6);update();
 }
});
for(const type of ['pointerup','pointercancel'])view.addEventListener(type,e=>{
 touches.delete(e.pointerId);if(touches.size<2)pinch=null;
});
// Walking on a touch screen: hold an arrow to move or turn.
for(const b of $('pad').children){
 const k=b.dataset.k;
 b.onpointerdown=e=>{
   e.preventDefault();keys.add(k);last=performance.now();update();
   try{b.setPointerCapture(e.pointerId)}catch{}
 };
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys.delete(k);update()};
 b.oncontextmenu=e=>e.preventDefault();
}
view.addEventListener('wheel',e=>{e.preventDefault();if(!drag)changeZoom(Math.exp(-e.deltaY*.001))},{passive:false});
window.onkeydown=e=>{
 if(e.key==='Escape'){
   if(!$('quickSwap').hidden){closeHDSwap();view.focus();return}
   if(ideasOpen){hideIdeas();view.focus();return}
   if(drag)finishDrag(true);
   else if(mode==='walk'||mode==='room'||measuring)reset(measuring?'plan':'orbit');
   else select(null);
   return;
 }
 if(e.target.matches('input,select')||e.altKey||drag)return;
 const k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){
   if(k==='z'||k==='y'){e.preventDefault();$(k==='y'||e.shiftKey?'redo':'undo').click()}
   if(k==='s'){e.preventDefault();$('saveMix').click()}
   return;
 }
 if(mode==='walk'&&['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
   e.preventDefault();keys.add(k);update();return;
 }
 if(mode==='walk'||inBath()||measuring||!current||mode==='room'&&roomSel!=='piece')return;
 if(k==='delete'||k==='backspace'){e.preventDefault();$('remove').click()}
 if(k==='r')$('rotate').click();
 const dir={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k];
 if(dir){
   e.preventDefault();const step=e.shiftKey?.10:.01;
   movePiece(current.x+step*dir[0],current.z+step*dir[1]);
 }
};
window.onkeyup=e=>{if(keys.delete(e.key.toLowerCase()))update()};window.onblur=()=>{keys.clear();finishDrag()};

// Export the open-top apartment with only the chosen mesh instances. Every layer in use
// has been fetched; the buffer holds the model files those meshes come from.
function exportScene(){
 const scene={asset:MODELS.asset,materials:copy(MODELS.materials),meshes:[],nodes:[],scenes:[{nodes:[]}],scene:0,accessors:[],bufferViews:[],buffers:[{byteLength:0}]};
 scene.materials.forEach(m=>{
   const rgb=rgbFor(m);m.extras.srgb=rgb;
   m.pbrMetallicRoughness.baseColorFactor=[...rgb.map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4),m.pbrMetallicRoughness.baseColorFactor?.[3]??1];
 });
 const bases=new Map();let size=0;
 const addMesh=(m,model)=>{
   if(!bases.has(model)){bases.set(model,size);size+=model.chunk.length}
   const base=bases.get(model),take=id=>{
     const a={...model.data.accessors[id]},v=model.data.bufferViews[a.bufferView];
     a.bufferView=scene.bufferViews.push({buffer:0,byteOffset:base+v.byteOffset,byteLength:v.byteLength,target:v.kind==='i'?34963:34962})-1;
     return scene.accessors.push(a)-1;
   };
   return scene.meshes.push({...m,primitives:m.primitives.map(p=>({...p,attributes:{POSITION:take(p.attributes.POSITION),NORMAL:take(p.attributes.NORMAL)},indices:take(p.indices)}))})-1;
 };
 for(const model of models)for(const m of model.data.meshes){
   const k=m.extras.layer;
   if(['ceiling','overhead','sills'].includes(k))continue;
   if(k==='storage'&&!storage)continue;
   if(isBath(k)&&!bathVisible(k,true))continue;
   if(isFit(k)&&(!fitShown(k,true)||fitSlots[k.split(':')[1]].cat==='storage'&&!storage))continue;
   if(['furniture','highDecor','accessory'].includes(k)&&(!activeFurniture||!decor))continue;
   const id=wallHanging(m.name),hanging=hangingPose(id);
   if(id==='tv'&&tvWall==='off')continue;
   const dress=k.startsWith('dress:');
   const instances=library[k]||dress?(activeFurniture?pieces.filter(p=>dress?
     dressingLayer(p)===k:p.key===k):[]):[null];
   if(!instances.length)continue;
   const idx=addMesh(m,model);
   for(const it of instances){
     const {move,size}=hanging||pose(it),a=-(hanging?.a||it?.a||0)*rad/2;
     scene.scenes[0].nodes.push(scene.nodes.length);
     scene.nodes.push({name:it?pieceName(it):m.name,mesh:idx,translation:[move[0],bathOffset(k)+rugLift(it),move[1]],rotation:[0,sin(a),0,cos(a)],scale:size});
   }
 }
 scene.buffers[0].byteLength=size;
 const bin=new Uint8Array(size);
 for(const [model,base] of bases)bin.set(model.chunk,base);
 const raw=new TextEncoder().encode(JSON.stringify(scene)),length=Math.ceil(raw.length/4)*4;
 const data=new Uint8Array(28+length+bin.length),v=new DataView(data.buffer);
 [0x46546c67,2,data.length,length,0x4e4f534a].forEach((n,i)=>v.setUint32(i*4,n,true));
 data.fill(32,20,20+length);data.set(raw,20);v.setUint32(20+length,bin.length,true);v.setUint32(24+length,0x004e4942,true);
 data.set(bin,28+length);return data;
}
$('download').onclick=async()=>{
 if(!sceneReady)return;
 requestLayers();await Promise.allSettled(Object.values(modelLoads));
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([exportScene()],{type:'model/gltf-binary'}));
 a.download='2cc-layout.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
setupRooms();renderCards();sync();
const recoveredLayout=ptRecover();
new ResizeObserver(resize).observe($('stage'));reset('orbit');panel(!phoneLayout());
const startPhoto=window.location?.hash.match(/^#advert(?:-([1-7]))?$/);
if(startPhoto&&!recoveredLayout)viewListing(Number(startPhoto[1]||1)-1);
if(!recoveredLayout)ideasFromLink(window.location?.hash,true);
window.addEventListener('hashchange',()=>ideasFromLink(window.location.hash));
// Start fetching the flat once the layout is known.
loadScene().catch(fail);
