const vm=require('node:vm'),assert=require('node:assert/strict'),{fresh,legal,play}=require('./rules')
const url='http://127.0.0.1:3210'
function client(script){
 const dom={},node=()=>({
  close(){},addEventListener(){},setAttribute(){},querySelectorAll(){return []},
  classList:{toggle(){},add(){},remove(){}}
 })
 const ctx=vm.createContext({
  document:{body:node(),documentElement:{style:{setProperty(){}}},getElementById:k=>dom[k]??=node(),addEventListener(){}},
  window:{addEventListener(){},matchMedia(){return {matches:true}}},
  location:{protocol:'http:',hash:''},localStorage:{getItem(){},setItem(){}},crypto:require('node:crypto').webcrypto,
  history:{replaceState(){}},AbortSignal,fetch:(_,opts)=>fetch(url,opts),setInterval(){},setTimeout(){},clearTimeout(){}
 })
 vm.runInContext(script,ctx)
 assert.equal(dom.board.innerHTML.match(/aria-label/g).length,80)
 return s=>vm.runInContext(s,ctx)
}
async function test(){
 const html=await (await fetch(url)).text(),script=html.split('<script>')[1].split('</script>')[0]
 assert(html.includes(require('fs').readFileSync('rules.js','utf8')))
 for(let mode of ['invite','quick']){
 let a=client(script),b=client(script)
 await a("sync('"+mode+"')")
 await b("room='"+a('room')+"';sync('"+(mode==='quick'?'quick':'join')+"')")
 await a("sync('poll')")
 assert.equal(a('room'),b('room'));assert.equal(b('me'),-1)
 await b("sync('move',{i:8,j:28})");assert.match(b("$('status').textContent"),/turn/)
 await a("choose(71);tap(51)");await b("sync('poll')")
 await b("choose(8);tap(28)");await a("sync('poll')")
 assert.equal(a('g.h.length'),2);assert.equal(a("g.b.join('')"),b("g.b.join('')"))
 await a("sync('join')");assert.equal(a('me'),1)
 await b("sync('resign')");await a("sync('poll')");assert.match(a('g.end'),/White wins/)
  await a("sync('rematch')");await b("sync('poll')")
  assert.equal(b('vote'),'received')
  await b("sync('rematch')");await a("sync('poll')")
  assert.equal(a('me'),-1);assert.equal(b('me'),1)
  assert.equal(a('round'),2);assert.equal(a('g.h.length'),0)
  await b("sync('move',{i:71,j:51,round:1})")
  assert.equal(b('g.h.length'),0)
  await b("choose(64);tap(44)");await a("sync('poll')")
  assert.equal(a('g.b[44]'),'P')
 }
 let g=fresh();assert.deepEqual(legal(g,71),[51])
 for(let [i,j] of [[64,44],[10,20],[44,34],[13,33],[34,23]])g=play(g,i,j)
 assert.equal(g.b[33],'.');assert.deepEqual(g.taken,['p'])
 g=fresh();for(let i of [76,77,78])g.b[i]='.'
 assert.equal(play(g,75,77).b[76],'R')
 g=fresh();g.b[10]='P';assert.equal(play(g,10,1,'L').b[1],'L')
 console.log('Tests passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
