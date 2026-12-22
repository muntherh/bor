// One long-running Node process. The simulation owns all timers and health.
import {movie} from './video-range.mjs'
import http from 'node:http'
import {randomBytes} from 'node:crypto'
import {createReadStream,statSync,readFileSync} from 'node:fs'
import {resolve,extname,sep} from 'node:path'
const rooms=new Map(),base=resolve('game'),port=Number(process.env.PORT||8080)
function act(r,t){
 if(r.end||!r.p[1]||t<r.start)return
 let p=r.p
 if(p.some(x=>t-x.seen>15000)){r.end='lost';return}
 for(let [i,a] of p.entries()){
  if(t-a.seen>500){a.axis=0;a.guard=false}
  a.x=Math.min(6,Math.max(-6,a.x+a.axis*(a.guard?.042:.116)))
 }
 if(p[1].x-p[0].x<.95){let c=Math.max(-5.5,Math.min(5.5,(p[0].x+p[1].x)/2));p[0].x=c-.48;p[1].x=c+.48}
 for(let [i,a] of p.entries()){
  if(!a.impact||a.impact>t)continue
  a.impact=0
  let b=p[1-i],power=a.move===2
  if(Math.abs(a.x-b.x)>(power?(a.id==='deku'?4.6:5.2):(a.id==='deku'?1.9:2.2)))continue
  b.hp=Math.max(0,b.hp-(b.guard?(power?6:1):power?(a.id==='deku'?27:23):(a.id==='deku'?12:10)))
  b.hit=t;b.x=Math.min(6,Math.max(-6,b.x+(i?-1:1)*(b.guard?.1:power?1.2:.35)))
 }
 if(p.some(a=>!a.hp)||t-r.start>90000)r.end=p[0].hp===p[1].hp?'draw':p[0].hp>p[1].hp?'left':'right'
}
setInterval(()=>{let t=Date.now();for(let [k,r] of rooms)if(t-r.last>120000)rooms.delete(k);else act(r,t)},25)
async function api(req,res){
 const reply=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return reply({},405)
 let body=''
 for await(let b of req){body+=b;if(body.length>1024)return reply({},413)}
 let {code,token,id,axis,guard,move}=JSON.parse(body),t=Date.now()
 if(req.url==='/api/join'){
  if(!['boruto','deku'].includes(id))return reply({error:'اختر مقاتلاً'},400)
  if(!code){
   if(rooms.size>=80)return reply({error:'الخادم ممتلئ'},429)
   do{code=randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code))
   rooms.set(code,{p:[],last:t,start:0})
  }
  let r=rooms.get(code)
  if(!r||r.p.length===2||t-r.p[0]?.seen>15000)return reply({error:'الغرفة غير متاحة'},409)
  if(r.p[0]?.id===id)return reply({error:'هذا البطل محجوز، اختر المقاتل الثاني'},409)
  token=randomBytes(24).toString('hex')
  r.p.push({id,token,x:r.p.length?3:-3,hp:100,axis:0,seen:t,hit:0,attack:0,cd:0,guard:false})
  if(r.p.length===2)r.start=t+3000
  return reply({token,code,side:r.p.length-1})
 }
 let r=rooms.get(code),a=r?.p.find(p=>p.token===token)
 if(!a)return reply({error:'انتهت الغرفة'},404)
 a.seen=r.last=t
 if(r.start&&t>=r.start&&!r.end){
  a.axis=axis===1||axis===-1?axis:0;a.guard=guard===true&&t-a.attack>420
  if(!a.guard&&t-a.attack>550&&(move===1||move===2&&t>=a.cd)){
   a.attack=t;a.move=move;a.impact=t+(move===2?305:166);if(move===2)a.cd=t+4500
  }
 }
 reply({t,start:r.start,end:r.end,p:r.p.map(({token,seen,impact,...p})=>p)})
}
http.createServer(async(req,res)=>{
 try{
 if(req.url==='/api/join'||req.url==='/api/input')return await api(req,res)
 let path=new URL(req.url,'http://localhost').pathname
 let f=resolve(base,'.'+(path==='/'?'/index.html':path==='/vr'?'/index.html':path))
 if(!f.startsWith(base+sep)||!statSync(f).isFile())throw Error()
 if(extname(f)==='.mp4')return movie(req,res,f)
 res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.html':'text/html; charset=utf-8','.png':'image/png','.glb':'model/gltf-binary','.mp4':'video/mp4','.wasm':'application/wasm'})[extname(f)]||'application/octet-stream'})
 if(path==='/vr')return res.end(readFileSync(f,'utf8').replace('<head>','<head><script>window.LEAF_VR=1</script>'))
 createReadStream(f).on('error',()=>res.destroy()).pipe(res)
 }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>{console.log('http://127.0.0.1:'+port); if(process.argv.includes('--open') && process.platform==='win32')import('node:child_process').then(({spawn})=>spawn('explorer.exe',['http://127.0.0.1:'+port+'/']))})
