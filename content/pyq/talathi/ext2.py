import pymupdf as fitz,re,json,subprocess,sys
def green(f):
    d=fitz.open(f);out=[];cur=None
    for pi,p in enumerate(d):
        it=[]
        for b in p.get_text('dict')['blocks']:
            if b['type']!=0: it.append((b['bbox'][1],b['bbox'][0],'IMG',b['bbox']));continue
            for l in b['lines']:
                for s in l['spans']:
                    c=s['color'];r,g,bl=(c>>16)&255,(c>>8)&255,c&255
                    col='G' if g>r+40 and g>bl+20 else 'R' if r>g+80 and r>bl+80 else 'K'
                    it.append((s['bbox'][1],s['bbox'][0],col,s['text']))
        it.sort(key=lambda x:x[0])
        for y,x,col,t in it:
            if col=='IMG':
                w,h=t[2]-t[0],t[3]-t[1]
                if cur and w>22 and h>18 and w<500 and h<400 and x<330: cur['img'].append([pi]+[round(v) for v in t])
                continue
            m=re.match(r'\s*Q\.\s?(\d+)',t)
            if m and x<120 and col=='K': cur={'n':int(m[1]),'g':[], 'r':[], 'img':[],'pg':pi,'y':y};out.append(cur);continue
            if cur is None: continue
            m=re.match(r'\s*([1-4])\s*\.',t)
            if m and col in 'GR' and x<330: cur['g' if col=='G' else 'r'].append(int(m[1]))
    return out
def text(f):
    s=subprocess.run(['pdftotext','-layout',f,'-'],capture_output=True,text=True).stdout
    s=s.replace('\f','\n');L=[]
    for l in s.split('\n'):
        l=re.sub(r'\s{6,}(Question Type|Question ID|Option \d ID|Status|Chosen Option|Marks)\b.*','',l)
        if re.match(r'\s*(Question Type|Question ID|Option \d ID|Status|Chosen Option|Marks)\s*:',l): continue
        if re.match(r'^\s*[A-Za-z]{1,3}\s*$',l) and len(l)>40: continue
        l=re.sub(r'(\s{2,}[A-Za-z]{1,5})+\s*$',lambda m:'' if re.fullmatch(r'(\s*(Pr|ac|oa|nl|ow|D|d|p|Ap|tic|e|eE|xa|m|re|pa|ra|ti|on|io|n|at|ar|ep|P|E|am|ex|x|a|r|t|i|o|w|l|ct|ice|A))+\s*',m[0]) else m[0],l)
        L.append(l.rstrip())
    qs=[];cur=None;o=None
    for l in L:
        m=re.match(r'^\s{0,12}Q\.\s?(\d+)\s*(.*)',l)
        if m: cur={'n':int(m[1]),'q':[m[2]],'o':[]};qs.append(cur);o=None;continue
        if cur is None or not l.strip(): continue
        x=re.sub(r'^\s*Ans\s+','   ',l);a=x!=l
        m=re.match(r'^\s*([1-4])\.\s*(.*)$',x)
        if m and (a or o is not None or int(m[1])>1) and len(cur['o'])==int(m[1])-1: cur['o'].append(m[2]);o=1;continue
        if a: o=1;continue
        if re.match(r'\s*(Section|Comprehension|SubQuestion)\b',l): cur.setdefault('sec',[]).append(l.strip());o=None;cur['x']=1;continue
        if cur.get('x'): cur.setdefault('post',[]).append(l.strip());continue
        (cur['o'].__setitem__(-1,(cur['o'][-1]+' '+l.strip()).strip()) if o and cur['o'] else cur['q'].append(l.strip()))
    return qs
J=[(r'(^|[\s(‘\'"-])((?:[क-ह]्)*(?:[क-ह]िं|इं|उं|आं|कें|फें|अॅ|एकू|कु|कृ|कू|के|फे|फै|फु|फू|हृ|कै|पैं|चैं|मैं|लिं|ऊं|ओॲ|दृ|रु)) (?=[क-ह])',r'\1\2'),
(r'([क-ह])िं (?=[क-ह])',r'\1िं'),(r'(र्[क-ह]ि) (?=[क-ह])',r'\1'),(r'ू न(?![ऀ-ॿ])','ून'),(r'के (?=(तील|ने|चे|चा|ची|च्या|ला|त|वर|वारी|साठी|द्वारे|कडे|मध्ये|नुसार|शी|ली|ले|ल्या|च)(?![ऀ-ॿ]))','के'),
(r'(ृ|कु|फु) (?=[तष्टळमट][ऀ-ॿ]*)',r'\1'),(r' ([,.?!])(?=\s|$)',r'\1')]
def fix(s):
    s=re.sub(r'\s+',' ',s).strip()
    s=re.sub(r'\s*(Question|Option \d) ID : \d+','',s)
    for _ in range(2):
        for a,b in J: s=re.sub(a,b,s)
    return re.sub(r'\s+D$','',s.strip()) #STRIPD
if __name__=='__main__':
  for f,o in [("19 Aug 3rd Shift talathi response sheet.pdf",'a'),("_5 Sept 2nd Shift Talathi response sheet.pdf",'b'),("10 sept 3rd Shift Talathi response sheet.pdf",'c')]:
    g,t=green(f),text(f); assert [x['n'] for x in g]==[x['n'] for x in t],(len(g),len(t))
    out=[]
    for i,(a,b) in enumerate(zip(g,t)):
        ga=sorted(set(a['g']))
        out.append({'i':i+1,'n':a['n'],'q':fix(' '.join(b['q'])),'o':[fix(x) for x in b['o']],'a':ga[0]-1 if len(ga)==1 else None,'g':ga,'img':a['img'],'post':b.get('sec',[])+b.get('post',[])})
    json.dump(out,open(o+'.json','w'),ensure_ascii=False,indent=0)
    print(f,len(out),'noans',[x['i'] for x in out if x['a'] is None],'opt',[x['i'] for x in out if len(x['o'])!=4 or not all(x['o'])],'img',[x['i'] for x in out if x['img']])
