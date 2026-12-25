import rules from './rules.js';
import { DurableObject } from 'cloudflare:workers';
const {fresh,play}=rules;
function handle(rooms,{action,room,token,i,j,q,ply,round=1}){
 if(typeof token!=='string'||!/^\w{32}$/.test(token))throw Error('Invalid session')
 if(action==='quick'||action==='invite'){
  room=action==='quick'&&[...rooms.keys()].find(k=>{
   const r=rooms.get(k)
   return r.open&&!r.black&&r.white!==token&&Date.now()-r.time<6000
  })
  if(!room){
   if(rooms.size>=3000)throw Error('Server busy')
   room=crypto.randomUUID().replaceAll('-','')
   rooms.set(room,{white:token,open:action==='quick',g:fresh(),round:1})
  }
 }
 const r=rooms.get(room)
 if(!r)throw Error('Room expired')
 if(!r.black&&r.white!==token&&['join','quick'].includes(action))r.black=token
 let me=r.white===token?1:r.black===token?-1:0
 if(!me)throw Error('Room full')
 if(action==='cancel'&&!r.black){rooms.delete(room);return {}}
 if(action==='move'||action==='resign'){
  if(!r.black||r.g.end||ply!==r.g.h.length||round!==r.round)throw Error('Position changed')
  if(action==='resign')r.g.end=(me===1?'Black':'White')+' wins · Resignation'
  else{
   if(r.g.t!==me)throw Error('Wait for your turn')
   r.g=play(r.g,i,j,q)
  }
 }
 // Both players must opt in. Keep the invite URL and exchange sides.
 if(r.g.end&&round===r.round){
  if(action==='withdraw'&&r.ask===token)delete r.ask
  if(action==='rematch'){
   if(r.ask&&r.ask!==token){
    const w=r.white
    r.white=r.black;r.black=w
    me=-me;r.round++;r.g=fresh();delete r.ask
   }else r.ask=token
  }
 }
 r.time=Date.now()
 const vote=r.ask?(r.ask===token?'sent':'received'):''
 return {room,me,ready:!!r.black,round:r.round,vote,g:{...r.g,seen:undefined}}
}


const json=(data)=>Response.json(data,{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
export class GameRooms extends DurableObject {
 async fetch(request) {
  try {
   const body=await request.text();
   if(body.length>2048)throw Error('Too large');
   const input=JSON.parse(body);
   return await this.ctx.blockConcurrencyWhile(async()=>{
    const rooms=new Map(await this.ctx.storage.list({prefix:'room:'}).then(m=>Array.from(m,([k,v])=>[k.slice(5),v])));
    const now=Date.now();
    for(const [k,r] of rooms)if(now-r.time>7200000){rooms.delete(k);await this.ctx.storage.delete('room:'+k);}
    const result=handle(rooms,input);
    if(result.room)await this.ctx.storage.put('room:'+result.room,rooms.get(result.room));
    else if(input.action==='cancel'&&input.room&&!rooms.has(input.room))await this.ctx.storage.delete('room:'+input.room);
    return json(result);
   });
  }catch(e){return json({error:e instanceof SyntaxError?'Bad request':e.message});}
 }
}
export default {async fetch(request,env){
 if(request.method==='POST'&&new URL(request.url).pathname==='/'){
  if(request.headers.get('content-type')!=='application/json')return json({error:'Bad request'});
  return env.GAME_ROOMS.get(env.GAME_ROOMS.idFromName('lancer')).fetch(request);
 }
 if(request.method==='GET'||request.method==='HEAD')return env.ASSETS.fetch(request);
 return json({error:'Bad request'});
}};
