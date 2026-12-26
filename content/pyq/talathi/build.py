import json,re
P='/home/claude/sarav/public/pyq/'
M={'a':('talathi2023-0819s3','2023-08-19','19 ऑगस्ट 2023 (सत्र 3)'),'b':('talathi2023-0905s2','2023-09-05','5 सप्टेंबर 2023 (सत्र 2)'),'c':('talathi2023-0910s3','2023-09-10','10 सप्टेंबर 2023 (सत्र 3)')}
FQ={('a',87):'एका वस्तूची खरेदी किंमत ₹1,200 आहे आणि विक्री किंमत तिच्या खरेदी किंमतीच्या 5/4 पट आहे. नफा किंवा तोट्याची टक्केवारी शोधा.',
('b',91):'(0.2 × 0.2 × 0.2 − 0.02 × 0.02 × 0.02) ÷ (2 × 2 × 2) चे मूल्य किती आहे?',
('c',77):'एका महिलेने 4 वर्षांसाठी सरळव्याजाच्या वार्षिक 7½% दराने ₹85,000 ची गुंतवणूक केली. तिला 4 वर्षांनंतर मिळणारी रक्कम शोधा.',
('c',97):'जर एका अपूर्णांकाचा छेद 80% ने कमी केला आणि अंश 300% ने वाढवला, तर अपूर्णांक 2/9 होतो. अपूर्णांक किती आहे?'}
FO={('a',89):['52 km/h','72 km/h','200/3 km/h','750/11 km/h'],('b',80):['110/3 m/min','35 m/min','25 m/min','550/17 m/min'],('b',82):['1⅓','1½','2⅓','2½'],
('b',98):['आर्द्रतामापी : दाब','ॲमीटर : विद्युतधारा','पथमापी : अंतर','भूकंपमापी : धरणीकंप'],('c',97):['6/45','1/90','6/72','8/9']}
UL={('a',38):('gorge',),('a',41):('one-man army',),('a',46):('he was playing',),('b',38):('exquisite',),('c',35):('a slap on the wrist',)}
DROP={('a',60),('a',27),('b',90),('c',96),('c',74)}
def tidy(s):
    for a,b in [('कं स','कंस'),('कुं पण','कुंपण'),('कं ठ','कंठ'),('क्रिके ट','क्रिकेट'),('टपटू च्या','टपटूच्या'),('कुं बळे','कुंबळे'),('फं क्शन','फंक्शन'),('फाईइल','फाईल'),('टू ल ','टूल '),('ऑफे न्सेस','ऑफेन्सेस'),('‘ इंव्हे','‘इन्व्हे'),('इंदू र','इंदूर'),('दू र ','दूर '),('फ्रँ चायझी','फ्रँचायझी'),('शके ल','शकेल'),('दुसऱ्याला अपशकु न','दुसऱ्याला अपशकुन'),('तर्क संगत','तर्कसंगत'),('लॅकु ना','लॅकुना'),('कें द्र','केंद्र'),('अक्षरगटएक','एक अक्षरगट'),('राहावे लागते ,','राहावे लागते, '),('पु .ल.','पु. ल.'),('चिं .ढेरे','चिं. ढेरे'),('होतो ,तेव्हा','होतो, तेव्हा'),('I2द्रावण','I₂ द्रावण'),('प्रश्र्न','प्रश्न'),('शब्द- जोडी','शब्दजोडी'),('एकत्र मिळून','एकत्र मिळून'),('गो .नी.','गो. नी.'),('4 या प्रमाणे','4 याप्रमाणे'),('अॅ क्ट','ॲक्ट'),('अॅक्ट','ॲक्ट'),('फे थ','फेथ'),('शिपिं ग','शिपिंग'),('CuSO4','CuSO₄'),(' फिनिक्स','फिनिक्स'),('मोर \'',"मोर'"),('(half- loaf','(half-loaf'),(' !','!')]: s=s.replace(a,b)
    s=re.sub(r'\s+(Pr|Ap|ac)$','',s).replace('राष्ट्रकु ल','राष्ट्रकुल')
    s=re.sub(r"'\s*([^']*?)\s*'",r"'\1'",s) if s.count("'")==2 else s
    s=re.sub(r'\s*(विधाने ?:|विधान ?:|निष्कर्ष ?:(?! ?\()|निष्कर्ष \(I+\) ?:|\(II?\) ?:?(?=[ऀ-ॿ ])|(?<= )[A-D]\) |(?<= )[1-4a-d]\) |\(डाव[ेी]\)|वरील दोन विधान)',lambda m:'\n'+m[0].strip()+(' ' if not m[0].strip().startswith('वरील') else ''),s) if re.search('विधान|डाव',s) else s
    return re.sub(r'[ ]+',' ',s).strip()
def nl(q): # प्रश्नाचे वाक्य वेगळ्या ओळीत
    q=re.sub(r'^((?:Select|Identify|The given|The following|Parts of|In the following|A part|Complete|How will)[^\n]*?(?:blank|word|sentence|proverb|idiom|error|voice|word in the following sentence|options|option|there|contains an error|does NOT contain a spelling error)\.) ',r'\1\n',q)
    return q
tot=0
for k,(pid,date,lab) in M.items():
    ex={};qs=[];E={}
    for l in open(k+'.txt',encoding='utf-8'):
        n,s,w=l.rstrip('\n').split('|',2);E[int(n)]=(s,w)
    for q in json.load(open(k+'.json')):
        i=q['i']
        if (k,i) in DROP: continue
        t=FQ.get((k,i),q['q']);o=FO.get((k,i),q['o']);t=re.sub(r'\s*Ans\b.*$','',t)
        if len(o)!=4:
            m=re.findall(r'(?<!\d)([1-4])\. (.*?)(?= [1-4]\. |$)',re.sub(r'\s+D$','',q['q'].split('Ans',1)[1]));o=[x[1] for x in m]
        t=nl(tidy(t));o=[tidy(x) for x in o]
        for w in UL.get((k,i),()): 
            assert w in t,(k,i,w); t=t.replace(w,f'‘{w}’')
        assert len(o)==4 and all(o) and len(set(o))==4,(k,i,o)
        s,w=E[i]
        qs.append({'n':i,'s':s,'q':t,'o':o,'a':q['a']});ex[str(i)]={'why':w,'bg':'','o':['','','','']}
    d={'langs':['mr'],'id':pid,'title':f"तलाठी भरती 2023 — {lab.replace(' 2023','')}",'short':'तलाठी '+lab.replace(' 2023',''),'exams':['talathi','zp'],'date':date,'mins':120,'neg':0,
     'note':f'स्रोत: महसूल व वन विभाग, तलाठी भरती 2023 — TCS iON प्रतिसाद पत्रिका (Response Sheet), {lab}. उत्तरे: त्या पत्रिकेत TCS ने दाखवलेले योग्य पर्याय. सर्व प्रश्नांना स्पष्टीकरण. {100-len(qs)} प्रश्न पर्याय/उत्तर संदिग्ध असल्याने वगळले. प्रत्येक प्रश्न 2 गुण होते; नकारात्मक गुण नव्हते.','draft':False,'q':qs}
    json.dump(d,open(f'{P}{pid}.json','w'),ensure_ascii=False,separators=(',',':'));json.dump(ex,open(f'{P}{pid}.ex.json','w'),ensure_ascii=False,separators=(',',':'))
    idx=json.load(open(P+'index.json'));idx=[x for x in idx if x['id']!=pid]
    idx.append({**{x:d[x] for x in d if x!='q'},'count':len(qs),'file':f'pyq/{pid}.json'});json.dump(idx,open(P+'index.json','w'),ensure_ascii=False,indent=1)
    tot+=len(qs)
    for q in qs:
        if '\n' in q['q'] or re.search(r'[ऀ-ॿ][ेिुूृं] [क-ह][ािीेो]?(?![ऀ-ॿ])',q['q']+' / '.join(q['o'])): print(k,q['n'],repr(q['q'])[:330],q['o'] if q['s']!='english' else '')
print(tot)
