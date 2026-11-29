
@echo off
setlocal EnableExtensions
title VEDRA - Auto Deploy (ngrok)

if /i "%~1"=="--inner" goto :inner

start "VEDRA Deploy" cmd /k ""%~f0" --inner"
exit /b

:inner
set "SELF=%~f0"

echo.
echo ===== Starting PowerShell deploy =====
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$f=$env:SELF;" ^
  "$a=Get-Content -LiteralPath $f;" ^
  "$i=[array]::IndexOf($a,'#<POWERSHELL>');" ^
  "if($i -lt 0){Write-Host 'PowerShell section missing' -ForegroundColor Red; exit 2};" ^
  "$tmp=Join-Path $env:TEMP ('VedraAutoDeploy-' + [guid]::NewGuid().ToString('N') + '.ps1');" ^
  "$scriptExit=0;" ^
  "try {" ^
  "  $a[($i+1)..($a.Length-1)] | Set-Content -LiteralPath $tmp -Encoding UTF8;" ^
  "  & $tmp;" ^
  "  if($null -ne $LASTEXITCODE){$scriptExit=$LASTEXITCODE}" ^
  "} catch {" ^
  "  Write-Host '';" ^
  "  Write-Host '===== ERROR =====' -ForegroundColor Red;" ^
  "  Write-Host $_ -ForegroundColor Red;" ^
  "  Write-Host '=================' -ForegroundColor Red;" ^
  "  $scriptExit=1" ^
  "} finally {" ^
  "  Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue" ^
  "};" ^
  "exit $scriptExit"

set "EXITCODE=%ERRORLEVEL%"

echo.
echo ===== Exit code: %EXITCODE% =====
echo.
echo Press any key to close this window...
pause >nul
exit /b %EXITCODE%


#<POWERSHELL>
$ErrorActionPreference = 'Stop'

$env:VERCEL_DISABLE_UPDATE_CHECK = '1'
$env:CI = '1'

# ============================================================
# إعدادات المشروع
# ============================================================
$projectName = 'vedra'
$apiDir = 'D:\OnlinePlantStore.API'
$frontendDir = 'D:\OnlinePlantStore.Frontend'
$port = 5170
$stateFile = Join-Path $env:TEMP 'VedraDeploy.state.json'

$ngrokDomain = 'kilogram-parabola-showing.ngrok-free.dev'
$apiBaseUrl = "https://$ngrokDomain/api"
$siteUrl = 'https://vedra-olive.vercel.app'

Write-Host '===== VEDRA AUTO DEPLOY =====' -ForegroundColor Cyan
Write-Host "API Dir      : $apiDir"
Write-Host "Frontend Dir : $frontendDir"
Write-Host "Port         : $port"
Write-Host "API URL      : $apiBaseUrl"

# ============================================================
# 0. التحقق من إعدادات ImageKit
# ============================================================
Write-Host ''
Write-Host '[0/6] Checking ImageKit settings...' -ForegroundColor Yellow

$imageKitEndpoint = [Environment]::GetEnvironmentVariable('ImageKit__UrlEndpoint', 'User')
$imageKitPublicKey = [Environment]::GetEnvironmentVariable('ImageKit__PublicKey', 'User')
$imageKitPrivateKey = [Environment]::GetEnvironmentVariable('ImageKit__PrivateKey', 'User')

if ([string]::IsNullOrWhiteSpace($imageKitEndpoint)) {
    throw 'ImageKit UrlEndpoint is missing in Windows User environment variables.'
}

if ([string]::IsNullOrWhiteSpace($imageKitPublicKey) -or $imageKitPublicKey -match '\?') {
    throw 'ImageKit PublicKey is missing or still contains a placeholder.'
}

if ([string]::IsNullOrWhiteSpace($imageKitPrivateKey) -or
    $imageKitPrivateKey -match '\?' -or
    $imageKitPrivateKey -match 'PRIVATE_KEY') {
    throw 'ImageKit PrivateKey is missing or still contains a placeholder. Save your NEW private key first.'
}

if ($imageKitEndpoint.TrimEnd('/') -ne 'https://ik.imagekit.io/verda1store') {
    throw 'ImageKit UrlEndpoint does not match the expected endpoint.'
}

# تمرير الإعدادات للـ API والعمليات التي سيشغلها السكربت
$env:ImageKit__UrlEndpoint = $imageKitEndpoint
$env:ImageKit__PublicKey = $imageKitPublicKey
$env:ImageKit__PrivateKey = $imageKitPrivateKey

Write-Host 'ImageKit settings found successfully.' -ForegroundColor Green

# ============================================================
# التحقق من المجلدات والأدوات
# ============================================================
if (!(Test-Path $apiDir)) {
    throw "API directory not found: $apiDir"
}

if (!(Test-Path $frontendDir)) {
    throw "Frontend directory not found: $frontendDir"
}

$vercelCommand = Get-Command vercel -ErrorAction SilentlyContinue
$ngrokCommand = Get-Command ngrok -ErrorAction SilentlyContinue
$gitCommand = Get-Command git -ErrorAction SilentlyContinue
$dotnetCommand = Get-Command dotnet -ErrorAction SilentlyContinue

if (!$vercelCommand) { throw 'Vercel CLI not found.' }
if (!$ngrokCommand) { throw 'ngrok not found.' }
if (!$gitCommand) { throw 'Git not found.' }
if (!$dotnetCommand) { throw '.NET SDK not found.' }

# ============================================================
# 1. رفع التعديلات على GitHub
# ============================================================
Write-Host ''
Write-Host '[1/6] Pushing to GitHub...' -ForegroundColor Yellow

Push-Location $frontendDir
try {
    git add .
    if ($LASTEXITCODE -ne 0) {
        throw 'git add failed.'
    }

    git commit -m "Auto Deploy: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"

    if ($LASTEXITCODE -ne 0) {
        Write-Host 'No changes to commit or commit failed.' -ForegroundColor Yellow
    }

    git push origin main

    if ($LASTEXITCODE -ne 0) {
        throw 'GitHub push failed.'
    }

    Write-Host 'GitHub push completed.' -ForegroundColor Green
}
finally {
    Pop-Location
}

# ============================================================
# 2. بناء API
# ============================================================
Write-Host ''
Write-Host '[2/6] Building API...' -ForegroundColor Yellow

Push-Location $apiDir
try {
    dotnet build -c Release

    if ($LASTEXITCODE -ne 0) {
        throw 'dotnet build failed.'
    }

    Write-Host 'API build completed.' -ForegroundColor Green
}
finally {
    Pop-Location
}

# ============================================================
# 3. تشغيل API
# ============================================================
Write-Host ''
Write-Host '[3/6] Starting API...' -ForegroundColor Yellow

Get-Process -Name 'OnlinePlantStore.API' -ErrorAction SilentlyContinue |
    Stop-Process -Force

Start-Sleep -Seconds 2

Start-Process -FilePath 'cmd.exe' -ArgumentList @(
    '/k',
    "cd /d `"$apiDir`" && dotnet run -c Release --no-build --urls http://0.0.0.0:$port"
)

$apiReady = $false

for ($n = 0; $n -lt 30; $n++) {
    Start-Sleep -Seconds 2

    try {
        $null = Invoke-RestMethod "http://localhost:$port/api/products" -TimeoutSec 3
        $apiReady = $true
        break
    }
    catch {}
}

if (!$apiReady) {
    throw 'API did not respond. Check the API CMD window.'
}

Write-Host 'API is ready.' -ForegroundColor Green

# ============================================================
# 4. تشغيل ngrok
# ============================================================
Write-Host ''
Write-Host '[4/6] Starting ngrok...' -ForegroundColor Yellow

Get-Process -Name 'ngrok' -ErrorAction SilentlyContinue |
    Stop-Process -Force

Start-Sleep -Seconds 2

Start-Process -FilePath 'cmd.exe' -ArgumentList @(
    '/k',
    "ngrok http $port --domain=$ngrokDomain"
)

Start-Sleep -Seconds 5

Write-Host "ngrok started: $ngrokDomain" -ForegroundColor Green

# ============================================================
# 5. تحديث Vercel Environment
# ============================================================
Write-Host ''
Write-Host '[5/6] Updating Vercel environment...' -ForegroundColor Yellow

$envFile = Join-Path $frontendDir '.env.production'

"VITE_API_URL=$apiBaseUrl" |
    Set-Content -LiteralPath $envFile -Encoding UTF8

Push-Location $frontendDir
try {
    Write-Host 'Removing old Vercel environment variable...' -ForegroundColor Yellow

    vercel env rm VITE_API_URL production -y 2>&1 |
        ForEach-Object { Write-Host "  $_" }

    Write-Host 'Adding Vercel environment variable...' -ForegroundColor Yellow

    $apiBaseUrl | vercel env add VITE_API_URL production --type config 2>&1 |
        ForEach-Object { Write-Host "  $_" }

    Write-Host 'Vercel environment command completed.' -ForegroundColor Green
}
catch {
    Write-Host "Vercel environment warning: $_" -ForegroundColor Yellow
    Write-Host 'The .env.production file is available as a fallback.' -ForegroundColor Yellow
}
finally {
    Pop-Location
}

# ============================================================
# 6. النشر على Vercel
# ============================================================
Write-Host ''
Write-Host '[6/6] Deploying to Vercel...' -ForegroundColor Yellow

Push-Location $frontendDir
try {
    vercel --prod --yes

    if ($LASTEXITCODE -ne 0) {
        throw 'Vercel deployment failed.'
    }

    Write-Host 'Vercel deployment completed.' -ForegroundColor Green
}
finally {
    Pop-Location
}

# ============================================================
# حفظ حالة النشر وفتح الموقع
# ============================================================
$newState = [pscustomobject]@{
    ProjectName = $projectName
    ApiUrl = $apiBaseUrl
    Port = $port
    ImageKitEndpoint = $imageKitEndpoint
    UpdatedAt = (Get-Date).ToString('o')
}

$newState |
    ConvertTo-Json |
    Set-Content -LiteralPath $stateFile -Encoding UTF8

Start-Process $siteUrl

Write-Host ''
Write-Host '===== DEPLOYMENT FINISHED =====' -ForegroundColor Green
Write-Host "Frontend   : $siteUrl"
Write-Host "Backend    : $apiBaseUrl"
Write-Host "ImageKit   : $imageKitEndpoint"
Write-Host "Vercel     : $projectName"
Write-Host ''
Write-Host 'Keep API and ngrok running.'
exit 0
