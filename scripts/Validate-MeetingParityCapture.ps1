[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$CaptureJson,
  [Parameter(Mandatory = $true)][ValidateSet('powershell','rust')][string]$ExpectedSource
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $CaptureJson -PathType Leaf)) { throw "Captura não encontrada: $CaptureJson" }
$capture = Get-Content -LiteralPath $CaptureJson -Raw -Encoding UTF8 | ConvertFrom-Json -Depth 100
if ($capture.schema -ne 'meetingpanel-parity-capture-v1') { throw 'Schema de captura inválido.' }
if ($capture.source -ne $ExpectedSource) { throw "Origem inválida: esperado $ExpectedSource." }
if (-not $capture.identity -or -not $capture.meeting) { throw 'Identidade ou objeto meeting ausente.' }
foreach ($field in @('year','week','type')) {
  if ($null -eq $capture.identity.$field -or $null -eq $capture.meeting.$field) { throw "Campo $field ausente." }
  if ([string]$capture.identity.$field -ne [string]$capture.meeting.$field) { throw "Campo $field divergente." }
}
if ([string]::IsNullOrWhiteSpace([string]$capture.identity.language)) { throw 'Idioma ausente.' }
Write-Host "Captura válida: $ExpectedSource — $($capture.identity.year)-W$($capture.identity.week) / $($capture.identity.type) / $($capture.identity.language)"
