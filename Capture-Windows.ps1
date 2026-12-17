$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (!$edge) { throw "Use Windows Snipping Tool to capture your dashboard." }
Invoke-RestMethod 'http://127.0.0.1:4000/api/desk' | Out-Null
$profile = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
& $edge --headless --disable-gpu "--user-data-dir=$profile" --window-size=1440,1050 --virtual-time-budget=5000 "--screenshot=$PSScriptRoot\docs\overview.png" http://127.0.0.1:4000 | Out-Null
