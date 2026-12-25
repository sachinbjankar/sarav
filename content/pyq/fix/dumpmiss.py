import json,sys,os
for pid in sys.argv[1:]:
    d=json.load(open(f'/home/claude/sarav/public/pyq/{pid}.json')); ef=f'/home/claude/sarav/public/pyq/{pid}.ex.json'
    e=json.load(open(ef)) if os.path.exists(ef) else {}
    print('##',pid)
    for q in d['q']:
        if str(q['n']) in e: continue
        print(f"{q['n']}|{q['s']}|{q['q']}|"+' / '.join(f"({i+1}){o}" for i,o in enumerate(q['o']))+f"|A={q['a']+1}"+(f"|img" if q.get('img') else '').replace('\n',' '))
