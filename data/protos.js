/* 프로토타입 Agent(Vibe Coding / Content / Startup)의 첫 화면 정의. 화면은 Lecture Agent의 기본정보 입력과 같은 구조로 그림.
   필드 type: text | url | password | textarea | select | seg(하나 선택) | multi(여러 개 선택) | range | date.
   섹션 when: ['필드키', '값'] 을 주면 그 seg 값이 선택됐을 때만 보임. 모든 문구는 프로토타입용 임시 문구임. */
window.App = window.App || {};
App.PROTOS = {
  vibe: {
    title: '어떤 것을 만들까요?',
    lead: '만들고 싶은 것을 적으면, 요구사항 정리부터 구현·테스트까지 단계별로 함께 진행함.',
    steps: [
      ['아이디어 입력', '만들 것·사용자·환경·도구'], ['요구사항 정리', '기능 목록과 우선순위'], ['설계', '화면·데이터·구조'],
      ['구현', 'AI 코딩 도구로 작성'], ['테스트', '동작 확인과 수정'], ['공유·배포', '실행 방법과 공유'],
    ],
    sections: [
      { title: '만들 것', fields: [
        { k: 'name', label: '프로젝트 이름', type: 'text', ph: '예: 회의록 요약 챗봇', req: true },
        { k: 'one', label: '한 줄 설명', type: 'text', ph: '예: 회의 녹취를 붙여 넣으면 결정 사항을 정리해 줌', req: true },
        { k: 'feat', label: '핵심 기능 (3~5개)', type: 'textarea', ph: '한 줄에 하나씩 적음', span: 2 },
      ] },
      { title: '사용자와 환경', fields: [
        { k: 'user', label: '대상 사용자', type: 'text', ph: '예: 팀 리더, 비개발자' },
        { k: 'data', label: '데이터', type: 'seg', opts: ['없음', '로컬 파일', '외부 API', 'DB'], def: '없음' },
        { k: 'plat', label: '실행 환경 (여러 개 선택)', type: 'multi', opts: ['웹', '모바일 웹', '데스크톱', 'CLI'], def: ['웹'], span: 2 },
      ] },
      { title: 'AI 코딩 방식', fields: [
        { k: 'tool', label: '사용할 도구', type: 'select', opts: ['Claude Code', 'Codex', 'Cursor', 'Gemini CLI', '기타'] },
        { k: 'lv', label: '코딩 경험', type: 'seg', opts: ['입문', '기초', '심화'], def: '입문' },
        { k: 'min', label: '작업 시간', type: 'range', min: 30, max: 240, step: 30, def: 90, unit: '분', span: 2 },
      ] },
      { title: '제약 조건', optional: true, fields: [
        { k: 'use', label: '꼭 쓸 기술', type: 'text', ph: '예: React, Python' },
        { k: 'no', label: '쓰지 않을 것', type: 'text', ph: '예: 유료 API' },
      ] },
    ],
    cta: '다음: 요구사항 정리 →',
  },
  content: {
    title: '어떤 콘텐츠를 만들까요?',
    lead: '주제와 채널을 정하면, 아웃라인부터 채널별 변환과 발행 일정까지 이어서 정리함.',
    steps: [
      ['기획 입력', '주제·채널·독자·톤'], ['아웃라인', '구성과 핵심 문장'], ['초안 작성', '본문 초안'],
      ['톤·편집', '말투와 표현 다듬기'], ['채널 변환', '채널별 형식으로 변환'], ['발행 일정', '캘린더와 체크리스트'],
    ],
    sections: [
      { title: '콘텐츠 기본', fields: [
        { k: 'topic', label: '주제', type: 'text', ph: '예: 신입 팀원을 위한 AI 업무 활용법', req: true },
        { k: 'msg', label: '핵심 메시지 한 줄', type: 'text', ph: '독자가 기억했으면 하는 한 문장', req: true },
        { k: 'goal', label: '목적', type: 'seg', opts: ['인지', '설명', '전환', '관계'], def: '설명', span: 2 },
      ] },
      { title: '채널과 형식', fields: [
        { k: 'ch', label: '발행 채널 (여러 개 선택)', type: 'multi', opts: ['블로그', '뉴스레터', '인스타그램', '링크드인', '영상 스크립트'], def: ['블로그'], span: 2 },
        { k: 'len', label: '분량', type: 'seg', opts: ['짧게', '보통', '길게'], def: '보통' },
        { k: 'date', label: '발행 목표일', type: 'date' },
      ] },
      { title: '독자와 톤', fields: [
        { k: 'aud', label: '타깃 독자', type: 'text', ph: '예: 입사 1~2년 차 직장인' },
        { k: 'tone', label: '톤앤매너', type: 'seg', opts: ['전문적', '친근한', '담백한', '재치 있는'], def: '친근한' },
        { k: 'brand', label: '브랜드 가이드', type: 'textarea', ph: '자주 쓰는 표현, 피할 표현, 말투 규칙', span: 2 },
      ] },
      { title: '자료', optional: true, fields: [
        { k: 'kw', label: '키워드', type: 'text', ph: '쉼표로 구분' },
        { k: 'ref', label: '참고 링크·메모', type: 'textarea', ph: '참고할 글, 인용할 자료' },
      ] },
    ],
    cta: '다음: 아웃라인 →',
  },
  startup: {
    title: '어떤 아이템을 키워 볼까요?',
    lead: '아이템을 한 줄로 적으면, 고객·시장·사업모델을 거쳐 검증 계획과 사업계획서까지 정리함.',
    steps: [
      ['아이디어 입력', '아이템·문제·고객·단계'], ['문제·고객 정의', '누구의 어떤 문제인가'], ['시장 조사', '근거 있는 시장 자료'],
      ['비즈니스 모델', '가치 제안과 수익 구조'], ['검증 계획', '가설과 실험 설계'], ['사업계획서', '목적별 문서 정리'],
    ],
    sections: [
      { title: '아이템', fields: [
        { k: 'item', label: '아이템 한 줄', type: 'text', ph: '예: 소상공인을 위한 AI 리뷰 답글 도우미', req: true, span: 2 },
        { k: 'prob', label: '해결하려는 문제', type: 'textarea', ph: '고객이 지금 겪는 불편을 구체적으로 적음', span: 2 },
        { k: 'alt', label: '기존 대안', type: 'text', ph: '고객이 지금 쓰는 방법', span: 2 },
      ] },
      { title: '고객', fields: [
        { k: 'cust', label: '핵심 고객', type: 'text', ph: '예: 직원 3명 이하 음식점 사장님' },
        { k: 'type', label: '고객 유형', type: 'seg', opts: ['B2C', 'B2B', 'B2G'], def: 'B2B' },
      ] },
      { title: '현재 단계와 목표', fields: [
        { k: 'stage', label: '현재 단계', type: 'seg', opts: ['아이디어', 'MVP', '출시', '성장'], def: '아이디어' },
        { k: 'team', label: '팀 규모', type: 'select', opts: ['1인', '2~3명', '4~9명', '10명 이상'] },
        { k: 'goal', label: '이번 목표 (여러 개 선택)', type: 'multi', opts: ['고객 검증', '투자 유치', '정부 지원사업', '사내 승인'], def: ['고객 검증'], span: 2 },
      ] },
      { title: '보유 자원', optional: true, fields: [
        { k: 'ind', label: '산업군', type: 'select', opts: ['IT·소프트웨어', '제조', '유통·커머스', '교육', '헬스케어', '금융', '기타'] },
        { k: 'asset', label: '강점·보유 자산', type: 'textarea', ph: '팀 경력, 기술, 네트워크, 데이터 등' },
      ] },
    ],
    cta: '다음: 문제·고객 정의 →',
  },
  daily: {
    title: '오늘은 무엇을 보고할까요?',
    lead: '한 일과 이슈를 적으면, 읽는 사람 기준으로 정리한 일일·주간 보고서 초안을 만들어 줌.',
    steps: [
      ['보고 정보 입력', '종류·대상·업무 내용'], ['자료 수집', '업무 기록과 지표 모으기'], ['요약·정리', '핵심 성과와 이슈 요약'],
      ['보고서 초안', '양식에 맞춰 작성'], ['검토', '수치·표현 점검'], ['공유', '채널별 전달'],
    ],
    sections: [
      { title: '보고 기본', fields: [
        { k: 'kind', label: '보고 종류', type: 'seg', opts: ['일일', '주간', '월간'], def: '일일' },
        { k: 'day', label: '보고 기준일', type: 'date' },
        { k: 'to', label: '보고 대상', type: 'text', ph: '예: 팀장, 사업부장' },
        { k: 'who', label: '작성자·부서', type: 'text', ph: '예: 교육사업팀 홍길동' },
      ] },
      { title: '업무 내용', fields: [
        { k: 'done', label: '완료한 일', type: 'textarea', ph: '한 줄에 하나씩 적음', span: 2 },
        { k: 'ing', label: '진행 중인 일', type: 'textarea', ph: '진행률이나 예상 완료일을 함께 적음' },
        { k: 'issue', label: '이슈·요청 사항', type: 'textarea', ph: '도움이 필요한 내용, 지연 사유' },
      ] },
      { title: '지표', optional: true, fields: [
        { k: 'kpi', label: '핵심 지표', type: 'text', ph: '예: 문의 응대 42건, 완료율 85%' },
        { k: 'memo', label: '비교 기준', type: 'text', ph: '예: 전주 대비, 목표 대비' },
      ] },
      { title: '형식', fields: [
        { k: 'len', label: '분량', type: 'seg', opts: ['한 줄 요약', '한 페이지', '상세'], def: '한 페이지' },
        { k: 'tone', label: '문체', type: 'seg', opts: ['개조식', '서술식'], def: '개조식' },
        { k: 'ch', label: '공유 방법 (여러 개 선택)', type: 'multi', opts: ['이메일', '메신저', '노션', 'PDF'], def: ['이메일'], span: 2 },
      ] },
    ],
    cta: '다음: 자료 수집 →',
  },
  idea: {
    title: '어떤 주제의 아이디어가 필요한가요?',
    lead: '주제와 조건을 주면 아이디어를 폭넓게 내고, 기준에 따라 추려서 제안서 구조로 정리함.',
    steps: [
      ['주제 입력', '배경·목표·조건'], ['아이디어 발산', '다양한 방향으로 확장'], ['평가·선별', '기준표로 비교'],
      ['제안서 구조', '목차와 핵심 문장'], ['보완', '리스크·실행 계획'], ['제출', '문서로 내보내기'],
    ],
    sections: [
      { title: '제안 배경', fields: [
        { k: 'topic', label: '주제', type: 'text', ph: '예: 신입 교육 만족도를 높이는 방법', req: true, span: 2 },
        { k: 'goal', label: '제안 목적', type: 'seg', opts: ['문제 해결', '신규 사업', '개선', '공모·대회'], def: '문제 해결', span: 2 },
        { k: 'tgt', label: '제안 대상', type: 'text', ph: '예: 본부장, 심사위원, 고객사' },
        { k: 'due', label: '제출 기한', type: 'date' },
      ] },
      { title: '조건', fields: [
        { k: 'cons', label: '지켜야 할 조건', type: 'textarea', ph: '예산, 인력, 법규, 기존 방침', span: 2 },
        { k: 'bud', label: '예산 규모', type: 'select', opts: ['제한 없음', '소액(백만 원 이하)', '중간(수천만 원)', '대규모'] },
        { k: 'per', label: '실행 기간', type: 'range', min: 1, max: 12, step: 1, def: 3, unit: '개월' },
      ] },
      { title: '발산 방식', fields: [
        { k: 'cnt', label: '아이디어 수', type: 'seg', opts: ['5개', '10개', '20개'], def: '10개' },
        { k: 'sty', label: '방향 (여러 개 선택)', type: 'multi', opts: ['현실적', '파격적', '저비용', '기술 활용'], def: ['현실적'], span: 2 },
      ] },
      { title: '평가 기준', optional: true, fields: [
        { k: 'crit', label: '중요하게 볼 기준 (여러 개 선택)', type: 'multi', opts: ['실현 가능성', '비용', '참신성', '효과', '속도'], def: ['실현 가능성', '효과'], span: 2 },
      ] },
    ],
    cta: '다음: 아이디어 발산 →',
  },
  grade: {
    title: '어떤 과목의 성적을 관리할까요?',
    lead: '과목 정보와 평가 비율을 정해 두면, 점수 입력부터 등급 산출·검증·성적표까지 이어서 처리함.',
    steps: [
      ['과목 정보', '학기·과목·수강 인원'], ['학생 명단', '불러오기·확인'], ['평가 기준', '비율과 등급 체계'],
      ['점수 입력', '항목별 점수 정리'], ['산출·검증', '등급 계산과 이상값 점검'], ['성적표 내보내기', '파일로 저장'],
    ],
    sections: [
      { title: '과목 정보', fields: [
        { k: 'sub', label: '과목명', type: 'text', ph: '예: 생성형 AI 활용', req: true },
        { k: 'term', label: '학기', type: 'select', opts: ['2026-1학기', '2026-2학기', '여름 계절학기', '겨울 계절학기'] },
        { k: 'cls', label: '대상(학과·학년)', type: 'text', ph: '예: 경영학과 2학년' },
        { k: 'cnt', label: '수강 인원', type: 'range', min: 5, max: 200, step: 5, def: 40, unit: '명' },
      ] },
      { title: '평가 비율', fields: [
        { k: 'att', label: '출석', type: 'range', min: 0, max: 50, step: 5, def: 10, unit: '%' },
        { k: 'mid', label: '중간고사', type: 'range', min: 0, max: 50, step: 5, def: 30, unit: '%' },
        { k: 'fin', label: '기말고사', type: 'range', min: 0, max: 50, step: 5, def: 40, unit: '%' },
        { k: 'hw', label: '과제', type: 'range', min: 0, max: 50, step: 5, def: 20, unit: '%' },
      ] },
      { title: '성적 산출', fields: [
        { k: 'way', label: '평가 방식', type: 'seg', opts: ['절대평가', '상대평가'], def: '절대평가' },
        { k: 'sys', label: '등급 체계', type: 'seg', opts: ['A~F', 'P/F', '100점'], def: 'A~F' },
        { k: 'rnd', label: '반올림', type: 'select', opts: ['소수 첫째 자리', '정수', '소수 둘째 자리'] },
      ] },
      { title: '자료 가져오기', optional: true, fields: [
        { k: 'src', label: '점수 입력 방법 (여러 개 선택)', type: 'multi', opts: ['직접 입력', 'CSV 파일', '엑셀 파일'], def: ['직접 입력'], span: 2 },
        { k: 'note', label: '특이 사항', type: 'textarea', ph: '이의 신청, 결시, 가산점 규정', span: 2 },
      ] },
    ],
    cta: '다음: 학생 명단 →',
  },
  support: {
    title: '어떤 교육 이력을 추가할까요?',
    lead: '교육 정보를 넣고 작업 방식을 고르면, 커리큘럼 페이지를 새로 만들거나 내가 만든 URL을 연결해 JTOCOM 교육 페이지에 이력을 추가하고 커밋·배포까지 진행함.',
    steps: [
      ['이력 입력', '교육 정보·작업 방식'], ['페이지 준비', '새 페이지 생성 또는 URL 확인'], ['이력 카드 작성', 'LECTURES 항목·썸네일'],
      ['미리보기', '교육 페이지에서 확인'], ['커밋·배포', 'GitHub Pages 반영'], ['링크 점검', '배포 URL·잠금 확인'],
    ],
    sections: [
      { title: '교육 정보', fields: [
        { k: 'name', label: '교육명', type: 'text', ph: '예: 미라클평생교육원 로봇·피지컬AI 온라인 직무 콘텐츠', req: true, span: 2 },
        { k: 'period', label: '기간', type: 'text', ph: '예: 2026.12 또는 2026.03~05', req: true, hint: 'YYYY.MM 형식. 진행 중이면 2025.03~현재' },
        { k: 'org', label: '기관명', type: 'text', ph: '예: 미라클평생교육원' },
        { k: 'target', label: '대상 분류', type: 'seg', opts: ['기업', '공공기관', '대학', '부트캠프'], def: '기업', span: 2, hint: '교육 페이지 필터(EDU_TARGETS) 값과 같아야 목록에 잡힘' },
        { k: 'summary', label: '한두 문장 요약', type: 'textarea', ph: '비워 두면 커리큘럼 내용을 보고 자동으로 작성함', span: 2 },
      ] },
      { title: '작업 방식', fields: [
        { k: 'mode', label: '페이지를 어떻게 준비할까요?', type: 'seg', opts: ['새 페이지 만들기', '내 URL 연결'], def: '새 페이지 만들기', span: 2,
          hint: '새 페이지: JTOCOM/outputs/에 커리큘럼 페이지를 만듦 · URL 연결: 이미 만든 페이지 주소만 이력에 연결함' },
      ] },
      { title: '새 페이지 만들기', when: ['mode', '새 페이지 만들기'], fields: [
        { k: 'range', label: '커리큘럼 범위', type: 'text', ph: '예: M11~M15', req: true },
        { k: 'folder', label: '폴더 이름', type: 'text', ph: '예: 202612_miracle', hint: 'outputs/{폴더 이름}/index.html 로 만들어짐 · 영문·숫자·_-' },
        { k: 'curri', label: '커리큘럼 내용', type: 'textarea', ph: '과정명·차시 목록을 붙여 넣거나 원본 파일 경로를 적음', span: 2 },
        { k: 'ref', label: 'UI 참고 URL', type: 'url', ph: 'https://heejeong-kim.github.io/djbea/', span: 2, hint: '헤더·히어로·카드 구성을 비슷하게 맞춤' },
        { k: 'scope', label: '노출 범위', type: 'seg', opts: ['커리큘럼만 노출', '교안까지 공개'], def: '커리큘럼만 노출', hint: '커리큘럼만: 강의교안은 만들지 않음' },
        { k: 'thumb', label: '썸네일', type: 'seg', opts: ['자동 생성', '직접 지정'], def: '자동 생성' },
        { k: 'lock', label: '교안 선택 시', type: 'seg', opts: ['비밀번호 입력창', '잠금 없음'], def: '비밀번호 입력창' },
        { k: 'pw', label: '비밀번호', type: 'password', ph: '교육 관계자용 비밀번호', hint: '원문은 저장하지 않고 SHA-256 해시만 페이지에 넣음' },
      ] },
      { title: '내 URL 연결', when: ['mode', '내 URL 연결'], fields: [
        { k: 'url', label: '연결할 URL', type: 'url', ph: 'https://heejeong-kim.github.io/…', req: true, span: 2 },
        { k: 'label', label: '링크 이름', type: 'seg', opts: ['강의교안', '커리큘럼', '특강 페이지', '직접 입력'], def: '강의교안' },
        { k: 'labelText', label: '링크 이름 직접 입력', type: 'text', ph: '예: 특강 자료', hint: '"직접 입력"을 고른 경우에만 씀' },
        { k: 'thumbUrl', label: '썸네일 경로', type: 'text', ph: '예: assets/images/edu/01.jpg', hint: '저장소 안의 상대 경로. 비워 두면 "이미지 준비중"으로 표시', span: 2 },
      ] },
      { title: '반영·배포', fields: [
        { k: 'show', label: '노출 위치 (여러 개 선택)', type: 'multi', opts: ['교육 페이지 목록', '메인 최신 8건', '대표 이력(featured)'], def: ['교육 페이지 목록', '메인 최신 8건'], span: 2 },
        { k: 'deploy', label: '어디까지 진행할까요?', type: 'seg', opts: ['커밋·배포·링크', '커밋만', '미리보기만'], def: '커밋·배포·링크', span: 2,
          hint: '커밋·배포: JTOCOM 저장소에 push 후 GitHub Pages 반영을 확인하고 교육 페이지 링크를 점검함' },
      ] },
    ],
    cta: '다음: 페이지 준비 →',
  },
  research: {
    title: '무엇을 조사할까요?',
    lead: '조사 질문과 범위를 정하면, 출처를 찾고 검증한 뒤 근거를 붙여 보고서로 정리함.',
    steps: [
      ['조사 질문', '질문·목적·범위'], ['출처 탐색', '자료를 폭넓게 수집'], ['자료 검증', '출처·기준 시점·수치 확인'],
      ['종합·분석', '공통점과 차이 정리'], ['보고서 초안', '결론과 근거 작성'], ['출처 정리', '인용 목록 만들기'],
    ],
    sections: [
      { title: '조사 질문', fields: [
        { k: 'q', label: '알고 싶은 것', type: 'text', ph: '예: 국내 대학의 생성형 AI 교육 가이드라인 현황은?', req: true, span: 2 },
        { k: 'goal', label: '조사 목적', type: 'seg', opts: ['의사결정', '기획', '학습', '보고'], def: '기획', span: 2 },
        { k: 'scope', label: '다룰 범위·제외할 범위', type: 'textarea', ph: '예: 공식 발표 중심, 사견 제외', span: 2 },
      ] },
      { title: '범위', fields: [
        { k: 'per', label: '기간', type: 'select', opts: ['최근 6개월', '최근 1년', '최근 3년', '기간 제한 없음'] },
        { k: 'reg', label: '지역', type: 'seg', opts: ['국내', '해외', '모두'], def: '국내' },
        { k: 'depth', label: '조사 깊이', type: 'seg', opts: ['빠르게', '보통', '깊이'], def: '보통', span: 2 },
      ] },
      { title: '출처', fields: [
        { k: 'src', label: '사용할 출처 (여러 개 선택)', type: 'multi', opts: ['공식 문서', '논문', '뉴스', '통계', '기관 보고서', '블로그'], def: ['공식 문서', '통계'], span: 2 },
        { k: 'ex', label: '제외할 출처', type: 'text', ph: '예: 출처 불명 커뮤니티 글' },
        { k: 'chk', label: '검증 방식', type: 'seg', opts: ['출처 표기만', '수치 교차 확인'], def: '수치 교차 확인' },
      ] },
      { title: '결과물', fields: [
        { k: 'fmt', label: '형식', type: 'seg', opts: ['요약', '비교표', '보고서'], def: '보고서' },
        { k: 'len', label: '분량', type: 'range', min: 1, max: 20, step: 1, def: 5, unit: '쪽' },
      ] },
    ],
    cta: '다음: 출처 탐색 →',
  },
  vendor: {
    title: '어떤 업체를 정리할까요?',
    lead: '흩어진 업체 정보를 붙여 넣으면, 항목별로 정리하고 기준에 따라 비교해 한눈에 보는 목록으로 만들어 줌. 없는 정보는 지어내지 않고 빈칸으로 둠.',
    steps: [
      ['업체 정보 입력', '목적·업체 목록·정리 항목'], ['자료 수집', '공개 정보와 메모 모으기'], ['항목 정리', '연락처·견적·조건 표로 정리'],
      ['비교·평가', '기준별 점검'], ['목록 완성', '누락 정보 표시'], ['내보내기', '표·파일로 저장'],
    ],
    sections: [
      { title: '정리 목적', fields: [
        { k: 'goal', label: '목적', type: 'seg', opts: ['신규 발굴', '기존 업체 관리', '견적 비교', '계약 갱신'], def: '견적 비교', span: 2 },
        { k: 'cat', label: '업체 분야', type: 'text', ph: '예: 행사 인쇄·굿즈 제작업체', req: true },
        { k: 'reg', label: '지역', type: 'seg', opts: ['전국', '수도권', '지역 한정'], def: '전국' },
      ] },
      { title: '업체 목록', fields: [
        { k: 'list', label: '업체 정보 붙여넣기', type: 'textarea', ph: '업체명, 담당자, 연락처, 견적 메모 등을 그대로 붙여 넣음', span: 2 },
        { k: 'src', label: '자료 형태 (여러 개 선택)', type: 'multi', opts: ['직접 입력', '엑셀·CSV', '명함·메모', '이메일 내용'], def: ['직접 입력'], span: 2 },
      ] },
      { title: '정리 항목', fields: [
        { k: 'cols', label: '정리할 항목 (여러 개 선택)', type: 'multi', opts: ['업체명', '담당자', '연락처', '견적', '납기', '계약 조건', '거래 이력', '평가 메모'], def: ['업체명', '담당자', '연락처', '견적'], span: 2 },
      ] },
      { title: '비교·평가', optional: true, fields: [
        { k: 'crit', label: '비교 기준 (여러 개 선택)', type: 'multi', opts: ['가격', '품질', '납기', '신뢰도', '응대'], def: ['가격', '납기'], span: 2 },
        { k: 'sort', label: '정렬', type: 'seg', opts: ['이름순', '가격순', '평가순'], def: '이름순' },
        { k: 'fmt', label: '결과 형태', type: 'seg', opts: ['표', '카드', '엑셀 파일'], def: '표' },
      ] },
    ],
    cta: '다음: 자료 수집 →',
  },
};
