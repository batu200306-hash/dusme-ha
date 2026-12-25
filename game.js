(function(root){
 const fresh=(players)=>({players,blocks:Array.from({length:54},(_,id)=>({id,l:Math.floor(id/3),s:id%3})),turn:0,held:null,moves:0,level:18,slot:0,loser:null,started:true});
 function legal(g,id){const b=g.blocks[id];return g.started&&g.loser===null&&g.held===null&&b&&b.l < g.level-1;}
 function risk(g,b){
  const row=g.blocks.filter(x=>x.l===b.l&&x.id!==b.id);
  if(!row.length)return 1;
  let r=row.length===1?(row[0].s===1?.22:.68):(b.s===1?.025:.055);
  r+=Math.min(.17,g.moves*.003);
  if(b.l<3)r+=.025;
  if(row.length===1&&row[0].s===1)r+=.05;
  return Math.min(.98,r);
 }
 function move(g,player,action,id,random=Math.random){
  if(!g.started||g.loser!==null||g.players[g.turn]!==player)return false;
  if(action==='pull'){
   if(!legal(g,id))return false;
   const b=g.blocks[id], r=risk(g,b);
   g.held=id;
   if(random()<r){g.loser=player;g.collapse=Date.now();}
   return true;
  }
  if(action==='place'&&g.held!==null){
   const b=g.blocks[g.held];b.l=g.level;b.s=g.slot;
   if(++g.slot===3){g.slot=0;g.level++}
   g.held=null;g.moves++;g.turn=(g.turn+1)%g.players.length;return true;
  }
  return false;
 }
 const api={fresh,legal,move,risk};
 if(typeof module!=='undefined')module.exports=api;else root.Game=api;
})(typeof window!=='undefined'?window:globalThis);
