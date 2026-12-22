import {createReadStream,statSync} from 'node:fs';
export function movie(req,res,file){
 const size=statSync(file).size,h={'Content-Type':'video/mp4','Accept-Ranges':'bytes'};
 let start=0,end=size-1;
 if(req.headers.range){
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if(m?.[1]){start=+m[1];if(m[2])end=Math.min(end,+m[2])}
  else if(m?.[2])start=Math.max(0,size-Number(m[2]));
  else start=size;
  if(start>end){res.writeHead(416,{...h,'Content-Range':'bytes */'+size});return res.end()}
  h['Content-Range']='bytes '+start+'-'+end+'/'+size;
 }
 res.writeHead(req.headers.range?206:200,{...h,'Content-Length':end-start+1});
 if(req.method==='HEAD')return res.end();
 const s=createReadStream(file,{start,end});res.once('close',()=>s.destroy());s.on('error',()=>res.destroy()).pipe(res)
}
