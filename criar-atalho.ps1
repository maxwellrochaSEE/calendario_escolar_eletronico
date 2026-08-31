# Cria um atalho na Area de Trabalho apontando para abrir.vbs, que inicia o sistema
# sem nenhuma janela de terminal visivel (so na primeira execucao, para acompanhar a
# instalacao/compilacao, uma janela aparece).
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbsPath = Join-Path $projectRoot "abrir.vbs"
$iconPath = Join-Path $projectRoot "frontend\public\favicon.ico"
$desktop = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktop "Calendario Escolar.lnk"

if (-not (Test-Path $vbsPath)) {
  Write-Host "Nao encontrei abrir.vbs em $projectRoot" -ForegroundColor Red
  exit 1
}

$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $vbsPath
$shortcut.WorkingDirectory = $projectRoot
$shortcut.WindowStyle = 7 # minimizado: evita qualquer flash de janela ao abrir
if (Test-Path $iconPath) {
  $shortcut.IconLocation = $iconPath
} else {
  Write-Host "Aviso: favicon.ico ainda nao foi gerado (rode iniciar.bat pelo menos uma vez antes)." -ForegroundColor Yellow
}
$shortcut.Description = "Calendario Escolar SEE-MG"
$shortcut.Save()

Write-Host "Atalho criado em: $shortcutPath" -ForegroundColor Green
