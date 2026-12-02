# GitHub 실행 가이드 — 쩡샘의 Agent

로컬 서버(localhost:8770) 없이 **웹 화면 → GitHub Actions + Claude Code Action**으로 실행함.
웹 화면이 GitHub API로 작업을 등록하고, 단계별 진행 상황과 결과를 화면 안에서 보여 줌.
지침(`guides/`)·산업군 스킬(`.claude/skills/`)·공통 규칙(`CLAUDE.md`)·프롬프트(`server/*.py`)는 로컬과 똑같이 재사용함.

| Agent | GitHub 실행 | 비고 |
|---|---|---|
| Lecture Agent (강의교안) | ✅ | `.github/workflows/lecture.yml` |
| JTOCOM Agent (교육 이력) | ✅ | `.github/workflows/jtocom.yml` |
| Research Agent | 로컬 전용 | `python3 server/server.py` |

## 1. 처음 한 번 설정
| 순서 | 할 일 | 위치 |
|---|---|---|
| 1 | **Fine-grained 토큰 만들기** — Repository access: `heejeong-kim/lecture-agent`, `heejeong-kim/JTOCOM` / Permissions: **Actions · Contents · Issues · Pull requests = Read and write** | GitHub → Settings → Developer settings → Fine-grained tokens |
| 2 | 저장소 비밀값 등록 | lecture-agent → Settings → Secrets and variables → Actions |
|   | · `ANTHROPIC_API_KEY` 또는 `CLAUDE_CODE_OAUTH_TOKEN`(`claude setup-token`으로 발급) | Claude 실행용 |
|   | · `JTOCOM_TOKEN` = 1번 토큰 | JTOCOM 저장소에 브랜치·PR을 만들 때 씀 |
| 3 | Actions 쓰기 권한 | Settings → Actions → General → Workflow permissions → **Read and write** + **Allow GitHub Actions to create and approve pull requests** |
| 4 | 웹 화면에서 **GitHub 연결** → 1번 토큰 붙여 넣기 | 토큰은 그 브라우저(localStorage)에만 저장됨 |

웹 화면은 `index.html`을 브라우저로 열거나(파일 더블클릭), GitHub Pages(Settings → Pages → main / root)로 열 수 있음.

## 2. 강의교안 흐름
```
웹 화면 1단계 입력 → [확정하고 교안 만들기]
  → 요청서 이슈(라벨 강의교안) 등록 → lecture.yml 실행
  → 2 아젠다 → 3 자료 조사 → 4 설계 → 5 웹뷰 → 6 검수 (단계마다 lecture/issue-{번호} 브랜치에 push → 화면에 바로 표시)
  → 산출물 점검 → PR 생성
웹 화면 7단계: 웹뷰 미리보기 · [수정 요청 보내기](= PR에 @claude 댓글) · [완료 처리](= PR 머지) · [PDF로 저장]
```
- 단계는 자동으로 이어짐(로컬처럼 단계마다 승인하지 않음). 모든 단계가 끝난 뒤 수정 요청을 보냄
- 실패하면 해당 단계에 오류와 실행 로그 링크가 뜨고 **다시 시도**로 처음부터 다시 실행함

## 3. JTOCOM 흐름
```
웹 화면 이력 입력 → [요청하고 시작]
  → 요청서 이슈(라벨 JTOCOM, 비밀번호는 SHA-256 해시만) 등록 → jtocom.yml 실행
  → 2 페이지 준비 → 3 이력 카드 → 4 미리보기(허용 경로만 커밋 → agent/jtocom-issue-{번호} 브랜치 + JTOCOM PR)
웹 화면 4단계: 작업 브랜치 미리보기 확인 → [승인하고 커밋·배포]
  → 5 PR 머지(= GitHub Pages 배포) → 6 링크 점검(웹 화면이 Pages 반영·페이지 응답 확인)
```
- 미리보기 승인 전에는 2·3단계 화면에서 수정 의견을 보내 그 단계만 다시 실행할 수 있음
- 진행 범위 "커밋만" = PR을 열어 둔 채 마무리, "미리보기만" = 초안 PR로 남김

## 4. 이슈·PR로 직접 쓰기 (웹 화면 없이)
- **Issues → New issue → 강의교안 만들기** 폼으로도 같은 파이프라인이 돌아감
- PR·이슈 댓글 `@claude …`는 `.github/workflows/claude.yml`이 처리함

## 5. 안전장치
- 저장소 **주인(OWNER)이 올린 요청서·댓글만** 실행함(다른 사람이 API 비용을 쓰지 못함)
- 단계별 허용 도구는 로컬과 동일(조사 단계만 WebSearch·WebFetch)
- 커밋·push는 Claude가 아니라 워크플로가 하며, 허용 경로(`output/{폴더}/`, JTOCOM은 `outputs/{폴더}/`·`lectures-data.js`)만 커밋함
- 미리보기 페이지는 앱과 분리된 sandbox 틀에서 열려 토큰에 접근하지 못함
- `jobs/`·`repos/`·`research/`는 `.gitignore`로 올리지 않음

## 6. 진행 상황 표식(개발자용)
워크플로가 요청서 이슈에 남기는 댓글 표식을 웹 화면이 읽음.
- 강의교안: `<!-- lecture-agent:start dir= run= branch= -->`, `done pr=`, `error`
- JTOCOM: `<!-- jtocom-agent:start run= branch= -->`, `stage=prepare|card|preview pr= sha=`, `approve`, `deploy sha=`, `check`, `error stage=`
- 단계 상태는 Actions 실행의 단계 이름(`2 …`~`6 …`)으로 계산함. 단계 이름을 바꾸면 `js/core/gh.js`도 맞춤
