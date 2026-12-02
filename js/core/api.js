/* 서버 통신. POST에는 X-Lecture-App 헤더를 붙이고, 진행 상황은 SSE로 받음. */
window.App = window.App || {};
App.api = (function () {
  const enc = encodeURIComponent;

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
    es = new EventSource(`/api/lectures/${enc(id)}/events`);
    es.onmessage = e => { try { onUpdate(JSON.parse(e.data)); } catch { /* 무시 */ } };
  }
  function unwatch() { if (es) { es.close(); es = null; } }

  return {
    available: () => location.protocol !== 'file:',
    config: () => req('GET', '/api/config'),
    recent: () => req('GET', '/api/lectures'),
    counts: () => req('GET', '/api/counts'),
    get: id => req('GET', `/api/lectures/${enc(id)}`),
    create: payload => req('POST', '/api/lectures', payload),
    act: (id, action, body) => req('POST', `/api/lectures/${enc(id)}/${action}`, body || {}),
    guide: id => req('GET', `/api/guides/${enc(id)}`),
    file: (id, name) => req('GET', `/api/lectures/${enc(id)}/file/${enc(name)}`),
    outputUrl: (dir, name, download) => `/output/${enc(dir)}/${enc(name)}${download ? '?download=1' : ''}`,
    assetUrl: (dir, name) => `/output/${enc(dir)}/assets/${enc(name)}`,
    /* 슬라이드 미리보기용 주소. 앱과 다른 호스트명(localhost ↔ 127.0.0.1)으로 불러 출처를 분리함.
       그래야 슬라이드 스크립트가 앱 화면·API에 접근하지 못함 */
    frameUrl(dir, name) {
      const other = location.hostname === 'localhost' ? '127.0.0.1' : 'localhost';
      return `${location.protocol}//${other}:${location.port}/output/${enc(dir)}/${enc(name)}`;
    },
    watch, unwatch,
  };
})();
