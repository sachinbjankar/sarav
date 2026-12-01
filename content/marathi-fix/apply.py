import json,sys,importlib.util,re
dev=re.compile('[ऀ-ॿ]')
def apply(pid,F):
    f=f'/home/claude/sarav/public/pyq/{pid}.json';d=json.load(open(f));n=0
    if 'en' not in d.get('langs',[]): d['langs']=['mr','en']
    for q in d['q']:
        if q['n'] not in F: continue
        mq,mo=F[q['n']]
        if dev.search(q['q']): continue
        if 'qe' not in q: q['qe']=q['q']
        if 'oe' not in q: q['oe']=list(q['o'])
        q['q']=mq.strip()
        if mo: assert len(mo)==len(q['o']),(pid,q['n']); q['o']=mo
        n+=1
    json.dump(d,open(f,'w'),ensure_ascii=False,separators=(',',':'))
    return n
if __name__=='__main__':
    pid=sys.argv[1];spec=importlib.util.spec_from_file_location('m',f'/home/claude/mr/fix/{pid}.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
    print(pid,'fixed',apply(pid,m.F),'of',len(m.F))
