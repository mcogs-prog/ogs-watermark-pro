# Instalator wtyczki OGŚ Watermark PRO v3.0.0 do Adobe Photoshop (Windows)
# Uruchom w PowerShellu jako Administrator
$src = Join-Path $PSScriptRoot "plugin"
$psDirs = Get-ChildItem "C:\Program Files\Adobe" -Directory -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -like "Adobe Photoshop*" }

if (-not $psDirs) {
    Write-Host "Nie znaleziono instalacji Adobe Photoshop w C:\Program Files\Adobe." -ForegroundColor Red
    exit 1
}

foreach ($ps in $psDirs) {
    $plugIns = Join-Path $ps.FullName "Plug-ins"
    New-Item -ItemType Directory -Force -Path $plugIns | Out-Null
    $dest = Join-Path $plugIns "OGS_Watermark_UXP"
    if (Test-Path $dest) { Remove-Item -Recurse -Force $dest }
    Copy-Item -Path "$src\*" -Destination $dest -Recurse -Force
    Write-Host "Zainstalowano w: $dest" -ForegroundColor Green
}