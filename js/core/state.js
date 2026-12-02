/* 앱 상태 저장소. set()으로 바꾸면 구독자(렌더 함수)가 다시 그림. */
window.App = window.App || {};
App.store = (function () {
  const KEY = 'lectureAgent.form.v1';
  const LAST = 'lectureAgent.last.v1';

  const safe = fn => { try { return fn(); } catch { return undefined; } };
  const loadForm = () => {
    const saved = safe(() => JSON.parse(localStorage.getItem(KEY) || 'null'));
    return { ...App.OPTIONS.defaults, ...(saved || {}) };
  };

  const state = {
    config: null,      // 서버 /api/config 결과. 서버가 없으면 null
    serverOk: false,   // 작업을 실행할 수 있음(로컬 서버 또는 GitHub 연결)
    ghUser: '',        // GitHub 실행 모드의 사용자 이름
    step: 1,           // 지금 보고 있는 단계(1~7)
    form: loadForm(),  // 1단계 입력값
    logo: null,        // { name, dataUrl }  (용량이 커서 저장하지 않음)
    errors: {},
    lecture: null,     // 서버가 돌려주는 작업 상태
    recent: [],
    counts: null,      // Agent별 작업 수(/api/counts). null이면 아직 모름
    draftNote: '',     // 수정 의견 임시 보관
    busy: false,
  };
  const subs = new Set();

  function set(patch) {
    Object.assign(state, patch);
    if (patch.form) safe(() => localStorage.setItem(KEY, JSON.stringify(state.form)));
    subs.forEach(fn => fn(state));
  }
  /* 입력 중에는 화면을 다시 그리지 않고 값만 저장함 (포커스 유지) */
  const setField = (k, v) => { state.form[k] = v; safe(() => localStorage.setItem(KEY, JSON.stringify(state.form))); };
  const subscribe = fn => { subs.add(fn); return () => subs.delete(fn); };
  const rememberLecture = id => safe(() => (id ? localStorage.setItem(LAST, id) : localStorage.removeItem(LAST)));
  const lastLecture = () => safe(() => localStorage.getItem(LAST));

  return { state, set, setField, subscribe, rememberLecture, lastLecture };
})();
