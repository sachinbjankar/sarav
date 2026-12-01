import json,re,sys,glob,os
dev=re.compile('[ऀ-ॿ]')
def pages(d):
    fs=sorted(glob.glob(f'/home/claude/mpsc/ocr/{d}/*.txt'),key=lambda f:int(re.sub(r'\D','',os.path.basename(f)) or 0))
    return [open(f).read() for f in fs]
def isdev(l):
    a=len(dev.findall(l)); b=len(re.findall('[A-Za-z]',l)); return a>=b and a>0
def blocks(d):
    lines='\n'.join(pages(d)).split('\n')
    # start markers: "N." or "N," at line start
    out={};cur=None
    for l in lines:
        m=re.match(r'^\s*(\d{1,3})\s*[.,।]\s*(.*)',l)
        if m and isdev(m.group(2)):
            n=int(m.group(1))
            if n not in out: cur=n; out[n]=[m.group(2)]; continue
        if cur is not None: out[cur].append(l)
    res={}
    for n,ls in out.items():
        mr=[]
        for l in ls:
            if l.strip() and not isdev(l) and re.search('[A-Za-z]{3}',l): break
            mr.append(l)
        res[n]='\n'.join(x for x in mr if x.strip())
    return res
if __name__=='__main__':
    pid,d=sys.argv[1],sys.argv[2]
    P=json.load(open(f'/home/claude/sarav/public/pyq/{pid}.json'))
    eng=re.compile('[A-Za-z]{4,}')
    miss=[q for q in P['q'] if not dev.search(q['q']) and eng.search(q['q'])]
    B=blocks(d)
    for q in miss:
        print(f"=== {q['n']} a={q['a']}\nEN: {q['q'][:300]}\nEO: {q['o']}\nMR:\n{B.get(q['n'],'<<NOT FOUND>>')}\n")
