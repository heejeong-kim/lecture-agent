/* 프로토타입 Agent의 첫 화면. Lecture Agent의 기본정보 입력과 같은 골격(좌측 단계 바 + 우측 입력 카드)이고,
   색·모서리·글꼴 같은 디자인은 css/themes.css 가 body[data-agent]로 바꿈. 입력은 저장·전송하지 않음. */
window.App = window.App || {};
App.ui = App.ui || {};

/* 입력 폼만 만듦. opts.onSubmit(values, form) 이 있으면 실제 요청으로 쓰고, 없으면 시안 안내만 띄움 */
App.ui.protoForm = function (id, opts = {}) {
  const { h } = App.u;
  const def = App.PROTOS[id];
  const agent = App.AGENTS.find(a => a.id === id);

  /* 우측: 입력 카드 */
  const input = f => {
    const id0 = `p-${f.k}`;
    if (f.type === 'textarea') return h('textarea', { id: id0, placeholder: f.ph || '' });
    if (f.type === 'select') return h('select', { id: id0 }, f.opts.map(o => h('option', { value: o }, o)));
    if (f.type === 'date') return h('input', { id: id0, type: 'date' });
    if (f.type === 'url' || f.type === 'password') return h('input', { id: id0, type: f.type, placeholder: f.ph || '', autocomplete: f.type === 'password' ? 'new-password' : null });
    if (f.type === 'range') {
      const out = h('b', {}, `${f.def}${f.unit || ''}`);
      return h('div', {}, h('input', { id: id0, type: 'range', min: f.min, max: f.max, step: f.step, value: f.def, oninput: e => { out.textContent = e.target.value + (f.unit || ''); } }),
        h('div', { class: 'hint' }, '선택한 값: ', out));
    }
    if (f.type === 'seg' || f.type === 'multi') {
      const multi = f.type === 'multi';
      return h('div', { class: 'seg', role: multi ? 'group' : 'radiogroup', 'aria-label': f.label }, f.opts.map(o => h('label', {},
        h('input', { type: multi ? 'checkbox' : 'radio', name: `p-${f.k}`, value: o, checked: multi ? (f.def || []).includes(o) : f.def === o }),
        h('span', {}, o))));
    }
    return h('input', { id: id0, type: 'text', placeholder: f.ph || '' });
  };
  const field = f => h('div', { class: `field ${f.span ? 'span-2' : ''}` },
    h('label', { for: f.type === 'seg' || f.type === 'multi' ? null : `p-${f.k}` }, f.label, f.req ? h('span', { class: 'req', 'aria-hidden': 'true' }, '*') : null),
    input(f), f.hint ? h('span', { class: 'hint' }, f.hint) : null);

  const submit = e => {
    e.preventDefault();
    if (opts.onSubmit) opts.onSubmit(App.ui.protoValues(id, form), form);
    else App.u.toast('시안임. 다음 단계는 아직 연결되지 않음');
  };
  const form = h('form', { class: 'stack', novalidate: '', onsubmit: submit },
    h('div', { class: 'panel-head' }, h('div', {}, h('h1', {}, def.title), h('p', {}, def.lead))),
    opts.banner || h('div', { class: 'banner' }, h('div', {}, h('b', {}, agent.name), '첫 화면만 만든 시안임. 입력한 내용은 저장되거나 전송되지 않음.')),
    /* 스마트 입력: 하고 싶은 내용을 말하거나 적으면 아래 칸을 자동으로 채움 */
    App.ui.smartInput(id, {
      title: '하고 싶은 내용을 말하거나 적어 주세요',
      desc: `${agent.name} 입력 칸을 알아서 채움. 채운 뒤 직접 고칠 수 있음.`,
      placeholder: def.smartPh || `예: ${def.lead}`,
      onRun: (text, ui) => App.smart.fillProto(id, form, text, ui),
    }),
    ...def.sections.map((s, i) => h('section', { class: 'card', 'data-when': s.when ? s.when.join('=') : null },
      h('div', { class: 'section-title' }, h('span', { class: 'num' }, i + 1), h('h2', {}, s.title), s.optional ? h('span', { class: 'pill' }, '선택') : null),
      h('div', { class: 'grid-2' }, s.fields.map(field)))),
    h('div', { class: 'actions end' },
      h('button', { class: 'btn ghost', type: 'reset' }, '입력 초기화'),
      h('button', { class: 'btn primary', type: 'submit' }, def.cta)));

  /* 조건부 섹션(when): 선택한 seg 값에 맞는 섹션만 보이고, 보이는 섹션 번호를 다시 매김 */
  const sync = () => {
    let n = 0;
    form.querySelectorAll('section.card:not(.smart)').forEach(sec => {
      const w = sec.dataset.when;
      if (w) { const [k, v] = w.split('='); const c = form.querySelector(`input[name="p-${k}"]:checked`); sec.hidden = !(c && c.value === v); }
      if (!sec.hidden) sec.querySelector('.num').textContent = ++n;
    });
  };
  form.addEventListener('change', sync);
  form.addEventListener('reset', () => setTimeout(sync));
  sync();
  return form;
};

/* 폼 값 모으기: seg → 선택값, multi → 선택값 배열, 그 밖 → 입력값. 숨겨진 섹션 값도 그대로 모음(서버가 방식에 맞는 값만 씀) */
App.ui.protoValues = function (id, form) {
  const out = {};
  App.PROTOS[id].sections.forEach(sec => sec.fields.forEach(f => {
    if (f.type === 'seg') { const c = form.querySelector(`input[name="p-${f.k}"]:checked`); out[f.k] = c ? c.value : ''; }
    else if (f.type === 'multi') out[f.k] = [...form.querySelectorAll(`input[name="p-${f.k}"]:checked`)].map(x => x.value);
    else { const el = form.querySelector(`#p-${f.k}`); out[f.k] = el ? el.value : ''; }
  }));
  return out;
};

/* 시안 Agent 첫 화면: 좌측 단계 바 + 우측 입력 폼 */
App.ui.proto = function (id) {
  const { h } = App.u;
  const def = App.PROTOS[id];
  /* 좌측: 단계 바(1단계만 열림) + 프로토타입 안내 */
  const stepper = h('ol', { class: 'stepper', 'aria-label': '진행 단계' }, def.steps.map(([name, desc], i) => h('li', {},
    h('button', { class: `step ${i === 0 ? 'current' : ''}`, type: 'button', disabled: i > 0, 'aria-current': i === 0 ? 'step' : null },
      h('span', { class: 'badge' }, i + 1),
      h('span', {}, h('b', {}, name), h('small', {}, desc)),
      h('span', { class: 'tag' }, i === 0 ? '입력 중' : '')))));
  const side = h('aside', { class: 'side', 'aria-label': '진행 단계' }, stepper,
    h('section', { class: 'card flat recent' }, h('h3', {}, '이전 작업'), h('p', { class: 'muted', style: 'font-size:14px;margin-top:6px' }, '아직 작업이 없음. 첫 화면 시안이라 저장되지 않음.')));

  return h('div', { class: 'shell' }, side, h('main', { class: 'main' }, App.ui.protoForm(id)));
};
