/* 입력 폼 선택지·기본값. 산업군 목록은 서버가 .claude/skills/* 를 읽어 주고, 서버가 없을 때만 아래 값을 씀. */
window.App = window.App || {};
App.OPTIONS = {
  /* 서버 없이 열었을 때(GitHub 실행 모드) 쓰는 산업군 목록 = .claude/skills/ 전체 */
  fallbackIndustries: ["public", "university", "school", "finance", "healthcare", "manufacturing", "construction", "logistics", "retail", "energy", "it", "media", "tourism", "agriculture", "professional", "welfare", "startup", "smb"],
  /* GitHub 실행 모드: 로컬 서버가 없으면 이 저장소의 Actions로 실행함 */
  githubRepo: 'heejeong-kim/lecture-agent',
  /* JTOCOM Agent(GitHub 실행)가 이력을 추가할 홈페이지 저장소와 배포 주소 — jtocom.json·.github/workflows/jtocom.yml 과 같게 유지 */
  jtocomRepo: 'heejeong-kim/JTOCOM',
  jtocomSite: 'https://heejeong-kim.github.io/JTOCOM/',
  industryOrder: ["public", "university", "school", "finance", "healthcare", "manufacturing", "construction", "logistics", "retail", "energy", "it", "media", "tourism", "agriculture", "professional", "welfare", "startup", "smb"],
  industryLabels: { public: '공공·행정', university: '대학교', school: '초중등 학교', finance: '금융·보험', healthcare: '의료·헬스케어', manufacturing: '제조·스마트팩토리', construction: '건설·건축', logistics: '물류·운송', retail: '유통·커머스', energy: '에너지·환경', it: 'IT·소프트웨어', media: '미디어·콘텐츠', tourism: '관광·외식·서비스', agriculture: '농림·수산', professional: '법무·세무·회계', welfare: '사회복지·비영리', startup: '스타트업·창업', smb: '소상공인·자영업' },
  /* 산업군 기본 테마색 (templates/lecture.html과 같은 값). 발주처 색을 입력하지 않으면 이 색이 적용됨 */
  industryTheme: {
    public: { primary: '#1F3A68', accent: '#E0A526' },
    university: { primary: '#5B4BDB', accent: '#22C1A4' },
    school: { primary: '#1E5AA8', accent: '#F2A33A' },
    finance: { primary: '#0B3B5C', accent: '#C9A227' },
    healthcare: { primary: '#0F6E6E', accent: '#E8A33D' },
    manufacturing: { primary: '#2B3A4A', accent: '#F2B134' },
    construction: { primary: '#5A4636', accent: '#E9B44C' },
    logistics: { primary: '#12385E', accent: '#F28C28' },
    retail: { primary: '#A3213A', accent: '#F2B705' },
    energy: { primary: '#14532D', accent: '#F2B705' },
    it: { primary: '#1B2559', accent: '#14B8A6' },
    media: { primary: '#3B1D63', accent: '#F5B83D' },
    tourism: { primary: '#0B6E7F', accent: '#F2B84B' },
    agriculture: { primary: '#2F5D2A', accent: '#E3A72F' },
    professional: { primary: '#272B4B', accent: '#C9A227' },
    welfare: { primary: '#7A2E4D', accent: '#F0A030' },
    startup: { primary: '#0F172A', accent: '#F59E0B' },
    smb: { primary: '#7C2D12', accent: '#F59E0B' },
  },
  levels: ['입문', '기초', '심화'],
  layouts: [   /* 웹뷰 커리큘럼 레이아웃 유형. 참고 페이지는 구성 요소만 따름 */
    { id: 'auto', name: '자동 추천', desc: '강의 길이·구성에 맞춰 설계 단계에서 제안함' },
    { id: 'A', name: 'A · 표형', desc: '하루·단발 강의. 일정 표 + 번호 인덱스', url: 'https://heejeong-kim.github.io/JTOCOM/outputs/ccei/index.html' },
    { id: 'B', name: 'B · 카드형', desc: '여러 차시 과정. 흐름 카드 + 검색·분류 + 차시 카드', url: 'https://heejeong-kim.github.io/wiset-ai/' },
    { id: 'C', name: 'C · 학기·주차형', desc: '학기 강의. 학기 흐름 + 주차 카드 + 분류·검색', url: 'https://heejeong-kim.github.io/utilization-of-generativeai/index.html' },
    { id: 'D', name: 'D · 인사이트형', desc: '성과 칩 + 4열 프로그램 카드 + 검색·분류 + 마무리 안내 띠', url: 'https://heejeong-kim.github.io/JTOCOM/education.html#/education' },
  ],
  units: ['교시', '회차', '주차'],      /* 강의를 나누는 단위 */
  swatches: ['#1F3A68', '#5B4BDB', '#0F766E', '#B4232F', '#C2410C', '#0B1F33', '#2563EB', '#7C3AED'],
  defaults: {
    industry: 'public', topic: '', audience: '', level: '기초',
    curriculum_type: 'auto', session_unit: '교시', sessions: 3, session_minutes: 50, break_minutes: 10, practice_ratio: 50,
    date_from: '', date_to: '', tool: '', must_include: '', must_exclude: '',
    client_name: '', logo_url: '', theme_primary: '', theme_accent: '',
  },
};
