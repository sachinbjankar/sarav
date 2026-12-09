// प्रोफाइल अवतार: विद्यार्थी ज्या पदासाठी अभ्यास करतो ते चिन्ह (चेहरे नाहीत). चित्रे public/avatars/ मध्ये.
export const AVATARS = [
  { id: 'dhyey', mr: 'ध्येय', line: 'ध्येय पक्के, अभ्यास रोज!' },
  { id: 'vidyarthi', mr: 'विद्यार्थी', line: 'अभ्यासू विद्यार्थी' },
  { id: 'topper', mr: 'टॉपर', line: 'भावी टॉपर' },
  { id: 'vijeta', mr: 'विजेता', line: 'यशाचा गुलाल उधळणार!' },
  { id: 'collector', mr: 'जिल्हाधिकारी', post: true },
  { id: 'dy_collector', mr: 'उपजिल्हाधिकारी', post: true },
  { id: 'tahsildar', mr: 'तहसीलदार', post: true },
  { id: 'psi', mr: 'पोलीस उपनिरीक्षक', post: true },
  { id: 'dysp', mr: 'पोलीस उपअधीक्षक', post: true },
  { id: 'police', mr: 'पोलीस शिपाई', post: true },
  { id: 'talathi', mr: 'तलाठी', post: true },
  { id: 'gramsevak', mr: 'ग्रामसेवक', post: true },
  { id: 'sti', mr: 'विक्रीकर निरीक्षक', post: true },
  { id: 'aso', mr: 'सहायक कक्ष अधिकारी', post: true },
  { id: 'vanrakshak', mr: 'वनरक्षक', post: true },
  { id: 'lipik', mr: 'लिपिक-टंकलेखक', post: true },
];

export const avatarOf = (id) => AVATARS.find((a) => a.id === id) || null;
export const avSrc = (id) => `./avatars/${id}.svg`;
// प्रोफाइलवर नावाखाली दिसणारी प्रेरणादायी ओळ
export const goalLine = (a) => (a.post ? `भावी ${a.mr}` : a.line);

// अवतार निवडण्याची खिडकी (openModal मध्ये वापरायची)
export function avatarPickerHtml(cur) {
  return `
    <p class="av-pick-h">तुमचं ध्येय निवडा</p>
    <p class="muted small av-pick-sub">ज्या पदासाठी अभ्यास करताय, तोच तुमचा अवतार. रोज पाहा, रोज अभ्यास करा!</p>
    <div class="av-grid">${AVATARS.map((a) => `
      <button class="av-opt${a.id === cur ? ' on' : ''}" data-act="modal-pick" data-v="${a.id}">
        <img src="${avSrc(a.id)}" alt="" loading="lazy"><span>${a.mr}</span>
      </button>`).join('')}
    </div>
    <div class="modal-btns"><button class="btn ghost" data-act="modal-no">बंद करा</button></div>`;
}
