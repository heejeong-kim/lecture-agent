/* GitHub 실행 모드: 로컬 서버 없이 웹 화면이 GitHub API로 작업을 등록하고 진행 상황·결과를 읽어 옴.
   - 강의교안: 요청서 이슈(라벨 강의교안) → .github/workflows/lecture.yml 이 단계마다 lecture/issue-{번호} 브랜치에 push
   - JTOCOM: 요청서 이슈(라벨 JTOCOM) → .github/workflows/jtocom.yml 이 JTOCOM 저장소에 작업 브랜치·PR을 만듦.
     승인(머지)과 링크 점검은 이 모듈이 처리함
   진행 상황은 이슈 댓글의 <!-- lecture-agent:… --> / <!-- jtocom-agent:… --> 표식과 Actions 단계 상태로 계산함.
   토큰은 이 브라우저(localStorage)에만 저장하고, 미리보기 페이지는 앱과 분리된 sandbox 틀에서 열어 토큰에 접근하지 못하게 함. */
window.App = window.App || {};
App.gh = (function () {
  const KEY = 'lectureAgent.ghToken.v1';
  const API = 'https://api.github.com';
  const enc = encodeURIComponent;
  const safe = fn => { try { return fn(); } catch { return undefined; } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const O = () => App.OPTIONS;
  const repo = () => O().githubRepo;
  const jtRepo = () => O().jtocomRepo;
  const jtSite = () => O().jtocomSite;

  /* ---------- 토큰·요청 ---------- */
  const token = () => safe(() => localStorage.getItem(KEY)) || '';
  const setToken = t => safe(() => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY)));

  async function api(method, path, body) {
    const res = await fetch(path.startsWith('http') ? path : API + path, {
      method, cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token()}`, 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 204) return {};
    let data = {};
    try { data = await res.json(); } catch { /* 본문 없음 */ }
    if (!res.ok) {
      const msg = res.status === 401 ? 'GitHub 토큰이 올바르지 않거나 만료됨. 토큰을 다시 연결함'
        : res.status === 403 && /rate limit/i.test(data.message || '') ? 'GitHub API 사용 한도를 넘음. 잠시 뒤 다시 시도함'
        : res.status === 403 || res.status === 404 ? `GitHub 권한이 부족하거나 대상을 찾지 못함 (${data.message || res.status})`
        : `GitHub 요청 실패 (${res.status}${data.message ? ' · ' + data.message : ''})`;
      const e = new Error(msg); e.status = res.status; throw e;
    }
    return data;
  }
  const seg = p => String(p).split('/').map(enc).join('/');
  const decode = b64 => new TextDecoder().decode(Uint8Array.from(atob(String(b64).replace(/\s/g, '')), c => c.charCodeAt(0)));

  async function readFile(r, path, ref) {
    try { return decode((await api('GET', `/repos/${r}/contents/${seg(path)}?ref=${enc(ref)}`)).content || ''); }
    catch (e) { if (e.status === 404) return null; throw e; }
  }
  async function branchSha(r, br) {
    try { return (await api('GET', `/repos/${r}/branches/${seg(br)}`)).commit.sha; }
    catch (e) { if (e.status === 404) return ''; throw e; }
  }
  const defaults = {};
  async function defaultBranch(r) {
    if (!defaults[r]) defaults[r] = (await api('GET', `/repos/${r}`)).default_branch || 'main';
    return defaults[r];
  }
  const comments = (r, n) => api('GET', `/repos/${r}/issues/${n}/comments?per_page=100`);
  const comment = (r, n, body) => api('POST', `/repos/${r}/issues/${n}/comments`, { body });
  const dispatch = async (file, inputs) => api('POST', `/repos/${repo()}/actions/workflows/${file}/dispatches`, { ref: await defaultBranch(repo()), inputs });

  /* 연결 확인: 토큰으로 저장소를 읽을 수 있는지 봄 */
  async function verify(t) {
    const old = token(); setToken(t);
    try {
      const [user] = await Promise.all([api('GET', '/user'), api('GET', `/repos/${repo()}`)]);
      return user.login;
    } catch (e) { setToken(old); throw e; }
  }

  /* ---------- 표식·실행 상태 ---------- */
  /* <!-- ns:start run=1 dir=x --> → { kind:'start', attrs:{run:'1',dir:'x'} } / <!-- ns:stage=prepare --> → kind 'stage', attrs.stage */
  function markers(list, ns) {
    const re = new RegExp(`<!--\\s*${ns}:([^>]*?)\\s*-->`);
    return (list || []).map(c => {
      const m = (c.body || '').match(re);
      if (!m) return null;
      const tokens = m[1].trim().split(/\s+/);
      const attrs = {};
      tokens.forEach(t => { const i = t.indexOf('='); if (i > 0) attrs[t.slice(0, i)] = t.slice(i + 1); });
      return { kind: tokens[0].split('=')[0], attrs, at: c.created_at, text: c.body.replace(re, '').trim(), user: c.user && c.user.login };
    }).filter(Boolean);
  }
  const lastOf = (list, fn) => [...list].reverse().find(fn);
  async function runInfo(r, id) {
    if (!id) return { run: null, job: null };
    const [run, jobs] = await Promise.all([api('GET', `/repos/${r}/actions/runs/${id}`), api('GET', `/repos/${r}/actions/runs/${id}/jobs`)]);
    return { run, job: (jobs.jobs || [])[0] || null };
  }
  /* 단계 번호(2~6)로 시작하는 Actions 단계. 같은 번호가 여럿이면 건너뛰지 않은 것을 씀 */
  function stepFor(job, n) {
    const c = ((job && job.steps) || []).filter(s => s.name.startsWith(`${n} `));
    return c.find(s => s.conclusion !== 'skipped') || c[0] || null;
  }
  function stepState(step) {
    if (!step) return 'none';
    if (step.status === 'completed') return { success: 'done', skipped: 'skipped', cancelled: 'cancelled' }[step.conclusion] || 'error';
    return step.status === 'in_progress' ? 'working' : 'queued';
  }
  const mins = (a, b) => Math.max(0, Math.round(((b ? new Date(b) : new Date()) - new Date(a)) / 60000));
  const ts = d => (d ? new Date(d).getTime() / 1000 : null);
  const tidy = t => String(t || '').replace(/^[❌⚠️✅🚀\s]+/u, '').trim();

  /* ---------- 미리보기(sandbox 틀) ---------- */
  const SANDBOX = 'allow-scripts allow-popups allow-popups-to-escape-sandbox allow-modals allow-forms';
  const cdn = (r, sha, dir) => `https://cdn.jsdelivr.net/gh/${r}@${sha}/${dir ? seg(dir) + '/' : ''}`;
  function inject(html, base, print) {
    const add = `<base href="${base}">` + (print
      ? '<script>addEventListener("load",function(){(document.fonts?document.fonts.ready:Promise.resolve()).then(function(){setTimeout(function(){print()},500)})})<\/script>' : '');
    return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + add) : add + html;
  }
  const notice = t => `<p style="font-family:sans-serif;padding:24px;color:#555">${App.u.esc(t)}</p>`;
  /* load: async () => ({ html, base, title }) */
  function frame(load, height) {
    const { h } = App.u;
    const iframe = h('iframe', { title: '웹뷰 미리보기', sandbox: SANDBOX, style: `height:${height || 760}px` });
    iframe.srcdoc = notice('불러오는 중…');
    load().then(x => { iframe.srcdoc = x.html == null ? notice('아직 파일이 없음') : inject(x.html, x.base); })
      .catch(e => { iframe.srcdoc = notice(e.message); });
    return h('div', { class: 'page-frame' }, iframe);
  }
  function openTab(load, print) {
    const w = window.open('', '_blank');
    if (!w) return App.u.toast('팝업이 차단됨. 브라우저에서 이 사이트의 팝업을 허용함');
    w.opener = null;
    w.document.write(notice('불러오는 중…'));
    load().then(x => {
      if (x.html == null) { w.document.body.innerHTML = notice('아직 파일이 없음'); return; }
      const doc = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${App.u.esc(x.title || '미리보기')}</title>`
        + '<style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style></head>'
        + `<body><iframe sandbox="${SANDBOX}" srcdoc="${App.u.esc(inject(x.html, x.base, print))}"></iframe></body></html>`;
      w.location.replace(URL.createObjectURL(new Blob([doc], { type: 'text/html' })));
    }).catch(e => { w.document.body.innerHTML = notice(e.message); });
  }

  /* ================= 강의교안 ================= */
  const L_STAGES = [
    { id: 'agenda', step: 2, name: '아젠다 확인', role: '아젠다 정리자', file: 'agenda.md' },
    { id: 'research', step: 3, name: '자료 조사', role: '리서처', file: 'research.md' },
    { id: 'design', step: 4, name: '설계', role: '강의 설계자', file: 'plan.md' },
    { id: 'web', step: 5, name: '웹뷰 제작', role: '웹뷰 제작자', file: 'index.html' },
    { id: 'review', step: 6, name: '검수', role: '검수 담당자', file: 'review.md' },
  ];
  const GUIDES = { agenda: '2-agenda.md', research: '3-research.md', design: '4-design.md', web: '5-web.md', review: '6-review.md' };
  /* 이슈 폼(.github/ISSUE_TEMPLATE/lecture.yml)의 질문 제목과 같은 순서·이름 */
  const FIELDS = [['산업군', 'industry'], ['강의 주제', 'topic'], ['교육 대상', 'audience'], ['난이도', 'level'], ['구성 단위', 'session_unit'],
    ['회차 수', 'sessions'], ['회차당 시간(분)', 'session_minutes'], ['휴식 시간(분)', 'break_minutes'], ['실습 비중(%)', 'practice_ratio'],
    ['커리큘럼 레이아웃', 'curriculum_type'], ['사용 도구', 'tool'], ['반드시 포함할 내용', 'must_include'], ['제외할 내용', 'must_exclude'],
    ['강의 시작일', 'date_from'], ['강의 종료일', 'date_to'], ['발주처(기관명)', 'client_name'], ['대표색', 'theme_primary'], ['강조색', 'theme_accent'],
    ['로고 이미지 URL', 'logo_url']];

  function issueBody(f) {
    const v = { ...f, industry: `${f.industry} · ${O().industryLabels[f.industry] || f.industry}`, session_unit: App.calc.unit(f),
      curriculum_type: (f.curriculum_type || 'auto') === 'auto' ? 'auto · 자동 추천' : f.curriculum_type };
    return FIELDS.map(([t, k]) => `### ${t}\n\n${String(v[k] == null ? '' : v[k]).trim() || '_No response_'}`).join('\n\n');
  }
  function briefFromIssue(body) {
    const d = {};
    String(body || '').split(/^###\s+/m).slice(1).forEach(block => {
      const i = block.indexOf('\n');
      const f = FIELDS.find(([t]) => t === block.slice(0, i).trim());
      if (f) { const v = block.slice(i + 1).trim(); d[f[1]] = v === '_No response_' ? '' : v; }
    });
    ['industry', 'curriculum_type'].forEach(k => { if (d[k]) d[k] = d[k].split(' · ')[0]; });
    const t = App.calc.timetable({ sessions: d.sessions || 1, session_minutes: d.session_minutes || 50, break_minutes: d.break_minutes || 0, practice_ratio: d.practice_ratio || 50 });
    return { ...d, sessions: +d.sessions || 1, session_minutes: +d.session_minutes || 50,
      client: { name: d.client_name || '', theme_primary: d.theme_primary || '', theme_accent: d.theme_accent || '', logo: '' },
      timetable: { total_minutes: t.total, teaching_minutes: t.teaching, break_minutes_total: t.breaks, minutes: t.mins } };
  }

  const lCache = new Map();      // id → 마지막으로 계산한 교안
  const lPending = new Map();    // id → 다시 시도·수정 요청을 보낸 시각(실행이 잡히기 전까지 '진행 중'으로 보여 줌)
  const issueNo = id => { const m = String(id).match(/^gh-(\d+)$/); if (!m) throw new Error('GitHub 작업이 아님'); return +m[1]; };

  async function buildLecture(n) {
    const r = repo();
    const [issue, list, def] = await Promise.all([api('GET', `/repos/${r}/issues/${n}`), comments(r, n), defaultBranch(r)]);
    const id = `gh-${n}`;
    const mk = markers(list, 'lecture-agent');
    const start = lastOf(mk, m => m.kind === 'start');
    const after = m => !start || m.at >= start.at;
    const done = lastOf(mk, m => m.kind === 'done' && after(m));
    const err = lastOf(mk, m => m.kind === 'error' && after(m));
    const pend = lPending.get(id);
    const waiting = pend && pend.kind === 'retry' && (!start || new Date(start.at).getTime() < pend.at) && Date.now() - pend.at < 5 * 60000;
    const { run, job } = waiting ? { run: null, job: null } : await runInfo(r, (start && start.attrs.run) || (err && err.attrs.run));

    const stages = L_STAGES.map(m => ({ ...m, status: 'idle', log: [], started: null, ended: null, error: '' }));
    stages.forEach((st, i) => {
      const step = stepFor(job, i + 2), s = stepState(step);
      st.status = { done: 'approved', working: 'working', error: 'error', cancelled: 'cancelled' }[s] || 'idle';
      if (step && step.started_at) st.started = ts(step.started_at);
      if (step && step.completed_at && s !== 'working') st.ended = ts(step.completed_at);
      if (s === 'working') st.log = [`GitHub Actions에서 실행 중 · ${mins(step.started_at)}분 경과`];
      if (s === 'done') st.log = [`완료 · ${mins(step.started_at, step.completed_at)}분 걸림`];
    });
    const runActive = !!run && run.status !== 'completed';
    const first = stages.findIndex(s => s.status !== 'approved');
    if (waiting || (!start && !err)) {
      stages.forEach(s => Object.assign(s, { status: 'idle', log: [] }));
      Object.assign(stages[0], { status: 'working', log: [waiting ? '다시 실행을 요청함' : '요청서를 GitHub에 등록함', 'GitHub Actions 시작을 기다리는 중 (보통 10~60초)'] });
    } else if (!start && err) {
      Object.assign(stages[0], { status: 'error', error: tidy(err.text) });
    } else if (first >= 0) {
      const st = stages[first];
      if (runActive && st.status === 'idle') Object.assign(st, { status: 'working', log: ['이전 단계 결과를 저장하고 다음 단계를 준비하는 중'] });
      if (run && !runActive && run.conclusion !== 'success' && st.status !== 'error' && st.status !== 'cancelled') st.status = run.conclusion === 'cancelled' ? 'cancelled' : 'error';
      if (st.status === 'error' || st.status === 'cancelled') st.error = (err && tidy(err.text)) || (st.status === 'cancelled' ? '실행을 취소함' : `실행이 끝나지 않음 (${run ? run.conclusion : '알 수 없음'})`);
    }
    if (run) stages.forEach(s => { if (s.status === 'working' || s.status === 'error') s.log.push(`실행 로그: ${run.html_url}`); });
    const reached = stages.map((s, i) => (s.status !== 'idle' ? i : -1));
    const index = Math.max(0, ...reached);
    const finished = !!done && stages.every(s => s.status === 'approved');

    let pr = done ? +done.attrs.pr || 0 : 0, merged = false, prUrl = '';
    if (pr) { const p = await api('GET', `/repos/${r}/pulls/${pr}`); merged = !!p.merged; prUrl = p.html_url; }
    const dir = start ? start.attrs.dir : '';
    let ref = merged ? def : (start ? start.attrs.branch : def), sha = '';
    if (dir) { sha = await branchSha(r, ref); if (!sha && ref !== def) { ref = def; sha = await branchSha(r, def); } }
    let brief = null;
    if (dir && sha) brief = await readFile(r, `output/${dir}/brief.json`, sha).then(t => (t ? safe(() => JSON.parse(t)) : null)).catch(() => null);
    if (!brief) brief = briefFromIssue(issue.body);

    let revising = !!(pend && pend.kind === 'revise' && Date.now() - pend.at < 3 * 60000);
    if (finished && !merged) {
      const runs = await api('GET', `/repos/${r}/actions/workflows/claude.yml/runs?per_page=5`).catch(() => ({}));
      if ((runs.workflow_runs || []).some(x => x.status !== 'completed')) revising = true;
      else if (pend && pend.kind === 'revise' && (runs.workflow_runs || []).some(x => new Date(x.created_at).getTime() >= pend.at - 5000)) revising = false;
    }
    const lec = { id, dir, brief, mock: false, index, finished, completed: merged, stages, now: Date.now() / 1000,
      version: `${sha}|${stages.map(s => s.status).join(',')}|${revising}`,
      gh: { issue: n, issueUrl: issue.html_url, run: run && run.html_url, runId: run && run.id, runActive, pr, prUrl, ref, sha, revising } };
    lCache.set(id, lec);
    return lec;
  }

  async function lecRecent() {
    const list = await api('GET', `/repos/${repo()}/issues?labels=${enc('강의교안')}&state=all&per_page=20`);
    return list.filter(i => !i.pull_request).map(i => ({
      dir: `gh-${i.number}`, when: `#${i.number} · ${i.created_at.slice(5, 10).replace('-', '.')}`, files: [], tracked: true,
      topic: i.title.replace(/^\[교안\]\s*/, '') || `#${i.number}`, finished: i.state === 'closed', status: '', step: 0, stage: '' }));
  }

  async function lecCreate(f) {
    const r = repo();
    const issue = await api('POST', `/repos/${r}/issues`, { title: `[교안] ${f.topic.trim()}`, body: issueBody(f), labels: ['강의교안'] });
    return buildLecture(issue.number);
  }

  async function lecAct(id, action, body) {
    const n = issueNo(id), r = repo();
    const lec = lCache.get(id) || await buildLecture(n);
    if (action === 'approve') return lec;                       /* GitHub에서는 단계가 자동으로 이어짐 */
    if (action === 'reveal') { window.open(`https://github.com/${r}/tree/${seg(lec.gh.ref)}/output/${seg(lec.dir)}`, '_blank', 'noopener'); return lec; }
    if (action === 'cancel') {
      if (!lec.gh.runId || !lec.gh.runActive) throw new Error('진행 중인 실행이 없음');
      await api('POST', `/repos/${r}/actions/runs/${lec.gh.runId}/cancel`); await sleep(1500); return buildLecture(n);
    }
    if (action === 'retry') {
      await dispatch('lecture.yml', { issue_number: String(n) });
      lPending.set(id, { kind: 'retry', at: Date.now() }); return buildLecture(n);
    }
    if (action === 'revise') {
      const note = String((body && body.note) || '').trim();
      if (!note) throw new Error('수정 의견을 입력함');
      if (!lec.gh.pr) throw new Error('모든 단계가 끝나 PR이 만들어진 뒤 수정 요청할 수 있음');
      if (lec.completed) throw new Error('이미 완료 처리(main 반영)된 교안임. 새 교안으로 만들거나 GitHub에서 직접 고침');
      const file = body.file ? `output/${lec.dir}/${body.file}` : `output/${lec.dir}/`;
      await comment(r, lec.gh.pr, `@claude ${file} 를 아래 의견대로 고쳐 줘. 내용이 바뀌면 plan.md와 index.html을 함께 맞추고, review.md에 수정 이력과 남은 이슈를 갱신해 줘.\n\n${note}`);
      lPending.set(id, { kind: 'revise', at: Date.now() }); return buildLecture(n);
    }
    if (action === 'complete') {
      if (!lec.gh.pr) throw new Error('PR이 아직 없음');
      if (!lec.completed) await api('PUT', `/repos/${r}/pulls/${lec.gh.pr}/merge`, { merge_method: 'squash', commit_title: `[교안] ${lec.dir} (#${lec.gh.pr})` });
      await sleep(1200); return buildLecture(n);
    }
    throw new Error('지금은 할 수 없는 동작임');
  }

  const lecLoader = (lec, name) => async () => ({
    html: lec.gh.sha ? await readFile(repo(), `output/${lec.dir}/${name}`, lec.gh.sha) : null,
    base: cdn(repo(), lec.gh.sha, `output/${lec.dir}`), title: (lec.brief && lec.brief.topic) || name });

  let lTimer = null;
  function lecWatch(id, onUpdate) {
    lecUnwatch();
    const tick = async () => {
      let busy = true;
      try { const l = await buildLecture(issueNo(id)); onUpdate(l); busy = l.stages.some(s => s.status === 'working') || l.gh.revising; }
      catch { /* 다음 확인 때 다시 시도 */ }
      lTimer = setTimeout(tick, busy ? 12000 : 45000);
    };
    lTimer = setTimeout(tick, 5000);
  }
  function lecUnwatch() { clearTimeout(lTimer); lTimer = null; }

  const lecture = {
    config: async () => ({ industries: O().fallbackIndustries, mock: false, claude: true, github: true, stages: L_STAGES }),
    recent: lecRecent,
    counts: async () => {
      const [a, b] = await Promise.all([lecRecent().catch(() => []), jtList().catch(() => [])]);
      return { lecture: a.length, support: b.length };
    },
    get: id => buildLecture(issueNo(id)),
    create: lecCreate,
    act: lecAct,
    guide: async sid => ({ text: (await readFile(repo(), `guides/${GUIDES[sid]}`, await defaultBranch(repo()))) || '' }),
    file: async (id, name) => {
      const lec = lCache.get(id) || await buildLecture(issueNo(id));
      const text = lec.gh.sha ? await readFile(repo(), `output/${lec.dir}/${name}`, lec.gh.sha) : null;
      if (text == null) throw new Error('아직 파일이 없음');
      return { text };
    },
    frame: (lec, name, height) => frame(lecLoader(lec, name), height),
    open: (lec, name, print) => openTab(lecLoader(lec, name), print),
    assetUrl: (dir, name) => {
      const lec = [...lCache.values()].find(l => l.dir === dir);
      return lec && lec.gh.sha ? `${cdn(repo(), lec.gh.sha, `output/${dir}/assets`)}${enc(name)}` : '';
    },
    watch: lecWatch, unwatch: lecUnwatch,
  };

  /* ================= JTOCOM ================= */
  const J_STAGES = [
    { id: 'prepare', step: 2, name: '페이지 준비', role: '페이지 제작자', kind: 'claude' },
    { id: 'card', step: 3, name: '이력 카드 작성', role: '이력 편집자', kind: 'claude' },
    { id: 'preview', step: 4, name: '미리보기', role: 'GitHub', kind: 'server' },
    { id: 'deploy', step: 5, name: '커밋·배포', role: 'GitHub', kind: 'server' },
    { id: 'check', step: 6, name: '링크 점검', role: '웹 화면', kind: 'server' },
  ];
  const J_LAST = { preview: 2, commit: 3, push: 4 };
  const MODES = { '새 페이지 만들기': 'new', '내 URL 연결': 'url' };
  const DEPLOYS = { '커밋·배포·링크': 'push', '커밋만': 'commit', '미리보기만': 'preview' };
  const jCache = new Map(), jPending = new Map(), jChecks = new Map();

  function jtBrief(body) {
    const m = String(body || '').match(/```json\s*(\{[\s\S]*?\})\s*```/);
    const d = (m && safe(() => JSON.parse(m[1]))) || {};
    const mode = MODES[d.mode] || 'new', deploy = DEPLOYS[d.deploy] || 'push';
    const folder = d.folder || (d.period ? `${d.period.slice(0, 4)}${d.period.slice(5, 7)}_edu` : '');
    return { ...d, mode, deploy, folder, page: mode === 'new' ? `outputs/${folder}/index.html` : '', range: d.range || '', url: d.url || '' };
  }

  async function sha256(text) {
    if (!(window.crypto && crypto.subtle)) throw new Error('이 브라우저에서는 비밀번호 해시를 만들 수 없음(https 또는 localhost로 엶)');
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function jtValidate(d) {
    const name = String(d.name || '').trim(), period = String(d.period || '').trim();
    if (name.length < 2) throw new Error('교육명을 2자 이상 입력함');
    if (/['\\]/.test(name)) throw new Error("교육명에는 작은따옴표(')나 \\를 쓰지 않음");
    if (!/^\d{4}\.\d{2}(~(\d{4}\.)?\d{2}|~현재)?$/.test(period)) throw new Error('기간은 2026.12, 2026.03~05, 2025.03~현재 형식으로 입력함');
    if (!MODES[d.mode] || !DEPLOYS[d.deploy]) throw new Error('작업 방식과 진행 범위를 선택함');
    if (MODES[d.mode] === 'new') {
      if (!String(d.range || '').trim()) throw new Error('커리큘럼 범위를 입력함 (예: M11~M15)');
      if (d.folder && !/^[0-9A-Za-z][0-9A-Za-z_\-]{2,39}$/.test(d.folder)) throw new Error('폴더 이름은 영문·숫자·_- 3~40자로 입력함 (예: 202612_miracle)');
      if (d.lock !== '잠금 없음' && String(d.pw || '').trim().length < 4) throw new Error('교안 비밀번호를 4자 이상 입력함');
    } else if (!/^https?:\/\/[^\s]+$/.test(String(d.url || '').trim())) throw new Error('연결할 URL은 http:// 또는 https:// 주소로 입력함');
  }

  async function jtCreate(values) {
    jtValidate(values);
    const d = { ...values };
    const pw = String(d.pw || '').trim();
    delete d.pw;
    if (MODES[d.mode] === 'new' && d.lock !== '잠금 없음') d.pw_hash = await sha256(pw);
    const body = `<!-- jtocom-agent -->\nJTOCOM Agent 웹 화면에서 만든 요청서임. 비밀번호는 원문 대신 SHA-256 해시만 담음.\n\n### 요청서\n\n\`\`\`json\n${JSON.stringify(d, null, 1)}\n\`\`\``;
    const issue = await api('POST', `/repos/${repo()}/issues`, { title: `[JTOCOM] ${String(d.name).trim()}`, body, labels: ['JTOCOM'] });
    return jtBuild(issue.number);
  }

  async function jtList() {
    const list = await api('GET', `/repos/${repo()}/issues?labels=JTOCOM&state=all&per_page=20`);
    return list.filter(i => !i.pull_request).map(i => {
      const b = jtBrief(i.body);
      return { id: `gh-${i.number}`, name: b.name || i.title.replace(/^\[JTOCOM\]\s*/, ''), period: b.period || '', finished: i.state === 'closed', status: '', step: 0, stage: '' };
    });
  }

  async function jtBuild(n) {
    const r = repo();
    const [issue, list] = await Promise.all([api('GET', `/repos/${r}/issues/${n}`), comments(r, n)]);
    const id = `gh-${n}`, b = jtBrief(issue.body);
    const mk = markers(list, 'jtocom-agent');
    const start = lastOf(mk, m => m.kind === 'start');
    const after = (m, ref) => !ref || m.at >= ref.at;
    const result = sid => lastOf(mk, m => m.kind === 'stage' && m.attrs.stage === sid);
    const preview = result('preview');
    const approve = lastOf(mk, m => m.kind === 'approve' && after(m, preview));
    const deploy = lastOf(mk, m => m.kind === 'deploy' && after(m, preview));
    const check = lastOf(mk, m => m.kind === 'check' && after(m, deploy));
    const err = lastOf(mk, m => m.kind === 'error' && after(m, start));
    const pend = jPending.get(id);
    const waiting = pend && (!start || new Date(start.at).getTime() < pend.at) && Date.now() - pend.at < 5 * 60000;
    const { run, job } = waiting ? { run: null, job: null } : await runInfo(r, start && start.attrs.run);
    const runActive = !!run && run.status !== 'completed';

    const stages = J_STAGES.map(m => ({ ...m, status: 'idle', log: [], result: '', started: null, ended: null, error: '' }));
    stages.forEach((st, i) => {
      if (i > 2) return;
      const mark = result(st.id), step = stepFor(job, i + 2), s = stepState(step);
      if (mark) Object.assign(st, { status: 'approved', result: mark.text, ended: ts(mark.at) });
      if (s === 'working' || s === 'queued') Object.assign(st, { status: s === 'working' ? 'working' : st.status, log: s === 'working' ? [`GitHub Actions에서 실행 중 · ${mins(step.started_at)}분 경과`] : [] });
      if (s === 'done' && !mark) st.status = 'approved';
      if (step && step.started_at) st.started = ts(step.started_at);
    });
    /* 같은 실행에서 표식이 이전 실행 것이면(수정 실행 중) 다시 진행 중으로 봄 */
    if (start && runActive) stages.slice(0, 3).forEach((st, i) => {
      const mark = result(st.id), s = stepState(stepFor(job, i + 2));
      if (mark && mark.at < start.at && (s === 'working' || s === 'queued')) st.status = s === 'working' ? 'working' : 'idle';
    });
    if (stages[2].status === 'approved' && !approve) stages[2].status = 'review';
    if (waiting || (!start && !err)) {
      const k = pend && pend.stage ? J_STAGES.findIndex(s => s.id === pend.stage) : 0;
      Object.assign(stages[k], { status: 'working', log: [waiting ? '다시 실행을 요청함' : '요청서를 GitHub에 등록함', 'GitHub Actions 시작을 기다리는 중 (보통 10~60초)'] });
    } else {
      const first = stages.slice(0, 3).findIndex(s => s.status !== 'approved' && s.status !== 'review');
      if (first >= 0) {
        const st = stages[first];
        if (runActive && st.status === 'idle') Object.assign(st, { status: 'working', log: ['앞 단계 결과를 점검하는 중'] });
        if ((run && !runActive && run.conclusion !== 'success') || (!run && err)) Object.assign(st, { status: run && run.conclusion === 'cancelled' ? 'cancelled' : 'error', error: (err && tidy(err.text)) || `실행이 끝나지 않음 (${run ? run.conclusion : '알 수 없음'})` });
      }
    }
    if (run) stages.slice(0, 3).forEach(s => { if (s.status === 'working' || s.status === 'error') s.log.push(`실행 로그: ${run.html_url}`); });
    if (approve) stages[2].status = 'approved';
    if (deploy) Object.assign(stages[3], { status: 'approved', result: deploy.text, ended: ts(deploy.at) });
    else if (approve && b.deploy !== 'preview') {
      const depErr = lastOf(mk, m => m.kind === 'error' && m.attrs.stage === 'deploy' && after(m, approve));
      Object.assign(stages[3], depErr ? { status: 'error', error: tidy(depErr.text) } : { status: 'working', log: ['머지하는 중'] });
    }
    if (check) Object.assign(stages[4], { status: 'approved', result: check.text, ended: ts(check.at) });
    else if (deploy && b.deploy === 'push') {
      const chkErr = lastOf(mk, m => m.kind === 'error' && m.attrs.stage === 'check' && after(m, deploy));
      const live = jChecks.get(id);
      if (live) Object.assign(stages[4], { status: 'working', log: live.log.slice() });
      else if (chkErr) Object.assign(stages[4], { status: 'error', error: tidy(chkErr.text) });
      else Object.assign(stages[4], { status: 'working', log: ['GitHub Pages 반영 확인을 시작함'] });
    }
    const index = Math.max(0, ...stages.map((s, i) => (s.status !== 'idle' ? i : -1)));
    const finished = stages[J_LAST[b.deploy]].status === 'approved';
    const pr = preview ? +preview.attrs.pr || 0 : 0;
    const jobObj = { id, brief: b, mock: false, index, finished, commit: deploy && deploy.attrs.sha ? deploy.attrs.sha.slice(0, 7) : '',
      version: stages.map(s => s.status).join(','), stages, now: Date.now() / 1000,
      gh: { issue: n, issueUrl: issue.html_url, run: run && run.html_url, runId: run && run.id, runActive, pr, prUrl: pr ? `https://github.com/${jtRepo()}/pull/${pr}` : '',
        sha: preview ? preview.attrs.sha : '', branch: start ? start.attrs.branch : '', open: issue.state === 'open' } };
    jCache.set(id, jobObj);
    if (stages[4].status === 'working' && !jChecks.has(id)) runCheck(jobObj);
    if (finished && issue.state === 'open') api('PATCH', `/repos/${r}/issues/${n}`, { state: 'closed' }).catch(() => {});
    return jobObj;
  }

  /* 링크 점검: GitHub Pages의 lectures-data.js에 교육명이 나타날 때까지 기다린 뒤 페이지 응답을 확인함(최대 12분) */
  async function runCheck(job) {
    const id = job.id, b = job.brief, site = jtSite(), live = { log: [] };
    jChecks.set(id, live);
    const log = t => { live.log.push(t); };
    const get = async url => { try { const res = await fetch(url, { cache: 'no-store' }); return { code: res.status, text: await res.text() }; } catch { return { code: 0, text: '' }; } };
    try {
      const data = `${site}assets/js/lectures-data.js`;
      log(`GitHub Pages 반영 대기: ${data}`);
      const deadline = Date.now() + 12 * 60000;
      for (let i = 1; ; i++) {
        const r1 = await get(`${data}?t=${Date.now()}`);
        if (r1.code === 200 && r1.text.includes(b.name)) { log(`반영 확인 (${i}회째 확인)`); break; }
        if (Date.now() > deadline) throw new Error('12분 안에 반영을 확인하지 못함. GitHub Actions(Pages) 상태를 확인한 뒤 다시 시도함');
        if (i === 1 || i % 3 === 0) log(`아직 반영 전 (HTTP ${r1.code || '-'}) · 20초 뒤 다시 확인`);
        await sleep(20000);
      }
      const targets = [['교육 페이지', `${site}education.html`]].concat(b.mode === 'new' ? [['새 페이지', site + b.page]] : []);
      const lines = [], fail = [];
      for (const [label, url] of targets) {
        const r2 = await get(`${url}?t=${Date.now()}`);
        lines.push(`- ${label}: HTTP ${r2.code || '연결 실패'} · ${url}`); log(`${label} HTTP ${r2.code}`);
        if (r2.code !== 200) fail.push(label);
      }
      if (b.mode === 'url') lines.push(`- 연결 URL: ${b.url} (외부 주소라 응답은 3단계 전 GitHub에서 확인함)`);
      if (fail.length) throw new Error(`${fail.join(', ')} 응답 실패. 잠시 뒤 다시 시도함`);
      await comment(repo(), job.gh.issue, `<!-- jtocom-agent:check -->\n[배포 확인]\n${lines.join('\n')}\n\n교육 페이지에서 '${b.name}' 카드를 확인할 수 있음.`);
    } catch (e) {
      await comment(repo(), job.gh.issue, `<!-- jtocom-agent:error stage=check -->\n⚠️ 링크 점검: ${e.message}`).catch(() => {});
    } finally { jChecks.delete(id); }
  }

  async function jtAct(id, action, body) {
    const n = issueNo(id), r = repo();
    const job = jCache.get(id) || await jtBuild(n);
    const st = job.stages[job.index];
    if (action === 'approve') {
      if (job.stages[2].status !== 'review') throw new Error('지금은 승인할 단계가 없음');
      await comment(r, n, '<!-- jtocom-agent:approve -->\n미리보기를 승인함');
      if (job.brief.deploy === 'push') {
        try {
          const m = await api('PUT', `/repos/${jtRepo()}/pulls/${job.gh.pr}/merge`, { merge_method: 'squash' });
          await comment(r, n, `<!-- jtocom-agent:deploy sha=${m.sha || ''} -->\n머지(배포) 완료: ${jtRepo()} PR #${job.gh.pr} · 커밋 ${(m.sha || '').slice(0, 7)}\nGitHub Pages가 1~3분 안에 반영함.`);
        } catch (e) {
          await comment(r, n, `<!-- jtocom-agent:error stage=deploy -->\n⚠️ 머지 실패: ${e.message}`);
        }
      } else if (job.brief.deploy === 'commit') {
        await comment(r, n, `<!-- jtocom-agent:deploy -->\n커밋 완료(작업 브랜치 ${job.gh.branch}). PR #${job.gh.pr}은 열어 둠. 머지하면 배포됨: ${job.gh.prUrl}`);
      }
      return jtBuild(n);
    }
    if (action === 'revise') {
      const note = String((body && body.note) || '').trim(), stage = (body && body.stage) || st.id;
      if (!note) throw new Error('수정 의견을 입력함');
      if (!['prepare', 'card'].includes(stage) || (stage === 'prepare' && job.brief.mode === 'url')) throw new Error('이 단계는 수정 요청을 받지 않음');
      if (job.stages[3].status === 'approved') throw new Error('이미 배포·커밋한 작업임. 새 이력으로 요청함');
      await dispatch('jtocom.yml', { issue_number: String(n), stage, note });
      jPending.set(id, { at: Date.now(), stage }); return jtBuild(n);
    }
    if (action === 'retry') {
      if (job.stages[4].status === 'error') { jChecks.delete(id); runCheck(job); return jtBuild(n); }
      if (job.stages[3].status === 'error') {
        await comment(r, n, '<!-- jtocom-agent:retry -->\n머지를 다시 시도함');
        try {
          const m = await api('PUT', `/repos/${jtRepo()}/pulls/${job.gh.pr}/merge`, { merge_method: 'squash' });
          await comment(r, n, `<!-- jtocom-agent:deploy sha=${m.sha || ''} -->\n머지(배포) 완료: PR #${job.gh.pr}`);
        } catch (e) { await comment(r, n, `<!-- jtocom-agent:error stage=deploy -->\n⚠️ 머지 실패: ${e.message}`); }
        return jtBuild(n);
      }
      await dispatch('jtocom.yml', { issue_number: String(n), stage: '', note: '' });
      jPending.set(id, { at: Date.now(), stage: 'prepare' }); return jtBuild(n);
    }
    if (action === 'cancel') {
      if (!job.gh.runId || !job.gh.runActive) throw new Error('진행 중인 실행이 없음');
      await api('POST', `/repos/${r}/actions/runs/${job.gh.runId}/cancel`); await sleep(1500); return jtBuild(n);
    }
    throw new Error('지금은 할 수 없는 동작임');
  }

  async function jtRoute(method, url, body) {
    if (url === '/api/jtocom/config') {
      return { repo: jtRepo(), exists: true, git: true, branch: await defaultBranch(jtRepo()).catch(() => 'main'), remote: `https://github.com/${jtRepo()}`,
        site: jtSite(), dirty: [], claude: true, mock: false, repo_url: `https://github.com/${jtRepo()}`, github: true };
    }
    if (url === '/api/jtocom') return method === 'GET' ? jtList() : jtCreate(body || {});
    let m = url.match(/^\/api\/jtocom\/([^/]+)$/);
    if (m && method === 'GET') return jtBuild(issueNo(decodeURIComponent(m[1])));
    m = url.match(/^\/api\/jtocom\/([^/]+)\/(approve|revise|retry|cancel)$/);
    if (m && method === 'POST') return jtAct(decodeURIComponent(m[1]), m[2], body);
    throw new Error('GitHub 실행 모드에서는 쓸 수 없는 기능임');
  }

  function jtFrameLoader(job, path) {
    return async () => {
      if (!job.gh.sha) return { html: null };
      const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
      return { html: await readFile(jtRepo(), path, job.gh.sha), base: cdn(jtRepo(), job.gh.sha, dir), title: path };
    };
  }
  const jTimers = new Map();
  function jtWatch(id, onUpdate) {
    jtUnwatch(id);
    const tick = async () => {
      let busy = true;
      try { const j = await jtBuild(issueNo(id)); onUpdate(j); busy = j.stages.some(s => s.status === 'working'); }
      catch { /* 다음에 다시 */ }
      jTimers.set(id, setTimeout(tick, busy ? 10000 : 45000));
    };
    jTimers.set(id, setTimeout(tick, 4000));
  }
  function jtUnwatch(id) { if (id) { clearTimeout(jTimers.get(id)); jTimers.delete(id); } else { jTimers.forEach(clearTimeout); jTimers.clear(); } }

  const jtocom = {
    route: jtRoute, watch: jtWatch, unwatch: jtUnwatch,
    frame: (job, path, height) => frame(jtFrameLoader(job, path), height),
    open: (job, path) => openTab(jtFrameLoader(job, path)),
  };

  /* ---------- 연결 카드(토큰 입력) ---------- */
  function connectCard(onDone, opts) {
    const { h } = App.u;
    const input = h('input', { type: 'password', placeholder: 'github_pat_…', autocomplete: 'off', 'aria-label': 'GitHub 토큰', style: 'max-width:420px' });
    const btn = h('button', { class: 'btn primary', type: 'button' }, 'GitHub 연결');
    btn.addEventListener('click', async () => {
      const t = input.value.trim();
      if (!t) return App.u.toast('토큰을 붙여 넣음');
      btn.disabled = true; btn.textContent = '확인 중…';
      try { const login = await verify(t); App.u.toast(`GitHub 연결됨 · ${login}`); onDone && onDone(login); }
      catch (e) { App.u.toast(e.message); btn.disabled = false; btn.textContent = 'GitHub 연결'; }
    });
    const repos = [repo()].concat(opts && opts.jtocom ? [jtRepo()] : []);
    return h('div', { class: 'banner', role: 'region', 'aria-label': 'GitHub 연결' }, h('div', {},
      h('b', {}, 'GitHub 연결 (처음 한 번)'),
      h('div', {}, '로컬 서버 없이 GitHub에서 실행함. 토큰은 이 브라우저에만 저장되고 GitHub API 호출에만 쓰임.'),
      h('ol', { style: 'margin:8px 0 8px 18px;font-size:14px' },
        h('li', {}, h('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, 'GitHub 토큰 만들기(Fine-grained)'), ' 열기'),
        h('li', {}, 'Repository access → Only select repositories → ', h('b', {}, repos.join(', '))),
        h('li', {}, 'Permissions → ', h('b', {}, 'Actions · Contents · Issues · Pull requests'), ' 를 Read and write로 선택 → 만들기'),
        h('li', {}, '만든 토큰을 아래에 붙여 넣고 연결')),
      h('div', { class: 'actions', style: 'margin-top:6px' }, input, btn)));
  }

  return { token, setToken, verify, api, connectCard, lecture, jtocom, enabled: () => !!token() };
})();
