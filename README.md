# 강의교안 생성 에이전트 (로컬 실행)

## 설치
1. Node.js 18 이상 설치
2. `npm install -g @anthropic-ai/claude-code`
3. 이 폴더로 이동 후 `claude` 실행 → 로그인

## 사용법
Claude Code 안에서 아래처럼 입력함.

```
/new-lecture public 보고서작성에_생성형AI_활용하기 3시간
/new-lecture university 바이브코딩으로_포트폴리오_웹_만들기 2시간
```

## 결과 확인
```
cd output/20261130_public_보고서작성에_생성형AI_활용하기
python -m http.server 8000
```
브라우저에서 http://localhost:8000/slides.html 접속함.
- ←/→ 또는 클릭: 슬라이드 이동 / N: 강의 멘트 보기 / P: PDF 인쇄

## 산업군 추가
1. `.claude/skills/public/`을 복사해 새 폴더(예: `finance/`)를 만듦
2. SKILL.md의 name, description, 톤앤매너, 디자인 토큰을 수정함
3. `templates/slide.html`의 테마 변수에 `body[data-theme="finance"]` 블록을 추가함
4. `new-lecture.md`의 산업군 목록에 `finance`를 추가함

## 품질 높이기
- 잘 만든 교안을 `examples/{산업군}/`에 넣어두면 문체·구조가 그 샘플을 따라감
- 결과물이 마음에 안 들면 결과물보다 SKILL.md를 고쳐야 다음 교안부터 반영됨
