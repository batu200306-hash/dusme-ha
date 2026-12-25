(function(root){
 let C;
 const H=.2,W=.326,L=1.02,DT=1/60,STRIDE=4,SLOT=.34;
 const usePhysics=engine=>C=engine;
 const poseFor=(l,s)=>[l%2?0:(s-1)*SLOT,H*(l+.5),l%2?(s-1)*SLOT:0,0,l%2?Math.SQRT1_2:0,0,l%2?Math.SQRT1_2:1];
 const fresh=players=>({players,blocks:Array.from({length:54},(_,id)=>({id,l:Math.floor(id/3),s:id%3})),poses:Array.from({length:54},(_,id)=>poseFor(Math.floor(id/3),id%3)),turn:0,held:null,moves:0,level:18,slot:0,loser:null,started:true,animation:null,readyAt:0,revision:0});
 function legal(g,id){const b=Number.isInteger(id)&&g.blocks[id];return g.started&&g.loser===null&&g.held===null&&b&&b.l<g.level-1}
 function risk(g,b){const row=g.blocks.filter(x=>x.l===b.l&&x.id!==b.id);return row.length===0?1:row.length===1?(row[0].s===1?.5:.96):b.s===1?.02:.08}
 const vec=(x,y,z)=>({x,y,z}), quat=(x,y,z,w)=>({x,y,z,w});
 const qFrom=p=>quat(...p.slice(3)), posFrom=p=>vec(...p.slice(0,3));
 const blend=(a,b,t)=>vec(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);
 function qblend(a,b,t){let sign=a.x*b.x+a.y*b.y+a.z*b.z+a.w*b.w<0?-1:1;let q=quat(a.x*(1-t)+b.x*t*sign,a.y*(1-t)+b.y*t*sign,a.z*(1-t)+b.z*t*sign,a.w*(1-t)+b.w*t*sign);let l=Math.hypot(q.x,q.y,q.z,q.w);return quat(q.x/l,q.y/l,q.z/l,q.w/l)}
 function rotate(q,v){
  const tx=2*(q.y*v.z-q.z*v.y),ty=2*(q.z*v.x-q.x*v.z),tz=2*(q.x*v.y-q.y*v.x);
  return vec(v.x+q.w*tx+q.y*tz-q.z*ty,v.y+q.w*ty+q.z*tx-q.x*tz,v.z+q.w*tz+q.x*ty-q.y*tx)
 }
 function createWorld(g){
  if(!C)throw Error('Fizik motoru yüklenmedi');
  const world=new C.World(vec(0,-9.81,0));world.timestep=DT;world.numSolverIterations=16;
  function surface(x,y,z,w,h,d){
   const body=world.createRigidBody(C.RigidBodyDesc.fixed().setTranslation(x,y,z));
   world.createCollider(C.ColliderDesc.cuboid(w/2,h/2,d/2).setFriction(.65).setRestitution(.015),body);
  }
  surface(0,-.16,0,4.4,.32,4.4);surface(0,-1.8,0,20,.2,20);
  const bodies=g.poses.map((p,id)=>{
   const desc=(id===g.held?C.RigidBodyDesc.kinematicPositionBased():C.RigidBodyDesc.dynamic()).setTranslation(...p.slice(0,3)).setRotation(qFrom(p)).setLinearDamping(.12).setAngularDamping(.16).setCanSleep(false).setCcdEnabled(true);
   const b=world.createRigidBody(desc);
   const col=world.createCollider(C.ColliderDesc.cuboid(W/2,H/2,L/2).setMass(.15).setFriction(.55).setRestitution(.015),b);
   if(id===g.held)col.setSensor(true);
   return b
  });
  return {world,bodies};
 }
 function frame(bodies){return bodies.map(b=>{const p=b.translation(),q=b.rotation();return [p.x,p.y,p.z,q.x,q.y,q.z,q.w].map(v=>Math.round(v*100000)/100000)})}
 function simulate(g,action,id){
  const {world,bodies}=createWorld(g),b=bodies[id],before=g.poses,frames=[frame(bodies)],col=b.collider(0);
  const initial=b.translation(),q0=b.rotation();let steps=0,fallen=false;
  function tick(){world.step();steps++;if(steps%STRIDE===0)frames.push(frame(bodies))}
  function kinematic(){b.setBodyType(C.RigidBodyType.KinematicPositionBased,true)}
  function setKinematicTarget(p,q){b.setNextKinematicTranslation(p);if(q)b.setNextKinematicRotation(q)}
  function settle(seconds){for(let i=0;i<Math.round(seconds/DT);i++)tick()}
  function settleUntilStable(minimum){
   settle(minimum);
   // Give slowly leaning towers time to fall instead of freezing mid-tilt.
   for(let i=0;i<5;i++){
    if(!bodies.some((v,j)=>{if(action==='pull'&&j===id)return false;let l=v.linvel(),a=v.angvel();return Math.hypot(l.x,l.y,l.z)>.11||Math.hypot(a.x,a.y,a.z)>.20}))break;
    settle(.35);
   }
  }
  const affected=()=>bodies.some((v,j)=>{
   if(action==='pull'&&j===id)return false;
   const p=before[j],pos=v.translation(),up=rotate(v.rotation(),vec(0,1,0));
   return (j!==id && (pos.y<p[1]-.145 || up.y<.76 || Math.hypot(pos.x,pos.z)>1.03)) ||
     (action==='place'&&j===id&&(pos.y<g.level*H-.14||up.y<.76||Math.hypot(pos.x,pos.z)>1.03));
  });
  try{
   if(action==='pull'){
    kinematic();col.setSensor(false);col.setFriction(.09);col.setFrictionCombineRule(C.CoefficientCombineRule.Min);
    const axis=rotate(q0,vec(0,0,1)),count=Math.round(1.1/DT);
    for(let i=1;i<=count;i++){
     let t=i/count;t=t*t*(3-2*t);
     setKinematicTarget(vec(initial.x+axis.x*1.24*t,initial.y+axis.y*1.24*t,initial.z+axis.z*1.24*t),q0);tick();
    }
    col.setSensor(true);
    settleUntilStable(1.5);fallen=affected();
   } else {
    kinematic();col.setSensor(true);
    const target=poseFor(g.level,g.slot),destQ=qFrom(target);
    const top=Math.max(...bodies.filter((_,i)=>i!==id&&g.blocks[i].l===g.level-1).map(v=>v.translation().y+H/2),0);
    const desired=vec(target[0],top+H/2+.012,target[2]);
    const lift=Math.max(initial.y+.35,desired.y+.48);
    const points=[initial,vec(initial.x,lift,initial.z),vec(desired.x,lift,desired.z),desired];
    for(let phase=0;phase<3;phase++){
     const count=Math.round(.35/DT);
     for(let i=1;i<=count;i++){
      const t=i/count,sm=t*t*(3-2*t);
      const q=phase===1?qblend(q0,destQ,sm):phase===2?destQ:q0;
      setKinematicTarget(blend(points[phase],points[phase+1],sm),q);tick();
     }
    }
    b.setBodyType(C.RigidBodyType.Dynamic,true);col.setSensor(false);b.setLinvel(vec(0,0,0),true);b.setAngvel(vec(0,0,0),true);
    settleUntilStable(1.6);fallen=affected();
   }
   if(fallen)settle(2);
   const final=frame(bodies);frames.push(final);
   return {poses:final,frames,fallen,duration:Math.round(steps*DT*1000)};
  }finally{world.free()}
 }
 function move(g,player,action,id){
  if(!g.started||g.loser!==null||g.players[g.turn]!==player||Date.now()<g.readyAt)return false;
  if(action==='pull'){if(!legal(g,id))return false;}
  else if(action==='place'){if(g.held===null)return false;id=g.held;}
  else return false;
  const r=simulate(g,action,id);
  g.poses=r.poses;g.revision++;g.animation={id:g.revision,frames:r.frames,step:STRIDE*DT*1000,duration:r.duration};
  g.readyAt=Date.now()+r.duration;
  if(action==='pull')g.held=id;
  if(r.fallen){g.loser=player;return true}
  if(action==='place'){
   g.blocks[id].l=g.level;g.blocks[id].s=g.slot;g.held=null;
   if(++g.slot===3){g.slot=0;g.level++}
   g.moves++;g.turn=(g.turn+1)%g.players.length;
  }
  return true;
 }
 const api={fresh,legal,move,risk,usePhysics,simulate};
 if(typeof module!=='undefined')module.exports=api;else root.Game=api;
})(typeof window!=='undefined'?window:globalThis);
