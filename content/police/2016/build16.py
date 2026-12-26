import json,re,os,collections
H=os.path.dirname(os.path.abspath(__file__));P=os.path.join(H,'../../../public/pyq/')
M={'ahm':('police2016-ahm','अहमदनगर'),'amr':('police2016-amr','अमरावती'),'jal':('police2016-jal','जळगाव'),'nag':('police2016-nagg','नागपूर ग्रामीण'),'osm':('police2016-osm','उस्मानाबाद'),'pun':('police2016-pung','पुणे ग्रामीण')}
SUB={'marathi','ganit','buddhimatta','samanya','itihas','bhugol','vidnyan','rajyaghatana','arthashastra'}
idx=[x for x in json.load(open(P+'index.json')) if not x['id'].startswith('police2016-')]
for k,(pid,nm) in M.items():
    qs=[];ex={}
    for l in open(f'{H}/{k}.txt',encoding='utf-8'):
        p=l.rstrip('\n').split('|');assert len(p)==6,(k,len(p),l[:90])
        n,s,q,o,a,w=p;o=[x.strip() for x in o.split(' / ')]
        assert len(o)==4 and len(set(o))==4 and all(o),(k,n,o);assert s in SUB,(k,n,s);assert a in 'ABCD'
        qs.append({'n':int(n),'s':s,'q':q.replace('\\n','\n'),'o':o,'a':'ABCD'.index(a)});ex[n]={'why':w,'bg':'','o':['']*4}
    assert len({q['n'] for q in qs})==len(qs)
    d={'langs':['mr'],'id':pid,'title':f'{nm} पोलीस शिपाई भरती लेखी परीक्षा 2016','short':f'{nm} पोलीस 2016','exams':['police'],'date':'2016-04-01','mins':90,'neg':0,'key':'book',
     'note':f'स्रोत: {nm} पोलीस भरती 2016 लेखी परीक्षेचे प्रश्न (प्रश्नसंग्रह पुस्तकातील पुनर्मुद्रण). पोलीस विभागाची अधिकृत उत्तरतालिका उपलब्ध नाही; पुस्तकातील उत्तरे आम्ही एकेक तपासली व चुकलेली दुरुस्त केली. चालू घडामोडींचे प्रश्न 2015-16 मधील आहेत. सर्व प्रश्नांना स्पष्टीकरण.'+(f' {100-len(qs)} प्रश्न (आकृती / अपूर्ण छपाई / संदिग्ध / कालबाह्य) वगळले.' if len(qs)<100 else ''),'draft':False,'q':qs}
    json.dump(d,open(f'{P}{pid}.json','w'),ensure_ascii=False,separators=(',',':'));json.dump(ex,open(f'{P}{pid}.ex.json','w'),ensure_ascii=False,separators=(',',':'))
    idx.append({**{x:d[x] for x in d if x!='q'},'count':len(qs),'file':f'pyq/{pid}.json'});print(pid,len(qs),collections.Counter('ABCD'[q['a']] for q in qs))
json.dump(idx,open(P+'index.json','w'),ensure_ascii=False,indent=1)
