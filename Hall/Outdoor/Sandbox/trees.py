"""Build compact CC0 botanical geometry for the real-time yard LODs.

The glTF sources are stock models. No texture resampling. Cluster their
branch vertices and extract crown envelopes from the actual leaf positions.
Only the foliage *centers* are needed, rather than millions of leaf polygons.
"""
import hashlib,json,struct
from pathlib import Path
from urllib.request import Request,urlopen
import numpy as np
root=Path(__file__).resolve().parents[2]
cache=root.parent/'Setup'
output=root/'Content/Scenery/ValleyStand.bin'
source={
'fir_tree_01':(445212268,478462203,'9C21B774C1F6470D393E420C40282BFDC210533224CA1A4B8A4D0B67D7874561'),
'jacaranda_tree':(0,95021831,'836994055FA193777EC95D30C943DBE7B4F60D9F542911F60525FF87A3ED210F'),
'grass_medium_01':(0,1006631,'F4587CABDB96A2E96D8BE644923DC954A248EDFAAA717A0FF224CACB898BEE1F')}
def asset(name):
    a,b,digest=source[name]
    header=cache/f'Sandbox-{name}.gltf'
    data=cache/f'Sandbox-{name}.bin'
    url='https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/'+name+'/'
    if not header.exists():
        header.write_bytes(urlopen(url+name+'_1k.gltf').read())
    if not data.exists():
        stream=Request(url+name+'.bin',headers={'Range':f'bytes={a}-{b}'})
        data.write_bytes(urlopen(stream).read(b-a+1))
    with data.open('rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest().upper()==digest,name
    buf=np.memmap(data,dtype=np.uint8,mode='r')
    d=json.loads(header.read_text())
    def fetch(idx):
        info=d['accessors'][idx]
        view=d['bufferViews'][info['bufferView']]
        cnt=info['count']
        t={5123:'<u2',5125:'<u4',5126:'<f4'}[info['componentType']]
        start=view.get('byteOffset',0)-a+info.get('byteOffset',0)
        return np.ndarray((cnt,{'SCALAR':1,'VEC3':3}[info['type']]),buffer=buf,dtype=t,offset=start)
    def geometry(index,part=0,leaves=False):
        p=d['meshes'][index]['primitives'][part]
        xyz=fetch(p['attributes']['POSITION'])[:,[0,2,1]]
        xyz[:,1]*=-1.
        if leaves:return xyz
        return xyz,fetch(p['indices']).reshape(-1,3)
    return geometry
def lump(points,cell):
    code=np.floor(points/cell+.5).astype(np.int32)
    code=(code-code.min(0)).astype(np.int64)
    key=(code[:,0]*10000+code[:,1])*10000+code[:,2]
    _,idx,n=np.unique(key,return_inverse=True,return_counts=True)
    return np.column_stack([np.bincount(idx,A)/n for A in points.T]),idx,n
def reduce(mesh,cell):
    p,i=mesh
    pos,ix,_=lump(p,cell)
    f=ix[i].astype('<u4')
    f=f[(f[:,0]!=f[:,1])&(f[:,0]!=f[:,2])&(f[:,1]!=f[:,2])]
    if not len(f):return pos[:0],f
    key=np.sort(f,1).astype(np.int64)
    n=len(pos);id=(key[:,0]*n+key[:,1])*n+key[:,2]
    _,uses=np.unique(id,return_index=True);f=f[uses]
    v,a,b=pos[f].transpose(1,0,2)
    area=np.linalg.norm(np.cross(a-v,b-v),axis=1)
    f=f[area>cell*cell*.022]
    used,idx=np.unique(f.flatten(),return_inverse=True)
    return pos[used],idx.reshape(-1,3)
def write_mesh(stream,p,i,scale=1):
    stream.write(struct.pack('<II',len(p),len(i)))
    stream.write(np.asarray(p*scale,dtype='<f4').tobytes())
    stream.write(np.asarray(i,dtype='<u4').tobytes())
def export(stream,key,part,wood,leaf,cells):
    fetch=asset(key)
    points=fetch(part,leaf,True)
    height=points[:,2].max()
    shapes=[fetch(part,k) for k in wood]
    for cell,spray in cells:
        groups=[reduce(o,cell) for o in shapes]
        verts=np.concatenate([u for u,_ in groups]);n=0;tri=[]
        for u,f in groups:
            tri.append(f+n);n+=len(u)
        faces=np.concatenate(tri)
        write_mesh(stream,verts,faces,1/height)
        clusters,_,nz=lump(points[::7],spray)
        data=clusters[nz>=2]/height
        stream.write(struct.pack('<If',len(data),spray/height))
        stream.write(np.asarray(data,dtype='<f4').tobytes())
        print(key,len(verts),'wood',len(faces),'canopy',len(data))
if __name__=='__main__':
    output.parent.mkdir(exist_ok=True)
    with output.with_suffix('.part').open('wb') as f:
        f.write(b'TREE0400')
        export(f,'fir_tree_01',2,[0,2,3],1,[(.071,.36),(.17,.661)])
        export(f,'jacaranda_tree',0,[0,1],2,[(.252,1.022),(.525,1.845)])
        grass=asset('grass_medium_01')
        for i in [0,3,4,12,13,15]:
            p,t=grass(i);write_mesh(f,p,t,1./max(.02,p[:,2].max()))
    output.with_suffix('.part').replace(output)
    print('Local geometry',output.stat().st_size)
