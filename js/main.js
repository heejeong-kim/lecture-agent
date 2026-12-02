/* 진입점: 서버 연결 확인 → 화면 그리기 → 단계 이동·서버 동작 연결 */
window.App = window.App || {};
(function () {
  const { h } = App.u;
  const store = App.store;

  const nav = {
    rerender: () => store.set({}),

    go(n) {
      const s = store.state;
      if (!App.flow.accessible(n, s)) return;
      if (n === 2 && !s.lecture) {
        const errors = App.calc.validate(s.form, s.config ? s.config.industries : App.OPTIONS.fallbackIndustries);
        if (Object.keys(errors).length) { store.set({ step: 1, errors }); return App.u.toast('입력값을 먼저 확인함'); }
      }
      store.set({ step: n, errors: n === 1 ? s.errors : {} });
      window.scrollTo({ top: 0 });
    },

    attach(lec) {
      store.set({ lecture: lec });
      store.rememberLecture(lec.id);
      const sig = l => (l ? l.stages.map(s => s.status).join(',') + l.index : '');
      App.api.watch(lec.id, l => {
        const changed = sig(store.state.lecture) !== sig(l);   /* 단계 상태가 바뀌면 이전 교안 목록도 바로 갱신 */
        store.set({ lecture: l });
        if (changed) refreshRecent();
      });
      refreshRecent();
    },

    async act(action, body) {
      const lec = store.state.lecture;
      try {
        const next = await App.api.act(lec.id, action, body);
        if (action === 'reveal') return App.u.toast('폴더를 열었음');
        if (action === 'complete') App.u.toast('완료 처리함. PDF 저장을 쓸 수 있음');
        const patch = { lecture: next };
        if (action === 'approve') { patch.step = App.flow.stepOfLecture(next); patch.draftNote = ''; window.scrollTo({ top: 0 }); }
        if (action === 'revise') patch.draftNote = '';
        store.set(patch);
      } catch (e) { App.u.toast(e.message); }
    },

    async openRecent(r) {
      if (r.tracked) {
        try { const lec = await App.api.get(r.dir); nav.attach(lec); store.set({ step: App.flow.stepOfLecture(lec) }); }
        catch (e) { App.u.toast(e.message); }
      } else if (r.files.includes('index.html')) {
        window.open(App.api.frameUrl(r.dir, 'index.html'), '_blank', 'noopener');
      } else App.u.toast('열 수 있는 파일이 없음');
    },

    /* 로고 클릭: 메인(기본정보 입력 + 이전 교안 목록)으로 이동함. 진행 중인 작업은 그대로 둠 */
    home() { store.set({ step: 1, errors: {} }); refreshRecent(); window.scrollTo({ top: 0 }); },

    /* 이전 교안 목록에서 작업 중지 */
    async stopById(dir) {
      if (!window.confirm('진행 중인 작업을 중지할까요?')) return;
      try {
        const next = await App.api.act(dir, 'cancel');
        if (store.state.lecture && store.state.lecture.id === dir) store.set({ lecture: next });
        App.u.toast('작업을 중지함');
      } catch (e) { App.u.toast(e.message); }
      refreshRecent();
    },

    newLecture() {
      App.api.unwatch(); store.rememberLecture(null);
      store.set({ lecture: null, step: 1, errors: {} });
    },

    resetForm() { store.set({ form: { ...App.OPTIONS.defaults }, logo: null, errors: {} }); },
  };

  async function refreshCounts() {   /* Agent 목록 카드의 작업 수 */
    if (!store.state.serverOk) return;
    let next;
    try { next = await App.api.counts(); }
    catch {   /* /api/counts 가 없는 서버(재시작 전)면 목록 API로 직접 셈 */
      next = { lecture: (store.state.recent || []).length };
      try { const r = await fetch('/api/jtocom'); if (r.ok) next.support = (await r.json()).length; } catch { /* JTOCOM 없음 */ }
      try { const r = await fetch('/api/research'); if (r.ok) next.research = (await r.json()).length; } catch { /* Research 없음 */ }
    }
    if (JSON.stringify(next) !== JSON.stringify(store.state.counts)) store.set({ counts: next });
  }

  async function refreshRecent() {
    if (!store.state.serverOk) return;
    if (!routeId()) refreshCounts();
    try {
      const next = await App.api.recent();
      if (JSON.stringify(next) !== JSON.stringify(store.state.recent)) store.set({ recent: next });   /* 같으면 화면을 건드리지 않음(스크롤 유지) */
    } catch { /* 목록은 없어도 됨 */ }
  }

  function renderTop(s) {
    const pills = document.getElementById('pills');
    const c = s.config;
    pills.replaceChildren(...[
      h('span', { class: `pill ${s.serverOk ? (c.mock ? 'warn' : 'ok') : 'ok'}` }, h('span', { class: 'dot' }),
        s.serverOk ? (c.mock ? '데모 모드(mock)' : '로컬 서버 연결됨') : 'GitHub 실행 모드'),
      s.serverOk && !c.mock ? h('span', { class: `pill ${c.claude ? 'ok' : 'bad'}` }, c.claude ? 'claude CLI 감지' : 'claude CLI 없음') : null,
    ].filter(Boolean));
  }

  /* 실제로 동작하는 Agent(서버 연결). 나머지 #/{id} 는 첫 화면만 만든 시안 */
  App.LIVE = { support: () => App.ui.jtocom(), research: () => App.ui.research() };

  /* 화면 경로: 기본은 Agent 목록(#/), #/lecture 는 Lecture Agent, 그 밖의 #/{id} 는 첫 화면만 만든 시안 */
  const routeId = () => { const m = location.hash.match(/^#\/([a-z]+)\b/); return m && App.AGENTS.some(a => a.id === m[1]) ? m[1] : ''; };

  function renderRoute(id) {
    const agent = id ? App.AGENTS.find(a => a.id === id) : null;
    document.body.dataset.agent = id;     /* css/themes.css 가 Agent별 디자인 시스템을 적용함 */
    document.getElementById('hub').hidden = !!id;
    document.getElementById('app').hidden = id !== 'lecture';
    document.getElementById('proto').hidden = !(id && id !== 'lecture');
    document.getElementById('strip').hidden = !id;
    document.getElementById('strip-current').textContent = agent ? agent.name : '';
    document.getElementById('brand-mark').textContent = agent ? agent.mark : '쩡';
    document.getElementById('brand-title').textContent = agent ? agent.name : '쩡샘의 Agent';
    document.getElementById('brand-sub').textContent = !agent ? 'Agent 목록'
      : id === 'lecture' ? '기본정보 → 아젠다 → 조사 → 설계 → 웹뷰 제작 → 검수 → PDF'
      : `${App.PROTOS[id].steps.map(x => x[0]).slice(0, 4).join(' → ')} …`;
    document.title = agent ? `${agent.name} · 쩡샘의 Agent` : '쩡샘의 Agent';
  }

  function render(s) {
    const id = routeId();
    renderRoute(id);
    if (!id) { renderTop(s); document.getElementById('hub').replaceChildren(App.ui.hub()); return; }
    if (id !== 'lecture') {   /* 프로토타입: 경로가 바뀔 때만 그림(입력 중인 값을 지우지 않기 위함) */
      document.getElementById('pills').replaceChildren();
      const box = document.getElementById('proto');
      if (box.dataset.id !== id) { box.replaceChildren(App.LIVE[id] ? App.LIVE[id]() : App.ui.proto(id)); box.dataset.id = id; }
      return;
    }
    renderTop(s);
    const side = document.getElementById('side');
    const main = document.getElementById('main');
    /* 화면을 다시 그리면 높이가 잠깐 줄어 스크롤이 맨 위로 튀므로, 위치를 저장했다가 복원함 */
    const y = window.scrollY, inner = [...main.querySelectorAll('.md, .log')].map(e => e.scrollTop);
    const keepStep = main.dataset.step;
    side.replaceChildren();
    main.replaceChildren();
    App.ui.stepper(side, s, nav);
    if (s.lecture) {   /* 진행 중인 작업이 있으면 어느 화면에서든 위쪽에 알리고 중지할 수 있게 함 */
      const cur = s.lecture.stages[s.lecture.index];
      const there = s.step === 2 + s.lecture.index;
      if (cur && cur.status === 'working' && !there) {
        main.append(h('div', { class: 'banner active-job', role: 'status' },
          h('div', {}, h('b', {}, `작업 진행 중 · ${s.lecture.brief.topic}`), `${cur.step}단계 ${cur.name} 작업 중`),
          h('div', { class: 'actions' },
            h('button', { class: 'btn sm', type: 'button', onclick: () => nav.go(cur.step) }, '작업 보기'),
            h('button', { class: 'btn sm danger', type: 'button', onclick: () => nav.act('cancel') }, '중지'))));
      }
    }

    let step = s.step;
    if (step >= 3 && !s.lecture) step = 1;
    if (step === App.LAST) App.ui.stepOutput(main, s, nav);
    else if (step >= 2 && s.lecture) App.ui.stepRun(main, s, nav);
    else if (step === 2) App.ui.stepBrief(main, s, nav);
    else App.ui.stepForm(main, s, nav);
    main.dataset.step = String(step);
    if (keepStep === String(step)) {   /* 같은 화면을 갱신하는 경우에만 복원함(단계를 옮기면 맨 위에서 시작) */
      window.scrollTo(0, y);
      main.querySelectorAll('.md, .log').forEach((e, i) => { if (inner[i]) e.scrollTop = inner[i]; });
    }
  }

  async function boot() {
    store.subscribe(render);
    if (App.api.available()) {
      try {
        const config = await App.api.config();
        store.set({ config, serverOk: true });
        await refreshRecent();   /* 들어오면 항상 새로 만들기(1단계)에서 시작함. 진행 중이던 교안은 '이전 교안'에서 엶 */
      } catch { /* 서버가 없으면 입력 단계만 쓸 수 있음 */ }
    }
    document.getElementById('home').addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;   /* 새 탭으로 열기는 그대로 둠 */
      e.preventDefault();
      if (routeId() === 'lecture') nav.home(); else window.scrollTo({ top: 0 });   /* 목록·프로토타입에서는 그대로 있음 */
    });
    /* 목록 ↔ Agent 이동: Agent에 들어갈 때마다 새로 만들기 상태로 시작함 */
    window.addEventListener('hashchange', () => {
      const id = routeId();
      if (id === 'lecture') nav.newLecture();
      else if (id) delete document.getElementById('proto').dataset.id;   /* 시안·JTOCOM 화면을 새로 그림 */
      store.set({}); window.scrollTo(0, 0);
      if (!id) refreshCounts();
    });
    setInterval(() => { if (store.state.serverOk && !document.hidden) refreshRecent(); }, 5000);   /* 목록의 진행 상태 갱신 */
    store.set({});
  }

  window.addEventListener('DOMContentLoaded', boot);
})();
