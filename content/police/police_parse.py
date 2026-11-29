"""Parse OCR'd Maharashtra Police Bharti question-paper pages into questions.
usage: python3 -I police_parse.py <ocr_dir> <out.json> [first_page] [last_page]
Output: [{n, q, o:[4], pages, ok}]  (ok = all 4 options found)
"""
import re, sys, json, glob, os

d, out = sys.argv[1], sys.argv[2]
pages = sorted(glob.glob(os.path.join(d, 'p-*.txt')), key=lambda p: int(re.findall(r'(\d+)\.txt$', p)[0]))
if len(sys.argv) > 3:
    a, b = int(sys.argv[3]), int(sys.argv[4])
    pages = [p for p in pages if a <= int(re.findall(r'(\d+)\.txt$', p)[0]) <= b]
DEV = str.maketrans('०१२३४५६७८९', '0123456789')
JUNK = re.compile(r'(Made with Xodo|Scanned with|CamScanner|OKEN Scanner|mahabharti|MahaBharti|कच्च्या कामासाठी|P\.?T\.?O)', re.I)
SKIP = os.environ.get('SKIP_UNTIL')
lines = []
for pf in pages:
    pn = int(re.findall(r'(\d+)\.txt$', pf)[0])
    for l in open(pf, encoding='utf-8').read().split('\n'):
        s = l.strip()
        if not s or JUNK.search(s) or len(s) <= 2: continue
        lines.append((pn, s))
if SKIP:
    for ix, (_, s) in enumerate(lines):
        if re.search(SKIP, s): lines = lines[ix + 1:]; break

FIX = str.maketrans({'S': '5', 'O': '0', 'o': '0', 'l': '1', 'I': '1', 'B': '8', '|': '1'})
num_re = re.compile(r'^[\'"‘“|_\-—–.:*•~\s]{0,4}(?:प्रश्न\s*(?:क्र\.?)?\s*|प्र\s*\.?\s*|[QO0Ｑ]\s*[.,:]?\s*(?:No\.?)?\s*)?([0-9०-९SOolI|]{1,3})\s*[.,।:)\]]\s*[:*•.\s-]*(.*)$')
if os.environ.get('QPAREN'):
    num_re = re.compile(num_re.pattern.replace('~\\s]{0,4}', '~\\s(]{0,4}', 1))
cand = []
for i, (p, s) in enumerate(lines):
    m = num_re.match(s)
    if not m: continue
    tok = m.group(1)
    if not any(c.isdigit() for c in tok.translate(DEV)): continue
    try: k = int(tok.translate(DEV).translate(FIX))
    except ValueError: continue
    rest = m.group(2)
    if 1 <= k <= 100 and (len(rest) > 5 or k <= 9): cand.append((i, k, rest))
def lis(cs):
    best = [1] * len(cs); prev = [-1] * len(cs)
    for j in range(len(cs)):
        for i in range(max(0, j - 60), j):
            g = cs[j][1] - cs[i][1]
            if 0 < g <= 12 and cs[j][0] > cs[i][0] and best[i] + 1 > best[j]:
                best[j] = best[i] + 1; prev[j] = i
    j = max(range(len(cs)), key=lambda x: (best[x], -x)) if cs else -1
    ch = []
    while j != -1: ch.append(cs[j]); j = prev[j]
    return ch[::-1]
if os.environ.get('PERPAGE'):
    chain = []
    for pg in sorted({lines[i][0] for i, _, _ in cand}):
        chain += lis([c for c in cand if lines[c[0]][0] == pg])
else:
    chain = lis(cand)

# option marker families: each is list of 4 regexes (A,B,C,D)
def fam(xs): return [re.compile(x) for x in xs]
L = r'(?:(?<=\s)|^)'
FAMS = [
    fam([L + r'[\(\[{]\s*[Aa]\s*[\)\]}]', L + r'[\(\[{]\s*[Bb8]\s*[\)\]}]', L + r'[\(\[{]\s*[Cc(]\s*[\)\]}]', L + r'[\(\[{]\s*[Dd0O]\s*[\)\]}]']),
    fam([L + r'[Aa]\s*[\.\)]', L + r'[Bb8]\s*[\.\)]', L + r'[Cc]\s*[\.\)]', L + r'[Dd]\s*[\.\)]']),
    fam([L + r'[\(\[]?\s*अ\s*[\)\.]', L + r'[\(\[]?\s*ब\s*[\)\.]', L + r'[\(\[]?\s*क\s*[\)\.]', L + r'[\(\[]?\s*ड\s*[\)\.]']),
    fam([L + r'A\s*[.,L]', L + r'[B७8]\s*[.,]', L + r'[C(]\s*[.,]', L + r'(?:D|1\)|0|\[\)|1\))\s*[.,]']),
    fam([L + r'[\(\[]\s*[1१]\s*[\)\]]', L + r'[\(\[]\s*[2२]\s*[\)\]]', L + r'[\(\[]\s*[3३]\s*[\)\]]', L + r'[\(\[]\s*[4४]\s*[\)\]]']),
    fam([L + r'[1१]\s*[\)]', L + r'[2२]\s*[\)]', L + r'[3३]\s*[\)]', L + r'[4४]\s*[\)]']),
]

GEN = [re.compile(r'(?:(?<=\s)|^)[\(\[{]\s*[^\s()\[\]{}]\s*[\)\]}]'),
       re.compile(r'(?:(?<=\s)|^)[\(\[]?\s*[अबकडइ]\s*[\)]'),
       re.compile(r'(?:(?<=\s)|^)[A-Da-d8]\s*[\.\)](?=\s)'),
       re.compile(r'(?:(?<=\s)|^)[^\s()\[\]]\)(?=\s)')]
def split_opts(text):
    for F in FAMS:
        pos = []; start = 0
        for rx in F:
            m = rx.search(text, start)
            if not m: break
            pos.append((m.start(), m.end())); start = m.end()
        if len(pos) == 4:
            return text[:pos[0][0]], [text[pos[i][1]:(pos[i + 1][0] if i < 3 else len(text))] for i in range(4)]
    # anchor fallback: line 'अ) A ?) B' then line 'क) C ?) D'
    ma = re.search(r'(?:(?<=\s)|^)[\(]?अ\s?\)(.*?)\n(?:.*?\n)?\s*[\(]?(?:क|व्छ|क्‍)\s?\)(.*?)(?:\n|$)', text)
    if ma:
        sp = re.compile(r'\s+\(?\S{1,2}\s?\)\s+')
        l1 = sp.split(ma.group(1).strip(), maxsplit=1); l2 = sp.split(ma.group(2).strip(), maxsplit=1)
        if len(l1) == 2 and len(l2) == 2:
            return text[:ma.start()], [l1[0], l1[1], l2[0], l2[1]]
    for G in GEN:
        ms = list(G.finditer(text))
        if len(ms) >= 4:
            ms = ms[-4:]
            return text[:ms[0].start()], [text[ms[i].end():(ms[i + 1].start() if i < 3 else len(text))] for i in range(4)]
    return None

def tidy(s):
    s = re.sub(r'\s+', ' ', s).strip(' |;,-—_~')
    s = re.sub(r'\s+([?.,!])', r'\1', s)
    return s

qs = []
for ci, (i, k, rest) in enumerate(chain):
    end = chain[ci + 1][0] if ci + 1 < len(chain) else len(lines)
    body = ' \n'.join(([rest] if rest else []) + [s for _, s in lines[i + 1:end]])
    r = split_opts(' ' + body.replace('\n', ' \n '))
    if r:
        stem, opts = r
        opts = [o.strip(' ').split('\n')[0] if o.strip(' \n') and o.strip(' ').split('\n')[0].strip() else o.strip() for o in opts]
        q = {'n': k, 'q': tidy(stem), 'o': [tidy(o) for o in opts], 'ok': all(tidy(o) for o in opts) and len(tidy(stem)) > 3}
    else:
        q = {'n': k, 'q': tidy(body), 'o': ['', '', '', ''], 'ok': False}
    q['pages'] = sorted({p for p, _ in lines[i:end]})
    qs.append(q)
qs.sort(key=lambda q: q['n'])
seen=set(); qs=[q for q in qs if not (q['n'] in seen or seen.add(q['n']))]
json.dump(qs, open(out, 'w'), ensure_ascii=False, indent=1)
missing = sorted(set(range(1, 101)) - {q['n'] for q in qs})
print(f'{os.path.basename(d)}: found {len(qs)}, ok {sum(q["ok"] for q in qs)}, missing {len(missing)}: {missing[:30]}')
