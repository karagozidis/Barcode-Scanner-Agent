$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$startup = [Environment]::GetFolderPath('Startup')
$linkPath = Join-Path $startup 'Barcode Scanner Agent.lnk'
$wsh = New-Object -ComObject WScript.Shell
$link = $wsh.CreateShortcut($linkPath)
$link.TargetPath = 'wscript.exe'
$link.Arguments = '"' + (Join-Path $project 'scripts\start-hidden.vbs') + '"'
$link.WorkingDirectory = $project
$link.WindowStyle = 7
$link.Save()
Write-Host "Installed startup shortcut: $linkPath"
