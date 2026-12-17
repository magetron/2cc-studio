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
 getShaderParameter:()=>true,getProgramParameter:(_,arg)=>arg==='LINK_STATUS',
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
check($('products').children.length===131,'catalogue');
check(pieces.every(p=>!conflicts(p,pieces)),'initial clearance');
const card=k=>$('products').children.find(c=>c.dataset.key==='stock:'+k);
const clickSwap=k=>card(k).querySelector('.replace').click();
const clickAdd=k=>card(k).querySelectorAll('button')[0].click();
sceneReady=true;materials=[{pbrMetallicRoughness:{},extras:{surface:1,srgb:[1,1,1]},name:'Plaster'}];
for(const key of Object.keys(library))byLayer[key]=[{category:key,material:0}];
resize();draw(1);
for(const key of stockKeys.filter(k=>library[k].category==='Dining')){
 clickSwap(key.slice(6));draw(2);
 check(current.key===key&&current.x===1.8&&current.z===2.14&&pieces.length===11,'swap '+key);
 // Long tables are for the dining layouts; in the kitchen corner they are expected to clash.
 if(library[key].w<=1.25&&library[key].d<=1.1)check(!warning(),'overlap '+key);
}
$('rotate').click();clickSwap('oak');check(current.a===90,'angle');
$('undo').click();check(current.key===stockKeys.filter(k=>library[k].category==='Dining').at(-1),'undo');$('redo').click();check(current.key==='stock:oak','redo');
$('saveMix').click();$('remove').click();check(!current&&pieces.length===10,'remove');
$('recall').click();check(current.a===90&&pieces.length===11,'restore');
clickAdd('tray');check(current.key==='stock:tray'&&!warning()&&pieces.length===12,'add');
$('duplicate').click();check(pieces.length===13&&!warning(),'duplicate');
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
$('undo').click();$('undo').click();check(activeFurniture&&pieces.length===11,'undo empty');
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
doc={materials,meshes:meshKeys.map(layer=>({extras:{layer},name:layer}))};bin=new Uint8Array(4);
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
for(const layer of ['fit:officestore:listed','stock:st-alex5','stock:st-billy40'])doc.meshes.push({extras:{layer},name:layer});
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
return {passed:count,current:current.key,total:pieces.length};
}
