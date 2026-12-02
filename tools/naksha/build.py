import json, math, collections
D='/home/claude/mapdata/'
def load(f): return json.load(open(D+f))
def proj_factory(bbox, W):
    lon0,lat0,lon1,lat1=bbox; c=math.cos(math.radians((lat0+lat1)/2)); k=W/((lon1-lon0)*c)
    H=round((lat1-lat0)*k)
    return (lambda lon,lat:((lon-lon0)*c*k,(lat1-lat)*k)), H
def rings(g):
    t=g['type'];c=g['coordinates']
    if t=='Polygon': return c
    if t=='MultiPolygon': return [r for p in c for r in p]
    if t=='LineString': return [c]
    if t=='MultiLineString': return c
    return []
def path(g,P,closed=True,minlen=0):
    out=[]
    for r in rings(g):
        pts=[];last=None
        for lon,lat in r:
            x,y=P(lon,lat);q=(round(x),round(y))
            if q!=last: pts.append(q);last=q
        if len(pts)<(3 if closed else 2): continue
        s='M'+' '.join(f'{x},{y}' for x,y in pts[:1])+'L'+' '.join(f'{x},{y}' for x,y in pts[1:])
        out.append(s+('Z' if closed else ''))
    return ''.join(out)
def centroid(g,P):
    best=None
    for r in rings(g):
        pts=[P(*p) for p in r];A=cx=cy=0
        for (x1,y1),(x2,y2) in zip(pts,pts[1:]+pts[:1]):
            f=x1*y2-x2*y1;A+=f;cx+=(x1+x2)*f;cy+=(y1+y2)*f
        if A and (best is None or abs(A)>abs(best[0])): best=(A,cx/(3*A),cy/(3*A))
    return (round(best[1]),round(best[2])) if best else (0,0)
def bbox_of(fc):
    xs=[];ys=[]
    for f in fc['features']:
        for r in rings(f['geometry']):
            for x,y in r: xs.append(x);ys.append(y)
    return min(xs),min(ys),max(xs),max(ys)
# topology adjacency
def adjacency(topo,obj,key,filt=None):
    geoms=topo['objects'][obj]['geometries'];owner=collections.defaultdict(set)
    def arcs_of(a):
        if isinstance(a,int): yield a if a>=0 else ~a
        else:
            for b in a: yield from arcs_of(b)
    for g in geoms:
        for a in arcs_of(g.get('arcs',[])): owner[a].add(id(g))
    byid={id(g):g for g in geoms};adj=collections.defaultdict(set)
    for a,s in owner.items():
        for i in s:
            for j in s:
                if i!=j: adj[i].add(j)
    return byid,adj
from mouths import MOUTH
def orient(g,n):
    if n not in MOUTH: return g
    la,lo=MOUTH[n];ls=rings(g);out=[]
    for l in ls:
        d0=(l[0][0]-lo)**2+(l[0][1]-la)**2;d1=(l[-1][0]-lo)**2+(l[-1][1]-la)**2
        out.append(l[::-1] if d0<d1 else l)
    return {'type':'MultiLineString','coordinates':out}
NM=json.load(open('/home/claude/mapbuild/names.json'))
out={}
# INDIA
st=load('st_s.geojson'); bb=bbox_of(st); P,H=proj_factory(bb,1000)
regs=[]
for f in st['features']:
    n=f['properties']['st_nm']; regs.append({'id':n,'n':NM['states'][n],'d':path(f['geometry'],P),'c':centroid(f['geometry'],P)})
riv=[]
rv=load('riv_in.geojson'); grp=collections.defaultdict(list)
for f in rv['features']:
    n=f['properties']['name']
    if n in NM['rivers']: grp[n].append(path(orient(f['geometry'],n),P,False))
for n,ps in grp.items(): riv.append({'id':n,'n':NM['rivers'][n],'d':''.join(ps)})
out['india']={'w':1000,'h':H,'bbox':bb,'regions':regs,'rivers':riv}
# MAHARASHTRA
mh=load('mh_s.geojson'); bb=bbox_of(mh); P,H=proj_factory(bb,1000)
regs=[]
for f in mh['features']:
    n=f['properties']['district']; regs.append({'id':n,'n':NM['districts'][n],'d':path(f['geometry'],P),'c':centroid(f['geometry'],P)})
riv=[];grp=collections.defaultdict(list)
for f in load('riv_mh.geojson')['features']:
    n=f['properties']['name']
    if n in NM['rivers'] and n!='Mahäna Nadï': grp[n].append(path(orient(f['geometry'],n),P,False))
for n,ps in grp.items(): riv.append({'id':n,'n':NM['rivers'][n],'d':''.join(ps)})
topo=load('maharashtra.json'); byid,adj=adjacency(topo,'districts','district')
nb={byid[i]['properties']['district']:sorted(byid[j]['properties']['district'] for j in s) for i,s in adj.items()}
# MH districts bordering other states
ti=load('india.json'); byid2,adj2=adjacency(ti,'districts','district')
border=collections.defaultdict(set)
for i,s in adj2.items():
    g=byid2[i]['properties']
    if g['st_nm']!='Maharashtra': continue
    for j in s:
        h=byid2[j]['properties']
        if h['st_nm']!='Maharashtra': border[g['district']].add(h['st_nm'])
out['mh']={'w':1000,'h':H,'bbox':bb,'regions':regs,'rivers':riv,'nb':nb,'border':{k:sorted(v) for k,v in border.items()}}
# state adjacency for India
byid3,adj3=adjacency(ti,'states','st_nm')
out['india']['nb']={byid3[i]['properties']['st_nm']:sorted(byid3[j]['properties']['st_nm'] for j in s) for i,s in adj3.items()}
json.dump(out,open('/home/claude/mapbuild/maps.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:(len(v['regions']),len(v['rivers']),v['h']) for k,v in out.items()})
print('MH border', dict(out['mh']['border']))
print('Pune nb', nb['Pune'])
