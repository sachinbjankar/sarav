import json,sys
d=json.load(open(f'/home/claude/sarav/public/pyq/{sys.argv[1]}.json'))
for q in d['q']:
    print(f"{q['n']}|{q['s']}|{q['q']}|"+' / '.join(f"({i+1}){o}" for i,o in enumerate(q['o']))+f"|A={q['a']+1}".replace('\n',' '))
