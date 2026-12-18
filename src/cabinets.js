// Each option is a complete, editable room. Keep positions in plan metres and
// derive the previews, order quantities and clearances from the same pieces.
const caseAreas={bedroom:'Bedroom',walkin:'Walk-in',office:'Study',open:'Living',hall:'Hall'};
const cabinetAt=(key,x,z,a)=>atBack('stock:st-'+key,x,z,a);
const byWindow=(key,z)=>cabinetAt(key,3.655,z,270);
const bedsideTower=(z=4.68)=>cabinetAt('stork5',6.622,z,90);
const kingWest=()=>flippedKing()[0];
const liftKing=(z=3.59)=>placed('malm-lift',5.576,z,90,'bed');
const isNewStorage=p=>stored(p)||p.key==='stock:malm-lift';
const deskOnly=()=>[original('work'),original('studyChair'),original('studyRug')];
const squareLounge=()=>proposalById('square').make().filter(p=>p.slot!=='media'&&p.slot!=='table');
const windowView=[2,5.94,1.435,2.546,-1.235,.242,284];
const doorView=[2,4.031,1.48,5.22,.91,.288,263];
const endView=[2,6.232,1.465,4.999,-1.142,.251,262];
const closetView=[3,6.292,1.391,2.381,1.693,.323,246];
const fileView=[4,2.05,1.408,7.763,-.728,.183,266];
const mediaView=[0,2.855,1.401,4.188,-2.431,.253,260];
const entryView=[6,6.449,1.42,6.522,-2.30,.24,247];
function storageIdea(area,angle,defaultCamera){
 return (id,title,label,metric,story,trade,make,extra={})=>({
   cabinet:true,view:'room',area,angle,camera:defaultCamera,id,title,label,metric,story,trade,make,...extra
 });
}
const sleepIdea=storageIdea('bedroom',-.94,windowView);
const closetIdea=storageIdea('walkin',2.2,closetView);
const studyIdea=storageIdea('office',-.70,fileView);
const loungeIdea=storageIdea('open',-2.58,mediaView);
const entryIdea=storageIdea('hall',2.56,entryView);
plans.push(
 sleepIdea('daily','Eight drawers, same bed','Two STORKLINTA chests · 218 L',
   '117 L for linens · 101 L for everyday clothes',
   'Keep the king where it is. Place three wide drawers against the left wall just before the window. Swap the nightstand on the cupboard side for five narrow drawers. Both open away from the pillows.',
   'The tower is 120 cm tall. Check the fitted doors and curtains, and anchor both units. Keep the foot of the bed clear for the walk-in.',
   ()=>[original('bed'),byWindow('stork3',1.91),bedsideTower()],{angle:.41,camera:[2,4.036,1.49,5.19,.45,.298,250]}),
 sleepIdea('linen','Linen by the window','STORKLINTA · 3 drawers · 117 L',
   '70 × 50 cm footprint · keeps the king in place',
   'Set the low chest against the left wall as you enter, just beyond the foot of the bed. Keep sheets in the lower drawers and use the top for a tray and a lamp.',
   'Leave the angled window and radiator clear. Check the curtain stack and valve before fixing it to the wall.',
   ()=>[...kingRoom(),byWindow('stork3',1.91)]),
 sleepIdea('beauty','Makeup and five drawers','BRIMNES + STORKLINTA · 101 L',
   '70 cm dressing table · 40 cm drawer tower',
   'Keep the bed where it is. Put the flip-up mirror and stool in the window corner. Replace the small nightstand on the cupboard side with a narrow five-drawer chest for makeup refills, jewellery and nightwear.',
   'The chest is 120 cm tall. Keep a reading light on the wall and check the fitted door swing. The stool tucks into the corner.',
   ()=>[original('bed'),bedsideTower(),...makeupCorner()],{angle:1.04,camera:doorView}),
 sleepIdea('shelves','A pine linen cupboard','IVAR · 30 cm deep · 2 doors',
   '80 × 30 × 83 cm · low closed storage',
   'Wrap the short wall by the window with a shallow pine cupboard. Stack towels and spare pillowcases behind the doors. The low top doubles as a landing spot for clothes.',
   'The doors need space to swing. Keep the corner free of a chair and secure the cabinet to the wall.',
   ()=>[...kingRoom(),byWindow('ivar30',1.98)]),
 sleepIdea('rack','Extra hanging by the window','GURSKEN · 49 cm wide',
   'One narrow wardrobe · 55 cm deep',
   'Fit a slim rail for tomorrow’s outfits at the window end of the left wall. Its door opens towards the clear floor by the radiator. The existing cupboards, bed and nightstand stay.',
   'Check the curtain, skirting and door handing. A tall unit here takes a little daylight from the corner.',
   ()=>[...kingRoom(),byWindow('gursken',1.82)]),
 sleepIdea('slippers','Shoes under the artwork','STÄLL · 4 compartments · 17 cm deep',
   'About 8 pairs · roughly 68 cm left at the bed foot',
   'Centre the shallow shoe cabinet on the wall opposite the pillows, below the existing print. Use the compartments for shoes, slippers and small bags.',
   'This is the tightest route. Close the tilt fronts to walk past. Tape out the depth and check the wall fixing before buying.',
   ()=>[...kingRoom(),byWindow('stall4',3.875)],{angle:-1.26,camera:[2,5.558,1.4,2.361,-2.187,.254,272]}),
 sleepIdea('hideaway','Keep the reading corner','Armchair + tray + 5 drawers',
   '101 L beside the bed · no cabinet by the window',
   'Keep the angled chair and side table. Move the bed 13 cm towards the fitted cupboards and trade the little bedside table for a slim drawer tower facing the foot of the bed.',
   'The top sits above pillow height. Leave the gap to the fitted cupboard open and check its door swing.',
   ()=>[...proposalById('retreat').make().filter(p=>p.slot!=='bedside'),bedsideTower(4.78)],{angle:1.17,camera:doorView}),
 sleepIdea('boudoir','A dressing wall','Reverse bed · makeup desk + tower',
   '70 cm BRIMNES and 40 cm STORKLINTA side by side',
   'Turn the headboard onto the partition. Pair the window mirror with five drawers on its bed side. Cosmetics, hair tools and linens all live at one end of the room.',
   'Remove the old bedside table and rehang the art. Check the wall light above the tower and the socket for hair tools.',
   ()=>[kingWest(),...makeupCorner(),byWindow('stork5',2.55)]),
 sleepIdea('six','Six drawers for two','Reverse bed · VIHALS · 249 L',
   '140 × 47 × 75 cm · three drawers each',
   'Reverse the king and shift it 18 cm towards the fitted cupboards. Run one long, low chest between the window and the headboard. Split the drawers down the middle and share a mirror on top.',
   'Remove the nightstand and rehang the print. Measure the curtain stack and fix the chest to the wall. A mirror is extra.',
   ()=>[{...kingWest(),z:3.786},byWindow('vihals6',2.192)]),
 sleepIdea('twins','Two bedside chests','Reverse bed · 6 drawers · 234 L',
   'Two matching 70 cm chests · one per person',
   'Put the headboard on the partition and give each sleeper a low STORKLINTA instead of sharing one nightstand. Leave a strip beside the pillows for access to the mattress.',
   'Rehang the artwork. The chest by the entrance stops short of the open door. Check the leaf and handles on site.',
   ()=>[kingWest(),byWindow('stork3',2.24),byWindow('stork3',4.81)],{angle:-1.41,camera:endView}),
 sleepIdea('slider','A second wardrobe','Reverse bed · 117 cm sliding front',
   'KLEPPSTAD · a rail for about 10–12 shirts plus shelves',
   'Turn the bed and put the sliding wardrobe beside the headboard at the window end. Keep work clothes here, everyday clothes in the fitted run and luggage in the walk-in.',
   'The nightstand and wall lights come out to clear the 176 cm cabinet. Allow for electrical work, wall anchoring and rehanging the print.',
   ()=>[kingWest(),byWindow('kleppslide',2.082)],{fit:{wardrobe:'listed',sconces:'off'}}),
 sleepIdea('wrap','Two storage corners','Sliding wardrobe + 5 drawers',
   '117 cm hanging unit and 101 L of drawers',
   'Frame the reversed headboard with a wardrobe at the window and a 40 cm drawer tower towards the entrance. Use the original cupboards for bulky winter clothes. Keep the whole opposite wall free.',
   'The nightstand and wall lights come out. Allow for electrical work and anchors. Rehang the print and check the entrance door swing.',
   ()=>[kingWest(),byWindow('kleppslide',2.082),byWindow('stork5',4.70)],{angle:-1.44,camera:endView,fit:{wardrobe:'listed',sconces:'off'}}),
 sleepIdea('ottoman','Storage under the king','MALM · lift from the foot',
   'Inside 151 × 201 × 27 cm · king frame 166 × 209 cm',
   'Replace the bed frame and keep the nightstand. Lift the mattress from the foot to store guest bedding and flat suitcases. The curtain and window corner stay open.',
   'Shown closed. Check mattress size and weight for the lift. The estimate excludes a new mattress and disposal.',
   ()=>[liftKing(),original('bedside')],{angle:.93,camera:[2,4.08,1.39,5.21,.604,.379,260]}),
 sleepIdea('layers','Seasonal and everyday','Lift-up king + 8 drawers · 218 L',
   '218 L in drawers plus the 27 cm deep bed cavity',
   'Use a MALM ottoman for seasonal clothes. Add a three-drawer chest on the window return and a five-drawer chest in place of the bedside table. The bed foot stays free for lifting.',
   'This replaces the frame. Check mattress compatibility, curtains, wall anchors and fitted cupboard doors. Mattress excluded.',
   ()=>[liftKing(3.71),byWindow('stork3',1.845),bedsideTower(4.78)],{angle:.55,camera:[2,4.04,1.5,5.245,.5,.336,254]}),

 closetIdea('pairs','Shoes on the short wall','BISSA · 2 tilt compartments',
   'About 8 pairs · 49 × 28 cm footprint',
   'Add a low shoe cabinet to the short return on the right as you enter. Keep the full existing shelf wall for folded clothes and bags.',
   'Anchor the unit. Try the lower tilt compartment while standing in the doorway. Check the skirting and the corner shelf reach.',
   ()=>[cabinetAt('bissa',7.225,3.14,180)],{fit:{walkin:'listed'}}),
 closetIdea('bags','A shelf for every bag','BAGGEBO · only 25 cm deep',
   '50 × 25 × 160 cm · existing fittings stay',
   'Stand a narrow open bookcase against the return immediately to your right inside the wardrobe. Store bags upright with lighter boxes above and shoes below.',
   'Keep the doorway clear. Check the door trim and shelf height for your largest bag before anchoring.',
   ()=>[cabinetAt('baggebo50',7.19,3.14,180)],{fit:{walkin:'listed'}}),
 closetIdea('baskets','Pull-out laundry wall','Two JONAXEL basket units',
   'Two 50 cm units on the back wall · 70 cm high',
   'Replace the existing shelf wall with two banks of ventilated baskets. Split by owner or use one for clean clothes and the other for laundry.',
   'A refit for a removable shelf system only. You lose the high storage. Allow room at the doorway to pull a basket out. Removal costs extra.',
   ()=>[cabinetAt('jonaxel',8.06,2.32,90),cabinetAt('jonaxel',8.06,2.85,90)],{fit:{walkin:'off'}}),
 studyIdea('filing','Shared files, two desks','Window desk + ALEX drawers',
   'Five drawers on the window wall',
   'Keep the oak desk and add a second desk under the window. Fit ALEX at the end of the new worktop, with drawers facing the space between the two chairs.',
   'The daybed comes out. Check the sill and the opening of the fitted cupboard. Slide the rear chair in to reach the drawers.',
   ()=>[...proposalById('window').make(),cabinetAt('alex5',.023,7.68,270)],
   {twoDesks:true,angle:-1.02,camera:[4,2.209,1.41,7.537,-1.52,.359,253]}),
 studyIdea('archive','A library for two','Two desks + BILLY 80',
   'Two 100 cm desks and an 80 cm bookcase',
   'Line the long wall with two desks. Use the wall to the left of the door for a shared library. The bookcase faces the open aisle along the window.',
   'Replaces the daybed and old desk. Check the door trim, anchor the bookcase and move the rear chair to reach the fitted cupboard.',
   ()=>[...proposalById('row').make(),cabinetAt('billy80',.59,6.31,0)],{twoDesks:true,camera:[4,.388,1.44,8.178,.272,.203,271]}),
 studyIdea('craft','A stepped craft wall','KALLAX · 12 cubbies · 2 doors',
   'Two units side by side · 153 cm wide in total',
   'Keep the oak desk. Put the eight-cube unit near the window corner and the four-cube unit beside it. Use the low section as a printer shelf and hide cables behind two doors.',
   'One desk only. The daybed comes out. Check the printer footprint and anchor both units. Extra boxes are optional.',
   ()=>[...deskOnly(),cabinetAt('cube24',.515,6.31,0),cabinetAt('cube22door',1.31,6.31,0)]),
 studyIdea('guest','Spare hanging space','KLEPPSTAD + BILLY 40',
   'A 117 cm sliding wardrobe plus 40 cm of shelving',
   'Turn the study into an overflow dressing room. Keep one desk and place a wardrobe on the door wall for coats, spare hangers and bedding. Slip a slim bookcase between it and the doorway.',
   'The daybed comes out. Check architrave width and anchor both pieces. Leave the desk chair tucked away to change clothes here.',
   ()=>[...deskOnly(),cabinetAt('kleppslide',.63,6.31,0),cabinetAt('billy40',1.48,6.31,0)]),
 loungeIdea('media','A longer TV cabinet','180 cm BESTÅ + dining for two',
   'Three doors under the existing screen · cabinet £230',
   'Centre the oak-fronted sideboard on the TV. Use one bay for games, one for chargers and one for serving dishes. The total includes a standard-height square table with two chairs.',
   'Remove the coffee table so the fronts can open. Check cable exits, ventilation and the gap under the screen.',
   ()=>[...squareLounge(),cabinetAt('besta180',1.38,6.11,180)],{tv:'end'}),
 loungeIdea('bookwall','Glass-fronted library','Two BILLY / OXBERG + dining for two',
   '160 cm of bookcases · £250 for the pair',
   'Take the TV down and use its wall for two glazed bookcases. Keep books at eye level and board games behind the solid panels. The square dining set doubles as a games table.',
   'Both the media bench and coffee table come out. Anchor the cases and check the wall where the TV was mounted. Removal is extra.',
   ()=>[...squareLounge(),cabinetAt('oxberg',.91,6.11,180),cabinetAt('oxberg',1.74,6.11,180)],{tv:'off'}),
 loungeIdea('sideboard','Small media cupboard','120 cm BESTÅ + dining for two',
   'Two closed bays · cabinet £110',
   'Leave the TV in place and centre the compact white cupboard beneath it. Use the free space at the ends for the existing oak shelves and the route to the kitchen.',
   'The square table and chairs replace the bar. Set aside the coffee table to keep both doors accessible. Check cable routing and wall fixings.',
   ()=>[...squareLounge(),cabinetAt('besta120',1.38,6.11,180)],{tv:'end'}),
 entryIdea('landing','Shoes opposite the coats','STÄLL · 17 cm projection',
   'About 8 pairs · roughly 72 cm of hall remains',
   'Fix the four-compartment shoe cabinet on the wall opposite the existing cupboard. Put keys on top and keep everyday shoes out of the bedroom.',
   'Tight when open. Check the front door, handles and escape route in person. Roll the runner back and secure the unit to the wall.',
   ()=>[cabinetAt('stall4',5.45,6.30,0)],{fit:{hallstore:'listed',runner:'off'},angle:-.68,camera:[6,4.337,1.41,6.893,1.268,.39,242]}),
 entryIdea('bootroom','Coats and wet shoes','PAX + a low MACKAPÄR rack',
   '100 cm wardrobe · open rack for about 6 pairs',
   'If the fitted hall run can come out, put coats at the far end of its recess and an open shoe rack closest to the front door. Keep damp footwear out of the wardrobe.',
   'Check for meters, services and load-bearing partitions first. The new run gives up enclosed storage. Removal and making good are extra.',
   ()=>[cabinetAt('pax100',5.05,8.07,180),cabinetAt('mackapar',6.03,8.07,180)],{fit:{hallstore:'off',runner:'listed'}}),
 entryIdea('cloak','Hall dressing station','Sliding wardrobe + 3 drawers',
   '117 cm of wardrobe and 117 L in drawers',
   'Replace a removable hall run with a sliding wardrobe on the left and a low chest nearest the front door. Sort hats, scarves and reusable bags by drawer. Leave keys on the chest.',
   'This frees turning space at the cost of some fitted volume. Check for services before removing anything. Allow for wall fixings, removal and finishing.',
   ()=>[cabinetAt('kleppslide',5.1,8.07,180),cabinetAt('stork3',6.15,8.07,180)],{fit:{hallstore:'off',runner:'listed'}})
);

function switchIdeas(area,showCases){
 ideaArea=area;caseTab=showCases;
 tableTab=!caseTab&&appliedPlans().some(q=>q.area===area&&q.family);
 openIdeas();
}
$('ideaLayouts').onclick=()=>switchIdeas(designAreas[ideaArea]?ideaArea:'bedroom',false);
$('ideaStorage').onclick=()=>switchIdeas(caseTab?ideaArea:'bedroom',true);
for(const area of Object.keys(caseAreas))$('case-'+area).onclick=()=>switchIdeas(area,true);
function cycleCase(direction){
 const options=plans.filter(q=>q.cabinet&&q.area===ideaArea);
 const i=options.indexOf(currentProposal());
 if(i>=0)changeProposal(options[(i+options.length+direction)%options.length]);
}
$('casePrev').onclick=()=>cycleCase(-1);
$('caseNext').onclick=()=>cycleCase(1);
function renderCaseTabs(chosen,active){
 $('caseHelp').hidden=true;
 $('casePager').hidden=!active?.cabinet;
 $('ideasPane').classList.toggle('storing',caseTab);
 pressed2($('ideaStorage'),caseTab);pressed2($('ideaLayouts'),!caseTab);
 $('layoutTabs').hidden=caseTab;$('storageTabs').hidden=!caseTab;
 $('ideaGroup').hidden=!caseTab;$('ideaMeasure').hidden=!active?.cabinet;
 $('ideasFlat').hidden=!!active?.cabinet;
 const container=$(caseTab?'storageChoices':'layoutChoices');
 if($('ideaCards').parentNode!==container)container.appendChild($('ideaCards'));
 for(const [area,name] of Object.entries(caseAreas)){
   const tab=$('case-'+area);
   pressed2(tab,caseTab&&area===ideaArea);
   tab.textContent=name+(chosen.some(q=>q.area===area&&q.cabinet)?' ✓':'');
 }
}
const checkingSpace=()=>mode==='room'&&roomView==='above'&&yaw===0&&pitch===PI/2;
$('ideaMeasure').onclick=()=>{
 const q=currentProposal();
 if(!q?.cabinet)return;
 if(checkingSpace())showIdeaRoom(q);
 else{reset('room');roomCamera('above');showIdeas()}
};

// Largest clear rectangle immediately in front of the entire unit, up to
// 3 metres. Use a 1 cm increment. This is floor clearance with fronts closed,
// not a simulation of the swing or the depth a particular drawer needs.
function cabinetGaps(area){
 const contents=roomPieces(area).filter(p=>!isRug(p));
 const fixed=fixtures.filter(f=>isFit(f.k)?fitShown(f.k,true):visible(f.k));
 // Include the complete upholstered bed, even the lip outside its base.
 const bed=p=>p.key==='bed:0';
 const targets=contents.filter(p=>isNewStorage(p)||bed(p));
 return targets.map(p=>{
   const stops=fixed.concat(contents.filter(item=>item!==p).flatMap(item=>
     bed(item)?[{...item,...dimensions(item)}]:footprints(item)));
   const dim=dimensions(p),{w,d,a}=bed(p)?{w:dim.d,d:dim.w,a:p.a+90}:{...dim,a:p.a};
   const [dx,dz]=frontOf(a);
   const strip=cm=>({w,d:cm/100,a,x:p.x+dx*(d+cm/100)/2,z:p.z+dz*(d+cm/100)/2});
   let lo=0,hi=301;
   while(hi-lo>1){
     const mid=Math.floor((hi+lo)/2),b=strip(mid);
     if(stops.some(f=>crosses(b,f))||corners(b).some(([x,z])=>!inFlat(x,z)||areaAt({x,z})!==area))hi=mid;
     else lo=mid;
   }
   return {item:p,cm:lo,zone:strip(lo),label:lo===300?'300+ cm':lo+' cm',foot:p.slot==='bed'};
 });
}
function drawCabinetGaps(){
 if(!currentProposal()?.cabinet)return;
 const gaps=cabinetGaps(ideaArea);
 ctx.save();ctx.lineWidth=1.8;
 function rectangle(box){
   const pts=corners(box).map(project);
   ctx.beginPath();ctx.moveTo(...pts[0]);for(const pt of pts.slice(1))ctx.lineTo(...pt);
   ctx.closePath();ctx.fill();ctx.stroke();
 }
 for(const {item,zone,cm,foot} of gaps){
   if(!foot){
     ctx.setLineDash([]);ctx.strokeStyle='#964621';ctx.fillStyle='#da814333';
     rectangle({...item,...dimensions(item)});
   }
   // The shallow shoe unit faces the footboard across the same strip.
   if(!foot&&gaps.some(g=>g.foot&&crosses(g.zone,zone)))continue;
   ctx.setLineDash([5,4]);ctx.strokeStyle=cm<60?'#a7572e':'#225e50';
   ctx.fillStyle=cm<60?'#f5b87555':'#81cfaa66';rectangle(zone);
 }
 ctx.setLineDash([]);
 for(const {zone,label,foot} of gaps){
   if(!foot&&gaps.some(g=>g.foot&&crosses(g.zone,zone)))continue;
   tag([zone.x,zone.z],label,foot?'Bed foot':'');
 }
 ctx.restore();
}
