/* 1단계: 기본정보 입력 (산업군·주제·대상·교시·회차·주차/시간·난이도 + 발주처 테마·로고) */
window.App = window.App || {};
App.ui = App.ui || {};

App.ui.stepForm = function (root, s, nav) {
  const { h } = App.u;
  const O = App.OPTIONS;
  const store = App.store;
  const f = s.form;
  const err = s.errors;
  const rank = i => { const n = (O.industryOrder || []).indexOf(i); return n < 0 ? 999 : n; };
  const industries = [...(s.config ? s.config.industries : O.fallbackIndustries)].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));

  const field = (label, input, o = {}) => h('div', { class: `field ${o.span ? 'span-2' : ''}` },
    h('label', {}, label, o.req ? h('span', { class: 'req', 'aria-hidden': 'true' }, '*') : null),
    input,
    o.hint ? h('span', { class: 'hint' }, o.hint) : null,
    o.key && err[o.key] ? h('span', { class: 'err', role: 'alert' }, err[o.key]) : null);

  const bind = (k, extra) => ({
    value: f[k], class: err[k] ? 'invalid' : '',
    oninput: e => { store.setField(k, e.target.value); extra && extra(); },
  });
  const text = (k, ph, extra) => h('input', { type: 'text', placeholder: ph, ...bind(k, extra), id: 'f-' + k });
  const num = (k, extra) => h('input', { type: 'number', inputmode: 'numeric', ...bind(k, extra), id: 'f-' + k });

  /* ---- 시간 요약 / 발주처 미리보기는 입력할 때마다 부분 갱신 ---- */
  const timeNote = h('span', { class: 'hint' });
  const refreshTime = () => {
    const t = App.calc.timetable(store.state.form);
    timeNote.textContent = Number.isFinite(t.total) ? `수업 ${t.teaching}분 + 휴식 ${t.breaks}분 = 총 ${App.calc.fmtMin(t.total)}` : '';
  };

  const preview = h('div', { class: 'theme-preview', 'aria-label': '발주처 테마 미리보기' });
  const eff = key => {
    const v = store.state.form['theme_' + key];
    const base = (O.industryTheme[store.state.form.industry] || {})[key];
    return App.calc.isHex(v) ? v : (base || (key === 'primary' ? '#3A3FD6' : '#E0A526'));
  };
  const refreshPreview = () => {
    const cur = store.state.form, logoSrc = App.calc.logoSrc(store.state);
    preview.replaceChildren(
      h('div', { class: 'tp-bar', style: `background:${eff('primary')}` },
        logoSrc ? h('img', { src: logoSrc, alt: '로고 미리보기', referrerpolicy: 'no-referrer', onerror: e => e.target.remove() }) : null,
        h('b', {}, cur.client_name || '발주처명')),
      h('div', { class: 'tp-body' },
        h('strong', {}, cur.topic || '강의 주제'),
        h('span', {}, `${cur.audience || '대상'} · ${cur.level}`)),
      h('div', { class: 'tp-foot', style: `background:${eff('accent')}` }));
  };

  /* ---- 로고 업로드 ---- */
  const drop = h('div', { class: 'dropzone', tabindex: '0', role: 'button', 'aria-label': '로고 파일 선택' });
  const fileInput = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', class: 'sr-only', id: 'f-logo' });
  const urlNote = h('span', { class: 'hint' });
  const refreshDrop = () => {
    const logo = store.state.logo;
    urlNote.textContent = logo && store.state.form.logo_url ? '파일이 선택되어 있어 URL은 쓰이지 않음' : '';
    drop.replaceChildren(...(logo
      ? [h('img', { src: logo.dataUrl, alt: '선택한 로고' }), h('small', {}, `${logo.name} · 클릭해 바꾸기`)]
      : [h('b', {}, '로고 파일 끌어놓기 또는 클릭'), h('small', {}, 'PNG · JPG · WEBP · SVG, 1MB 이하')]));
  };
  async function takeFile(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) return App.u.toast('PNG·JPG·WEBP·SVG 파일만 올릴 수 있음');
    if (file.size > 1_000_000) return App.u.toast('로고는 1MB 이하로 올림');
    try {
      store.state.logo = { name: file.name, dataUrl: await App.u.readAsDataURL(file) };
      refreshDrop(); refreshPreview();
    } catch (e) { App.u.toast(e.message); }
  }
  drop.addEventListener('click', () => fileInput.click());
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); takeFile(e.dataTransfer.files[0]); });
  fileInput.addEventListener('change', () => takeFile(fileInput.files[0]));

  /* ---- 색 입력: 색상 선택기 + 직접 입력 ---- */
  const colorField = (k, label) => {
    const hex = h('input', { type: 'text', placeholder: eff(k.replace('theme_', '')), value: f[k], maxlength: '7', 'aria-label': label + ' 값', class: err[k] ? 'invalid' : '' });
    const pick = h('input', { type: 'color', value: eff(k.replace('theme_', '')), 'aria-label': label + ' 선택' });
    hex.addEventListener('input', () => { store.setField(k, hex.value.trim()); if (App.calc.isHex(hex.value.trim())) pick.value = hex.value.trim(); refreshPreview(); });
    pick.addEventListener('input', () => { store.setField(k, pick.value.toUpperCase()); hex.value = pick.value.toUpperCase(); refreshPreview(); });
    return field(label, h('div', { class: 'inline' }, pick, hex), { key: k, hint: '비워 두면 산업군 기본색을 씀' });
  };

  const swatches = h('div', { class: 'swatches', role: 'group', 'aria-label': '대표색 추천' },
    O.swatches.map(c => h('button', {
      type: 'button', class: 'swatch', style: `background:${c}`, title: c, 'aria-label': `대표색 ${c}`,
      onclick: () => { store.setField('theme_primary', c); nav.rerender(); },
    })));

  const industrySelect = h('select', {
    id: 'f-industry', class: err.industry ? 'invalid' : '',
    onchange: e => { store.setField('industry', e.target.value); refreshPreview(); },
  }, industries.map(i => h('option', { value: i, ...(i === f.industry ? { selected: '' } : {}) }, O.industryLabels[i] ? `${O.industryLabels[i]} (${i})` : i)));

  const levelSeg = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': '난이도' },
    O.levels.map(l => h('label', {},
      h('input', { type: 'radio', name: 'level', value: l, checked: f.level === l, onchange: () => { store.setField('level', l); refreshPreview(); } }),
      h('span', {}, l))));

  const ratioOut = h('b', {}, f.practice_ratio + '%');
  const ratio = h('input', {
    type: 'range', min: '30', max: '70', step: '5', value: f.practice_ratio, id: 'f-practice_ratio',
    oninput: e => { store.setField('practice_ratio', +e.target.value); ratioOut.textContent = e.target.value + '%'; },
  });

  const layoutOpts = h('div', { class: 'layout-opts', role: 'radiogroup', 'aria-label': '웹뷰 레이아웃' },
    O.layouts.map(o => h('label', { class: 'layout-opt' },
      h('input', { type: 'radio', name: 'curriculum_type', value: o.id, checked: (f.curriculum_type || 'auto') === o.id, onchange: () => store.setField('curriculum_type', o.id) }),
      h('span', { class: 'lo-body' }, h('b', {}, o.name), h('small', {}, o.desc),
        o.url ? h('a', { href: o.url, target: '_blank', rel: 'noopener noreferrer', onclick: e => e.stopPropagation() }, '참고 페이지 ↗') : null))));

  const U = App.calc.unit(f);
  const unitSelect = h('select', {
    id: 'f-session_unit', 'aria-label': '구성 단위',
    onchange: e => { store.setField('session_unit', e.target.value); nav.rerender(); },
  }, O.units.map(u => h('option', { value: u, ...(u === U ? { selected: '' } : {}) }, u)));

  const submit = e => {
    e.preventDefault();
    const errors = App.calc.validate(store.state.form, industries);
    store.set({ errors });
    if (Object.keys(errors).length) {
      App.u.toast('입력값을 확인함');
      setTimeout(() => document.querySelector('.invalid, .err')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 30);
      return;
    }
    if (store.state.lecture) nav.newLecture();   /* 열려 있던 교안은 목록에 남기고, 이 입력으로 새로 시작함 */
    nav.go(2);
  };

  const noIndustry = !industries.length;

  root.append(h('form', { class: 'stack', onsubmit: submit, novalidate: '' },
    h('div', { class: 'panel-head' }, h('div', {}, h('h1', {}, '어떤 강의를 만들까요?'), h('p', {}, '입력한 내용은 요청서(brief.json)가 되어 모든 단계에 전달됨.'))),
    s.lecture ? h('div', { class: 'banner ok', role: 'status' }, h('div', {}, h('b', {}, `열려 있는 교안: ${s.lecture.brief.topic}`),
      '아래에서 "다음"을 누르면 이 입력으로 새 교안을 시작함. 기존 교안은 "이전 교안"에 남고, 이어서 하려면 단계 목록이나 "이전 교안"에서 선택함.')) : null,
    /* 스마트 입력: 하고 싶은 내용을 말하거나 적으면 아래 칸을 자동으로 채움 */
    App.ui.smartInput('lecture', {
      title: '어떤 강의인지 말하거나 적어 주세요',
      desc: '산업군·주제·대상·난이도·회차·시간·날짜·도구를 알아서 아래 칸에 채움. 채운 뒤 직접 고칠 수 있음.',
      placeholder: '예: 숭의여대 1학년 대상으로 융합콘텐츠 활용 강의, 기초 수준, 3회차 회차당 50분, 휴식 10분, 실습은 ChatGPT랑 캔바로',
      onRun: (text, ui) => App.smart.fillLecture(text, ui),
    }),
    noIndustry ? h('div', { class: 'banner bad', role: 'alert' }, h('div', {}, h('b', {}, '산업군 스킬이 없음'), '.claude/skills/ 아래에 SKILL.md가 있는 산업군 폴더가 필요함.')) : null,

    h('section', { class: 'card' },
      h('div', { class: 'section-title' }, h('span', { class: 'num' }, '1'), h('h2', {}, '강의 기본 정보')),
      h('div', { class: 'grid-2' },
        field('산업군', industrySelect, { req: true, key: 'industry' }),
        field('주제', text('topic', '예: 보고서 작성에 생성형 AI 활용하기', refreshPreview), { req: true, key: 'topic' }),
        field('대상', text('audience', '예: 시청 주무관 30명, AI 초급', refreshPreview), { req: true, key: 'audience', span: true, hint: '직무·인원·AI 경험 수준을 함께 적으면 설계가 정확해짐' }),
        field('난이도', levelSeg, { req: true }),
        field('실습 비중', h('div', { class: 'inline' }, ratio, ratioOut), { hint: '학습목표 5% · 정리 15%는 고정, 나머지를 개념과 실습이 나눔' }),
      )),

    h('section', { class: 'card' },
      h('div', { class: 'section-title' }, h('span', { class: 'num' }, '2'), h('h2', {}, '구성과 시간')),
      h('div', { class: 'grid-3' },
        field('구성 단위', unitSelect, { key: 'session_unit', hint: '강의를 나누는 단위(교시 / 회차 / 주차)' }),
        field(`${U} 수`, h('div', { class: 'inline' }, num('sessions', refreshTime), h('span', { class: 'unit' }, U)), { req: true, key: 'sessions' }),
        field(`${U}당 시간`, h('div', { class: 'inline' }, num('session_minutes', refreshTime), h('span', { class: 'unit' }, '분')), { req: true, key: 'session_minutes' }),
        field(`${U} 사이 휴식`, h('div', { class: 'inline' }, num('break_minutes', refreshTime), h('span', { class: 'unit' }, '분')), { key: 'break_minutes' }),
      ),
      h('div', { style: 'margin-top:10px' }, timeNote)),

    h('section', { class: 'card' },
      h('div', { class: 'section-title' }, h('span', { class: 'num' }, '3'), h('h2', {}, '웹뷰 레이아웃'), h('span', { class: 'pill' }, '선택')),
      h('p', { class: 'muted', style: 'margin:4px 0 14px' }, '강의교안 웹뷰의 커리큘럼·아젠다 구성 방식임. 잘 모르겠으면 "자동 추천"을 두면 설계 단계에서 제안함.'),
      layoutOpts),

    h('section', { class: 'card' },
      h('div', { class: 'section-title' }, h('span', { class: 'num' }, '4'), h('h2', {}, '발주처 테마·로고'), h('span', { class: 'pill' }, '선택')),
      h('div', { class: 'client' },
        h('div', { class: 'stack' },
          field('발주처(기관명)', text('client_name', '예: 서울대학교', refreshPreview), { hint: '웹뷰 상단 바와 히어로에 쓰임' }),
          field('발주처 로고 (이미지 파일)', h('div', {}, drop, fileInput)),
          field('또는 로고 URL', h('div', {}, h('input', {
            type: 'url', placeholder: 'https://example.com/logo.png', id: 'f-logo_url', value: f.logo_url || '',
            class: err.logo_url ? 'invalid' : '', 'aria-label': '발주처 로고 URL',
            oninput: e => { store.setField('logo_url', e.target.value); refreshDrop(); refreshPreview(); },
          }), urlNote), { key: 'logo_url', hint: '이미지 주소(PNG·JPG·WEBP·SVG, 1MB 이하). 서버가 내려받아 저장하며, 파일을 올리면 파일이 우선함' }),
          h('div', { class: 'grid-2' }, colorField('theme_primary', '대표색'), colorField('theme_accent', '강조색')),
          field('대표색 추천', swatches),
        ),
        h('div', { class: 'stack' }, h('b', {}, '미리보기'), preview,
          h('span', { class: 'hint' }, '웹뷰의 상단 바·히어로가 이 색과 로고로 만들어짐. 로고는 서버의 output 폴더에만 저장됨.')))),

    h('section', { class: 'card' },
      h('div', { class: 'section-title' }, h('span', { class: 'num' }, '5'), h('h2', {}, '추가 조건'), h('span', { class: 'pill' }, '선택')),
      h('div', { class: 'grid-2' },
        field('강의일 (from ~ to)', h('div', { class: 'inline' },
          h('input', { type: 'date', ...bind('date_from'), id: 'f-date_from', 'aria-label': '강의 시작일' }),
          h('span', { class: 'unit' }, '~'),
          h('input', { type: 'date', ...bind('date_to'), id: 'f-date_to', 'aria-label': '강의 종료일' })),
          { key: 'date_from', hint: '하루 강의면 시작일만 입력함' }),
        err.date_to ? h('span', { class: 'err', role: 'alert' }, err.date_to) : null,
        field('실습 AI 도구', text('tool', '예: ChatGPT, Claude, Codex')),
        field('반드시 포함할 내용', text('must_include', '예: 보안 지침, 환각 점검')),
        field('제외할 내용', text('must_exclude', '예: 코딩, 유료 기능')),
      )),

    h('div', { class: 'actions end' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { nav.resetForm(); } }, '입력 초기화'),
      h('button', { class: 'btn primary', type: 'submit', disabled: noIndustry }, '다음: 요청서 확인 →')),
  ));

  refreshTime(); refreshPreview(); refreshDrop();
};
