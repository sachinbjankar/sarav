import json
P='/home/claude/sarav/public/pyq/';K="BCDBCCACCCBACCDBBABCBBCCDBAADBDBAADAACBBCCDBBDBBDDCBAADDDBBDDCDBDCADADCDABCDACDCBCCCBDDCADBCDDCDBDCC"
assert len(K)==100
qs=[];ex={}
for l in open('thane.txt',encoding='utf-8'):
    n,s,q,o,a,w=l.rstrip('\n').split('|');n=int(n);assert K[n-1]==a,(n,K[n-1],a)
    o=o.split(';') if ';' in o else o.split('/');assert len(o)==4 and len(set(o))==4,(n,o)
    qs.append({'n':n,'s':s,'q':q.replace('\\n','\n'),'o':o,'a':'ABCD'.index(a)});ex[str(n)]={'why':w,'bg':'','o':['','','','']}
d={'langs':['mr'],'id':'police2026-thanec','title':'ठाणे शहर पोलीस शिपाई भरती लेखी परीक्षा 2026','short':'ठाणे शहर पोलीस 2026','exams':['police'],'date':'2026-03-29','mins':90,'neg':0,'note':f'स्रोत: पोलीस आयुक्त कार्यालय, ठाणे — पोलीस शिपाई भरती 2024-25 लेखी परीक्षा, दि. 29/03/2026 (संच D) • उत्तरे: पोलीस आयुक्त कार्यालयाची उत्तरतालिका (संच D). सर्व प्रश्नांना स्पष्टीकरण. प्रश्न 77–88 चे पान उपलब्ध नाही; आणखी {100-12-len(qs)} प्रश्न रद्द किंवा संदिग्ध असल्याने वगळले.','draft':False,'q':qs}
json.dump(d,open(P+d['id']+'.json','w'),ensure_ascii=False,separators=(',',':'));json.dump(ex,open(P+d['id']+'.ex.json','w'),ensure_ascii=False,separators=(',',':'))
idx=[x for x in json.load(open(P+'index.json')) if x['id']!=d['id']];idx.append({**{k:v for k,v in d.items() if k!='q'},'count':len(qs),'file':f"pyq/{d['id']}.json"});json.dump(idx,open(P+'index.json','w'),ensure_ascii=False,indent=1);print(len(qs))
