// Bake the light grids for phones, which do not run the path tracer.
// Run in the studio page on a desktop browser with path tracing (pt.ok), with the
// default layout and colours loaded, and with tools/receive_grid.py listening:
//   await bakeGrids()
// It writes src/lightgrid.bin, which build.py puts into the page.
async function bakeGrids(url='http://127.0.0.1:8725/lightgrid.bin'){
 if(!ptSupported())throw Error('Path tracing is unavailable in this browser');
 ptEnsureScene(true);ptMaterials();
 const W=PTG.n[0],H=PTG.n[1]*PTG.n[2],cells=W*H;
 // The sun only matters in sunlight; soft daylight and evening do not depend on the room.
 const setups=[{choice:0,bed:false},{choice:0,bed:true},{choice:1,bed:false},{choice:2,bed:false}];
 const eyeFor=bed=>bed?[rooms[2][2],1.6,rooms[2][3]]:[rooms[0][2],1.6,rooms[0][3]];
 const read=(fbo,attachment)=>{
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fbo);gl.readBuffer(gl.COLOR_ATTACHMENT0+attachment);
   const a=new Float32Array(cells*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.FLOAT,a);return a;
 };
 const shown=k=>{
   const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,pt.show[k],0);
   const a=read(f,0);gl.deleteFramebuffer(f);return a;
 };
 const choice=$('lighting').selectedIndex,parts=[];let vis=null;
 try{
   for(const s of setups){
     $('lighting').selectedIndex=s.choice;
     const light=ptLighting(eyeFor(s.bed)),key=ptBakeKey(light);
     ptBakeStart(key);pt.shownKey=null;
     ptBakeStep(light,true);
     if(!ptBakeReady()||pt.shownKey!==key)throw Error('Bake did not finish');
     // Probe visibility depends on the walls only: the same for every setup.
     if(!vis)vis=[shown(3),shown(4)];
     const sun=read(pt.gridFbo[pt.cur],3).filter((_,i)=>i%4===0);
     parts.push(shown(0),shown(1),shown(2),sun);
     await new Promise(r=>setTimeout(r,50));
   }
 }finally{
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);$('lighting').selectedIndex=choice;pt.bakeKey=null;ptSchedule(0);
 }
 const halves=[...vis,...parts].map(a=>new Uint16Array(Float16Array.from(a).buffer));
 const meta=new TextEncoder().encode(JSON.stringify({n:PTG.n,setups,triangles:pt.triangles}));
 const head=new Uint32Array([meta.length]);
 const blob=new Blob([head,meta,...halves]);
 await fetch(url,{method:'POST',body:blob});
 return {bytes:blob.size,setups:setups.length};
}
