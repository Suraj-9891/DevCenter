param(
  [string]$HostName = "",
  [int]$VersionCode = 0,
  [string]$VersionName = ""
)

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
$env:ANDROID_HOME = "C:\Android\Sdk"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"

$gradlePropsPath = Join-Path $scriptDir "gradle.properties"
$propsContent = Get-Content $gradlePropsPath -Raw

$utf8NoBom = New-Object System.Text.UTF8Encoding $false
if ($HostName) {
  $cleanHost = $HostName.Trim() -replace "^https?://", "" -replace "/+$", ""
  $propsContent = $propsContent -replace "TWA_HOST_NAME=.*", "TWA_HOST_NAME=$cleanHost"
  $shortcutsPath = Join-Path $scriptDir "app\src\main\res\xml\shortcuts.xml"
  if (Test-Path $shortcutsPath) {
    $sc = Get-Content $shortcutsPath -Raw
    $sc = $sc -replace "https://[^/""]+/", "https://$cleanHost/"
    [System.IO.File]::WriteAllText($shortcutsPath, $sc, $utf8NoBom)
  }
}
if ($VersionCode -gt 0) {
  $propsContent = $propsContent -replace "APP_VERSION_CODE=.*", "APP_VERSION_CODE=$VersionCode"
}
if ($VersionName) {
  $propsContent = $propsContent -replace "APP_VERSION_NAME=.*", "APP_VERSION_NAME=$VersionName"
}
[System.IO.File]::WriteAllText($gradlePropsPath, $propsContent, $utf8NoBom)

# Ensure Gradle 8.10.2 is available locally
$gradleBin = Join-Path $scriptDir ".gradle-dist\gradle-8.10.2\bin\gradle.bat"
if (!(Test-Path $gradleBin)) {
  $distDir = Join-Path $scriptDir ".gradle-dist"
  New-Item -ItemType Directory -Force -Path $distDir | Out-Null
  $zipPath = Join-Path $distDir "gradle-8.10.2-bin.zip"
  if (!(Test-Path $zipPath)) {
    Write-Host "Downloading Gradle 8.10.2..."
    Invoke-WebRequest -Uri "https://services.gradle.org/distributions/gradle-8.10.2-bin.zip" -OutFile $zipPath
  }
  Expand-Archive -Path $zipPath -DestinationPath $distDir -Force
}

Write-Host "Building signed Play Store .aab via Gradle..."
& $gradleBin --no-daemon clean bundleRelease
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$srcAab = Join-Path $scriptDir "app\build\outputs\bundle\release\app-release.aab"
if (!(Test-Path $srcAab)) {
  throw "Missing bundleRelease output at $srcAab"
}

$outDir = Join-Path $scriptDir "output"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$destAab = Join-Path $outDir "hubcenter-release.aab"
Copy-Item -Path $srcAab -Destination $destAab -Force

Write-Host "Verifying signature with jarsigner..."
& "$env:JAVA_HOME\bin\jarsigner.exe" -verify -verbose -certs $destAab | Select-String "jar verified"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$sizeMb = [math]::Round((Get-Item $destAab).Length / 1MB, 2)
Write-Host "SUCCESS: Signed Play Store bundle ready at $destAab ($sizeMb MB)"
