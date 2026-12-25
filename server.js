const {fresh,play}=require('./rules'),http=require('node:http'),fs=require('node:fs'),id=()=>require('node:crypto').randomBytes(16).toString('hex')
const rooms=new Map(),html=fs.readFileSync(__dirname+'/Lancer.html')
setInterval(()=>{for(let [k,r] of rooms)if(Date.now()-r.time>7200000)rooms.delete(k)},60000).unref()
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.method==='GET'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html)}
 res.setHeader('Content-Type','application/json')
 try{
 if(req.method!=='POST'||req.headers['content-type']!=='application/json')throw Error('Bad request')
 let body=''
 for await(let part of req){body+=part;if(body.length>2048)throw Error('Too large')}
 let {action,room,token,i,j,q,ply}=JSON.parse(body)
 if(typeof token!=='string'||!/^\w{32}$/.test(token))throw Error('Invalid session')
 if(action==='quick'||action==='invite'){
 room=action==='quick'&&[...rooms.keys()].find(k=>{let r=rooms.get(k);return r.open&&!r.black&&r.white!==token&&Date.now()-r.time<6000})
 if(!room){
 if(rooms.size>=3000)throw Error('Server busy')
 room=id();rooms.set(room,{white:token,open:action==='quick',g:fresh()})
 }}
 let r=rooms.get(room)
 if(!r)throw Error('Room expired')
 if(!r.black&&r.white!==token&&['join','quick'].includes(action))r.black=token
 let me=r.white===token?1:r.black===token?-1:0
 if(!me)throw Error('Room full')
 if(action==='cancel'&&!r.black){rooms.delete(room);return res.end('{}')}
 if(action==='move'||action==='resign'){
 if(!r.black||r.g.end||ply!==r.g.h.length)throw Error('Position changed')
 if(action==='resign')r.g.end=(me===1?'Black':'White')+' wins · Resignation'
 else{if(r.g.t!==me)throw Error('Wait for your turn');r.g=play(r.g,i,j,q)}
 }
 r.time=Date.now()
 res.end(JSON.stringify({room,me,ready:!!r.black,g:{...r.g,seen:undefined}}))
 }catch(e){res.end(JSON.stringify({error:e instanceof SyntaxError?'Bad request':e.message}))}
}).listen(process.env.PORT||3000,'0.0.0.0')
