const fs=require('fs'),es=require('esbuild'),read=x=>fs.readFileSync(x,'utf8');
let assets={};for(let n of fs.readdirSync('game/assets'))assets['assets/'+n]=JSON.parse(read('game/assets/'+n)).glb;
const trees={};for(const n of fs.readdirSync('game/grove'))trees[n.slice(0,2)]='data:model/gltf-binary;base64,'+fs.readFileSync('game/grove/'+n).toString('base64');
const extra={};for(let n of fs.readdirSync('game/leaf'))extra[n.slice(0,-4)]='data:model/gltf-binary;base64,'+fs.readFileSync('game/leaf/'+n).toString('base64');let code=read('game/src/main.js').replace('horizon.png','data:image/png;base64,'+fs.readFileSync('game/horizon.png').toString('base64')).replace('ridge.png','data:image/png;base64,'+fs.readFileSync('game/ridge.png').toString('base64')).replace('moon.png','data:image/png;base64,'+fs.readFileSync('game/moon.png').toString('base64')).replace('sky.png','data:image/png;base64,'+fs.readFileSync('game/sky.png').toString('base64')).replace('await fetch(CHARS[id].file)',"new Response(JSON.stringify({glb:ASSETS[CHARS[id].file]}))")
const bundle=es.buildSync({stdin:{contents:code,resolveDir:require('path').resolve('game/src')},bundle:true,format:'esm',write:false,minify:false,target:'es2022'}).outputFiles[0].text;
const parts=[]
for(const [key,val] of Object.entries({...assets,...trees,...extra})){
 parts.push('<script type="application/octet-stream" id="asset-'+key+'">'+val+'</script>')
}
const get=`const ASSETS=new Proxy({},{get:(_,key)=>document.getElementById('asset-'+key)?.textContent}),TREES=ASSETS,EXTRA=ASSETS;`
if(fs.existsSync("game/intro.mp4")) console.log("Keep game/intro.mp4 beside BOR-Cinema.html in its game folder")
const html=read('game/index.html').replace('window.INTRO_FILM="intro.mp4"','window.INTRO_FILM="game/intro.mp4"').replace('<head>','<head><!--'+read('THREE-LICENSE.txt')+'-->').replace(/<link[^>]+>/g,'').replace(/<script type="importmap">[\s\S]*?<\/script>\s*<script[^>]*><\/script>/,()=>parts.join('\n')+'<script type="module">'+get+bundle.replace(/<\/script/ig,'<\\/script')+'</script>')
// ملفات تتبع اليد (MediaPipe) مضمنة في نفس الملف
const MPW='node_modules/@mediapipe/tasks-vision/wasm/',b64=f=>fs.readFileSync(f).toString('base64')
const mp=!fs.existsSync(MPW+"vision_wasm_internal.js")?"":'<script type="application/octet-stream" id="mp-loader">'+b64(MPW+'vision_wasm_internal.js')+'</script><script type="application/octet-stream" id="mp-wasm">'+b64(MPW+'vision_wasm_internal.wasm')+'</script><script type="application/octet-stream" id="mp-model">'+b64('game/hand_landmarker.task')+'</script>'
fs.writeFileSync('BOR-Cinema.html',html.replace(/<\/body>(?![\s\S]*<\/body>)/,()=>mp+'</body>'))
