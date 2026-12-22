// Run from BOR-Free: npm test
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as wait} from 'node:timers/promises';
const src=readFileSync('game/src/quality.js','utf8');
const {initQuality}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
globalThis.window={devicePixelRatio:1};globalThis.document={hidden:false};
globalThis.localStorage={getItem:()=>null,setItem(){}};
function simulate(dt,vr=false){
const q=initQuality({renderer:{setPixelRatio(){}},scene:{traverse(){}},composer:{},resize(){},toast(){},$:()=>null});
for(let i=0;i<Math.ceil(10/dt);i++)q.frame(dt,vr);
return q.level}
assert.equal(simulate(1/60),0);assert.equal(simulate(1/30),2);assert.equal(simulate(1/30,true),0);
console.log('Quality levels at 60,30,VR30,300ms intervals:',[1/60,1/30,1/30,.3].map((dt,i)=>simulate(dt,i===2)));
assert.equal(simulate(.3),2);
const q=initQuality({renderer:{setPixelRatio(){}},scene:{traverse(){}},composer:{},resize(){},toast(){},$:()=>null})
for(let i=0;i<120;i++)q.frame(1/60,false)
q.frame(.8,false);q.frame(.016,false);assert.equal(q.level,0)
for(const why of ['inactive','xr','hidden','manual']){
 for(let j=0;j<5;j++)q.frame(.3,false)
 assert.equal(q.level,0)
 if(why==='manual')q.mode='high'
 document.hidden=why==='hidden';q.frame(.3,why==='xr',why!=='inactive')
 document.hidden=false;q.mode='auto';assert.equal(q.slowRun,0);assert.equal(q.level,0)
}
for(let j=0;j<6;j++)q.frame(.3,false)
assert.equal(q.level,1);assert.equal(q.downs,1)
// العالم المفتوح: اليوم يدور بدون قفزات، والمهام تبدأ وتخلص صح
const W=await import('data:text/javascript;base64,'+readFileSync('game/src/worldlogic.js').toString('base64'));
for(let i=0;i<2000;i++){const a=W.dayState(i/2000),b=W.dayState((i+1)/2000);assert(Math.abs(a.hemi-b.hemi)<.03&&Math.abs(a.power-b.power)<.12&&Math.abs(a.night-b.night)<.04,'jump at '+i/2000);assert(a.sun[1]>8)}
assert.equal(W.dayState(.5).key,0xffb066);assert(W.isNight(.75)&&!W.isNight(.5));
assert.deepEqual([.02,.25,.5,.75].map(W.phaseOf),[0,1,2,3]);
for(const [id,q] of Object.entries(W.QUESTS)){
 const s=W.startQuest(id);
 if(q.time){assert.equal(W.targets(s).length,1);assert.equal(W.reach(s,1),null);W.reach(s,0);assert.equal(s.left,q.time);assert(W.countdown(s,q.time+1));assert.deepEqual(s.got,[])}
 q.at.forEach((_,i)=>assert.equal(W.reach(s,i),i===q.at.length-1?'done':'step'));
 if(!q.roof&&!q.lamps)for(const [x,z] of q.at)assert(W.roadDistance(x,z)<26,id+' far from road');
}
for(const g of W.GATES)assert(W.roadDistance(g[0],g[1])<.6);
console.log('Open world: day cycle, five quests and gates OK');
// أهل القرية: محاكاة عشر دقائق، ما أحد يدخل في أحد ولا يطلع عن مساره
const K=await import('data:text/javascript;base64,'+readFileSync('game/src/folklogic.js').toString('base64'));
{const all=K.makeFolk(),far={x:9999,z:9999},start=all.map(p=>p.s);let tight=9;
for(let i=0;i<12000;i++){for(const p of all)K.stepFolk(p,all,.05,i*.05,far);if(i%20===0)for(const p of all)for(const o of all)if(o.id>p.id&&o.route&&o.route===p.route)tight=Math.min(tight,Math.hypot(p.x-o.x,p.z-o.z))}
assert(tight>.6,'villagers overlap '+tight);assert(all.every(p=>Number.isFinite(p.x+p.z+p.yaw+p.phase)));assert(all.filter(p=>p.loop).every((p,i)=>p.phase>50));
const w=all.find(p=>p.route==='market'&&p.type===0),me={x:w.x+Math.sin(w.yaw)*1.2,z:w.z+Math.cos(w.yaw)*1.2};for(let i=0;i<100;i++)K.stepFolk(w,all,.05,i*.05,me);
assert.equal(w.v,0);assert(Math.hypot(w.x-me.x,w.z-me.z)>.6,'walked into the player');
assert(!all.some(p=>p.type===4&&K.awake(p,.75)));assert(all.filter(p=>K.awake(p,.75)).length>=12);assert(all.every(p=>K.awake(p,.3)));
for(const p of all)for(const t of [.1,.3,.5,.8])for(const side of [{done:[],on:null},{done:['maple','rain','candle','rock','white'],on:null},{done:['rain'],on:{id:'rock'}}])for(let i=0;i<4;i++)assert(K.linesFor(p,t,side).every(l=>typeof l==='string'&&l.length>2));
console.log('Villagers:',all.length,'closest pair',tight.toFixed(2),'m, day/night and dialogue OK')}
// تخفيف النظارة: كل فهرس داخل حدود رؤوس المجسّم الأصلي، والعدد أقل
{const t=JSON.parse(readFileSync('game/lite/lite.json')),b=readFileSync('game/lite/lite.bin');let was=0,now=0;
for(const [n,lv] of Object.entries(t)){let g;try{g=readFileSync('game/leaf/'+n+'.glb')}catch{g=Buffer.from(JSON.parse(readFileSync('game/assets/'+n+'.json')).glb,'base64')}
const j=JSON.parse(g.toString('utf8',20,20+g.readUInt32LE(12)));
for(const h of lv)for(const [k,[at,len,big]] of Object.entries(h)){const [m,p]=k.split('_').map(Number),q=j.meshes[m].primitives[p],nv=j.accessors[q.attributes.POSITION].count,full=j.accessors[q.indices??q.attributes.POSITION].count;
assert.equal(len%3,0);assert.ok(len<=full&&at+len*(big?4:2)<=b.length,n+' '+k);for(let i=0;i<len;i++)assert.ok((big?b.readUInt32LE(at+i*4):b.readUInt16LE(at+i*2))<nv,n+' index');was+=full/3;now+=len/3}}
console.log('Headset models:',Math.round(was),'->',Math.round(now),'triangles, indices OK')}
const proc=spawn(process.execPath,['studio.mjs'],{env:{...process.env,PORT:'8164'},stdio:['ignore','pipe','inherit']});
try{
 await once(proc.stdout,'data');
 const url='http://127.0.0.1:8164';
 for(const p of ['/?skip','/?world','/?duel','/vr','/src/main.js','/src/art.js','/three/three.module.js']){
 const response=await fetch(url+p);assert.equal(response.status,200);const s=await response.text();if(p==='/vr')assert.ok(s.includes('window.LEAF_VR=1'))}
 const video=url+'/intro.mp4'
 const head=await fetch(video,{method:'HEAD'});assert.equal(head.status,200)
 const size=+head.headers.get('content-length');assert.ok(size>1000000)
 const home=await (await fetch(url)).text();assert.ok(home.includes('window.INTRO_FILM="intro.mp4"'))
 for(const [range,status,len] of [['bytes=0-31',206,32],['bytes=-8',206,8],['bytes='+size+'-',416,0]]){
 const r=await fetch(video,{headers:{Range:range}});assert.equal(r.status,status);assert.equal((await r.arrayBuffer()).byteLength,len)
 }
 console.log('PASS quality and video config/byte ranges')
 async function call(path,data,status=200){const res=await fetch(url+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});assert.equal(res.status,status);return res.json()}
 const a=await call('join',{id:'boruto'});await call('join',{id:'boruto',code:a.code},409);
 const b=await call('join',{id:'deku',code:a.code});assert.equal(b.side,1);
 const both=await call('input',a);assert.equal(both.p.length,2);
 await wait(3150);
 await call('input',{...a,axis:1});await call('input',{...b,axis:-1});await wait(380);
 await call('input',{...a,axis:1});await call('input',{...b,axis:-1});await wait(380);
 await call('input',{...a,move:1});await wait(300);const result=await call('input',b);
 assert.equal(result.p[1].hp,90);console.log('PASS HTTP, VR flag, join, duplicate rejection, movement, single hit',result.p.map(p=>p.hp));
}finally{proc.kill()}
