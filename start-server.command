#!/bin/bash
# 쩡샘의 Agent 서버 시작: 8770 포트에 켜진 예전 서버를 끄고 새로 실행함. 더블클릭하면 터미널에서 실행됨.
cd "$(dirname "$0")"
OLD=$(lsof -ti tcp:8770)
if [ -n "$OLD" ]; then echo "예전 서버 종료: $OLD"; kill $OLD; sleep 1; fi
echo "서버 시작… (이 창을 닫으면 서버도 꺼짐)"
(sleep 2; open "http://localhost:8770/") &
python3 server/server.py
