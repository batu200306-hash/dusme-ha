const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const Game=require('./game.js'), RAPIER=require('@dimforge/rapier3d-compat');
const physicsPath=path.join(__dirname,'node_modules','@dimforge','rapier3d-compat','dist','rapier.mjs');
const rooms=new Map(), alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const key=()=>crypto.randomBytes(24).toString('hex');
const code=()=>Array.from({length:6},()=>alphabet[crypto.randomInt(alphabet.length)]).join('');
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
const fail=(res,msg,status=400)=>json(res,status,{error:msg});
const snapshot=(room,id)=>({code:room.code,me:id,host:room.host,players:room.people.map(p=>({id:p.id,name:p.name})),game:room.game,version:room.version,closed:room.closed||false});
async function body(req){let s='';for await(const c of req){s+=c;if(s.length>4096)throw Error('İstek çok büyük')}return JSON.parse(s||'{}')}
const server=http.createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/health')return json(res,200,{ok:true});
 if(url.pathname.startsWith('/api/')){
  if(req.method!=='POST')return fail(res,'POST gerekli',405);
  const d=await body(req),op=url.pathname.slice(5);
  if(op==='create'||op==='join'){
   let room;
   if(op==='create'){
    if(rooms.size>=100)return fail(res,'Sunucu dolu',503);
    let c;do{c=code()}while(rooms.has(c));
    room={code:c,people:[],game:null,version:0,updated:Date.now()};rooms.set(c,room);
   }else{
    room=rooms.get(String(d.code||'').trim().toUpperCase());
    if(!room||room.closed)return fail(res,'Oda bulunamadı',404);
    if(room.game||room.people.length>=4)return fail(res,'Oyun başladı veya oda dolu');
   }
   const p={id:crypto.randomUUID(),token:key(),name:String(d.name||'Oyuncu').trim().slice(0,18)||'Oyuncu',seen:Date.now()};
   room.people.push(p);if(!room.host)room.host=p.id;room.version++;room.updated=Date.now();
   return json(res,200,{...snapshot(room,p.id),token:p.token});
  }
  const room=rooms.get(String(d.code||'').toUpperCase());
  const p=room?.people.find(x=>x.token===d.token);
  if(!p)return fail(res,'Oturum bulunamadı',404);
  p.seen=Date.now();room.updated=Date.now();
  if(op==='state')return json(res,200,d.version===room.version?{unchanged:true,version:room.version}:snapshot(room,p.id));
  if(room.closed)return fail(res,'Oda kapandı');
  if(op==='start'){
   if(room.host!==p.id||room.people.length<2||room.game)return fail(res,'En az iki oyuncu ve oda sahibi gerekli');
   room.game=Game.fresh(room.people.map(x=>x.id));
  }else if(op==='move'){
   if(!room.game||!Game.move(room.game,p.id,d.action,d.id))return fail(res,'Bu hamle yapılamaz');
  }else if(op==='restart'){
   if(room.host!==p.id||!room.game||room.game.loser===null||Date.now()<room.game.readyAt)return fail(res,'Yalnızca oda sahibi yeniden başlatabilir');
   room.game=Game.fresh(room.people.map(x=>x.id));
  }else if(op==='leave'){
   if(room.game||room.host===p.id)room.closed=true;else room.people=room.people.filter(x=>x!==p);
  }else return fail(res,'İşlem bulunamadı',404);
  room.version++;return json(res,200,snapshot(room,p.id));
 }
 if(url.pathname==='/rapier.mjs'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'public, max-age=86400'});return fs.createReadStream(physicsPath).pipe(res)}
 const files={'/':'index.html','/index.html':'index.html','/game.js':'game.js','/client.js':'client.js','/style.css':'style.css'};
 const file=files[url.pathname];if(!file)return fail(res,'Bulunamadı',404);
 const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}[path.extname(file)];
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});fs.createReadStream(path.join(__dirname,file)).pipe(res);
 }catch(e){fail(res,'Geçersiz istek')}
});
setInterval(()=>{const now=Date.now();for(const [c,r] of rooms){if(now-r.updated>1200000)rooms.delete(c);else if(r.game&&r.people.some(p=>now-p.seen>90000)){r.closed=true;r.version++}}},15000).unref();
RAPIER.init().then(()=>{Game.usePhysics(RAPIER);server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Düşme Ha! fizik hazır'));}).catch(e=>{console.error(e);process.exit(1)});
