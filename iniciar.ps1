# Sobe o servidor local sem janela visivel e abre o Calendario Escolar como se fosse
# um programa do Windows (janela maximizada, sem barra de enderecos/abas do navegador).
# A janela abre IMEDIATAMENTE com uma splash local (loading.html, um arquivo estatico que nao
# depende do servidor) para dar feedback visual instantaneo — sem isso, o usuario ficava varios
# segundos sem ver nada na tela enquanto o Node subia, e parecia que o app nao tinha iniciado.
# A propria splash (via JavaScript) fica checando o servidor e troca para o app de verdade assim
# que ele responder, na mesma janela.
$root = $PSScriptRoot
Set-Location $root

$logPath = Join-Path $env:TEMP "CalendarioEscolar_launch.log"
function Log($msg) {
  try { "$(Get-Date -Format 'HH:mm:ss.fff') $msg" | Out-File -FilePath $logPath -Append -Encoding utf8 } catch {}
}
Log "=== iniciar.ps1 start ==="

$serverProcess = Start-Process -FilePath "node" -ArgumentList "backend/dist/server.js" `
  -WorkingDirectory $root -WindowStyle Hidden -PassThru
Log "node iniciado (PID $($serverProcess.Id))"

$loadingPath = Join-Path $root "loading.html"
$loadingUrl = "file:///" + ($loadingPath -replace '\\', '/')

$candidates = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LocalAppData\Google\Chrome\Application\chrome.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
)
$browserExe = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1

Add-Type @"
using System;
using System.Runtime.InteropServices;

public class ForegroundHelper {
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);
    [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();

    public static IntPtr FindVisibleWindowForProcess(int pid) {
        IntPtr found = IntPtr.Zero;
        EnumWindows(delegate (IntPtr hWnd, IntPtr lParam) {
            uint windowPid;
            GetWindowThreadProcessId(hWnd, out windowPid);
            if (windowPid == (uint)pid && IsWindowVisible(hWnd)) {
                found = hWnd;
                return false;
            }
            return true;
        }, IntPtr.Zero);
        return found;
    }

    public static void ForceForegroundMaximized(IntPtr hWnd) {
        uint dummyProcessId;
        uint targetThread = GetWindowThreadProcessId(hWnd, out dummyProcessId);
        uint currentThread = GetCurrentThreadId();
        AttachThreadInput(currentThread, targetThread, true);
        ShowWindow(hWnd, 3); // SW_MAXIMIZE
        BringWindowToTop(hWnd);
        SetForegroundWindow(hWnd);
        AttachThreadInput(currentThread, targetThread, false);
    }
}
"@

if ($browserExe) {
  # --app abre sem barra de enderecos/abas; --start-maximized ocupa a tela toda.
  # Um perfil proprio (--user-data-dir) evita conflito com uma janela normal do mesmo navegador ja aberta.
  # Aponta para a splash local (loading.html) em vez de esperar o servidor: abre na hora.
  $profileDir = Join-Path $env:LOCALAPPDATA "CalendarioEscolar\BrowserProfile"
  $browserProcess = Start-Process -FilePath $browserExe -PassThru -ArgumentList @(
    "--app=$loadingUrl",
    "--start-maximized",
    "--user-data-dir=$profileDir"
  )
  Log "navegador iniciado com splash local (PID $($browserProcess.Id))"

  # Traz a janela para frente e maximizada: o processo pode nascer em segundo plano
  # dependendo de como foi disparado (ex.: via atalho -> vbs -> bat -> powershell).
  $targetHwnd = [IntPtr]::Zero
  for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Milliseconds 300
    $targetHwnd = [ForegroundHelper]::FindVisibleWindowForProcess($browserProcess.Id)
    if ($targetHwnd -ne [IntPtr]::Zero) { break }
  }
  if ($targetHwnd -ne [IntPtr]::Zero) {
    [ForegroundHelper]::ForceForegroundMaximized($targetHwnd)
  }
  Log "janela em primeiro plano (hwnd=$targetHwnd)"

  Wait-Process -Id $browserProcess.Id
} else {
  Start-Process $loadingUrl
  Write-Host "Nao encontrei Chrome nem Edge instalados; abri no navegador padrao."
  Write-Host "Feche esta janela quando terminar de usar o Calendario Escolar, para encerrar o servidor."
  Read-Host "Pressione Enter para encerrar o servidor"
}

Log "encerrando servidor"
Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue
Log "=== iniciar.ps1 fim ==="
