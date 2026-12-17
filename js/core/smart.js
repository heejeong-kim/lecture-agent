/* 스마트 입력: 하고 싶은 말을 텍스트·음성으로 넣으면 각 Agent의 입력 폼을 자동으로 채움.
   1) 규칙 해석(즉시, 서버 없이도 동작) → 2) 로컬 서버에 claude CLI가 있으면 AI 해석(/api/smart)으로 다듬음.
   Agent 목록 화면에서는 어떤 Agent가 맞는지 골라(라우팅) 그 Agent로 이동한 뒤 이어서 채움. */
window.App = window.App || {};
App.smart = (function () {
  const PENDING = 'smart.pending.v1';
  const safe = fn => { try { return fn(); } catch { return undefined; } };

  /* ---------- 공통 해석 도구 ---------- */
  const KNUM = { 한: 1, 하나: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 네: 4, 넷: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };
  const toNum = s => (s in KNUM ? KNUM[s] : +s);
  const pad = n => String(n).padStart(2, '0');

  /* 날짜: 2026.12.20 / 2026-12-20 / 2026년 12월 20일 / 12월 20일 / 12/20 → YYYY-MM-DD 배열 */
  function dates(text) {
    const out = [];
    const now = new Date();
    const re = /(?:(\d{4})\s*[.\-/년]\s*)?(\d{1,2})\s*(?:[.\-/]|월)\s*(\d{1,2})\s*일?/g;
    let m;
    while ((m = re.exec(text))) {
      const mo = +m[2], d = +m[3];
      if (mo < 1 || mo > 12 || d < 1 || d > 31) continue;
      if (!m[1] && !/월/.test(m[0]) && !/[./]/.test(m[0])) continue;
      let y = m[1] ? +m[1] : now.getFullYear();
      if (!m[1] && new Date(y, mo - 1, d) < new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) y += 1;   /* 지난 날짜면 내년으로 봄 */
      out.push({ i: m.index, v: `${y}-${pad(mo)}-${pad(d)}` });
    }
    /* 상대 날짜 */
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const rel = /(오늘|내일|모레)|(?:(이번|다음|다다음)\s*주\s*)?([월화수목금토일])요일/g;
    while ((m = rel.exec(text))) {
      const d = new Date(base);
      if (m[1]) d.setDate(d.getDate() + { 오늘: 0, 내일: 1, 모레: 2 }[m[1]]);
      else {
        const want = '일월화수목금토'.indexOf(m[3]);
        const monday = new Date(base); monday.setDate(base.getDate() - ((base.getDay() + 6) % 7));
        const wk = { 이번: 0, 다음: 1, 다다음: 2 }[m[2]];
        if (wk === undefined) { const diff = (want - base.getDay() + 7) % 7; d.setDate(base.getDate() + diff); }
        else { d.setTime(monday.getTime()); d.setDate(monday.getDate() + wk * 7 + ((want + 6) % 7)); }
      }
      out.push({ i: m.index, v: fmt(d) });
    }
    return out.map(x => (typeof x === 'string' ? { i: text.indexOf(x.slice(5)), v: x } : x)).sort((a, b) => a.i - b.i).map(x => x.v)
      .filter((v, i, a) => a.indexOf(v) === i);
  }

  /* "라벨: 값" 형식 */
  const labeled = (text, labels) => {
    for (const l of labels) {
      const m = text.match(new RegExp(`${l}\\s*(?:은|는|이|가)?\\s*[:：]\\s*([^\\n,]+)`));
      if (m) return m[1].trim();
    }
    return '';
  };

  /* ---------- Lecture Agent: 산업군·주제·대상·구성·시간 해석 ---------- */
  const INDUSTRY_KW = {
    university: ['대학교', '대학생', '대학', '학과', '학부', '학년', '전공', '여대', '겸임', '학기', '교양'],
    school: ['초등', '중학', '고등', '중학생', '고등학생', '초중고', '담임', '교사 연수'],
    public: ['공무원', '주무관', '시청', '구청', '군청', '도청', '공공', '행정', '지자체', '공단', '공사'],
    finance: ['은행', '금융', '보험', '증권', '카드사'],
    healthcare: ['병원', '의료', '간호', '헬스케어', '의사', '보건'],
    manufacturing: ['제조', '공장', '스마트팩토리', '생산직'],
    construction: ['건설', '건축', '시공'],
    logistics: ['물류', '운송', '배송', '창고'],
    retail: ['유통', '커머스', '쇼핑몰', '리테일', '판매'],
    energy: ['에너지', '환경', '전력', '탄소'],
    it: ['개발자', 'IT', '소프트웨어', 'SW', '엔지니어'],
    media: ['미디어', '방송', '크리에이터', '유튜버', '언론'],
    tourism: ['관광', '외식', '호텔', '서비스업', '여행'],
    agriculture: ['농업', '농림', '수산', '어업', '농민', '축산'],
    professional: ['법무', '세무', '회계', '변호사', '세무사', '노무'],
    welfare: ['복지', '비영리', 'NGO', '사회복지', '돌봄'],
    startup: ['스타트업', '창업', '예비창업', '액셀러레이터'],
    smb: ['소상공인', '자영업', '사장님', '가게'],
  };
  const TOOLS = [
    ['ChatGPT', /chat\s?gpt|챗\s?gpt|챗지피티|지피티/i], ['Claude', /claude|클로드/i], ['Gemini', /gemini|제미나이|제미니/i],
    ['Copilot', /copilot|코파일럿/i], ['Perplexity', /perplexity|퍼플렉시티/i], ['Midjourney', /midjourney|미드저니/i],
    ['Canva', /canva|캔바/i], ['Notion', /notion|노션/i], ['Cursor', /cursor|커서/i], ['Codex', /codex|코덱스/i],
    ['NotebookLM', /notebook\s?lm|노트북\s?lm|노트북엘엠/i], ['Gamma', /gamma|감마/i], ['Suno', /suno|수노/i],
    ['Runway', /runway|런웨이/i], ['Figma', /figma|피그마/i], ['Genspark', /genspark|젠스파크/i],
    ['Lovable', /lovable|러버블/i], ['Replit', /replit|리플릿/i], ['Claude Code', /claude\s?code|클로드\s?코드/i],
  ];
  const AUD_END = '(?:학생|대학생|직원|임직원|주무관|공무원|교사|교수|교직원|사원|신입사원|대표|사장님|시민|어르신|청년|취준생|취업준비생|간호사|개발자|디자이너|마케터|기획자|팀장|리더|관리자|실무자|강사|창업자|소상공인|학부모|재직자)';
  const ORG_RE = /([가-힣A-Za-z]{2,}(?:여자대학교|대학교|대학|시청|구청|군청|도청|공사|공단|재단|진흥원|센터|은행|병원|협회|고등학교|중학교|초등학교))/;
  const ORG_SHORT = { 숭의여대: '숭의여자대학교', 동양미래대: '동양미래대학교', 건국대: '건국대학교', 서울대: '서울대학교' };

  function parseLecture(raw) {
    const text = ' ' + raw.replace(/\s+/g, ' ') + ' ';
    const v = {};
    const O = App.OPTIONS;

    /* 산업군: 키워드 점수(긴 키워드 가중) */
    let best = '', score = 0;
    for (const [id, kws] of Object.entries(INDUSTRY_KW)) {
      const s = kws.reduce((a, k) => a + (text.includes(k) ? k.length : 0), 0);
      if (s > score) { score = s; best = id; }
    }
    if (best) v.industry = best;

    /* 난이도 */
    const lv = labeled(text, ['난이도', '수준']);
    if (/심화|고급|advanced|실무 심화/i.test(lv || text)) v.level = '심화';
    else if (/입문|처음|왕초보|초보|비전공|경험\s*(?:이\s*)?없/.test(lv || text)) v.level = '입문';
    else if (/기초|초급|베이직/.test(lv || text)) v.level = '기초';

    /* 구성 단위·횟수: 3교시 / 3회차 / 15주 / 세 번 */
    const unitMap = { 교시: '교시', 차시: '교시', 회차: '회차', 회: '회차', 번: '회차', 주차: '주차', 주: '주차' };
    const um = text.match(/(\d{1,2}|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*(교시|차시|회차|주차|회|번|주)(?![제간말])/);
    if (um) { v.session_unit = unitMap[um[2]]; v.sessions = toNum(um[1]); }

    /* 회차당 시간: "회차당 50분", "50분씩", "1시간 30분씩", "2시간짜리" */
    const per = text.match(/(?:교시|차시|회차|주차|회|번|주)\s*(?:당|마다|별)\s*(?:(\d+(?:\.\d+)?)\s*시간\s*)?(?:(\d+)\s*분)?/);
    const each = text.match(/(?:(\d+(?:\.\d+)?)\s*시간\s*)?(?:(\d+)\s*분)?\s*(?:씩|짜리)/);
    const pick = m => (m && (m[1] || m[2]) ? Math.round((+(m[1] || 0)) * 60 + (+(m[2] || 0))) : 0);
    const mins = pick(per) || pick(each);
    if (mins) v.session_minutes = mins;

    /* 총 시간만 말한 경우: "3시간 강의" → 50분 × 3교시 */
    if (!v.sessions && !mins) {
      const tot = text.match(/(?:총\s*)?(\d+(?:\.\d+)?)\s*시간(?!\s*씩)/);
      if (tot) { const hrs = +tot[1]; v.session_unit = '교시'; v.sessions = Math.max(1, Math.round(hrs)); v.session_minutes = 50; }
    }

    /* 휴식 */
    if (/휴식\s*없/.test(text)) v.break_minutes = 0;
    else { const b = text.match(/휴식\s*(\d+)\s*분|(\d+)\s*분\s*(?:씩\s*)?휴식|쉬는\s*시간\s*(\d+)\s*분/); if (b) v.break_minutes = +(b[1] || b[2] || b[3]); }

    /* 실습 비중 */
    const pr = text.match(/실습\s*(?:비중|비율)?\s*(\d{2})\s*%/);
    if (pr) v.practice_ratio = +pr[1];
    else if (/실습\s*(?:위주|중심|많이)/.test(text)) v.practice_ratio = 65;
    else if (/이론\s*(?:위주|중심)/.test(text)) v.practice_ratio = 35;

    /* 날짜 */
    const ds = dates(text);
    if (ds[0]) v.date_from = ds[0];
    if (ds[1]) v.date_to = ds[1];

    /* 실습 도구 */
    const tools = TOOLS.filter(([, re]) => re.test(text)).map(([n]) => n).filter((n, i, a) => !(n === 'Claude' && a.includes('Claude Code')));
    if (tools.length) v.tool = tools.join(', ');

    /* 발주처 */
    const short = Object.keys(ORG_SHORT).find(k => text.includes(k));
    const org = text.match(ORG_RE);
    if (short) v.client_name = ORG_SHORT[short];
    else if (org) v.client_name = org[1];

    /* 대상 */
    const audL = labeled(text, ['대상']) || ((text.match(/((?:[가-힣A-Za-z0-9·]+\s){0,3}[가-힣A-Za-z0-9·]+)\s*(?:을|를)?\s*대상(?:으로|인|자)?(?:\s|,|$)/) || [])[1] || '').trim();
    const dept = text.match(/([가-힣A-Za-z]+(?:학과|학부|전공|과))?\s*(\d)\s*학년/);
    if (audL) v.audience = audL.replace(/^(?:(?:이번|다음|다다음)\s*주\s*)?[월화수목금토일]요일\s*|^(?:오늘|내일|모레)\s*/, '').trim();
    else if (dept && v.industry === 'university') v.audience = `${dept[1] ? dept[1] + ' ' : ''}${dept[2]}학년 학생`;
    else {
      const am = text.match(new RegExp(`((?:[가-힣A-Za-z0-9·]+\\s){0,3}[가-힣A-Za-z0-9·]*${AUD_END})(?:\\s*(\\d+)\\s*명)?`));
      const n = text.match(/(\d+)\s*명/);
      if (am) {
        let a = am[1].trim().replace(/^(?:대상은|대상|그리고|또|이번에|다음주|이번주)\s*/, '');
        a = a.replace(new RegExp(`.*?(?=[가-힣A-Za-z0-9·]*${AUD_END}$)`), m => (/(\d+\s*학년|신입|재직|예비|초급|중급)/.test(m) || m.split(' ').length <= 3 ? m : ''));
        v.audience = (a + (n ? ` ${n[1]}명` : '')).trim();
      } else if (n) v.audience = `${n[1]}명`;
    }
    if (v.audience && /AI\s*(?:초급|처음|경험\s*없)/i.test(text) && !/AI/.test(v.audience)) v.audience += ', AI 초급';

    if (v.audience) {
      v.audience = v.audience.replace(new RegExp(Object.keys(ORG_SHORT).join('|')), '').trim();
      if (/^\d학년$/.test(v.audience)) v.audience += ' 학생';
      if (!v.audience) delete v.audience;
    }

    /* 주제: "주제: …" > 따옴표 > '강의/교육/특강' 앞 구절 */
    let topic = labeled(text, ['주제', '강의명', '과목']);
    if (!topic) { const q = text.match(/["“'‘]([^"”'’]{2,60})["”'’]/); if (q) topic = q[1]; }
    if (!topic) {
      const t = text.match(/([^,.\n]*?)\s*(?:에\s*대한\s*|관련\s*)?(?:강의|교육|특강|수업|워크숍|워크샵|교안|과정|세미나)/);
      if (t) {
        let s = t[1];
        const cut = s.split(/대상으로|대상|에게|위한|상대로|을\s|를\s/);
        s = cut[cut.length - 1];
        s = s.replace(/\d+\s*(?:교시|차시|회차|주차|회|번|주|분|시간|명)\S*/g, '').replace(/(입문|기초|심화|초급)\s*/g, '');
        if (v.client_name) s = s.replace(v.client_name, '');
        s = s.replace(new RegExp(Object.keys(ORG_SHORT).join('|'), 'g'), '')
          .replace(/[가-힣A-Za-z]+(?:학과|학부)\s*/g, '').replace(/\d\s*학년\s*/g, '')
          .replace(ORG_RE, '').replace(/(?:이번|다음|다다음)\s*주\s*[월화수목금토일]요일|오늘|내일|모레/g, '');
        if (v.audience) v.audience.replace(/\d+\s*명|,.*$/g, '').split(/\s+/).filter(w => w.length > 1).forEach(w => { s = s.replace(w, ''); });
        topic = s.trim();
      }
    }
    if (topic) {
      topic = topic.replace(/[^0-9A-Za-z가-힣 _\-.,·]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (topic.length >= 2) v.topic = topic;
    }

    /* 포함·제외 */
    const inc = text.match(/(?:꼭|반드시)\s*([^,.\n]+?)\s*(?:을|를)?\s*(?:넣|포함|다루)/);
    if (inc) v.must_include = inc[1].trim();
    const exc = text.match(/([^,.\n]{2,30}?)\s*(?:은|는|을|를)?\s*(?:빼|제외|말고|다루지\s*않)/);
    if (exc) v.must_exclude = exc[1].replace(/^(?:그리고|단|다만)\s*/, '').trim();

    /* 레이아웃 */
    if (/표형/.test(text)) v.curriculum_type = 'A';
    else if (/카드형/.test(text)) v.curriculum_type = 'B';
    else if (/학기형|주차형/.test(text)) v.curriculum_type = 'C';
    else if (/인사이트형/.test(text)) v.curriculum_type = 'D';

    /* 색상 */
    const hex = text.match(/#[0-9A-Fa-f]{6}/g);
    if (hex) { v.theme_primary = hex[0].toUpperCase(); if (hex[1]) v.theme_accent = hex[1].toUpperCase(); }
    const url = text.match(/https?:\/\/\S+\.(?:png|jpe?g|webp|svg)/i);
    if (url) v.logo_url = url[0];

    return normLecture(v);
  }

  /* 값 검증·보정: 규칙·AI 결과 모두 이 함수를 거쳐야 폼에 들어감 */
  function normLecture(v) {
    const O = App.OPTIONS, out = {};
    const st = App.store && App.store.state;
    const inds = (st && st.config && st.config.industries) || O.fallbackIndustries;
    const int = (x, lo, hi) => { const n = Math.round(+x); return Number.isFinite(n) && n >= lo && n <= hi ? n : undefined; };
    if (inds.includes(v.industry)) out.industry = v.industry;
    else if (v.industry) { const hit = Object.entries(O.industryLabels).find(([, l]) => l.includes(v.industry) || v.industry.includes(l)); if (hit && inds.includes(hit[0])) out.industry = hit[0]; }
    for (const k of ['topic', 'audience', 'tool', 'must_include', 'must_exclude', 'client_name']) if (v[k] && String(v[k]).trim()) out[k] = String(v[k]).trim().slice(0, k === 'topic' ? 60 : 200);
    if (out.topic) out.topic = out.topic.replace(/[^0-9A-Za-z가-힣 _\-.,·]/g, ' ').replace(/\s+/g, ' ').trim();
    if (O.levels.includes(v.level)) out.level = v.level;
    if (O.units.includes(v.session_unit)) out.session_unit = v.session_unit;
    const s = int(v.sessions, 1, 16); if (s) out.sessions = s;
    const m = int(v.session_minutes, 30, 240); if (m) out.session_minutes = m;
    const b = int(v.break_minutes, 0, 30); if (b !== undefined) out.break_minutes = b;
    if (v.practice_ratio != null) { const r = int(v.practice_ratio, 0, 100); if (r !== undefined) out.practice_ratio = Math.min(70, Math.max(30, Math.round(r / 5) * 5)); }
    for (const k of ['date_from', 'date_to']) if (/^\d{4}-\d{2}-\d{2}$/.test(v[k] || '')) out[k] = v[k];
    if (out.date_to && !out.date_from) { out.date_from = out.date_to; delete out.date_to; }
    if (['auto', 'A', 'B', 'C', 'D'].includes(v.curriculum_type)) out.curriculum_type = v.curriculum_type;
    for (const k of ['theme_primary', 'theme_accent']) if (App.calc.isHex(v[k])) out[k] = v[k].toUpperCase();
    if (/^https?:\/\/\S+$/i.test(v.logo_url || '')) out.logo_url = v.logo_url;
    return out;
  }

  /* Lecture Agent AI 해석용 스키마 */
  function lectureSchema() {
    const O = App.OPTIONS;
    const st = App.store && App.store.state;
    const inds = (st && st.config && st.config.industries) || O.fallbackIndustries;
    return [
      { k: 'industry', label: '산업군', type: 'select', opts: inds.map(i => `${i}(${O.industryLabels[i] || i})`), note: '괄호 앞 영문 id만 값으로 씀' },
      { k: 'topic', label: '강의 주제', type: 'text', note: '2~60자, 한글·영문·숫자·공백·_-.,·만' },
      { k: 'audience', label: '대상', type: 'text', note: '직무·인원·AI 경험 수준 포함' },
      { k: 'level', label: '난이도', type: 'select', opts: O.levels },
      { k: 'session_unit', label: '구성 단위', type: 'select', opts: O.units },
      { k: 'sessions', label: '횟수', type: 'number', min: 1, max: 16 },
      { k: 'session_minutes', label: '1회 시간(분)', type: 'number', min: 30, max: 240 },
      { k: 'break_minutes', label: '사이 휴식(분)', type: 'number', min: 0, max: 30 },
      { k: 'practice_ratio', label: '실습 비중(%)', type: 'number', min: 30, max: 70, note: '5 단위' },
      { k: 'curriculum_type', label: '웹뷰 레이아웃', type: 'select', opts: ['auto', 'A', 'B', 'C', 'D'], note: 'A 표형·B 카드형·C 학기주차형·D 인사이트형' },
      { k: 'client_name', label: '발주처(기관명)', type: 'text' },
      { k: 'date_from', label: '강의 시작일', type: 'date' },
      { k: 'date_to', label: '강의 종료일', type: 'date' },
      { k: 'tool', label: '실습 AI 도구', type: 'text' },
      { k: 'must_include', label: '반드시 포함할 내용', type: 'text' },
      { k: 'must_exclude', label: '제외할 내용', type: 'text' },
    ];
  }
  const LECTURE_LABEL = { industry: '산업군', topic: '주제', audience: '대상', level: '난이도', session_unit: '구성 단위', sessions: '횟수', session_minutes: '1회 시간', break_minutes: '휴식', practice_ratio: '실습 비중', curriculum_type: '레이아웃', client_name: '발주처', date_from: '시작일', date_to: '종료일', tool: '실습 도구', must_include: '포함', must_exclude: '제외', theme_primary: '대표색', theme_accent: '강조색', logo_url: '로고 URL' };

  /* ---------- 시안·JTOCOM·Research Agent: PROTOS 정의 기반 ---------- */
  const protoFields = id => App.PROTOS[id].sections.flatMap(s => s.fields);
  function protoSchema(id) {
    return protoFields(id).filter(f => f.type !== 'password').map(f => ({
      k: f.k, label: f.label, type: f.type, opts: f.opts, min: f.min, max: f.max, unit: f.unit, req: !!f.req,
    }));
  }

  function parseProto(id, raw) {
    const text = raw.replace(/\s+/g, ' ');
    const v = {};
    const fields = protoFields(id).filter(f => f.type !== 'password');
    for (const f of fields) {
      const plain = f.label.replace(/\s*\(.*?\)\s*/g, '').trim();
      const lab = labeled(text, [plain]);
      if (f.type === 'seg' || f.type === 'select') {
        const hit = f.opts.find(o => (lab || text).includes(o));
        if (hit) v[f.k] = hit;
      } else if (f.type === 'multi') {
        const hits = f.opts.filter(o => text.includes(o));
        if (hits.length) v[f.k] = hits;
      } else if (f.type === 'range') {
        const m = f.unit ? text.match(new RegExp(`(\\d+)\\s*${f.unit}`)) : null;
        if (m) v[f.k] = +m[1];
      } else if (f.type === 'date') {
        const d = dates(text)[0]; if (d) v[f.k] = d;
      } else if (f.type === 'url') {
        const u = text.match(/https?:\/\/\S+/); if (u) v[f.k] = u[0];
      } else if (lab) v[f.k] = lab;
    }
    /* 남은 핵심 칸: 첫 필수 텍스트 칸에는 첫 문장, 첫 큰 입력칸에는 전체 내용 */
    const firstReq = fields.find(f => f.req && (f.type === 'text' || f.type === 'textarea') && !v[f.k]);
    const firstArea = fields.find(f => f.type === 'textarea' && !v[f.k] && f !== firstReq);
    if (firstReq) v[firstReq.k] = firstReq.type === 'textarea' ? raw.trim() : raw.split(/[.\n!?]/)[0].trim().slice(0, 80);
    if (firstArea && raw.length > 40) v[firstArea.k] = raw.trim();
    return normProto(id, v);
  }

  function normProto(id, v) {
    const out = {};
    for (const f of protoFields(id)) {
      const x = v[f.k];
      if (x == null || x === '' || f.type === 'password') continue;
      if (f.type === 'seg' || f.type === 'select') { if (f.opts.includes(x)) out[f.k] = x; }
      else if (f.type === 'multi') { const arr = (Array.isArray(x) ? x : String(x).split(/[,，]/)).map(s => String(s).trim()).filter(s => f.opts.includes(s)); if (arr.length) out[f.k] = arr; }
      else if (f.type === 'range') { const n = +x; if (Number.isFinite(n)) out[f.k] = Math.min(+f.max, Math.max(+f.min, Math.round(n / (+f.step || 1)) * (+f.step || 1))); }
      else if (f.type === 'date') { if (/^\d{4}-\d{2}-\d{2}$/.test(x)) out[f.k] = x; }
      else out[f.k] = Array.isArray(x) ? x.join('\n') : String(x).trim();
    }
    return out;
  }

  /* 폼에 값 넣기(시안 폼은 DOM에 직접 넣음) */
  function applyProto(id, form, values) {
    const done = [];
    for (const f of protoFields(id)) {
      if (!(f.k in values)) continue;
      const val = values[f.k];
      if (f.type === 'seg') { const r = form.querySelector(`input[name="p-${f.k}"][value="${CSS.escape(val)}"]`); if (r) { r.checked = true; done.push(f); } }
      else if (f.type === 'multi') { form.querySelectorAll(`input[name="p-${f.k}"]`).forEach(c => { c.checked = val.includes(c.value); }); done.push(f); }
      else {
        const el = form.querySelector(`#p-${f.k}`);
        if (!el) continue;
        el.value = val; el.dispatchEvent(new Event('input', { bubbles: true }));
        done.push(f);
      }
    }
    form.dispatchEvent(new Event('change'));
    flash(done.map(f => form.querySelector(`#p-${f.k}`) || form.querySelector(`input[name="p-${f.k}"]`)));
    return done.map(f => ({ label: f.label.replace(/\s*\(.*?\)\s*/g, ''), value: Array.isArray(values[f.k]) ? values[f.k].join(', ') : String(values[f.k]) }));
  }

  /* 채워진 칸을 잠깐 강조 */
  function flash(els) {
    els.filter(Boolean).forEach(el => {
      const box = el.closest('.field') || el;
      box.classList.remove('smart-flash'); void box.offsetWidth; box.classList.add('smart-flash');
      setTimeout(() => box.classList.remove('smart-flash'), 2400);
    });
  }

  /* ---------- AI 해석(로컬 서버 + claude CLI) ---------- */
  const aiReady = () => {
    const st = App.store && App.store.state;
    return App.api && App.api.mode === 'local' && st && st.config && st.config.claude && !st.config.mock;
  };
  async function ai(body, ms = 90000) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try {
      const res = await fetch('/api/smart', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'X-Lecture-App': '1' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(res.status === 404 ? '서버를 다시 시작하면 AI 해석을 쓸 수 있음' : (data.error || `AI 해석 실패 (${res.status})`));
      return data;
    } finally { clearTimeout(t); }
  }

  /* ---------- Agent별 채우기 진입점 ---------- */
  async function fillLecture(text, ui) {
    const store = App.store;
    const apply = vals => {
      store.set({ form: { ...store.state.form, ...vals }, errors: {} });
      requestAnimationFrame(() => flash(Object.keys(vals).map(k => document.getElementById('f-' + k) || document.querySelector(`[name="${k === 'level' ? 'level' : k}"]`))));
      return Object.entries(vals).map(([k, x]) => ({ label: LECTURE_LABEL[k] || k, value: k === 'industry' ? (App.OPTIONS.industryLabels[x] || x) : String(x) }));
    };
    const rule = parseLecture(text);
    let filled = apply(rule);
    ui.result(filled, missingLecture(), 'rule');
    if (!aiReady()) return;
    ui.busy('AI가 문장을 다시 읽고 정리하는 중…');
    try {
      const r = await ai({ mode: 'fill', agent: 'Lecture Agent(강의교안 생성)', text, schema: lectureSchema() });
      const got = normLecture(r.values || {});
      if (Object.keys(got).length) filled = apply({ ...rule, ...got });
      ui.result(filled, missingLecture(), 'ai');
    } catch (e) { ui.result(filled, missingLecture(), 'rule', e.name === 'AbortError' ? 'AI 응답이 늦어 규칙 해석 결과만 반영함' : e.message); }
  }
  function missingLecture() {
    const f = App.store.state.form;
    return [['topic', '주제'], ['audience', '대상']].filter(([k]) => !String(f[k] || '').trim()).map(([, l]) => l);
  }

  async function fillProto(id, form, text, ui) {
    const rule = parseProto(id, text);
    let filled = applyProto(id, form, rule);
    const missing = () => protoFields(id).filter(f => f.req && !(App.ui.protoValues(id, form)[f.k] || '').toString().trim()).map(f => f.label.replace(/\s*\(.*?\)\s*/g, ''));
    ui.result(filled, missing(), 'rule');
    if (!aiReady()) return;
    ui.busy('AI가 문장을 다시 읽고 정리하는 중…');
    try {
      const agent = App.AGENTS.find(a => a.id === id);
      const r = await ai({ mode: 'fill', agent: `${agent.name}(${agent.desc})`, text, schema: protoSchema(id) });
      const got = normProto(id, r.values || {});
      if (Object.keys(got).length) filled = applyProto(id, form, { ...rule, ...got });
      ui.result(filled, missing(), 'ai');
    } catch (e) { ui.result(filled, missing(), 'rule', e.name === 'AbortError' ? 'AI 응답이 늦어 규칙 해석 결과만 반영함' : e.message); }
  }

  /* ---------- Agent 고르기(라우팅) ---------- */
  const ROUTE_KW = {
    lecture: ['강의', '교안', '수업', '특강', '교육', '커리큘럼', '차시', '교시', '회차', '워크숍', '연수', '세미나'],
    content: ['콘텐츠', '블로그', '인스타', '유튜브', '카드뉴스', '뉴스레터', '게시물', '포스팅', 'SNS', '릴스', '쇼츠', '홍보 글'],
    daily: ['일일 보고', '주간 보고', '업무 보고', '오늘 한 일', '업무일지', '일보', '주보', '보고서로 정리'],
    grade: ['성적', '점수', '학점', '채점', '중간고사', '기말고사', '출석', '등급'],
    vibe: ['앱', '웹사이트', '사이트 만들', '코딩', '프로그램', '챗봇', '자동화', '바이브', '기능 개발'],
    startup: ['창업', '사업계획', '사업 아이디어', '투자', 'IR', '비즈니스 모델', '린캔버스', '시장성'],
    idea: ['아이디어', '제안서', '브레인스토밍', '기획안'],
    support: ['JTOCOM', '제이투컴', '교육 이력', '교육이력', '이력 추가', '이력 업데이트', '홈페이지에 추가'],
    research: ['조사', '리서치', '출처', '트렌드', '동향', '비교 분석', '논문', '시장 조사', '찾아 줘', '찾아줘'],
    vendor: ['업체', '외주', '견적', '벤더', '협력사'],
  };
  function routeByRule(text) {
    const scores = Object.entries(ROUTE_KW).map(([id, kws]) => [id, kws.reduce((a, k) => a + (text.toLowerCase().includes(k.toLowerCase()) ? k.length : 0), 0)]).sort((a, b) => b[1] - a[1]);
    const [top, second] = scores;
    return { id: top[1] ? top[0] : '', sure: top[1] > 0 && top[1] >= (second[1] || 0) * 1.5 };
  }

  async function route(text, ui) {
    let pick = routeByRule(text);
    if (aiReady() && !pick.sure) {
      ui.busy('어떤 Agent가 맞는지 고르는 중…');
      try {
        const r = await ai({ mode: 'route', text, agents: App.AGENTS.map(a => ({ id: a.id, name: a.name, desc: a.desc })) }, 30000);
        if (App.AGENTS.some(a => a.id === r.agent)) pick = { id: r.agent, sure: true };
      } catch { /* 규칙 결과를 씀 */ }
    }
    if (!pick.id) { ui.result([], [], 'rule', '어떤 Agent가 맞는지 찾지 못함. 강의·조사·성적처럼 할 일을 한 단어 넣어 다시 시도함'); return; }
    const agent = App.AGENTS.find(a => a.id === pick.id);
    safe(() => sessionStorage.setItem(PENDING, JSON.stringify({ agent: agent.id, text, at: Date.now() })));
    ui.result([{ label: '이동', value: agent.name }], [], 'rule');
    location.hash = agent.route;
  }

  /* Agent 화면에 들어왔을 때 목록에서 넘긴 내용이 있으면 꺼냄(1분 안에 넘긴 것만) */
  function takePending(agentId) {
    const p = safe(() => JSON.parse(sessionStorage.getItem(PENDING) || 'null'));
    if (!p || p.agent !== agentId || Date.now() - p.at > 60000) return '';
    safe(() => sessionStorage.removeItem(PENDING));
    return p.text;
  }

  return { parseLecture, parseProto, fillLecture, fillProto, route, takePending, aiReady };
})();
