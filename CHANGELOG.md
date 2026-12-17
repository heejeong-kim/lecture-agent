# 변경이력

형식: 날짜 · 버전 · 변경 내용. 최신 항목이 위에 옴. 규칙(CLAUDE.md, 스킬, AGENT.md)을 바꾸면 여기에도 적음.

## 0.11.0 (2026-12-17)
- **스마트 입력(텍스트·음성 → 자동 채우기)**: 모든 Agent 입력 폼 맨 위에 '하고 싶은 내용' 상자 추가. 적거나 마이크로 말하면 입력 칸을 자동으로 채움(채운 칸은 잠깐 강조, 빈 필수 칸 안내)
  - Agent 목록: '무엇을 할까요?' → 맞는 Agent를 골라 들어가서 그 화면의 입력 칸까지 이어서 채움
  - Lecture Agent: 산업군·주제·대상·난이도·구성 단위·횟수·회당 시간·휴식·실습 비중·날짜(다음 주 화요일 같은 표현 포함)·도구·발주처·포함/제외 해석
  - 시안·JTOCOM·Research Agent: `data/protos.js` 필드 정의로 자동 해석(공통 `protoForm`에 붙어 새 Agent도 자동 적용)
  - 해석 2단계: ① 규칙 해석(즉시, GitHub 실행 모드에서도 동작) ② 로컬 서버 + claude CLI가 있으면 `POST /api/smart`(`server/smart.py`, haiku 우선)로 다시 정리
  - 음성: 브라우저 Web Speech API(ko-KR). 마이크를 다시 누르면 멈추고 바로 자동 채우기. ⌘/Ctrl+Enter로 실행
  - 파일: `js/core/smart.js`, `js/ui/smart-input.js`, `css/smart.css`, `server/smart.py` 추가 / `index.html`, `js/ui/step-form.js`, `js/ui/proto.js`, `js/ui/hub.js`, `server/server.py` 수정. 수정 전 원본은 `_backup/20261217_smart-input/`

## 0.10.0
- **웹 화면에서 바로 GitHub 실행**: 로컬 서버가 없으면 웹 화면이 GitHub API로 직접 작업을 등록·추적함(`js/core/gh.js`). 처음 한 번 'GitHub 연결'에서 토큰 입력(이 브라우저에만 저장)
  - 강의교안: [확정하고 교안 만들기] → 이슈 등록 → Actions 2~6단계. 단계마다 작업 브랜치에 push해 결과가 화면에 바로 보임, 진행 중인 단계를 자동으로 따라감. 7단계에서 웹뷰 미리보기·수정 요청(@claude)·완료 처리(PR 머지)·PDF 저장
  - 0.9.1의 'GitHub 요청서를 새 탭으로 여는 방식'은 없앰
- **JTOCOM Agent GitHub 실행**: `.github/workflows/jtocom.yml` + `scripts/gh_jtocom.py`(로컬 검증·프롬프트·점검 재사용). 페이지 준비 → 이력 카드 → 미리보기(작업 브랜치+PR) → 웹 화면 승인 시 PR 머지 → 링크 점검. 비밀번호는 브라우저에서 SHA-256 해시로 바꿔 보냄. 필요한 비밀값 `JTOCOM_TOKEN`
- 미리보기 페이지는 sandbox 틀(jsDelivr로 CSS·이미지 연결)에서 열어 앱·토큰에 접근하지 못하게 함
- 로컬 서버 모드는 그대로 동작함(서버가 켜져 있으면 로컬 우선)

## 0.9.1
- 웹 화면 GitHub 실행 모드: 로컬 서버가 없으면 '서버가 연결되지 않음' 대신 'GitHub 실행 모드'로 동작. 2단계 '[GitHub에서 교안 만들기 →]'가 입력값을 채운 GitHub 요청서(이슈 폼)를 새 탭으로 엶
- 서버 없이 열어도 산업군 18개 전체가 선택지에 나옴(`data/options.js`의 `fallbackIndustries`), 저장소는 `githubRepo`로 지정

## 0.9.0
- **GitHub 실행 모드 추가(Lecture Agent)**: 로컬 서버 없이 GitHub Actions + Claude Code Action으로 교안 생성. 안내는 `GITHUB.md`
  - 이슈 폼 `.github/ISSUE_TEMPLATE/lecture.yml`(요청서) → `.github/workflows/lecture.yml`(2~6단계 실행 → 점검 → PR 생성 → 이슈에 링크)
  - 수정 요청 `.github/workflows/claude.yml`: PR·이슈 댓글 `@claude …` → 같은 PR에 수정 커밋
  - `scripts/gh_brief.py`(이슈 → brief.json, 서버 검증 함수 재사용), `scripts/gh_prompt.py`(서버 `build_prompt` 재사용), `scripts/gh_check.py`(산출물 점검)
  - 저장소 주인의 요청만 실행, `.gitignore`로 `jobs/`·`repos/`·`research/` 제외

## 0.8.0
- **Research Agent 실제 동작 연결**: 서버 `server/research.py`, 화면 `js/ui/research.js`, 지침 `guides/research.md`. 조사 질문 → 출처 탐색(웹 검색, [S#] 번호) → 자료 검증(판정표) → 종합·분석 → 보고서 초안 → 출처 정리(references.md + 인쇄용 report.html). 단계마다 승인·수정 요청·다시 시도, 이전 조사 목록, 파일 내려받기. Agent 목록 카운트에 조사 수 반영
- Research 테마: 섹션 번호 [1]이 세로로 깨지던 문제 수정
- JTOCOM Agent 저장소를 GitHub로 변경: `jtocom.json`의 `repo_url`(https://github.com/heejeong-kim/JTOCOM). 처음 한 번 화면의 'GitHub에서 저장소 받기'로 `lecture-agent/repos/JTOCOM`에 받아 두고, 작업마다 시작 전에 `git pull --ff-only`로 최신화한 뒤 커밋·push함. 로컬 홈페이지 폴더는 더 이상 쓰지 않음
- 각 Agent에 들어가면 항상 새로 만들기(1단계 입력) 상태로 시작: 마지막 작업 자동 복원 제거(Lecture·JTOCOM), Agent 이동 시 화면을 새로 그림. 진행 중이던 작업은 좌측 '이전 교안/이전 작업'에서 엶
- JTOCOM Agent: git 미연결 상태에서도 '미리보기' 단계가 동작(추가된 항목으로 확인). 이력 카드 단계에 WebFetch 허용(연결 URL을 읽고 요약 작성), 미래 기간은 '~할 예정입니다'로 작성. localhost·사설망 주소는 연결 URL로 받지 않음
- Agent 목록 카운트를 실제 데이터로 변경(시연용 DEMO 값 제거): `GET /api/counts` — Lecture는 output/ 교안 폴더 수, JTOCOM은 jobs/jtocom 작업 수, 서버 연결 전인 시안 Agent는 0
- JTOCOM Agent: 서버 상태 안내 세분화(서버 꺼짐 / 예전 버전 서버라 재시작 필요 / 파일로 열림) + '다시 확인' 버튼. JTOCOM API 오류는 500 JSON으로 원인 표시
- 레이아웃 수정: 이전 교안을 열면(2~7단계) 화면 폭이 내용 폭만큼 줄어 좌우로 좁아지던 문제 해결(`.shell`에 `width:100%`). 새 교안 만들기·이전 교안·시안 Agent 모두 같은 폭(최대 1600px)으로 고정
- Idea Proposal Agent 디자인 교체: Sticky(플랫한 네오 브루탈) → **Spark**(크림 바탕 위 앰버·코랄·라일락 빛 번짐, 반투명 유리 카드·여러 겹 그림자, 그라데이션 히어로·번호·버튼에 입체 하이라이트와 발광, 칩·카드 hover 떠오름)
- Agent 이름 변경: Lecture Support Agent → **JTOCOM Agent**(마크 J, 설명은 JTOCOM 교육이력 업데이트로 수정, id·경로 `#/support`는 유지)
- JTOCOM Agent 첫 화면 구성: 교육 정보 → 작업 방식(새 페이지 만들기 / 내 URL 연결) → 방식별 입력 → 반영·배포. 새 페이지는 커리큘럼 범위·UI 참고 URL·노출 범위(커리큘럼만)·비밀번호 잠금(SHA-256 해시) 입력, URL 연결은 URL·링크 이름·썸네일 입력. 결과는 JTOCOM `assets/js/lectures-data.js`의 LECTURES 항목 형식(name·period·target·org·summary·thumb·links)에 맞춤
- JTOCOM Agent: 시작 차단 조건을 'GitHub와 내용이 다른 추적 파일'로 좁힘. 미추적 파일(백업·비공개 교안 등)은 막지 않고 작업 시작 시점 목록(baseline)으로 기록해 경고·커밋에서 제외
- JTOCOM Agent: git이 아닌 JTOCOM 폴더를 화면에서 바로 GitHub 저장소에 연결하는 버튼 추가(`POST /api/jtocom/connect`: init → origin 추가 → fetch → reset --mixed, 로컬 파일은 그대로 둠)
- **JTOCOM Agent 실제 동작 연결**: 서버 `server/jtocom.py`(페이지 준비·이력 카드는 claude, 미리보기·커밋·배포·링크 점검은 서버), 화면 `js/ui/jtocom.js`(단계 바·로그·결과·미리보기·승인/수정/다시 시도·이전 작업), 지침 `guides/jtocom-1-page.md`·`jtocom-2-card.md`, 설정 `jtocom.json`(저장소·배포 주소). 미리보기 승인 시 확인 창을 띄운 뒤 커밋·push
- 프로토타입 공통: `protoForm`·`protoValues`로 폼 생성·값 수집을 분리(실제 Agent가 같은 폼을 씀). `main.js`의 `App.LIVE`에 등록된 Agent는 시안 대신 실제 화면을 그림
- 프로토타입 공통: 필드 type `url`·`password` 추가, 섹션 `when`(선택값에 따라 섹션 표시·번호 재정렬) 추가
- Agent 목록: 썸네일 모션 추가(평소 6초 주기로 천천히 떠오르는 움직임, 카드마다 시차·hover 시 1.12배 확대, 움직임 줄이기 설정 시 끔)
- Agent 목록: 카드 그리드를 헤더와 푸터 사이에서 위아래 가운데 정렬
- 공통 푸터 추가: 다크 네이비(#0F1320) 배경, 우측 정렬 "COPYRIGHT (C) 2026 KIM HEE JEONG ALL RIGHTS RESERVED."
- Agent 목록: OPEN 우측에 동그라미 카운트로 작업 수량 표시(`--brand` 색, 0 포함 항상 노출). Lecture Agent는 output/ 교안 수. 시연용으로 0이면 1~30 예시값 표시(`hub.js`의 `DEMO`)
- Agent 목록: 카드의 "사용 가능"·"Prototype" 표시와 "프로토타입 보기" 문구를 없앰
- 시안 Agent 5개 추가(첫 화면만, 각자 다른 디자인 시스템): Daily Report(Ledger) · Idea Proposal(Sticky) · Grade Management(Academic) · Lecture Support(Soft) · Research(Scholar)
- 웹뷰 레이아웃 유형 **D · 인사이트형** 추가(참고: JTOCOM education 페이지): 히어로 성과 칩 + 4열 프로그램 카드 + 검색·분류 + 마무리 안내 띠. 히어로 340px 이하 유지(테스트 272px)
- Agent 썸네일: 사용자 제공 캐릭터 이미지 5장을 Lecture·Content·Startup·Research·Lecture Support 카드에 적용(`data/agents/*.webp`, 720px로 축소). Daily Report에 HR 캐릭터 추가. Research는 돋보기 캐릭터로 교체했다가 다시 태블릿 든 남학생 캐릭터로 교체하고(이전 돋보기 이미지는 research_alt.webp로 보관), 기존 Research 이미지(차트 남학생)는 Grade Management로 이동Idea Proposal에 어머니·아이 캐릭터 사용(이전 태블릿 든 여학생은 idea_alt.webp)Vibe Coding에 노트북 든 캐릭터 추가(총 9장, 모든 카드가 사진). Grade Management는 성적표(A+·A·B+)를 든 교수 캐릭터(보라 배경 버전)로 교체(이전 이미지는 grade_alt*.webp로 보관).. 나머지는 기존 SVG
- Vendor Organizer Agent(업체 정리, Cabinet 디자인) 시안 추가. 클립보드 든 여성 캐릭터는 Vendor Organizer 썸네일로 사용(Lecture Support는 헤드셋 캐릭터 유지)
- 입력 폼 레이아웃 선택(5열), 서버 검증, 지침(5-web.md)·템플릿·문서의 A/B/C를 A/B/C/D로 갱신

## 0.7.0 — 2026-12-01
### 추가: Vibe Coding / Content / Startup Agent 첫 화면 프로토타입
- 세 Agent 모두 Lecture Agent의 기본정보 입력과 **같은 화면 구조**(상단 띠 + 헤더, 좌측 단계 바 + 우측 입력 카드, 요청 버튼)로 만든 **첫 화면 시안**임. 입력은 저장·전송되지 않고 "다음"을 누르면 프로토타입 안내만 뜸
- Agent마다 **디자인 시스템을 달리함** (`css/themes.css`, `body[data-agent]`로 적용)
  - **Vibe Coding · Terminal**: 다크 고정, 민트(#2DD4BF) 강조, 각진 모서리 6px, 모노 레이블(`--`, `$` 프롬프트), 왼쪽 강조선 카드
  - **Content · Editorial**: 종이 톤 배경, 번트 오렌지(#B8480F), 세리프 제목(Noto Serif KR), 이중 선 카드, 오프셋 그림자 버튼
  - **Startup · Bold**: 보라→핑크 그라데이션, 큰 곡률 24px, 굵은 제목, 알약 버튼, 그라데이션 헤더 배너
  - Lecture · 기본: 인디고, 14px 곡률, IBM Plex Sans KR (변경 없음)
- 경로: `#/vibe`, `#/content`, `#/startup`. 목록 카드는 모두 열리고, 프로토타입 카드에는 "Prototype" 배지를 표시함
- 새 파일: `css/themes.css`, `data/protos.js`(Agent별 단계·입력 항목), `js/ui/proto.js`. 상단 띠와 헤더(로고 글자·이름)는 Agent 정보에서 읽음

### 메모
- 입력 항목·단계 이름·설명 문구는 모두 임시 시안임. 실제 용도가 정해지면 `data/protos.js`에서 고치면 됨
- 프로토타입 3종은 라이트/다크 자동 전환 없이 각자의 톤으로 고정함
- 새 글꼴: Content 제목용 Noto Serif KR(Google Fonts)을 추가함. `CLAUDE.md`의 "IBM Plex만" 규칙은 강의교안 산출물에 대한 것이라 앱 UI는 범위 밖이라고 판단했음

## 0.6.2 — 2026-12-01
### 변경
- **Agent 이름을 모두 영어로 변경**: Lecture Agent / Vibe Coding Agent / Content Agent / Startup Agent (목록 카드, 상단 띠, 헤더, 브라우저 탭 제목). 이름은 `data/agents.js` 한 곳에서만 정의하고 화면이 거기서 읽음
- "쩡샘의 Agent"(목록 이름)와 단계 이름 등 나머지 화면 문구는 그대로 한국어임

## 0.6.1 — 2026-12-01
### 변경
- Agent 안에서는 헤더 위에 **얇은 띠**(`쩡샘의 Agent › 강의교안 Agent`)를 표시함. "쩡샘의 Agent"를 누르면 Agent 목록으로 돌아가고, 아래 헤더는 해당 Agent(로고·이름·진행 단계)만 보여 줌
- 헤더의 "← Agent 목록" 버튼은 띠로 대체되어 삭제함. 목록 화면에는 띠가 없음
- Agent를 추가하면 같은 띠에 그 Agent 이름이 표시됨(`js/main.js`의 `renderRoute`)

## 0.6.0 — 2026-11-30
### 추가: 쩡샘의 Agent 목록(첫 화면)
- `http://localhost:8770` 첫 화면을 **"쩡샘의 Agent"** 카드 목록으로 바꿈: 강의교안 Agent / 바이브코딩 Agent / Content Agent / 창업 Agent
  - 카드마다 **썸네일**(직접 그린 SVG, `data/agents.js`), 이름, 한 줄 설명, 상태 배지(사용 가능 / 준비 중)
  - **강의교안 Agent**만 열림(`#/lecture`). 나머지 3개는 준비 중 카드로 눌러도 이동하지 않음
- Agent 안에서는 상단에 **"← Agent 목록"** 버튼이 보이고, 누르면 목록으로 돌아옴. 목록에서 다시 들어가면 하던 작업이 그대로 유지됨(브라우저 뒤로 가기도 동작)
- 경로는 주소의 해시로 구분함: `#/`(목록), `#/lecture`(강의교안 Agent). 서버 변경 없음
- 앱 이름 표기를 "강의교안 에이전트" → "강의교안 Agent"로 맞춤
- 새 파일: `data/agents.js`, `js/ui/hub.js`, `css/hub.css`

### 메모
- 준비 중인 3개 카드의 설명 문구는 제가 임시로 쓴 것임. 실제 용도에 맞게 `data/agents.js`에서 고치면 됨
- 새 Agent를 열 때는 `data/agents.js`에 항목을 추가하고 `ready: true`, `route`를 지정함

## 0.5.0 — 2026-11-30
### 변경: 웹뷰 제작 = 스크롤형 강의교안 웹뷰(A/B/C) 하나
- 5단계 산출물을 `slides.html` + `index.html`에서 **`index.html` 하나**로 바꿈. 슬라이드(1600×900)는 더 이상 만들지 않음. 참고 페이지(A/B/C)가 스크롤형인데 슬라이드를 주력으로 만들던 것이 잘못이었음
- 지침 `guides/5-slides.md` → **`guides/5-web.md`**로 새로 작성(헤더·히어로 340px 이하·커리큘럼 A/B/C·본문 4단계·TOP 버튼·반응형·우측 정렬 푸터·테마·로고)
- 서버 단계 id `slides` → `web`. 설계(4단계) 지침은 "슬라이드 구성안" 대신 "웹뷰 구성안(커리큘럼 유형 제안)"을 쓰게 함. 검수(6단계)는 `index.html` 기준으로 점검
- 규칙 파일 정리: `CLAUDE.md`(출력 목록·1600×900 규칙 삭제), `public/SKILL.md` 4~6번(슬라이드 규칙 → 웹뷰 규칙), 다른 17개 산업군 스킬의 공통 안내 문구, `/new-lecture` 명령어
- 화면: 5단계 미리보기와 7단계가 `index.html` 프레임을 보여 주고, PDF 저장은 `index.html?print=1`로 인쇄 창을 엶(`templates/lecture.html`에 인쇄 코드 추가)
- `templates/slide.html`은 더 이상 쓰지 않음(파일은 남겨 둠)

### 추가
- **기본정보 입력**에 **웹뷰 레이아웃** 선택 추가: 자동 추천 / A 표형 / B 카드형 / C 학기·주차형, 선택지마다 참고 페이지 링크. `brief.json`의 `curriculum_type`
- 1단계 이름을 "입력 폼"에서 **"기본정보 입력"**으로 변경

### 한계
- 참고 페이지 3곳은 텍스트 구조만 읽을 수 있어 색·간격·중단점은 확인하지 못함. 실제 claude 실행으로 레이아웃 품질은 아직 검증하지 못함
- 이전 교안 중 `slides.html`이 있는 것은 파일은 남아 있으나 새 화면에서는 `index.html`만 보여 줌

## 0.4.4 — 2026-11-30
### 수정
- **문서(md)를 읽다가 스크롤이 저절로 맨 위로 올라가던 문제**: 0.4.2에서 넣은 5초 주기 목록 갱신이 화면 전체를 다시 그려서 읽던 위치가 초기화되었음
  - 목록이 바뀌지 않았으면 화면을 다시 그리지 않음
  - 다시 그려야 하는 경우에도 같은 화면이면 페이지 스크롤과 문서·로그 박스의 스크롤 위치를 복원함(단계를 옮기면 맨 위에서 시작)
- 확인함(mock): 긴 문서에서 스크롤한 뒤 11초(갱신 주기 2회) 대기와 강제 재렌더 후에도 위치 유지

### 로그인 확인 (참고)
- 서버가 쓰는 `claude`가 콘솔(API 결제) 로그인이라 `Credit balance is too low`가 났음. `claude auth logout` → `claude auth login --claudeai`로 Max 구독으로 바꾸면 해결됨

## 0.4.3 — 2026-11-30
### 수정
- **오류 난 단계에서 처음으로 돌아갈 방법이 없던 문제**: 새 교안 시작 버튼이 7단계에만 있었고, 입력 폼에서 "다음"을 눌러도 열려 있던 교안으로 되돌아갔음
  - 열려 있는 교안이 있으면 왼쪽 단계 목록 위에 **"＋ 새 교안 만들기"** 표시
  - 오류·취소 화면에 **"처음으로 (새 교안)"** 버튼 추가
  - 열려 있는 교안이 있는 상태에서 입력 폼의 "다음"을 누르면 그 교안을 이어가지 않고 **새 교안으로 시작**함(기존 교안은 "이전 교안"에 남음). 폼 위에 안내 문구 표시

## 0.4.2 — 2026-11-30
### 수정
- **작업 중지가 되돌려지던 문제**: 중지(취소)한 뒤 작업이 끝나는 순간 상태가 "확인 필요"로 덮어써질 수 있었음. 중지 상태를 유지하도록 수정. 종료 요청(TERM)에 응하지 않으면 3초 뒤 강제 종료(KILL)함
- **`claude`를 찾지 못해 실패하던 문제**(`No such file or directory: 'claude'`): 서버를 띄운 환경의 PATH에 `claude`가 없으면 실패했음. PATH 외에 환경변수 `CLAUDE_BIN`, `~/.claude/local`, nvm·homebrew 경로, 데스크톱 앱 내장 `claude`까지 찾아 절대 경로로 실행함. `/api/config`에 `claude_path` 추가

### 추가
- 헤더의 **"강의교안 에이전트" 로고를 누르면 메인(입력 폼 + 이전 교안 목록)으로 이동**. 진행 중인 작업은 그대로 유지됨
- **진행 중 작업 배너**: 다른 화면에 있어도 위쪽에 "작업 진행 중 · N단계"와 [작업 보기] [중지]를 표시
- 이전 교안 목록에 진행 상태(진행 중 / 확인 필요 / 중단됨 / 완료)와 진행 중 교안의 [중지] 버튼 표시. 상태가 바뀌면 바로 갱신됨

### 확인한 것 / 못한 것
- 확인함(mock): 로고 이동, 배너·목록에서 중지, 중지 후 상태 유지와 산출 파일 미생성, 목록 표시, PATH가 비어 있어도 claude 경로 탐색
- 못 함: 실제 claude 실행 중 중지(프로세스 종료)와 로그인·크레딧 문제

## 0.4.1 — 2026-11-30
### 변경
- **구성 단위 선택**: "교시"를 **교시 / 회차 / 주차** 중에서 고르도록 함. 입력 폼 라벨·요청서 요약·`brief.json`(`session_unit`)에 반영됨
- 단위 수 상한을 10 → 16, 단위당 시간 상한을 120 → 240분으로 넓힘(주차·회차 과정용)
- 지침(`2-agenda`·`4-design`·`5-slides`)과 `AGENT.md`·`PRD.md`의 "교시" 표현을 단위 선택에 맞게 수정
- 한계: 휴식 시간은 단위 사이에 같은 값으로 들어감. 주차·회차처럼 날짜가 다른 경우에는 0분으로 직접 맞춰야 함

## 0.4.0 — 2026-11-30
### 추가
- **웹뷰 제작 지침**(`guides/5-slides.md`)에 스크롤형 교안 필수 구성 추가: 헤더, 히어로(340px 이하), 커리큘럼·아젠다 유형 A/B/C(참고 페이지 3곳), TOP 버튼, 반응형, 푸터(우측 정렬, `COPYRIGHT (C) 2026 KIM HEE JEONG ALL RIGHTS RESERVED.`)
  - 검수 지침(`6-review.md`)에도 해당 점검 항목 추가(히어로 높이 측정, 375·768·1600px 확인 여부)
- `templates/lecture.html`을 위 구성으로 개편: 고정 헤더, 히어로 밴드, 유형 A(표)·B(카드+검색·필터)·C(학기 흐름+주차 카드) 뼈대, 우하단 고정 TOP 버튼, 800·600px 반응형, 우측 정렬 푸터
- **발주처 로고를 이미지 파일 또는 URL로 입력**: URL은 서버가 내려받아 검증한 뒤 `assets/`에 저장(파일이 있으면 파일 우선)
  - http(s)만 허용, 내부망·로컬 주소 차단, 리다이렉트는 매번 재검사, 1MB·형식·SVG 스크립트 검사
- **강의일을 기간(from ~ to)으로 입력**: `brief.json`의 `date` → `date_from`, `date_to`(종료일 없으면 하루)

### 한계
- 참고 페이지 3곳은 텍스트 구조만 읽을 수 있어 색·간격·중단점은 확인하지 못함. 유형 설명은 구성 요소 기준임
- 로고 URL은 DNS를 한 번 조회한 뒤 내려받으므로, 조회와 접속 사이에 주소가 바뀌는 경우까지는 막지 못함(로컬 단일 사용자 도구 기준)

## 0.3.1 — 2026-11-30
### 추가
- 국내 산업군 17개: 대학교, 초중등 학교, 금융·보험, 의료·헬스케어, 제조·스마트팩토리, 건설·건축, 물류·운송, 유통·커머스, 에너지·환경, IT·소프트웨어, 미디어·콘텐츠, 관광·외식·서비스, 농림·수산, 법무·세무·회계, 사회복지·비영리, 스타트업·창업, 소상공인·자영업
  - 각각 `.claude/skills/{id}/SKILL.md`(대상·톤, 필수 맥락 3가지, 사례·출처 규칙, 색 토큰, 실습 소재)와 두 템플릿의 `data-theme` 색 블록, 웹뷰 이름·기본색 추가
  - 디자인 규칙(패턴·가독성·자체 점검)은 `public/SKILL.md` 4~6번을 공유함
- 산업군 드롭다운이 `data/options.js`의 `industryOrder` 순서로 표시됨
- 발주처 입력 예시 문구를 "서울대학교"로 변경

### 한계
- `public` 외 산업군은 짧은 규칙만 있음. 법령은 이름만 적었고 조항·시행일·수치는 넣지 않음(조사 단계에서 확인). 실제 교안으로 돌려 보며 다듬어야 함

## 0.3.0 — 2026-11-30
### 변경: 프로세스를 8단계 → 7단계로 개편
- 새 단계: 1 입력 폼 → **2 아젠다 확인** → 3 자료 조사 → 4 설계 → **5 웹뷰 제작** → 6 검수 → 7 웹뷰 제공·내보내기
- 별도의 "작성(lecture.md)" 단계와 "슬라이드화" 단계를 없애고, 설계(`plan.md`)를 내용 원본으로 삼아 5단계가 슬라이드와 스크롤형 교안을 함께 만듦
- 2단계: 입력만 보여 주던 "요청서 확정"을 claude가 `agenda.md`를 만드는 단계로 바꿈(웹 검색 없음). 교안 생성 전에는 요청서 확인 화면이 먼저 나옴
- 4단계(설계)가 강의 멘트·실습 프롬프트·퀴즈·출처표까지 확정함

### 추가
- `templates/lecture.html`: 스크롤형 강사용 교안 템플릿(슬라이드와 같은 테마 변수, 발주처 색·로고 적용). 5단계 산출물 `index.html`
- 지침 `guides/2-agenda.md`. 기존 지침을 `5-slides.md`(웹뷰 제작), `6-review.md`로 번호 변경, `5-write.md`는 `4-design.md`에 흡수
- 7단계 **PDF 내보내기**: 사용자가 "완료 처리"해야 "PDF로 저장"이 열림. `POST …/complete`, `templates/slide.html`에 `?print=1`이면 인쇄 창을 여는 코드 추가
- 내보내기는 PDF만 제공(`.md`·`.json` 다운로드 링크 제거, 열람만 가능)

### 규칙 변경
- `CLAUDE.md` §5 출력 목록: `lecture.md` 제거, `agenda.md`·`research.md`·`plan.md`·`index.html`·`slides.pdf` 추가
- `.claude/commands/new-lecture.md`를 같은 구조로 수정

### 호환
- 예전(8단계) 교안의 `state.json`은 단계 id 기준으로 불러옴. 없어진 단계(`write`)의 기록은 무시함

### 확인 못 한 것
- 실제 `claude` 실행(크레딧 오류로 막힘), PDF 저장은 브라우저 인쇄 창 사용(서버 자동 생성 아님)

## 0.2.1 — 2026-11-30
### 수정
- **자료 조사가 "진행 중"에서 끝나지 않던 문제**: 서버가 `claude -p`에 터미널이 아닌 열린 표준 입력을 그대로 물려줘서, `claude`가 입력 종료(EOF)를 기다리며 멈췄음(CPU 0%, 네트워크 연결 없음, 로그 없음). `stdin`을 닫도록(`DEVNULL`) 수정함
- `claude`의 stderr를 계속 비우도록 수정함(파이프가 차서 멈추는 경우 방지)
- 출력이 45초 넘게 없으면 로그에 "응답을 기다리는 중"을 표시하고, 300초 넘게 없으면 멈춘 것으로 보고 오류로 끝냄(`IDLE_LIMIT`)

### 확인한 것
- 수정 후 실제 실행 시 멈추지 않고 12초 안에 오류 원문("Credit balance is too low")을 화면에 표시함
- 아직 못 함: 크레딧이 충분한 상태에서 3~7단계 전체 실행

## 0.2.0 — 2026-11-30
### 추가
- 단계별 지침 초안 `guides/3-research.md` ~ `7-review.md` (목적·입력·산출물 형식·반드시/하지 말 것·완료 기준·수정 요청 예시)
  - 근거: `CLAUDE.md`, `.claude/skills/public/SKILL.md`, `templates/slide.html`의 패턴(P1~P10)
- 서버가 단계 실행 때 해당 지침을 읽도록 프롬프트에 지시함(우선순위: 산업군 SKILL > CLAUDE.md > 지침 > 요약). 지침 파일만 고치면 다음 실행부터 반영됨
- `GET /api/guides/{단계id}` 및 3~7단계 화면의 "이 단계 지침 보기" 접이식 박스

### 확인한 것 / 못한 것
- 확인함: 단계 5개 프롬프트에 지침 경로 포함, 지침 API(정상 200 / 잘못된 id 404), 화면에서 지침 펼쳐 보기(mock)
- 확인 못 함: 실제 `claude`가 지침을 읽고 따르는지(실제 실행 필요), 지침 내용의 품질(실제 결과로 다듬어야 함)

### 변경 예정으로 남김
- 지침을 스킬로 승격할 때 서버의 산업군 목록 로직(`.claude/skills/*` 전체를 산업군으로 읽음) 수정 필요

## 0.1.0 — 2026-11-30
### 추가
- 8단계 웹뷰 `index.html` (입력 폼 → 요청서 → 자료 조사 → 설계 → 작성 → 슬라이드화 → 검수 → 웹뷰 제공)
  - 기준 해상도 1600px, 목적별 폴더 분리(`css/`, `js/core`, `js/ui`, `data/`, `server/`)
  - 3~7단계는 단계별 승인·수정 요청·다시 시도·취소 지원, 진행 로그 실시간 표시
  - 이전 교안 목록, 새로고침 후 진행 중인 작업 이어서 보기
- 발주처 테마·로고 입력 (기관명, 로고 업로드, 대표색·강조색, 미리보기)
  - 슬라이드 단계는 `--primary`·`--accent` 변수만 덮어쓰고 로고는 표지에 삽입
- `server/server.py`: 정적 서빙 + 단계별 `claude -p` 실행, `--mock` 데모 모드
- 문서: `PRD.md`, `AGENT.md`, `CHANGELOG.md`

### 보안
- 127.0.0.1 바인딩, Host 검사, `X-Lecture-App` 헤더, 요청 크기 제한
- 로고 검증(형식·매직바이트·1MB, 스크립트 포함 SVG 거부), 업로드 파일은 샌드박스 CSP로 제공
- 슬라이드 미리보기는 앱과 다른 출처(`127.0.0.1` ↔ `localhost`)로 로드

### 확인한 것 / 못한 것
- 확인함: `--mock` 모드로 1~8단계 전체 흐름, 로고·색 `brief.json` 저장, 슬라이드 미리보기 표시, 잘못된 입력·헤더·Host·경로 이동 차단(curl)
- 확인 못 함: **실제 `claude` 실행**(이전 시도에서 "Credit balance is too low" 오류가 있었음), 모바일 폭 화면, 스크롤형 교안

### 정리
- 기존 `app/`(게임형 "강의 월드"), `README.md`, `examples/`(빈 폴더), `output/`의 기존 교안 2개를 휴지통으로 옮김(복구 가능)
- 새 앱이 읽는 `CLAUDE.md`, `.claude/skills/`, `.claude/commands/new-lecture.md`, `templates/slide.html`은 수정 없이 유지
- 개발용 미리보기 설정 `.claude/launch.json` 추가 (실제 실행 / mock 두 가지)
- `output/` 폴더는 서버가 처음 교안을 만들 때 자동으로 생성함

## 예정
- [ ] 실제 claude 실행으로 3~7단계 검증
- [ ] 산업군 추가 (university 등)
- [ ] 발주처 목록 저장·재사용
- [ ] PWA 설치
