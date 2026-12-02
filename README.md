# 쩡샘의 Agent — 강의교안 생성 에이전트

산업군·대상별 강의교안(아젠다 → 자료 조사 → 설계 → 스크롤형 웹뷰 → 검수)을 Claude로 생성함.
공통 규칙은 `CLAUDE.md`, 산업군 규칙은 `.claude/skills/{산업군}/SKILL.md`, 단계별 지침은 `guides/`에 있음.

## 실행 방법 2가지

### A. GitHub에서 실행 (권장)
로컬 설치 없이 GitHub Actions + Claude Code Action으로 실행함. 상세는 [`GITHUB.md`](GITHUB.md).
1. **Issues → New issue → 강의교안 만들기** 요청서 제출
2. 10~25분 뒤 이슈에 달리는 PR에서 `output/{폴더}/index.html` 확인
3. 수정은 PR 댓글 `@claude 3교시 실습을 20분 늘려줘`, 승인은 **Merge**

### B. 로컬에서 실행
1. Claude Code 설치·로그인
2. `start-server.command` 더블클릭(또는 `python3 server/server.py`) → http://localhost:8770
3. 흐름만 확인: `python3 server/server.py --mock`

## 폴더 구조
| 경로 | 내용 |
|---|---|
| `CLAUDE.md` · `AGENT.md` · `PRD.md` | 공통 규칙 · 에이전트 구성 · 기획 |
| `.claude/skills/` | 18개 산업군 스킬 |
| `guides/` | 단계별 지침(파일만 고치면 다음 실행부터 반영) |
| `templates/lecture.html` | 웹뷰 템플릿 |
| `server/` | 로컬 서버(Lecture·JTOCOM·Research Agent) |
| `scripts/gh_*.py` · `.github/` | GitHub 실행 모드 |
| `output/` | 생성된 교안 |

변경 이력은 `CHANGELOG.md`.
