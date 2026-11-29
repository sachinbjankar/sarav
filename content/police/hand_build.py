"""Build paper from hand-typed questions: handq/<k>.txt lines n|q|A|B|C|D, key keys/<k>.json
usage: hand_build.py <pid> <k> [extra parsed.json to merge]"""
import json, sys, subprocess
pid, k = sys.argv[1:3]
qs = []
for l in open(f'handq/{k}.txt', encoding='utf-8'):
    if not l.strip(): continue
    p = l.rstrip('\n').split('|'); assert len(p) == 6, p
    qs.append({'n': int(p[0]), 'q': p[1], 'o': p[2:6], 'ok': True})
json.dump(qs, open(f'parsed_hand_{k}.json', 'w'), ensure_ascii=False)
subprocess.run(['python3', '-I', 'police_build.py', pid, f'parsed_hand_{k}.json', f'keys/{k}.json', k], check=True)
