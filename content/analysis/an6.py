"""Classifier v3: score-based topic+subtopic. Writes rows3.json."""
import json, re, collections, sys
sys.path.insert(0, '/home/claude/analysis')
C = collections.Counter
R = '/home/claude/sarav/public/pyq/'
idx = {p['id']: p for p in json.load(open(R + 'index.json'))}
B = '(?<![ऀ-ॿ])'

def kind(p):
    t = p['title']
    if 'पूर्व' in t: return 'pre'
    if 'पेपर 1' in t or 'mains1' in p['id'] or re.search(r'm1$', p['id']): return 'p1'
    return 'p2'

def year(p):
    m = re.search(r'(20\d\d)', p['title']); return int(m.group(1)) if m else int(p['date'][:4])

# topic -> [(subtopic, regex)]
TAX = {
'राज्यघटना व राज्यव्यवस्था': [
 ('घटना निर्मिती व प्रास्ताविका', r'(संविधान सभा|घटना समिती|मसुदा समिती|प्रास्ताविक|उद्देशिका|constituent assembly|drafting committee|preamble|घटनाकार|राज्यघटनेचे शिल्पकार)'),
 ('मूलभूत हक्क', r'(मूलभूत हक्क|मूलभूत अधिकार|fundamental right|writ|रिट|habeas|mandamus|certiorari|अस्पृश्यता निर्मूलन|untouchability)'),
 ('मार्गदर्शक तत्त्वे व मूलभूत कर्तव्ये', r'(मार्गदर्शक तत्त्व|directive principle|मूलभूत कर्तव्य|fundamental dut)'),
 ('राष्ट्रपती व उपराष्ट्रपती', r'(राष्ट्रपती|उपराष्ट्रपती|president|vice.president)'),
 ('पंतप्रधान, मंत्रिमंडळ व संसद', r'(पंतप्रधान|मंत्रिमंडळ|मंत्रिपरिषद|संसद|लोकसभा|राज्यसभा|prime minister|council of ministers|cabinet|parliament|lok sabha|rajya sabha|speaker|धन विधेयक|money bill|शून्य प्रहर|zero hour|प्रश्नोत्तराचा तास|संयुक्त अधिवेशन|joint sitting)'),
 ('राज्यपाल, मुख्यमंत्री व विधिमंडळ', r'(राज्यपाल|मुख्यमंत्री|विधानसभा|विधान परिषद|विधिमंडळ|governor|chief minister|legislative assembly|legislative council|advocate general|महाधिवक्ता)'),
 ('न्यायव्यवस्था', r'(सर्वोच्च न्यायालय|उच्च न्यायालय|न्यायाधीश|सरन्यायाधीश|supreme court|high court|judge|chief justice|न्यायालयीन पुनर्विलोकन|judicial review|लोक अदालत|lok adalat|जनहित याचिका|PIL)'),
 ('पंचायत राज व स्थानिक स्वराज्य', r'(पंचायत|ग्रामसभा|ग्रामपंचायत|जिल्हा परिषद|पंचायत समिती|नगरपालिका|महानगरपालिका|नगर परिषद|नगरपंचायत|73 ?व्या|74 ?व्या|73 ?वी|74 ?वी|73rd|74th|बलवंतराय|अशोक मेहता|वसंतराव नाईक समिती|panchayat|gram sabha|zilla parishad|municipal|सरपंच|ग्रामसेवक|गटविकास|मुख्य कार्यकारी अधिकारी|स्थानिक स्वराज्य)'),
 ('घटनादुरुस्ती', r'(घटनादुरुस्ती|घटना दुरुस्ती|constitutional amendment|amendment act|व्या घटनादुरुस्ती)'),
 ('घटनात्मक व वैधानिक संस्था', r'(निवडणूक आयोग|वित्त आयोग|लोकसेवा आयोग|नियंत्रक व महालेखापरीक्षक|महालेखापाल|महान्यायवादी|election commission|finance commission|public service commission|comptroller|\bCAG\b|attorney general|मानवी हक्क आयोग|माहिती आयोग|लोकपाल|लोकायुक्त|अनुसूचित जाती आयोग|महिला आयोग)'),
 ('कलमे, अनुसूची व केंद्र-राज्य संबंध', r'(कलम ?\d+|article ?\d+|अनुसूची|schedule|आणीबाणी|emergency|केंद्र.राज्य|केंद्रसूची|राज्यसूची|समवर्ती|union list|state list|concurrent|भाग ?[IVX]+\b|part ?[IVX]+\b)'),
],
'भूगोल': [
 ('नद्या, धरणे व जलाशय', r'(नदी|नद्या|नदीच|धरण|जलाशय|उगम|संगम|उपनदी|river|dam\b|reservoir|tributar|गोदावरी|कृष्णा|तापी|भीमा|वैनगंगा|वर्धा|कोयना|पैनगंगा|नर्मदा|धबधबा|waterfall)'),
 ('पर्वत, घाट व प्राकृतिक रचना', r'(पर्वत|डोंगर|रांग|शिखर|घाट|पठार|सह्याद्री|सातपुडा|कळसूबाई|अजिंठा डोंगर|range\b|peak|ghat|plateau|hills?\b|mountain|खिंड|पश्चिम घाट|हिमनदी|glacier|बेट|island|खाडी|creek|किनारा|coast)'),
 ('हवामान व पर्जन्य', r'(हवामान|पर्जन्य|पाऊस|मान्सून|वारे|climate|rainfall|monsoon|wind|cyclone|चक्रीवादळ|आर्द्रता|humidity|ऋतू)'),
 ('मृदा, शेती व पिके', r'(मृदा|माती|पीक|पिके|शेती|कापूस|ऊस|ज्वारी|तांदूळ|गहू|soil|crop|cotton|sugarcane|सिंचन|irrigation|फळबाग|हरितक्रांती|धवल क्रांती|green revolution|white revolution)'),
 ('लोकसंख्या व जनगणना', r'(जनगणना|लोकसंख्या|साक्षरता|लिंग गुणोत्तर|लोकसंख्येची घनता|census|population|literacy|sex ratio|density|नागरीकरण|urbani[sz]ation|आदिवासी लोकसंख्या)'),
 ('खनिजे, उद्योग व ऊर्जा', r'(खनिज|कोळसा|लोहखनिज|बॉक्साइट|मँगनीज|औष्णिक|जलविद्युत|अणुऊर्जा प्रकल्प|mineral|coal|iron ore|bauxite|manganese|thermal power|hydro.?electric|ऊर्जा प्रकल्प|power project|औद्योगिक वसाहत|MIDC)'),
 ('वने, अभयारण्ये व व्याघ्र प्रकल्प', r'(वने|वनक्षेत्र|वनांच|वन्य|जंगल|अभयारण्य|राष्ट्रीय उद्यान|व्याघ्र|forest|sanctuary|national park|tiger reserve|wildlife|कांदळवन|mangrove|रामसर|ramsar|पाणथळ)'),
 ('जिल्हे, विभाग, वाहतूक व शहरे', r'(जिल्ह्या|जिल्हा|प्रशासकीय विभाग|तालुका|district|division|बंदर|महामार्ग|रेल्वे|लोहमार्ग|विमानतळ|\bport\b|highway|railway|airport|समृद्धी महामार्ग)'),
 ('प्राकृतिक भूगोल (पृथ्वी व सूर्यमाला)', r'(पृथ्वी|अक्षांश|रेखांश|ग्रह|सूर्यमाला|परिभ्रमण|परिवलन|कर्कवृत्त|मकरवृत्त|विषुववृत्त|खडक|भूकंप|ज्वालामुखी|महासागर|earth|latitude|longitude|planet|solar system|rotation|revolution of|tropic|rocks?\b|earthquake|volcan|ocean|time zone|प्रमाणवेळ|वातावरण|atmosphere|ओहोटी|भरती)'),
],
'अर्थव्यवस्था': [
 ('पंचवार्षिक योजना व नियोजन', r'(पंचवार्षिक|नियोजन आयोग|नीती आयोग|five.year plan|planning commission|NITI|रोलिंग प्लॅन|महालनोबिस|योजनेचा कालावधी)'),
 ('बँकिंग, RBI व चलनविषयक धोरण', r'(बँक|रिझर्व्ह|रेपो|रोख राखीव|\bCRR\b|\bSLR\b|पतधोरण|\bbank|\bRBI\b|reserve bank|repo|monetary|नाबार्ड|NABARD|SIDBI|चलनी नोटा|currency|NPA|अनुत्पादक)'),
 ('कर, अर्थसंकल्प व GST', r'(आयकर|प्राप्तिकर|करप्रणाली|कर आकारणी|प्रत्यक्ष कर|अप्रत्यक्ष कर|कर सुधारणा|कररचना|उत्पादन शुल्क|सीमाशुल्क|अर्थसंकल्प|राजकोषीय|तूट|वस्तू व सेवा कर|\bGST\b|\btax|budget|fiscal|deficit|सार्वजनिक कर्ज|public debt)'),
 ('दारिद्र्य, बेरोजगारी व रोजगार', r'(दारिद्र्य|गरिबी|बेरोजगार|poverty|unemploy|मनरेगा|NREGA|MGNREGA|रोजगार हमी|\bBPL\b|दारिद्र्यरेषा|तेंडुलकर समिती|रंगराजन)'),
 ('राष्ट्रीय उत्पन्न, GDP व चलनवाढ', r'(राष्ट्रीय उत्पन्न|स्थूल देशांतर्गत|दरडोई|चलनवाढ|महागाई|किंमत निर्देशांक|national income|\bGDP\b|\bGNP\b|per capita|inflation|price index|\bWPI\b|\bCPI\b|सेवा क्षेत्र|service sector|आर्थिक वृद्धी|growth rate|मानव विकास निर्देशांक|HDI)'),
 ('आंतरराष्ट्रीय व्यापार व संस्था', r'(निर्यात|आयात|परकीय|\bWTO\b|\bIMF\b|जागतिक बँक|export|import|foreign trade|world bank|balance of payment|\bFDI\b|FEMA|अवमूल्यन|devaluation|TRIMs|TRIPS|जागतिक व्यापार)'),
 ('आर्थिक सुधारणा, उद्योग व सहकार', r'(उदारीकरण|खासगीकरण|जागतिकीकरण|सहकार|सहकारी|liberali[sz]ation|privati[sz]ation|globali[sz]ation|cooperative|MSME|लघु उद्योग|सूक्ष्म.*उद्योग|सार्वजनिक उपक्रम|public sector|निर्गुंतवणूक|disinvestment|औद्योगिक धोरण)'),
 ('शासकीय योजना व कल्याण कार्यक्रम', r'(योजना|अभियान|scheme|yojana|abhiyan)'),
],
'इतिहास': [
 ('समाजसुधारक', r'(फुले|सावित्रीबाई|शाहू|आंबेडकर|आगरकर|रानडे|कर्वे|विठ्ठल रामजी|रमाबाई|लोकहितवादी|जांभेकर|भांडारकर|गाडगे|कर्मवीर|भाऊराव|ताराबाई|पंडिता|राजा राममोहन|ईश्वरचंद्र|विवेकानंद|दयानंद|phule|shahu|ambedkar|agarkar|ranade|karve|ramabai|lokhitwadi|सुधारक|reformer|बाळशास्त्री|न्या\.)'),
 ('संस्था, समाज व संघटना', r'(सत्यशोधक|प्रार्थना समाज|आर्य समाज|ब्राह्मो|थिऑसॉफिकल|बहिष्कृत हितकारिणी|डिप्रेस्ड क्लासेस|सार्वजनिक सभा|बॉम्बे असोसिएशन|बाँबे असोसिएशन|samaj|sabha\b|association|league|society|मिशन)'),
 ('वृत्तपत्रे व ग्रंथ', r'(वृत्तपत्र|साप्ताहिक|नियतकालिक|ग्रंथ|पुस्तक|दर्पण|केसरी|सुधारक|मूकनायक|बहिष्कृत भारत|दीनबंधू|प्रभाकर|newspaper|journal|weekly|book|wrote)'),
 ('काँग्रेस व राष्ट्रीय चळवळ', r'(काँग्रेस|अधिवेशन|मवाळ|जहाल|स्वदेशी|बहिष्कार|होमरूल|असहकार|सविनय|दांडी|भारत छोडो|चले जाव|खिलाफत|congress|session|moderate|extremist|swadeshi|home rule|non.cooperation|civil disobedience|quit india|गांधी|gandhi|नेहरू|सुभाष|चौरीचौरा|सत्याग्रह|क्रांतिकारक|revolutionar)'),
 ('ब्रिटिश सत्ता, कायदे व 1857', r'(ब्रिटिश|गव्हर्नर जनरल|व्हाइसरॉय|व्हॉइसरॉय|1857|उठाव|इंग्रज|ईस्ट इंडिया|british|governor.general|viceroy|east india|revolt|mutiny|regulating act|charter act|सायमन|क्रिप्स|कॅबिनेट मिशन|माउंटबॅटन|कायदा, ?18\d\d|कायदा, ?19[0-4]\d|act,? ?18\d\d|act,? ?19[0-4]\d|इंडियन कौन्सिल|मोर्ले|माँटेग्यू|रौलट)'),
 ('प्राचीन व मध्ययुगीन भारत', r'(हडप्पा|सिंधू संस्कृती|वैदिक|मौर्य|गुप्त|सातवाहन|बौद्ध|जैन|मुघल|सुलतान|विजयनगर|सम्राट अशोक|harappa|indus valley|vedic|maurya|gupta|satavahana|buddh|jain|mughal|sultan|vijayanagar|ashoka|अजिंठा|वेरूळ|लेणी|caves|ताजमहाल|संत ज्ञानेश्वर|तुकाराम|भक्ती)'),
 ('मराठा काळ व संयुक्त महाराष्ट्र', r'(शिवाजी|शिवराय|संभाजी महाराज|पेशवे|मराठा साम्राज्य|पानिपत|shivaji|peshwa|maratha empire|panipat|संयुक्त महाराष्ट्र|samyukta maharashtra|महाराष्ट्र राज्याची निर्मिती|द्विभाषिक)'),
],
'विज्ञान व आरोग्य': [
 ('रोग, लसी व आरोग्य', r'(रोग|आजार|लस|विषाणू|जीवाणू|संसर्ग|क्षय|मलेरिया|डेंग्यू|disease|vaccin|virus|bacteri|infection|tuberculosis|malaria|dengue|polio|HIV|AIDS|कर्करोग|cancer|मधुमेह|diabetes|प्लेग|plague|कोविड|covid)'),
 ('पोषण व जीवनसत्त्वे', r'(जीवनसत्त्व|प्रथिन|कर्बोदक|पोषण|vitamin|protein|carbohydrate|nutrition|deficiency)'),
 ('मानवी शरीर व पेशी', r'(हृदय|रक्त|मूत्रपिंड|यकृत|फुप्फुस|मेंदू|ग्रंथी|संप्रेरक|हाडे|स्नायू|पचन|डोळ्या|त्वचा|heart|blood|kidney|liver|lung|brain|gland|hormone|bone|muscle|digest|पेशी|\bcells?\b|\bDNA\b|गुणसूत्र|chromosome|जनुक|\bgene|उती|tissue|रक्तगट)'),
 ('वनस्पती व प्राणी', r'(वनस्पती|प्राणी|पक्षी|कीटक|मासा|माशा|प्रकाशसंश्लेषण|बीज|plant|animal|bird|insect|fish|photosynth|seed|phylum|वर्गीकरण|classification|प्रोटोझुआ|protozoa|सस्तन|mammal)'),
 ('रसायनशास्त्र', r'(आम्ल|आम्लारी|क्षार|धातू|धातु|अधातू|मूलद्रव्य|संयुग|अणू|रेणू|मोल|\bpH\b|acid|\bbase\b|\bsalt\b|metal|element|compound|\batom|molecule|formula|oxide|ऑक्साइड|कार्बन|हायड्रोजन|ऑक्सिजन|नायट्रोजन|carbon|hydrogen|oxygen|nitrogen|सोडियम|कॅल्शियम|व्हल्कनीकरण|vulcani[sz]|बहुवारिक|polymer|मिश्रधातू|alloy|आवर्त सारणी|periodic)'),
 ('भौतिकशास्त्र', r'(गुरुत्व|घर्षण|वेग|त्वरण|ऊर्जा|प्रकाश|ध्वनी|भिंग|आरसा|विद्युत|चुंबक|उष्णता|तापमान|लहरी|एकक|force|velocity|acceleration|energy|light|sound|lens|mirror|electric|magnet|heat|wave|SI unit|newton|joule|watt|मृगजळ|mirage|अपवर्तन|refraction|परावर्तन|reflection|दाब|pressure|घनता|density)'),
 ('अंतराळ, संगणक व तंत्रज्ञान', r'(उपग्रह|इस्रो|अंतराळ|प्रक्षेपक|चांद्रयान|मंगळयान|गगनयान|satellite|ISRO|space|chandrayaan|mangalyaan|gaganyaan|संगणक|computer|software|internet|इंटरनेट|बाइट|byte|\bRAM\b|\bROM\b|\bCPU\b|\bOSI\b|network|नेटवर्क|सायबर|cyber|e-mail|ई-मेल|ऑपरेटिंग|operating system|MS ?Excel|MS ?Word|ई-ऑफिस|e-office)'),
 ('पर्यावरण', r'(पर्यावरण|प्रदूषण|ओझोन|हवामान बदल|जागतिक तापमान|जैवविविधता|परिसंस्था|हरितगृह|environment|pollution|ozone|climate change|global warming|biodivers|ecosystem|greenhouse)'),
],
'कायदे व प्रशासन': [
 ('भारतीय दंड संहिता / BNS', r'(दंड संहिता|penal code|\bIPC\b|न्याय संहिता|\bBNS\b)'),
 ('फौजदारी प्रक्रिया संहिता / BNSS', r'(फौजदारी प्रक्रिया|criminal procedure|Cr\.?P\.?C|नागरिक सुरक्षा संहिता|BNSS|दखलपात्र|cognizable|जामीन|\bbail|वॉरंट|warrant|प्रथम खबरी|\bFIR\b)'),
 ('पुरावा कायदा', r'(पुरावा अधिनियम|साक्षीपुरावा|evidence act|साक्ष्य अधिनियम|कबुलीजबाब|confession)'),
 ('महाराष्ट्र पोलीस अधिनियम', r'(पोलीस अधिनियम|police act)'),
 ('माहिती अधिकार व लोकसेवा हक्क', r'(माहिती अधिकार|माहितीचा अधिकार|right to information|\bRTI\b|लोकसेवा हक्क|right to public service|सेवा हक्क आयोग)'),
 ('सामाजिक व संरक्षणात्मक कायदे', r'(अत्याचार प्रतिबंध|atrocit|नागरी हक्क संरक्षण|civil rights|कौटुंबिक हिंसाचार|domestic violence|POCSO|लैंगिक अपराध|बाल विवाह|child marriage|हुंडा|dowry|मानवी हक्क संरक्षण|protection of human rights|बाल न्याय|juvenile|ज्येष्ठ नागरिक|अपंग|दिव्यांग|disabilit)'),
 ('दारूबंदी, अमली पदार्थ व उत्पादन शुल्क', r'(मद्य|दारूबंदी|दारू|prohibition act|अमली पदार्थ|narcotic|NDPS|उत्पादन शुल्क|excise|औषधी द्रव्य|drugs and cosmetics|अनुज्ञप्ती|licen[cs]e)'),
 ('इतर कायदे व प्रशासन', r'(अधिनियम|कायदा|act,? ?\d{4}|\bact\b|कलम|section|नियम|rules|शासन निर्णय|प्रशासकीय|मान्यता|खरेदी|tender|निविदा|कार्यालयीन|ई-ऑफिस|भ्रष्टाचार प्रतिबंध|corruption|भू ?संपादन|नोंदणी अधिनियम|registration act|मुद्रांक|stamp|MSME Act|SEZ|एसईझेड)'),
],
'चालू घडामोडी': [
 ('पुरस्कार व सन्मान', r'(पुरस्कार|सन्मान|award|prize|भारतरत्न|पद्म|नोबेल|nobel|ज्ञानपीठ|फाळके)'),
 ('क्रीडा', r'(स्पर्धा|चषक|ऑलिम्पिक|ऑलिंपिक|क्रिकेट|हॉकी|फुटबॉल|बॅडमिंटन|टेनिस|बुद्धिबळ|कुस्ती|पदक|\bcup\b|olympic|cricket|hockey|football|badminton|tennis|chess|wrestl|medal|championship|trophy|games|खेळाडू|player)'),
 ('नियुक्त्या व व्यक्ती', r'(नियुक्ती|नियुक्त|पदी|appointed|elected|पदभार|took office|takes charge|सरन्यायाधीशपदी|प्रमुखपदी|youngest|सर्वात तरुण)'),
 ('परिषदा, करार व आंतरराष्ट्रीय', r'(परिषद|शिखर|करार|summit|conference|agreement|treaty|G-?20|BRICS|\bSCO\b|\bCOP\d*|संयुक्त राष्ट्र|united nations|\bUN\b|भेट दिले|सराव|exercise|निवडणुका|election)'),
 ('शासकीय योजना व धोरणे', r'(योजना|अभियान|मिशन|धोरण|scheme|yojana|mission|policy|abhiyan|अर्थसंकल्प|budget)'),
 ('संरक्षण, विज्ञान व अंतराळ', r'(क्षेपणास्त्र|लष्कर|नौदल|हवाई दल|उपग्रह|इस्रो|missile|army|navy|air force|satellite|ISRO|DRDO|चांद्रयान)'),
 ('निर्देशांक, अहवाल व पुस्तके', r'(निर्देशांक|अहवाल|मानांकन|क्रमवारी|index|report|ranking|पुस्तकाचे लेखक|author of the book|पुस्तक)'),
],
}
SIDX = {'rajyaghatana': 'राज्यघटना व राज्यव्यवस्था', 'itihas': 'इतिहास', 'bhugol': 'भूगोल', 'arthashastra': 'अर्थव्यवस्था', 'vidnyan': 'विज्ञान व आरोग्य', 'paryavaran': 'विज्ञान व आरोग्य'}
COMP = {t: [(s, re.compile(B + rx, re.I)) for s, rx in lst] for t, lst in TAX.items()}

from an import MA, MR, EN, FMT  # reuse grammar/maths subtopics & formats  # noqa

MATH_KW = re.compile(r'(question mark|missing number|number series|series|conclusion|statements? and|coded|code language|divisible|ratio|average|percent|profit|interest|speed|train|\bages?\b|days|calendar|clock|angle between|direction|facing|related to|sister|brother|mother|father|rank|position|row|area|volume|perimeter|LCM|HCF|मालिका|प्रश्नचिन्ह|निष्कर्ष|सांकेतिक|विसंगत|घनफळ|क्षेत्रफळ|परिमिती|टक्के|सरासरी|गुणोत्तर|व्याज|नफा|तोटा|वेग|वय\b|दिवसांत|दिवसात|किंमत|दिनदर्शिका|घड्याळ|दिशेला|दिशेने|तोंड करून|नाते|भाऊ|बहीण|बहिण|वडील|आई|मुलगा|मुलगी|रांगेत|क्रमांक|ल\.?सा\.?वि|म\.?सा\.?वि|भाग जा|::|=\s*\?|उंच|चौरस|त्रिज्या|गोल|सोडवा|बेरीज|वजाबाकी|गुणाकार|square|radius|sphere|taller|सरळ रेषेत|बसले|seated|arrangement)', re.I)
LANG_MR = re.compile(r'(अलंकार|समास ओळखा|समासाचा|संधी ओळखा|संधीचा|संधिविग्रह|प्रयोग ओळखा|वाक्प्रचार|म्हणीचा|म्हणीचे|समानार्थी|विरुद्धार्थी|विरूद्धार्थी|शब्दाची जात|विभक्ती|शुद्ध शब्द|अशुद्ध|लेखन नियम|वाक्याचा प्रकार|आज्ञार्थी|क्रियापदाचा|सर्वनामाचा|विशेषण प्रकार|विशेषणाचा|अव्यय|तत्सम|तद्भव|उपसर्ग|प्रत्यय|वृत्त ओळखा|शब्दाचा अर्थ)')
LANG_EN = re.compile(r'(synonym|antonym|idiom|phrasal|passive voice|active voice|indirect speech|direct speech|spelt|misspelt|one word substitut|fill in the blank|preposition|article|tense|clause|grammatically)', re.I)
CA_KW = re.compile(B + r'(नुकत|अलीकडे|अलिकडे|recent|currently|सध्याचे|विद्यमान)', re.I)

def is_math(q, txt):
    opts = q.get('oe') or q['o']
    numo = sum(bool(re.search(r'[0-9०-९]', o)) and len(re.sub(r'[\s0-9०-९.,:/%()₹\-–+×÷=^a-zA-Z]', '', o)) <= 6 for o in opts)
    if MATH_KW.search(txt) and (numo >= 3 or re.search(r'(question mark|conclusion|coded|series|मालिका|निष्कर्ष|सांकेतिक|नाते|related|दिशे|direction|रांगेत|::|उंच आहे|taller|बसले|seated|in the middle of)', txt, re.I)):
        return True
    return False

def classify(q, p):
    txt = ' '.join([q['q'], ' '.join(q['o']), q.get('qe') or '', ' '.join(q.get('oe') or [])])
    s = q.get('s')
    if kind(p) == 'p1' and s in ('marathi', 'english'):
        return ('मराठी व्याकरण', sub(q, MR)) if s == 'marathi' else ('इंग्रजी व्याकरण', sub(q, EN))
    if LANG_MR.search(q['q']) and not q.get('qe') and not re.search(r'(कायदा|अधिनियम|कलम|समिती|योजना)', q['q']):
        return 'मराठी व्याकरण', sub(q, MR)
    if LANG_EN.search(q['q']) and not q.get('qe') and re.fullmatch(r'[\x00-\x7F‘’“”–—…]*', q['q']):
        return 'इंग्रजी व्याकरण', sub(q, EN)
    if is_math(q, txt):
        return 'गणित व बुद्धिमत्ता', sub(q, MA)
    yr = year(p)
    scores = {}
    for t, lst in COMP.items():
        for st, rx in lst:
            m = len(set(x.group(0).lower() for x in rx.finditer(txt)))
            if m:
                w = m + (0.6 if SIDX.get(s) == t else 0)
                if st.startswith('इतर') or st == 'शासकीय योजना व कल्याण कार्यक्रम': w *= 0.5
                if t not in scores or w > scores[t][0]:
                    scores[t] = (w, st)
    # current affairs: explicit recency words or a year close to paper year in question text
    recent_year = any(yr - 3 <= int(y) <= yr for y in re.findall(r'(20[0-3]\d)', q['q'] + ' ' + (q.get('qe') or '')))
    if (CA_KW.search(txt) or recent_year) and 'चालू घडामोडी' in scores:
        scores['चालू घडामोडी'] = (scores['चालू घडामोडी'][0] + 2, scores['चालू घडामोडी'][1])
    elif 'चालू घडामोडी' in scores and not (CA_KW.search(txt) or recent_year):
        # awards/sports without recency are still GK, keep but lower
        scores['चालू घडामोडी'] = (scores['चालू घडामोडी'][0] * 0.7, scores['चालू घडामोडी'][1])
    if not scores:
        if SIDX.get(s): return SIDX[s], 'इतर'
        if CA_KW.search(txt) or recent_year: return 'चालू घडामोडी', 'इतर'
        return 'इतर सामान्य ज्ञान', ''
    t = max(scores, key=lambda k: scores[k][0])
    return t, scores[t][1]

def sub(q, lst):
    t = (q.get('qe') or '') + ' ' + q['q']
    for n, r in lst:
        if re.search(r, t, re.I): return n
    return 'इतर'

if __name__ == '__main__':
    rows = []
    for p in idx.values():
        if not re.match(r'^(gr|esi)', p['id']): continue
        for q in json.load(open(R + p['id'] + '.json'))['q']:
            t, st = classify(q, p)
            rows.append({'pid': p['id'], 'n': q['n'], 'kind': kind(p), 'year': year(p), 'date': p['date'],
                         'grp': 'BC' if p['id'].startswith('grbc') else 'C' if re.match(r'^(grc|esi)', p['id']) else 'B',
                         'topic': t, 'sub2': st, 'fmt': [n for n, rx in FMT if re.search(rx, (q.get('qe') or '') + ' ' + q['q'], re.I)],
                         'q': q['q'], 'ans': q['o'][q['a']]})
    json.dump(rows, open('/home/claude/analysis/rows3.json', 'w'), ensure_ascii=False)
    print(len(rows), len({r['pid'] for r in rows}))
    for k in ('pre', 'p2', 'p1'):
        rs = [r for r in rows if r['kind'] == k]
        print('\n', k, len(rs), C(r['topic'] for r in rs).most_common())
    print('\nइतर per topic', {t: sum(1 for r in rows if r['topic'] == t and r['sub2'] in ('इतर', '')) for t in TAX})
