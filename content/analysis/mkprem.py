import json
f=json.load(open('forecast.json')); ent=json.load(open('entities.json'))
old=json.load(open('/home/claude/sarav/public/pyq/pattern.json'))
TIP={'विधान-आधारित (कोणते विधान बरोबर/चूक)':'प्रत्येक विधान स्वतंत्रपणे तपासा; एक विधान नक्की चूक दिसले की ते असलेले पर्याय लगेच बाद करा.',
'“चुकीचे/नाही” असे नकारात्मक प्रश्न':'प्रश्नातील "नाही / चुकीचे / अयोग्य" या शब्दाखाली मनात रेघ ओढा — घाईत उलटे उत्तर देणे ही सर्वात सामान्य चूक.',
'जोड्या जुळवा':'सर्वात खात्रीची एक जोडी आधी जुळवा; बहुतेक वेळा त्यावरूनच दोन-तीन पर्याय बाद होतात.',
'कारण-विधान (Assertion-Reason)':'आधी दोन्ही विधाने स्वतंत्र बरोबर आहेत का ते पाहा; नंतरच "कारण योग्य स्पष्टीकरण आहे का" हे ठरवा.',
'कालक्रम लावा':'प्रत्येक घटनेचे दशक लक्षात ठेवा; पहिली व शेवटची घटना ठरली तरी उत्तर मिळते.',
'गटात न बसणारा':'प्रत्येक पर्यायातील समान धागा शोधा.'}
def tier(q): return 'A' if q>=15 else 'B' if q>=10 else 'C' if q>=4 else 'D'
def lab(p): return 'जवळजवळ नक्की' if p>=80 else 'खूप शक्यता' if p>=60 else 'शक्यता' if p>=40 else 'कधीकधी'
def explain(s,n):
    t={'up':'गेल्या काही पेपरमध्ये याचा वाटा वाढला आहे — याला जास्त वेळ द्या.','down':'याचा वाटा पूर्वीपेक्षा थोडा कमी झाला आहे, पण पूर्ण दुर्लक्ष करू नका.','flat':'दरवर्षी जवळपास तितकेच प्रश्न येतात — हा स्थिर व खात्रीचा विषय आहे.'}[s['trend']]
    D=lambda x:str(x).translate(str.maketrans('0123456789','०१२३४५६७८९'))
    rng=f"{D(s['lo'])}–{D(s['hi'])}" if s['lo']!=s['hi'] else D(s['lo'])
    return f"पुढील पेपरमध्ये साधारण {D(s['q'])} प्रश्न अपेक्षित. गेल्या ३ पेपरमध्ये दर १०० प्रश्नांमागे {rng} प्रश्न आले. {t}"
out={'v':2,'updated':'2026-12-01','handQs':1531,'tracks':[]}
for t in f['tracks']:
    subj=[s for s in t['subj'] if s['q']>=1]
    for s in subj:
        s['tier']=tier(s['q']); s['why']=explain(s,t['papers'])
        for x in s['subs']: x['lab']=lab(x['prob'])
    tr={k:t[k] for k in ('id','title','note','papers','qs','list')}
    tr['subj']=subj
    tr['fmt']=[dict(x,tip=TIP.get(x['t'],'')) for x in t['fmt'] if x['pct']>=0.5]
    tr['ents']=[e for e in (ent['pre'] if 'pre' in t['id'] else ent['m2']) if e['pct']>=50][:16]
    tr['low']=t['papers']<5
    out['tracks'].append(tr)
out['dups']=old['dups']; out['ndups']=old['ndups']
json.dump(out,open('/home/claude/sarav/public/pyq/pattern.json','w'),ensure_ascii=False)
print(len(json.dumps(out,ensure_ascii=False))//1024,'KB')
for t in out['tracks']: print(t['id'],[(s['t'],s['q'],s['tier']) for s in t['subj']])
