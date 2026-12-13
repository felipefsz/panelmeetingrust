$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$noticePath = Join-Path $root 'THIRD-PARTY-NOTICES.md'
$projectLicensePath = Join-Path $root 'LICENSE'
$requirements = @(
    @{ Path = 'src/web/vendor/plyr/LICENSE.txt'; Marker = 'Plyr' },
    @{ Path = 'src/web/vendor/qrcode/LICENSE.txt'; Marker = 'qrcode-generator' }
)

if (-not (Test-Path -LiteralPath $noticePath -PathType Leaf)) { throw 'THIRD-PARTY-NOTICES.md ausente.' }
if (-not (Test-Path -LiteralPath $projectLicensePath -PathType Leaf)) { throw 'LICENSE ausente.' }
$projectLicense = Get-Content -LiteralPath $projectLicensePath -Raw -Encoding UTF8
if ($projectLicense -notmatch '(?i)MIT License') { throw 'LICENSE do projeto nao parece MIT.' }
$notice = Get-Content -LiteralPath $noticePath -Raw -Encoding UTF8
if ($notice -notmatch '(?i)Playwright' -or $notice -notmatch '(?i)Apache-2\.0') { throw 'Aviso do Playwright ausente.' }
foreach ($requirement in $requirements) {
    $licensePath = Join-Path $root $requirement.Path
    if (-not (Test-Path -LiteralPath $licensePath -PathType Leaf)) { throw "Licença ausente: $($requirement.Path)." }
    if ($notice -notmatch [regex]::Escape([string]$requirement.Marker)) { throw "Aviso de terceiro ausente: $($requirement.Marker)." }
    $license = Get-Content -LiteralPath $licensePath -Raw -Encoding UTF8
    if ($license -notmatch '(?i)license|copyright') { throw "Arquivo de licença inválido: $($requirement.Path)." }
}

Write-Host 'Third-party license checks passed.'
