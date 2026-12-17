#!/bin/bash
cd "$(dirname "$0")/game" || exit 1
IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "localhost")
PORT=8080
echo "=============================================="
echo "  KOTOBA: SHIBUYA 3D — 모바일 접속 서버 실행"
echo "=============================================="
echo ""
echo "  같은 Wi-Fi의 아이폰/안드로이드 브라우저에서 접속:"
echo "  👉  http://${IP}:${PORT}"
echo ""
echo "  맥미니 브라우저에서 접속:"
echo "  👉  http://localhost:${PORT}"
echo ""
echo "  종료하려면 Ctrl+C 를 누르세요."
echo "=============================================="
python3 -m http.server ${PORT} --bind 0.0.0.0
