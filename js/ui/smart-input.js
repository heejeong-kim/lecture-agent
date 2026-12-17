/* 스마트 입력 상자: 텍스트 입력 + 음성 입력(마이크) + 자동 채우기.
   같은 key로 다시 부르면 같은 DOM을 돌려줘서, 화면을 다시 그려도 적던 내용·녹음 상태가 유지됨.
   opts = { title, desc, button, placeholder, onRun(text, ui) }  ui = { busy(msg), result(filled, missing, source, warn) } */
window.App = window.App || {};
App.ui = App.ui || {};

App.ui.smartInput = (function () {
  const cache = {};
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recKey = '';   /* 음성 인식은 화면 전체에서 하나만 씀 */

  const micIcon = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z"/></svg>';
  const stopIcon = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';

  function build(key) {
    const { h } = App.u;
    const S = { key, opts: {}, running: false };
    const area = h('textarea', { id: `smart-${key}`, rows: '3', 'aria-label': '하고 싶은 내용' });
    const interim = h('span', { class: 'smart-interim', 'aria-hidden': 'true' });
    const mic = h('button', { class: 'smart-mic', type: 'button', title: SR ? '음성으로 입력 (다시 누르면 멈추고 자동 채우기)' : '이 브라우저는 음성 입력을 지원하지 않음(Chrome·Edge·Safari 사용)', disabled: !SR, 'aria-pressed': 'false' });
    mic.innerHTML = micIcon;
    const run = h('button', { class: 'btn primary smart-run', type: 'button' });
    const status = h('div', { class: 'smart-status', role: 'status', 'aria-live': 'polite' });
    const chips = h('div', { class: 'smart-chips' });
    const title = h('h2', {}), desc = h('p', { class: 'muted' });

    const node = h('section', { class: 'card smart', 'data-smart': key },
      h('div', { class: 'smart-head' }, h('span', { class: 'smart-badge', 'aria-hidden': 'true' }, 'AI'), h('div', {}, title, desc)),
      h('div', { class: 'smart-box' },
        h('div', { class: 'smart-field' }, area, interim),
        h('div', { class: 'smart-tools' }, mic, run)),
      h('div', { class: 'smart-foot' }, status, h('span', { class: 'smart-kbd' }, '⌘/Ctrl + Enter')),
      chips);

    /* 결과 표시 */
    const ui = {
      busy(msg) { node.classList.add('is-busy'); status.textContent = msg; run.disabled = true; },
      result(filled, missing, source, warn) {
        node.classList.remove('is-busy'); run.disabled = false;
        chips.replaceChildren(...filled.map(f => h('span', { class: 'smart-chip' }, h('b', {}, f.label), f.value.length > 40 ? f.value.slice(0, 40) + '…' : f.value)));
        const parts = [];
        if (filled.length) parts.push(`${filled.length}개 항목을 채움${source === 'ai' ? ' (AI 정리)' : ''}`);
        else parts.push('채울 수 있는 내용을 찾지 못함');
        if (missing && missing.length) parts.push(`비어 있음: ${missing.join(', ')}`);
        if (warn) parts.push(warn);
        status.textContent = parts.join(' · ');
        status.classList.toggle('warn', !!(warn || (missing && missing.length)));
      },
    };

    async function go() {
      const text = area.value.trim();
      if (!text) { area.focus(); status.textContent = '하고 싶은 내용을 적거나 마이크를 눌러 말함'; return; }
      if (S.running) return;
      S.running = true;
      try { await S.opts.onRun(text, ui); }
      catch (e) { ui.result([], [], 'rule', e.message); }
      finally { S.running = false; node.classList.remove('is-busy'); run.disabled = false; }
    }
    run.addEventListener('click', go);
    area.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); go(); } });

    /* ---- 음성 입력 ---- */
    let listening = false, base = '';
    const setMic = on => {
      listening = on;
      mic.classList.toggle('on', on); mic.setAttribute('aria-pressed', String(on));
      mic.innerHTML = on ? stopIcon : micIcon;
      node.classList.toggle('is-listening', on);
      if (!on) interim.textContent = '';
    };
    function start() {
      if (rec && recKey !== key) { try { rec.abort(); } catch { /* 무시 */ } }
      rec = new SR(); recKey = key;
      rec.lang = 'ko-KR'; rec.continuous = true; rec.interimResults = true;
      base = area.value.trim();
      rec.onresult = e => {
        let fin = '', mid = '';
        for (let i = 0; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) fin += t; else mid += t;
        }
        area.value = [base, fin.trim()].filter(Boolean).join(' ');
        interim.textContent = mid;
      };
      rec.onerror = e => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') status.textContent = '마이크 권한이 꺼져 있음. 주소창 왼쪽 자물쇠에서 마이크를 허용함';
        else if (e.error === 'network') status.textContent = '음성 인식 서버에 연결하지 못함(인터넷 연결 확인)';
        else if (e.error !== 'no-speech' && e.error !== 'aborted') status.textContent = `음성 인식 오류: ${e.error}`;
      };
      rec.onend = () => {
        /* 말이 잠깐 끊겨 브라우저가 멈춘 경우엔 다시 이어 듣고, 사용자가 멈춘 경우엔 자동 채우기 실행 */
        if (listening && S.keep) { base = area.value.trim(); try { rec.start(); return; } catch { /* 아래로 */ } }
        setMic(false);
        if (S.autorun && area.value.trim()) go();
      };
      S.keep = true; S.autorun = true;
      try { rec.start(); setMic(true); status.textContent = '듣는 중… 말을 마치면 마이크를 다시 누름'; status.classList.remove('warn'); }
      catch (e) { status.textContent = '음성 입력을 시작하지 못함: ' + e.message; }
    }
    function stop() { S.keep = false; try { rec && rec.stop(); } catch { setMic(false); } }
    mic.addEventListener('click', () => (listening ? stop() : start()));

    S.node = node; S.area = area; S.go = go; S.title = title; S.desc = desc; S.run = run; S.stopMic = () => { S.autorun = false; stop(); };
    return S;
  }

  return function smartInput(key, opts) {
    const S = cache[key] || (cache[key] = build(key));
    S.opts = opts;
    S.title.textContent = opts.title || '하고 싶은 내용을 말하거나 적어 주세요';
    S.desc.textContent = opts.desc || '아래 입력 칸을 알아서 채움. 채운 뒤 직접 고칠 수 있음.';
    S.run.textContent = opts.button || '자동 채우기';
    S.area.placeholder = opts.placeholder || '';
    /* Agent 목록에서 넘어온 내용이 있으면 넣고 바로 채움 */
    const pending = App.smart.takePending(key);
    if (pending) { S.area.value = pending; setTimeout(S.go, 60); }
    return S.node;
  };
})();
