"""Parse OCR'd MPSC bilingual booklet pages into questions.
usage: python3 -I gc_parse.py <first_page> <last_page> <out.json>
Each question: n, mr (stem), mo (4 options), en (stem), eo (4 options), pages, raw
"""
import re, sys, json, csv

import os
OCR = os.environ.get('OCR_DIR', '/home/claude/gc/ocr')
a, b, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
DEV = str.maketrans('०१२३४५६७८९', '0123456789')
dev = lambda s: sum(1 for c in s if 'ऀ' <= c <= 'ॿ')
lat = lambda s: sum(1 for c in s if c.isascii() and c.isalpha())

JUNK = re.compile(r'(SPACE FOR ROUGH|कच्च्या कामासाठी|mpscmaterial|P\.?T\.?O|^\W{0,3}[A-Z]\d{2}\s+\d+\s+[A-Z]?\W*$|^\W{0,3}[A-Z]?\s*\d{1,2}\s+[A-Z]\d{2}\W*$)', re.I)
lines = []  # (page, text)
for p in range(a, b + 1):
    try:
        t = open(f'{OCR}/{p}.txt', encoding='utf-8').read()
    except FileNotFoundError:
        print('missing page', p); continue
    for l in t.split('\n'):
        s = l.strip()
        if not s or JUNK.search(s): continue
        if len(s) <= 3 and not re.match(r'^\(\d\)', s): continue
        lines.append((p, s))

# split by question numbers: longest increasing run of numbered lines
FIX = str.maketrans({'S':'5','O':'0','o':'0','l':'1','I':'1','B':'8','b':'6'})
num_re = re.compile(r'^[\'"‘“|_\-—–.:*•~\s]{0,4}([0-9०-९SOolIBb]{1,3})\s*[.,।:]\s*[*•.\s]*(?:0\s+)?(.*)$')
cand = []
for i, (p, s) in enumerate(lines):
    m = num_re.match(s)
    if not m: continue
    tok = m.group(1)
    if not any(c.isdigit() or 'ऀ' <= c <= 'ॿ' for c in tok): continue
    try: k = int(tok.translate(DEV).translate(FIX))
    except ValueError: continue
    if 1 <= k <= 200 and (len(m.group(2)) > 6 or k <= 9): cand.append((i, k, m.group(2)))
# LIS on k (strictly increasing, gap <= 4)
best = [1]*len(cand); prev = [-1]*len(cand)
for j in range(len(cand)):
    for i in range(j):
        if 0 < cand[j][1] - cand[i][1] <= 12 and best[i] + 1 > best[j]:
            best[j] = best[i] + 1; prev[j] = i
j = max(range(len(cand)), key=lambda x: best[x]) if cand else -1
chain = []
while j != -1: chain.append(cand[j]); j = prev[j]
chain.reverse()
qs = []
for ci, (i, k, rest) in enumerate(chain):
    end = chain[ci + 1][0] if ci + 1 < len(chain) else len(lines)
    body = ([rest] if rest else []) + [s for _, s in lines[i + 1:end]]
    qs.append({'n': k, 'lines': body, 'pages': sorted({p for p, _ in lines[i:end]})})

opt_re = re.compile(r'\(\s*([1-4१-४])\s*\)')
def split_opts(text):
    parts = opt_re.split(text)
    # parts: [pre, '1', o1, '2', o2, ...]
    res = {}
    for i in range(1, len(parts) - 1, 2):
        k = int(parts[i].translate(DEV))
        res.setdefault(k, parts[i + 1].strip())
    return [res.get(k, '').strip(' ;,') for k in (1, 2, 3, 4)]

for q in qs:
    L = q['lines']
    # find option groups: a line (or two consecutive lines) containing (1) .. up to (4)
    groups = []
    i = 0
    while i < len(L):
        if opt_re.search(L[i]) and re.search(r'\(\s*[1१]\s*\)', L[i]):
            j = i; buf = L[i]
            while not re.search(r'\(\s*[4४]\s*\)', buf) and j + 1 < len(L) and j - i < 4:
                j += 1; buf += ' ' + L[j]
            groups.append((i, j, buf)); i = j + 1
        else:
            i += 1
    q['ngroups'] = len(groups)
    if len(groups) >= 2:
        g1, g2 = groups[0], groups[1]
        stem1 = ' \n'.join(L[:g1[0]]); stem2 = ' \n'.join(L[g1[1] + 1:g2[0]])
        o1 = split_opts(g1[2]); o2 = split_opts(g2[2])
    elif len(groups) == 1:
        g1 = groups[0]; stem1 = ' \n'.join(L[:g1[0]]); stem2 = ''; o1 = split_opts(g1[2]); o2 = ['', '', '', '']
    else:
        stem1 = ' \n'.join(L); stem2 = ''; o1 = o2 = ['', '', '', '']
    # language assignment
    if dev(stem1 + ''.join(o1)) >= lat(stem1 + ''.join(o1)) or not stem2:
        q['mr'], q['mo'], q['en'], q['eo'] = stem1, o1, stem2, o2
    else:
        q['mr'], q['mo'], q['en'], q['eo'] = stem2, o2, stem1, o1
    q['raw'] = '\n'.join(L)
    del q['lines']

json.dump(qs, open(out, 'w'), ensure_ascii=False, indent=1)
bad = [q['n'] for q in qs if q['ngroups'] < 2 or '' in q['mo']]
missing = sorted(set(range(1, (qs[-1]['n'] if qs else 0) + 1)) - {q['n'] for q in qs})
print('missing numbers', missing)
print(f'questions {len(qs)} / last n {qs[-1]["n"] if qs else None}; need review: {bad}')
