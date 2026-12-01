import json,re,collections
R='/home/claude/sarav/public/pyq/'
rows=json.load(open('rows_final.json'))
idx={p['id']:p for p in json.load(open(R+'index.json'))}
qc={}
def full(r):
    if r['pid'] not in qc: qc[r['pid']]={x['n']:x for x in json.load(open(R+r['pid']+'.json'))['q']}
    q=qc[r['pid']][r['n']]; return ' '.join([q['q'],' '.join(q['o']),q.get('qe') or '',' '.join(q.get('oe') or [])])
B='(?<![ऀ-ॿ])'
ENT=[
('P','73 वी / 74 वी घटनादुरुस्ती व पंचायत राज',r'(पंचायत|ग्रामसभा|जिल्हा परिषद|नगरपालिका|73 ?व|74 ?व|panchayat|gram sabha|zilla parishad|municipal|सरपंच)'),
('P','राज्यपाल व मुख्यमंत्री',r'(राज्यपाल|मुख्यमंत्री|governor|chief minister)'),
('P','मूलभूत हक्क',r'(मूलभूत हक्क|मूलभूत अधिकार|fundamental right)'),
('P','मार्गदर्शक तत्त्वे',r'(मार्गदर्शक तत्त्व|नीतिनिर्देशक|directive principle)'),
('P','मूलभूत कर्तव्ये',r'(मूलभूत कर्तव्य|fundamental dut)'),
('P','घटनादुरुस्त्या',r'(घटनादुरुस्ती|घटना दुरुस्ती|amendment)'),
('P','संसद (लोकसभा/राज्यसभा)',r'(संसद|लोकसभा|राज्यसभा|parliament|lok sabha|rajya sabha)'),
('P','राष्ट्रपती',r'(राष्ट्रपती|president)'),
('P','संविधान सभा व सरनामा',r'(संविधान सभा|घटना समिती|मसुदा समिती|सरनामा|उद्देशिका|प्रास्ताविक|constituent assembly|preamble)'),
('E','RBI व पतधोरण',r'(रिझर्व्ह|रिझर्व|RBI|रेपो|repo|पतधोरण|monetary)'),
('E','अर्थसंकल्प, कर व GST',r'(अर्थसंकल्प|अंदाजपत्रक|budget|GST|वस्तू व सेवा कर|आयकर|राजकोषीय|fiscal)'),
('E','वित्त आयोग',r'(वित्त आयोग|finance commission)'),
('E','पंचवार्षिक योजना / नीती आयोग',r'(पंचवार्षिक|five.year plan|नीती आयोग|नीति आयोग|NITI|नियोजन आयोग)'),
('E','दारिद्र्य व बेरोजगारी',r'(दारिद्र्य|दारिद्रय|गरिबी|बेरोजगार|बेकारी|poverty|unemploy)'),
('E','राष्ट्रीय उत्पन्न / GDP',r'(राष्ट्रीय उत्पन्न|स्थूल देशांतर्गत|GDP|national income)'),
('G','जनगणना 2011 (साक्षरता, लिंग गुणोत्तर, घनता)',r'(जनगणना|census|साक्षरता|लिंग गुणोत्तर|घनता|sex ratio|literacy)'),
('G','महाराष्ट्रातील नद्या व धरणे',r'(नदी|नद्या|धरण|river|dam\b|जलाशय)'),
('G','सह्याद्री, घाट, शिखरे व डोंगररांगा',r'(सह्याद्री|घाट|शिखर|डोंगर|सातपुडा|पठार|ghat|peak|plateau|range)'),
('G','अभयारण्ये, व्याघ्र प्रकल्प व वने',r'(अभयारण्य|व्याघ्र|राष्ट्रीय उद्यान|वन|sanctuary|tiger|national park|forest)'),
('H','1857 चा उठाव',r'(1857|१८५७)'),
('H','काँग्रेस अधिवेशने व नेते',r'(काँग्रेस|अधिवेशन|congress|session)'),
('H','महात्मा फुले व सत्यशोधक समाज',r'(फुले|सत्यशोधक|phule|satyashodhak)'),
('H','शाहू महाराज',r'(शाहू|shahu)'),
('H','डॉ. आंबेडकर',r'(आंबेडकर|अंबेडकर|ambedkar)'),
('H','लोकमान्य टिळक',r'(टिळक|tilak)'),
('H','ब्रिटिश गव्हर्नर / व्हाइसरॉय व कायदे',r'(गव्हर्नर जनरल|व्हाइसरॉय|व्हॉइसरॉय|व्हाईसरॉय|viceroy|governor.general|लॉर्ड|lord)'),
('H','महर्षी कर्वे, आगरकर, रानडे',r'(कर्वे|आगरकर|रानडे|karve|agarkar|ranade)'),
('S','रोग, लसी व आरोग्य',r'(रोग|आजार|लस|विषाणू|जीवाणू|disease|vaccin|virus|bacteri)'),
('S','मानवी शरीर (रक्त, ग्रंथी, अवयव)',r'(रक्त|ग्रंथी|संप्रेरक|हृदय|यकृत|मूत्रपिंड|blood|gland|hormone|heart|liver|kidney)'),
('S','जीवनसत्त्वे व पोषण',r'(जीवनसत्त्व|जीवनसत्व|vitamin|प्रथिन|protein)'),
('S','प्राणी वर्गीकरण (संघ/वर्ग)',r'(संघ|वर्ग|phylum|class|सस्तन|उभयचर|सरीसृप|मासा|कीटक)'),
('S','आवर्त सारणी, मूलद्रव्ये व संयुगे',r'(आवर्त|मूलद्रव्य|मुलद्रव्य|संयुग|periodic|element|compound|अणू|atom)'),
('S','प्रकाश, ध्वनी व विद्युत',r'(प्रकाश|ध्वनी|विद्युत|भिंग|आरसा|light|sound|electric|lens|mirror)'),
('C','पुरस्कार (नोबेल, पद्म, ज्ञानपीठ इ.)',r'(पुरस्कार|award|prize|नोबेल|पद्म)'),
('C','क्रीडा स्पर्धा व खेळाडू',r'(स्पर्धा|चषक|ऑलिम्पिक|ऑलिंपिक|cup|olympic|championship|पदक|medal)'),
('C','नवीन शासकीय योजना',r'(योजना|अभियान|scheme|yojana|mission)'),
('C','अंतराळ व संरक्षण मोहिमा',r'(इस्रो|ISRO|उपग्रह|satellite|क्षेपणास्त्र|missile|चांद्रयान|गगनयान)'),
('L','माहिती अधिकार / लोकसेवा हक्क अधिनियम',r'(माहिती अधिकार|माहितीचा अधिकार|right to information|लोकसेवा हक्क|right to public service)'),
]
def comp(sel):
    rs=[r for r in rows if sel(r)]; pids=sorted({r['pid'] for r in rs})
    out=[]
    for code,name,rx in ENT:
        c=re.compile(B+rx,re.I)
        hit=[r for r in rs if r['code']==code and c.search(full(r))]
        papers={r['pid'] for r in hit}
        out.append({'c':code,'t':name,'q':len(hit),'p':len(papers),'n':len(pids),'pct':round(100*len(papers)/len(pids))})
    out.sort(key=lambda x:(-x['pct'],-x['q']))
    return out,len(pids)
pre,np_=comp(lambda r:'पूर्व' in idx[r['pid']]['title'])
m2,nm=comp(lambda r:re.fullmatch(r'gr[bc]20\d\dm2',r['pid']))
for t,n in ((pre,np_),(m2,nm)):
    print('papers',n)
    for x in t[:26]: print(f"  {x['pct']:3d}% {x['p']}/{x['n']} q{x['q']:3d} {x['t']}")
json.dump({'pre':pre,'m2':m2},open('entities.json','w'),ensure_ascii=False)
