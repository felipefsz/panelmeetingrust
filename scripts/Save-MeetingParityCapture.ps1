[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)] [string] $InputJson,
    [Parameter(Mandatory = $true)] [string] $OutputJson,
    [Parameter(Mandatory = $true)] [ValidateSet('powershell', 'rust')] [string] $Source,
    [Parameter(Mandatory = $true)] [ValidateSet('midweek', 'weekend')] [string] $MeetingType,
    [Parameter(Mandatory = $true)] [ValidateRange(1, 53)] [int] $Week,
    [Parameter(Mandatory = $true)] [ValidateRange(1, 9999)] [int] $Year,
    [Parameter(Mandatory = $true)] [string] $Language
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $InputJson -PathType Leaf)) { throw "Arquivo de entrada não encontrado: $InputJson" }
$raw = Get-Content -LiteralPath $InputJson -Raw -Encoding UTF8
$meeting = $raw | ConvertFrom-Json -Depth 100
if ($meeting.meeting) { $meeting = $meeting.meeting }
if ([int]$meeting.year -ne $Year -or [int]$meeting.week -ne $Week) { throw 'Ano/semana do objeto não correspondem aos parâmetros informados.' }
if ([string]$meeting.type -ne $MeetingType) { throw 'Tipo do objeto não corresponde aos parâmetros informados.' }
$envelope = [ordered]@{
    schema = 'meetingpanel-parity-capture-v1'
    source = $Source
    capturedAt = [DateTime]::UtcNow.ToString('o')
    identity = [ordered]@{ year = $Year; week = $Week; type = $MeetingType; language = $Language }
    meeting = $meeting
}
$directory = Split-Path -Parent $OutputJson
if ($directory -and -not (Test-Path -LiteralPath $directory)) { New-Item -ItemType Directory -Path $directory -Force | Out-Null }
$envelope | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $OutputJson -Encoding UTF8
Write-Host "Captura $Source salva em $OutputJson"
