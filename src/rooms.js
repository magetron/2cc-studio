// Room studio: one room at a time, with every fitting and piece of furniture swappable.
const fitSlots=__FIT__;
const fitOrder=Object.keys(fitSlots);
const fitDefault=Object.fromEntries(fitOrder.map(k=>[k,'listed']));
const fitFinishes=fitOrder.map(k=>fitSlots[k]).filter(s=>s.finish);
const FACADE=[.229,-.973];
// Boxes are [x0,z0,x1,z1] in metres. Walls list outward normals; a wall facing the camera is cut low.
// A wall given by name instead follows that wall: it is the end of a crossing wall inside the junction.
// Living room and kitchen boxes follow the split line (see roomBox).
const studioRooms={
 living:{name:'Living room',yaw:-2.36,alt:-.79,add:'Armchairs',
   walls:{West:[-1,0],'Lounge divider':[1,0],'Living to hall':[0,1],Office:'Living to hall'}},
 kitchen:{name:'Kitchen',yaw:-.785,alt:.785,add:'Chairs',
   walls:{'Angled facade':FACADE,West:[-1,0],'Lounge divider':[1,0]}},
 open:{name:'Living & kitchen',yaw:-2.2,alt:-.95,add:'Armchairs',
   walls:{'Angled facade':FACADE,West:[-1,0],'Lounge divider':[1,0],'Living to hall':[0,1],Office:'Living to hall'}},
 bedroom:{name:'Main bedroom',box:[3.478,.58,6.86,6.283],yaw:2.36,alt:.79,add:'Bedside',
   walls:{'Angled facade':FACADE,'Lounge divider':[-1,0],'Living to hall':[0,1],'Entry and bedside':[1,0],'Walk-in partition':[1,0],
   'Wardrobe return':'Entry and bedside'}},
 walkin:{name:'Walk-in wardrobe',box:[6.64,1.30,8.29,3.385],yaw:2.36,alt:.79,add:'Rugs',
   walls:{'Angled facade':FACADE,'Walk-in partition':[-1,0],'Wardrobe return':[0,1],'Wardrobe end':[1,0],'Entry and bedside':'Wardrobe return'}},
 office:{name:'Office / bedroom 2',box:[-.21,6.125,2.585,9.365],yaw:-2.36,alt:-.79,add:'Office chairs',
   walls:{West:[-1,0],'Living to hall':[0,-1],Office:[1,0],'Study and shower':[0,1]}},
 hall:{name:'Entrance hall',box:[2.445,6.18,6.86,8.305],hole:[2.43,7.345,4.312,9.4],yaw:2.36,alt:.79,add:'Side',
   walls:{'Living to hall':[0,-1],Office:[-1,0],Bathroom:[0,1],'Bathroom return':[-1,0],'Hall cupboards back':[0,1],'Entry and bedside':[1,0],'Shower return':[-1,0]}},
 shower:{name:'Shower room'}
};
const roomOf={'Living room':'living',Kitchen:'kitchen','Living / kitchen':'open',Bedroom:'bedroom',Wardrobe:'walkin',Office:'office',Hall:'hall',Shower:'shower'};
const sideOverrides={
 'Front door':'Entry and bedside','Living door':'Lounge divider','Main bedroom door':'Lounge divider',
 'Study door':'Living to hall','Bathroom door':'Bathroom return','Walk-in door':'Walk-in partition',
 'Kitchen | sink return':'West','Kitchen | tiles and ledge':'West','Living | trailing plants':'West','West soffits':'West',
 'Kitchen | hob and drawers':'Angled facade','Kitchen | splashback':'Angled facade','Kitchen | wall units':'Angled facade',
 'Kitchen | oven and fridge':'Angled facade','Kitchen | end panel':'Angled facade',
 'Living | television':'Living to hall','Living | art':'Lounge divider','Main | artwork':'Lounge divider',
 'Hall | two stores':'Hall cupboards back','Office | corner cupboard':'Study and shower','Panel radiator':null
};
// Near walls lose what hangs on them; what stands on the floor is cut to a low plinth.
const hideNear=['windows','lintel','highDecor','wallArt','upper','overhead','sills'];
const NEAR_CUT=.12;
let fit={...fitDefault},studioRoom='living',roomView='room',roomSel=null,roomSpan=[4,4];
const isFit=k=>k.startsWith('fit:');
const pressed2=(b,x)=>b.setAttribute('aria-pressed',String(x));
const inBath=()=>mode==='room'&&studioRoom==='shower';
const SPLIT_MIN=1.5,SPLIT_MAX=5,LIVING_END=6.283;
function roomBox(room){
 if(room==='kitchen')return [-.22,-.26,3.64,split.z+.05];
 if(room==='living')return [-.22,split.z,3.64,LIVING_END];
 if(room==='open')return [-.22,-.26,3.64,LIVING_END];
 return studioRooms[room].box;
}
const resolveRoom=r=>split.open?(r==='living'||r==='kitchen'?'open':r):r==='open'?'living':r;
// Fittings in the open space belong to whichever side of the split line they stand on.
function fitRoom(s){
 if(s.room!=='kitchen'&&s.room!=='living')return s.room;
 if(split.open)return 'open';
 return s.finish?'kitchen':s.at[1]<split.z?'kitchen':'living';
}
const fitOption=slot=>fitSlots[slot].options.find(o=>o.key===fit[slot])||fitSlots[slot].options[0];
function sideOf(name,layer){
 if(isFit(layer)){
   const [,slot,,twin]=layer.split(':');
   return twin?fitSlots[slot].twin:fitSlots[slot].side;
 }
 if(name in sideOverrides)return sideOverrides[name];
 if(['walls','lintel','trim','sills','windows'].includes(layer))return name.split(' | ')[0];
 return null;
}
function fitShown(k,exporting=false){
 const [,slot,key]=k.split(':'),s=fitSlots[slot];
 if(!s||fit[slot]!==key)return false;
 if(exporting)return s.cat!=='overhead';
 if(s.cat==='overhead')return mode==='walk'||(mode==='room'&&roomView!=='above');
 return visible(s.cat);
}
function fitMaterial(m){
 for(const s of fitFinishes)if(m.name===s.finish){const o=fitOption(s.key);if(o.colour)return o}
}
function kindFor(m){
 if(m.name==='Shower tile'&&bath.tile===4)return 18;
 return fitMaterial(m)?.kind||m.extras.surface;
}
// Walls whose outer face points towards the camera.
function nearWalls(){
 const near=new Set();
 if(mode!=='room'||inBath()||pitch>1.3)return near;
 const tx=-sin(yaw),tz=cos(yaw);
 const walls=Object.entries(studioRooms[studioRoom].walls);
 for(const [w,n] of walls)if(typeof n!=='string'&&n[0]*tx+n[1]*tz>.15)near.add(w);
 for(const [w,n] of walls)if(typeof n==='string'&&near.has(n))near.add(w);
 return near;
}
function roomClip(){
 if(mode!=='room'||inBath())return null;
 return {box:roomBox(studioRoom),hole:studioRooms[studioRoom].hole||[0,0,0,0]};
}
// Fit the room box into the view, whatever the yaw.
function frameRoom(){
 const [x0,z0,x1,z1]=roomBox(studioRoom);
 const R=[cos(yaw),0,sin(yaw)],U=[sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)],F=[sin(yaw)*cos(pitch),-sin(pitch),-cos(yaw)*cos(pitch)];
 const r=[1e9,-1e9],u=[1e9,-1e9];
 for(const x of [x0,x1])for(const z of [z0,z1])for(const y of [0,2.36]){
   const a=x*R[0]+z*R[2],b=x*U[0]+y*U[1]+z*U[2];
   r[0]=min(r[0],a);r[1]=max(r[1],a);u[0]=min(u[0],b);u[1]=max(u[1],b);
 }
 const mid=[(x0+x1)/2,1,(z0+z1)/2],t=mid[0]*F[0]+mid[1]*F[1]+mid[2]*F[2];
 // Extra room at the top keeps the view buttons clear of the walls.
 const h=u[1]-u[0],rm=(r[0]+r[1])/2,um=(u[0]+u[1])/2+h*.05;
 centre=[0,1,2].map(i=>rm*R[i]+um*U[i]+t*F[i]);
 roomSpan=[h*1.18,(r[1]-r[0])*1.06];
}
const roomViewNames=()=>studioRoom==='shower'?[['room','Room'],['vanity','Mirror wall'],['shower','Shower wall'],['above','Above']]:
 [['room','Room'],['turn','Turn 90°'],['above','Above'],['eye','Eye level']];
function roomCamera(which){
 roomView=which;
 if(studioRoom==='shower')bathCamera(which);
 else{
   const r=studioRooms[studioRoom];
   yaw=which==='turn'?r.alt:which==='above'?0:r.yaw;pitch=which==='above'?PI/2:.56;zoom=1;
   // Look in from the window side when the TV sits on the bedroom wall.
   if(tvWall==='side'&&['living','open'].includes(studioRoom)&&which!=='above'){
     yaw=which==='turn'?2.79:1.22;pitch=.76;
   }
   frameRoom();
 }
 for(const b of $('roomViews').children)pressed2(b,b.dataset.view===which);
 changed();
}
function enterRoom(room,sel=null){
 storeOpen=storeOpen&&mode==='room'&&room!=='shower'&&!sel;storeTarget='add';
 studioRoom=resolveRoom(room);roomSel=sel;showFocus=!!sel;
 if(sel?.startsWith('bath:'))bathSlot=sel.slice(5);
 reset('room');
 // On a phone the panel is a bottom sheet, so the room stays in view above it.
 showTab('furniture');panel(true);
}
function setRoomMode(){
 const open=mode==='room';
 showTab(paneTab);$('app').classList.toggle('sheet',open);
 $('roomViews').hidden=!open;$('pad').hidden=true;
 if(open){
   $('stamp').textContent=studioRooms[studioRoom].name;
   $('guide').textContent=inBath()?'Select a fitting · Drag to orbit · Scroll to zoom':
     'Select an item · Drag furniture to move · Drag floor to orbit · Scroll to zoom';
   $('sidebar').scrollTop=0;
   const views=$('roomViews');views.replaceChildren();
   for(const [id,label] of roomViewNames()){
     const b=document.createElement('button');b.id='view-'+id;b.dataset.view=id;b.textContent=label;
     b.onclick=()=>{
       if(id==='eye'){
          reset('walk',({living:0,kitchen:1,open:0,bedroom:2,walkin:3,office:4,hall:6})[studioRoom]);
          panel(false);view.focus();
       }else roomCamera(id);
     };views.appendChild(b);
   }
   setAddCategory();roomCamera('room');roomRefresh();
 }else showFocus=false;
 touchGuide();
}
// ---------------------------------------------------------------- furniture swaps
const slotCategory={seat:'Sofas',dine:'Dining',table:'Coffee',rug:'Rugs',media:'Media',bed:'Beds',bedside:'Bedside',work:'Desks',
 studyChair:'Office chairs',studyRug:'Rugs',studyBench:'Benches'};
const singular={Dining:'Dining table',Chairs:'Chair',Benches:'Bench',Sofas:'Sofa',Armchairs:'Armchair',Coffee:'Coffee table',Side:'Side table',
 Media:'TV unit',Rugs:'Rug',Beds:'Bed',Bedside:'Bedside table',Desks:'Desk','Office chairs':'Office chair'};
const backed=['Sofas','Media','Beds','Bedside','Desks','Armchairs'];
// Where each original group stands: a centre, or the middle of the back edge against a wall.
const slotFrames={seat:{a:0,back:[1.41,2.91]},dine:{a:0,at:[1.45,2.26]},table:{a:0,at:[1.46,4.55]},rug:{a:0,at:[1.407,4.187]},
 media:{a:180,back:[1.38,6.11]},bed:{a:90,back:[6.622,3.606]},bedside:{a:90,back:[6.622,4.639]},work:{a:180,back:[1.535,9.134]}};
const frontOf=a=>[-Math.sin(a*rad),Math.cos(a*rad)];
const categoryOf=p=>library[p.key].category==='Original'?slotCategory[p.slot]||'Original':library[p.key].category;
function pieceChoices(p){
 const cat=slotCategory[p.slot]||categoryOf(p),out=[];
 if(p.slot&&choices[p.slot])out.push(p.slot+':0');
 const daybed=p.slot==='studyBench'||(p.slot==='work'&&!pieces.some(q=>q.slot==='studyBench'));
 out.push(...stockKeys.filter(k=>library[k].category===cat||(daybed&&k==='stock:daybed')));
 if(p.slot&&choices[p.slot])choices[p.slot].items.forEach((_,i)=>{if(i)out.push(p.slot+':'+i)});
 return out;
}
function swapPose(old,key){
 const m=library[key];
 // Original group coordinates are already rotated into the plan, whereas
 // stock models face +z. Preserve the user's edited back edge in either case.
 const f0=slotFrames[old.slot];
 if(f0&&old.moved){
   const from=library[old.key].category==='Original';
   const to=m.category==='Original';
   const angle=(old.a+(from?f0.a:0))%360;
   const a=(angle-(to?f0.a:0)+360)%360;
   const depth=(p,original)=>original&&f0.a%180?dimensions(p).w:dimensions(p).d;
   const delta=f0.back?(depth({key},to)-depth(old,from))/2:0;
   const dir=frontOf(angle);
   return {...makePiece(key,old.x+dir[0]*delta,old.z+dir[1]*delta,a,old.slot),moved:true};
 }
 if(m.category==='Original'){
   const it=makePiece(key,null,null,0,old.slot);
   if(library[old.key].category==='Original'&&old.key.split(':')[0]===key.split(':')[0]){
     it.x+=old.x-library[old.key].x;it.z+=old.z-library[old.key].z;it.a=old.a;
   }
   if(old.slot?.startsWith('study'))Object.assign(it,{x:old.x,z:old.z,a:old.a,moved:old.moved});
   return it;
 }
 const {d}=m;
 let f=old.slot&&slotFrames[old.slot],a=old.a,x=old.x,z=old.z;
 if(key==='stock:daybed'&&(old.slot==='work'||old.slot==='studyBench'))f={a:270,back:[.028,7.40]};
 else if(old.slot==='studyBench'&&!old.moved)f={a:270,back:[.037,7.017]};
 if(f&&!(old.slot==='dine'&&library[old.key].category==='Dining')){
   a=f.a;
   if(f.at)[x,z]=f.at;
   else{const v=frontOf(a);x=f.back[0]+v[0]*d/2;z=f.back[1]+v[1]*d/2}
 }else if(m.storage||backed.includes(m.category)){
   const v=frontOf(a),grow=(d-dimensions(old).d)/2;x+=v[0]*grow;z+=v[1]*grow;
 }
 if(m.storage)return {...makePiece(key,x,z,a,old.slot),replaces:old.replaces};
 return makePiece(key,x,z,a,old.slot);
}
function swapPiece(key){
 if(!current)return;
 if(key==='off'){
   const name=pieceName(current);
   commit(()=>{pieces.splice(pieces.indexOf(current),1);current=null;roomSel=null});
   return toast('Removed '+name);
 }
 if(key===current.key&&!current.w)return;
 if(stored(current)&&library[key]?.storage&&current.replaces){storeTarget="piece";return chooseStorage(key)}
 const before=pieceName(current),p=swapPose(current,key);
 commit(()=>{pieces[pieces.indexOf(current)]=p;current=p;roomSel='piece'});
 const reason=warning();
 toast(reason?reason+' · drag to adjust':before+' → '+pieceName(p));
}
const stockAngle=cat=>({Desks:180,Media:180,Beds:90,Bedside:90})[cat]||0;
function addToRoom(key){
 if(library[key].storage){storeTarget='add';return chooseStorage(key)}
 const m=library[key],box=roomBox(studioRoom),spot=anchors[m.category];
 const here=spot&&roomOf[roomName(...spot)]===studioRoom;
 const [x,z]=here?spot:[(box[0]+box[2])/2,(box[1]+box[3])/2];
 place(makePiece(key,x,z,stockAngle(m.category)));
}
// ---------------------------------------------------------------- panel
function chooseItem(sel){
 if(storeOpen){storeTarget=sel.startsWith('fit:')&&niches[sel.slice(4)]?sel.slice(4):'add';if(storeTarget==='add')storeOpen=false}
 roomSel=sel;showFocus=true;
 if(sel.startsWith('bath:'))bathSlot=sel.slice(5);
 roomRefresh();showTab('furniture');panel(true);update();
}
function badge(kind){
 const s=document.createElement('em');s.className='badge '+({'IKEA':'ikea','Not IKEA':'generic'}[kind]||'');
 s.textContent=kind;return s;
}
function optionCard({key,name,size,price,thumb,tag,on,click,label}){
 // Cards with their own action button are plain boxes: a button may not hold another.
 const b=document.createElement(label?'div':'button');
 if(!label)b.type='button';
 b.dataset.key=key;b.className='bathCard';
 b.setAttribute('aria-label',name+(size?' · '+size:''));
 if(thumb){const img=document.createElement('img');img.alt='';img.loading='lazy';img.src=thumb;b.appendChild(img)}
 else b.className+=' bare';
 if(tag)b.appendChild(badge(tag));
 const t=document.createElement('strong');t.textContent=name;b.appendChild(t);
 if(size){const note=document.createElement('span');note.textContent=size;b.appendChild(note)}
 if(price){const p=document.createElement('span');p.className='price';p.textContent=price;b.appendChild(p)}
 if(label){const go=document.createElement('button');go.type='button';go.textContent=label;go.onclick=e=>{e.stopPropagation();click()};b.appendChild(go)}
 else b.onclick=click;
 if(!label)b.setAttribute('aria-pressed',String(!!on));
 return b;
}
function itemList(area=studioRoom){
 if(area==='shower')return bathSlots.map(k=>({sel:'bath:'+k,title:bathNames[k],now:bathItem(k).name}));
 const here=r=>area==='open'?['living','kitchen','open'].includes(r):r===area;
 const local=activeFurniture?pieces.filter(p=>here(roomOf[roomName(p.x,p.z)])):[];
 const list=local.map(p=>({sel:'piece',piece:p,title:singular[categoryOf(p)]||categoryOf(p),now:pieceName(p)}));
 for(const k of fitOrder){
   const s=fitSlots[k];
   if(here(fitRoom(s)))list.push({sel:'fit:'+k,title:s.name,now:fitOption(k).name});
 }
 return list;
}
function selectedOptions(target=roomSel,piece=current){
 if(!target)return null;
 if(target.startsWith('bath:')){
   const slot=target.slice(5),sel=bathItem(slot);
   return {title:bathNames[slot],now:sel.name,url:sel.url,id:target,
     cards:bathOptions[slot].map(o=>({key:o.key,name:o.name,size:o.size,price:o.price,thumb:o.thumb,
       tag:o.key==='off'?'':o.key===bathListed[slot]?'As listed':o.url?'IKEA':'Not IKEA',on:o.key===sel.key,click:()=>swapBath(slot,o.key)}))};
 }
 if(target.startsWith('fit:')){
   const slot=target.slice(4),s=fitSlots[slot],sel=fitOption(slot);
   return {title:s.name,now:sel.name,url:sel.url,note:s.note,id:target,
     cards:s.options.map(o=>({key:o.key,name:o.name,size:o.size,price:o.price,thumb:o.thumb,
       tag:o.key==='off'?'':o.key==='listed'?'As listed':o.ikea?'IKEA':'Not IKEA',on:o.key===sel.key,
       click:()=>{if(fit[slot]!==o.key)commit(()=>{
         if(niches[slot]){
           pieces=pieces.filter(p=>p.replaces!==slot);
           if(!pieces.includes(current))current=null;
           if(o.key!=='off'&&s.cat==='storage')storage=true;
         }
         fit={...fit,[slot]:o.key};
       },false)}}))};
 }
 if(!piece)return null;
 const p=piece,cat=categoryOf(p);
 const cards=pieceChoices(p).map(k=>{
   const m=library[k],original=m.category==='Original',[slot,i]=k.split(':');
   return {key:k,name:original?choices[slot].items[i].split(' · ')[0]:m.name,
     size:original?choices[slot].items[i].split(' · ').slice(1).join(' · ')||sizeText(m):m.finish+' · '+sizeText(m,m.round),
     price:m.price,thumb:m.thumb,tag:original?(+i?'Not IKEA':'As listed'):'IKEA',on:k===p.key&&!p.w,click:()=>swapPiece(k)};
 });
 cards.push({key:'off',name:'None',size:'Remove this piece',click:()=>swapPiece('off')});
 return {title:singular[cat]||cat,now:pieceName(p),url:p.w?null:library[p.key].url,id:'piece:'+p.key+':'+pieces.indexOf(p)+':'+(p.w||0),
   note:warning()?warning()+' · drag the piece in the view to clear it.':'',cards};
}

// HD and the room editor share the same choices and history. Selecting a target
// here only chooses what to preview, and never triggers a camera reset.
function quickOptions(item){
 const niche=item.sel.startsWith('fit:')&&item.sel.slice(4);
 const target=stored(item.piece)?'piece':niches[niche]&&activeFurniture?niche:null;
 const base=selectedOptions(item.sel,item.piece).cards;
 if(!target)return base;
 // Use the same dimensions and collision checks as the storage browser.
 // Trying a cabinet must not change selection or edit history.
 const cards=target==='piece'?[]:base;
 for(const key of storageKeys){
   const m=library[key],on=item.piece?.key===key&&!item.piece.w;
   if(!on&&storageTrial(key,target,item.piece).error)continue;
   cards.push({key,name:m.name,thumb:m.thumb,size:m.finish+' · '+storeSize(m),
     price:m.price,tag:'IKEA',on,click:()=>chooseStorage(key,target)});
 }
 return cards;
}
function closeHDSwap(){
 $('quickSwap').hidden=true;pressed('swapHD',false);
}
$('quickClose').onclick=()=>{closeHDSwap();view.focus()};
function updateQuickArrows(){
 const grid=$('quickCards');
 $('quickPrev').disabled=grid.scrollLeft<2;
 $('quickNext').disabled=grid.scrollLeft+grid.clientWidth>=grid.scrollWidth-2;
}
$('quickCards').onscroll=updateQuickArrows;
for(const dir of [-1,1])$(dir<0?'quickPrev':'quickNext').onclick=()=>{
 const grid=$('quickCards');
 grid.scrollBy({left:dir*grid.clientWidth*.76,behavior:'smooth'});
};
$('swapHD').onclick=()=>{
 if(!$('quickSwap').hidden)return closeHDSwap();
 const area=roomOf[roomName(...walkPos)]||['living','kitchen','bedroom','walkin','office','shower','hall'][walkIndex];
 const list=itemList(['living','kitchen'].includes(area)?'open':area);
 if(!list.length)return toast('No furniture in this room.');
 const select=$('quickTarget'),grid=$('quickCards');
 select.replaceChildren(...list.map((it,i)=>new Option(it.title+' · '+it.now,String(i))));
 const preferred=photoIndex===1?'media':['seat','dine','bed',null,'work'][walkIndex];
 const match=list.findIndex(it=>preferred&&it.piece&&(it.piece.slot===preferred||categoryOf(it.piece)===slotCategory[preferred]));
 select.selectedIndex=max(0,match);
 select.onchange=()=>{
   const item=list[select.selectedIndex];
   const choices=quickOptions(item);
   // Keep the selected item beside the first alternatives on narrow screens.
   const cards=choices.filter(c=>c.key!=='off').sort((a,b)=>Number(!!b.on)-Number(!!a.on));
   grid.replaceChildren(...cards.map(c=>optionCard({...c,click:()=>{
     closeHDSwap();
     if(item.piece&&item.piece.key===c.key&&!item.piece.w){view.focus();return}
     if(item.piece)current=item.piece;
     c.click();view.focus();
   }})));
   grid.scrollLeft=0;
   updateQuickArrows();
 };
 $('quickSwap').hidden=false;pressed('swapHD',true);select.onchange();
};
const roomShort={living:'Living',kitchen:'Kitchen',open:'Living & kitchen',bedroom:'Bedroom',walkin:'Walk-in',office:'Study',hall:'Hall',shower:'Shower'};
function renderTabs(){
 const tabs=$('roomTabs');
 if(tabs.dataset.open!==String(split.open)){
   tabs.dataset.open=String(split.open);
   tabs.replaceChildren(...Object.keys(studioRooms).filter(k=>resolveRoom(k)===k).map(k=>{
     const b=document.createElement('button');b.type='button';b.id='room-'+k;b.dataset.room=k;b.textContent=roomShort[k];b.title=studioRooms[k].name;
     b.onclick=()=>{if(studioRoom!==k||mode!=='room')enterRoom(k)};
     return b;
   }));
 }
 for(const b of tabs.children)pressed2(b,b.dataset.room===studioRoom);
}
function roomRefresh(){
 if(mode!=='room')return;
 if(resolveRoom(studioRoom)!==studioRoom){studioRoom=resolveRoom(studioRoom);setRoomMode();return}
 renderTabs();
 const openArea=['kitchen','living','open'].includes(studioRoom);
 $('splitBlock').hidden=!openArea;$('layoutBlock').hidden=!openArea;
 if(openArea)renderLayouts();
 if(openArea){
   $('openPlan').checked=split.open;$('splitRow').hidden=split.open;
   $('splitLine').value=Math.round(split.z*100);
   $('splitValue').textContent=split.z.toFixed(2)+' m';
 }
 $('bathTools').hidden=!inBath();$('addBlock').hidden=inBath();
 if(roomSel==='piece'&&(!current||roomOf[roomName(current.x,current.z)]!==studioRoom))roomSel=null;
 // Items in this room
 const slotsBox=$('itemSlots');slotsBox.replaceChildren();
 for(const it of itemList()){
   const b=document.createElement('button');b.type='button';
   const on=it.piece?roomSel==='piece'&&current===it.piece:roomSel===it.sel;
   b.textContent=it.title;
   const now=document.createElement('span');now.textContent=it.now;b.appendChild(now);
   pressed2(b,on);
   b.onclick=()=>{if(it.piece){select(it.piece);chooseItem('piece')}else chooseItem(it.sel)};
   slotsBox.appendChild(b);
 }
 $('itemsHelp').textContent=inBath()?'Select a fitting here or in the view to see its alternatives.':
   slotsBox.children.length?'Select an item here or in the view to see its IKEA alternatives.':
   'Nothing movable in this room yet. Add an IKEA piece below.';
 // The selected item's options
 const info=selectedOptions(),grid=$('itemGrid');
 $('itemTitle').textContent=info?info.title:'';$('itemCurrent').textContent=info?info.now:'';
 $('itemHelp').hidden=!info;$('itemLink').hidden=!info?.url;
 if(info?.url)$('itemLink').href=info.url;
 $('itemNote').hidden=!info?.note;$('itemNote').textContent=info?.note||'';
 if(!info){grid.replaceChildren();grid.dataset.active=''}
 else if(grid.dataset.active!==info.id){
   grid.replaceChildren(...info.cards.map(optionCard));grid.dataset.active=info.id;
 }else for(const [b,c] of [...grid.children].map((b,i)=>[b,info.cards[i]]))b.setAttribute('aria-pressed',String(!!c?.on));
 // Shower mirror height
 const mirror=inBath()&&roomSel==='bath:mirror'&&bathItem('mirror');
 $('mountRow').hidden=!mirror?.base;
 if(mirror?.base){
   const mount=$('mount');mount.min=106;mount.max=224-mirror.height;mount.value=mirror.base+bath.lift;
   $('mountValue').textContent=mount.value+' cm';
 }
 if(inBath()){
   $('bathScheme').selectedIndex=bathStyles.findIndex(s=>s.name===bath.name);
   if($('bathScheme').selectedIndex<0)$('bathScheme').selectedIndex=bathStyles.length;
   for(const k of ['tile','metal']){
     const buttons=$(k+'Options').children;
     for(let j=0;j<buttons.length;j++)buttons[j].setAttribute('aria-pressed',String(j===bath[k]));
   }
 }else renderAdd();
 storagePanel();
}
function renderAdd(){
 const grid=$('addGrid'),cat=$('addCategory').value;
 if(grid.dataset.active===cat)return;
 grid.dataset.active=cat;
 grid.replaceChildren(...stockKeys.filter(k=>library[k].category===cat).map(k=>{
   const m=library[k];
   return optionCard({key:k,name:m.name,size:m.finish+' · '+sizeText(m,m.round),price:m.price,thumb:m.thumb,tag:'IKEA',label:'+ Add to room',click:()=>addToRoom(k)});
 }));
}
function setupRooms(){
 setupBath();setupLayouts();setupStorage();
 $('openPlan').onchange=()=>{
   const open=$('openPlan').checked;
   commit(()=>{split={...split,open}},false);
   enterRoom(open?'open':'living');
 };
 // Drag to preview; the release is one undo step.
 let splitBefore=null;
 $('splitLine').oninput=()=>{
   splitBefore??=snapshot();
   split={...split,z:clamp(+$('splitLine').value/100,SPLIT_MIN,SPLIT_MAX)};
   frameRoom();roomRefresh();changed();
 };
 $('splitLine').onchange=()=>{
   if(!splitBefore)return;
   record(splitBefore);splitBefore=null;sync();
 };
 for(const c of storageTypes)singular[c]=c;
 for(const c of Object.keys(singular))$('addCategory').add(new Option(singular[c],c));
 $('addCategory').onchange=renderAdd;
 $('roomsTab').onclick=()=>{
   const here=mode==='walk'?roomOf[roomName(...walkPos)]:current?roomOf[roomName(current.x,current.z)]:null;
   enterRoom(here||studioRoom);
 };
}
function setAddCategory(){
 const want=studioRooms[studioRoom].add;
 if(want&&$('addCategory').value!==want){$('addCategory').value=want;renderAdd()}
}
