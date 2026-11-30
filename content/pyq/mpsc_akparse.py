import sys,re,json,subprocess
def parse(pdf):
    t=subprocess.run(['pdftotext','-layout',pdf,'-'],capture_output=True,text=True).stdout
    key={}
    for l in t.split('\n'):
        toks=re.findall(r'(?<![\w/])(\d{1,3}|#)(?![\w/,])',l)
        # rows look like: q a b c d  [q a b c d]
        for i in range(0,len(toks)-4,5):
            g=toks[i:i+5]
            if g[0].isdigit() and all(x in '1234#' and len(x)==1 for x in g[1:]):
                key[g[0]]=g[1:]
    return key
if __name__=='__main__':
    k=parse(sys.argv[1]); print(len(k), sorted(map(int,k))[:3], sorted(map(int,k))[-3:]); print(k.get('1'),k.get('26'),k.get('100'))
