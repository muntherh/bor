// Run from BOR-Free: node ../BOR-Audit/check.mjs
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
const proc=spawn(process.execPath,['studio.mjs'],{env:{...process.env,PORT:'8164'},stdio:['ignore','pipe','inherit']});
try{
 await once(proc.stdout,'data');
 const url='http://127.0.0.1:8164';
 for(const p of ['/?skip','/?world','/?duel','/vr','/src/main.js','/src/art.js','/three/three.module.js']){
 const response=await fetch(url+p);assert.equal(response.status,200);const s=await response.text();if(p==='/vr')assert.ok(s.includes('window.LEAF_VR=1'))}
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
