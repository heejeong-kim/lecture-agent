"""스마트 입력 AI 해석(POST /api/smart).

사용자가 적거나 말한 문장을 claude CLI(`claude -p`)로 읽어
- mode=fill  : 화면이 보낸 입력 칸 정의(schema)에 맞는 값(JSON)을 돌려줌
- mode=route : 어떤 Agent가 맞는지(agent id)를 돌려줌
가벼운 해석이라 haiku 모델을 먼저 쓰고, 안 되면 기본 모델로 한 번 더 시도함. 표준 라이브러리만 사용함.
"""
import json
import re
import subprocess
from datetime import datetime

ROOT = None
find_claude = None
MOCK = False
TIMEOUT = 90


def init(root, claude_finder, mock):
    global ROOT, find_claude, MOCK
    ROOT, find_claude, MOCK = root, claude_finder, mock


def _schema_lines(schema):
    lines = []
    for f in schema[:60]:
        if not isinstance(f, dict) or not f.get("k"):
            continue
        part = f"- {f['k']} ({f.get('label', '')}, {f.get('type', 'text')})"
        if f.get("opts"):
            part += " 선택지: " + " | ".join(str(o) for o in f["opts"][:40])
        if f.get("min") is not None or f.get("max") is not None:
            part += f" 범위: {f.get('min')}~{f.get('max')}{f.get('unit') or ''}"
        if f.get("note"):
            part += f" ※{f['note']}"
        lines.append(part)
    return "\n".join(lines)


def _prompt(data):
    text = str(data.get("text", ""))[:4000]
    today = datetime.now().strftime("%Y-%m-%d (%a)")
    if data.get("mode") == "route":
        agents = "\n".join(f"- {a.get('id')}: {a.get('name')} — {a.get('desc')}" for a in (data.get("agents") or [])[:30])
        return (
            "너는 사용자의 요청을 알맞은 Agent로 보내는 분류기임. 도구를 쓰지 말고 JSON 한 줄만 출력함.\n"
            f"Agent 목록:\n{agents}\n\n"
            f"사용자 요청:\n<<<\n{text}\n>>>\n\n"
            '출력 형식: {"agent": "<id>", "reason": "<한 줄 이유>"}'
        )
    return (
        f"너는 '{str(data.get('agent', ''))[:200]}' 입력 폼을 채우는 도우미임. 도구를 쓰지 말고 JSON만 출력함.\n"
        f"오늘 날짜: {today}. '다음 주 화요일' 같은 표현은 YYYY-MM-DD로 바꿈.\n"
        "규칙: 사용자가 말한 내용에서 확실히 알 수 있는 칸만 채움. 추측으로 채우지 않음. "
        "select·seg 칸은 선택지 문자열 중 하나 그대로, multi 칸은 선택지 문자열 배열, number·range 칸은 숫자, date 칸은 YYYY-MM-DD로 씀. "
        "주제·제목 칸은 핵심 명사구로 짧게 다듬음. 텍스트 칸은 사용자 표현을 살려 한국어로 씀.\n"
        f"입력 칸:\n{_schema_lines(data.get('schema') or [])}\n\n"
        f"사용자 문장(음성 인식 결과일 수 있어 띄어쓰기·오타가 있을 수 있음):\n<<<\n{text}\n>>>\n\n"
        '출력 형식: {"values": {"<k>": <값>, ...}, "missing": ["<채우지 못한 필수 칸 라벨>"]}'
    )


def _extract(result):
    m = re.search(r"\{.*\}", result or "", re.S)
    if not m:
        return {}
    try:
        return json.loads(m.group(0))
    except json.JSONDecodeError:
        return {}


def handle(data):
    if not str(data.get("text", "")).strip():
        raise ValueError("내용이 비어 있음")
    if data.get("mode") not in ("fill", "route"):
        raise ValueError("mode는 fill 또는 route임")
    if MOCK:
        return {"values": {}, "note": "데모(mock) 모드라 AI 해석을 건너뜀"}
    exe = find_claude()
    if not exe:
        raise ValueError("claude CLI를 찾지 못해 규칙 해석만 사용함")
    prompt = _prompt(data)
    last = ""
    for extra in (["--model", "haiku"], []):
        try:
            r = subprocess.run([exe, "-p", prompt, "--output-format", "json", *extra],
                               cwd=str(ROOT), stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=TIMEOUT)
        except subprocess.TimeoutExpired:
            raise ValueError("AI 응답 시간이 초과되어 규칙 해석 결과만 반영함")
        if r.returncode == 0:
            try:
                out = json.loads(r.stdout)
            except json.JSONDecodeError:
                out = {"result": r.stdout}
            if isinstance(out, dict) and out.get("is_error"):
                last = str(out.get("result", ""))[-300:]
                continue
            return _extract(out.get("result", "") if isinstance(out, dict) else "")
        last = (r.stderr or r.stdout or "")[-300:]
    raise ValueError(last or "claude 실행 오류")
