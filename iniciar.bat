@echo off
setlocal
cd /d "%~dp0"

if not exist "node_modules" (
  echo ============================================
  echo  Instalando dependencias (primeira execucao)
  echo  Isso pode levar alguns minutos...
  echo ============================================
  call npm install
  if errorlevel 1 (
    echo Falha ao instalar dependencias. Verifique se o Node.js esta instalado.
    pause
    exit /b 1
  )
)

if not exist "frontend\dist" (
  echo ============================================
  echo  Compilando o aplicativo (primeira execucao)
  echo ============================================
  call npm run build
  if errorlevel 1 (
    echo Falha ao compilar o aplicativo.
    pause
    exit /b 1
  )
)

start "" /min powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0iniciar.ps1"

endlocal
