/* JTOCOM Agent: 교육 이력 추가 → 페이지 준비 → 이력 카드 → 미리보기 → 커밋·배포 → 링크 점검.
   입력 폼은 protoForm('support')를 그대로 쓰고, 실행은 로컬 서버(/api/jtocom, server/jtocom.py)가 맡음.
   로컬 서버가 없고 GitHub가 연결돼 있으면 같은 요청을 App.gh.jtocom(GitHub Actions + API)이 처리함.
   상태는 이 모듈 안에서만 관리함(Lecture Agent의 App.store와 섞지 않음). */
window.App = window.App || {};
App.ui = App.ui || {};

App.ui.jtocom = function () {
  const { h } = App.u;
  const ID = 'support';
  const LAST_KEY = 'jtocomAgent.last.v1';
  const enc = encodeURIComponent;
  const STEPS = [['이력 입력', '교육 정보·작업 방식'], ...App.PROTOS[ID].steps.slice(1)];
  const S = { cfg: null, server: false, gh: false, list: [], job: null, step: 1 };
  let es = null;

  /* ---------- 서버 ---------- */
  async function req(method, url, body) {
    if (S.gh) return App.gh.jtocom.route(method, url, body);
    const res = await fetch(url, { method, headers: method === 'POST' ? { 'Content-Type': 'application/json', 'X-Lecture-App': '1' } : {}, body: body ? JSON.stringify(body) : undefined });
    let data = {};
    try { data = await res.json(); } catch { /* JSON 아님 */ }
    if (!res.ok) throw new Error(data.error || `요청 실패 (${res.status})`);
    return data;
  }
  const remember = id => { try { id ? localStorage.setItem(LAST_KEY, id) : localStorage.removeItem(LAST_KEY); } catch { /* 무시 */ } };
  const siteFrame = path => {   /* 앱과 다른 출처(localhost ↔ 127.0.0.1)로 열어 페이지 스크립트가 앱에 접근하지 못하게 함 */
    const other = location.hostname === 'localhost' ? '127.0.0.1' : 'localhost';
    return `${location.protocol}//${other}:${location.port}/jtocom-site/${path.split('/').map(enc).join('/')}`;
  };
  const stepOf = job => 2 + job.index;

  function onJob(next) {
    if (!S.job || next.id !== S.job.id) return;
    const moved = next.index !== S.job.index;
    const changed = next.version !== S.job.version;
    S.job = next;
    if (moved && S.step !== 1) S.step = stepOf(next);
    if (changed || next.stages.some(x => x.status === 'working')) draw();
  }
  function stopWatch() { if (es) { es.close(); es = null; } if (App.gh) App.gh.jtocom.unwatch(); }
  function watch(job) {
    stopWatch();
    if (S.gh) return App.gh.jtocom.watch(job.id, onJob);
    es = new EventSource(`/api/jtocom/${enc(job.id)}/events`);
    es.onmessage = e => { try { onJob(JSON.parse(e.data)); } catch { /* 무시 */ } };
  }
  function attach(job, goStep = true) {
    S.job = job; remember(job.id); watch(job);
    if (goStep) S.step = stepOf(job);
    refreshList(); draw();
  }
  async function refreshList() {
    if (!S.server) return;
    try {
      const next = await req('GET', '/api/jtocom');
      if (JSON.stringify(next) !== JSON.stringify(S.list)) { S.list = next; drawSide(); }   /* 목록만 다시 그림(입력 중인 폼은 그대로) */
    } catch { /* 목록은 없어도 됨 */ }
  }
  async function act(action, body) {
    try {
      const next = await req('POST', `/api/jtocom/${enc(S.job.id)}/${action}`, body || {});
      S.job = next;
      if (action === 'approve') { S.step = stepOf(next); note.value = ''; window.scrollTo({ top: 0 }); }
      if (action === 'revise') note.value = '';
      draw(); refreshList();
    } catch (e) { App.u.toast(e.message); }
  }
  function newJob() {
    stopWatch();
    S.job = null; S.step = 1; remember(null); draw(); window.scrollTo({ top: 0 });
  }

  /* ---------- 1단계: 입력 폼 ---------- */
  const cfgBox = h('div', {});
  let sending = false;
  const form = App.ui.protoForm(ID, {
    banner: cfgBox,
    async onSubmit(values) {
      if (!S.server) { window.scrollTo({ top: 0 }); return App.u.toast('먼저 위의 GitHub 연결을 마침'); }
      if (S.job && !S.job.finished && !window.confirm('진행 중인 이력 작업이 있음. 새 작업을 시작할까요?')) return;
      if (sending) return;
      sending = true;
      try { attach(await req('POST', '/api/jtocom', values)); window.scrollTo({ top: 0 }); }
      catch (e) { App.u.toast(e.message); }
      finally { sending = false; }
    },
  });
  form.querySelector('button[type=submit]').textContent = '요청하고 시작 →';

  function drawCfg() {
    const c = S.cfg;
    if (!S.server && !S.oldServer) {
      if (!cfgBox.firstChild || !cfgBox.firstChild.dataset.gh) {
        const card = App.gh.connectCard(() => boot(), { jtocom: true });
        card.dataset.gh = '1';
        cfgBox.replaceChildren(card);
      }
      return;
    }
    if (S.gh) {
      cfgBox.replaceChildren(h('div', { class: 'banner ok' }, h('div', {},
        h('b', {}, 'JTOCOM Agent · GitHub 실행'),
        h('div', {}, '저장소 ', h('a', { href: c.repo_url, target: '_blank', rel: 'noopener' }, c.repo_url.replace('https://github.com/', 'GitHub · ')),
          ` · 페이지 준비·이력 카드·미리보기는 GitHub Actions가 하고, 승인하면 PR을 머지해 ${c.site} 에 배포함`))));
      return;
    }
    if (!S.server) {
      const msg = S.oldServer
        ? [h('b', {}, '서버를 다시 시작해야 함'), '지금 켜져 있는 서버는 JTOCOM Agent가 추가되기 전 버전임. 터미널에서 Ctrl+C로 끄고 ',
           h('code', {}, 'python3 server/server.py'), ' 를 다시 실행한 뒤 새로고침함.']
        : location.protocol === 'file:'
          ? [h('b', {}, '파일로 열었음'), '서버 주소 http://localhost:8770/#/support 로 열어야 함.']
          : [h('b', {}, '서버 없음'), '터미널에서 lecture-agent 폴더로 이동해 ', h('code', {}, 'python3 server/server.py'), ' 를 실행하고 http://localhost:8770/#/support 로 엶.'];
      cfgBox.replaceChildren(h('div', { class: 'banner bad' }, h('div', {}, ...msg,
        h('div', { class: 'actions', style: 'margin-top:10px' }, h('button', { class: 'btn sm', type: 'button', onclick: () => location.reload() }, '다시 확인')))));
      return;
    }
    const warn = [];
    if (!c.exists && c.repo_url) warn.push(`GitHub 저장소(${c.repo_url})를 아직 받지 않음. 아래 버튼을 한 번 누르면 받아 옴`);
    else if (!c.exists) warn.push(`JTOCOM 저장소를 찾지 못함: ${c.repo} (lecture-agent/jtocom.json 의 repo_url 또는 repo로 지정)`);
    else if (!c.git) warn.push('JTOCOM 폴더가 아직 git 저장소가 아님. 아래 버튼으로 GitHub 저장소와 연결하면 커밋·배포를 쓸 수 있음(연결 전에는 "미리보기만" 가능)');
    if (c.dirty && c.dirty.length) warn.push(`GitHub와 내용이 다른 파일 ${c.dirty.length}개가 있음(먼저 정리해야 시작 가능): ${c.dirty.slice(0, 3).join(', ')}${c.dirty.length > 3 ? ' …' : ''}`);
    if (!c.claude && !c.mock) warn.push('claude CLI를 찾지 못함');
    const cloning = !c.exists && c.repo_url;
    const connectBtn = (cloning || (c.exists && !c.git)) && !c.mock ? h('div', { class: 'actions', style: 'margin-top:10px' },
      h('button', { class: 'btn sm primary', type: 'button', onclick: async e => {
        if (!cloning && !window.confirm('이 폴더를 GitHub 저장소(heejeong-kim/JTOCOM)에 연결함. 폴더의 파일은 그대로 두고 git 이력만 붙임. 진행할까요?')) return;
        e.target.disabled = true; e.target.textContent = cloning ? 'GitHub에서 받는 중… (1~2분)' : '연결 중…';
        try { S.cfg = await req('POST', '/api/jtocom/connect', {}); App.u.toast('GitHub 저장소와 연결함'); }
        catch (err) { App.u.toast(err.message); }
        draw();
      } }, cloning ? 'GitHub에서 저장소 받기' : 'GitHub 저장소와 연결')) : null;
    cfgBox.replaceChildren(h('div', { class: `banner ${warn.length ? '' : 'ok'}` }, h('div', {},
      h('b', {}, c.mock ? 'JTOCOM Agent · 데모(mock) 모드' : 'JTOCOM Agent · 실제 실행'),
      h('div', {}, '저장소 ', c.repo_url ? h('a', { href: c.repo_url, target: '_blank', rel: 'noopener' }, c.repo_url.replace('https://github.com/', 'GitHub · ')) : h('code', {}, c.repo),
        c.git ? ` · ${c.branch || '?'} 브랜치 → ${c.site} (작업 전 최신 내용을 받아 옴)` : ''),
      ...warn.map(w => h('div', { style: 'margin-top:4px' }, '⚠ ', w)), connectBtn)));
  }

  /* ---------- 2~6단계: 실행 화면 ---------- */
  const note = h('textarea', { id: 'jt-note', placeholder: '예: 히어로 문구를 더 짧게, M13 차시 제목을 아래 표대로 바꿔 줘', 'aria-label': '수정 의견' });
  const PILL = { idle: ['대기 중', ''], working: ['진행 중', 'brand'], review: ['확인 필요', 'warn'], approved: ['완료', 'ok'], error: ['오류', 'bad'], cancelled: ['취소됨', 'bad'] };
  const DESC = {
    prepare: '새 페이지: outputs/{폴더}/ 에 커리큘럼 페이지를 만듦 · URL 연결: 주소가 응답하는지 확인함',
    card: 'assets/js/lectures-data.js 의 LECTURES에 이력 항목을 추가함',
    preview: '변경 파일과 추가된 항목을 정리하고 교육 페이지를 미리 봄. 여기서 승인하면 커밋·배포가 시작됨',
    deploy: '허용 경로만 git add → commit → push',
    check: 'GitHub Pages 반영과 교육 페이지·새 페이지 응답을 확인함',
  };

  const DESC_GH = {
    prepare: '새 페이지: GitHub Actions에서 Claude가 outputs/{폴더}/ 커리큘럼 페이지를 만듦 · URL 연결: 주소가 응답하는지 확인함',
    card: 'GitHub Actions에서 Claude가 assets/js/lectures-data.js 에 이력 항목을 추가함',
    preview: '허용 경로만 커밋해 작업 브랜치와 PR을 만들고 교육 페이지를 미리 봄. 여기서 승인하면 머지(배포)가 시작됨',
    deploy: 'PR을 기본 브랜치로 머지함(= GitHub Pages 배포)',
    check: 'GitHub Pages 반영과 교육 페이지·새 페이지 응답을 이 화면에서 확인함',
  };
  function runView(job, idx) {
    const st = job.stages[idx];
    const b = job.brief;
    const lastIdx = { preview: 2, commit: 3, push: 4 }[b.deploy];
    const skipped = idx > lastIdx;
    const pill = PILL[st.status] || ['', ''];
    const card = h('section', { class: 'card' },
      h('div', { class: 'run-head' }, h('h2', {}, `${idx + 2}. ${st.name}`),
        h('span', { class: `pill ${pill[1]}` }, st.status === 'working' ? h('span', { class: 'spinner' }) : null, skipped ? '진행 안 함' : pill[0]),
        h('span', { class: 'file' }, st.kind === 'claude' ? 'claude' : job.gh ? st.role : '서버')),
      h('p', { class: 'muted', style: 'margin-top:6px' }, skipped ? `진행 범위가 "${{ preview: '미리보기만', commit: '커밋만' }[b.deploy]}"이라 이 단계는 하지 않음.` : (job.gh ? DESC_GH : DESC)[st.id]));

    if (!skipped && idx > job.index) card.append(h('p', { class: 'muted', style: 'margin-top:16px' }, job.gh && idx < 3 ? '앞 단계가 끝나면 자동으로 시작함.' : '앞 단계를 승인하면 자동으로 시작함.'));
    if (st.log.length || st.status === 'working') {
      const log = h('div', { class: 'log', role: 'log', 'aria-live': 'polite' }, st.log.map(l => h('p', {}, l)),
        st.status === 'working' ? h('div', { class: 'live' }, h('span', { class: 'spinner' }), st.id === 'check' ? 'GitHub Pages 반영을 기다리는 중… (보통 1~3분)' : '작업 중… 잠시 기다림') : null);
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
      if (st.result) card.append(h('pre', { class: 'md', style: 'white-space:pre-wrap;margin-top:16px;font-family:var(--mono);font-size:13px;max-height:360px;overflow:auto' }, st.result));
      const frame = (path, label) => job.gh
        ? (job.gh.sha ? h('div', { class: 'preview' },
          h('div', { class: 'preview-head' }, h('b', { class: 'mono' }, label.replace('로컬 미리보기', '작업 브랜치 미리보기')),
            h('span', { class: 'actions' }, h('button', { class: 'btn sm', type: 'button', onclick: () => App.gh.jtocom.open(job, path) }, '새 탭에서 열기'),
              job.gh.prUrl ? h('a', { class: 'btn sm', href: job.gh.prUrl, target: '_blank', rel: 'noopener' }, `PR #${job.gh.pr}`) : null)),
          App.gh.jtocom.frame(job, path, 640))
          : h('p', { class: 'muted', style: 'margin-top:12px' }, '페이지 미리보기는 4단계(미리보기)에서 작업 브랜치에 올라간 뒤 볼 수 있음.'))
        : h('div', { class: 'preview' },
          h('div', { class: 'preview-head' }, h('b', { class: 'mono' }, label),
            h('span', { class: 'actions' }, h('a', { class: 'btn sm', href: siteFrame(path), target: '_blank', rel: 'noopener' }, '새 탭에서 열기'))),
          App.ui.pageFrame(siteFrame(path) + `?v=${Math.floor(st.ended || 0)}`, 640));
      if (st.id === 'prepare' && b.mode === 'new' && !job.mock) card.append(frame(b.page, b.page));
      if (st.id === 'prepare' && b.mode === 'url') card.append(h('p', { style: 'margin-top:12px' }, h('a', { class: 'btn sm', href: b.url, target: '_blank', rel: 'noopener' }, '연결할 URL 열기')));
      if (st.id === 'preview' && !job.mock) card.append(frame('education.html', '교육 페이지(로컬 미리보기)'));
      if (st.id === 'check' && S.cfg) card.append(h('div', { class: 'actions', style: 'margin-top:12px' },
        h('a', { class: 'btn sm', href: `${S.cfg.site}education.html#/education`, target: '_blank', rel: 'noopener' }, '배포된 교육 페이지'),
        b.mode === 'new' ? h('a', { class: 'btn sm', href: S.cfg.site + b.page, target: '_blank', rel: 'noopener' }, '배포된 새 페이지') : null));
    }

    if (st.status === 'review') {
      const label = idx === lastIdx ? '승인하고 마무리 ✓'
        : st.id === 'preview' ? (b.deploy === 'push' ? '승인하고 커밋·배포 →' : '승인하고 커밋 →') : '승인하고 다음 단계 →';
      const bar = h('div', { class: 'review-bar' }, h('div', { class: 'actions' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => {
          if (st.id === 'preview' && b.deploy !== 'preview' && !window.confirm(job.gh
            ? (b.deploy === 'push' ? `JTOCOM 저장소의 PR #${job.gh.pr}을 머지(배포)함. 진행할까요?` : '커밋을 작업 브랜치에 남기고 마무리함(PR은 열어 둠). 진행할까요?')
            : (b.deploy === 'push' ? 'JTOCOM 저장소에 커밋하고 GitHub에 push(배포)함. 진행할까요?' : 'JTOCOM 저장소에 커밋함. 진행할까요?'))) return;
          act('approve');
        } }, label)));
      const canRevise = st.kind === 'claude' && !(st.id === 'prepare' && b.mode === 'url');
      if (canRevise) bar.append(h('div', { class: 'field' }, h('label', { for: 'jt-note' }, '수정이 필요하면 의견을 적어 다시 요청함'), note,
        h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => act('revise', { note: note.value, stage: st.id }) }, '의견 반영해 다시 작성'))));
      card.append(bar);
    }
    /* GitHub 실행: 페이지 준비·이력 카드는 자동으로 이어지므로, 미리보기 승인 전까지 해당 단계 화면에서 수정 요청을 받음 */
    if (job.gh && st.status === 'approved' && st.kind === 'claude' && !(st.id === 'prepare' && b.mode === 'url') && job.stages[2].status === 'review') {
      card.append(h('div', { class: 'review-bar' }, h('div', { class: 'field' }, h('label', { for: 'jt-note' }, '이 단계를 고치려면 의견을 적어 다시 요청함(GitHub Actions에서 다시 실행)'), note,
        h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => act('revise', { note: note.value, stage: st.id }) }, '의견 반영해 다시 작성')))));
    }
    if (job.finished && idx === Math.min(job.index, lastIdx)) {
      card.append(h('div', { class: 'banner ok', style: 'margin-top:16px' }, h('div', {}, h('b', {}, '이력 추가 완료'),
        job.gh
          ? (b.deploy === 'push' ? `PR #${job.gh.pr} 머지(커밋 ${job.commit || ''})·배포·링크 점검까지 끝남.` : b.deploy === 'commit' ? `작업 브랜치에 커밋함. PR #${job.gh.pr}은 열어 둠(머지하면 배포됨).` : `미리보기까지 완료. 초안 PR #${job.gh.pr}로 남아 있음(배포하지 않음).`)
          : b.deploy === 'push' ? `커밋 ${job.commit || ''} 배포·링크 점검까지 끝남.` : b.deploy === 'commit' ? `커밋 ${job.commit || ''} 완료. push는 하지 않았음.` : '미리보기까지 완료. 커밋하지 않았으므로 변경 파일은 저장소에 그대로 남아 있음.')),
        h('div', { class: 'actions', style: 'margin-top:12px' }, h('button', { class: 'btn primary', type: 'button', onclick: newJob }, '＋ 새 이력 추가')));
    }
    return h('div', { class: 'stack' },
      h('div', { class: 'panel-head' }, h('div', {}, h('h1', {}, st.name), h('p', {}, `${b.name} · ${b.period} · ${b.mode === 'new' ? `새 페이지 ${b.range}` : 'URL 연결'}`))), card);
  }

  /* ---------- 좌측 단계 바 + 이전 작업 ---------- */
  function sideView() {
    const job = S.job;
    const status = n => {
      if (n === 1) return job ? 'done' : 'idle';
      if (!job) return 'idle';
      const st = job.stages[n - 2];
      return { approved: 'done', working: 'working', review: 'review', error: 'error', cancelled: 'error' }[st.status] || 'idle';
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
    if (job) side.append(h('button', { class: 'btn new-lecture', type: 'button', onclick: newJob }, '＋ 새 이력 추가'));
    side.append(list);
    const label = r => r.finished ? '완료' : r.status === 'working' ? `진행 중 (${r.step}단계)` : r.status === 'review' ? `확인 필요 (${r.step}단계)` : (r.status === 'error' || r.status === 'cancelled') ? `중단됨 (${r.step}단계)` : '';
    side.append(h('section', { class: 'card flat recent' }, h('h3', {}, '이전 작업'),
      S.list.length ? h('ul', {}, S.list.slice(0, 8).map(r => h('li', { class: r.status === 'working' ? 'working' : '' },
        h('button', { type: 'button', onclick: async () => { try { attach(await req('GET', `/api/jtocom/${enc(r.id)}`)); } catch (e) { App.u.toast(e.message); } } },
          r.name, h('small', {}, `${r.period} · ${label(r)}`)))))
        : h('p', { class: 'muted', style: 'font-size:14px;margin-top:6px' }, S.server ? '아직 작업이 없음.' : 'GitHub를 연결하면 이전 작업이 보임.')));
    return side;
  }

  /* ---------- 그리기 ---------- */
  const root = h('div', { class: 'shell' });
  const mainEl = h('main', { class: 'main' });
  function drawSide() { const old = root.querySelector('aside.side'); if (old) old.replaceWith(sideView()); }
  function draw() {
    const y = window.scrollY, logEl = mainEl.querySelector('.log'), ly = logEl ? logEl.scrollTop : 0, keep = mainEl.dataset.step;
    drawCfg();
    if (S.step === 1 || !S.job) { if (mainEl.firstChild !== form) mainEl.replaceChildren(form); }   /* 폼은 같은 요소를 유지해 입력값·포커스를 지킴 */
    else mainEl.replaceChildren(runView(S.job, S.step - 2));
    if (!root.contains(mainEl)) root.replaceChildren(sideView(), mainEl); else drawSide();
    if (keep === String(S.step)) { window.scrollTo(0, y); const l = mainEl.querySelector('.log'); if (l && ly) l.scrollTop = ly; }
    mainEl.dataset.step = String(S.step);
  }

  /* 로컬 서버 → 없으면 GitHub 실행 모드(토큰이 있을 때) */
  async function boot() {
    draw();
    S.gh = false;
    if (location.protocol !== 'file:') {
      try {
        S.cfg = await req('GET', '/api/jtocom/config'); S.server = true;
        await refreshList();   /* 들어오면 항상 새 이력 입력에서 시작함. 진행 중이던 작업은 '이전 작업'에서 엶 */
        draw(); return;
      } catch {
        S.server = false;
        try { await req('GET', '/api/config'); S.oldServer = true; } catch { S.oldServer = false; }   /* 강의 서버는 켜져 있는데 JTOCOM API만 없으면 예전 서버 */
      }
    }
    if (!S.oldServer && App.gh.enabled()) {
      try { S.gh = true; S.cfg = await req('GET', '/api/jtocom/config'); S.server = true; await refreshList(); }
      catch (e) { S.gh = false; S.server = false; App.u.toast(e.message); }
    }
    draw();
  }
  boot();
  let ticks = 0;
  const timer = setInterval(() => {
    if (!root.isConnected) { clearInterval(timer); stopWatch(); return; }   /* 다른 화면으로 바뀌면 정리 */
    ticks++;
    if (S.server && !document.hidden && (!S.gh || ticks % 8 === 0)) refreshList();   /* GitHub는 API 한도 때문에 약 1분마다 */
  }, 8000);
  return root;
};
