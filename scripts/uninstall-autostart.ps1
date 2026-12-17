$startup = [Environment]::GetFolderPath('Startup')
$linkPath = Join-Path $startup 'Barcode Scanner Agent.lnk'
if (Test-Path $linkPath) { Remove-Item $linkPath -Force; Write-Host 'Removed startup shortcut.' } else { Write-Host 'Startup shortcut was not found.' }
