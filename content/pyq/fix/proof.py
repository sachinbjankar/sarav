"""सर्व पेपरमधील ठरावीक स्कॅन-चुका आपोआप दुरुस्त (फक्त खात्रीचे बदल; उत्तर/क्रम बदलत नाही)."""
import glob, json, os, re, collections
P = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'public', 'pyq')
W = [('संबिधान','संविधान'),('बिधान','विधान'),('बिचार','विचार'),('बरील','वरील'),('बिपणन','विपणन'),('बिकास','विकास'),('बिकसित','विकसित'),('बिविध','विविध'),
     ('दस्ताबेज','दस्तावेज'),('अहबाल','अहवाल'),('प्रबासी','प्रवासी'),('ड़','ड'),('क॒','क'),('ड॒','ड'),('क॑','क'),('्््','्'),('््','्'),('आणिक ','आणि क '),('राष्ट्रपतिच्या','राष्ट्रपतींच्या')]
c = collections.Counter()
def quotes(t):
    return re.sub(r"(?<![\wऀ-ॿ’'])([“‘'\"])([^“”‘’'\"\n]{1,70})(['’”\"])(?![\wऀ-ॿ])", lambda m: f'‘{m[2]}’' if (m[1], m[3]) not in (('“','”'),('‘','’')) else m[0], t)
def text(t):
    if not isinstance(t, str): return t
    o = t
    for a, b in W: t = t.replace(a, b)
    t = re.sub(r'आणि([अबकड])(?![ऀ-ॿ])', r'आणि \1', t)
    t = re.sub(r'(?<=[अबकड]),(?=[अबकड](?![ऀ-ॿ]))', ', ', t)
    t = quotes(t)
    if t != o: c['text'] += 1
    return t
MK = re.compile(r'\(\s?([abcd७9०0८8वपत५4])\)?(?=\s)')
def markers(t):
    m = list(MK.finditer(t))
    if not 2 <= len(m) <= 4 or not any(x[1] not in 'abcd' for x in m): return t
    if any(x[1] in 'abcd' and x[1] != 'abcd'[i] for i, x in enumerate(m)) or m[0][1] != 'a': return t
    out, p = '', 0
    for i, x in enumerate(m):
        out += t[p:x.start()].rstrip() + '\n(' + 'abcd'[i] + ')'; p = x.end()
    c['markers'] += 1
    return out + t[p:]
for f in glob.glob(P + '/*.json'):
    if f.endswith('.ex.json') or f.endswith('index.json'): continue
    d = json.load(open(f, encoding='utf-8'))
    if not isinstance(d, dict) or 'q' not in d: continue
    s = json.dumps(d, ensure_ascii=False)
    for q in d['q']:
        t = text(q['q'])
        n = re.sub(r'\s*पर्यायी उत्तरे\s*:?\s*$', '', t); c['tail'] += n != t
        q['q'] = markers(n).strip()
        q['o'] = [text(o) for o in q['o']]
    if json.dumps(d, ensure_ascii=False) != s:
        c['papers'] += 1; json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(dict(c))
