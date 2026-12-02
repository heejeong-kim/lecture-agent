# JTOCOM Agent · 1. 페이지 준비 (새 페이지 만들기)

## 목적
요청서의 교육 정보와 커리큘럼으로 JTOCOM 홈페이지 저장소에 `outputs/{folder}/index.html` 커리큘럼 페이지를 만듦.
교육 페이지(education.html)의 이력 카드에서 이 페이지로 연결됨.

## 입력
- 요청서(프롬프트에 포함): name·period·target·org·summary·range·folder·curriculum·ref·scope·thumb·lock
- `PASSWORD_HASH`: 프롬프트에 SHA-256 해시로 주어짐(lock=true일 때). 비밀번호 원문은 받지 않음
- 기준 예시: 저장소의 `outputs/202612_miracle/` (커리큘럼만 노출 + 비밀번호 잠금 구조). 먼저 읽고 같은 구조를 따름
- UI 참고 URL(ref): 있으면 WebFetch로 열어 헤더·히어로·커리큘럼 카드·푸터 구성과 분위기를 비슷하게 맞춤

## 산출물 형식
```
outputs/{folder}/
  index.html          헤더 · 히어로 · 커리큘럼 목록 · 비밀번호 모달 · 푸터
  css/style.css
  js/main.js          목록 렌더링 · 펼치기 · 비밀번호 모달(PASSWORD_HASH)
  data/curriculum.js  window.CURRICULUM = [...] 과정·모듈·차시 데이터
  asset/thumb/c01.svg 이력 카드용 대표 썸네일(16:10) + 과정별 썸네일(m11.svg …)
```

## 반드시 할 것
- 커리큘럼 범위(range, 예: M11~M15)의 과정만 노출함. curriculum 입력이 있으면 그 내용을 그대로 구조화하고, 없으면 저장소 안에서 같은 범위를 다룬 자료(outputs/*)를 찾아 씀
- **scope = curriculum**: 강의교안(본문·강의 멘트·실습 가이드)은 만들지 않음. 차시마다 "교안 보기" 버튼만 두고, 누르면 비밀번호 모달을 띄움
- **lock = true**: `PASSWORD_HASH` 상수에 주어진 해시를 그대로 넣고, 입력값을 `crypto.subtle.digest('SHA-256')`로 비교함. 인증 후에는 "교안은 순차적으로 공개됩니다" 안내만 보여 줌. sessionStorage 키는 `{folder}-lesson-unlocked`
- 썸네일(thumb=auto)은 직접 그린 SVG로 만듦(과정별 1장 + 대표 c01.svg). 텍스트·도형·그라디언트만 쓰고 외부 이미지·로고·캐릭터는 넣지 않음
- 모든 경로는 상대 경로(`css/style.css`, `asset/thumb/…`)로 씀. 외부 의존은 웹폰트 CSS 정도만 허용
- 반응형(모바일 360px까지), 키보드 접근(모달 Esc 닫기·포커스 복귀), 푸터 우측 `COPYRIGHT (C) 2026 KIM HEE JEONG ALL RIGHTS RESERVED.`
- 본문 문체는 홈페이지 기존 페이지처럼 "~합니다" 존댓말로 씀

## 하지 말 것
- `outputs/{folder}/` 밖의 파일을 만들거나 고치지 않음(이력 카드는 다음 단계가 처리함)
- 비밀번호 원문을 어디에도 쓰지 않음. 해시를 새로 만들거나 바꾸지 않음
- 확인되지 않은 수치·기관 발언·가짜 후기를 만들지 않음. 기관 로고·저작권 이미지를 넣지 않음
- git 명령을 쓰지 않음

## 완료 기준
- `outputs/{folder}/index.html`을 열면 히어로와 range의 과정 목록이 보이고, 과정을 펼치면 차시 목록이 나옴
- "교안 보기"를 누르면 비밀번호 모달이 뜨고, 틀린 비밀번호는 거절됨
- `asset/thumb/c01.svg`가 있음

## 수정 요청 예시
- "히어로 문구를 더 짧게, 과정 카드 색을 과정별로 다르게"
- "M13 차시 제목을 붙여 준 표대로 바꿔 줘"
