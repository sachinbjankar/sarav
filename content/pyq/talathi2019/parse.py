import pymupdf,glob,re,json,collections
from dec import dec
def key(f):
    m=re.search(r'Date (\d\d)-07-19(?: Shift (\d+))?|\((\d\d)\.07\.19 Shift 1|Talathi-(\d\d)(_02)?',f)
    return '07'+(m.group(1) or m.group(3) or m.group(4))+('s2' if (m.group(2) or '').strip('0')=='2' or m.group(5) else 's1')
if __name__!="__main__": raise SystemExit
OUT={};SUPS=[]
for f in sorted(glob.glob('Talathi*.pdf')):
    if 'Shift 12-2' in f or 'Shift 9-11' in f: continue
    d=pymupdf.open(f);L=[]
    for pi,p in enumerate(d):
        U=[]
        for g in p.get_drawings():
            r=g['rect']
            if r.height<2.2 and 4<r.width<540: U.append(r)
        for b in p.get_text('rawdict')['blocks']:
            if b['type']==1: 
                L.append((pi,b['bbox'][1],'\x05IMG%dx%d'%(b['bbox'][2]-b['bbox'][0],b['bbox'][3]-b['bbox'][1])+'\x05 ',b['bbox'],99,[]));continue
            for l in b['lines']:
                o='';on=False
                for s in l['spans']:
                    for c in s['chars']:
                        x=(c['bbox'][0]+c['bbox'][2])/2;y=c['origin'][1]
                        u=any(r.x0<=x<=r.x1 and -1<=r.y0-y<=5 for r in U) and c['bbox'][2]-c['bbox'][0]>.5
                        if c['bbox'][2]-c['bbox'][0]<=.5: u=on
                        if u!=on: o+='\x02' if u else '\x03';on=u
                        o+=c['c']
                if on:o+='\x03'
                sz=max(z['size'] for z in l['spans'])
                L.append((pi,l['bbox'][1],o,l['bbox'],sz,[(c['bbox'][0],c['c']) for z in l['spans'] for c in z['chars']]))
    base=collections.Counter(round(x[4],1) for x in L if x[4]<99).most_common(1)[0][0]
    N=[]
    for x in L:
        if x[4]<base-1.5 and x[2].strip():
            sup=dec(x[2]).strip(' \x02\x03');best=None
            for y in L:
                if y[0]==x[0] and y[4]>=base-1 and y[4]<99 and y[3][1]-4<=(x[3][1]+x[3][3])/2<=y[3][3]+4 and y[3][0]-2<=x[3][0]<=y[3][2]+6:
                    dd=abs((y[3][1]+y[3][3])/2-(x[3][1]+x[3][3])/2)
                    if best is None or dd<best[0]: best=(dd,y)
            if best: N.append((id(best[1]),x[3][0],sup,(x[3][1]+x[3][3])/2>(best[1][3][1]+best[1][3][3])/2+1));SUPS.append(sup);continue
            else: print('LOST',key(f),x[0],repr(sup))
        N.append(x)
    ins=[z for z in N if len(z)==4];L2=[]
    for x in N:
        if len(x)==4: continue
        o=x[2];mine=sorted([z for z in ins if z[0]==id(x)],key=lambda z:-z[1])
        for z in mine:
            k=0;cnt=0
            nch=sum(1 for (cx,c) in x[5] if cx<z[1]-.6)
            for idx,c in enumerate(o):
                if cnt==nch: break
                if c not in '\x02\x03': cnt+=1
                k=idx+1
            o=o[:k].rstrip(' ')+'\x06'+z[2]+'\x07'+(' ' if o[:k].endswith(' ') or z[2][-1:].isalpha() or '\u0900'<=z[2][-1:]<='\u097f' else '')+o[k:]
        L2.append((x[0],x[1],o,x[3]))
    L=L2
    qs=[];cur=None
    for pi,y,o,bb in L:
        t=o
        if 'Reference ID' in t:
            cur={'ref':re.search(r'\((\d+)\)',t).group(1),'l':[],'p':pi,'y':y};qs.append(cur);continue
        if cur is None: continue
        cur['l'].append(t)
    k=key(f);R=[]
    for q in qs:
        im=[x.strip('\x05 ') for x in q['l'] if '\x05' in x]
        ls=[x for x in q['l'] if '\x05' not in x]
        # join wraps: no trailing space => wrapped
        t=''
        for x in ls: t+=x+('\n' if x.endswith(' ') or x.strip()=='Answer:' or not x.strip() else ' ' )
        raw=t
        t=dec(raw)
        t=re.sub('\x02(\\s*)\x03',r'\1',t);t=re.sub('\x02([^\x02\x03]*?)(\\s*)\x03',lambda m:'‘'+m.group(1).strip()+'’'+m.group(2) if re.sub(r'[\s_.\-]','',m.group(1)) else m.group(1)+m.group(2),t)
        t=re.sub('\x06([^\x07]*)\x07',lambda m:m.group(1).translate(str.maketrans('0123456789+-','⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻')) if re.fullmatch('[0-9+-]+',m.group(1)) else ('' if re.match('[\u0900-\u097f]',m.group(1)) else '^' if len(m.group(1))==1 and m.group(1) not in 'o°' else '')+m.group(1),t)
        m=re.search(r'(?s)^(.*?)(?:^|[\n ])A\.(.*?)[\n ]B\.(.*?)[\n ]C\.(.*?)[\n ]D\.(.*?)\s*Answer:\s*([A-D])\.(.*)$',t)
        if not m: R.append({'ref':q['ref'],'bad':t,'im':im,'pg':q['p']});continue
        g=[re.sub(r'[ \t]+',' ',x).strip() for x in m.groups()]
        R.append({'ref':q['ref'],'q':re.sub(r'\s*\n\s*','\n',g[0]),'o':[x.replace('\n',' ') for x in g[1:5]],'a':'ABCD'.index(g[5]),'at':g[6],'im':im,'pg':q['p']})
    OUT[k]=R
    print(k,len(R),'bad',sum('bad' in r for r in R),'img',sum(bool(r['im']) for r in R),'ans-mismatch',sum('q' in r and re.sub(r'\W','',r['at'])!=re.sub(r'\W','',r['o'][r['a']]) for r in R))
json.dump(OUT,open('p.json','w'),ensure_ascii=False,indent=1)
seen=collections.Counter(r['ref'] for R in OUT.values() for r in R);print('dup refs',sum(n>1 for n in seen.values()),'uniq',len(seen))
tx=collections.Counter(re.sub(r'\W','',r['q']+''.join(r['o'])) for R in OUT.values() for r in R if 'q' in r);print('uniq text',len(tx))
for k,R in OUT.items():
    for r in R:
        if 'bad' in r: print(k,r['ref'],r['im'],repr(r['bad'][:300]))

print(collections.Counter(SUPS))
