import rules from './rules.js';
import { DurableObject } from 'cloudflare:workers';
const {fresh,play}=rules;
const controls={'0':[0,0],'1':[60,0],'3':[180,0],'32':[180,2],'5':[300,0],'10':[600,0],'15':[900,0],'1510':[900,10]};
function newClock(tc){const [s,inc]=controls[tc]||controls['10'];return {tc,w:s*1000,b:s*1000,inc:inc*1000,at:0}}
function remaining(c,t,now=Date.now()){return Math.max(0,c[t===1?'w':'b']-(c.at?Math.max(0,now-c.at):0))}
function settle(c,t,now=Date.now()){if(c.tc==='0'||!c.at)return false;const k=t===1?'w':'b';c[k]=remaining(c,t,now);c.at=now;return c[k]<=0}
function flag(t){return (t===1?'Black':'White')+' wins · Timeout'}

function handle(rooms,{action,room,token,i,j,q,ply,round=1,tc='10'}){
 tc=Object.hasOwn(controls,tc)?String(tc):'10';
 if(typeof token!=='string'||!/^\w{32}$/.test(token))throw Error('Invalid session')
 if(action==='quick'||action==='invite'){
  room=action==='quick'&&[...rooms.keys()].find(k=>{
   const r=rooms.get(k)
   return r.open&&(r.clock?.tc||'0')===tc&&!r.black&&r.white!==token&&Date.now()-r.time<6000
  })
  if(!room){
   if(rooms.size>=3000)throw Error('Server busy')
   room=crypto.randomUUID().replaceAll('-','')
   rooms.set(room,{white:token,open:action==='quick',g:fresh(),round:1,clock:newClock(tc)})
  }
 }
 const r=rooms.get(room)
 if(!r)throw Error('Room expired')
 if(!r.black&&r.white!==token&&['join','quick'].includes(action))r.black=token
 let me=r.white===token?1:r.black===token?-1:0
 if(!me)throw Error('Room full')
 if(action==='cancel'&&!r.black){rooms.delete(room);return {}}
 if(!r.clock)r.clock=newClock('0');
 const now=Date.now();
 if(r.black&&!r.g.end&&r.clock.tc!=='0'){
  if(!r.clock.at)r.clock.at=now;
  if(settle(r.clock,r.g.t,now)){r.g.end=flag(r.g.t);r.clock.at=0;}
 }
 if((action==='move'||action==='resign')&&!r.g.end){
  if(!r.black||r.g.end||ply!==r.g.h.length||round!==r.round)throw Error('Position changed')
  if(action==='resign')r.g.end=(me===1?'Black':'White')+' wins · Resignation'
  else{
   if(r.g.t!==me)throw Error('Wait for your turn')
   r.g=play(r.g,i,j,q);if(r.clock.tc!=='0')r.clock[me===1?'w':'b']+=r.clock.inc
  }
 }
 // Both players must opt in. Keep the invite URL and exchange sides.
 if(r.g.end&&round===r.round){
  if(action==='withdraw'&&r.ask===token)delete r.ask
  if(action==='rematch'){
   if(r.ask&&r.ask!==token){
    const w=r.white
    r.white=r.black;r.black=w
    me=-me;r.round++;r.g=fresh();r.clock=newClock(r.clock.tc);if(r.clock.tc!=='0')r.clock.at=Date.now();delete r.ask
   }else r.ask=token
  }
 }
 r.time=Date.now()
 const vote=r.ask?(r.ask===token?'sent':'received'):''
 if(r.g.end)r.clock.at=0;
 return {clock:r.clock,serverNow:Date.now(),room,me,ready:!!r.black,round:r.round,vote,g:{...r.g,seen:undefined}}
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
