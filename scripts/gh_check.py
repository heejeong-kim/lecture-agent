#!/usr/bin/env python3
"""생성 결과 점검: 단계별 산출 파일이 있고 비어 있지 않은지, 웹뷰 필수 요소가 있는지 확인함.

사용: python3 scripts/gh_check.py <output 폴더 이름>
문제가 있으면 목록을 출력하고 종료 코드 1로 끝냄. 결과 요약은 /tmp/check.md에 씀.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REQUIRED = ["brief.json", "agenda.md", "research.md", "plan.md", "index.html", "review.md"]
FOOTER = "COPYRIGHT (C) 2026 KIM HEE JEONG ALL RIGHTS RESERVED."


def main():
    folder = ROOT / "output" / sys.argv[1]
    problems, rows = [], []
    for name in REQUIRED:
        f = folder / name
        size = f.stat().st_size if f.is_file() else 0
        rows.append(f"| {name} | {'✅' if size > 200 else '❌'} | {size:,} B |")
        if size <= 200:
            problems.append(f"{name} 파일이 없거나 내용이 너무 짧음")
    html = (folder / "index.html").read_text(encoding="utf-8", errors="replace") if (folder / "index.html").is_file() else ""
    for label, ok in (("푸터 저작권 문구", FOOTER in html), ("data-theme 지정", "data-theme=" in html),
                      ("IBM Plex 폰트", "IBM+Plex" in html or "IBM Plex" in html)):
        rows.append(f"| 웹뷰: {label} | {'✅' if ok else '❌'} | |")
        if html and not ok:
            problems.append(f"index.html에 {label}이(가) 없음")
    report = "| 항목 | 결과 | 크기 |\n|---|---|---|\n" + "\n".join(rows)
    Path("/tmp/check.md").write_text(report, encoding="utf-8")
    print(report)
    if problems:
        print("\n".join(problems), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
