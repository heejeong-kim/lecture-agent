/* 서버 통신. 로컬 서버(server/server.py)가 있으면 그쪽을, 없고 GitHub가 연결돼 있으면 GitHub 실행 모드(App.gh)를 씀.
   mode: 'local' | 'github' | '' (main.js가 시작할 때 정함) */
window.App = window.App || {};
App.api = (function () {
  const enc = encodeURIComponent;
  const G = () => App.api.mode === 'github';
  const GH = () => App.gh.lecture;

  async function req(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: method === 'POST' ? { 'Content-Type': 'application/json', 'X-Lecture-App': '1' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = {};
    try { data = await res.json(); } catch { /* 본문이 JSON이 아닐 수 있음 */ }
    if (!res.ok) throw new Error(data.error || `요청 실패 (${res.status})`);
    return data;
  }

  let es = null;
  function watch(id, onUpdate) {
    unwatch();
    if (G()) return GH().watch(id, onUpdate);
    es = new EventSource(`/api/lectures/${enc(id)}/events`);
    es.onmessage = e => { try { onUpdate(JSON.parse(e.data)); } catch { /* 무시 */ } };
  }
  function unwatch() { if (es) { es.close(); es = null; } if (App.gh) GH().unwatch(); }

  /* 슬라이드 미리보기용 주소(로컬). 앱과 다른 호스트명(localhost ↔ 127.0.0.1)으로 불러 출처를 분리함 */
  function frameUrl(dir, name) {
    const other = location.hostname === 'localhost' ? '127.0.0.1' : 'localhost';
    return `${location.protocol}//${other}:${location.port}/output/${enc(dir)}/${enc(name)}`;
  }

  return {
    mode: '',
    localAvailable: () => location.protocol !== 'file:',
    localConfig: () => req('GET', '/api/config'),
    config: () => (G() ? GH().config() : req('GET', '/api/config')),
    recent: () => (G() ? GH().recent() : req('GET', '/api/lectures')),
    counts: () => (G() ? GH().counts() : req('GET', '/api/counts')),
    get: id => (G() ? GH().get(id) : req('GET', `/api/lectures/${enc(id)}`)),
    create: payload => (G() ? GH().create(payload) : req('POST', '/api/lectures', payload)),
    act: (id, action, body) => (G() ? GH().act(id, action, body) : req('POST', `/api/lectures/${enc(id)}/${action}`, body || {})),
    guide: id => (G() ? GH().guide(id) : req('GET', `/api/guides/${enc(id)}`)),
    file: (id, name) => (G() ? GH().file(id, name) : req('GET', `/api/lectures/${enc(id)}/file/${enc(name)}`)),
    outputUrl: (dir, name, download) => `/output/${enc(dir)}/${enc(name)}${download ? '?download=1' : ''}`,
    assetUrl: (dir, name) => (G() ? GH().assetUrl(dir, name) : `/output/${enc(dir)}/assets/${enc(name)}`),
    frameUrl,
    /* 웹뷰(index.html) 미리보기 틀 / 새 탭 열기 / 인쇄(PDF) */
    htmlFrame: (lec, name, height) => (G() ? GH().frame(lec, name, height) : App.ui.pageFrame(frameUrl(lec.dir, name) + `?v=${Math.floor(Date.now() / 60000)}`, height)),
    openHtml(lec, name, print) {
      if (G()) return GH().open(lec, name, print);
      window.open(frameUrl(lec.dir, name) + (print ? '?print=1' : ''), '_blank', 'noopener');
    },
    watch, unwatch,
  };
})();
