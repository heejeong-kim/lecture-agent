# GitHub 실행 가이드 — 강의교안 에이전트

로컬 서버(localhost:8770) 없이 **GitHub Actions + Claude Code Action**으로 교안을 만듦.
지침(`guides/`)·산업군 스킬(`.claude/skills/`)·공통 규칙(`CLAUDE.md`)·단계 프롬프트(`server/server.py`의 `STAGES`)는 로컬과 똑같이 재사용함.

## 1. 흐름
```
이슈 폼 "강의교안 만들기" 제출
  → 1 요청서 검증·brief.json 생성 (scripts/gh_brief.py, 로컬 서버와 같은 검증 규칙)
  → 2 아젠다 → 3 자료 조사(웹 검색) → 4 설계 → 5 웹뷰 → 6 검수   (단계마다 Claude 실행, 허용 도구 제한)
  → 산출물 점검 (scripts/gh_check.py)
  → lecture/issue-{번호} 브랜치에 커밋 → PR 생성 → 이슈에 PR 링크 댓글
수정: PR에 "@claude 3교시 실습을 20분 늘려줘" 댓글 → 같은 PR에 수정 커밋
승인: PR Merge → main 반영 (이슈 자동 닫힘)
```

## 2. 처음 한 번 설정
| 순서 | 할 일 | 위치 |
|---|---|---|
| 1 | 저장소 만들기(비공개 권장) 후 이 폴더를 push | GitHub → New repository |
| 2 | 인증 비밀값 등록(둘 중 하나) | Settings → Secrets and variables → Actions → New repository secret |
|   | · API 사용: `ANTHROPIC_API_KEY` | console.anthropic.com에서 발급 |
|   | · Claude 구독 사용: `CLAUDE_CODE_OAUTH_TOKEN` | 터미널에서 `claude setup-token` 실행 후 나온 값 |
| 3 | Actions 쓰기 권한 허용 | Settings → Actions → General → Workflow permissions → **Read and write** + **Allow GitHub Actions to create and approve pull requests** 체크 |
| 4 | 라벨 `강의교안` 만들기(선택) | Issues → Labels → New label |

## 3. 사용법
1. **Issues → New issue → 강의교안 만들기** 선택 → 요청서 작성 → Submit
2. 이슈에 달리는 진행 링크로 상황 확인(약 10~25분)
3. 완료 댓글의 PR에서 `output/{폴더}/index.html` 확인
   - 파일 화면의 **⋯ → Download** 또는 PR 브랜치를 내려받아 브라우저로 열기
4. 수정은 PR 댓글 `@claude …`, 승인은 **Merge**
5. 실패 시: Actions → 강의교안 생성 → **Run workflow** → 이슈 번호 입력해 다시 실행

## 4. 안전장치
- 저장소 **주인(OWNER)이 올린 요청서·댓글만** 실행함(다른 사람이 API 비용을 쓰지 못하게 함)
- 단계별 허용 도구는 로컬과 동일(조사 단계만 WebSearch·WebFetch)
- 커밋·푸시는 Claude가 아니라 워크플로가 하며, `output/{폴더}/`만 커밋함
- `jobs/`(JTOCOM 비밀번호 해시)·`repos/`·`research/`는 `.gitignore`로 올리지 않음

## 5. 로컬 실행과의 관계
- 로컬 서버(`start-server.command`)는 그대로 둠. 둘 다 같은 `output/` 구조를 씀
- 단계별 승인 화면 대신 **PR 리뷰**가 승인 역할을 함
- 브라우저 화면 확인(375·768·1600px)은 러너에서 하지 않으며, review.md에 그 사실이 적힘
- JTOCOM Agent·Research Agent는 아직 로컬 전용임
