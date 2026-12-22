"""Run from BOR-Free with Python 3. Report to stdout only."""
import struct,hashlib,json,base64,csv,sys,re
from pathlib import Path
root=Path('game')
assert root.is_dir()
credits=Path('CREDITS.txt').read_text()
out=csv.writer(sys.stdout)
out.writerow('file source_bytes glb_bytes meshes skins clips images triangles_base_meshes credit_label sha256 animation_names'.split())
for f in sorted([*root.rglob('*.glb'),*root.glob('assets/*.json')]):
 raw=f.read_bytes()
 data=raw if f.suffix=='.glb' else base64.b64decode(json.loads(raw)['glb'])
 magic,v,n,l,t=struct.unpack_from('<4sIII4s',data)
 assert (magic,v,n,t)==(b'glTF',2,len(data),b'JSON'),f
 m=json.loads(data[20:20+l]);anim=m.get('animations',[])
 tr=sum(m['accessors'][a['indices'] if 'indices' in a else a['attributes']['POSITION']]['count']//3 for mesh in m.get('meshes',[]) for a in mesh['primitives'] if a.get('mode',4)==4)
 line=next((x for x in credits.splitlines() if f.name in x),'')
 match=re.search("license': '([^ ]+)",line)
 out.writerow([f.as_posix(),len(raw),n,len(m.get('meshes',[])),len(m.get('skins',[])),len(anim),len(m.get('images',[])),tr,match[1] if match else ('named' if line else 'unmapped'),hashlib.sha256(data).hexdigest(),' | '.join(a.get('name','?') for a in anim)])
