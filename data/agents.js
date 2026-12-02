/* 쩡샘의 Agent 목록. lecture 만 실제로 동작하고 나머지는 첫 화면만 만든 시안임(화면에는 구분 표시를 하지 않음).
   썸네일은 직접 그린 SVG(저작권 문제 없음)이며 data URI로 만들어 <img>에 넣음. */
window.App = window.App || {};
(function () {
  const svg = (a, b, body) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` +
    `<rect width="320" height="180" fill="url(#g)"/>${body}</svg>`);

  /* 강의교안: 스크롤형 웹페이지(상단 바·히어로·카드·TOP 버튼) */
  const lecture = svg('#3A3FD6', '#7B80F5',
    '<rect x="56" y="22" width="208" height="146" rx="10" fill="#fff"/>' +
    '<rect x="56" y="22" width="208" height="16" rx="10" fill="#1F2A8F"/><rect x="56" y="30" width="208" height="8" fill="#1F2A8F"/>' +
    '<rect x="68" y="46" width="120" height="12" rx="3" fill="#3A3FD6"/><rect x="68" y="64" width="84" height="7" rx="3" fill="#C9CCF5"/>' +
    '<rect x="68" y="82" width="56" height="34" rx="5" fill="#ECEDFD"/><rect x="130" y="82" width="56" height="34" rx="5" fill="#ECEDFD"/><rect x="192" y="82" width="56" height="34" rx="5" fill="#ECEDFD"/>' +
    '<rect x="68" y="124" width="180" height="5" rx="2.5" fill="#DDE0F7"/><rect x="68" y="136" width="150" height="5" rx="2.5" fill="#DDE0F7"/>' +
    '<rect x="68" y="148" width="104" height="5" rx="2.5" fill="#DDE0F7"/><circle cx="244" cy="148" r="11" fill="#F5B83D"/>' +
    '<path d="M244 153v-9M239.5 148.5l4.5-4.5 4.5 4.5" stroke="#1B2433" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');

  /* 바이브코딩: 터미널 + 코드 */
  const vibe = svg('#0F766E', '#2DD4BF',
    '<rect x="48" y="26" width="224" height="138" rx="10" fill="#0F1320"/>' +
    '<circle cx="64" cy="40" r="4" fill="#FF6B6B"/><circle cx="78" cy="40" r="4" fill="#F5B83D"/><circle cx="92" cy="40" r="4" fill="#4ADE80"/>' +
    '<text x="66" y="84" font-family="monospace" font-size="26" font-weight="700" fill="#5EEAD4">&lt;/&gt;</text>' +
    '<rect x="66" y="98" width="110" height="6" rx="3" fill="#334155"/><rect x="66" y="112" width="150" height="6" rx="3" fill="#334155"/>' +
    '<rect x="66" y="126" width="86" height="6" rx="3" fill="#334155"/><rect x="66" y="142" width="10" height="12" fill="#5EEAD4"/>');

  /* Content: 콘텐츠 타일 + 재생 */
  const content = svg('#C2410C', '#FBBF24',
    '<rect x="50" y="30" width="132" height="84" rx="10" fill="#fff"/><path d="M98 54l32 18-32 18z" fill="#C2410C"/>' +
    '<rect x="194" y="30" width="76" height="40" rx="8" fill="#FFF3D6"/><rect x="194" y="78" width="76" height="36" rx="8" fill="#FFE3A3"/>' +
    '<rect x="50" y="124" width="60" height="38" rx="8" fill="#FFF3D6"/><rect x="118" y="124" width="64" height="38" rx="8" fill="#FFE3A3"/><rect x="194" y="124" width="76" height="38" rx="8" fill="#fff"/>');

  /* 창업: 로켓 */
  const startup = svg('#6D28D9', '#F472B6',
    '<circle cx="62" cy="40" r="2.5" fill="#fff"/><circle cx="252" cy="60" r="2" fill="#fff"/><circle cx="224" cy="30" r="3" fill="#fff"/><circle cx="90" cy="140" r="2" fill="#fff"/>' +
    '<g transform="rotate(35 160 90)"><path d="M160 24c20 18 26 46 22 78h-44c-4-32 2-60 22-78z" fill="#fff"/>' +
    '<circle cx="160" cy="66" r="11" fill="#6D28D9"/><path d="M138 90l-18 24 20-4zM182 90l18 24-20-4z" fill="#F5B83D"/>' +
    '<path d="M148 102h24l-12 34z" fill="#FF8A3D"/></g>');

  /* 일일 보고: 보고서 문서 + 막대 그래프 */
  const daily = svg('#1D4ED8', '#38BDF8',
    '<rect x="78" y="20" width="164" height="144" rx="8" fill="#fff"/><rect x="92" y="34" width="70" height="8" rx="3" fill="#1D4ED8"/>' +
    '<rect x="92" y="48" width="110" height="5" rx="2.5" fill="#CBD5E1"/>' +
    '<rect x="96" y="112" width="18" height="30" rx="3" fill="#93C5FD"/><rect x="122" y="96" width="18" height="46" rx="3" fill="#60A5FA"/>' +
    '<rect x="148" y="80" width="18" height="62" rx="3" fill="#3B82F6"/><rect x="174" y="66" width="18" height="76" rx="3" fill="#1D4ED8"/>' +
    '<path d="M96 100l26-16 26-16 26-12" stroke="#F59E0B" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<rect x="92" y="148" width="136" height="4" rx="2" fill="#E2E8F0"/>');

  /* 아이디어 제안: 전구 + 말풍선 */
  const idea = svg('#F59E0B', '#FDE047',
    '<circle cx="160" cy="80" r="40" fill="#fff"/><path d="M144 72a16 16 0 1 1 32 0c0 8-6 11-8 18h-16c-2-7-8-10-8-18z" fill="#FACC15" stroke="#1B1B1B" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="150" y="94" width="20" height="8" rx="3" fill="#1B1B1B"/><rect x="153" y="106" width="14" height="6" rx="3" fill="#1B1B1B"/>' +
    '<path d="M160 20v14M110 36l10 10M210 36l-10 10M92 80h14M214 80h14" stroke="#1B1B1B" stroke-width="4" stroke-linecap="round"/>' +
    '<rect x="56" y="128" width="92" height="34" rx="6" fill="#fff" stroke="#1B1B1B" stroke-width="3"/><rect x="172" y="132" width="92" height="30" rx="6" fill="#1B1B1B"/>');

  /* 성적 관리: 표 + 등급 */
  const grade = svg('#166534', '#4ADE80',
    '<rect x="50" y="24" width="220" height="132" rx="8" fill="#fff"/><rect x="50" y="24" width="220" height="24" rx="8" fill="#14532D"/><rect x="50" y="40" width="220" height="8" fill="#14532D"/>' +
    '<path d="M50 74h220M50 100h220M50 126h220M116 48v108M184 48v108" stroke="#D1E7D8" stroke-width="2"/>' +
    '<text x="150" y="70" font-family="monospace" font-size="18" font-weight="700" fill="#166534" text-anchor="middle">A+</text>' +
    '<text x="218" y="96" font-family="monospace" font-size="18" font-weight="700" fill="#166534" text-anchor="middle">B0</text>' +
    '<text x="150" y="122" font-family="monospace" font-size="18" font-weight="700" fill="#166534" text-anchor="middle">A0</text>' +
    '<text x="218" y="148" font-family="monospace" font-size="18" font-weight="700" fill="#166534" text-anchor="middle">B+</text>');

  /* 강의 지원: 말풍선 + 체크리스트 */
  const support = svg('#BE123C', '#FB7185',
    '<rect x="52" y="28" width="130" height="58" rx="16" fill="#fff"/><path d="M80 86l-6 18 22-18z" fill="#fff"/>' +
    '<rect x="68" y="44" width="96" height="6" rx="3" fill="#FDA4AF"/><rect x="68" y="58" width="64" height="6" rx="3" fill="#FECDD3"/>' +
    '<rect x="150" y="94" width="118" height="62" rx="16" fill="#FFE4E6"/>' +
    '<circle cx="172" cy="112" r="7" fill="#BE123C"/><path d="M168 112l3 3 5-6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="186" y="109" width="62" height="6" rx="3" fill="#FDA4AF"/>' +
    '<circle cx="172" cy="134" r="7" fill="#BE123C"/><path d="M168 134l3 3 5-6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="186" y="131" width="46" height="6" rx="3" fill="#FDA4AF"/>');

  /* 리서치: 문서 + 돋보기 */
  const research = svg('#312E81', '#818CF8',
    '<rect x="60" y="24" width="140" height="132" rx="8" fill="#fff"/><rect x="74" y="40" width="70" height="8" rx="3" fill="#4338CA"/>' +
    '<rect x="74" y="58" width="104" height="5" rx="2.5" fill="#C7D2FE"/><rect x="74" y="72" width="92" height="5" rx="2.5" fill="#C7D2FE"/><rect x="74" y="86" width="104" height="5" rx="2.5" fill="#C7D2FE"/>' +
    '<text x="74" y="124" font-family="monospace" font-size="12" fill="#6366F1">[1] [2] [3]</text>' +
    '<circle cx="212" cy="98" r="34" fill="rgba(255,255,255,.35)" stroke="#fff" stroke-width="9"/><path d="M238 124l30 30" stroke="#fff" stroke-width="12" stroke-linecap="round"/>');

  /* 업체 정리: 폴더 + 목록 카드 */
  const vendor = svg('#374151', '#9CA3AF',
    '<path d="M86 38h54l12 14h82a8 8 0 0 1 8 8v92a8 8 0 0 1-8 8H86a8 8 0 0 1-8-8V46a8 8 0 0 1 8-8z" fill="#F59E0B"/>' +
    '<rect x="78" y="62" width="164" height="98" rx="8" fill="#fff"/>' +
    '<rect x="92" y="76" width="30" height="8" rx="3" fill="#374151"/><rect x="132" y="76" width="96" height="8" rx="3" fill="#D1D5DB"/>' +
    '<rect x="92" y="96" width="30" height="8" rx="3" fill="#374151"/><rect x="132" y="96" width="76" height="8" rx="3" fill="#D1D5DB"/>' +
    '<rect x="92" y="116" width="30" height="8" rx="3" fill="#374151"/><rect x="132" y="116" width="88" height="8" rx="3" fill="#D1D5DB"/>' +
    '<circle cx="216" cy="140" r="9" fill="#10B981"/><path d="M211.500 140l3.500 3.500 6-7" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');

  App.AGENTS = [
    { id: 'lecture', name: 'Lecture Agent', mark: 'L', desc: '산업군·주제·대상을 입력하면 강의교안 웹뷰를 만들어 줌', route: '#/lecture', img: 'data/agents/lecture.webp', tint: '#EEF0FF', thumb: lecture },
    { id: 'content', name: 'Content Agent', mark: 'C', desc: '콘텐츠 기획과 제작을 돕는 Agent', route: '#/content', img: 'data/agents/content.webp', tint: '#F3EBFF', thumb: content },
    { id: 'daily',   name: 'Daily Report Agent', mark: 'D', desc: '오늘 한 일을 입력하면 일일·주간 업무 보고서로 정리해 주는 Agent', route: '#/daily', img: 'data/agents/hr.webp', tint: '#F6F1FF', thumb: daily },
    { id: 'grade',   name: 'Grade Management Agent', mark: 'G', desc: '평가 비율에 따라 점수를 모아 성적을 산출하고 점검하는 Agent', route: '#/grade', img: 'data/agents/grade.webp', tint: '#EDE8FB', thumb: grade },
    { id: 'vibe',    name: 'Vibe Coding Agent', mark: 'V', desc: '아이디어를 작동하는 결과물로 바꾸는 바이브코딩을 돕는 Agent', route: '#/vibe', img: 'data/agents/vibe.webp', tint: '#DDF3F3', thumb: vibe },
    { id: 'startup', name: 'Startup Agent', mark: 'S', desc: '창업 아이디어 검증과 사업계획 정리를 돕는 Agent', route: '#/startup', img: 'data/agents/startup.webp', tint: '#FFFFFF', thumb: startup },
    { id: 'idea',    name: 'Idea Proposal Agent', mark: 'I', desc: '주제와 조건을 주면 아이디어를 내고 제안서 구조로 다듬는 Agent', route: '#/idea', img: 'data/agents/idea.webp', tint: '#FFF1C9', thumb: idea },
    { id: 'support', name: 'JTOCOM Agent', mark: 'J', desc: '진행한 강의·교육 이력을 모아 JTOCOM 교육이력을 최신으로 업데이트하는 Agent', route: '#/support', img: 'data/agents/support.webp', tint: '#EAF1FF', thumb: support },
    { id: 'research', name: 'Research Agent', mark: 'R', desc: '질문을 주면 출처를 찾아 검증하고 근거 있는 조사 보고서로 정리하는 Agent', route: '#/research', img: 'data/agents/research.webp', tint: '#E9E8FB', thumb: research },
    { id: 'vendor', name: 'Vendor Organizer Agent', mark: 'O', desc: '흩어진 업체 정보를 모아 비교하기 쉬운 목록으로 정리하는 Agent', route: '#/vendor', img: 'data/agents/vendor.webp', tint: '#E3ECFB', thumb: vendor },
  ];
})();
