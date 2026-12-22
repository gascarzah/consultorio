# Levanta backend y frontend en la misma consola (PowerShell).
# Uso: .\scripts\start-dev.ps1

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$BackendDir = Join-Path $Root "backend"
$FrontendDir = Join-Path $Root "frontend"

if (-not (Test-Path (Join-Path $BackendDir ".env"))) {
    Write-Warning "Falta backend\.env"
    $example = Join-Path $BackendDir ".env.example"
    if (Test-Path $example) { Copy-Item $example (Join-Path $BackendDir ".env") }
}

if (-not (Test-Path (Join-Path $FrontendDir ".env"))) {
    $example = Join-Path $FrontendDir ".env.example"
    if (Test-Path $example) { Copy-Item $example (Join-Path $FrontendDir ".env") }
}

if (-not (Test-Path (Join-Path $FrontendDir "node_modules"))) {
    Write-Host "Instalando dependencias del frontend..."
    Push-Location $FrontendDir
    npm ci
    Pop-Location
}

$WhisperDir = Join-Path $Root "whisper-service"
$whisperPy = Join-Path $WhisperDir ".venv\Scripts\python.exe"
$whisperInstalar = Join-Path $WhisperDir "instalar.bat"
if (-not (Test-Path $whisperPy) -and (Test-Path $whisperInstalar)) {
    Write-Host "[start-dev] Instalando dependencias de whisper-service por primera vez..."
    & cmd.exe /c "`"$whisperInstalar`""
}

# Gradle 8.12 no soporta Java 25: si no hay JAVA_HOME, usar un JDK 21 instalado.
if (-not $env:JAVA_HOME) {
    $jdk = Get-ChildItem "C:\Program Files\Java", "C:\Program Files\Eclipse Adoptium" -Directory -Filter "jdk-21*" -ErrorAction SilentlyContinue |
        Sort-Object Name -Descending | Select-Object -First 1
    if ($jdk) { $env:JAVA_HOME = $jdk.FullName }
}
Write-Host "[start-dev] Java del backend: $env:JAVA_HOME"
Write-Host "[start-dev] Arrancando backend (Spring Boot, puerto 8080)..."
$backendJob = Start-Job -ScriptBlock {
    Set-Location $using:BackendDir
    & .\gradlew.bat --no-daemon bootRun
}

Write-Host "[start-dev] Arrancando frontend (Vite, puerto 5173)..."
$frontendJob = Start-Job -ScriptBlock {
    Set-Location $using:FrontendDir
    npm run dev
}

# Dictado por voz local: solo si ya se ejecutó whisper-service\instalar.bat
$whisperJob = $null
$whisperPy = Join-Path $WhisperDir ".venv\Scripts\python.exe"
if (Test-Path $whisperPy) {
    Write-Host "[start-dev] Arrancando whisper (dictado por voz, puerto 8001)..."
    $whisperJob = Start-Job -ScriptBlock {
        Set-Location $using:WhisperDir
        & $using:whisperPy -m app.main
    }
}
else {
    Write-Host "[start-dev] Whisper no instalado: se omite (ejecuta whisper-service\instalar.bat para el dictado por voz)."
}

Write-Host ""
Write-Host "=========================================="
Write-Host "  Consultorio — entorno de desarrollo"
Write-Host "=========================================="
Write-Host "  API:     http://localhost:8080/consultorio/"
Write-Host "  UI:      http://localhost:5173"
if ($whisperJob) {
    Write-Host "  Whisper: http://127.0.0.1:8001"
}
Write-Host "=========================================="
Write-Host "  Logs en segundo plano. Ctrl+C para salir."
Write-Host ""

try {
    while ($true) {
        $jobs = @($backendJob, $frontendJob) + @($whisperJob | Where-Object { $_ })
        Receive-Job $jobs -ErrorAction SilentlyContinue | ForEach-Object { Write-Host $_ }
        if ($backendJob.State -eq "Failed" -or $frontendJob.State -eq "Failed") { break }
        Start-Sleep -Seconds 1
    }
}
finally {
    Write-Host "[start-dev] Deteniendo servicios..."
    $jobs = @($backendJob, $frontendJob) + @($whisperJob | Where-Object { $_ })
    Stop-Job $jobs -ErrorAction SilentlyContinue
    Remove-Job $jobs -Force -ErrorAction SilentlyContinue
}
