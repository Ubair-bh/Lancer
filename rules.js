const files='abcdefghij',side=p=>!p||p==='.'?0:p===p.toUpperCase()?1:-1,
nameOf=i=>files[i%10]+(8-Math.floor(i/10)),color=t=>t===1?'White':'Black',
piece=(p,t)=>t===1?p:p.toLowerCase()
function fresh(){
 return {b:[...'rlnbqkbnlrpppppppppp' + '.'.repeat(40)+'PPPPPPPPPPRLNBQKBNLR'],t:1,rights:[0,9,70,79],ep:-1,h:[],taken:[],quiet:0,seen:[],last:[]}
}
function targets(g,i,attack=false){
 const b=g.b,t=side(b[i]),p=b[i].toUpperCase(),x=i%10,y=Math.floor(i/10),a=[]
 function ray(dx,dy,n=1){
  for(let k=1;k<=n;k++){
   let u=x+k*dx,v=y+k*dy,j=v*10+u
   if(u<0||u>9||v<0||v>7)break
   if(side(b[j])!==t)a.push(j)
   if(side(b[j]))break
  }
 }
 if(p==='P'){
  let j=i-10*t
  if(!attack&&b[j]==='.'){a.push(j);if(y===(t===1?6:1)&&b[j-10*t]==='.')a.push(j-10*t)}
  for(let d of [-1,1])if(x+d>=0&&x+d<10&&(attack||side(b[j+d])===-t||j+d===g.ep))a.push(j+d)
 }
 for(let d of [-1,1]){
  if('RQK'.includes(p)){ray(d,0,p==='K'?1:9);ray(0,d,p==='K'?1:9)}
  if(p==='L'){ray(2*d,0);ray(0,2*d)}
  for(let e of [-1,1]){
   if('BQKL'.includes(p))ray(d,e,'KL'.includes(p)?1:9)
   if(p==='N'){ray(d,2*e);ray(2*d,e)}
  }
 }
 if(p==='K'&&!attack&&!check(g,t))for(let r of g.rights){
  if(Math.floor(r/10)!==y||b[r]!==piece('R',t))continue
  let d=Math.sign(r-i)
  if(b.slice(Math.min(i,r)+1,Math.max(i,r)).every(v=>v==='.')&&!check(apply(g,i,i+d),t))a.push(i+2*d)
 }
 return a
}
function check(g,t){
 const k=g.b.indexOf(piece('K',t))
 return g.b.some((v,i)=>side(v)===-t&&targets(g,i,true).includes(k))
}
function apply(g,i,j,q='Q'){
 let b=g.b.slice(),t=g.t,p=b[i].toUpperCase(),pawn=p==='P',king=p==='K',capture=b[j]!=='.'||(pawn&&j===g.ep)
 if(pawn&&j===g.ep)b[j+10*t]='.'
 if(king&&Math.abs(i-j)===2){
  let d=Math.sign(j-i),r=i+(d>0?4:-5)
  b[j-d]=b[r];b[r]='.'
 }
 b[j]=pawn&&(j<10||j>=70)?piece(q,t):b[i];b[i]='.'
 return {...g,b,t:-t,last:[i,j],quiet:pawn||capture?0:g.quiet+1,ep:pawn&&Math.abs(j-i)===20?(i+j)/2:-1,
 rights:g.rights.filter(r=>r!==i&&r!==j&&!(king&&Math.floor(r/10)===Math.floor(i/10)))}
}
function legal(g,i){
 return !g.end&&Number.isInteger(i)&&side(g.b[i])===g.t?targets(g,i).filter(j=>!check(apply(g,i,j),g.t)):[]
}
function key(g){
 let ep=g.ep>=0&&g.b.some((p,i)=>p===piece('P',g.t)&&legal(g,i).includes(g.ep))?g.ep:-1
 return g.b.join('')+'/'+g.t+'/'+g.rights+'/'+ep
}
function play(g,i,j,q='Q'){
 if(!legal(g,i).includes(j)||![...'QRBNL'].includes(q))throw Error('Illegal move')
 let n=apply(g,i,j,q),c=check(n,n.t),p=g.b[i].toUpperCase()
 const captured=g.b[j]!=='.'?g.b[j]:p==='P'&&j===g.ep?g.b[j+10*g.t]:null
 if(captured)n.taken=[...g.taken,captured]
 n.seen=[...g.seen,key(g)]
 if(!n.b.some((_,k)=>legal(n,k).length))n.end=c?color(g.t)+' wins · Checkmate':'Draw · Stalemate'
 else if(n.quiet>=100||n.b.filter(v=>v!=='.').length===2||n.seen.filter(v=>v===key(n)).length>=2)n.end='Draw'
 n.h=[...g.h,(p==='P'?'':p)+nameOf(i)+(g.b[j]!=='.'||p==='P'&&j===g.ep?'×':'–')+nameOf(j)+(p!==n.b[j].toUpperCase()?'='+q:'')+(c?n.end?'#':'+':'')]
 return n
}
if(typeof module!=='undefined')module.exports={fresh,play,legal,check}
