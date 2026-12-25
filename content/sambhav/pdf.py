"""अंदाज-पेपर 2–6 चे गुलाल-ब्रँडेड PDF (प्रश्नपत्रिका + उत्तरतालिका) — Chromium द्वारे (देवनागरी जोडाक्षरे योग्य दिसावीत म्हणून).
चालवा: python3 content/sambhav/pdf.py  (repo root मधून)"""
import base64, html, json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PYQ = os.path.join(ROOT, 'public', 'pyq')
FS = os.path.join(ROOT, 'node_modules', '@fontsource')
def b64(p): return base64.b64encode(open(p, 'rb').read()).decode()
FONTS = ''.join(
    f"@font-face{{font-family:'{fam}';font-weight:{w};src:url(data:font/woff2;base64,{b64(os.path.join(FS, d, 'files', f'{d}-{sub}-{w}-normal.woff2'))}) format('woff2');unicode-range:{rng};}}"
    for fam, d, ws in [('Mukta', 'mukta', [400, 600, 700]), ('Baloo 2', 'baloo-2', [700, 800]), ('Noto Dev', 'noto-sans-devanagari', [400, 600, 700])]
    for w in ws
    for sub, rng in [('devanagari', 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF'), ('latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD')]
    if os.path.exists(os.path.join(FS, d, 'files', f'{d}-{sub}-{w}-normal.woff2')))
LOGO = open(os.path.join(ROOT, 'public', 'logo.svg')).read()
MR = str.maketrans('0123456789', '०१२३४५६७८९')
L = ['१', '२', '३', '४']
SUBJ = {'itihas': 'इतिहास', 'rajyaghatana': 'राज्यघटना', 'vidnyan': 'विज्ञान', 'arthashastra': 'अर्थव्यवस्था', 'bhugol': 'भूगोल', 'ganit': 'गणित',
        'buddhimatta': 'बुद्धिमत्ता', 'samanya': 'सामान्य ज्ञान / चालू घडामोडी', 'paryavaran': 'पर्यावरण'}
e = html.escape

CSS = FONTS + """
@page{size:A4;margin:16mm 14mm 16mm 14mm}
*{box-sizing:border-box}
body{margin:0;font-family:'Noto Dev','Mukta',sans-serif;color:#1E1B2E;font-size:10.6pt;line-height:1.45}
.hd{display:flex;align-items:center;gap:12px;border-bottom:3px solid #D6246E;padding-bottom:8px;margin-bottom:8px}
.hd svg{width:46px;height:46px;flex:none}
.hd .b{flex:1}
.hd .w{font-family:'Baloo 2';font-weight:800;font-size:24pt;line-height:1;color:#1E1B2E}
.hd .t{font-family:'Baloo 2';font-weight:700;font-size:10.5pt;color:#D6246E}
.hd .r{text-align:right;font-size:9pt;color:#5E5A6E}
.hd .r b{display:block;font-family:'Baloo 2';font-size:12pt;color:#1E1B2E}
h1{font-family:'Baloo 2';font-weight:800;font-size:16pt;margin:6px 0 2px;text-align:center}
.meta{display:flex;justify-content:center;gap:18px;font-weight:600;font-size:10pt;margin-bottom:6px}
.note{border:1.2px solid #F4C6D8;background:#FFF6F9;border-radius:8px;padding:6px 10px;font-size:9pt;margin:6px 0 10px}
.note b{color:#8E1450}
.cols{column-count:2;column-gap:9mm;column-rule:0.6px solid #E6DDE3}
.q{break-inside:avoid;margin:0 0 8px}
.q .n{font-family:'Baloo 2';font-weight:800;color:#D6246E;margin-right:4px}
.q .tx{white-space:pre-line}
.q ol{list-style:none;margin:3px 0 0;padding:0}
.q li{margin:1px 0;padding-left:20px;text-indent:-20px}
.q li i{font-style:normal;font-weight:700;display:inline-block;width:20px;text-indent:0}
.key{width:100%;border-collapse:collapse;margin:6px 0 12px;font-size:10pt}
.key td{border:0.6px solid #E6DDE3;padding:3px 4px;text-align:center}
.key td.h{background:#FDE4EE;font-weight:700}
.ex{break-inside:avoid;margin:0 0 7px;font-size:9.6pt}
.ex b{font-family:'Baloo 2';color:#D6246E}
.ex .s{color:#8E1450;font-weight:700}
.ex .bg{color:#5E5A6E;font-size:8.8pt}
.end{text-align:center;margin-top:10px;font-family:'Baloo 2';font-weight:700;color:#8E1450}
"""

FOOT = """<div style="width:100%;font-family:sans-serif;font-size:7.5pt;color:#8A8698;padding:0 14mm;display:flex;justify-content:space-between">
<span>गुलाल — सरकारी नोकरीचा खरा साथी • केवळ सरावासाठी • आयोगाचा पेपर नाही</span><span>पान <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>"""

def head(meta, kind):
    return f"""<div class="hd">{LOGO}<div class="b"><div class="w">गुलाल</div><div class="t">चला, यशाचा गुलाल उधळूया!</div></div>
<div class="r"><b>{e(kind)}</b>MPSC गट-क संयुक्त पूर्व परीक्षा — सराव मालिका</div></div>"""

def paper_html(meta, ex):
    qs = meta['q']
    items = ''.join(f"""<div class="q"><span class="n">{str(x['n']).translate(MR)}.</span><span class="tx">{e(x['q'])}</span>
<ol>{''.join(f'<li><i>({L[k]})</i>{e(o)}</li>' for k, o in enumerate(x['o']))}</ol></div>""" for x in qs)
    return f"""<!DOCTYPE html><html lang="mr"><head><meta charset="utf-8"><style>{CSS}</style></head><body>
{head(meta, meta['short'])}
<h1>{e(meta['title'])}</h1>
<div class="meta"><span>एकूण प्रश्न: १००</span><span>एकूण गुण: १००</span><span>वेळ: ६० मिनिटे</span><span>चुकीच्या उत्तरास ०.२५ गुण वजा</span></div>
<div class="note"><b>महत्त्वाची सूचना:</b> {e(meta['note'])} उत्तरे वेगळ्या 'उत्तरतालिका' PDF मध्ये स्पष्टीकरणासह दिली आहेत.</div>
<div class="cols">{items}</div>
<div class="end">— प्रश्नपत्रिका समाप्त • सर्वांना यशाचा गुलाल! —</div>
</body></html>"""

def key_html(meta, ex):
    qs = meta['q']
    rows = ''
    for r in range(0, 100, 10):
        rows += '<tr>' + ''.join(f'<td class="h">{str(x["n"]).translate(MR)}</td><td>({L[x["a"]]})</td>' for x in qs[r:r + 10][:5]) + '</tr>'
        rows += '<tr>' + ''.join(f'<td class="h">{str(x["n"]).translate(MR)}</td><td>({L[x["a"]]})</td>' for x in qs[r:r + 10][5:]) + '</tr>'
    exs = ''
    for x in qs:
        d = ex[str(x['n'])]
        exs += f"""<div class="ex"><b>{str(x['n']).translate(MR)}.</b> <span class="s">({L[x['a']]}) {e(x['o'][x['a']])}</span> — <span>[{SUBJ.get(x['s'], x['s'])}]</span> {e(d['why'])}{f'<div class="bg">{e(d["bg"])}</div>' if d.get('bg') else ''}</div>"""
    return f"""<!DOCTYPE html><html lang="mr"><head><meta charset="utf-8"><style>{CSS}</style></head><body>
{head(meta, 'उत्तरतालिका')}
<h1>{e(meta['title'])} — उत्तरतालिका व स्पष्टीकरण</h1>
<div class="note"><b>टीप:</b> नवीन प्रश्नांची उत्तरे गुलाल संघाने तयार केली आहेत; मागील पेपरमधील प्रश्नांची उत्तरे आयोगाच्या अंतिम उत्तरतालिकेनुसार आहेत. चूक आढळल्यास ॲपमधून कळवा.</div>
<table class="key">{rows}</table>
<div class="cols">{exs}</div>
</body></html>"""

def main():
    nums = [int(a) for a in sys.argv[1:]] or [2, 3, 4, 5, 6]
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        pg = br.new_page()
        for n in nums:
            pid = f'sambhav-grc-2027-{n}'
            meta = json.load(open(os.path.join(PYQ, pid + '.json')))
            ex = json.load(open(os.path.join(PYQ, pid + '.ex.json')))
            for name, h in [(pid + '.pdf', paper_html(meta, ex)), (pid + '-key.pdf', key_html(meta, ex))]:
                pg.set_content(h, wait_until='load')
                pg.evaluate('document.fonts.ready')
                pg.pdf(path=os.path.join(PYQ, name), format='A4', print_background=True, display_header_footer=True,
                       header_template='<span></span>', footer_template=FOOT, margin={'top': '14mm', 'bottom': '16mm', 'left': '14mm', 'right': '14mm'})
                print('wrote', name)
        br.close()

if __name__ == '__main__':
    main()
