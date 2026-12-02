/* Research Agent: 조사 질문 → 출처 탐색 → 자료 검증 → 종합·분석 → 보고서 초안 → 출처 정리.
   입력 폼은 protoForm('research')를 그대로 쓰고, 실행은 서버(/api/research, server/research.py)가 맡음.
   상태는 이 모듈 안에서만 관리함. 들어올 때는 항상 새 조사 입력에서 시작하고, 진행 중이던 조사는 '이전 조사'에서 엶. */
window.App = window.App || {};
App.ui = App.ui || {};

App.ui.research = function () {
  const { h } = App.u;
  const ID = 'research';
  const enc = encodeURIComponent;
  const STEPS = App.PROTOS[ID].steps;
  const S = { server: false, mock: false, list: [], job: null, step: 1 };
  const cache = new Map();
  let es = null;

  async function req(method, url, body) {
    const res = await fetch(url, { method, headers: method === 'POST' ? { 'Content-Type': 'application/json', 'X-Lecture-App': '1' } : {}, body: body ? JSON.stringify(body) : undefined });
    let data = {};
    try { data = await res.json(); } catch { /* JSON 아님 */ }
    if (!res.ok) throw new Error(data.error || `요청 실패 (${res.status})`);
    return data;
  }
  const fileUrl = (id, name, dl) => `/research-file/${enc(id)}/${enc(name)}${dl ? '?download=1' : ''}`;
  const frameUrl = (id, name) => {   /* 보고서 HTML은 앱과 다른 출처로 열어 앱 화면에 접근하지 못하게 함 */
    const other = location.hostname === 'localhost' ? '127.0.0.1' : 'localhost';
    return `${location.protocol}//${other}:${location.port}${fileUrl(id, name)}`;
  };

  function watch(job) {
    if (es) es.close();
    es = new EventSource(`/api/research/${enc(job.id)}/events`);
    es.onmessage = e => {
      try {
        const next = JSON.parse(e.data);
        const moved = S.job && next.index !== S.job.index;
        S.job = next;
        if (moved && S.step !== 1) S.step = 2 + next.index;
        draw();
      } catch { /* 무시 */ }
    };
  }
  function attach(job) { S.job = job; S.step = 2 + job.index; watch(job); refreshList(); draw(); window.scrollTo({ top: 0 }); }
  async function refreshList() {
    if (!S.server) return;
    try {
      const next = await req('GET', '/api/research');
      if (JSON.stringify(next) !== JSON.stringify(S.list)) { S.list = next; drawSide(); }
    } catch { /* 목록은 없어도 됨 */ }
  }
  async function act(action, body) {
    try {
      const next = await req('POST', `/api/research/${enc(S.job.id)}/${action}`, body || {});
      S.job = next;
      if (action === 'approve') { S.step = next.finished ? 2 + next.index : 2 + next.index; note.value = ''; window.scrollTo({ top: 0 }); }
      if (action === 'revise') note.value = '';
      draw(); refreshList();
    } catch (e) { App.u.toast(e.message); }
  }
  function newJob() { if (es) { es.close(); es = null; } S.job = null; S.step = 1; draw(); window.scrollTo({ top: 0 }); }

  /* ---------- 1단계: 입력 폼 ---------- */
  const status = h('div', {});
  let sending = false;
  const form = App.ui.protoForm(ID, {
    banner: status,
    async onSubmit(values) {
      if (!S.server) return App.u.toast('서버가 꺼져 있음. python3 server/server.py 로 실행한 뒤 localhost:8770에서 엶');
      if (!values.q || values.q.trim().length < 5) return App.u.toast('알고 싶은 것을 5자 이상 입력함');
      if (sending) return;
      sending = true;
      try { attach(await req('POST', '/api/research', values)); }
      catch (e) { App.u.toast(e.message); }
      finally { sending = false; }
    },
  });
  form.querySelector('button[type=submit]').textContent = '조사 시작 →';

  function drawStatus() {
    if (S.server) {
      status.replaceChildren(h('div', { class: 'banner ok' }, h('div', {},
        h('b', {}, S.mock ? 'Research Agent · 데모(mock) 모드' : 'Research Agent · 실제 실행'),
        '단계마다 결과를 확인하고 승인하면 다음 단계로 넘어감. 출처 탐색·자료 검증 단계는 웹 검색을 함.')));
      return;
    }
    const msg = S.oldServer
      ? [h('b', {}, '서버를 다시 시작해야 함'), '지금 켜져 있는 서버는 Research Agent가 추가되기 전 버전임. 터미널에서 Ctrl+C로 끄고 ', h('code', {}, 'python3 server/server.py'), ' 를 다시 실행한 뒤 새로고침함.']
      : [h('b', {}, '서버 없음'), '터미널에서 lecture-agent 폴더로 이동해 ', h('code', {}, 'python3 server/server.py'), ' 를 실행하고 http://localhost:8770/#/research 로 엶.'];
    status.replaceChildren(h('div', { class: 'banner bad' }, h('div', {}, ...msg,
      h('div', { class: 'actions', style: 'margin-top:10px' }, h('button', { class: 'btn sm', type: 'button', onclick: () => location.reload() }, '다시 확인')))));
  }

  /* ---------- 2~6단계: 실행 화면 ---------- */
  const note = h('textarea', { id: 'rs-note', placeholder: '예: 해외 사례를 2개 더 넣고, 2024년 이전 자료는 빼 줘', 'aria-label': '수정 의견' });
  const PILL = { idle: ['대기 중', ''], working: ['진행 중', 'brand'], review: ['확인 필요', 'warn'], approved: ['완료', 'ok'], error: ['오류', 'bad'], cancelled: ['취소됨', 'bad'] };
  const DESC = {
    sources: '하위 질문으로 나눠 웹을 검색하고 출처에 번호([S1]…)를 매김',
    verify: '핵심 주장·수치를 원문과 대조해 확인됨 / 부분 확인 / 확인 필요 / 제외로 판정함',
    analysis: '검증된 내용만으로 하위 질문별 발견·공통점·쟁점·시사점을 정리함',
    report: '형식·분량에 맞춰 결론과 근거([S#])가 달린 보고서 초안을 씀',
    refs: '인용 목록을 정리하고 인쇄용 보고서(report.html)를 만듦',
  };

  function mdView(job, name, st) {
    const body = h('div', { class: 'md' }, '불러오는 중…');
    const key = `${job.id}|${name}|${st.ended}`;
    const show = t => { body.innerHTML = App.u.md(t || '(내용 없음)'); };
    if (cache.has(key)) show(cache.get(key));
    else req('GET', `/api/research/${enc(job.id)}/text/${enc(name)}`).then(r => { cache.set(key, r.text); show(r.text); }).catch(e => { body.textContent = e.message; });
    return h('div', { class: 'preview' },
      h('div', { class: 'preview-head' }, h('b', { class: 'mono' }, name),
        h('span', { class: 'actions' }, h('a', { class: 'btn sm', href: fileUrl(job.id, name, true) }, '내려받기'))),
      body);
  }

  function runView(job, idx) {
    const st = job.stages[idx];
    const pill = PILL[st.status] || ['', ''];
    const card = h('section', { class: 'card' },
      h('div', { class: 'run-head' }, h('h2', {}, `${idx + 2}. ${st.name}`),
        h('span', { class: `pill ${pill[1]}` }, st.status === 'working' ? h('span', { class: 'spinner' }) : null, pill[0]),
        h('span', { class: 'file' }, `${st.role} → ${[st.file, ...st.extra].join(', ')}`)),
      h('p', { class: 'muted', style: 'margin-top:6px' }, DESC[st.id]));

    if (idx > job.index) card.append(h('p', { class: 'muted', style: 'margin-top:16px' }, '앞 단계를 승인하면 자동으로 시작함.'));
    if (st.log.length || st.status === 'working') {
      const log = h('div', { class: 'log', role: 'log', 'aria-live': 'polite' }, st.log.map(l => h('p', {}, l)),
        st.status === 'working' ? h('div', { class: 'live' }, h('span', { class: 'spinner' }), st.id === 'sources' || st.id === 'verify' ? '웹을 찾아보는 중… 몇 분 걸릴 수 있음' : '작업 중… 잠시 기다림') : null);
      card.append(log);
      requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
    }
    if (st.status === 'error' || st.status === 'cancelled') {
      card.append(h('div', { class: 'banner bad', style: 'margin-top:16px', role: 'alert' }, h('div', {}, h('b', {}, '이 단계가 끝나지 않음'), st.error || '알 수 없는 오류')),
        h('div', { class: 'actions', style: 'margin-top:16px' },
          h('button', { class: 'btn primary', type: 'button', onclick: () => act('retry') }, '다시 시도'),
          h('button', { class: 'btn', type: 'button', onclick: newJob }, '처음으로')));
    }
    if (st.status === 'working') card.append(h('div', { class: 'actions', style: 'margin-top:16px' }, h('button', { class: 'btn danger', type: 'button', onclick: () => act('cancel') }, '취소')));

    if (st.status === 'review' || st.status === 'approved') {
      if (st.result) card.append(h('div', { class: 'banner', style: 'margin-top:16px' }, h('div', {}, h('b', {}, '담당 보고'), st.result)));
      if (st.extra.includes('report.html')) {
        card.append(h('div', { class: 'preview' },
          h('div', { class: 'preview-head' }, h('b', { class: 'mono' }, 'report.html (최종 보고서)'),
            h('span', { class: 'actions' },
              h('a', { class: 'btn sm', href: frameUrl(job.id, 'report.html'), target: '_blank', rel: 'noopener' }, '새 탭에서 열기·PDF 인쇄'),
              h('a', { class: 'btn sm', href: fileUrl(job.id, 'report.html', true) }, '내려받기'))),
          App.ui.pageFrame(frameUrl(job.id, 'report.html') + `?v=${Math.floor(st.ended || 0)}`, 720)));
      }
      card.append(mdView(job, st.file, st));
    }

    if (st.status === 'review') {
      const last = idx === job.stages.length - 1;
      card.append(h('div', { class: 'review-bar' },
        h('div', { class: 'actions' }, h('button', { class: 'btn primary', type: 'button', onclick: () => act('approve') }, last ? '승인하고 마무리 ✓' : '승인하고 다음 단계 →')),
        h('div', { class: 'field' }, h('label', { for: 'rs-note' }, '수정이 필요하면 의견을 적어 다시 요청함'), note,
          h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => act('revise', { note: note.value }) }, '의견 반영해 다시 작성')))));
    }
    if (job.finished && idx === job.stages.length - 1) {
      card.append(h('div', { class: 'banner ok', style: 'margin-top:16px' }, h('div', {}, h('b', {}, '조사 완료'),
        '최종 보고서(report.html)는 새 탭에서 열어 브라우저 인쇄로 PDF 저장할 수 있음. 단계별 파일은 아래에서 내려받음.')),
        h('div', { class: 'actions', style: 'margin-top:12px;flex-wrap:wrap' },
          ...['report.md', 'references.md', 'verify.md', 'sources.md', 'analysis.md'].map(n => h('a', { class: 'btn sm', href: fileUrl(job.id, n, true) }, n)),
          h('button', { class: 'btn primary', type: 'button', onclick: newJob }, '＋ 새 조사')));
    }
    const b = job.brief;
    return h('div', { class: 'stack' },
      h('div', { class: 'panel-head' }, h('div', {}, h('h1', {}, st.name), h('p', {}, `${b.question} · ${b.period} · ${b.region} · ${b.format} ${b.pages}쪽`))), card);
  }

  /* ---------- 좌측 단계 바 + 이전 조사 ---------- */
  function sideView() {
    const job = S.job;
    const status = n => {
      if (n === 1) return job ? 'done' : 'idle';
      if (!job) return 'idle';
      return { approved: 'done', working: 'working', review: 'review', error: 'error', cancelled: 'error' }[job.stages[n - 2].status] || 'idle';
    };
    const tags = { working: '진행 중', review: '확인 필요', error: '오류', done: '완료' };
    const list = h('ol', { class: 'stepper', 'aria-label': '진행 단계' }, STEPS.map(([name, desc], i) => {
      const n = i + 1, st = status(n), ok = n === 1 || (job && n - 2 <= job.index);
      return h('li', {}, h('button', { class: `step ${st} ${S.step === n ? 'current' : ''}`, type: 'button', disabled: !ok, 'aria-current': S.step === n ? 'step' : null,
        onclick: () => { S.step = n; draw(); window.scrollTo({ top: 0 }); } },
        h('span', { class: 'badge' }, st === 'done' ? '✓' : st === 'working' ? h('span', { class: 'spinner' }) : n),
        h('span', {}, h('b', {}, name), h('small', {}, desc)), h('span', { class: 'tag' }, tags[st] || '')));
    }));
    const side = h('aside', { class: 'side', 'aria-label': '진행 단계' });
    if (job) side.append(h('button', { class: 'btn new-lecture', type: 'button', onclick: newJob }, '＋ 새 조사'));
    side.append(list);
    const label = r => r.finished ? '완료' : r.status === 'working' ? `진행 중 (${r.step}단계)` : r.status === 'review' ? `확인 필요 (${r.step}단계)` : (r.status === 'error' || r.status === 'cancelled') ? `중단됨 (${r.step}단계)` : '';
    side.append(h('section', { class: 'card flat recent' }, h('h3', {}, '이전 조사'),
      S.list.length ? h('ul', {}, S.list.slice(0, 8).map(r => h('li', { class: r.status === 'working' ? 'working' : '' },
        h('button', { type: 'button', onclick: async () => { try { attach(await req('GET', `/api/research/${enc(r.id)}`)); } catch (e) { App.u.toast(e.message); } } },
          r.question, h('small', {}, `${r.id.slice(0, 8)} · ${label(r)}`)))))
        : h('p', { class: 'muted', style: 'font-size:14px;margin-top:6px' }, S.server ? '아직 조사가 없음.' : '서버를 켜면 이전 조사가 보임.')));
    return side;
  }

  /* ---------- 그리기 ---------- */
  const root = h('div', { class: 'shell' });
  const mainEl = h('main', { class: 'main' });
  function drawSide() { const old = root.querySelector('aside.side'); if (old) old.replaceWith(sideView()); }
  function draw() {
    const y = window.scrollY, logEl = mainEl.querySelector('.log'), ly = logEl ? logEl.scrollTop : 0, keep = mainEl.dataset.step;
    drawStatus();
    if (S.step === 1 || !S.job) { if (mainEl.firstChild !== form) mainEl.replaceChildren(form); }
    else mainEl.replaceChildren(runView(S.job, S.step - 2));
    if (!root.contains(mainEl)) root.replaceChildren(sideView(), mainEl); else drawSide();
    if (keep === String(S.step)) { window.scrollTo(0, y); const l = mainEl.querySelector('.log'); if (l && ly) l.scrollTop = ly; }
    mainEl.dataset.step = String(S.step);
  }

  (async function boot() {
    draw();
    if (location.protocol === 'file:') return;
    try {
      const cfg = await req('GET', '/api/config');
      try { await req('GET', '/api/research'); S.server = true; S.mock = !!cfg.mock; }
      catch { S.oldServer = true; }
      await refreshList();
    } catch { S.server = false; }
    draw();
  })();
  const timer = setInterval(() => {
    if (!root.isConnected) { clearInterval(timer); if (es) es.close(); return; }
    if (S.server && !document.hidden) refreshList();
  }, 8000);
  return root;
};
