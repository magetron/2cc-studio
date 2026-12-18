// Proposals replace loose furniture in one room at a time. Metres in plan
// coordinates, with rotations about each piece's pivot in degrees.
const designAreas={office:'Study',open:'Living',bedroom:'Bedroom',shower:'Shower'};
const areaAt=p=>inOpenArea(p)?'open':roomOf[roomName(p.x,p.z)];
const original=(slot,i=0)=>makePiece(slot+':'+i,null,null,0,slot);
const placed=(key,x,z,a=0,slot=null)=>({...makePiece(key.includes(':')?key:'stock:'+key,x,z,a,slot),moved:true});
const kingRoom=(shift=0)=>[original('bed'),original('bedside')].map(p=>shift?{...p,z:p.z+shift,moved:true}:p);
const flippedKing=()=>[placed('bed:0',4.726,3.606,180,'bed'),placed('bedside:0',3.88,2.579,0,'bedside')];
const makeupCorner=()=>[placed('brimnes-vanity',3.898,1.96,270),placed('stool',4.423,1.829,90)];
// Keep the plumbing centres and finishes. Each arrangement specifies the
// shower-room fittings explicitly, including those reused from the listing.
const washPlan=(id,title,label,metric,story,trade,parts,view='room')=>({
 id,title,label,metric,story,trade,area:'shower',wash:{...bathListed,...parts},view,
 camera:view==='shower'?[5,4.021,1.439,7.565,-2.562,.163,240]:[5,4.041,1.425,7.984,-1.432,.205,236],
 make:()=>[]
});
const reverseLounge=()=>[placed('seat:6',1.42,5.622,180,'seat'),placed('table:0',1.42,4.50,0,'table'),
 placed('rug:0',1.536,4.78,90,'rug')];
// The two smaller tables work with either TV wall. Keep the sofa, media unit
// and stone table together when turning the lounge.
const remount=[195,260];
const facingTV=(z,coffee=true)=>[placed('seat:6',1.44,z,0,'seat'),placed('rug:0',1.47,4.57,0,'rug'),
 ...(coffee?[placed('table:0',1.45,5.095,0,'table')]:[]),original('media')];
const turnedTV=z=>[placed('seat:6',.725,z,270,'seat'),placed('rug:0',1.85,z,90,'rug'),
 placed('table:0',1.752,z,90,'table'),placed('media:0',3.252,4.13,270,'media')];
const chairsAcross=(x,z,r,key='chair')=>[placed(key,x-r,z,270),placed(key,x+r,z,90)];
const diningCamera=[0,2.848,1.415,4.02,-.916,.273,285];
function diningPair(square,turned){
 const x=square?1.125:1.16,z=3.12,family=square?'square':'round';
 // Keep the radiator side empty. Pull both chairs out into open floor.
 const sit=angle=>{
   const [dx,dz]=frontOf(angle),r=square?.557:.532;
   return placed(square?'teodores':'chair',x-r*dx,z-r*dz,angle);
 };
 return {id:family+(turned?'turned':''),family,area:'open',tv:turned?'side':'end',install:turned?remount:null,
   title:square?'A square for two':'Round café table',label:square?'SANDSBERG · 67 × 67 cm':'STENSELE · Ø70 cm',
   metric:square?'73 cm top · 45 cm seats':'75 cm top · 45 cm seats',
   story:square?'Sit at adjacent sides on two TEODORES chairs with backrests. Both seats pull out into open floor. The top fits two place settings, with serving dishes on the counter.':
    'Two LISABO chairs angle towards each other. A single pedestal leaves the corners free for your knees. Both seats are accessible from the kitchen side.',
   trade:turned?'Keep the sofa along the windows. The estimate includes moving the TV to the partition. Check power, fixings and radiator clearance.':
    'The TV stays on its original wall. Move the sofa and coffee table towards it and take out the bar, stools and window bench.',
   camera:diningCamera,view:'above',make:()=>[...(turned?turnedTV(4.517):facingTV(4.035)),
     placed(square?'square':'cafe',x,z,0,'dine'),sit(square?0:-15),sit(90)]};
}
const plans=[
 {id:'window',area:'office',title:'Window and back wall',label:'Two desks at right angles',metric:'2.44 × 2.88 m · 7.03 m²',
  story:'Keep the oak desk and turn the second workstation towards the window. The shallow 105 × 50 cm MICKE leaves a wider strip of floor between the two chairs.',
  trade:'The daybed comes out. Check the window handle and blind above the new monitor. The room still shares sound on calls.',
  camera:[4,2.247,1.39,6.623,-2.28,.26,256],view:'above',
  make:()=>[original('work'),original('studyChair'),original('studyRug'),placed('desk',.29,6.95,270),placed('flintan',.93,6.832,90)]},
 {id:'tandem',area:'office',title:'Two desks, opposite ends',label:'Tight when both are seated',metric:'2.44 × 2.88 m · 7.03 m²',
  story:'The 158 cm oak desk and the 120 cm desk leave 1.58 m between their edges. Both swivel chairs use this space. They are staggered so they can roll past one another.',
  trade:'The centre is tight. The daybed comes out and you may appear in each other’s calls. Try the window layout for more space.',
  camera:[4,2.20,1.48,6.709,-2.318,.215,273],view:'above',
  make:()=>[original('work'),original('studyChair'),original('studyRug'),placed('lagkapten',.786,6.616),placed('flintan',.68,7.326,180)]},
 {id:'row',area:'office',title:'Side-by-side studio',label:'One shared work wall',metric:'2 × 100 cm desks',
  story:'Line the long wall with two open-leg desks. Reuse the swivel chair, add a second one and keep the fitted cupboard. The window side stays free for moving around. Set aside the old desk and daybed.',
  trade:'The desks need 200 cm of the 210 cm return. Measure the skirting and door trim first. The rear chair needs to roll aside to open the cupboard fully.',
  camera:[4,.252,1.445,6.593,2.261,.21,292],view:'above',
  make:()=>[original('studyRug'),placed('linnmon',2.105,7.596,90,'work'),placed('linnmon',2.105,8.616,90),
   placed('studyChair:0',1.416,7.596,270,'studyChair'),placed('flintan',1.384,8.616,270)]},
 {id:'cinema',area:'open',title:'Turn the cinema 90°',label:'Move the TV, reuse the sofa',metric:'2.19 m from sofa front to TV',
  story:'Turn the sofa along the windows. Move the screen and white console to the bedroom partition, with the artwork on the old TV wall. Walk to the kitchen between the table and console.',
  trade:'Remove the plant stand and bench. Check glare, radiator airflow and the wall. Allow 3–4 hours at £65/hour with a reusable bracket and nearby sockets. Materials are extra.',
  camera:[0,2.06,1.364,5.898,-.055,.164,245],view:'room',tv:'side',install:remount,
  make:()=>[...turnedTV(4.13),placed('dine:0',1.42,2.764,0,'dine')]},
 diningPair(true,false),diningPair(true,true),diningPair(false,false),diningPair(false,true),
 {id:'leaf',area:'open',family:'leaf',title:'Drop-leaf for two',label:'NORDEN · 89 × 80 cm',metric:'74 cm top · 45 cm seats',
  story:'Use one leaf and two ash chairs. Both sit clear of the central drawers. The birch table can fold down further between meals.',
  trade:'Raising the second leaf for four means moving the sofa and setting the coffee table aside. The TV stays on the original wall.',
  camera:diningCamera,view:'above',tv:'end',
  make:()=>[...facingTV(4.035),placed('norden-1',1.425,3.027,90,'dine'),...chairsAcross(1.425,3.163,.56)]},
 {id:'leafopen',area:'open',family:'leaf',title:'Both leaves for four',label:'NORDEN · 152 × 80 cm',metric:'74 cm top · 45 cm seats',
  story:'Raise both leaves, centre the drawers between the pairs of chairs and add two more LISABO chairs. The price includes all four.',
  trade:'For guest days. Set the coffee table aside and move the sofa closer to the TV. Only 1.19 m remains from the sofa front to the screen.',
  camera:[0,3.014,1.54,4.775,-.746,.337,277],view:'above',tv:'end',
  make:()=>[...facingTV(4.389,false),placed('norden',1.428,3.11,90,'dine'),
   ...[2.687,3.533].flatMap(z=>chairsAcross(1.428,z,.58))]},
 {id:'four',area:'open',family:'four',title:'Everyday dinner for four',label:'VIHALS · 120 × 74 cm',metric:'75 cm top · 45 cm seats',
  story:'Run the table lengthways with two LISABO chairs on each side. All four have backrests. Keep the TV on its original wall and use the kitchen counter for serving.',
  trade:'Set aside the bar, stools, window bench and coffee table. The sofa moves closer to the TV. For six, try Supper club under Living.',
  camera:[0,3.014,1.51,4.63,-.754,.315,282],view:'above',tv:'end',
  make:()=>[...facingTV(4.157,false),placed('vihals',1.428,3.02,90,'dine'),
   ...[2.725,3.315].flatMap(z=>chairsAcross(1.428,z,.568))]},
 {id:'supper',area:'open',title:'Supper club for six',label:'Dining takes centre stage',metric:'180 × 74 cm extended table',
  story:'Turn the sofa back towards the kitchen and use the full width of the room for six. Three folding chairs go on each long side. Fold two away and shorten the table to 120 cm for daily use.',
  trade:'Set aside the bar, TV, console and window bench. The narrow end by the window is secondary. Keep the door-side end free as the route to the kitchen.',
  camera:[0,2.89,1.50,5.665,-.47,.211,277],view:'above',tv:'off',
  make:()=>[...reverseLounge(),placed('vihals-ext',1.574,3.119,0,'dine'),
   ...[.969,1.574,2.179].flatMap(x=>[placed('vihals-chair',x,2.576),placed('vihals-chair',x,3.662,180)])]},
 {id:'salon',area:'open',title:'A room for conversation',label:'Four seats facing in',metric:'2 armchairs + the existing sofa',
  story:'Face two bentwood chairs towards the sofa across the stone coffee table. Keep the original breakfast bar for meals and let the window seat area become part of the conversation.',
  trade:'A screen-free lounge. Store the television, console and plant bench elsewhere. The armchairs can turn towards the window for reading.',
  camera:[0,2.985,1.407,2.694,-2.47,.196,288],view:'room',tv:'off',
  make:()=>[...reverseLounge(),original('dine'),placed('arm',.767,3.471,342),placed('arm',2.019,3.471,18)]},
 {id:'stretch',area:'open',title:'Space to stretch',label:'Keep the TV and clear the floor',metric:'2.10 × 1.70 m of clear rug',
  story:'Turn the coffee table lengthways by the window as a plant shelf. Rotate the rug across the room for yoga, games or a floor picnic. The TV stays put for guided workouts.',
  trade:'Move the old plant stand and bench out. The coffee table is now beside the sofa, out of easy reach from the far cushion.',
  camera:[0,3.006,1.54,5.91,-.706,.486,263],view:'above',tv:'end',
  make:()=>[placed('seat:6',1.501,3.46,0,'seat'),placed('rug:0',1.813,4.817,90,'rug'),
   placed('table:0',.463,4.515,90,'table'),placed('dine:0',1.422,2.747,0,'dine'),original('media')]},
 {id:'vanity',area:'bedroom',title:'Makeup by the window',label:'BRIMNES with a flip-up mirror',metric:'70 × 42 cm · 77 cm high',
  story:'Keep the king and use the wall beside the window for a seated dressing table. The mirror lifts over the organiser. Slide the 45 cm stool underneath after use.',
  trade:'Anchor the table to the wall. Check the mirror height seated, the curtain and the radiator valve. Turn Styling on to see the open lid.',
  camera:[2,5.492,1.227,2.538,-1.177,.25,323],view:'room',
  make:()=>[...kingRoom(),...makeupCorner()]},
 {id:'suite',area:'bedroom',title:'Makeup and reversed king',label:'Mirror beside the headboard',metric:'86 cm at the foot of the bed',
  story:'Turn the bed through 180° and put the dressing table on the same wall as the headboard. Keep the window side for makeup and the opposite side for the route to the walk-in wardrobe.',
  trade:'Move the art to the opposite wall. Anchor the table and check that the sconce clears the raised mirror. Turn Styling on to see it open.',
  camera:[2,6.228,1.48,2.611,-1.75,.26,266],view:'above',
  make:()=>[...flippedKing(),...makeupCorner()]},
 {id:'island',area:'bedroom',title:'Turn the king 90°',label:'Wake up facing the wardrobes',metric:'About 73 cm on each side',
  story:'Float the headboard in front of the window and move the nightstand to the left. The foot of the bed faces the built-in cupboards, with about 1.27 m in front of them.',
  trade:'Check the headboard is freestanding, radiator airflow and curtain access. The bedside wall lights stay put. The right side leads to the walk-in wardrobe.',
  camera:[2,4.223,1.472,5.20,.407,.22,276],view:'above',
  make:()=>[placed('bed:0',5.14,3.18,270,'bed'),placed('bedside:0',4.056,2.362,0,'bedside')]},
 {id:'reverse',area:'bedroom',title:'Reverse the king',label:'Put the headboard on the partition',metric:'86 cm at the foot of the bed',
  story:'Turn the existing bed 180° and move the nightstand under the other wall light. This shifts the route to the walk-in wardrobe to the right of the bed.',
  trade:'Rehang the art opposite the bed. Check socket positions and noise if the TV is also mounted on this partition. The estimate assumes you can move everything yourself.',
  camera:[2,6.231,1.48,4.974,-1.032,.243,248],view:'above',make:flippedKing},
 {id:'quiet',area:'bedroom',title:'A private call desk',label:'Work behind a closed door',metric:'105 × 50 cm worktop',
  story:'Place a shallow MICKE beside the window. Move the king and nightstand 13 cm towards the built-in cupboards to leave more room on the way into the walk-in wardrobe.',
  trade:'A useful second call space, though the bed may appear on video. Push the chair in afterwards to leave the route to the dressing room open.',
  camera:[2,5.69,1.37,2.505,-1.267,.202,295],view:'turn',
  make:()=>[...kingRoom(.13),placed('desk',3.9,1.88,270),placed('flintan',4.605,1.875,90)]},
 {id:'retreat',area:'bedroom',title:'Reading by the window',label:'A second sitting room',metric:'Keep the king bed',
  story:'Move the king and nightstand 13 cm towards the built-in cupboards. Angle a low armchair into the daylight and place the tray table beside it. Use the wall light for reading.',
  trade:'A quiet retreat for one. Check the radiator valve and curtain drop before settling on the exact chair angle.',
  camera:[2,5.775,1.26,2.519,-1.211,.172,300],view:'turn',
  make:()=>[...kingRoom(.13),placed('arm',4.15,1.887,284),placed('tray',5.027,1.85)]},
 washPlan('groom','Clear the basin','ENHET mirror cabinet and shelves','A standing makeup station',
  'Keep the existing basin and shower. Hide everyday products behind two mirrored doors and move spare toiletries to the shallow shelves above the WC.',
  'No stool in the doorway. For a seated option, try Makeup by the window in Bedroom. Check the cabinet doors against the light.',
  {mirror:'enhet',unit:'enhetopen'},'vanity'),
 washPlan('drawers','Two banks of storage','Oak washstand and wall cupboard','62 cm basin · 40 cm wall storage',
  'Replace the wide vanity with an ÄNGSJÖN drawer unit and matching closed storage above the WC. Keep the twin mirror and sliding shower box.',
  'The basin projects about 5 cm further. Check trap and tap compatibility, drawer travel and wall support. Fitting and plumbing parts are extra.',
  {basin:'oak',unit:'aengsjoen'}),
 washPlan('glass','Glass corner shower','OPPEJEN door and fixed panel','84 × 84 cm enclosure',
  'Replace the 80 cm sliding box with an 84 cm glass corner. A flat LETTAN mirror frees space at face height. Keep the vanity and shower controls.',
  'A hinged door needs room to swing. Check the tray, drainage, wall fixings and WC clearance with a fitter. The estimate covers the glass and mirror only.',
  {screen:'oppejen',mirror:'lettan'},'shower')
];

// Both rendering paths and the GLB exporter use these wall transforms.
// The screen and artwork change walls together, without doubling the meshes.
let tvWall='end';
function wallHanging(name){
 if(name==='Main | artwork')return 'bedArt';
 if(name==='Living | television')return 'tv';
 if(name==='Living | art')return 'art';
}
function hangingPose(id){
 if(id==='bedArt'){
   const flipped=activeFurniture&&pieces.some(p=>p.slot==='bed'&&p.key==='bed:0'&&(p.a%360+360)%360===180);
   return flipped?{move:[3.63+6.65,3.875+4.38],turn:[-1,0],size:[1,1,1],a:180,side:'Entry and bedside'}:null;
 }
 if(!id||tvWall!=='side')return null;
 // Television at (1.38,6.064) faces -Z. Art at (3.455,3.35) faces -X.
 return id==='tv'?{move:[3.414-6.064,4.13+1.38],turn:[0,-1],size:[1,1,1],a:270,side:'Lounge divider'}:
   {move:[1.38+3.35,6.105-3.455],turn:[0,1],size:[1,1,1],a:90,side:'Living to hall'};
}
function tvDistance(here){
 if(tvWall==='off')return null;
 const side=tvWall==='side',x=side?3.37:1.38,z=side?4.13:TV_FACE;
 for(const p of here.filter(isSofa)){
   const [u,v]=frontOf(p.a),d=(x-p.x)*u+(z-p.z)*v;
   if(d>0&&Math.abs((x-p.x)*v-(z-p.z)*u)<.77&&(side?u>.95:v>.95))
     return d-dimensions(p).d/2;
 }
 return null;
}
function repositionTV(wall){
 if(wall===tvWall)return;
 const unit=pieces.find(p=>p.slot==='media');
 commit(()=>{
   tvWall=wall;
   if(unit&&wall!=='off'){
     const side=wall==='side',original=library[unit.key].category==='Original',d=dimensions(unit).d;
     Object.assign(unit,{x:side?3.445-d/2:1.38,z:side?4.13:6.11-d/2,a:(side?270:0)+(original?0:180),moved:true});
     unit.a%=360;
   }
 });
 if(unit&&wall!=='off'&&conflicts(unit,pieces,storage,decor))toast('Console overlap · adjust the furniture in Plan');
}
$('tvPosition').onchange=()=>repositionTV($('tvPosition').value);

const pounds=n=>'£'+n.toLocaleString('en-GB');
const range=([lo,hi])=>lo===hi?pounds(lo):pounds(lo)+'–'+pounds(hi);
function proposalCost(chosen){
 const lines=new Map();let lo=0,hi=0;
 function add(m){
   const price=priceOf(m);
   if(!lines.has(m.url))lines.set(m.url,{m,n:0,price});
   lines.get(m.url).n++;lo+=price;hi+=price;
 }
 for(const q of chosen){
   for(const p of q.make())if(p.key.startsWith('stock:'))add(library[p.key]);
   if(q.wash)for(const [slot,key] of Object.entries(q.wash)){
     if(key===bathListed[slot])continue;
     const item=bathOptions[slot].find(m=>m.key===key);
     if(key==='oppejen'){
       add({name:'OPPEJEN door',price:179,url:item.url});
       add({name:'OPPEJEN screen',price:150,url:'https://www.ikea.com/gb/en/p/oppejen-shower-screen-glass-50410165/'});
     }else add({...item,name:item.name+' · '+bathNames[slot].toLowerCase()});
   }
   if(q.install){lo+=q.install[0];hi+=q.install[1]}
 }
 return {lines:[...lines.values()],total:[lo,hi]};
}
const proposalById=id=>plans.find(q=>q.id===id);
let ideasOpen=false,ideaArea='office',ideaStart=null,tableTab=false,caseTab=false;
const planFit=q=>q.fit|| (q.wash?{}:q.area==='open'?{plantstand:'off',shelves:'listed'}:
 q.area==='office'?{officestore:'listed'}:{wardrobe:'listed',sconces:'listed'});
// Saved layouts are JSON. Compare exact locations and physical sizes, ignoring selection and order.
const planSignature=list=>list.map(p=>[p.key,p.x,p.z,(p.a%360+360)%360,...Object.values(dimensions(p))].join()).sort().join('|');
const rolling=p=>p.key==='studyChair:0'||p.key==='stock:flintan';
const canPull=q=>q.cabinet?!!q.twoDesks:q.area==='office'||q.family||q.id==='supper';
function chairsOut(q){
 return q.make().map(p=>{
   if(!isChair(p)&&!rolling(p))return p;
   const [dx,dz]=frontOf(p.a);
   return {...p,x:p.x-.30*dx,z:p.z-.30*dz,moved:true};
 });
}
const roomPieces=area=>pieces.filter(p=>areaAt(p)===area);
const isPulled=q=>planSignature(roomPieces(q.area))===planSignature(chairsOut(q));
function appliedPlans(){
 const sig={};
 for(const area of Object.keys({...designAreas,...caseAreas}))sig[area]=planSignature(roomPieces(area));
 return plans.filter(q=>q.wash?bath.lift===0&&bathSlots.every(slot=>bath[slot]===q.wash[slot]):
   activeFurniture&&(!q.cabinet||storage)&&(!q.tv||q.tv===tvWall)&&
   (sig[q.area]===planSignature(q.make())||canPull(q)&&sig[q.area]===planSignature(chairsOut(q)))&&
   Object.entries(planFit(q)).every(([slot,key])=>fit[slot]===key));
}
function changeProposal(q,...others){
 const measure=ideasOpen&&caseTab&&q.cabinet&&checkingSpace()&&!!currentProposal();
 const selection=[q,...others],areas=new Set(selection.filter(s=>!s.wash).map(s=>s.area));
 const keep=pieces.filter(p=>!areas.has(areaAt(p)));
 const next=selection.flatMap(s=>s.make().map(p=>s.cabinet&&p.key==='bed:0'?{...p,madeUp:true}:p));
 if(keep.length+next.length>MAX_PIECES)return toast('Remove a piece before trying this layout.');
 if(!ideaStart)ideaStart=snapshot();
 ideaArea=q.area;tableTab=!!q.family;caseTab=!!q.cabinet;
 commit(()=>{
   // Change this room only. Preserve individually edited pieces in other rooms.
   if(next.length){pieces=keep.concat(next);current=next[0];activeFurniture=true}
   roomSel=null;
   for(const s of selection){
     if(s.wash){bath={...bath,...s.wash,lift:0,name:'Custom'};continue}
     fit={...fit,...planFit(s)};
     if(s.cabinet)storage=true;
     if(s.tv){tvWall=s.tv;split={...split,open:true};decor=true}
   }
   storeOpen=false;mountPreview=null;
 });
 showIdeaRoom(measure?null:q);
}
function ideasFromLink(hash,initial=false){
 if(!/^#ideas(?:-[a-z]+)*$/.test(hash))return;
 const choices=hash==='#ideas'?[plans[0]]:hash.split('-').slice(1).map(proposalById);
 if(choices.some(q=>!q)||new Set(choices.map(q=>q.area)).size!==choices.length)return;
 if(initial){
   pieces=initialLayout(schemes[0].pick);current=pieces[0];scheme=0;$('lighting').selectedIndex=1;
 }
 changeProposal(...choices);
}
// Ideas is a tab of the side panel. Leaving it returns the panel to Furniture.
function hideIdeas(){
 if(!ideasOpen)return;
 if(paneTab==='ideas')showTab('furniture');
 ideasOpen=false;update();
}
function showIdeas(){
 showTab('ideas');ideasOpen=true;panel(true);
 renderIdeas();$('sidebar').scrollTop=0;update();
}
function showIdeaRoom(q){
 studioRoom=resolveRoom(ideaArea);roomSel=null;storeOpen=false;
 reset('room');roomCamera(q?.view||'above');
 if(q?.angle!=null){yaw=q.angle;pitch=.78;frameRoom();changed()}
 showIdeas();
}
function ideaCamera(q){
 const [i,x,y,z,a,p,f]=q.camera;
 reset('walk',i);
 walkPos=[x,z];eyeHeight=y;yaw=a;pitch=p;zoom=f*Math.tan(PI*.19)/313;
 ensureStanding();if(!hd)setHD(true);
 if(!phoneLayout())showIdeas();
 update();view.focus();
}
function openIdeas(){showIdeaRoom(currentProposal())}
// From the Rooms view, open the ideas for the room on screen.
const ideaFor={living:'open',open:'open',kitchen:'open',bedroom:'bedroom',office:'office',shower:'shower',walkin:'walkin',hall:'hall'};
$('ideas').onclick=()=>{
 if(ideasOpen)return;
 const area=mode==='room'&&ideaFor[studioRoom];
 if(area){ideaArea=area;caseTab=!designAreas[area]||caseTab&&!!caseAreas[area];tableTab=!caseTab&&studioRoom==='kitchen'}
 openIdeas();
};
$('ideaJump').onclick=()=>$('ideaBudget').scrollIntoView({block:'nearest'});
$('ideasRestore').onclick=()=>{
 if(!ideaStart)return;
 const prior=ideaStart;ideaStart=null;
 record(snapshot());restore(prior);hideIdeas();reset('orbit');
};
$('ideasEdit').onclick=()=>enterRoom(ideaArea);
$('ideasHd').onclick=()=>{
 const q=currentProposal();if(q)ideaCamera(q);
};
$('ideasFlat').onclick=()=>{reset('plan');showIdeas()};
for(const area of Object.keys(designAreas)){
 $('idea-'+area).onclick=()=>{
   ideaArea=area;tableTab=false;caseTab=false;openIdeas();
 };
}
$('idea-tables').onclick=()=>{
 ideaArea='open';tableTab=true;caseTab=false;openIdeas();
};
function currentProposal(chosen=appliedPlans()){
 return chosen.find(q=>q.area===ideaArea&&!!q.family===tableTab&&!!q.cabinet===caseTab);
}
$('ideasPull').onclick=()=>{
 const q=currentProposal();
 if(!q||!canPull(q))return;
 const layout=isPulled(q)?q.make():chairsOut(q);
 const seats=layout.filter(p=>isChair(p)||rolling(p));
 commit(()=>{
   for(const chair of roomPieces(q.area).filter(p=>isChair(p)||rolling(p))){
     const position=seats.shift();
     Object.assign(chair,position);
     if(!position.moved)delete chair.moved;
   }
 });
 if(mode==='walk')ensureStanding();
};
function alternative(q){
 if(q.id==='vanity'||q.id==='suite')return q.id==='vanity'?['Reverse the bed','suite']:['Original bed wall','vanity'];
 if(q.id==='reverse')return ['Add makeup desk','suite'];
 if(q.family==='leaf')return q.id==='leaf'?['Set for four','leafopen']:['Fold to two','leaf'];
 if(q.family==='square'||q.family==='round')return q.tv==='side'?['Keep original TV wall',q.family]:
   ['Turn lounge 90°',q.family+'turned'];
}
$('ideasVariant').onclick=()=>{
 const q=currentProposal(),alt=q&&alternative(q);
 if(alt)changeProposal(proposalById(alt[1]));
 else if(q?.area==='open')$('idea-tables').click();
};

// For the study use the entire chair envelopes, including backs and castors.
// The strip is an axis-aligned gap, not a claim about human walking width.
function studyStrip(){
 const chairs=roomPieces('office').filter(rolling).sort((a,b)=>a.z-b.z);
 if(chairs.length!==2)return null;
 const bounds=chairs.map(p=>{
   const [u,v]=library[p.key].centreOffset||[0,0],c=cos(p.a*rad),s=sin(p.a*rad);
   return corners({...p,...dimensions(p),x:p.x+u*c-v*s,z:p.z+u*s+v*c});
 });
 if(chairs.every(p=>p.a===270)){
   const edge=min(...bounds.flat().map(c=>c[0]));
   return {rect:[0,7.07,edge,8.54],gap:edge,label:'along the window wall'};
 }
 const z0=max(...bounds[0].map(c=>c[1])),z1=min(...bounds[1].map(c=>c[1]));
 return {rect:[.6,z0,2.44,z1],gap:max(0,z1-z0),label:'between chair rows'};
}
function studyDimensions(){
 const [x0,y0]=project([0,6.28]),[x1,y1]=project([2.44,9.16]),px=height/span;
 ctx.save();ctx.lineWidth=1.5;ctx.strokeStyle='#285949';ctx.fillStyle='#285949';
 // Show the inward arc of the 69 cm leaf at the entrance.
 const [hx,hy]=project([2.48,6.315]);
 ctx.beginPath();ctx.setLineDash([4,4]);ctx.arc(hx,hy,.69*px,PI/2,PI);ctx.stroke();ctx.setLineDash([]);
 const strip=currentProposal()&&studyStrip();
 if(strip&&strip.gap>0){
   const [l,t,r,b]=strip.rect,[x,y]=project([l,t]),w=(r-l)*px,d=(b-t)*px;
   ctx.fillStyle='#26765824';ctx.fillRect(x,y,w,d);ctx.strokeRect(x,y,w,d);
   if(w>70&&d>25)tag([(l+r)/2,(b+t)/2],Math.round(strip.gap*100)+' cm');
 }
 function rule(x,y,w,label,angle){
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);
   ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(0,4);ctx.moveTo(0,0);ctx.lineTo(w,0);
   ctx.moveTo(w,-4);ctx.lineTo(w,4);ctx.stroke();
   ctx.fillStyle='#fffdf7';ctx.fillRect(w/2-30,-10,60,20);
   ctx.fillStyle='#214e42';ctx.textAlign='center';ctx.font='600 12px Segoe UI, sans-serif';ctx.fillText(label,w/2,4);
   ctx.restore();
 }
 rule(x0,y0-.077*px,x1-x0,'2.44 m',0);
 rule(x0-.1*px,y1,y1-y0,'2.88 m',-PI/2);
 ctx.restore();
}

// Scale drawings from the same footprints as the clearance checks. All labels
// come from the fixed catalogue or the proposals above.
function miniature(q){
 const area=q.area;
 if(q.cabinet){
   const m=library[q.make().find(isNewStorage).key];
   return '<img alt="" width="44" height="44" src="'+m.thumb+'">';
 }
 if(q.wash){
   const opt=slot=>bathOptions[slot].find(m=>m.key===q.wash[slot]);
   const top=q.id==='groom'?opt('mirror'):q.id==='drawers'?opt('basin'):opt('screen');
   return '<img alt="" width="44" height="44" src="'+top.thumb+'">';
 }
 const [x,z,w,d]=area==='office'?[0,6.28,2.44,2.88]:area==='bedroom'?[3.63,.9,3.02,5.23]:[0,.35,3.48,5.78];
 const rect=(u,v,b,h,fill,more='')=>`<rect x="${u}" y="${v}" width="${b}" height="${h}" rx=".045" fill="${fill}" ${more}/>`;
 let drawing=rect(x,z,w,d,'#fffdf5','stroke="#53645b" stroke-width=".075"');
 if(area==='office')drawing+=rect(.01,8.55,.59,.6,'#c7bfae')+rect(-.05,6.92,.1,1.49,'#82b9cb')+rect(2.36,6.34,.18,.72,'#efeee7');
 if(area==='bedroom')drawing+=rect(4.697,5.51,1.95,.61,'#cbc6b8')+rect(4.15,1.05,1.74,.13,'#82b9cb');
 if(area==='open'){
   drawing+=rect(0,.35,.61,2.05,'#d6c6ad')+rect(.59,.35,2.88,.61,'#d6c6ad')+rect(-.06,2.47,.12,2.57,'#82b9cb');
   if(q.tv==='side')drawing+=rect(3.33,3.365,.14,1.53,'#183831');
   if(q.tv==='end')drawing+=rect(.615,6.01,1.53,.12,'#183831');
 }
 for(const p of q.make().sort((a,b)=>Number(isRug(b))-Number(isRug(a)))){
   const cat=categoryOf(p),dim=dimensions(p),u=dim.w,v=dim.d;
   const colour=isRug(p)?'#e9e2d2':/Sofas|Beds|Desks|Dining/.test(cat)?'#588477':
     /chair|Chair|Armchair/.test(cat)?'#c98150':'#bca784';
   drawing+=`<g transform="translate(${p.x} ${p.z}) rotate(${p.a})">`;
   drawing+=library[p.key].round?`<circle r="${u/2}" fill="${colour}" stroke="#fffdf5" stroke-width=".025"/>`:
     rect(-u/2,-v/2,u,v,colour,'stroke="#fffdf5" stroke-width=".025"');
   if(/Sofas|chair|Chair/.test(cat))drawing+=rect(-u*.42,-v*.47,u*.84,.092,'#475c53');
   if(cat==='Beds')drawing+=rect(u*.245,-v*.43,u*.212,v*.86,'#c3d9c9');
   if(p.key==='stock:brimnes-vanity')drawing+=rect(.015,-v*.48,.3,.075,'#c3d9c9');
   drawing+='</g>';
 }
 return `<svg aria-hidden="true" viewBox="${x-.16} ${z-.16} ${w+.32} ${d+.32}">${drawing}</svg>`;
}
function renderIdeas(){
 if(!ideasOpen)return;
 const chosen=appliedPlans(),active=currentProposal(chosen);
 renderCaseTabs(chosen,active);
 const cost=proposalCost(chosen);
 for(const area of Object.keys(designAreas)){
   const tab=$('idea-'+area);pressed2(tab,area===ideaArea&&!tableTab);
   tab.textContent=designAreas[area]+(chosen.some(q=>q.area===area&&!q.family&&!q.cabinet)?' ✓':'');
 }
 pressed2($('idea-tables'),tableTab);
 $('idea-tables').textContent='Tables'+(chosen.some(q=>q.family)?' ✓':'');
 const cards=plans.filter(q=>{
   if(caseTab||q.cabinet)return caseTab&&q.cabinet&&q.area===ideaArea;
   if(!tableTab){
     if(q.id==='vanity'||q.id==='suite')return ideaArea==='bedroom'&&q.id===(active?.id==='suite'?'suite':'vanity');
     return q.area===ideaArea&&!q.family;
   }
   if(!q.family)return false;
   if(q.family==='leaf')return q.id===(active?.id==='leafopen'?'leafopen':'leaf');
   return q.family==='four'||q.tv===(tvWall==='side'?'side':'end');
 });
 if(caseTab){
   $('caseIndex').textContent=caseAreas[ideaArea]+' · '+(cards.indexOf(active)+1)+' of '+cards.length;
   $('ideaGroup').textContent=cards.length+' '+caseAreas[ideaArea].toLowerCase()+' options · choose one';
 }
 $('ideaCards').replaceChildren(...cards.map(q=>{
   const b=document.createElement('button');b.className='proposal';b.type='button';
   b.dataset.id=q.id;pressed2(b,active===q);
   const budget=range(proposalCost([q]).total);
   b.innerHTML=miniature(q)+'<span><strong>'+q.title+'</strong><span>'+q.label+'</span></span><b>'+budget+'</b>';
   b.onclick=()=>active===q?showIdeaRoom(q):changeProposal(q);
   return b;
 }));
 $('ideaDetail').hidden=!active;$('ideasHd').hidden=!active;
 $('ideaPrompt').hidden=!!active;
 $('ideaPrompt').textContent=caseTab?'Try a storage layout in this room. It replaces the furniture here and keeps your other rooms.':ideaArea==='shower'?'Compare fittings at the existing plumbing positions. Costs cover products only.':tableTab?
   'Replace the bar and stools with a dining set. Each choice adjusts the lounge too. Prices include chairs and any TV move.':
   'Choose a plan to try it in this room. Choose another room to combine layouts.';
 $('ideaClearance').hidden=!active||!canPull(active);
 $('ideasPull').hidden=$('ideaClearance').hidden;
 const alt=active&&alternative(active),offerTables=active?.area==='open'&&!tableTab&&!caseTab;
 $('ideasVariant').hidden=!alt&&!offerTables;
 $('ideasVariant').textContent=alt?.[0]||'Try dining tables';
 if(active){
   if(canPull(active)){
     const out=isPulled(active);
     $('ideasPull').textContent=out?'Slide chairs back in':'Pull chairs out 30 cm';
     if(active.area==='office'){
       const s=studyStrip();
       $('ideaClearance').textContent=s.gap>0?Math.round(s.gap*100)+' cm clear '+s.label+' · full chair footprints':
         'No clear strip between rows. The chairs pass side by side.';
     }else{
       const space=spaceCheck();
       $('ideaClearance').textContent=space.seats+' places · ≈ '+Math.round(space.route*100)+' cm route to the kitchen'+(out?' with chairs out':'');
     }
   }
   $('ideaMetric').textContent=caseTab?active.title+' · '+range(proposalCost([active]).total):active.metric;
   if(caseTab&&!canPull(active)){
     $('ideaClearance').hidden=false;
     $('ideaClearance').textContent=active.metric;
   }
   $('ideaStory').textContent=caseTab&&canPull(active)?active.metric+'. '+active.story:active.story;
   $('ideaTrade').textContent=active.trade;
 }
 $('ideaBudget').hidden=!chosen.length;
 $('ideaJump').hidden=!chosen.length;
 $('ideaJump').textContent=$('ideaTotal').textContent=range(cost.total);
 $('ideaCount').textContent=chosen.length+' room'+(chosen.length===1?'':'s')+' selected';
 $('ideaItems').replaceChildren(...cost.lines.map(({m,n,price})=>{
   const row=document.createElement('div');
   const a=document.createElement('a');a.href=m.url;a.target='_blank';a.rel='noopener noreferrer';
   a.textContent=n+' × '+m.name;
   const value=document.createElement('b');value.textContent=pounds(price*n);
   row.appendChild(a);row.appendChild(value);return row;
 }));
 const mounting=chosen.find(q=>q.install);
 $('ideaInstall').hidden=!mounting;
 if(mounting)$('installCost').textContent=range(mounting.install);
 $('ideaRooms').textContent=chosen.map(q=>q.title).join(' · ');
 $('ideasRestore').hidden=!ideaStart;
}

