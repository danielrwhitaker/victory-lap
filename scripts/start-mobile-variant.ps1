param(
  [Parameter(Mandatory = $true)]
  [string]$Variant,
  [int]$Port = 8088
)

function Get-PreferredIPv4Address {
  $wifiAddress = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object {
      $_.InterfaceAlias -eq "Wi-Fi" -and
      $_.IPAddress -notlike "169.254*" -and
      $_.IPAddress -notlike "127.*"
    } |
    Sort-Object SkipAsSource |
    Select-Object -First 1 -ExpandProperty IPAddress

  if ($wifiAddress) {
    return $wifiAddress
  }

  $fallbackAddress = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object {
      $_.IPAddress -notlike "169.254*" -and
      $_.IPAddress -notlike "127.*"
    } |
    Sort-Object SkipAsSource |
    Select-Object -First 1 -ExpandProperty IPAddress

  return $fallbackAddress
}

$workspaceRoot = Split-Path -Parent $PSScriptRoot
Set-Location $workspaceRoot

$detectedIp = Get-PreferredIPv4Address
if (-not $detectedIp) {
  throw "Unable to determine a local IPv4 address for Expo LAN mode."
}

$env:APP_VARIANT = $Variant
$env:EXPO_PUBLIC_APP_VARIANT = $Variant

if (-not $env:EXPO_PUBLIC_API_BASE_URL) {
  $env:EXPO_PUBLIC_API_BASE_URL = "http://$detectedIp`:4000"
}

$env:REACT_NATIVE_PACKAGER_HOSTNAME = $detectedIp

Write-Host "Starting $Variant mobile session"
Write-Host "API base URL: $env:EXPO_PUBLIC_API_BASE_URL"
Write-Host "Packager host: $env:REACT_NATIVE_PACKAGER_HOSTNAME"
Write-Host "Port: $Port"

npm --workspace apps/mobile run dev:go -- --clear --lan --port $Port
