$projectRoot = Split-Path -Parent $PSScriptRoot
if ([IO.Path]::GetPathRoot($projectRoot) -ne 'D:\') {
  throw 'Рабочая копия Buildly должна находиться на диске D:'
}

$cacheRoot = 'D:\Development\Buildly-cache'
$env:TEMP = Join-Path $cacheRoot 'temp'
$env:TMP = $env:TEMP
$env:TMPDIR = $env:TEMP
$env:npm_config_cache = 'D:\npm-cache'
$env:EXPO_HOME = Join-Path $cacheRoot 'expo'
$env:ANDROID_HOME = Join-Path $cacheRoot 'android-sdk'
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:ANDROID_USER_HOME = Join-Path $cacheRoot 'android'
$env:ANDROID_AVD_HOME = Join-Path $env:ANDROID_USER_HOME 'avd'
$env:GRADLE_USER_HOME = Join-Path $cacheRoot 'gradle'

New-Item -ItemType Directory -Force -Path $env:TEMP, $env:npm_config_cache, $env:EXPO_HOME | Out-Null

foreach ($toolDirectory in @('platform-tools', 'emulator')) {
  $toolPath = Join-Path $env:ANDROID_HOME $toolDirectory
  if (Test-Path -LiteralPath $toolPath) { $env:Path = "$toolPath;$env:Path" }
}
