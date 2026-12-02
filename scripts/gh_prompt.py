#!/usr/bin/env python3
"""단계별(아젠다·조사·설계·웹뷰·검수) 프롬프트를 만들어 GITHUB_OUTPUT에 기록함.

사용: python3 scripts/gh_prompt.py <output 폴더 이름> [수정 의견]
- 로컬 서버의 build_prompt를 그대로 써서 guides/·스킬·CLAUDE.md 규칙이 로컬과 똑같이 적용됨
- 단계별 허용 도구도 함께 기록함(<id>_tools)
"""
import json
import os
import sys
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "server"))
import server  # noqa: E402

GH_NOTE = ("\n[실행 환경] 지금은 GitHub Actions(우분투 러너)에서 자동 실행 중임. 사용자에게 질문할 수 없으므로 "
           "가장 합리적인 해석으로 끝까지 진행하고, 가정한 내용은 산출 파일에 적음. 브라우저 화면 확인은 할 수 없으므로 "
           "검수 단계에서는 그 사실을 review.md에 적음. git 커밋·푸시는 하지 않음(워크플로가 처리함).")


class Lec:  # build_prompt가 쓰는 속성만 가진 가벼운 객체
    def __init__(self, dirname):
        self.dir = dirname
        self.brief = json.loads((server.OUT / dirname / "brief.json").read_text(encoding="utf-8"))


def main():
    dirname = sys.argv[1]
    note = sys.argv[2] if len(sys.argv) > 2 else ""
    lec = Lec(dirname)
    out = os.environ.get("GITHUB_OUTPUT")
    lines = []
    for i, s in enumerate(server.STAGES):
        prompt = server.build_prompt(lec, i, note) + GH_NOTE
        tag = f"EOF_{uuid.uuid4().hex}"
        lines.append(f"{s['id']}<<{tag}\n{prompt}\n{tag}\n")
        lines.append(f"{s['id']}_tools={s['tools']}\n")
    if out:
        with open(out, "a", encoding="utf-8") as f:
            f.writelines(lines)
    else:
        print("".join(lines))


if __name__ == "__main__":
    main()
