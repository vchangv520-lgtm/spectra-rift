#!/bin/bash
# ============================================================
#  SPECTRA · RIFT — 公式星河 · 飞船探索版  本地启动器
#  双击此文件即可在浏览器中打开游戏。关闭浏览器标签即停止游玩。
#  如需彻底关闭本地服务器，回到此终端窗口按 Ctrl+C，或直接关闭它。
# ============================================================

cd "$(dirname "$0")"
clear

echo ""
echo "   ✦  S P E C T R A  ·  R I F T  ✦"
echo "   公式星河 · 飞船探索版 — VCE Specialist Mathematics"
echo "   ------------------------------------------------"
echo "   🖱 鼠标转向 · W 推进 · S 刹车 · Shift 加速 · 飞近行星按 E 进入"
echo ""

PORT=8770

# 找一个可用端口（最多尝试 20 个）
for i in $(seq 0 20); do
  TRY=$((PORT + i))
  if ! lsof -i :"$TRY" >/dev/null 2>&1; then
    PORT=$TRY
    break
  fi
done

URL="http://localhost:${PORT}/index.html"

echo "   正在本地启动游戏服务器 …  (端口 ${PORT})"
echo "   游戏地址： ${URL}"
echo ""
echo "   ▸ 浏览器将自动打开。尽情游玩！"
echo "   ▸ 想关闭：关掉浏览器标签即可；"
echo "     若要彻底停止服务器，回到本窗口按 Ctrl+C 或直接关闭它。"
echo ""

# 选择可用的 Python
if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1; then
  PY=python
else
  echo "   ⚠ 未找到 Python。改用直接打开文件的方式（部分功能可能受限）。"
  open "index.html"
  echo ""
  echo "   建议安装 Python3 后重新双击本启动器以获得完整体验。"
  read -n 1 -s -r -p "   按任意键退出…"
  exit 0
fi

# 延迟 1 秒后打开浏览器，确保服务器已就绪
( sleep 1; open "${URL}" ) &

# 启动静态服务器（前台运行；关闭窗口或 Ctrl+C 即停止）
exec "$PY" -m http.server "$PORT" >/dev/null 2>&1
