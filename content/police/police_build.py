"""Build app PYQ JSON for a Police Bharti paper from parsed OCR + official key.
usage: python3 -I police_build.py <pid> <parsed.json> <key.json> <meta.json-key>
Writes ../sarav/public/pyq/<pid>.json and updates index.json. Draft quality.
"""
import json, re, sys, os

pid, parsed, keyf, mk = sys.argv[1:5]
ROOT = '/home/claude/sarav/public/pyq'
META = json.load(open('/home/claude/police/meta.json', encoding='utf-8'))[mk]
K = list(json.load(open(keyf, encoding='utf-8')).values())[0]
key = K['key']
qs = json.load(open(parsed, encoding='utf-8'))

MAR = r'(समानार्थी|विरुद्धार्थी|विरूद्धार्थी|संधी|समास|वाक्प्रचार|म्हण|अलंकार|विभक्ती|प्रयोग|काळ|शब्दाची जात|नाम|सर्वनाम|विशेषण|क्रियापद|क्रियाविशेषण|उभयान्वयी|शब्दयोगी|केवलप्रयोगी|प्रत्यय|उपसर्ग|अनेकवचन|एकवचन|लिंग|शुद्ध शब्द|अशुद्ध|शुद्धलेखन|वाक्याचा प्रकार|वाक्यप्रकार|विरामचिन्ह|अव्यय|वृत्त|छंद|रस|भाववाचक|ध्वनी|स्वर|व्यंजन|अर्थ ओळखा|अर्थ सांगा|ग्रंथ|लेखक|कवी|टोपणनाव)'
BUD = r'(मालिका|प्रश्नचिन्ह|सांकेतिक|सांकेतीक|नाते|दिशा|आकृती|घड्याळ|दिनदर्शिका|वार होता|वार असेल|(?<!अनु)क्रम(?!े)|रांगेत|वेगळा पर्याय|गटात न बसणारा|विसंगत|जोडी ओळखा|अक्षरगट|[A-Z]{2,}\s*,\s*[A-Z]{2,}|\d+\s*,\s*\d+\s*,\s*\d+)'
GAN = r'(\d+\s*%|टक्के|व्याज|सरासरी|गुणोत्तर|प्रमाण|नफा|तोटा|किंमत|वेग|किमी|तास|दिवसात|क्षेत्रफळ|परिमिती|घनफळ|वर्ग|घन|बेरीज|वजाबाकी|गुणाकार|भागाकार|लसावि|मसावि|अपूर्णांक|दशांश|संख्या|वय|वर्षांनी|रुपये|₹|=\s*\?|\d\s*[x×+\-÷/]\s*\d)'
def subject(t):
    if re.search(BUD, t): return 'buddhimatta'
    if re.search(MAR, t): return 'marathi'
    if re.search(GAN, t): return 'ganit'
    return 'samanya'

LAT_OK = re.compile(r'^(GST|RBI|GDP|NITI|ISRO|NASA|WHO|UNO?|ICC|IPL|DNA|RNA|HIV|AIDS|COVID|LPG|CNG|ATM|PAN|KYC|SIM|SEBI|NATGRID|RFID|BNS|BNSS|BSA|IPC|CRPC|FIR|CID|CBI|NIA|ATS|SRPF|CRPF|BSF|CISF|ITBP|NSG|SPG|DGP|IGP|ADGP|SP|DSP|PSI|API|PI|AI|UPI|NEFT|RTGS|IMPS|OTP|URL|USB|CPU|RAM|ROM|LED|LCD|GPS|WiFi|Wi-Fi|Gemini|ChatGPT|Google|Apple|Amazon|Microsoft|Tap|[A-Z]|[A-Z]{1,5}\d*|\d+\w*|km|cm|kg|m|ml|Rs|i|ii|iii|iv|v|vi|a|b|c|d|x|y|z|Wi-Fi|WiFi|Al|Tap|Vowels|Answer|Key)$')
BAD = re.compile(r'[$@#®©™¢£¥§¶^<>\\{}~]|\?{2,}')
def clean(s):
    if os.environ.get('HAND'): return re.sub(r'\s+', ' ', s).strip()
    s = s.replace('|', ' ')
    s = re.sub(r'\[\s*[A-D]\s*\]?\s*$', '', s)
    if '?' in s:
        h, t = s.rsplit('?', 1)
        if t.strip() and (re.search(r'[A-Za-z]{2,}|[^\sऀ-ॿ0-9,.]', t) or len(t.strip()) < 6): s = h + '?'
    s = re.sub(r'\s+', ' ', s).strip(' .,;:-—_|[]\'"”“’‘')
    s = re.sub(r'(?<=[ऀ-ॿ])\s+7$', '?', s)
    s = re.sub(r'\s+([?.,!])', r'\1', s)
    s = re.sub(r'^\s*[:.]+\s*', '', s)
    return s.strip()
MRK = re.compile(r'(^|\s)[0-9०-९a-dA-D8&अबकडय]\s?\)(\s|$)')
FIGR = re.compile(r'(आकृती|आकृत्या|चित्र|दाखविलेला|आलेख|नकाशा|चिन्ह काय|हे चिन्ह|खालील चिन्ह)')
INL = re.compile(r'\((?:A|B|C|D|8|९|0|१)\)')
def junky(s, opt=False):
    if not s: return True
    if MRK.search(s): return True
    if not opt and (FIGR.search(s) or INL.search(s)): return True
    if opt and re.search(r'[A-Za-z]\d|\d[A-Za-z]|^[A-Z]{2}$|^[a-z]{1,3}$|\(\d+\)|/\s*:|\barte\b', s): return True
    if opt and len(s) <= 2 and not re.search(r'[0-9०-९]', s) and not re.match(r'^[A-Za-z]$', s): return True
    if BAD.search(s): return True
    toks = re.findall(r'[A-Za-z][A-Za-z\-]*', s)
    if sum(1 for t in toks if not LAT_OK.match(t)) > (1 if not opt else 0): return True
    if opt and (len(s) > 90 or '?' in s): return True
    if not opt and (len(s) < 8 or len(s) > 420): return True
    return False

out, skip = [], []
for q in qs:
    n = q['n']
    if not (1 <= n <= 100): continue
    a = key[n - 1]
    if a in ('#', '-', '') or '/' in a: skip.append((n, 'key')); continue
    if not q.get('ok'): skip.append((n, 'parse')); continue
    stem = clean(q['q']); opts = [clean(o) for o in q['o']]
    if not os.environ.get('HAND') and (junky(stem) or any(junky(o, True) for o in opts)) or len(set(opts)) < 4:
        skip.append((n, 'ocr')); continue
    sj = subject(stem + ' ' + ' '.join(opts))
    if sj == 'ganit' and sum(bool(re.search(r'[0-9०-९]', o)) for o in opts) < 3: sj = 'marathi' if re.search(MAR, stem) else 'samanya'
    if sj == 'marathi' and not re.search(MAR, stem): sj = 'samanya'
    if not os.environ.get('HAND') and sj in ('ganit', 'buddhimatta') and any(not LAT_OK.match(t) for t in re.findall(r'[A-Za-z][A-Za-z\-]*', stem)):
        skip.append((n, 'ocr')); continue
    out.append({'n': n, 's': sj, 'q': stem, 'o': opts, 'a': 'ABCD'.index(a)})
seen = set(); out = [q for q in out if not (q['n'] in seen or seen.add(q['n']))]
nk = sum(1 for n, r in skip if r == 'key')
note = (f"स्रोत: {META['srcq']} (संच {K['set']}) • उत्तरे: {K['src']}. {'अस्पष्ट स्कॅनवरून प्रश्न हाताने टाईप केले — तपासणी सुरू. ' if os.environ.get('HAND') else 'प्राथमिक आवृत्ती (स्कॅनमधून स्वयंचलित) — तपासणी सुरू. '}"
        f"{'बोनस/दुहेरी उत्तराचे ' + str(nk) + ' प्रश्न वगळले. ' if nk else ''}{'अस्पष्ट / आकृतीवर आधारित' if os.environ.get('HAND') else 'अस्पष्ट स्कॅनमुळे'} {100 - len(out) - nk} प्रश्न सध्या वगळले.")
paper = {'langs': ['mr'], 'id': pid, 'title': META['title'], 'short': META['short'], 'exams': ['police'],
         'date': META['date'], 'mins': 90, 'neg': 0, 'note': note, 'draft': True, 'q': out}
json.dump(paper, open(f'{ROOT}/{pid}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
idx = json.load(open(f'{ROOT}/index.json', encoding='utf-8'))
idx = [p for p in idx if p['id'] != pid]
e = {k: v for k, v in paper.items() if k != 'q'}; e['count'] = len(out); e['file'] = f'pyq/{pid}.json'
idx.append(e)
json.dump(idx, open(f'{ROOT}/index.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
from collections import Counter
print(pid, 'kept', len(out), 'skip', Counter(r for _, r in skip), Counter(q['s'] for q in out))
