# PRD — 강의교안 에이전트 웹뷰

최종 수정: 2026-11-30 · 상태: v0.3 (7단계, 실제 claude 실행은 미검증)

## 0. 첫 화면: 쩡샘의 Agent
- `localhost:8770` 첫 화면은 Agent 카드 목록(썸네일 포함 4개). Lecture Agent를 누르면 아래 7단계 프로세스 앱이 열리고, 상단 "← Agent 목록"으로 돌아옴
- 나머지 Agent(Vibe Coding / Content / Startup)는 첫 화면만 만든 프로토타입이며, 각자 다른 디자인 시스템(Terminal / Editorial / Bold)을 씀

## 1. 배경과 목적
- 강의마다 교안을 처음부터 새로 만드는 부담이 큼
- 산업군·주제·대상·교시/시간·난이도·발주처 정보를 입력하면 **웹뷰 교안**까지 한 번에 만드는 로컬 도구를 만듦
- 모든 강의 결과물은 **스크롤형 웹뷰**(참고: 유형 A/B/C/D 4종)이며, 앱 화면의 기준 해상도는 **1600px**임(앱 화면 최대 폭 1600, 웹뷰는 반응형)

## 2. 사용자와 사용 환경
- 사용자: 강사 본인 1명 (공유·배포 없음)
- 환경: 본인 Mac, 로컬 서버(127.0.0.1)와 브라우저. Claude Code(`claude` CLI) 로그인 필요
- 앱 형태: 웹뷰. 추후 PWA 설치까지만 고려하며 데스크톱 앱은 만들지 않음

## 3. 프로세스 (7단계)
| # | 단계 | 실행 주체 | 산출물 |
|---|---|---|---|
| 1 | 기본정보 입력 (강의 정보·구성 단위·시간·웹뷰 레이아웃·발주처 테마·로고·추가 조건) | 웹뷰 | 입력값 |
| 2 | 아젠다 확인 (회차별 아젠다 + 간략 내용) | 웹뷰 + claude | `brief.json`, `agenda.md` |
| 3 | 자료 조사 | claude (리서처) | `research.md` |
| 4 | 설계 (학습목표·개념·실습·시간표·퀴즈·출처표) | claude (강의 설계자) | `plan.md` |
| 5 | 웹뷰 제작 (스크롤형 강의교안 웹뷰, 유형 A/B/C/D) | claude (웹뷰 제작자) | `index.html` |
| 6 | 검수 | claude (검수 담당자) | `review.md` |
| 7 | 웹뷰 제공·내보내기 | 웹뷰 | 열람, **PDF 저장** |

- 2~6단계는 **단계마다 결과를 보고 승인 / 수정 요청 / 다시 시도**함. 승인하면 다음 단계가 자동 시작됨
- 별도의 "작성(lecture.md)" 단계는 없음. 내용의 원본은 `plan.md`이고, 5단계가 이를 스크롤형 강의교안 웹뷰(`index.html`)로 만듦. 슬라이드(1600×900)는 만들지 않음
- 공통 규칙은 `CLAUDE.md`, 산업군 규칙은 `.claude/skills/{산업군}/SKILL.md`를 따름(산업군 규칙 우선)

## 4. 기능 요구사항
### 4-1. 기본정보 입력 (1단계)
- 필수: 산업군, 주제, 대상, **구성 단위(교시 / 회차 / 주차 중 선택)**, 단위 수(1~16), 단위당 시간(30~240분), 난이도(입문/기초/심화)
- 선택: 단위 사이 휴식(기본 10분), 실습 비중(기본 50%), 강의일(시작~종료 기간), 실습 AI 도구, 반드시 포함·제외할 내용
- **웹뷰 레이아웃(선택)**: 자동 추천 / A 표형(하루·단발) / B 카드형(여러 차시) / C 학기·주차형. 선택지마다 참고 페이지 링크를 보여 줌. `brief.json`의 `curriculum_type`(`auto`·`A`·`B`·`C`)
- **발주처 테마·로고(선택)**: 기관명, 로고(**이미지 파일 또는 URL**, PNG·JPG·WEBP·SVG, 1MB 이하), 대표색, 강조색, 미리보기
  - URL은 서버가 내려받아 `assets/`에 저장함(파일이 있으면 파일 우선). http(s)만 허용하고 내부망·로컬 주소는 차단함
- 산업군 목록은 `.claude/skills/*/SKILL.md`에서 자동으로 읽음
- 입력값은 브라우저에 저장되어 새로고침해도 유지됨(로고 파일 제외)

### 4-2. 아젠다 확인 (2단계)
- 입력을 확정하면 요청서 확인 화면(입력 요약·시간 배분 막대·`brief.json` 받기)이 먼저 나오고, "아젠다 만들기"로 시작함
- claude가 `brief.json`만으로 `agenda.md`(교시별 제목·시간·간략 내용, 조사 질문, 가정)를 만듦. 웹 검색은 하지 않음
- 시간 계산: 수업 = 단위 수 × 단위당 분, 휴식 = (단위 수 − 1) × 휴식 분
- Claude Code에서 직접 실행하는 `/new-lecture` 명령어 복사 제공

### 4-3. 실행 (2~6단계)
- 진행 로그 실시간 표시(SSE), 취소, 오류 시 다시 시도
- 결과 미리보기: `.md`는 렌더링, `index.html`은 화면 안 프레임으로 표시(새 탭에서 열 수 있음)
- 수정 의견을 적어 해당 단계만 다시 작성

### 4-4. 제공·내보내기 (7단계)
- 강의교안 웹뷰 열람(프레임·새 탭), 산출물 열람, 폴더 열기, 이전 교안 다시 열기
- **내보내기는 PDF만**: 사용자가 "완료 처리"를 누르면 "PDF로 저장" 버튼이 열리고, 웹뷰가 `?print=1`로 새 탭에서 열려 인쇄 창(대상: PDF로 저장)을 띄움

### 4-5. 발주처 테마 적용 규칙
- 웹뷰는 템플릿(`templates/lecture.html`)의 CSS를 새로 쓰지 않고 `<body style>`에서 `--primary`·`--accent`만 덮어씀
- 로고는 `output/{폴더}/assets/logo.{확장자}`에 저장하고 웹뷰 상단 바에 넣음

## 5. 비기능 요구사항
- **해상도**: 앱 화면은 1600px 폭 기준으로 설계, 1180px 이하는 한 단 배치. 강의교안 웹뷰는 반응형(1024·800·600px 이하에서 레이아웃 변경)
- **폰트**: IBM Plex Sans KR / IBM Plex Mono
- **보안**: 127.0.0.1 바인딩, Host 검사, POST에 `X-Lecture-App` 헤더 필요, 요청 크기 제한
  - 로고: 형식·매직바이트 검사, 스크립트 포함 SVG 거부, 업로드 파일은 샌드박스 CSP로 제공
  - 웹뷰 미리보기는 앱과 다른 출처(`127.0.0.1` ↔ `localhost`)로 불러 앱 API 접근을 막음
  - claude에 허용하는 도구는 단계별로 제한(리서치만 WebSearch·WebFetch)
- **최신성·출처**: CLAUDE.md 4번 규칙 적용. 확인하지 못한 수치는 "확인 필요"로 표시

## 6. 폴더 구조
```
index.html            화면 골격
PRD.md / AGENT.md / CHANGELOG.md
css/    base · layout · components · stages · hub · themes
js/core/ util · calc · state · api
js/ui/   hub · proto · stepper · step-form · step-brief · step-run · step-output
js/main.js
data/   stages.js(단계 정의) · options.js(선택지·기본값) · agents.js(Agent 목록) · protos.js(프로토타입 첫 화면)
guides/  2-agenda · 3-research · 4-design · 5-web · 6-review (.md, 단계별 지침)
server/ server.py (정적 서빙 + claude 실행)
output/{YYYYMMDD}_{산업군}_{주제}/  brief.json, agenda.md, research.md, plan.md, index.html, review.md, assets/, state.json
```
- 앱이 읽는 파일: `CLAUDE.md`, `.claude/skills/`, `.claude/commands/new-lecture.md`, `templates/lecture.html`(`templates/slide.html`은 더 이상 쓰지 않음)
- `output/`은 첫 교안을 만들 때 서버가 자동으로 생성함

## 7. 실행 방법
```
python3 server/server.py          # 실제 claude 실행
python3 server/server.py --mock   # claude 없이 흐름만 확인
```
브라우저에서 http://localhost:8770 접속함. (`file://`로 열면 입력·요청서 단계만 쓸 수 있음)

## 8. 범위 밖 (이번 버전)
- PWA 설치, PPTX 생성, 서버 자동 PDF 생성(현재는 브라우저 인쇄), 여러 사용자·공유, 발주처 로고 자동 수집

## 9. 열린 질문
1. 산업군 추가 우선순위 (현재 `public`만 있음. `university`는 테마 변수만 있고 스킬 없음)
2. 발주처 로고·색을 강의 정보와 함께 저장해 재사용하는 "발주처 목록" 기능이 필요한지
3. PDF를 서버가 자동으로 만들게 할지(헤드리스 크롬 필요)
