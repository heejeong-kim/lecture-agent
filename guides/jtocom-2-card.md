# JTOCOM Agent · 2. 이력 카드 작성

## 목적
`assets/js/lectures-data.js`의 `LECTURES` 배열에 이번 교육 이력 항목을 하나 추가해 교육 페이지 목록·검색·필터와 메인 "Education history"에 반영되게 함.

## 입력
- 요청서(프롬프트): name·period·target·org·summary·featured·mode·link_label, 새 페이지면 page·folder, URL 연결이면 url·thumb_path
- 앞 단계 보고(새 페이지를 만든 경우)

## 산출물 형식
기존 항목과 같은 모양으로 씀(한 항목 2~3줄, 작은따옴표 문자열):
```js
  { name:'{name}', period:'{period}', target:'{target}', org:'{org}',
    summary:'{summary}', thumb:'{thumb}',
    links:[{ label:'{link_label}', url:'{page 또는 url}' }] },
```
- 새 페이지: `thumb:'outputs/{folder}/asset/thumb/c01.svg'`, `url:'outputs/{folder}/index.html'`
- URL 연결: `thumb:'{thumb_path}'`(비어 있으면 `''`), `url:'{url}'`
- featured=true이면 `featured:true`를 org 뒤에 넣음

## 반드시 할 것
- 파일을 먼저 읽고, `featured:true` 항목들 바로 뒤에서 **기간(period)이 같거나 더 이른 첫 항목 앞**에 넣어 최신순을 지킴
- summary가 비어 있으면 앞 단계 페이지(새 페이지) 또는 연결 URL(WebFetch로 열어 봄)의 제목·내용을 보고 한두 문장(90자 안팎)으로 씀
  - 기간이 이미 지났거나 진행 중이면 "~했습니다/~하고 있습니다", 아직 시작 전(미래)이면 "~할 예정입니다"로 씀
  - 페이지를 열지 못하면 요청서 정보만으로 쓰고, 보고에 "요약 확인 필요"라고 적음
- 문자열 안의 작은따옴표는 `\'`로 이스케이프함
- target은 EDU_TARGETS(기업·공공기관·대학·부트캠프) 값 그대로 씀
- 같은 name의 항목이 이미 있으면 새로 넣지 않고 그 항목을 고침

## 하지 말 것
- 다른 항목·주석·EDU_TARGETS·파일 구조를 바꾸지 않음
- `assets/js/lectures-data.js`(와 URL 연결 시 지정된 썸네일 경로) 밖의 파일을 고치지 않음
- git 명령을 쓰지 않음

## 완료 기준
- 파일이 JavaScript 문법 오류 없이 읽힘(서버가 `node --check`로 확인함)
- 새 항목의 name·period·target·links가 요청서와 일치함
