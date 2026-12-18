// Shared by tests/editor.mjs (Node) and tests/editor.html (any browser, served over http).
// Exercise the editor in isolation, with a small DOM and WebGL test double.
export function runEditorTest(html){
const script=html.split('<script>')[1].split('</script>')[0]
 .replace('loadScene().catch(fail);','')
 .replace('const $=id=>document.getElementById(id);','');
const mocks=mockUI(html);
const run=new Function(...Object.keys(mocks),script+'\nreturn ('+exercise.toString()+')();');
return run(...Object.values(mocks));
}
function mockUI(html){
const elements={};
class Option{
 constructor(text,value){this.text=text;this.value=value}
}
const window={addEventListener(){}};
const localStorage={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
const innerWidth=1300,devicePixelRatio=1;
const setTimeout=()=>1,clearTimeout=()=>{};
const requestAnimationFrame=()=>1,matchMedia=()=>({matches:false});
class ResizeObserver{observe(){}}
const glMock=new Proxy({
 getShaderParameter:()=>true,getProgramParameter:(_,arg)=>arg==='LINK_STATUS',isContextLost:()=>false,
 checkFramebufferStatus:()=>'FRAMEBUFFER_COMPLETE',getParameter:()=>4096,
 measureText:t=>({width:t.length*8}),readPixels:(...args)=>args.at(-1)[3]=5
},{get:(t,p)=>p in t?t[p]:/^[A-Z]/.test(p)?p:()=>({})});
class Element{
 constructor(){
  this.children=[];this.options=[];this.dataset={};this.classList={toggle(){},add(){},remove(){}};
  this.value='';this.style={};this.selectedIndex=0;this.clientWidth=1100;this.clientHeight=880;
 }
 get valueAsNumber(){return +this.value}
 set id(x){elements[x]=this}
 set innerHTML(markup){
    for(const match of markup.matchAll(/id="([^"]+)"/g))elements[match[1]]=new Element();
    this.tags={a:[new Element()],button:[new Element(),new Element()],span:[new Element(),new Element()]};
 }
 querySelector(key){return key==='.replace'?this.tags.button[1]:this.tags[key][0]}
 querySelectorAll(key){return this.tags[key]}
 add(o){this.options.push(o)}
 click(){if(!this.disabled)this.onclick?.({stopPropagation(){}})}
 setAttribute(k,v){this[k]=v}
 getAttribute(k){return this[k]}
 appendChild(e){this.children.push(e)}
 prepend(e){this.children.unshift(e)}
 replaceChildren(...e){this.children=e;this.options=e.slice()}
 getBoundingClientRect(){return {left:0,top:0}}
 focus(){}
 setPointerCapture(){}
 getContext(){return glMock}
 addEventListener(){}
}
const document={getElementById:id=>elements[id],createElement:()=>new Element()};
for(const m of html.matchAll(/id="([\w-]+)"/g))elements[m[1]]=new Element();
const $=id=>{if(!elements[id])throw Error('Missing '+id);return elements[id]};
$('walls').value='.92';$('category').value='All pieces';$('labels').checked=true;

return {window,innerWidth,devicePixelRatio,document,localStorage,Option,$,ResizeObserver,
        setTimeout,clearTimeout,requestAnimationFrame,matchMedia};
}
function exercise(){
let count=0;
function check(b,t){if(!b)throw Error(t);count++}
check($('products').children.length===133,'catalogue');
check(pieces.every(p=>!conflicts(p,pieces)),'initial clearance');
const card=k=>$('products').children.find(c=>c.dataset.key==='stock:'+k);
const clickSwap=k=>card(k).querySelector('.replace').click();
const clickAdd=k=>card(k).querySelectorAll('button')[0].click();
sceneReady=true;materials=[{pbrMetallicRoughness:{},extras:{surface:1,srgb:[1,1,1]},name:'Plaster'}];
for(const key of Object.keys(library))byLayer[key]=[{category:key,material:0,bin:new Uint8Array(4)}];
// Every model file counts as fetched: the test double has no network.
missingLayers.clear();MODELS.materials=materials;
resize();draw(1);
for(const key of stockKeys.filter(k=>library[k].category==='Dining')){
 clickSwap(key.slice(6));draw(2);
 check(current.key===key&&current.x===1.8&&current.z===2.14&&pieces.length===13,'swap '+key);
 // Long tables are for the dining layouts; in the kitchen corner they are expected to clash.
 if(library[key].w<=1.25&&library[key].d<=1.1)check(!warning(),'overlap '+key);
}
$('rotate').click();clickSwap('oak');check(current.a===90,'angle');
$('undo').click();check(current.key===stockKeys.filter(k=>library[k].category==='Dining').at(-1),'undo');$('redo').click();check(current.key==='stock:oak','redo');
$('saveMix').click();$('remove').click();check(!current&&pieces.length===12,'remove');
$('recall').click();check(current.a===90&&pieces.length===13,'restore');
clickAdd('tray');check(current.key==='stock:tray'&&!warning()&&pieces.length===14,'add');
$('duplicate').click();check(pieces.length===15&&!warning(),'duplicate');
$('customW').value='131';$('customD').value='56';$('customH').value='72';
$('tableForm').onsubmit({submitter:$('customSwap'),preventDefault(){}});
check(Math.abs(pose(current).size[0]*library[current.key].w-1.31)<1e-6,'custom sizing');
$('query').value='TONSTAD';renderCards();check($('products').children.length===4,'filter');
$('query').value='';renderCards();
for(let i=0;i<6;i++){
 loadScheme(i);reset('walk',0);draw(20);
 check(canStand(...walkPos),'walk '+i);reset('plan');draw(30);
 check(pieces.every(p=>library[p.key]),'scheme '+i);
}
const ev={isPrimary:true,pointerId:1,button:0,clientX:334,clientY:250,shiftKey:false};
view.onpointerdown(ev);view.onpointermove({...ev,clientX:386});view.onpointerup();
check(current.key==='stock:ash'&&current.x>1.8,'Plan drag');
$('undo').click();check(current.x===1.8,'undo drag');
reset('orbit');draw(50);view.onpointerdown(ev);view.onpointermove({...ev,clientY:287});view.onpointerup();
check(current.z>2.14,'Orbit drag');
$('undo').click();check(current.z===2.14,'undo orbit');
$('empty').click();clickAdd('chair');check(pieces.length===1&&current.key==='stock:chair','empty start');
$('undo').click();$('undo').click();check(activeFurniture&&pieces.length===13,'undo empty');
reset('plan');draw(70);view.ondrop({...ev,clientX:550,clientY:440,dataTransfer:{getData:()=> 'stock:low'},preventDefault(){}});
check(current.key==='stock:low'&&current.x===4.04&&current.z===4.58,'catalogue drop');
$('undo').click();reset('orbit');draw(100);
const starting=snapshot();
check(!warning(),'No warning initially');
current=pieces[4];movePiece(.1,2.14);
check(!!warning(),'Catches collision');
restore(starting);
const testDesk=pieces.find(p=>p.slot==='work');
select(testDesk);clickSwap('desk');check(current.key==='stock:desk'&&current.x===testDesk.x,'desk swap');
restore(starting);
for(const p of pieces)check(!isRug(p)?!canStand(p.x,p.z)||p.slot==='work':true,'walk bounds '+p.key);
$('ruler').click();check(mode==='plan'&&measuring,'measure mode');draw(105);
view.onpointerdown(ev);view.onpointerdown({...ev,clientX:450});draw(109);
check(points.length===2,'measurement points');reset('orbit');
const meshKeys=['fit:shelves:listed','fit:shelves:kallax','fit:light-living:listed','walls','ceiling','sills','storage','stock:chair','stock:ash','dress:ash','stock:pine'];
const testModel={data:{meshes:meshKeys.map(layer=>({extras:{layer},name:layer,primitives:[]})),accessors:[],bufferViews:[]},chunk:new Uint8Array(4)};
models.push(testModel);
const exportJSON=()=>{
 const out=exportScene(),v=new DataView(out.buffer);
 check(v.getUint32(8,true)===out.length,'glb length');
 return JSON.parse(String.fromCharCode(...out.slice(20,20+v.getUint32(12,true))));
};
let ex=exportJSON();
check(ex.meshes.length===6&&ex.nodes.length===7&&ex.meshes[0].name==='fit:shelves:listed','visible instances');
const chairs=ex.nodes.filter(n=>n.mesh===3);
check(chairs.length===2&&chairs[0].translation[0]===.9&&chairs[1].translation[0]===2.7,'chair transforms');
select(pieces[4]);clickSwap('pine');ex=exportJSON();
check(ex.meshes.at(-1).name==='stock:pine'&&!ex.meshes.find(m=>m.name.includes('ash')),'swapped export');
restore(starting);
// Room studio: every room opens, lists its items, and swaps keep pieces against their walls.
for(const room of Object.keys(studioRooms)){
 enterRoom(room);draw(200);
 check(mode==='room'&&$('itemSlots').children.length>0,'room items '+room);
}
enterRoom('living');
const sofa=pieces.find(p=>p.slot==='seat');select(sofa);
for(const k of pieceChoices(sofa).filter(k=>k.startsWith('stock:'))){
 swapPiece(k);
 check(current.key===k&&current.a===0&&Math.abs(current.z-library[k].d/2-2.91)<.006,'sofa back '+k);
}
restore(starting);
const media=pieces.find(p=>p.slot==='media');select(media);swapPiece('stock:hemnes-tv');
check(current.a===180&&Math.abs(current.z+library['stock:hemnes-tv'].d/2-6.11)<.006&&!warning(),'TV unit');
restore(starting);
enterRoom('bedroom');
for(const k of stockKeys.filter(k=>library[k].category==='Beds'&&k!=='stock:daybed')){
 select(pieces.find(p=>p.slot==='bed'));swapPiece(k);
 check(current.a===90&&Math.abs(current.x+library[k].d/2-6.622)<.006&&!warning(),'bed '+k);
}
restore(starting);
for(const k of stockKeys.filter(k=>library[k].category==='Bedside')){
 select(pieces.find(p=>p.slot==='bedside'));swapPiece(k);
 check(current.a===90&&Math.abs(current.x+library[k].d/2-6.622)<.006&&!warning(),'bedside '+k);
}
restore(starting);
enterRoom('office');
for(const k of [...stockKeys.filter(k=>library[k].category==='Desks'),'stock:daybed']){
 select(pieces.find(p=>p.slot==='work'));swapPiece(k);
 check(!warning(),'office '+k);
}
restore(starting);
enterRoom('living');chooseItem('fit:shelves');
$('itemGrid').children.find(c=>c.dataset.key==='kallax').click();
check(fit.shelves==='kallax'&&pieces.every(p=>!conflicts(p,pieces)),'fitting swap');
$('undo').click();check(fit.shelves==='listed','undo fitting');
for(const [slot,s] of Object.entries(fitSlots))for(const o of s.options){
 fit={...fit,[slot]:o.key};
 check(pieces.every(p=>!conflicts(p,pieces)),'clearance '+slot+' '+o.key);
}
restore(starting);
// Living room and kitchen: a movable split line, or one open-plan room.
enterRoom('kitchen');
const dine=pieces.find(p=>p.slot==='dine'),seat=pieces.find(p=>p.slot==='seat');
check(itemList().some(i=>i.piece===dine)&&!itemList().some(i=>i.piece===seat),'kitchen split');
$('openPlan').checked=true;$('openPlan').onchange();
check(studioRoom==='open'&&itemList().some(i=>i.piece===dine)&&itemList().some(i=>i.piece===seat),'open plan');
check(fitRoom(fitSlots['light-kitchen'])==='open'&&$('roomTabs').children.every(b=>!['kitchen','living'].includes(b.dataset.room)),'open plan tabs');
$('undo').click();check(!split.open&&studioRoom==='living','undo open plan');
$('splitLine').value='400';$('splitLine').oninput();$('splitLine').onchange();
check(split.z===4&&roomName(seat.x,seat.z)==='Kitchen'&&!itemList().some(i=>i.piece===seat),'move split');
$('splitLine').value='180';$('splitLine').oninput();$('splitLine').onchange();
check(fitRoom(fitSlots['light-kitchen'])==='living'&&fitRoom(fitSlots.fronts)==='kitchen','fittings follow split');
$('undo').click();$('undo').click();check(split.z===2.88,'undo split');
const saved=snapshot();saved.split={open:'yes',z:99};restore(saved);check(!split.open&&split.z===5,'split validation');
restore(starting);
// Dining layouts: each seats four day to day and six on a guest night, with nothing overlapping.
enterRoom('living');
const before=pieceSignature(pieces.filter(inOpenArea));
check(spaceCheck().seats===2&&currentLayout()?.id==='now','layout as now');
for(const l of LAYOUTS.filter(l=>l.id!=='now'))for(const m of ['everyday','guests']){
 applyLayout(l.id,m);
 const r=spaceCheck(),here=pieces.filter(inOpenArea);
 check(here.every(p=>!conflicts(p,pieces)),'layout clearance '+l.id+' '+m);
 check(r.seats>=(m==='guests'?6:4)&&!r.swing,'layout seats '+l.id+' '+m);
 check(r.kitchen>=.85&&r.route>=.6&&r.chairs>=.5,'layout space '+l.id+' '+m+' '+JSON.stringify(r));
 check(currentLayout()?.id===l.id&&currentLayout().mode===m&&studioRoom==='open','layout match '+l.id+' '+m);
}
applyLayout('long','everyday');
switchParty('guests');
check(currentLayout()?.mode==='guests'&&library[pieces.find(isTable).key].w>1.6,'guest night button');
check(shoppingList(LAYOUTS[1]).some(i=>i.name.startsWith('FRÖSVI'))&&shoppingList(LAYOUTS[0]).length===0,'shopping list');
while(previous.length&&pieceSignature(pieces.filter(inOpenArea))!==before)$('undo').click();
check(pieceSignature(pieces.filter(inOpenArea))===before,'undo layouts');
restore(starting);
enterRoom('shower');chooseItem('bath:screen');
$('itemGrid').children.find(c=>c.dataset.key==='oppejen').click();
check(bath.screen==='oppejen'&&bath.name==='Custom','bath swap');
restore(starting);check(bath.name==='As listed'&&bath.tile===4,'bath as listed');
reset('orbit');
// All storage instances share the same transforms and collisions as the rest of the flat.
check(storageKeys.length===69&&storageTypes.length===12,'storage choices');
$('category').value='Storage';$('query').value='besta';renderCards();
check($('products').children.length===3,'accent-insensitive storage search');
$('category').value='All pieces';$('query').value='';renderCards();
const storageButton=key=>$('storeGrid').children.find(b=>b.dataset.key==='stock:st-'+key).children.find(t=>t.onclick);
enterRoom('office');chooseItem('fit:officestore');$('moreStorage').click();
check(!$('storeBrowser').hidden&&storeTarget==='officestore','cupboard picker');
check(storageButton('billy80').disabled&&!storageButton('billy40').disabled,'alcove width');
$('storeQuery').value='billy';$('storeWidth').value='41';$('storeWidth').oninput();
check($('storeGrid').children.length===1,'filter width');
$('storeClear').click();$('clearOnly').checked=true;$('clearOnly').onchange();
check($('storeGrid').children.length>10&&$('storeGrid').children.length<25,'filter to clear positions');
storageButton('billy40').click();draw(300);
check(fit.officestore==='off'&&current.key==='stock:st-billy40'&&!warning(),'replace fitted cupboard');
check(Math.abs(current.z+.14-9.155)<.001&&current.a===180,'back on study wall');
$('undo').click();check(fit.officestore==='listed'&&pieces.length===starting.pieces.length,'undo cupboard');
$('redo').click();check(fit.officestore==='off'&&stored(current),'redo cupboard');
$('storeTarget').value='piece';$('storeTarget').onchange();
storageButton('alex5').click();
check(Math.abs(current.z+.29-9.155)<.001&&!warning(),'deeper unit keeps back edge');
$('caseW').value=49;$('caseD').value=46;$('caseH').value=91;
$('caseForm').onsubmit({preventDefault(){}});
check(pieceName(current)==='Custom storage'&&Math.abs(current.z+.23-9.155)<.001&&Math.abs(pose(current).size[1]-.91/.7)<1e-6,'custom bookcase');
$('lighting').selectedIndex=2;$('lighting').onchange();$('saveMix').click();
$('storeRemove').click();$('lighting').selectedIndex=0;$('recall').click();
check(current.w===.49&&$('lighting').selectedIndex===2,'restore sized storage and lighting');
for(const layer of ['fit:officestore:listed','stock:st-alex5','stock:st-billy40'])testModel.data.meshes.push({extras:{layer},name:layer,primitives:[]});
ex=exportJSON();
check(ex.meshes.some(m=>m.name==='stock:st-alex5')&&!ex.meshes.some(m=>m.name==='fit:officestore:listed'||m.name==='stock:st-billy40'),'export replacement');
$('detailsTab').click();chooseItem('fit:officestore');
$('itemGrid').children.find(c=>c.dataset.key==='listed').click();
check(!pieces.some(stored)&&fit.officestore==='listed','restore built-in without duplicates');
restore(starting);enterRoom('hall');chooseItem('fit:hallstore');$('storageTab').click();
$('storeClear').click();
for(const k of storageKeys){
 const {p,error}=storageTrial(k);
 check(!error&&p.a===180&&roomName(p.x,p.z)==='Hall','storage fits empty hall recess '+k);
}
storageButton('pax200').click();check(!warning()&&fit.hallstore==='off','PAX in hall');
restore(starting);enterRoom('office');$('storageTab').click();
$('storeTarget').value='add';$('storeTarget').onchange();
storageButton('billy40').click();check(roomName(current.x,current.z)==='Office'&&!warning(),'automatic wall placement');
$('view-eye').click();check(mode==='walk'&&walkIndex===4&&canStand(...walkPos),'walk into the study');
restore(starting);enterRoom('shower');$('storageTab').click();
check(roomSel==='bath:unit'&&$('storeBrowser').hidden,'shower storage shortcut');
for(const id of ['enhet40','enhet60','enhetopen','angwall','havwall']){
 $('itemGrid').children.find(c=>c.dataset.key===id).click();draw(360);
 check(bath.unit===id&&bathVisible('bath:unit:'+id),'shower room wall unit '+id);
}
restore(starting);enterRoom('bedroom');
$('hd').click();
check(hd&&mode==='walk'&&walkIndex===2&&$('sidebar').hidden,'HD starts in the selected room');
resize(true);draw(400);
check(ptActive()&&view.width*view.height<=ptPixelBudget()*1.01&&view.width*view.height>ptPixelBudget()*.97&&$('saveHD').disabled,'path-traced HD pixel budget');
check(pt.nodes>0&&pt.n===1,'path tracer scene and first sample');
// A layout change during an earlier async render must never steal its worker callback.
const priorScene=pt.want;
pt.pending='earlier layout';pt.want={key:'changed layout',list:[]};ptGeometryDirty=false;
check(!ptEnsureScene(false)&&pt.pending==='earlier layout','keep one background geometry request in flight');
check(ptEnsureScene(true)&&pt.pending==='earlier layout','HD sync does not free an occupied worker');
pt.pending=null;pt.want=priorScene;ptGeometryDirty=true;ptEnsureScene(true);
nextSample=ptTarget()-1;draw(420);
check(!$('saveHD').disabled,'PNG enabled on final sample');
// Without float render targets the HD view keeps the raster renderer.
pt.ok=false;resize(true);draw(430);
check(!ptActive()&&view.width===2400&&view.height===1920&&$('saveHD').disabled,'raster HD fallback pixel budget');
nextSample=samples.length-1;draw(440);
check(!$('saveHD').disabled,'raster PNG enabled on final sample');
pt.ok=true;
const savedEye=[...walkPos];
$('hd').click();
check(!hd&&!fullSize&&$('saveHD').hidden&&savedEye.every((v,i)=>v===walkPos[i]),'HD preserves eye position');
$('hd').click();reset('plan');
check(!hd&&!fullSize&&$('saveHD').hidden,'plan leaves HD');
restore(starting);reset('orbit');
// Listing presets should never overwrite a user's saved design or change the
// layout when only the camera is moved. Exercise real colliders at all poses.
fit.sconces='off';colours[0]='#778899';storage=false;sync();
const custom=JSON.stringify(snapshot()),savedListing=favourite;
$('tour').click();
check(hd&&photoIndex===0&&!$('photoTools').hidden&&scheme===0&&storage,'listing tour opens in HD');
check($('lighting').selectedIndex===1&&fit.sconces==='listed','listed fittings and sky');
const advertised=JSON.stringify(snapshot());
check(photoAngles.length===7,'seven interior photographs');
for(let i=0;i<photoAngles.length;i++){
 const [room,x,y,z]=photoAngles[i];
 $('photoAngle').selectedIndex=i+1;$('photoAngle').onchange();
 check(photoIndex===i&&walkIndex===room&&canStand(...walkPos),'camera clearance '+i);
 check(walkPos[0]===x&&walkPos[1]===z&&eyeHeight===y,'listed viewpoint '+i);
 check(JSON.stringify(snapshot())===advertised,'camera keeps layout '+i);
}
photoView(5);
$('plus').click();$('fit').click();
check(photoIndex===5&&Math.abs(zoom-photoAngles[5][6]*Math.tan(PI*.19)/313)<1e-6,'reset photo lens');
$('listedLayout').click();
check(JSON.stringify(snapshot())===custom&&favourite===savedListing&&photoIndex===5,'compare restores full design at same angle');
$('listedLayout').click();$('undo').click();
check(JSON.stringify(snapshot())===custom,'undo listing in one action');
reset('plan');
check(!hd&&$('photoTools').hidden&&photoIndex===-1&&eyeHeight===1.55,'normal camera after tour');
restore(starting);reset('orbit');
viewListing(6);
check(pieces.find(p=>p.slot==='seat').key==='seat:6','uncovered sofa for front view');
const frontPose=[...walkPos,eyeHeight,yaw,pitch,zoom];
$('swapHD').click();
const swapCard=$('quickCards').children.find(c=>c.dataset.key==='stock:ektorp');
check(!$('quickSwap').hidden&&swapCard,'sofa options in HD');
swapCard.click();
check(current.key==='stock:ektorp'&&$('quickSwap').hidden,'apply HD swap');
check(hd&&photoIndex===6&&frontPose.every((v,i)=>v===[...walkPos,eyeHeight,yaw,pitch,zoom][i]),'swap preserves angle');
$('undo').click();
check(pieces.find(p=>p.slot==='seat').key==='seat:6','undo HD swap');
photoView(4);$('swapHD').click();
check($('quickCards').children.some(c=>c.dataset.key==='stock:tarva'),'bed choices in HD');
$('quickClose').click();photoView(5);$('swapHD').click();
check($('quickCards').children.some(c=>library[c.dataset.key]?.category==='Desks'),'desk choices in HD');
const studyExtras=()=>pieces.filter(p=>p.slot?.startsWith('study'));
const studyBefore=JSON.stringify(studyExtras());
$('quickCards').children.find(c=>c.dataset.key==='stock:lagkapten').click();
check(current.key==='stock:lagkapten'&&studyExtras().length===3&&JSON.stringify(studyExtras())===studyBefore,'desk leaves chair, rug and daybed intact');
check(!warning()&&photoIndex===5,'desk clearance in HD');
current=pieces.find(p=>p.slot==='studyChair');swapPiece('stock:markus');
check(!warning()&&current.key==='stock:markus'&&pieces.some(p=>p.key==='stock:lagkapten'),'independent desk chair');
const officeFit=itemList('office').find(it=>it.sel==='fit:officestore');
const fittingChoices=quickOptions(officeFit);
const billy=fittingChoices.find(c=>c.key==='stock:st-billy40');
check(billy&&!fittingChoices.some(c=>c.key.startsWith('stock:')&&library[c.key].w>.597),'HD filters cabinets to the recess');
billy.click();
check(!warning()&&current.replaces==='officestore'&&photoIndex===5&&hd,'replace cupboard from HD');
$('undo').click();
check(fit.officestore==='listed'&&!pieces.some(p=>p.replaces==='officestore'),'undo HD cabinet');
const legacy=copy(starting);delete legacy.separateStudy;
legacy.pieces=legacy.pieces.filter(p=>!p.slot?.startsWith('study'));
restore(legacy);
check(studyExtras().length===2,'split old saved study');
restore(snapshot());check(studyExtras().length===2,'study stays split on restore');
viewListing(6);
reset('plan');
current=pieces.find(p=>p.slot==='seat');
movePiece(1.61,3.65,90);
const rear=current.x+dimensions(current).d/2;
swapPiece('stock:ektorp');
check(Math.abs(current.x+dimensions(current).d/2-rear)<1e-6&&current.z===3.65&&current.a===90,'moved sofa back edge kept');
swapPiece('seat:6');
check(Math.abs(current.x-1.61)<1e-6&&current.z===3.65&&current.a===90,'return to original in place');
const carpet=makePiece('rug:0',1.5,4.12);
pieces=[carpet,makePiece('stock:tray',1.5,4.12)];
check(rugLift(pieces[1])>0&&rugLift(carpet)===0,'tray legs rest on rug');
check(!rugLift(makePiece('stock:tray',1.5+dimensions(carpet).w/2,4.12)),'feet outside rug stay on floor');
restore(starting);reset('orbit');
// Sweep a 60 cm disc on a 25 mm grid from inside the bedroom entrance
// through the walk-in door. Handles and moving people are outside this check.
function walkInRoute(){
 const blocks=fixtures.filter(b=>visible(b.k)&&b.x+b.w/2>3.5&&b.z-b.d/2<6.4)
   .concat(roomPieces('bedroom').filter(p=>!isRug(p)).flatMap(footprints));
 const steps=[[22,200]],seen=new Set();
 for(let k=0;k<steps.length;k++){
   const [i,j]=steps[k],key=i+150*j;
   if(i<0||i>=150||j<0||j>=210||seen.has(key))continue;
   seen.add(key);
   const x=3.60+i*.025,z=1+j*.025;
   if(!inFlat(x,z)||blocks.some(b=>separation(b,x,z)<.30-1e-7))continue;
   if(x>7&&z>2&&z<2.8)return true;
   steps.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]);
 }
 return false;
}
// Compare actual furniture, camera positions and costs for the room proposals.
const beforeIdeas=JSON.stringify(snapshot()),ideaPrices={window:158,tandem:154,row:149,cinema:195,supper:189,salon:138,stretch:0,
 square:99,squareturned:294,round:229,roundturned:424,leaf:349,leafopen:449,four:299,quiet:158,retreat:84,
 vanity:74,suite:74,island:0,reverse:0,groom:100,drawers:395,glass:348,
 daily:164,linen:75,beauty:163,shelves:75,rack:59,slippers:99,hideaway:173,boudoir:163,six:179,twins:150,slider:149,wrap:238,
 ottoman:449,layers:613,pairs:30,bags:25,baskets:70,filing:213,archive:204,craft:92,guest:184,media:329,bookwall:349,
 sideboard:209,landing:99,bootroom:232,cloak:224};
check(new Set(plans.map(q=>q.id)).size===Object.keys(ideaPrices).length,'unique layout links and prices');
for(const q of plans){
 changeProposal(q);
 check(ideasOpen&&appliedPlans().includes(q),'selected idea '+q.id);
 check(pieces.every(p=>!conflicts(p,pieces,storage,decor)),'furniture clearance '+q.id);
 const [lo,hi]=proposalCost([q]).total;
 check(lo===ideaPrices[q.id]&&hi===(q.tv==='side'?lo+65:lo),'estimate '+q.id);
 if(q.tv){
   const space=spaceCheck();
   check(!space.swing&&space.route>=.8,'route to hob '+q.id);
   if(q.id==='supper')check(space.seats===6&&space.chairs>=.75,'six places and chair clearance');
   if(q.id==='cinema')check(!nearWalls().has('Lounge divider')&&Math.abs(space.tv-2.19)<.01,'TV wall visible and faces sofa');
   if(q.tv==='off')check(space.tv===null,'no viewing distance without TV');
 }
 const chairs=pieces.filter(p=>areaAt(p)===q.area&&['stock:flintan','studyChair:0'].includes(p.key));
 if(q.area==='office')check(chairs.length===(!q.cabinet||q.twoDesks?2:1),'desk chairs '+q.id);
 if(q.cabinet){
   check(caseTab&&!$('storageTabs').hidden&&currentProposal()===q,'storage tabs '+q.id);
   $('ideaMeasure').click();draw(2);
   const gaps=cabinetGaps(q.area);
   check(checkingSpace()&&!$('caseHelp').hidden&&gaps.length>0,'measure floor '+q.id);
   check(gaps.every(g=>g.cm>=60),'clear in front with drawers closed '+q.id);
   $('ideaMeasure').click();
   check(!checkingSpace()&&currentProposal()===q,'return to storage view '+q.id);
 }
 const pulled=pieces.map(p=>{
   if(!chairs.includes(p))return p;
   const [x,z]=frontOf(p.a);return {...p,x:p.x-x*.21,z:p.z-z*.21};
 });
 check(pulled.every(p=>!conflicts(p,pulled,storage,decor)),'chairs roll back '+q.id);
 if(canPull(q)){
   const here=JSON.stringify(pieces),price=$('ideaTotal').textContent;
   if(q.area==='office'){
     const cm=Math.round(studyStrip().gap*100);
     check(cm===({window:59,tandem:10,row:103,filing:59,archive:103})[q.id],'full chair envelopes '+q.id);
     draw(2);
   }
   if(q.family){
     const table=roomPieces('open').find(isTable);
     check(table&&dimensions(table).h<=.75&&!pieces.some(p=>p.key==='dine:0'),'standard height '+q.id);
     if(['round','square'].includes(q.family))check(roomPieces('open').filter(isChair).every(p=>p.x>.9),'leave radiator side free '+q.id);
     check(spaceCheck().chairs>=.8,'space beyond table edge '+q.id);
   }
   $('ideasPull').click();
   check(isPulled(q)&&appliedPlans().includes(q)&&$('ideaTotal').textContent===price,'pull chairs without losing price '+q.id);
   check(pieces.every(p=>!conflicts(p,pieces,storage,decor)),'actual 30 cm movement '+q.id);
   if(q.cabinet)check(cabinetGaps(q.area).every(g=>g.cm>=60),'access with chairs out '+q.id);
   if(q.family){
     const s=spaceCheck();
     check(s.route>=.795&&s.kitchen>=1&&!s.swing,'chairs out and route clear '+q.id);
   }
   check(canStand(q.camera[1],q.camera[3]),'HD with chairs out '+q.id);
   $('ideasPull').click();
   check(JSON.stringify(pieces)===here,'return chairs exactly '+q.id);
 }
 ideaCamera(q);
 check(mode==='walk'&&hd&&walkPos[0]===q.camera[1]&&walkPos[1]===q.camera[3]&&canStand(...walkPos),'unobstructed HD camera '+q.id);
 if(q.area==='bedroom')check(walkInRoute(),'walk-in wardrobe route '+q.id);
 if(q.wash){
   const fixturesHere=fixtures.filter(f=>isBath(f.k)&&bathVisible(f.k,true));
   check(fixturesHere.every(a=>fixturesHere.every(b=>a.k===b.k||!crosses(a,b))),'fixed bath fit '+q.id);
   check(proposalCost([q]).lines.every(l=>l.price>0&&l.m.url.startsWith('https://www.ikea.com/gb/')),'bath item prices '+q.id);
 }
}
$('ideasRestore').click();
check(JSON.stringify(snapshot())===beforeIdeas,'restore original custom layout after all comparisons');
ideasFromLink('#ideas-daily-bags-filing-cinema-groom-landing');
check(appliedPlans().length===6&&currentProposal().id==='daily','mix layouts and storage in six rooms');
check($('ideaTotal').textContent==='£796–£861','combined estimate includes cabinet quantities and TV work');
check(dressingLayer(roomPieces('bedroom').find(p=>p.slot==='bed'))==='dress:bed:0'&&
 dressingLayer(original('bed'))===null,'bedding leaves original advert mattress unchanged');
$('ideaMeasure').click();$('casePrev').click();
check(checkingSpace()&&currentProposal().id==='layers','compare in plan view across first and last cards');
$('caseNext').click();
check(checkingSpace()&&currentProposal().id==='daily'&&cabinetGaps('bedroom').find(g=>g.foot).cm===87,'king foot clearance');
$('case-walkin').click();$('caseNext').click();
check(currentProposal().id==='baskets'&&appliedPlans().length===6&&fit.walkin==='off','change only the walk-in');
$('ideaLayouts').click();
check(!caseTab&&!$('layoutTabs').hidden&&$('casePager').hidden,'return to layout list');
$('ideasRestore').click();
check(JSON.stringify(snapshot())===beforeIdeas,'restore mixed storage combination');
for(const name of ['Living | television','Living | art'])testModel.data.meshes.push({name,extras:{layer:'highDecor'},primitives:[]});
ideasFromLink('#ideas-tandem-cinema-retreat');
check(appliedPlans().length===3&&$('ideaTotal').textContent==='£433–£498','combined room price');
const combined=snapshot();
const mediaNodes=exportJSON().nodes;
const movedTV=mediaNodes.find(n=>n.name==='Living | television'),movedArt=mediaNodes.find(n=>n.name==='Living | art');
check(Math.abs(movedTV.translation[0]+6.064-3.414)<.001&&Math.abs(movedArt.translation[2]+3.455-6.105)<.001,'export swaps screen and artwork walls');
$('undo').click();check(JSON.stringify(snapshot())===beforeIdeas,'one undo reverses multi-room proposal');
$('redo').click();check(tvWall==='side'&&appliedPlans().length===3,'redo keeps TV and proposals');
changeProposal(proposalById('supper'));
check(!exportJSON().nodes.some(n=>n.name==='Living | television')&&$('ideaTotal').textContent==='£427','replace just the living room and export without TV');
restore(combined);
check(appliedPlans().length===3&&tvWall==='side','proposal detection on restore');
pieces.find(p=>p.key==='stock:lagkapten').w=.95;
check(!appliedPlans().some(q=>q.area==='office')&&appliedPlans().length===2,'resizing a desk drops only the study estimate');
$('ideasRestore').click();
check(JSON.stringify(snapshot())===beforeIdeas,'restore initial layout after undo and edits');
ideasFromLink('#ideas-cinema-window-retreat');
$('idea-tables').click();
const chooseTable=id=>$('ideaCards').children.find(b=>b.dataset.id===id).click();
chooseTable('squareturned');
check(tvWall==='side'&&$('ideaTotal').textContent==='£536–£601','keep rotated lounge and other rooms');
$('ideasVariant').click();
check(tvWall==='end'&&$('ideaTotal').textContent==='£341','remove mounting allowance for original TV wall');
chooseTable('leaf');$('ideasVariant').click();
check(spaceCheck().seats===4&&appliedPlans().includes(proposalById('leafopen')),'both NORDEN leaves');
$('undo').click();
check(spaceCheck().seats===2&&appliedPlans().includes(proposalById('leaf')),'undo keeps one leaf');
$('ideasRestore').click();
ideasFromLink('#ideas-vanity-window-square-groom');
check(appliedPlans().length===4&&$('ideaTotal').textContent==='£431','four-room price including mirror and stool');
$('ideasVariant').click();
check(appliedPlans().some(q=>q.id==='suite')&&$('ideaTotal').textContent==='£431','turn king around at same cost');
check(hangingPose(wallHanging('Main | artwork')).side==='Entry and bedside','move artwork clear of headboard');
changeProposal(proposalById('glass'));
check(bath.screen==='oppejen'&&$('ideaTotal').textContent==='£679','price both OPPEJEN glass panels once');
swapBath('mirror','original');
check(appliedPlans().length===3&&$('ideaTotal').textContent==='£331','custom mirror removes shower allowance only');
$('ideasRestore').click();
check(JSON.stringify(snapshot())===beforeIdeas,'restore all four rooms');
// One side panel: Ideas, Furniture and Style are tabs, and Furniture follows the view.
reset('orbit');showTab('furniture');panel(true);
check(!$('furniture').hidden&&$('roomPane').hidden&&$('ideasPane').hidden&&$('layout').hidden,'catalogue tab in 3D');
$('settings').click();
check(!$('layout').hidden&&$('furniture').hidden&&paneTab==='style','style tab');
enterRoom('bedroom');
check(mode==='room'&&!$('roomPane').hidden&&$('layout').hidden&&$('ideas').getAttribute('aria-pressed')==='false','room items tab');
$('ideas').click();
check(ideasOpen&&!$('ideasPane').hidden&&$('roomPane').hidden&&ideaArea==='bedroom'&&!caseTab,'ideas for the room on screen');
enterRoom('hall');$('ideas').click();
check(ideasOpen&&caseTab&&ideaArea==='hall','hall opens storage ideas');
reset('orbit');
check(!ideasOpen&&$('ideasPane').hidden&&!$('furniture').hidden&&paneTab==='furniture','leaving ideas returns to furniture');
reset('walk',5);
check(!$('walkRoom').hidden&&$('stamp').hidden&&+$('walkRoom').value===5,'walk room picker');
$('walkRoom').value='2';$('walkRoom').onchange();
check(mode==='walk'&&walkIndex===2,'walk to another room');
reset('orbit');
check($('walkRoom').hidden&&!$('stamp').hidden,'room picker only in walk');
return {passed:count,current:current.key,total:pieces.length};
}
