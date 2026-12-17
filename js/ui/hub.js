/* 쩡샘의 Agent 목록(첫 화면). 카드를 누르면 해당 Agent로 들어가고, Agent 안에서는 "← Agent 목록"으로 돌아옴. */
window.App = window.App || {};
App.ui = App.ui || {};

App.ui.hub = function () {
  const { h } = App.u;
  /* OPEN 우측 동그라미 카운트: 실제 작업 수량(서버 GET /api/counts).
     lecture = output/ 의 교안 폴더 수, support(JTOCOM) = jobs/jtocom 의 작업 수, research = research/ 의 조사 수, 아직 서버가 없는 시안 Agent = 0 */
  const st = (App.store && App.store.state) || {};
  const counts = st.counts || {};
  const countOf = a => (a.id in counts ? counts[a.id] : a.id === 'lecture' ? (st.recent || []).length : 0);
  const counter = n => h('span', { class: 'count', 'aria-label': `작업 ${n}개` }, n > 99 ? '99+' : String(n));
  const card = a => {
    const body = [
      h('div', { class: a.img ? 'thumb photo' : 'thumb', style: a.img ? `background:${a.tint}` : null }, h('img', { src: a.img || a.thumb, alt: '', loading: 'lazy' })),
      h('div', { class: 'info' }, h('h2', {}, a.name), h('p', {}, a.desc), h('div', { class: 'go-row' }, h('span', { class: 'go' }, 'OPEN →'), counter(countOf(a)))),
    ];
    return h('a', { class: 'agent-card', href: a.route, 'aria-label': `${a.name} OPEN` }, body);
  };
  const ask = App.ui.smartInput('hub', {
    title: '무엇을 할까요?',
    desc: '하고 싶은 일을 말하거나 적으면 맞는 Agent를 골라 들어가서 입력 칸까지 채움.',
    button: '알아서 시작 →',
    placeholder: '예: 다음 주 화요일 시청 주무관 30명 대상 보고서 작성 AI 특강 3시간 / 생성형 AI 교육 시장 동향 조사해 줘',
    onRun: (text, ui) => App.smart.route(text, ui),
  });
  return h('section', { class: 'hub', 'aria-label': 'Agent 목록' }, ask,
    h('div', { class: 'hub-grid' }, App.AGENTS.map(card)));
};
