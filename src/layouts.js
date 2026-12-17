// Dining layouts for the open living room and kitchen, and a space check that measures any arrangement there.
// Everything is measured on a 5 cm grid of the floor: walls, kitchen units, fittings and furniture block cells.
const AREA=[-.05,-.2,3.6,6.3],CELL=.05;
const NX=Math.round((AREA[2]-AREA[0])/CELL),NZ=Math.round((AREA[3]-AREA[1])/CELL);
const inOpenArea=p=>p.x<3.55&&p.z<6.22;
// Just inside the living-room door, the floor in front of the hob, and the face of the television.
const DOOR_IN=[2.95,5.8],HOB_FRONT=[1.25,1.35],TV_FACE=6.02;
// The living-room door swings into the room from its hinge by the lounge divider.
const DOOR_HINGE=[3.33,6.13],DOOR_LEAF=.73;
// Kitchen fronts as [start, end] in metres: the sink run on the west wall, then the hob run and the oven and
// fridge towers along the angled facade (local x along the facade, local depth into the room).
const FACADE_A=Math.atan(.235);
const alongFacade=(l,d)=>[l*cos(FACADE_A)-d*sin(FACADE_A),l*sin(FACADE_A)+d*cos(FACADE_A)];
const KITCHEN_FRONTS=[[[.61,.82],[.61,2.40]],[alongFacade(.68,.62),alongFacade(2.345,.62)],[alongFacade(2.345,.61),alongFacade(3.547,.61)]];
// Distance straight out from a kitchen front, or Infinity if the point is not in front of it.
function frontGap(x,z){
 let best=Infinity;
 for(const [a,b] of KITCHEN_FRONTS){
   const len=hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/len,(b[1]-a[1])/len],n=[-u[1],u[0]];
   const t=(x-a[0])*u[0]+(z-a[1])*u[1],d=(x-a[0])*n[0]+(z-a[1])*n[1];
   // The last 15 cm at each end of a run is its corner, not its front.
   if(t>=.15&&t<=len-.15&&d>=0)best=min(best,d);
 }
 return best;
}
// Rules of thumb shown next to each measurement: [comfortable, workable].
const RULES={kitchen:[1,.85],chairs:[.75,.6],route:[.8,.6]};
const cellIndex=(x,z)=>{
 const i=Math.floor((x-AREA[0])/CELL),j=Math.floor((z-AREA[1])/CELL);
 return i<0||j<0||i>=NX||j>=NZ?-1:j*NX+i;
};
const cellCentre=k=>[AREA[0]+(k%NX+.5)*CELL,AREA[1]+(Math.floor(k/NX)+.5)*CELL];
function fixtureShown(f){
 if(isBath(f.k))return false;
 if(isFit(f.k)){
   const cat=fitSlots[f.k.split(':')[1]].cat;
   return fitShown(f.k,true)&&!(cat==='storage'&&!storage)&&!(cat==='furniture'&&!decor);
 }
 return !((f.k==='storage'&&!storage)||(f.k==='furniture'&&!decor));
}
// Mark every cell whose centre lies inside one of the shapes (footprints in the planner's form).
function paint(grid,shapes,value=1){
 for(const b of shapes){
   const r=hypot(b.w,b.d)/2+CELL;
   const i0=max(0,Math.floor((b.x-r-AREA[0])/CELL)),i1=min(NX-1,Math.floor((b.x+r-AREA[0])/CELL));
   const j0=max(0,Math.floor((b.z-r-AREA[1])/CELL)),j1=min(NZ-1,Math.floor((b.z+r-AREA[1])/CELL));
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
     const x=AREA[0]+(i+.5)*CELL,z=AREA[1]+(j+.5)*CELL;
     if(separation(b,x,z)<=0)grid[j*NX+i]=value;
   }
 }
 return grid;
}
let outsideCells=null;
function baseGrid(){
 if(!outsideCells){
   outsideCells=new Uint8Array(NX*NZ);
   for(let k=0;k<NX*NZ;k++)if(!inFlat(...cellCentre(k)))outsideCells[k]=1;
 }
 return outsideCells.slice();
}
// Exact Euclidean distance transform (Felzenszwalb and Huttenlocher), in metres to the nearest marked cell.
function distances(grid){
 const INF=1e9,n=max(NX,NZ),f=new Float64Array(n),v=new Int32Array(n),zs=new Float64Array(n+1),out=new Float64Array(NX*NZ);
 for(let k=0;k<NX*NZ;k++)out[k]=grid[k]?0:INF;
 const pass=(len,at)=>{
   for(let q=0;q<len;q++)f[q]=out[at(q)];
   let k=0;v[0]=0;zs[0]=-INF;zs[1]=INF;
   for(let q=1;q<len;q++){
     let s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);
     while(s<=zs[k]){k--;s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k])}
     k++;v[k]=q;zs[k]=s;zs[k+1]=INF;
   }
   k=0;
   for(let q=0;q<len;q++){while(zs[k+1]<q)k++;out[at(q)]=(q-v[k])**2+f[v[k]]}
 };
 for(let i=0;i<NX;i++)pass(NZ,q=>q*NX+i);
 for(let j=0;j<NZ;j++)pass(NX,q=>j*NX+q);
 for(let k=0;k<NX*NZ;k++)out[k]=grid[k]?0:Math.sqrt(out[k])*CELL-CELL/2;
 return out;
}
// The widest path between two points: add cells from the most open down until the two ends join.
function widestPath(clear,from,to){
 const s=cellIndex(...from),t=cellIndex(...to);
 if(s<0||t<0||clear[s]<=0||clear[t]<=0)return 0;
 const order=[];
 for(let k=0;k<NX*NZ;k++)if(clear[k]>0)order.push(k);
 order.sort((a,b)=>clear[b]-clear[a]);
 const parent=new Int32Array(NX*NZ).fill(-1);
 const find=k=>{while(parent[k]!==k){parent[k]=parent[parent[k]];k=parent[k]}return k};
 for(const k of order){
   parent[k]=k;
   const i=k%NX;
   for(const n of [i>0?k-1:-1,i<NX-1?k+1:-1,k-NX,k+NX]){
     if(n<0||n>=NX*NZ||parent[n]<0)continue;
     const a=find(k),b=find(n);if(a!==b)parent[a]=b;
   }
   if(parent[s]>=0&&parent[t]>=0&&find(s)===find(t))return 2*clear[k];
 }
 return 0;
}
const isTable=p=>library[p.key].category==='Dining';
const isChair=p=>library[p.key].category==='Chairs'||library[p.key].category==='Benches';
const isSofa=p=>library[p.key].category==='Sofas'||p.slot==='seat';
// Seats a bench offers along its length.
const benchSeats=p=>Math.max(1,Math.floor(dimensions(p).w/.5));
function spaceCheck(list=pieces){
 const here=list.filter(p=>inOpenArea(p)&&!isRug(p));
 const fixed=fixtures.filter(f=>f.x<3.7&&f.z<6.4&&fixtureShown(f));
 // Route from the door to the hob, around everything.
 const all=paint(paint(baseGrid(),fixed),here.flatMap(footprints));
 const route=widestPath(distances(all),DOOR_IN,HOB_FRONT);
 // Free floor straight out from the kitchen fronts, up to the nearest piece of furniture.
 const furniture=paint(new Uint8Array(NX*NZ),here.flatMap(footprints));
 let kitchen=Infinity;
 for(let k=0;k<NX*NZ;k++)if(furniture[k])kitchen=min(kitchen,frontGap(...cellCentre(k))-CELL/2);
 // Room to pull a chair out: from the table edge, straight back past the chair to the nearest obstacle.
 const tables=here.filter(isTable),chairs=here.filter(isChair);
 const noChairs=paint(paint(baseGrid(),fixed),here.filter(p=>!isChair(p)).flatMap(footprints));
 let seats=0,chairRoom=Infinity;
 for(const c of chairs){
   const table=tables.map(t=>[t,min(...footprints(t).map(b=>separation(b,c.x,c.z)))]).sort((a,b)=>a[1]-b[1])[0];
   if(!table||table[1]>.6)continue;
   seats+=library[c.key].category==='Benches'?benchSeats(c):1;
   const tb=footprints(table[0]),near=(x,z)=>min(...tb.map(b=>separation(b,x,z)));
   // Chairs face their table; a bench may stand either way round, so take the side the table is on.
   let [fx,fz]=frontOf(c.a);
   if(near(c.x+fx*.1,c.z+fz*.1)>near(c.x-fx*.1,c.z-fz*.1)){fx=-fx;fz=-fz}
   // Step back from the table edge in the direction the chair's back faces.
   let x=c.x,z=c.z,step=0;
   for(;step<100&&near(x,z)>0;step++){x+=fx*.01;z+=fz*.01}
   // A bench pushed right under the table: come back out to the table edge.
   for(let i=0;i<150&&near(x,z)<=0;i++){x-=fx*.01;z-=fz*.01}
   if(step===100){seats-=library[c.key].category==='Benches'?benchSeats(c):1;continue}
   let gap=.03;
   for(;gap<1.5;gap+=.01){
     const k=cellIndex(x-fx*gap,z-fz*gap);
     if(k<0||noChairs[k])break;
   }
   chairRoom=min(chairRoom,gap);
 }
 // Sofa front to the television, for a sofa that faces it.
 const sofa=here.find(p=>isSofa(p)&&Math.abs(((p.a%360)+360)%360)<1);
 const tv=sofa?TV_FACE-(sofa.z+dimensions(sofa).d/2):null;
 // Anything in the door's swing?
 const swing=here.some(p=>footprints(p).some(b=>{
   for(let t=0;t<=1;t+=.1)for(let r=.1;r<=DOOR_LEAF;r+=.1){
     const ang=PI+t*PI/2,x=DOOR_HINGE[0]+r*cos(ang),z=DOOR_HINGE[1]+r*sin(ang);
     if(separation(b,x,z)<=0)return true;
   }
   return false;
 }));
 return {seats,kitchen:kitchen===Infinity?null:kitchen,chairs:chairRoom===Infinity?null:chairRoom,route,tv,swing};
}
// ---------------------------------------------------------------- dining layouts
// Each layout gives the open space's furniture as [key, x, z, angle, slot] for an ordinary day and for a
// guest night. Tables and sofas carry no slot, so swapping them later keeps them where the layout put them.
const LOUNGE=back=>[['rug:1',1.5,4.4,0,'rug'],['media:1',null,null,0,'media'],['stock:sage',1.38,back+.445,0]];
const LAYOUTS=[
 {id:'now',name:'As now',note:'The starting layout: a round table for two by the kitchen.'},
 {id:'long',name:'Long table',note:'An extendable table runs down the room beside the window. On a guest night it extends and the sofa moves back towards the TV.',
  everyday:[...LOUNGE(3.6),['stock:low',1.38,5.165,0],['stock:alhult',1.85,2.9,90],
    ['stock:chair',1.295,2.75,-90],['stock:chair',1.295,3.25,-90],['stock:chair',2.405,2.75,90],['stock:chair',2.405,3.25,90],['stock:tray',2.43,4.3,0]],
  guests:[...LOUNGE(4.3),['stock:low',.415,3.45,90],['stock:alhult-ext',1.85,3.15,90],
    ['stock:chair',1.195,2.72,-90],['stock:chair',1.195,3.27,-90],['stock:froesvi',1.195,3.78,-90],
    ['stock:chair',2.505,2.72,90],['stock:chair',2.505,3.27,90],['stock:froesvi',2.505,3.78,90],['stock:tray',2.43,4.75,0]]},
 {id:'window',name:'Bench by the window',note:'A white extendable table with a storage bench on the window side, so the walkway past it stays wide. The lowest cost.',
  everyday:[...LOUNGE(3.65),['stock:low',1.38,5.215,0],['stock:vihals',1.55,2.95,90],['stock:skogsta-bench',1.1,2.95,-90],
    ['stock:chair',2.075,2.65,90],['stock:chair',2.075,3.25,90],['stock:tray',2.43,4.35,0]],
  guests:[...LOUNGE(4.35),['stock:low',2.525,4.85,90],['stock:tray',.38,4.1,0],['stock:vihals-ext',1.55,3.15,90],['stock:skogsta-bench',.95,2.95,-90],
    ['stock:froesvi',.925,3.8,-90],['stock:chair',2.175,2.6,90],['stock:chair',2.175,3.15,90],['stock:froesvi',2.175,3.75,90]]},
 {id:'sofa',name:'Bench against the sofa',note:'The table runs across the room. A bench tucks under it on the sofa side, and the sofa stays closest to where it is now.',
  everyday:[...LOUNGE(3.9),['stock:tray',2.43,4.45,0],['stock:alhult',2.08,3.0,0],
    ['stock:chair',1.78,2.445,0],['stock:chair',2.33,2.445,0],['stock:chair',1.3,3.0,-90],['stock:alhult-bench',2.08,3.2,0]],
  guests:[...LOUNGE(4.15),['stock:tray',2.43,4.6,0],['stock:alhult-ext',1.83,3.0,0],
    ['stock:chair',1.78,2.345,0],['stock:chair',2.33,2.345,0],['stock:chair',.725,3.0,-90],['stock:alhult-bench',2.13,3.6,0],['stock:froesvi',1.35,3.655,180]]}
];
const layoutPieces=(l,mode)=>l.id==='now'?nordic().filter(inOpenArea):l[mode].map(([key,x,z,a,slot])=>makePiece(key,x,z,a,slot||null));
const pieceSignature=list=>list.map(p=>[p.key,p.x.toFixed(2),p.z.toFixed(2),((p.a%360)+360)%360].join()).sort().join('|');
// Which layout, if any, the open space matches now.
function currentLayout(){
 const now=pieceSignature(pieces.filter(p=>inOpenArea(p)&&!stored(p)));
 for(const l of LAYOUTS)for(const mode of l.id==='now'?['everyday']:['everyday','guests'])
   if(pieceSignature(layoutPieces(l,mode))===now)return {id:l.id,mode};
 return null;
}
// What a layout needs beyond the furniture there now (the listing-photo furniture), by product page.
const priceOf=m=>Number(String(m.price||'').replace(/[^0-9.]/g,''))||0;
function shoppingList(l){
 if(l.id==='now')return [];
 const count=list=>list.reduce((c,p)=>{const u=library[p.key].url;if(u)c[u]=(c[u]||0)+1;return c},{});
 const have=count(nordic().filter(inOpenArea)),day=count(layoutPieces(l,'everyday')),night=count(layoutPieces(l,'guests'));
 const out=[];
 for(const url of new Set([...Object.keys(day),...Object.keys(night)])){
   const n=Math.max(day[url]||0,night[url]||0)-(have[url]||0);
   if(n<=0)continue;
   const m=library[stockKeys.find(k=>library[k].url===url)];
   out.push({n,name:m.name+(m.category==='Chairs'?(m.finish.includes('folding')?' folding chair':' chair'):m.category==='Dining'?' table':
     m.category==='Benches'?'':m.category==='Coffee'?' coffee table':''),price:priceOf(m)*n,url});
 }
 return out;
}
function applyLayout(id,mode){
 const l=LAYOUTS.find(l=>l.id===id),list=layoutPieces(l,mode);
 const first=studioRoom!=='open';
 commit(()=>{
   pieces=pieces.filter(p=>!inOpenArea(p)||stored(p)).concat(list);
   current=list.find(p=>isTable(p))||null;roomSel=null;split={...split,open:true};
 },false);
 if(first){enterRoom('open');roomCamera('above')}
 const seats=spaceCheck().seats;
 toast(l.name+(id==='now'?'':' · '+(mode==='guests'?'guest night':'everyday'))+' · '+seats+' seats');
}
let checkTimer=null;
function renderLayouts(){
 const box=$('layoutCards'),now=currentLayout();
 if(!box.children.length)box.replaceChildren(...LAYOUTS.map(l=>{
   const b=document.createElement('button');b.type='button';b.className='layoutCard';b.dataset.id=l.id;
   const name=document.createElement('strong');name.textContent=l.name;
   const note=document.createElement('span');note.textContent=l.note;
   const buy=document.createElement('span');buy.className='price';
   const list=shoppingList(l),total=list.reduce((t,i)=>t+i.price,0);
   buy.textContent=list.length?'New pieces: '+list.map(i=>(i.n>1?i.n+' × ':'')+i.name).join(', ')+' · about £'+total:'No new pieces';
   for(const e of [name,note,buy])b.appendChild(e);
   b.onclick=()=>applyLayout(l.id,l.id==='now'?'everyday':currentLayout()?.mode||'everyday');
   return b;
 }));
 for(const b of box.children)pressed2(b,now?.id===b.dataset.id);
 const mode=now?.mode||null,fixedLayout=!now||now.id==='now';
 for(const b of $('partyTabs').children){
   b.disabled=fixedLayout;pressed2(b,!fixedLayout&&b.dataset.mode===mode);
 }
 clearTimeout(checkTimer);
 checkTimer=setTimeout(renderSpaceCheck,120);
}
function renderSpaceCheck(){
 if(mode!=='room'||$('layoutBlock').hidden)return;
 const r=spaceCheck(),m=v=>v==null?'–':v.toFixed(2)+' m';
 const grade=(v,[good,ok])=>v==null?'':v>=good-.005?'good':v>=ok-.005?'tight':'poor';
 const rows=[
   ['Seats at the table',String(r.seats),r.seats>=6?'good':r.seats>=4?'tight':'poor'],
   ['Free floor in front of the kitchen units',m(r.kitchen),grade(r.kitchen,RULES.kitchen),'aim for 1 m'],
   ['Room to pull out a chair',m(r.chairs),grade(r.chairs,RULES.chairs),'aim for 75 cm from the table edge'],
   ['Narrowest point, living-room door to the hob',m(r.route),grade(r.route,RULES.route),'aim for 80 cm, 60 cm on a guest night'],
   ['Sofa to the TV',r.tv==null?'–':m(r.tv),''],
   ['Door swing',r.swing?'Blocked':'Clear',r.swing?'poor':'good']
 ];
 $('spaceCheck').replaceChildren(...rows.map(([label,value,g,aim])=>{
   const row=document.createElement('div');row.className='check '+(g||'');
   const t=document.createElement('dt');t.textContent=label;
   if(aim){const s=document.createElement('span');s.className='aim';s.textContent=aim;t.appendChild(s)}
   const d=document.createElement('dd');d.textContent=value;
   row.appendChild(t);row.appendChild(d);return row;
 }));
}
// Everyday or guest night for the layout in the room now.
function switchParty(m){
 const now=currentLayout();
 if(now&&now.id!=='now'&&now.mode!==m)applyLayout(now.id,m);
}
function setupLayouts(){
 for(const b of $('partyTabs').children)b.onclick=()=>switchParty(b.dataset.mode);
}
