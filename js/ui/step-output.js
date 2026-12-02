/* 7단계: 웹뷰 제공·내보내기. 웹뷰 열람 → 완료 처리 → PDF 저장. (내보내기는 PDF만 제공함) */
window.App = window.App || {};
App.ui = App.ui || {};

App.ui.stepOutput = function (root, s, nav) {
  const { h } = App.u;
  const lec = s.lecture;
  const b = lec.brief;
  const client = b.client || {};

  const summary = h('section', { class: 'card' },
    h('div', { class: 'summary' },
      client.logo ? h('img', { src: App.api.assetUrl(lec.dir, client.logo), alt: `${client.name || '발주처'} 로고` }) : null,
      h('div', {}, h('h2', {}, b.topic), h('p', { class: 'muted' }, `${client.name ? client.name + ' · ' : ''}${b.audience} · ${b.level} · 총 ${App.calc.fmtMin(b.timetable.total_minutes)}`)),
      h('span', { class: `pill ${lec.completed ? 'ok' : 'warn'}` }, lec.completed ? '완료 처리됨' : '검토 중')),
    h('div', { class: 'code-block', style: 'margin-top:18px' },
      h('code', {}, `output/${lec.dir}/`),
      h('span', { class: 'actions' },
        h('button', { class: 'btn sm', type: 'button', onclick: () => App.u.copy(`output/${lec.dir}/`, '경로를 복사함') }, '경로 복사'),
        h('button', { class: 'btn sm', type: 'button', onclick: () => nav.act('reveal') }, lec.gh ? 'GitHub에서 폴더 보기' : '폴더 열기'),
        lec.gh && lec.gh.prUrl ? h('a', { class: 'btn sm', href: lec.gh.prUrl, target: '_blank', rel: 'noopener' }, `PR #${lec.gh.pr}`) : null)));

  /* PDF 저장: 사용자가 완료 처리한 뒤에만 열림. 새 탭에서 열리는 웹뷰가 인쇄 창을 띄움 → "PDF로 저장" 선택 */
  const pdf = h('section', { class: 'card' },
    h('h2', {}, '내보내기 (PDF)'),
    h('p', { class: 'muted', style: 'margin:4px 0 16px' }, lec.completed
      ? '웹뷰가 새 탭에서 열리고 인쇄 창이 뜸. 대상에서 "PDF로 저장"을 고름.'
      : lec.gh ? '내용을 확인한 뒤 "완료 처리"를 누르면 교안이 main에 반영되고(PR 머지) PDF 저장이 열림.' : '내용을 확인한 뒤 "완료 처리"를 누르면 PDF 저장이 열림.'),
    h('div', { class: 'actions' },
      h('button', { class: 'btn', type: 'button', disabled: lec.completed || (lec.gh && lec.gh.revising), onclick: () => {
        if (lec.gh && !window.confirm('교안을 main에 반영(PR 머지)함. 이후에는 수정 요청을 받지 않음. 진행할까요?')) return;
        nav.act('complete');
      } }, lec.completed ? '완료 처리됨 ✓' : '완료 처리'),
      h('button', { class: 'btn primary', type: 'button', disabled: !lec.completed, onclick: () => App.api.openHtml(lec, 'index.html', true) }, 'PDF로 저장')));

  /* 열람용 카드(다운로드 없음) */
  const cards = App.FILES.map(file => {
    const toggle = h('div', {});
    const actions = h('div', { class: 'actions' });
    if (file.kind === 'html') {
      actions.append(h('button', { class: 'btn sm primary', type: 'button', onclick: () => App.api.openHtml(lec, file.name) }, '새 탭에서 열기'));
    } else {
      let open = false;
      const btn = h('button', { class: 'btn sm', type: 'button' }, '여기서 보기');
      btn.addEventListener('click', async () => {
        open = !open; btn.textContent = open ? '접기' : '여기서 보기'; toggle.replaceChildren();
        if (!open) return;
        const body = h('div', { class: 'md' }, '불러오는 중…');
        toggle.append(h('div', { class: 'preview', style: 'margin-top:0' }, body));
        try { const t = (await App.api.file(lec.id, file.name)).text || '(내용 없음)'; body.innerHTML = file.kind === 'json' ? '<pre><code>' + App.u.esc(t) + '</code></pre>' : App.u.md(t); }
        catch (e) { body.textContent = e.message; }
      });
      actions.append(btn);
    }
    return h('article', { class: 'file-card' },
      h('header', {}, h('span', { class: 'fname' }, file.name), h('span', { class: 'muted' }, file.title)),
      h('p', { class: 'muted', style: 'font-size:14px' }, file.desc), actions, toggle);
  });

  root.append(h('div', { class: 'stack' },
    h('div', { class: 'panel-head' },
      h('div', {}, h('h1', {}, '웹뷰 제공·내보내기'), h('p', {}, '강의교안 웹뷰를 열어 확인하고, 완료 처리 후 PDF로 저장함.')),
      h('button', { class: 'btn', type: 'button', onclick: nav.newLecture }, '새 교안 만들기')),
    summary,
    h('section', { class: 'card' },
      h('h2', {}, '강의교안 웹뷰'),
      h('p', { class: 'muted', style: 'margin:4px 0 16px' }, '반응형 페이지임. 새 탭에서 열면 화면 크기에 맞춰 바뀌는 모습을 볼 수 있음.'),
      h('div', { class: 'actions', style: 'margin-bottom:12px' }, h('button', { class: 'btn sm primary', type: 'button', onclick: () => App.api.openHtml(lec, 'index.html') }, '새 탭에서 열기')),
      App.api.htmlFrame(lec, 'index.html', 720),
      lec.gh ? App.ui.ghRevise(lec, 'index.html', s, nav) : null),
    pdf,
    h('section', { class: 'card' }, h('h2', { style: 'margin-bottom:16px' }, '산출물 (열람용)'), h('div', { class: 'files' }, cards)),
    h('div', { class: 'banner' }, h('div', {}, h('b', {}, '확인 상태'),
      '이 앱은 웹뷰를 직접 눈으로 검수하지 않음. 위 미리보기로 히어로·커리큘럼·푸터를 확인하고, review.md의 "미확인 사항"을 함께 봄.')),
  ));
};
