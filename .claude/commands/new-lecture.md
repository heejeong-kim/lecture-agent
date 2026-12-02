---
description: 산업군·주제·시간을 받아 강의교안(plan.md, index.html, review.md)을 생성함
argument-hint: <산업군> <주제_밑줄연결> <시간 예: 3시간>
---

인자: $ARGUMENTS  (순서: 산업군 / 주제 / 총 강의시간)

## 실행 순서
1. 인자를 파싱함. 산업군은 `.claude/skills/{산업군}/SKILL.md`가 있어야 함(현재: public). 없으면 중단하고 안내함
2. `CLAUDE.md`와 해당 산업군 SKILL.md를 읽고, `examples/{산업군}/`에 샘플이 있으면 구조·문체 기준으로 삼음
3. 웹 검색으로 주제 관련 최신 사례·정책·도구 정보를 확인함(CLAUDE.md 4번). 원문을 못 연 항목은 "확인 필요"로 표시함
4. 출력 폴더 `output/{YYYYMMDD}_{산업군}_{주제}/`를 만듦(날짜는 오늘)
5. `plan.md` 작성: 시간표 → 학습목표 → 개념 → 실습 → 정리 → 출처표(강의 멘트·퀴즈 정답 포함). 웹뷰의 내용 원본임
6. `index.html` 생성: `templates/lecture.html`을 바탕으로 스크롤형 웹뷰를 만듦. `<head>`·`<style>`은 바꾸지 않고 내용만 채우며 CSS 신규 작성 금지. 헤더·히어로(340px 이하)·커리큘럼(유형 A/B/C/D 중 하나)·TOP 버튼·반응형·우측 정렬 푸터 필수(`guides/5-web.md`). 테마는 `data-theme`(발주처 색은 `--primary`·`--accent`)만 변경함. 슬라이드는 만들지 않음
7. `review.md` 작성: CLAUDE.md·산업군 SKILL.md 체크리스트로 점검하고 미확인 사항을 정직하게 적음
8. 마무리 전 `python3 -m http.server`로 `index.html`을 열어 375·768·1600px 폭에서 화면을 확인함. 확인하지 못했으면 그 사실을 review.md와 최종 보고에 적음

## 최종 보고
- 생성 경로, 섹션 수, 미확인 사항, 강사 사전 준비물을 짧게 알림
- 보는 법: `python3 -m http.server 8000` 실행 후 `http://localhost:8000/index.html`
