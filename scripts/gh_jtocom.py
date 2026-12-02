#!/usr/bin/env python3
"""JTOCOM Agent GitHub 실행 도우미. 로컬 서버(server/jtocom.py)의 검증·프롬프트·점검 함수를 그대로 재사용함.

워크플로(.github/workflows/jtocom.yml)에서 JTOCOM 저장소를 작업 폴더(현재 폴더)로,
lecture-agent를 _agent/ 로 받아 둔 상태에서 실행함.

  python3 _agent/scripts/gh_jtocom.py brief <이슈본문.md> [--revise]   요청서 검증 → /tmp/jt/brief.json
  python3 _agent/scripts/gh_jtocom.py prompt <prepare|card> [수정의견]   단계 프롬프트 → GITHUB_OUTPUT(prompt)
  python3 _agent/scripts/gh_jtocom.py check <prepare|card>               단계 결과 점검(실패 시 종료 코드 1)
  python3 _agent/scripts/gh_jtocom.py preview                            허용 경로만 남기고 커밋 → /tmp/jt/report-preview.md
"""
import json
import os
import re
import subprocess
import sys
import uuid
from pathlib import Path

AGENT = Path(__file__).resolve().parent.parent      # lecture-agent
WORK = Path.cwd()                                     # JTOCOM 저장소
TMP = Path("/tmp/jt")
TMP.mkdir(parents=True, exist_ok=True)
os.environ.setdefault("JTOCOM_REPO", str(WORK))
sys.path.insert(0, str(AGENT / "server"))
import jtocom  # noqa: E402

jtocom.ROOT = AGENT
STAGE_IDX = {"prepare": 0, "card": 1}
GH_NOTE = ("\n[실행 환경] GitHub Actions에서 자동 실행 중임. 사용자에게 질문할 수 없으므로 가장 합리적인 해석으로 끝까지 진행함. "
           "작업 폴더 안의 _agent/ 폴더는 에이전트 도구이므로 읽기만 하고 고치지 않음. git 명령은 쓰지 않음(워크플로가 처리함). "
           "끝나면 보고 내용(만든·고친 파일, 확인 필요 사항 3~6줄)을 {report} 파일에도 씀.")


def out(name, value):
    f = os.environ.get("GITHUB_OUTPUT")
    if not f:
        print(f"{name}={value}")
        return
    with open(f, "a", encoding="utf-8") as fh:
        if "\n" in value:
            tag = f"EOF_{uuid.uuid4().hex}"
            fh.write(f"{name}<<{tag}\n{value}\n{tag}\n")
        else:
            fh.write(f"{name}={value}\n")


def fail(msg):
    (TMP / "error.txt").write_text(msg, encoding="utf-8")
    print(msg, file=sys.stderr)
    sys.exit(1)


def load_brief():
    return json.loads((TMP / "brief.json").read_text(encoding="utf-8"))


def cmd_brief(path, revise):
    body = Path(path).read_text(encoding="utf-8")
    m = re.search(r"```json\s*(\{.*?\})\s*```", body, re.S)
    if not m:
        fail("요청서(JSON)를 찾지 못함")
    try:
        data = json.loads(m.group(1))
    except ValueError as e:
        fail(f"요청서 JSON 형식 오류: {e}")
    pw_hash = str(data.pop("pw_hash", "") or "").lower()
    data.pop("pw", None)                      # 원문 비밀번호는 받지 않음
    locked = data.get("mode") == "새 페이지 만들기" and data.get("lock") != "잠금 없음"
    if locked:
        if not re.fullmatch(r"[0-9a-f]{64}", pw_hash):
            fail("비밀번호 해시가 없음. 웹 화면에서 비밀번호를 다시 입력해 요청함")
        data["pw"] = "placeholder"            # validate의 길이 검사만 통과시키고 해시는 아래에서 덮어씀
    if revise:                                # 수정 실행: 이미 만든 폴더가 있으므로 폴더 중복 검사를 건너뜀
        os.environ["JTOCOM_REPO"] = str(TMP / "empty")
        (TMP / "empty").mkdir(exist_ok=True)
    try:
        b = jtocom.validate(data)
    except ValueError as e:
        fail(str(e))
    finally:
        os.environ["JTOCOM_REPO"] = str(WORK)
    if locked:
        b["pw_hash"] = pw_hash
    if not (WORK / jtocom.DATA_FILE).is_file():
        fail(f"JTOCOM 저장소에 {jtocom.DATA_FILE}이 없음")
    (TMP / "brief.json").write_text(json.dumps(b, ensure_ascii=False, indent=2), encoding="utf-8")
    for k in ("mode", "deploy", "name"):
        out(k, str(b.get(k, "")))
    out("folder", b.get("folder", ""))
    out("url", b.get("url", ""))
    print(json.dumps({k: v for k, v in b.items() if k != "pw_hash"}, ensure_ascii=False))


class Job:   # jtocom.prompt가 쓰는 속성만 가진 객체
    def __init__(self, brief):
        self.brief = brief
        prev = TMP / "report-prepare.md"
        self.stages = [{"result": prev.read_text(encoding="utf-8") if prev.is_file() else ""}, {"result": ""}]


def cmd_prompt(stage, note):
    report = TMP / f"report-{stage}.md"
    text = jtocom.prompt(Job(load_brief()), STAGE_IDX[stage], note) + GH_NOTE.format(report=report)
    out("prompt", text)
    out("tools", jtocom.STAGES[STAGE_IDX[stage]]["tools"])


def cmd_check(stage):
    b = load_brief()
    if stage == "prepare":
        page = WORK / b["page"]
        if not page.is_file():
            fail(f"{b['page']}이 만들어지지 않음")
        if b.get("lock"):
            text = page.read_text(encoding="utf-8", errors="ignore") + "".join(
                p.read_text(encoding="utf-8", errors="ignore") for p in page.parent.rglob("*.js"))
            if b["pw_hash"] not in text:
                fail("페이지에 비밀번호 해시(PASSWORD_HASH)가 들어가지 않음")
        print(f"확인: {b['page']} 생성됨")
    else:
        if not jtocom.entry_snippet(b):
            fail(f"{jtocom.DATA_FILE}에서 '{b['name']}' 항목을 찾지 못함")
        try:
            print(jtocom.node_check())
        except RuntimeError as e:
            fail(str(e))


def git(*args):
    return subprocess.run(["git", *args], cwd=WORK, capture_output=True, text=True, check=True).stdout


def cmd_preview():
    b = load_brief()
    allowed = jtocom.allowed_paths(b)
    ok_path = lambda f: any(f == p or (p.endswith("/") and f.startswith(p)) for p in allowed)
    changed = [l[3:].strip().strip('"') for l in git("status", "--porcelain", "--untracked-files=all").splitlines() if l.strip()]
    changed = [f for f in changed if not f.startswith("_agent/")]
    bad = [f for f in changed if not ok_path(f)]
    for f in bad:                              # 허용 경로 밖 변경은 되돌림(커밋하지 않음)
        if subprocess.run(["git", "ls-files", "--error-unmatch", f], cwd=WORK, capture_output=True).returncode == 0:
            git("checkout", "--", f)
        else:
            (WORK / f).unlink(missing_ok=True)
    paths = [p.rstrip("/") for p in allowed if (WORK / p.rstrip("/")).exists()]
    if paths:
        git("add", "--", *paths)
    staged = [f for f in git("diff", "--cached", "--name-only").splitlines() if f]
    if staged:
        kind = "커리큘럼 페이지 추가 및 교육 이력 연결" if b["mode"] == "new" else "교육 이력 추가(링크 연결)"
        git("commit", "-q", "-m", f"{b['name']}({b.get('range') or b['period']}) {kind}\n\nJTOCOM Agent(GitHub)로 생성")
    base = os.environ.get("JT_BASE", "HEAD~1")    # 기본 브랜치(origin/main) 대비 이번 작업 브랜치의 변경
    files = [f for f in git("diff", "--name-only", base, "HEAD").splitlines() if f]
    if not files:
        fail("커밋할 변경 사항이 없음. 앞 단계 결과를 확인함")
    lines = ["[이번에 반영할 파일]"] + [f"- {f}" for f in files]
    if bad:
        lines += ["", "[허용 경로 밖 변경 — 되돌림]"] + [f"- {f}" for f in bad]
    snip = jtocom.entry_snippet(b)
    if snip:
        lines += ["", "[추가된 이력 항목]", snip]
    lines += ["", {"push": "승인하면 PR을 머지(배포)하고 링크를 점검함",
                   "commit": "승인하면 여기서 마무리함. PR은 열어 둔 채로 남음(머지하면 배포됨)",
                   "preview": "미리보기만 요청했으므로 승인하면 여기서 마무리함. PR은 초안으로 남음"}[b["deploy"]]]
    (TMP / "report-preview.md").write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))


def main():
    cmd = sys.argv[1]
    if cmd == "brief":
        cmd_brief(sys.argv[2], "--revise" in sys.argv)
    elif cmd == "prompt":
        cmd_prompt(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "")
    elif cmd == "check":
        cmd_check(sys.argv[2])
    elif cmd == "preview":
        cmd_preview()
    else:
        fail(f"알 수 없는 명령: {cmd}")


if __name__ == "__main__":
    main()
