#!/usr/bin/env bash
# 단계 산출물을 작업 브랜치($BR)에 커밋·push함. 웹 화면이 단계마다 결과를 바로 읽을 수 있게 함.
# 사용: BR=lecture/issue-7 bash scripts/gh_push.sh <output 폴더 이름> <커밋 메시지>
set -euo pipefail
git add "output/$1"
if ! git diff --cached --quiet; then
  git commit -q -m "$2"
fi
git push -q -f origin "HEAD:$BR"
