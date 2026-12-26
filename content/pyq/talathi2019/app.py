# ex/<paper>.txt : n|स्पष्टीकरण ; n|X|कारण (वगळा) ; n|=B|स्पष्टीकरण (उत्तर बदल)
import json,sys,os,glob
exec(open('fx.py').read())
P='/home/claude/sarav/public/pyq/';IDX=json.load(open(P+'index.json'));T=0
for f in sorted(glob.glob('ex/*.txt')):
    k=os.path.basename(f)[:-4];pid='talathi2019-'+k;d=json.load(open(f'{P}{pid}.json'));Q={q['n']:q for q in d['q']};ex={};fx=[]
    for q in d['q']:
        for a,b in FX.get((k,q['n']),[])+CM:
            q['q']=q['q'].replace(a,b);q['o']=[o.replace(a,b) for o in q['o']]
    for l in open(f):
        l=l.rstrip('\n')
        if not l: continue
        n,r=l.split('|',1);n=int(n)
        if n not in Q:
            if not r.startswith('X|'): print('??',k,l[:60])
            continue
        if r.startswith('X|'): del Q[n];fx.append(n);continue
        if r.startswith('='): Q[n]['a']='ABCD'.index(r[1]);r=r[3:];fx.append(n)
        if n in ex: print('dup',k,n)
        ex[n]=r
    miss=[n for n in Q if n not in ex]
    print(pid,len(Q),'missing',miss,'changed',fx);T+=len(ex)
    d['q']=[Q[n] for n in sorted(Q)]
    if not miss:
        d.pop('noex',None);d['draft']=False
        n0=d['note'].split(' स्पष्टीकरणे जोडत आहोत.')[0].split(' सर्व प्रश्नांना स्पष्टीकरण.')[0]
        d['note']=n0+' सर्व प्रश्नांना स्पष्टीकरण.'+(f" {100-len(Q)} प्रश्न (आकृती / रद्द / संदिग्ध पर्याय) वगळले." if len(Q)<100 else '')
    json.dump(d,open(f'{P}{pid}.json','w'),ensure_ascii=False,separators=(',',':'))
    json.dump({str(n):{'why':w,'bg':'','o':['']*4} for n,w in ex.items() if n in Q},open(f'{P}{pid}.ex.json','w'),ensure_ascii=False,separators=(',',':'))
    for x in IDX:
        if x['id']==pid:
            x.update({z:d[z] for z in d if z!='q'});x['count']=len(d['q'])
            if not miss: x.pop('noex',None)
json.dump(IDX,open(P+'index.json','w'),ensure_ascii=False,indent=1);print('explained',T)
