import asyncio
from playwright.async_api import async_playwright
A='file:///tmp/app/'
ov=[
 [{'hook':'अभ्यास खूप… वेळ कमी?','sub':'MPSC • तलाठी • पोलीस भरती'}],
 [{'logo':1,'img':A+'01_welcome.png'}],
 [{'hook':'आजचे मिशन','sub':'१० प्रश्न • ८ मिनिटे','img':A+'03_home.png'},{'hook':'लगेच उत्तर + स्पष्टीकरण','img':A+'05_quiz_ans.png'}],
 [{'chips':['खरे मागील पेपर','विषयवार सराव','चालू घडामोडी'],'img':A+'06_pyq.png'},{'chips':['खरे मागील पेपर','विषयवार सराव','चालू घडामोडी'],'img':A+'07_prac.png'}],
 [{'hook':'रंग • ज्ञान रील्स','sub':'प्रवासातही अभ्यास','img':A+'08_reels.png'}],
 [{'cta':'Google Play Store वर उपलब्ध'}],
]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':720,'height':1280})
        await pg.goto('file:///home/claude/reels-wt/tools/adov.html'); await pg.wait_for_timeout(400)
        for i,lst in enumerate(ov):
            for j,o in enumerate(lst):
                await pg.evaluate('(o)=>show(o)',o); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(400)
                await pg.screenshot(path=f'/tmp/adov/s{i}_{j}.png',omit_background=True)
        await b.close()
asyncio.run(main())
