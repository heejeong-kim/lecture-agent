/* 2~6단계 공용 화면: 진행 로그 → 결과 미리보기 → 승인 / 수정 요청 / 다시 시도 */
window.App = window.App || {};
App.ui = App.ui || {};

/* 스크롤형 웹뷰(index.html)를 화면 안에서 보여 주는 미리보기 틀. 반응형 페이지이므로 크기를 줄이지 않고 그대로 보여 줌 */
App.ui.pageFrame = function (src, height) {
  const { h } = App.u;
  /* src를 앱과 다른 출처(frameUrl)로 주므로, 페이지 스크립트가 앱 화면·API에 접근하지 못함 */
  const iframe = h('iframe', { src, title: '웹뷰 미리보기', sandbox: 'allow-scripts allow-same-origin', style: `height:${height || 760}px` });
  return h('div', { class: 'page-frame' }, iframe);
};

App.ui.stepRun = function (root, s, nav) {
  const { h } = App.u;
  const lec = s.lecture;
  const meta = App.STEPS[s.step - 1];
  const idx = App.flow.stageOf(s.step);
  const st = lec.stages[idx];
  const reached = idx <= lec.index;

  const statusPill = {
    idle: ['대기 중', ''], working: ['진행 중', 'brand'], review: ['확인 필요', 'warn'],
    approved: [lec.gh ? '완료' : '승인됨', 'ok'], error: ['오류', 'bad'], cancelled: ['취소됨', 'bad'],
  }[st.status] || ['', ''];

  const card = h('section', { class: 'card' },
    h('div', { class: 'run-head' },
      h('h2', {}, `${s.step}. ${meta.name}`),
      h('span', { class: `pill ${statusPill[1]}` }, st.status === 'working' ? h('span', { class: 'spinner' }) : null, statusPill[0]),
      h('span', { class: 'file' }, `${st.role} → ${st.file}`)),
    h('p', { class: 'muted', style: 'margin-top:6px' }, meta.desc));

  /* 이 단계 지침(guides/*.md)을 펼쳐 볼 때만 불러옴 */
  const guideBody = h('div', { class: 'md' }, '불러오는 중…');
  const guide = h('details', { class: 'guide' }, h('summary', {}, '이 단계 지침 보기'), guideBody);
  guide.addEventListener('toggle', async () => {
    if (!guide.open || guide.dataset.loaded) return;
    guide.dataset.loaded = '1';
    try { guideBody.innerHTML = App.u.md((await App.api.guide(st.id)).text || '(지침 파일이 없음)'); }
    catch (e) { guideBody.textContent = e.message; }
  });

  const root2 = h('div', { class: 'stack' },
    h('div', { class: 'panel-head' }, h('div', {}, h('h1', {}, meta.name), h('p', {}, lec.brief.topic))), guide, card);

  if (!reached) {
    card.append(h('p', { class: 'muted', style: 'margin-top:16px' }, lec.gh ? '앞 단계가 끝나면 자동으로 시작함.' : '앞 단계를 승인하면 자동으로 시작함.'));
    root.append(root2); return;
  }

  /* 로그 */
  if (st.log.length || st.status === 'working') {
    const log = h('div', { class: 'log', role: 'log', 'aria-live': 'polite' }, st.log.map(l => h('p', {}, l)),
      st.status === 'working' ? h('div', { class: 'live' }, h('span', { class: 'spinner' }), '작업 중… 잠시 기다림') : null);
    card.append(log);
    requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  }

  /* 오류 */
  if (st.status === 'error' || st.status === 'cancelled') {
    card.append(h('div', { class: 'banner bad', style: 'margin-top:16px', role: 'alert' }, h('div', {}, h('b', {}, '이 단계가 끝나지 않음'), st.error || '알 수 없는 오류')),
      h('div', { class: 'actions', style: 'margin-top:16px' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => nav.act('retry') }, '다시 시도'),
        h('button', { class: 'btn', type: 'button', onclick: () => nav.newLecture() }, '처음으로 (새 교안)')));
  }

  /* 진행 중 → 취소 */
  if (st.status === 'working') {
    card.append(h('div', { class: 'actions', style: 'margin-top:16px' },
      h('button', { class: 'btn danger', type: 'button', onclick: () => nav.act('cancel') }, '취소')));
  }

  /* 결과 미리보기 (검토 중·승인됨) */
  if (st.status === 'review' || st.status === 'approved') {
    card.append(App.ui.preview(lec, st));
  }

  /* GitHub 실행: 단계는 자동으로 이어지고, 모든 단계가 끝나 PR이 생기면 수정 요청을 받음 */
  if (lec.gh && st.status === 'approved') card.append(App.ui.ghRevise(lec, st.file, s, nav));

  /* 승인 / 수정 요청 */
  if (st.status === 'review') {
    const note = h('textarea', {
      placeholder: '예: 실습 Step을 4개로 줄이고, 사례는 지방자치단체 위주로 바꿔 줘',
      'aria-label': '수정 의견', oninput: e => { App.store.state.draftNote = e.target.value; },
    });
    note.value = s.draftNote;
    const last = idx === lec.stages.length - 1;
    card.append(h('div', { class: 'review-bar' },
      h('div', { class: 'actions' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => nav.act('approve') }, last ? '승인하고 마무리 →' : '승인하고 다음 단계 →')),
      h('div', { class: 'field' }, h('label', { for: 'note' }, '수정이 필요하면 의견을 적어 다시 요청함'), note,
        h('div', { class: 'actions' },
          h('button', { class: 'btn', type: 'button', onclick: () => nav.act('revise', { note: App.store.state.draftNote }) }, '의견 반영해 다시 작성')))));
    note.id = 'note';
  }

  root.append(root2);
};

/* 결과 파일 미리보기: .md는 렌더링, index.html은 웹뷰 틀 */
App.ui.previewCache = new Map();
App.ui.preview = function (lec, st) {
  const { h } = App.u;
  const wrap = h('div', { class: 'preview' });
  const isHtml = st.file.endsWith('.html');
  const open = isHtml || !lec.gh
    ? (isHtml ? h('button', { class: 'btn sm', type: 'button', onclick: () => App.api.openHtml(lec, st.file) }, '새 탭에서 열기')
      : h('a', { class: 'btn sm', href: App.api.outputUrl(lec.dir, st.file), target: '_blank', rel: 'noopener' }, '새 탭에서 열기'))
    : h('a', { class: 'btn sm', href: `https://github.com/${App.OPTIONS.githubRepo}/blob/${lec.gh.sha}/output/${encodeURIComponent(lec.dir)}/${st.file}`, target: '_blank', rel: 'noopener' }, 'GitHub에서 보기');
  wrap.append(h('div', { class: 'preview-head' }, h('b', { class: 'mono' }, st.file), h('span', { class: 'actions' }, open)));

  if (isHtml) {
    wrap.append(App.api.htmlFrame(lec, st.file));
    return wrap;
  }
  const body = h('div', { class: 'md' }, '불러오는 중…');
  wrap.append(body);
  const key = `${lec.id}|${st.file}|${st.ended}|${lec.gh ? lec.gh.sha : ''}`;
  const show = text => { body.innerHTML = App.u.md(text || '(내용 없음)'); };
  if (App.ui.previewCache.has(key)) show(App.ui.previewCache.get(key));
  else App.api.file(lec.id, st.file).then(r => { App.ui.previewCache.set(key, r.text); show(r.text); })
    .catch(e => { body.textContent = e.message; });
  return wrap;
};

/* GitHub 실행 모드의 수정 요청 상자: PR 댓글로 @claude 에게 보내고, 반영되면 미리보기가 새 내용으로 바뀜 */
App.ui.ghRevise = function (lec, file, s, nav) {
  const { h } = App.u;
  if (lec.completed) return h('div', { class: 'banner', style: 'margin-top:16px' }, h('div', {}, h('b', {}, '완료 처리된 교안'), 'main에 반영되어 더 이상 수정 요청을 받지 않음.'));
  if (!lec.finished) return h('p', { class: 'muted', style: 'margin-top:16px' }, '모든 단계가 끝나면 여기서 수정 요청을 보낼 수 있음.');
  if (lec.gh.revising) return h('div', { class: 'banner', style: 'margin-top:16px', role: 'status' }, h('div', {}, h('b', {}, h('span', { class: 'spinner' }), ' 수정 반영 중'),
    'Claude가 의견을 반영하고 있음(보통 2~8분). 끝나면 미리보기가 자동으로 새 내용으로 바뀜.'));
  const note = h('textarea', { placeholder: '예: 3교시 실습을 20분 늘리고, 사례는 지방자치단체 위주로 바꿔 줘', 'aria-label': '수정 의견', oninput: e => { App.store.state.draftNote = e.target.value; } });
  note.value = s.draftNote;
  return h('div', { class: 'review-bar' }, h('div', { class: 'field' }, h('label', {}, `수정 의견 (${file} 중심으로 고침)`), note,
    h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => nav.act('revise', { note: App.store.state.draftNote, file }) }, '수정 요청 보내기'))));
};
