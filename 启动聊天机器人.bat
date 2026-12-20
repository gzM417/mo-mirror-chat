@echo off
chcp 65001 >nul
cd /d "%~dp0"
tasklist /FI "IMAGENAME eq node.exe" 2>nul | find /I "node.exe" >nul
if errorlevel 1 (
    echo 正在启动服务器...
    start "魔镜聊天服务器" /min node server.js
    timeout /t 2 /nobreak >nul
)
start "" http://localhost:3000/mo.html
echo 已在浏览器打开。如果页面报错，请等 2 秒后刷新。
echo （黑色的服务器窗口是最小化的，用完聊天后再关闭它）
timeout /t 8 >nul