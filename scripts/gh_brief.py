#!/usr/bin/env python3
"""GitHub 이슈(강의교안 요청서 폼) 본문을 brief.json으로 바꿈.

사용: python3 scripts/gh_brief.py <이슈본문.md> <이슈번호>
- 로컬 서버(server/server.py)의 validate_brief·fetch_logo를 그대로 재사용해 검증 규칙을 하나로 유지함
- 결과 폴더 이름(dir)을 GITHUB_OUTPUT에 기록함
- 검증 실패 시 오류 문장을 /tmp/brief_error.txt에 남기고 종료 코드 1로 끝냄
"""
import json
import os
import re
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "server"))
import server  # noqa: E402  로컬 서버의 검증 함수 재사용

# 이슈 폼의 질문 제목 → brief 키 (.github/ISSUE_TEMPLATE/lecture.yml의 label과 같아야 함)
FIELDS = {
    "산업군": "industry", "강의 주제": "topic", "교육 대상": "audience", "난이도": "level",
    "구성 단위": "session_unit", "회차 수": "sessions", "회차당 시간(분)": "session_minutes",
    "휴식 시간(분)": "break_minutes", "실습 비중(%)": "practice_ratio", "커리큘럼 레이아웃": "curriculum_type",
    "사용 도구": "tool", "반드시 포함할 내용": "must_include", "제외할 내용": "must_exclude",
    "강의 시작일": "date_from", "강의 종료일": "date_to", "발주처(기관명)": "client_name",
    "대표색": "theme_primary", "강조색": "theme_accent", "로고 이미지 URL": "logo_url",
}


def parse_issue(body):
    """'### 제목\\n\\n값' 형식의 이슈 폼 본문을 dict로 바꿈."""
    data = {}
    for block in re.split(r"^###\s+", body, flags=re.M)[1:]:
        title, _, value = block.partition("\n")
        key = FIELDS.get(title.strip())
        if not key:
            continue
        value = value.strip()
        if value in ("_No response_", "None"):
            value = ""
        data[key] = value
    # 드롭다운 값 정리: "public · 공공·행정" → "public", "auto · 자동 추천" → "auto"
    for k in ("industry", "curriculum_type"):
        if data.get(k):
            data[k] = data[k].split(" · ")[0].strip()
    return data


def write_output(name, value):
    out = os.environ.get("GITHUB_OUTPUT")
    if out:
        with open(out, "a", encoding="utf-8") as f:
            f.write(f"{name}={value}\n")


def main():
    body = Path(sys.argv[1]).read_text(encoding="utf-8")
    issue = sys.argv[2] if len(sys.argv) > 2 else "0"
    data = parse_issue(body)
    try:
        brief = server.validate_brief(data)
        logo = server.fetch_logo(data.get("logo_url"))
    except ValueError as e:
        Path("/tmp/brief_error.txt").write_text(str(e), encoding="utf-8")
        print(f"요청서 오류: {e}", file=sys.stderr)
        sys.exit(1)

    slug = re.sub(r"\s+", "_", brief["topic"])
    base = f"{datetime.now():%Y%m%d}_{brief['industry']}_{slug}"
    name, n = base, 2
    while (server.OUT / name).exists():
        name, n = f"{base}-{n}", n + 1
    folder = server.OUT / name
    folder.mkdir(parents=True)
    if logo:
        (folder / "assets").mkdir()
        (folder / "assets" / f"logo.{logo[0]}").write_bytes(logo[1])
        brief["client"]["logo"] = f"logo.{logo[0]}"
        brief["client"]["logo_url"] = server.clean(data.get("logo_url"), 500)
    brief["created"] = datetime.now().isoformat(timespec="seconds")
    brief["source"] = f"github-issue-{issue}"
    (folder / "brief.json").write_text(json.dumps(brief, ensure_ascii=False, indent=2), encoding="utf-8")
    write_output("dir", name)
    print(name)


if __name__ == "__main__":
    main()
