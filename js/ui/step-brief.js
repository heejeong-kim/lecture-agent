/* 2단계 진입 화면(교안 생성 전): 입력값·시간표를 확인하고 서버에 작업을 만들어 아젠다 정리를 시작함. */
window.App = window.App || {};
App.ui = App.ui || {};

App.ui.stepBrief = function (root, s, nav) {
  const { h } = App.u;
  const f = s.form;
  const t = App.calc.timetable(f);
  const label = App.OPTIONS.industryLabels[f.industry] || f.industry;
  const eff = key => (App.calc.isHex(f['theme_' + key]) ? f['theme_' + key] : null);
  const base = (App.OPTIONS.industryTheme[f.industry] || {});

  const colorCell = (key, name) => h('span', {}, h('span', { class: 'color-dot', style: `background:${eff(key) || base[key] || '#999'}` }),
    `${name} ${eff(key) || (base[key] ? base[key] + ' (산업군 기본)' : '기본')}`);

  const bar = h('div', { class: 'tbar', role: 'img', 'aria-label': '시간 배분' },
    Object.entries(t.mins).map(([k, v], i) => h('div', { class: 'c' + (i + 1), style: `flex:${Math.max(t.ratio[k], 1)}` }, v >= 10 ? `${v}분` : '')));
  const legend = h('div', { class: 'legend' },
    Object.entries(t.ratio).map(([k, v], i) => h('span', {}, h('i', { style: `background:${['#7C86A8', '#3A3FD6', '#168A5B', '#C77700'][i]}` }), `${k} ${v}% · ${t.mins[k]}분`)));

  const briefObject = () => ({
    industry: f.industry, topic: f.topic.trim(), audience: f.audience.trim(), level: f.level,
    curriculum_type: f.curriculum_type || 'auto', session_unit: App.calc.unit(f), sessions: +f.sessions, session_minutes: +f.session_minutes, break_minutes: +f.break_minutes, practice_ratio: +f.practice_ratio,
    date_from: f.date_from, date_to: f.date_to, tool: f.tool, must_include: f.must_include, must_exclude: f.must_exclude,
    client: { name: f.client_name, theme_primary: f.theme_primary, theme_accent: f.theme_accent, logo: s.logo ? s.logo.name : '', logo_url: s.logo ? '' : (f.logo_url || '') },
    timetable: { total_minutes: t.total, teaching_minutes: t.teaching, break_minutes_total: t.breaks, minutes: t.mins },
  });

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(briefObject(), null, 2)], { type: 'application/json' }));
    const a = h('a', { href: url, download: 'brief.json' });
    document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  };

  /* GitHub 실행 모드: 이슈 폼(.github/ISSUE_TEMPLATE/lecture.yml) 항목 id에 입력값을 채운 새 이슈 주소 */
  const githubUrl = () => {
    const q = new URLSearchParams({
      template: 'lecture.yml', title: `[교안] ${f.topic.trim()}`, labels: '강의교안',
      industry: `${f.industry} · ${label}`, topic: f.topic.trim(), audience: f.audience.trim(), level: f.level,
      session_unit: App.calc.unit(f), sessions: String(f.sessions), session_minutes: String(f.session_minutes),
      break_minutes: String(f.break_minutes), practice_ratio: String(f.practice_ratio),
      curriculum_type: (f.curriculum_type || 'auto') === 'auto' ? 'auto · 자동 추천' : f.curriculum_type,
      tool: f.tool || '', must_include: f.must_include || '', must_exclude: f.must_exclude || '',
      date_from: f.date_from || '', date_to: f.date_to || '', client_name: f.client_name || '',
      theme_primary: App.calc.isHex(f.theme_primary) ? f.theme_primary.toUpperCase() : '',
      theme_accent: App.calc.isHex(f.theme_accent) ? f.theme_accent.toUpperCase() : '',
      logo_url: s.logo ? '' : (f.logo_url || ''),
    });
    return `https://github.com/${App.OPTIONS.githubRepo}/issues/new?${q}`;
  };
  const openGithub = () => {
    if (!f.topic.trim() || !f.audience.trim()) return App.u.toast('주제와 대상을 입력함');
    window.open(githubUrl(), '_blank', 'noopener');
    App.u.toast('GitHub 요청서를 열었음. 내용 확인 후 Submit new issue를 누름');
  };

  const cmd = `/new-lecture ${f.industry} ${f.topic.trim().replace(/\s+/g, '_')} ${t.total}분`;

  async function start() {
    App.store.set({ busy: true });
    try {
      const payload = {
        ...f, topic: f.topic.trim(), audience: f.audience.trim(), logo_data: s.logo ? s.logo.dataUrl : '',
      };
      const lec = await App.api.create(payload);
      nav.attach(lec);
      nav.go(2);
    } catch (e) {
      App.u.toast(e.message);
    } finally {
      App.store.set({ busy: false });
    }
  }

  const canStart = s.serverOk && !s.lecture && !s.busy;

  root.append(h('div', { class: 'stack' },
    h('div', { class: 'panel-head' },
      h('div', {}, h('h1', {}, '요청서 확인'), h('p', {}, '이 내용으로 아젠다를 정리하는 것부터 시작함. 단계마다 결과를 확인하고 승인함.'))),

    !s.serverOk ? h('div', { class: 'banner ok', role: 'status' }, h('div', {}, h('b', {}, 'GitHub 실행 모드'),
      '로컬 서버 없이 GitHub에서 교안을 만듦. 아래 버튼을 누르면 이 내용이 채워진 요청서가 열리고, Submit하면 10~25분 뒤 이슈에 PR 링크가 달림.',
      s.logo ? h('div', { style: 'margin-top:6px' }, '※ 올린 로고 파일은 GitHub로 넘어가지 않음. 로고는 URL로 입력함') : null)) : null,
    s.lecture ? h('div', { class: 'banner ok' }, h('div', {}, h('b', {}, '이미 진행 중인 교안이 있음'), '새로 만들려면 7단계의 "새 교안 만들기"를 누름.')) : null,

    h('section', { class: 'card' },
      h('h2', {}, '입력 내용'),
      h('dl', { class: 'kv', style: 'margin-top:16px' },
        h('dt', {}, '산업군'), h('dd', {}, `${label} (${f.industry})`),
        h('dt', {}, '주제'), h('dd', {}, f.topic),
        h('dt', {}, '대상'), h('dd', {}, f.audience),
        h('dt', {}, '난이도'), h('dd', {}, f.level),
        h('dt', {}, '웹뷰 레이아웃'), h('dd', {}, (App.OPTIONS.layouts.find(o => o.id === (f.curriculum_type || 'auto')) || {}).name || '자동 추천'),
        h('dt', {}, '구성'), h('dd', {}, `${f.sessions}${App.calc.unit(f)} × ${f.session_minutes}분, 휴식 ${f.break_minutes}분 × ${Math.max(f.sessions - 1, 0)}회 = 총 ${App.calc.fmtMin(t.total)}`),
        f.date_from ? [h('dt', {}, '강의일'), h('dd', {}, App.calc.fmtDates(f))] : null,
        f.tool ? [h('dt', {}, 'AI 도구'), h('dd', {}, f.tool)] : null,
        f.must_include ? [h('dt', {}, '포함'), h('dd', {}, f.must_include)] : null,
        f.must_exclude ? [h('dt', {}, '제외'), h('dd', {}, f.must_exclude)] : null,
        h('dt', {}, '발주처'),
        h('dd', {}, h('span', { class: 'client-chip' },
          App.calc.logoSrc(s) ? h('img', { src: App.calc.logoSrc(s), alt: '발주처 로고', referrerpolicy: 'no-referrer' }) : null,
          f.client_name || '입력 안 함'), h('div', { class: 'muted', style: 'font-size:14px;margin-top:4px' }, colorCell('primary', '대표색'), ' · ', colorCell('accent', '강조색'))),
      )),

    h('section', { class: 'card' },
      h('h2', {}, '시간 배분'),
      h('p', { class: 'muted', style: 'margin:4px 0 16px' }, `수업 ${t.teaching}분 기준. 휴식 ${t.breaks}분은 별도로 시간표에 넣음.`),
      bar, legend),

    h('section', { class: 'card flat' },
      h('h3', {}, 'Claude Code에서 직접 실행하려면'),
      h('p', { class: 'muted', style: 'margin:4px 0 12px' }, '웹뷰 없이 간단히 만들 때 쓰는 명령어임. 대상·난이도·발주처 테마는 요청서가 있어야 반영됨.'),
      h('div', { class: 'code-block' }, h('code', {}, cmd),
        h('button', { class: 'btn sm', type: 'button', onclick: () => App.u.copy(cmd, '명령어를 복사함') }, '복사'))),

    h('div', { class: 'actions end' },
      h('button', { class: 'btn', type: 'button', onclick: () => nav.go(1) }, '← 수정'),
      h('button', { class: 'btn', type: 'button', onclick: download }, 'brief.json 받기'),
      s.serverOk
        ? h('button', { class: 'btn primary', type: 'button', disabled: !canStart, onclick: start }, s.busy ? '시작하는 중…' : '확정하고 아젠다 만들기 →')
        : h('button', { class: 'btn primary', type: 'button', onclick: openGithub }, 'GitHub에서 교안 만들기 →')),
  ));
};
