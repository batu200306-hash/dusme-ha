const $=id=>document.getElementById(id), canvas=$('scene'),ctx=canvas.getContext('2d');
let W=0,H=0,D=1,angle=.65,pitch=.24,zoom=1,selected=null,session=null,game=null,room=null,mode='menu',pending=false,botTimer=null,seq=0;
let faces=[],visual=new Map(),fallAt=0,last=performance.now(),drag=null;
let animation=null,animStart=0,wasAnimating=false,physicsReady=null;
function animating(){return animation&&performance.now()-animStart<animation.duration;}
function beginAnimation(){if(!game?.animation){animation=null;return}animation=game.animation;animStart=performance.now();wasAnimating=true;}
function rotation(q,x,y,z){const [a,b,c,d]=q,tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);return [x+d*tx+b*tz-c*ty,y+d*ty+c*tx-a*tz,z+d*tz+a*ty-b*tx]}
const demo=Game.fresh(['sen','bot1','bot2','bot3']), palette=['#d6a66e','#c7945c','#e4b57c','#bd8956','#d2a071'];
function resize(){D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*D;canvas.height=H*D;ctx.setTransform(D,0,0,D,0,0)}
window.addEventListener('resize',resize);resize();
function mix(a,b,t){return a+(b-a)*t}
function shade(hex,k){let n=parseInt(hex.slice(1),16);return 'rgb('+[n>>16&255,n>>8&255,n&255].map(v=>Math.max(0,Math.min(255,v*k|0))).join(',')+')'}
let camera;
function prepare(g){let h=Math.max(3.6,g.level*.202),dist=Math.max(7, h*1.65)/zoom;camera={target:h*.48,pos:[Math.sin(angle)*dist,h*.48+dist*pitch,Math.cos(angle)*dist],f:Math.min(W*.95,H*.78)*1.24,cy:H*(mode==='game'?.43:.48)}}
function project(v){const [x,y,z]=v, [cx,cy,cz]=camera.pos, dx=x-cx,dy=y-cy,dz=z-cz, c=Math.cos(angle),s=Math.sin(angle),p=Math.atan(pitch), cp=Math.cos(p),sp=Math.sin(p);
 const rx=dx*c-dz*s, rz=-dx*s-dz*c, depth=rz*cp-dy*sp, ry=dy*cp+rz*sp;
 return {x:W/2+rx*camera.f/depth,y:camera.cy-ry*camera.f/depth,d:depth};
}
function poly(points,color,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.65;ctx.stroke()}}
function cube(x,y,z,w,h,d,rot,col,id){
 const vs=[],q=Array.isArray(rot)?rot:[0,Math.sin(rot/2),0,Math.cos(rot/2)];
 for(const [a,b,e] of [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]]){
   const [xx,yy,zz]=rotation(q,a*w/2,b*h/2,e*d/2);vs.push(project([x+xx,y+yy,z+zz]));
 }
 const defs=[[[0,1,2,3],.52],[[4,7,6,5],1.13],[[0,4,5,1],.7],[[1,5,6,2],.86],[[2,6,7,3],1.02],[[3,7,4,0],.79]];
 for(const [idx,k] of defs){const p=idx.map(i=>vs[i]);if(p.some(v=>v.d<.1))continue;let a=(p[1].x-p[0].x)*(p[2].y-p[0].y)-(p[1].y-p[0].y)*(p[2].x-p[0].x);if(a>=0)continue;faces.push({p,z:p.reduce((s,x)=>s+x.d,0)/4,col:shade(col,k),id,wood:id!==null})}
}
function background(){let gr=ctx.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#192d2a');gr.addColorStop(.62,'#3e5146');gr.addColorStop(1,'#18211e');ctx.fillStyle=gr;ctx.fillRect(0,0,W,H);let g=ctx.createRadialGradient(W*.44,H*.28,10,W*.5,H*.5,W*.8);g.addColorStop(0,'#d4bc7d22');g.addColorStop(1,'#00000055');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
function draw(now){
 last=now;let g=game||demo;prepare(g);background();faces=[];
 cube(0,-.18,0,4.4,.32,4.4,0,'#79533a',null);
 for(const x of [-1.9,1.9])for(const z of [-1.9,1.9])cube(x,-.95,z,.23,1.4,.23,0,'#563a2b',null);
 let f0=g.poses,f1=g.poses,t=0;
 if(mode==='game'&&animating()){
   const a=animation,at=(now-animStart)/a.step,i=Math.max(0,Math.min(a.frames.length-2,Math.floor(at)));
   f0=a.frames[i];f1=a.frames[i+1];t=Math.max(0,Math.min(1,at-i));
 }else if(wasAnimating){wasAnimating=false;update();if(!session)bots();}
 for(const b of g.blocks){
   const p=f0[b.id],n=f1[b.id];let v=p.map((x,i)=>mix(x,n[i]*(i>=3&&p.slice(3).reduce((a,z,j)=>a+z*n[j+3],0)<0?-1:1),t));
   const len=Math.hypot(...v.slice(3))||1,q=v.slice(3).map(x=>x/len);
   cube(v[0],v[1],v[2],.326,.2,1.02,q,(selected===b.id||g.held===b.id)&&g.loser===null?'#ffe055':palette[(b.id*7)%5],b.id);
 }
 faces.sort((a,b)=>b.z-a.z);
 for(const f of faces){poly(f.p,f.col,f.wood?'#543b2588':'#38291f70');if(f.wood){ctx.save();ctx.beginPath();f.p.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();ctx.strokeStyle='#4e2e1718';ctx.lineWidth=.65;for(let j=1;j<5;j++){const t=j/5;ctx.beginPath();ctx.moveTo(mix(f.p[0].x,f.p[3].x,t),mix(f.p[0].y,f.p[3].y,t));ctx.lineTo(mix(f.p[1].x,f.p[2].x,t),mix(f.p[1].y,f.p[2].y,t));ctx.stroke()}ctx.restore()}}
 requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
function inside(p,poly){let ok=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)ok=!ok}return ok}
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,dist:0}});
canvas.addEventListener('pointermove',e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.dist+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;angle-=dx*.009;pitch=Math.max(.12,Math.min(.75,pitch+dy*.002))});
canvas.addEventListener('pointerup',e=>{if(drag&&drag.dist<10&&mode==='game'&&!animating()&&ours()&&game.held===null&&game.loser===null){for(const f of faces.slice().reverse())if(f.id!==null&&inside({x:e.clientX,y:e.clientY},f.p)){if(Game.legal(game,f.id))selected=f.id;break}update()}drag=null});
canvas.addEventListener('pointercancel',()=>drag=null);
function ours(){return game&&game.players[game.turn]===(session?session.me:'sen')}
function name(id){return session?(room?.players.find(p=>p.id===id)?.name||'Oyuncu'):(id==='sen'?'Sen':'Bot '+id.slice(-1))}
function screen(s){mode=s;$('menu').hidden=s!=='menu';$('lobby').hidden=s!=='lobby';$('hud').hidden=s!=='game';$('back').hidden=s==='menu';update()}
function update(){
 if(mode==='lobby'&&room){$('roomCode').textContent=room.code;$('people').textContent=room.players.map(p=>p.name+(p.id===room.host?' (Oda sahibi)':'')).join(' · ');$('start').hidden=room.host!==session.me;$('start').disabled=pending||room.players.length<2;$('waiting').textContent=room.players.length<2?'Arkadaşın katılınca başlayabilirsiniz.':room.host===session.me?'Hazırsanız başlat!':'Oda sahibi bekleniyor.'}
 if(mode!=='game'||!game)return;
 if(!ours()||game.held!==null||game.loser!==null)selected=null;
 const locked=!!animating();
 $('turn').textContent=locked?'Kule dengeleniyor…':game.loser!==null?name(game.loser)+' — ENAYİ DÜŞÜRDÜ! 😂':(ours()?'Sıra sende':name(game.players[game.turn])+' oynuyor')+' · Hamle '+game.moves;
 $('hint').textContent=locked?'Fizik hesaplanıyor · Hamle tamamlanana kadar bekle':game.loser!==null?'Kule devrildi!':game.held!==null?'Bloğu kulenin üstüne bırak.':selected!==null?'Blok seçildi. Çek tuşuna bas.':'Kamerayı çevirmek için kaydır · Blok seçmek için dokun';
 $('pull').disabled=pending||locked||!ours()||game.held!==null||selected===null||game.loser!==null;
 $('place').disabled=pending||locked||!ours()||game.held===null||game.loser!==null;
 $('again').hidden=locked||game.loser===null||(session&&room.host!==session.me);
}
async function api(op,data={}){const res=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...session,...data})});const out=await res.json();if(!res.ok)throw Error(out.error);return out}
function accept(r){if(r.unchanged)return;if(!session||r.code!==session.code)return;if(room&&r.version<room.version)return;room=r;if(r.closed){exit(false);$('error').textContent='Oda kapandı.';return}if(r.game){if(mode!=='game'||(game?.loser!==null&&r.game.loser===null)){visual.clear();fallAt=0;selected=null}const changed=!game||r.game.revision!==game.revision||mode!=='game';game=r.game;if(changed)beginAnimation();screen('game')}else screen('lobby')}
async function connect(op){if(pending)return;pending=true;$('error').textContent='Bağlanıyor…';try{const r=await api(op,{name:$('name').value,code:$('code').value});session={code:r.code,me:r.me,token:r.token};room=null;accept(r);$('error').textContent=''}catch(e){$('error').textContent=e.message}finally{pending=false;update()}}
async function remote(op,data){if(pending)return;pending=true;update();try{accept(await api(op,data))}catch(e){if(mode==='lobby')$('lobbyError').textContent=e.message;else setTimeout(()=>{$('hint').textContent=e.message},0)}finally{pending=false;update()}}
let polling=false,failures=0;
setInterval(async()=>{if(!session||pending||polling)return;polling=true;const s=session;try{const r=await api('state',{version:room?.version});if(s===session){failures=0;accept(r)}}catch(e){if(s===session&&++failures>=4){exit(false);$('error').textContent='Sunucu bağlantısı kesildi. Tekrar katılın.'}}finally{polling=false}},650);
async function solo(){
 if(pending)return;
 if(!physicsReady){
  pending=true;$('solo').disabled=true;$('error').textContent='Fizik motoru yükleniyor…';
  try{physicsReady=import('/rapier.mjs').then(async m=>{await m.default.init();Game.usePhysics(m.default)});await physicsReady;}
  catch(e){physicsReady=null;$('error').textContent='Fizik motoru yüklenemedi. Tekrar dene.';pending=false;$('solo').disabled=false;return}
  pending=false;$('solo').disabled=false;$('error').textContent='';
 }
 session=null;room=null;game=Game.fresh(['sen','bot1','bot2','bot3']);seq++;clearTimeout(botTimer);selected=null;animation=null;wasAnimating=false;screen('game')
}
function bots(){clearTimeout(botTimer);if(mode!=='game'||session||!game||game.loser!==null||ours()||animating())return;let token=seq;
 botTimer=setTimeout(()=>{if(token!==seq||!game||animating())return;const p=game.players[game.turn];let success=false;
 if(game.held!==null)success=Game.move(game,p,'place');else{const valid=game.blocks.filter(b=>Game.legal(game,b.id));valid.sort((a,b)=>Game.risk(game,a)-Game.risk(game,b));const pool=valid.slice(0,Math.max(1,Math.floor(valid.length/3)));if(pool.length)success=Game.move(game,p,'pull',pool[Math.floor(Math.random()*pool.length)].id);else game.loser=p}
 if(success)beginAnimation();update();if(!success)bots();
 },Math.max(450,game.readyAt-Date.now()+100))
}
function act(action){let id=selected;if(!ours()||pending||animating())return;if(session)remote('move',{action,id});else{pending=true;update();setTimeout(()=>{if(!game||mode!=='game'){pending=false;return}try{if(Game.move(game,'sen',action,id))beginAnimation()}finally{pending=false;update();bots()}},30)}}
function exit(notify=true){if(session&&notify)api('leave').catch(()=>{});session=null;room=null;game=null;seq++;clearTimeout(botTimer);selected=null;animation=null;wasAnimating=false;fallAt=0;visual.clear();screen('menu')}
$('solo').onclick=solo;$('create').onclick=()=>connect('create');$('join').onclick=()=>connect('join');$('start').onclick=()=>remote('start');$('pull').onclick=()=>act('pull');$('place').onclick=()=>act('place');$('back').onclick=()=>exit();$('again').onclick=()=>session?remote('restart'):solo();$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(room.code);$('copy').textContent='Kopyalandı!'}catch(e){$('copy').textContent=room.code}setTimeout(()=>$('copy').textContent='Kodu kopyala',2000)};
screen('menu');
