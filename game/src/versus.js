// Two-client preview. The simulation stays on the Node server.
export async function versus({THREE,canvas,scene,camera,renderer,load,pose,frame}){
 document.body.replaceChildren(canvas)
 const box=document.createElement('div');document.body.append(box)
 box.innerHTML=`<style>
 #c{display:block!important;position:fixed;inset:0;width:100%;height:100%}
 #match{position:fixed;inset:0;color:#fff;font:700 16px Tahoma,sans-serif;pointer-events:none;text-align:center;direction:rtl}
 #match :is(a,button,input,select){pointer-events:auto;background:#142033;color:white;padding:12px;border:1px solid #8096a8;border-radius:10px;font:inherit;text-decoration:none;touch-action:none}
 #match button:active,#join{background:#14656d!important}
 #room{margin:4vh auto 0;max-width:min(90vw,430px);background:#0a1125ee;border-top:3px solid #74e4fd;padding:22px;border-radius:16px}
 #room input,#room select{width:95%;margin-bottom:10px}
 #bars{position:absolute;left:0;right:0;top:0;display:flex;justify-content:space-between;direction:ltr;margin:23px 7%}
 #bars progress{display:block;width:30vw;accent-color:#6aeecc}
 #bars div:first-child progress{accent-color:#6ccaff}
 #pad{position:absolute;bottom:6%;width:100%;direction:ltr}
 #netStatus{margin-top:72px;display:inline-block;padding:9px 18px;background:#06101de6;border-radius:10px}
 </style><main id="match"><a href="./" style="position:absolute;left:12px;top:80px">خروج</a>
 <div id="bars"><div><b></b><progress max="100"></progress></div><div><b></b><progress max="100"></progress></div></div>
 <span id="netStatus">تحميل المقاتلين…</span>
 <form id="room" hidden><h2>مواجهة خاصة ١ ضد ١</h2><select id="fighter"><option value="boruto">بوروتو</option><option value="deku">ديكو</option></select><input id="pin" dir="ltr" maxlength="6" placeholder="رمز الغرفة أو اتركه فارغًا لإنشاء غرفة"><button id="join">دخول النزال</button></form>
 <div id="pad" hidden><button data-key="KeyA">◀</button> <button data-key="KeyD">▶</button> <button data-key="KeyF">F صد</button> <button data-key="KeyJ">J ضربة</button> <button data-key="KeyK">K طاقة</button></div></main>`
 const $=id=>document.getElementById(id),status=$('netStatus'),form=$('room'),keys=new Set(),bars=[...box.querySelectorAll('#bars div')]
 let auth,state,move=0,shake=0
 function key(k,on){if(on){if(!keys.has(k)&&state?.start&&state.t>=state.start){if(k==='KeyJ')move=1;if(k==='KeyK')move=2}keys.add(k)}else keys.delete(k)}
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{e.stopImmediatePropagation();if(auth)key(e.code,type==='keydown')},true)
 window.addEventListener('blur',()=>{keys.clear();move=0})
 for(let b of box.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);key(b.dataset.key,true)}
  b.onlostpointercapture=()=>key(b.dataset.key,false)
 }
 const models=await load()
 status.textContent='اختر بطلًا مختلفًا عن خصمك';form.hidden=false
 async function post(k,data){
 const res=await fetch('/api/'+k,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(6000)})
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('شغّل خادم النزال باستخدام npm start')
 const o=await res.json();if(!res.ok)throw Error(o.error);return o
 }
 form.onsubmit=async e=>{e.preventDefault();$('join').disabled=true
 try{auth=await post('join',{id:$('fighter').value,code:$('pin').value.trim().toUpperCase()});form.hidden=true;poll()}catch(e){status.textContent=e.message;$('join').disabled=false}}
 async function poll(){
 let hit=move;move=0
 try{
 state=await post('input',{...auth,axis:Number(keys.has('KeyD'))-Number(keys.has('KeyA')),guard:keys.has('KeyF'),move:hit})
 const {start,t,p,end}=state
 $('pad').hidden=!start||!!end
 let cd=Math.ceil((p[auth.side].cd-t)/1000)
 status.textContent=end?end==='lost'?'انقطع اتصال أحد اللاعبين':end==='draw'?'تعادل':(end==='left'?0:1)===auth.side?'فزت بالنزال':'فاز الخصم':!start?'شارك الرمز مع خصمك  '+auth.code:t<start?'استعد  '+Math.ceil((start-t)/1000):Math.ceil((90000+start-t)/1000)+' ث   •   '+(cd>0?'الطاقة بعد '+cd:'الطاقة جاهزة')
 p.forEach((a,i)=>{bars[i].firstChild.textContent=(i===auth.side?'أنت • ':'')+models[a.id].H.name+'  '+a.hp;bars[i].lastChild.value=a.hp})
 if(!end)setTimeout(poll,50)
 }catch(e){status.textContent='توقف الاتصال • '+e.message}
 }
 camera.fov=38;camera.updateProjectionMatrix()
 const flash=new THREE.PointLight(0x78ffff,0,4);scene.add(flash)
 let prev=performance.now()
 renderer.setAnimationLoop(()=>{
 const now=performance.now(),dt=Math.min(.08,(now-prev)/1000);prev=now;frame(dt)
 let x=0,d=3;shake*=Math.exp(-dt*13);flash.intensity*=Math.exp(-dt*11)
 if(state){
 const {p,t}=state
 if(p[1]){x=(p[0].x+p[1].x)/2;d=Math.abs(p[1].x-p[0].x)}
 p.forEach((a,i)=>{
 let h=models[a.id],m=h.root
 if(!m.visible){m.visible=true;m.position.x=a.x}
 m.position.x=THREE.MathUtils.damp(m.position.x,a.x,18,dt);m.rotation.y=i?-Math.PI/2:Math.PI/2
 if(a.hit&&h.hit!==a.hit){h.hit=a.hit;flash.position.set(a.x,1,.6);flash.intensity=9;shake=.095}
 pose(h,a,t,dt,i)
 })
 }
 camera.position.set(x,1.65+shake*Math.sin(now),Math.max(4.7,(d+3.8)/(.68*camera.aspect)))
 camera.lookAt(x,.98,0);renderer.render(scene,camera)
 })
}
