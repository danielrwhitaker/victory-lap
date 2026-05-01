Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$workspaceRoot = Split-Path -Parent $PSScriptRoot
Set-Location $workspaceRoot

function Invoke-Step {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Label,
    [Parameter(Mandatory = $true)]
    [scriptblock]$Action
  )

  Write-Host ""
  Write-Host "==> $Label"
  & $Action
}

function Assert-CommandSucceeded {
  param(
    [Parameter(Mandatory = $true)]
    [int]$ExitCode,
    [Parameter(Mandatory = $true)]
    [string]$Message
  )

  if ($ExitCode -ne 0) {
    throw $Message
  }
}

function Test-MobileExpoConfig {
  param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("preview", "showcase", "production")]
    [string]$Variant
  )

  Push-Location (Join-Path $workspaceRoot "apps/mobile")
  try {
    $env:APP_VARIANT = $Variant
    $env:EXPO_PUBLIC_APP_VARIANT = $Variant
    npx expo config --json | Out-Null
    Assert-CommandSucceeded -ExitCode $LASTEXITCODE -Message "Expo config failed for variant '$Variant'."
  } finally {
    Remove-Item Env:APP_VARIANT -ErrorAction SilentlyContinue
    Remove-Item Env:EXPO_PUBLIC_APP_VARIANT -ErrorAction SilentlyContinue
    Pop-Location
  }
}

Invoke-Step -Label "Build workspaces" -Action {
  npm run build
  Assert-CommandSucceeded -ExitCode $LASTEXITCODE -Message "Workspace build failed."
}

Invoke-Step -Label "Run API tests" -Action {
  npm run test:api
  Assert-CommandSucceeded -ExitCode $LASTEXITCODE -Message "API tests failed."
}

Invoke-Step -Label "Validate Expo config (preview)" -Action {
  Test-MobileExpoConfig -Variant "preview"
}

Invoke-Step -Label "Validate Expo config (showcase)" -Action {
  Test-MobileExpoConfig -Variant "showcase"
}

Invoke-Step -Label "Validate Expo config (production)" -Action {
  Test-MobileExpoConfig -Variant "production"
}

Invoke-Step -Label "Check production dependency audit" -Action {
  npm audit --omit=dev
  Assert-CommandSucceeded -ExitCode $LASTEXITCODE -Message "Production dependency audit failed."
}

Write-Host ""
Write-Host "Release coding checks passed."
