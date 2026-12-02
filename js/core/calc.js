/* 시간표 계산. server/server.py의 timetable()과 같은 규칙임(학습목표 5 / 개념 / 실습 / 정리 15, 사이 휴식). */
window.App = window.App || {};
App.calc = (function () {
  function timetable(f) {
    const sessions = +f.sessions, minutes = +f.session_minutes, brk = +f.break_minutes, practice = +f.practice_ratio;
    const teaching = sessions * minutes;
    const breaks = Math.max(sessions - 1, 0) * brk;
    const ratio = { '학습목표': 5, '개념': 100 - 5 - 15 - practice, '실습': practice, '정리': 15 };
    const mins = {};
    for (const [k, v] of Object.entries(ratio)) mins[k] = Math.round(teaching * v / 100);
    return { teaching, breaks, total: teaching + breaks, ratio, mins };
  }

  /* 구성 단위 이름: 교시 / 회차 / 주차 */
  const unit = f => (f && f.session_unit) || '교시';
  const isHex = v => /^#[0-9A-Fa-f]{6}$/.test(v || '');

  /* 입력 검증. 오류는 {필드: 메시지}로 돌려줌 */
  function validate(f, industries) {
    const e = {};
    if (!industries.includes(f.industry)) e.industry = '산업군을 선택함';
    if (!/^[0-9A-Za-z가-힣 _\-.,·]{2,60}$/.test((f.topic || '').trim())) e.topic = '2~60자, 한글·영문·숫자·공백·_-.,만 사용함';
    if ((f.audience || '').trim().length < 2) e.audience = '대상을 2자 이상 입력함';
    const range = (k, lo, hi, label) => { const n = +f[k]; if (!Number.isInteger(n) || n < lo || n > hi) e[k] = `${label}은(는) ${lo}~${hi} 사이로 입력함`; };
    const u = unit(f);
    if (!App.OPTIONS.units.includes(u)) e.session_unit = '교시·회차·주차 중 하나를 선택함';
    range('sessions', 1, 16, `${u} 수`);
    range('session_minutes', 30, 240, `${u}당 시간`);
    range('break_minutes', 0, 30, '휴식');
    if (f.date_from && !/^\d{4}-\d{2}-\d{2}$/.test(f.date_from)) e.date_from = 'YYYY-MM-DD 형식임';
    if (f.date_to && !/^\d{4}-\d{2}-\d{2}$/.test(f.date_to)) e.date_to = 'YYYY-MM-DD 형식임';
    if (f.date_to && !f.date_from) e.date_from = '종료일을 쓰려면 시작일도 입력함';
    if (f.date_from && f.date_to && f.date_to < f.date_from) e.date_to = '종료일은 시작일 이후로 입력함';
    if (f.logo_url && !/^https?:\/\/[^\s]+$/i.test(f.logo_url.trim())) e.logo_url = 'http:// 또는 https:// 로 시작하는 주소임';
    if (f.theme_primary && !isHex(f.theme_primary)) e.theme_primary = '#RRGGBB 형식임';
    if (f.theme_accent && !isHex(f.theme_accent)) e.theme_accent = '#RRGGBB 형식임';
    return e;
  }

  const fmtMin = m => { const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h}시간 ${r}분` : `${h}시간`) : `${r}분`; };

  /* 로고 표시 주소: 올린 파일이 우선이고, 없으면 올바른 형식의 URL */
  const logoSrc = s => (s.logo ? s.logo.dataUrl : (/^https?:\/\/[^\s]+$/i.test((s.form.logo_url || '').trim()) ? s.form.logo_url.trim() : ''));

  /* 강의일 표시: 시작만 있으면 하루, 둘 다 있으면 시작 ~ 종료 */
  const fmtDates = f => (f.date_from ? (f.date_to && f.date_to !== f.date_from ? `${f.date_from} ~ ${f.date_to}` : f.date_from) : '');

  return { timetable, validate, fmtMin, isHex, logoSrc, fmtDates, unit };
})();
