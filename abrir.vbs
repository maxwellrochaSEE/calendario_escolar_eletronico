' Inicia o Calendario Escolar sem nenhuma janela de terminal visivel.
' Na primeira execucao (instalando/compilando dependencias), deixa o terminal visivel
' para acompanhar o progresso, via iniciar.bat. Nas proximas, pula direto para o
' iniciar.ps1 (menos um passo na cadeia, para abrir mais rapido).
Dim fso, shell, scriptDir, precisaConfigurar

Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)

precisaConfigurar = (Not fso.FolderExists(scriptDir & "\node_modules")) _
  Or (Not fso.FolderExists(scriptDir & "\frontend\dist"))

If precisaConfigurar Then
  ' 1 = janela normal, True = espera terminar antes de encerrar este script
  shell.Run """" & scriptDir & "\iniciar.bat""", 1, True
Else
  ' 0 = oculto, False = nao espera (o iniciar.ps1 continua rodando em segundo plano)
  shell.Run "powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & scriptDir & "\iniciar.ps1""", 0, False
End If
