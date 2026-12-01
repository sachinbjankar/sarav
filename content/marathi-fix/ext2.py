import json,re,sys,glob,os
from ext import pages,isdev
dev=re.compile('[ऀ-ॿ]');eng=re.compile('[A-Za-z]{4,}')
W=lambda s:set(w.lower() for w in re.findall('[A-Za-z]{4,}',s))
def cands(d):
    lines='\n'.join(pages(d)).split('\n');C=[]
    for i,l in enumerate(lines):
        m=re.match(r'^\s*[^\w\s]?\s*(\d{1,3})\s*[.,।]\s*(.*)',l)
        if m and isdev(m.group(2)):
            mr=[m.group(2)];j=i+1
            while j<len(lines) and not (lines[j].strip() and not isdev(lines[j]) and re.search('[A-Za-z]{3}',lines[j])):
                if re.match(r'^\s*(\d{1,3})\s*[.,]\s*\S',lines[j]) and isdev(lines[j]) and j>i+1: break
                mr.append(lines[j]);j+=1
            en=' '.join(lines[j:j+6])
            C.append((int(m.group(1)),'\n'.join(x for x in mr if x.strip()),en))
    return C
def run(pid,d):
    P=json.load(open(f'/home/claude/sarav/public/pyq/{pid}.json'))
    miss=[q for q in P['q'] if not dev.search(q['q']) and eng.search(q['q'])]
    C=cands(d);out=[]
    for q in miss:
        qw=W(q['q'])
        best=max([c for c in C],key=lambda c:(len(qw&W(c[2]))+ (2 if c[0]==q['n'] else 0)),default=None)
        sc=len(qw&W(best[2])) if best else 0
        out.append(f"=== {q['n']} a={q['a']} match={sc}{'' if best and best[0]==q['n'] else ' NUM?'+str(best[0] if best else '')}\nEN: {q['q'][:260]}\nEO: {q['o']}\nMR:\n{best[1] if best else '<<NONE>>'}\n")
    return out
if __name__=='__main__':
    o=run(sys.argv[1],sys.argv[2]);open(f'/home/claude/mr/{sys.argv[1]}.txt','w').write('\n'.join(o));print(len(o))
