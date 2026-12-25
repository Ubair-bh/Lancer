const {fresh,play}=require('./rules')
const http=require('node:http'),fs=require('node:fs')
const id=()=>require('node:crypto').randomBytes(16).toString('hex')
const rooms=new Map()
const html=fs.readFileSync(__dirname+'/Lancer.html')
const font=fs.readFileSync(__dirname+'/assets/dm-sans.woff2')
setInterval(()=>{
 for(let [k,r] of rooms)if(Date.now()-r.time>7200000)rooms.delete(k)
},60000).unref()

function handle({action,room,token,i,j,q,ply,round=1}){
 if(typeof token!=='string'||!/^\w{32}$/.test(token))throw Error('Invalid session')
 if(action==='quick'||action==='invite'){
  room=action==='quick'&&[...rooms.keys()].find(k=>{
   const r=rooms.get(k)
   return r.open&&!r.black&&r.white!==token&&Date.now()-r.time<6000
  })
  if(!room){
   if(rooms.size>=3000)throw Error('Server busy')
   room=id()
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

http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 if((req.method==='GET'||req.method==='HEAD')&&req.url==='/assets/dm-sans.woff2'){
  res.writeHead(200,{'Content-Type':'font/woff2','Cache-Control':'public, max-age=604800'})
  return res.end(font)
 }
 res.setHeader('Cache-Control','no-store')
 if(req.method==='GET'||req.method==='HEAD'){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return res.end(html)
 }
 res.setHeader('Content-Type','application/json')
 try{
  if(req.method!=='POST'||req.headers['content-type']!=='application/json')throw Error('Bad request')
  let body=''
  for await(let part of req){body+=part;if(body.length>2048)throw Error('Too large')}
  res.end(JSON.stringify(handle(JSON.parse(body))))
 }catch(e){res.end(JSON.stringify({error:e instanceof SyntaxError?'Bad request':e.message}))}
}).listen(process.env.PORT||3000,'0.0.0.0')
