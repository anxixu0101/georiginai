@echo off
setlocal
pushd "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  start "" "dist\index.html"
) else (
  node.exe "tools\preview.cjs" --open
  if errorlevel 1 pause
)
popd
endlocal
