"""OCR मधून थेट (स्वयंचलित) पेपर तयार करा — प्राथमिक आवृत्ती, हाताने तपासणी बाकी.
usage: OCR_DIR=... python3 -I build_auto.py <paper-id> <parsed.json>
प्रश्न: gc_parse2.py चे आउटपुट • उत्तरे: आयोगाची अंतिम उत्तरतालिका (संच A) • रद्द प्रश्न वगळले.
जिथे मराठी OCR अस्पष्ट आहे तिथे इंग्रजी आवृत्ती; आकृतीवर आधारित / अपूर्ण प्रश्न वगळले.
"""
import json, re, sys, os

ROOT = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(ROOT, '..', '..', 'public', 'pyq')
KEYS = {**json.load(open(os.path.join(ROOT, 'gc_keys.json'), encoding='utf-8')),
        **{('pre' + k): v for k, v in json.load(open(os.path.join(ROOT, 'pre_keys.json'), encoding='utf-8')).items()}}
if os.path.exists(os.path.join(ROOT, 'gbm_keys.json')):
    KEYS.update({('gbm' + k): v for k, v in json.load(open(os.path.join(ROOT, 'gbm_keys.json'), encoding='utf-8')).items()})
PAPERS = json.load(open(os.path.join(ROOT, 'auto_papers.json'), encoding='utf-8'))
SETCOL = {'A': 0, 'B': 1, 'C': 2, 'D': 3}

SUBJ = [
 ('_b', r'\b(series|code[ds]?|coded|arrange|sitting|seated|facing|direction|relation|conclusions? follows?|mirror|odd one|analogy|alphabet|letters?|dice|clock|calendar|puzzle|ranks?|row of|blood relation|assumption|inference|syllogism|venn|missing|next term|pattern)\b'),
 ('ganit', r'(%|\b(ratio|interest|average|speed|profit|loss|area|perimeter|volume|percent|sum of|simple interest|compound|discount|train|km/h|work in|days to|L\.?C\.?M|H\.?C\.?F|square root|digits?|number which|numbers|ages?|years older|cost price|selling price|probability)\b)'),
 ('paryavaran', r'\b(environment\w*|pollution|biodiversity|wildlife|sanctuary|national park|ozone|global warming|climate change|ecosystem|wetland|carbon)\b'),
 ('rajyaghatana', r'\b(article|constitution\w*|parliament|president|governor|panchayat|lok sabha|rajya sabha|legislative|amendment|supreme court|high court|election|fundamental|directive|zilla parishad|gram sabha|municipal|act,? \d{4}|minister)\b'),
 ('arthashastra', r'\b(gdp|bank\w*|rbi|tax\w*|gst|inflation|budget|econom\w*|five year plan|fiscal|monetary|niti|poverty|unemployment|insurance|accounting|ledger|debit|credit|invoice|vat|excise)\b'),
 ('itihas', r'\b(revolt|british|congress|movement|satyagraha|maratha|shivaji|founded|newspaper|reformer|gandhi|samaj|viceroy|governor[- ]general|peshwa|mughal|ancient|medieval|freedom|1857|tilak|phule|ambedkar|dynasty)\b'),
 ('bhugol', r'\b(river|dam|district|mountain|climate|soil|latitude|longitude|crops?|forest|plateau|monsoon|rainfall|ghat|census|population|lake|ocean|island|mineral|coal|port)\b'),
 ('vidnyan', r'\b(element|acid|vitamin|cells?|disease|physics|energy|light|chemical|blood|virus|bacteria|metal|atom|gas|electric\w*|magnet\w*|hormone|organ|protein|computer|internet|software|velocity|force|wave)\b'),
]

SUBJ = SUBJ[1:] + [('buddhimatta', SUBJ[0][1])]
def subject(text):
    t = text.lower()
    for sid, rx in SUBJ:
        if re.search(rx, t): return sid
    return 'samanya'

JUNK_TAIL = re.compile(r'[\s|_.,;:—–\-~=*\'"`]+$')
def clean(s):
    s = s.replace('‍', '').replace('‌', '')
    lines = []
    for l in s.split('\n'):
        l = JUNK_TAIL.sub('', l.strip()).strip(' |')
        l = re.sub(r'\s{2,}', ' ', l)
        if l: lines.append(l)
    out = ''
    for l in lines:
        listy = re.match(r'^([अबकडइई]\.|[a-d]\.|\([a-d]\)|\([ivx]+\)|[ivx]+\.|[A-D]\.|[0-9]{1,2}\)|[A-Z]\s*:)', l)
        out += ('\n' if out and listy else (' ' if out else '')) + l
        if listy and False: pass
    out = re.sub(r'(\s+(रः|र|त|ह|स|”|“|°|\'|"|-|\.|,|:|;|!|\?(?=\s*$)))+\s*$', '', out) if len(out) > 3 else out
    out = out.lstrip('.,:;-—_ ')
    out = re.sub(r'(?<=[ऀ-ॿ])\s+[79]$', '?', out)
    out = re.sub(r'(?<=[ऀ-ॿ])\s+[79](?=\s+[अबकड]\.)', '?', out)
    out = re.sub(r'\bOnly(?=[a-e,])', 'Only ', out)
    out = re.sub(r'\b([a-e]),?and([a-e])\b', r'\1 and \2', out)
    out = re.sub(r'\band([a-e])\b', r'and \1', out)
    out = re.sub(r'\band e\b', 'and c', out); out = re.sub(r'(?<=\b[ab]), e\b', ', c', out)
    out = re.sub(r'\b([a-e]),([a-e])\b', r'\1, \2', out); out = re.sub(r'\b([a-e]),([a-e])\b', r'\1, \2', out)
    out = re.sub(r'\s+([?.,!])', r'\1', out).replace('? ', '? ').strip()
    if out.endswith(' ?'): out = out[:-2] + '?'
    return out

OK_LAT = re.compile(r'^(GST|RBI|GDP|NITI|MPSC|UPSC|ISRO|NASA|WHO|UNO?|ICC|IPL|DNA|RNA|HIV|AIDS|COVID|LPG|CNG|ATM|PAN|KYC|PSI|STI|ASO|BDO|IAS|IPS|PM|CM|km|cm|mm|kg|gm|m|ml|Rs|No|I|II|III|IV|V|VI|X|[A-Z]|[A-Z]{1,4}\d*|\d+\w*)$')
BAD_CH = re.compile(r'[$@#®©™¢£¥§¶^<>\\{}~]')
def suspect(text, marathi):
    if BAD_CH.search(text): return True
    if marathi:
        toks = re.findall(r'[A-Za-z]{2,}', text)
        bad = [t for t in toks if not OK_LAT.match(t)]
        return len(bad) > 0
    return bool(re.search(r'[ऀ-ॿ]', text))

FIG = re.compile(r'(वर्तुळालेख|स्तंभालेख|रेखालेख|खालील तक्त्या|pie[- ]chart|bar graph|chart\b|आकृती|आकृत्या|चित्र|figure|diagram|picture|graph|आलेख|नकाशा|map\b)', re.I)

def build(pid, parsed):
    meta = PAPERS[pid]; key = KEYS[meta['key']]; col = SETCOL[meta.get('set', 'A')]
    qs = json.load(open(parsed, encoding='utf-8'))
    out, cancelled, skipped, eng = [], [], [], 0
    for q in qs:
        n = q['n']; k = key.get(str(n))
        if not k: skipped.append(n); continue
        a = k[col]
        if a == '#': cancelled.append(n); continue
        if a not in '1234': skipped.append(n); continue
        mr, mo = clean(q.get('mr', '')), [clean(x) for x in q.get('mo', [])]
        en, eo = clean(q.get('en', '')), [clean(x) for x in q.get('eo', [])]
        mr_ok = mr and len(mo) == 4 and all(mo) and not suspect(mr + ' ' + ' '.join(mo), True)
        en_ok = en and len(eo) == 4 and all(eo) and not suspect(en + ' ' + ' '.join(eo), False)
        if FIG.search(mr + ' ' + en): skipped.append(n); continue
        if mr_ok: text, opts = mr, mo
        elif en_ok: text, opts = en, eo; eng += 1
        else: skipped.append(n); continue
        if len(set(opts)) < 4 or len(text) < 8: skipped.append(n); continue
        if any(re.fullmatch(r'[a-z]{1,2}|[—–=\-]+', o.strip()) for o in opts) or re.search(r'\d\)\s*[—=]', text): skipped.append(n); continue
        item = {'n': n, 's': subject(en or text), 'q': text, 'o': opts, 'a': int(a) - 1}
        if en_ok and len(set(eo)) == 4: item['qe'], item['oe'] = en, eo
        out.append(item)
    note = (f"स्रोत: MPSC प्रश्नपत्रिका (संच {meta.get('set', 'A')}) व {meta.get('keytxt', 'आयोगाची अंतिम उत्तरतालिका')}. "
            f"प्राथमिक आवृत्ती (स्कॅनमधून स्वयंचलित) — तपासणी सुरू." +
            (f" रद्द प्रश्न {', '.join(map(str, cancelled))} वगळले." if cancelled else '') +
            (f" आकृती/अस्पष्ट {len(skipped)} प्रश्न सध्या वगळले." if skipped else ''))
    has_en = sum(1 for x in out if 'qe' in x)
    paper = {'langs': ['mr', 'en'] if has_en >= len(out) * 0.5 else ['mr'], 'id': pid, 'title': meta['title'], 'short': meta['short'], 'exams': meta.get('exams', ['mpscb', 'talathi', 'zp']),
             'date': meta['date'], 'mins': meta.get('mins', 60), 'neg': 0.25, 'note': note, 'draft': True, 'q': out}
    if len(out) < 40:
        print(f'{pid}: फक्त {len(out)} स्वच्छ प्रश्न — सध्या जोडला नाही'); remove(pid); return
    json.dump(paper, open(os.path.join(PUB, pid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    ip = os.path.join(PUB, 'index.json'); idx = json.load(open(ip, encoding='utf-8'))
    entry = {k: paper[k] for k in ('id', 'title', 'short', 'exams', 'date', 'mins', 'neg', 'note', 'draft', 'langs')}
    entry['count'] = len(out); entry['file'] = f'pyq/{pid}.json'
    idx = [x for x in idx if x['id'] != pid] + [entry]
    idx.sort(key=lambda x: x['date'], reverse=True)
    json.dump(idx, open(ip, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{pid}: {len(out)} प्रश्न (इंग्रजी {eng}, EN आवृत्ती {has_en}), रद्द {len(cancelled)}, वगळले {len(skipped)}')

def remove(pid):
    ip = os.path.join(PUB, 'index.json'); idx = json.load(open(ip, encoding='utf-8'))
    json.dump([x for x in idx if x['id'] != pid], open(ip, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    f = os.path.join(PUB, pid + '.json')
    if os.path.exists(f): os.remove(f)

if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2])
