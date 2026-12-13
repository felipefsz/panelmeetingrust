$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$docs = @(
    'README.md',
    'AGENTS.md',
    'CLAUDE.md',
    'LICENSE',
    'SECURITY.md',
    'THIRD-PARTY-NOTICES.md',
    'docs/PROJECT.md',
    'docs/ROADMAP.md',
    'docs/TECHNICAL-DOCUMENTATION.md',
    'docs/STREAM-DECK.md'
)

foreach ($name in $docs) {
    $path = Join-Path $root $name
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Missing documentation file: $name" }
    $bytes = [IO.File]::ReadAllBytes($path)
    if ($bytes.Length -gt 2 -and $bytes[0] -eq 0xFF -and $bytes[1] -eq 0xFE) { throw "UTF-16 document is not supported: $name" }
    if ($bytes.Length -gt 2 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) { throw "Unnecessary BOM in document: $name" }
    [void](Get-Content -LiteralPath $path -Raw -Encoding UTF8)
}

$start = Get-Content -LiteralPath (Join-Path $root 'Start-Panel.ps1') -Raw -Encoding UTF8
$package = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$panel = Get-Content -LiteralPath (Join-Path $root 'src/web/panel.html') -Raw -Encoding UTF8
$appInfo = Get-Content -LiteralPath (Join-Path $root 'config/app.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$runtimeVersion = [string]$appInfo.version
if ($start -notmatch 'PublicVersion\s*=\s*\[string\]\$script:AppInfo\.version') { throw 'Start-Panel.ps1 must read the public version from config/app.json.' }
$panelVersion = [regex]::Match($panel, 'class="app-version"[^>]*>v(?<version>[^<]+)').Groups['version'].Value
if (-not $runtimeVersion -or $package.version -ne $runtimeVersion -or $panelVersion -ne $runtimeVersion) {
    throw 'Version differs between runtime, package.json and panel.html.'
}

$technical = Get-Content -LiteralPath (Join-Path $root 'docs/TECHNICAL-DOCUMENTATION.md') -Raw -Encoding UTF8
$routes = @(
    '/api/health', '/api/state', '/api/video/state', '/api/sources/status',
    '/api/catalog/status', '/api/catalog/refresh', '/api/languages', '/api/settings',
    '/api/notification', '/api/refresh', '/api/timer', '/api/speaker', '/api/program',
    '/api/action', '/api/preflight', '/api/shutdown', '/api/video', '/api/video/upload', '/api/meeting-type',
    '/api/import-playlist', '/api/import-playlist/upload', '/api/import-playlist/commit',
    '/panel.html', '/overlay.html', '/robots.txt', '/favicon.ico', '/cache/*', '404'
)
foreach ($route in $routes) {
    if ($technical -notmatch [regex]::Escape($route)) { throw "Route not documented: $route" }
}

$allDocs = ($docs | ForEach-Object { Get-Content -LiteralPath (Join-Path $root $_) -Raw -Encoding UTF8 }) -join "`n"
if ($allDocs -match '(?i)C:\\Users\\|C:/Users/') { throw 'Personal computer path found in documentation.' }
foreach ($staleClaim in @('api/update', 'api/weekend-talk', 'Todas as rotas retornam JSON', 'todas as rotas retornam JSON', '9397')) {
    if ($allDocs -match [regex]::Escape($staleClaim)) { throw "Stale documentation claim: $staleClaim" }
}
if ($allDocs -match '(?m)^\s*\|\s*/api/update\s*\|' -or $allDocs -match '(?m)^\s*\|\s*/api/weekend-talk\s*\|') {
    throw 'Unimplemented endpoint is documented as functional.'
}

foreach ($required in @('LICENSE', 'SECURITY.md', 'THIRD-PARTY-NOTICES.md', 'CLAUDE.md')) {
    if (-not (Test-Path -LiteralPath (Join-Path $root $required) -PathType Leaf)) { throw "Required governance file missing: $required" }
}

Write-Host 'Documentation checks passed.'
