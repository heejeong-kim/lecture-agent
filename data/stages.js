/* 7단계 프로세스 정의. 2~6단계는 서버(claude -p)가 실행하고 사용자가 단계마다 승인함. */
window.App = window.App || {};
App.STEPS = [
  { n: 1, key: 'form',     name: '기본정보 입력',  desc: '강의 정보·구성·시간·레이아웃·발주처 테마·로고' },
  { n: 2, key: 'agenda',   name: '아젠다 확인',    desc: '회차별 아젠다와 간략 내용 정리', file: 'agenda.md' },
  { n: 3, key: 'research', name: '자료 조사',      desc: '최신 사례·정책을 찾고 출처 기록', file: 'research.md' },
  { n: 4, key: 'design',   name: '설계',           desc: '학습목표·개념·실습·시간표', file: 'plan.md' },
  { n: 5, key: 'web',      name: '웹뷰 제작',      desc: '스크롤형 강의교안 웹뷰(A/B/C/D 레이아웃)', file: 'index.html' },
  { n: 6, key: 'review',   name: '검수',           desc: '규칙·사실·출처 점검', file: 'review.md' },
  { n: 7, key: 'output',   name: '웹뷰 제공·내보내기', desc: '웹뷰 열람, PDF로 내보내기' },
];
App.LAST = App.STEPS.length;   /* 마지막 단계 번호(제공·내보내기) */

/* 산출물 설명 (7단계 카드용). 내보내기는 PDF만 제공하고 나머지는 열람용임. */
App.FILES = [
  { name: 'index.html',  title: '강의교안 웹뷰', desc: '스크롤형 · 시간표·강의 멘트·실습 가이드·퀴즈 정답·출처표', kind: 'html' },
  { name: 'review.md',   title: '검수 결과',     desc: '점검표·출처 확인 상태·남은 이슈', kind: 'md' },
  { name: 'plan.md',     title: '설계안',        desc: '학습목표·개념·실습·시간표·퀴즈·출처표', kind: 'md' },
  { name: 'research.md', title: '조사 노트',     desc: '출처·기준 시점·확인 상태', kind: 'md' },
  { name: 'agenda.md',   title: '아젠다',        desc: '회차별 아젠다와 간략 내용', kind: 'md' },
  { name: 'brief.json',  title: '요청서',        desc: '입력값 원본', kind: 'json' },
];
