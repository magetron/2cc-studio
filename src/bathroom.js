// Fixed service locations keep wall-mounted elements aligned through swaps.
const bathOptions=__BATH__,bathListed=__BATHLISTED__;
const bathNames={mirror:'Mirror',screen:'Enclosure',basin:'Vanity',mixer:'Shower set',wc:'WC',unit:'Wall storage'};
const bathSlots=Object.keys(bathNames);
const bathDefault=Object.fromEntries(bathSlots.map(k=>[k,bathOptions[k][0].key]));
// Index 4 is the sand tile seen on every wall in the listing photos.
const bathTiles=['#587a72','#e4dfd7','#b77c62','#415669','#d9cbb9'];
const bathTileNames=['Eucalyptus','Ivory','Clay','Midnight','Sand (as listed)'];
const bathMetals=['#bc914f','#c5cbd1','#303335'];
const bathStyles=[
 {name:'As listed',...bathDefault,...bathListed,tile:4,metal:1},
 {name:'Sage & brass',...bathDefault,tile:0,metal:0},
 {name:'Pale stone',...bathDefault,tile:1,metal:1,mirror:'enhet',basin:'white',screen:'arc',mixer:'wand',wc:'floor',unit:'white'},
 {name:'Clay & ink',...bathDefault,tile:2,metal:2,mirror:'pill',basin:'compact',screen:'square',unit:'aengsjoen',mixer:'ceiling'},
 {name:'Deep blue',...bathDefault,tile:3,metal:0,mirror:'hemnes',basin:'white',screen:'open',unit:'shelf'}
];
let bath={...bathStyles[0],lift:0},bathSlot='mirror',showFocus=false,mountPreview=null;
const bathItem=k=>bathOptions[k].find(o=>o.key===bath[k]);
const isBath=k=>k.startsWith('bath:');
function bathVisible(k,exporting=false){
 const [,slot,key,part]=k.split(':');
 const close=!exporting&&inBath();
 const low=!exporting&&(mode==='plan'||(mode==='orbit'&&+$('walls').value<2.36));
 if(slot==='shell'){
   if(key==='base')return close;
   if(key==='return')return !close;
   if(key==='light')return !exporting&&mode==='walk';
   return true;
 }
 if(bath[slot]!==key)return false;
 if(low&&(['mirror','mixer','unit'].includes(slot)||part==='glass'||part==='frame'))return false;
 return true;
}
function bathOffset(k){
 return k.startsWith('bath:mirror:')?(mountPreview??bath.lift)/100:0;
}
function bathMaterial(m){
 if(m.name==='Shower tile')return bathTiles[bath.tile];
 if(m.name==='Limestone'&&bath.tile===4)return bathTiles[4];
 if(m.name==='Bath metal')return bathMetals[bath.metal];
}
const bathPoses={
 room:[-2.36,.35,[3.448,1.126,8.259],3.47,2.72],
 vanity:[-1.72,.119,[2.75,1.244,7.777],2.55,1.46],
 shower:[-2.965,.165,[3.421,1.142,8.823],2.86,2.09],
 above:[-Math.PI,Math.PI/2,[3.448,.4,8.245],2.24,2.04]
};
function bathCamera(which){
 const cfg=bathPoses[which];
 yaw=cfg[0];pitch=cfg[1];centre=cfg[2].slice();zoom=1;
 roomSpan=cfg.slice(3);
}
function swapBath(slot,key){
 const option=bathOptions[slot].find(o=>o.key===key);
 if(!option||key===bath[slot])return;
 commit(()=>{
   bath[slot]=key;
   if(slot==='mirror')bath.lift=0;
   bath.name='Custom';
 },false);
}
function setupBath(){
 for(const s of bathStyles)$('bathScheme').add(new Option(s.name));
 const custom=new Option('Custom');custom.disabled=true;$('bathScheme').add(custom);
 $('bathScheme').onchange=()=>commit(()=>{
    bath={...bathStyles[$('bathScheme').selectedIndex],lift:0};
 },false);
 for(const [k,values,names] of [['tile',bathTiles,bathTileNames],['metal',bathMetals,['Brass','Chrome','Matt black']]]){
   values.forEach((colour,i)=>{
     const b=document.createElement('button');b.style.background=colour;b.title=names[i];b.setAttribute('aria-label',names[i]);
     b.onclick=()=>{if(bath[k]!==i)commit(()=>{bath[k]=i;bath.name='Custom'},false)};
     $(k+'Options').appendChild(b);
   });
 }
 $('mount').oninput=()=>{
   $('mountValue').textContent=$('mount').value+' cm';
   mountPreview=Number($('mount').value)-bathItem('mirror').base;changed();
 };
 $('mount').onchange=()=>{
   const value=Number($('mount').value)-bathItem('mirror').base;
   mountPreview=null;commit(()=>{bath.lift=value;bath.name='Custom'},false);
 };
}
