/* 좌측 7단계 바와 이전 교안 목록. 단계 이동 규칙(App.flow)도 여기서 정의함. */
window.App = window.App || {};

App.flow = {
  /* 2~6단계 번호 → 서버 단계 인덱스 (1 기본정보 입력, 7 제공·내보내기는 웹뷰 전용) */
  stageOf: n => n - 2,
  stepOfLecture: lec => (lec.finished ? App.LAST : 2 + lec.index),
  accessible(n, s) {
    if (n <= 2) return true;               /* 2단계는 교안이 없으면 요청서 확인 화면임 */
    if (!s.lecture) return false;
    if (n === App.LAST) return s.lecture.finished;
    return n - 2 <= s.lecture.index;
  },
  /* 단계 상태: idle | current | working | review | error | done */
  status(n, s) {
    const lec = s.lecture;
    if (n === 1) return lec ? 'done' : (s.step === 1 ? 'current' : 'idle');
    if (!lec) return s.step === n ? 'current' : 'idle';
    if (n === App.LAST) return lec.finished ? (s.step === n ? 'current' : 'done') : 'idle';
    const st = lec.stages[n - 2];
    if (st.status === 'approved') return 'done';
    if (st.status === 'working') return 'working';
    if (st.status === 'review') return 'review';
    if (st.status === 'error' || st.status === 'cancelled') return 'error';
    return 'idle';
  },
};

App.ui = App.ui || {};
App.ui.stepper = function (root, s, nav) {
  const { h } = App.u;
  const stateLabel = r => r.finished ? ' · 완료'
    : !r.tracked ? ' · 파일만'
    : r.status === 'working' ? ` · 진행 중 (${r.step}단계)`
    : r.status === 'review' ? ` · 확인 필요 (${r.step}단계)`
    : (r.status === 'error' || r.status === 'cancelled') ? ` · 중단됨 (${r.step}단계)` : '';
  const tags = { working: '진행 중', review: '확인 필요', error: '오류', done: '완료' };

  if (s.lecture) {   /* 어느 단계에서든 처음(새 교안)으로 돌아갈 수 있게 함 */
    root.append(h('button', { class: 'btn new-lecture', type: 'button', onclick: () => nav.newLecture() }, '＋ 새 교안 만들기'));
  }
  const list = h('ol', { class: 'stepper', 'aria-label': '진행 단계' });
  for (const step of App.STEPS) {
    const st = App.flow.status(step.n, s);
    const ok = App.flow.accessible(step.n, s);
    const badge = st === 'done' ? '✓' : st === 'working' ? h('span', { class: 'spinner' }) : step.n;
    list.append(h('li', {},
      h('button', {
        class: `step ${st} ${s.step === step.n ? 'current' : ''}`, disabled: !ok, type: 'button',
        'aria-current': s.step === step.n ? 'step' : null, onclick: () => nav.go(step.n),
      },
        h('span', { class: 'badge' }, badge),
        h('span', {}, h('b', {}, step.name), h('small', {}, step.desc)),
        h('span', { class: 'tag' }, tags[st] || ''),
      )));
  }
  root.append(list);

  if (s.recent.length) {
    root.append(h('section', { class: 'card flat recent' },
      h('h3', {}, '이전 교안'),
      h('ul', {}, s.recent.slice(0, 8).map(r => h('li', { class: r.status === 'working' ? 'working' : '' },
        h('button', { type: 'button', onclick: () => nav.openRecent(r) },
          r.topic, h('small', {}, (r.when || r.dir.slice(0, 8)) + stateLabel(r))),
        r.status === 'working' ? h('button', { type: 'button', class: 'stop', 'aria-label': `${r.topic} 작업 중지`, onclick: () => nav.stopById(r.dir) }, '중지') : null))),
    ));
  }
};
