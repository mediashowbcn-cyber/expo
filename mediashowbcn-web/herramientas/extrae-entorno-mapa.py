import sys,math,urllib.request,time
sys.path.insert(0,sys.argv[1])
from concurrent.futures import ThreadPoolExecutor
from pmtiles.reader import Reader,MmapSource
from pmtiles.writer import Writer
from pmtiles.tile import zxy_to_tileid
U='https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/protomaps/openstreetmap/v4.pmtiles'
C={}
def get(o,l):
    if (o,l) in C: return C[o,l]
    for i in range(5):
        try:
            d=urllib.request.urlopen(urllib.request.Request(U,headers={'Range':f'bytes={o}-{o+l-1}'}),timeout=60).read(); break
        except Exception as e:
            if i==4: raise
            time.sleep(2**i)
    if l<2e6: C[o,l]=d
    return d
R=Reader(get); h=R.header(); m=R.metadata(); print(m.get('version'),m.get('planetiler:osm:osmosisreplicationtime'),h['max_zoom'])
def t(lo,la,z):
    n=2**z; r=math.radians(la); return int((lo+180)/360*n),int((1-math.asinh(math.tan(r))/math.pi)/2*n)
def rng(b,z0,z1):
    for z in range(z0,z1+1):
        x0,y0=t(b[0],b[3],z);x1,y1=t(b[2],b[1],z)
        for x in range(x0,x1+1):
            for y in range(y0,y1+1): yield z,x,y
W=(1.72,41.00,3.15,41.72); N=(1.93,41.22,2.40,41.56)
want=list(rng(W,8,11))+list(rng(N,12,12))
old=Reader(MmapSource(open(sys.argv[2],'rb')))
def falta(q):
    # las teselas z12 del borde también van: el detalle de la ciudad (z14) no las llena
    z,x,y=q
    if old.get(*q) is None: return True
    return z==12 and any(old.get(14,4*x+i,4*y+j) is None for i in range(4) for j in range(4))
want=[q for q in want if falta(q)]
with ThreadPoolExecutor(12) as ex: data=list(ex.map(lambda q:old.get(*q) or R.get(*q),want))
by={}
for q,d in zip(want,data): by.setdefault(q[0],[]).append(len(d or b''))
print({z:(len(v),sum(v)) for z,v in by.items()})
with open(sys.argv[3],'wb') as f:
    w=Writer(f)
    for q,d in sorted(zip(want,data),key=lambda p:zxy_to_tileid(*p[0])):
        if d: w.write_tile(zxy_to_tileid(*q),d)
    e=lambda v:int(v*1e7)
    w.finalize({**{k:h[k] for k in('tile_type','tile_compression')},'min_zoom':8,'max_zoom':12,'min_lon_e7':e(W[0]),'min_lat_e7':e(W[1]),'max_lon_e7':e(W[2]),'max_lat_e7':e(W[3]),'center_zoom':11,'center_lon_e7':e(2.172),'center_lat_e7':e(41.389)},m)
