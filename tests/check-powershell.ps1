$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$files = @(
    (Join-Path $root 'Start-Panel.ps1'),
    (Join-Path $root 'Control-Panel.ps1')
) + (Get-ChildItem -LiteralPath (Join-Path $root 'src/server') -Filter '*.ps1' -File | Select-Object -ExpandProperty FullName)

$failures = @()
foreach ($file in $files) {
    $tokens = $null
    $errors = $null
    [void][System.Management.Automation.Language.Parser]::ParseFile($file, [ref]$tokens, [ref]$errors)
    if ($errors.Count -gt 0) { $failures += $errors }
}
if ($failures.Count -gt 0) {
    $failures | Format-List | Out-String | Write-Error
    exit 1
}
Write-Host "PowerShell syntax valid: $($files.Count) files."
