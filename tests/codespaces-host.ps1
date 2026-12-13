$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '../src/server/RuntimeSettings.ps1')
$names = @('CODESPACES', 'CODESPACE_NAME', 'GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN', 'PANEL_HOST', 'PANEL_PORT')
$saved = @{}
foreach ($name in $names) { $saved[$name] = [Environment]::GetEnvironmentVariable($name) }
$tempRoot = Join-Path ([IO.Path]::GetTempPath()) ("meetingpanel-runtime-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tempRoot | Out-Null
try {
    foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $null) }
    $local = Resolve-PanelRuntimeSettings -Root $tempRoot
    if ($local.ListenerPrefix -ne 'http://127.0.0.1:9387/') { throw 'O prefixo local padrão foi alterado.' }
    if ($local.IsCodespaces) { throw 'O modo Codespaces não deveria estar ativo.' }
    if (-not (Test-PanelRequestHost -HostHeader '127.0.0.1:9387' -AllowedHosts $local.AllowedHosts)) { throw 'O host local deveria ser aceito.' }
    if (Test-PanelRequestHost -HostHeader 'localhost:9387' -AllowedHosts $local.AllowedHosts) { throw 'Host local não configurado foi aceito.' }
    [Environment]::SetEnvironmentVariable('CODESPACES', 'true')
    [Environment]::SetEnvironmentVariable('CODESPACE_NAME', 'sample-codespace-123')
    [Environment]::SetEnvironmentVariable('GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN', 'app.github.dev')
    $remote = Resolve-PanelRuntimeSettings -Root $tempRoot -Port 9387
    $expected = 'sample-codespace-123-9387.app.github.dev'
    if ($remote.ListenerPrefix -ne 'http://+:9387/') { throw 'O listener do Codespaces não usa o prefixo esperado.' }
    if (-not (Test-PanelRequestHost -HostHeader $expected -AllowedHosts $remote.AllowedHosts)) { throw 'O domínio encaminhado esperado foi rejeitado.' }
    if (-not (Test-PanelRequestHost -HostHeader '127.0.0.1:9387' -AllowedHosts $remote.AllowedHosts)) { throw 'O acesso local deveria continuar permitido.' }
    if (Test-PanelRequestHost -HostHeader 'sample-codespace-123-9387.app.github.dev.evil.test' -AllowedHosts $remote.AllowedHosts) { throw 'Um domínio com sufixo malicioso foi aceito.' }
    if (Test-PanelRequestHost -HostHeader 'sample-codespace-123-9387.app.github.dev:443' -AllowedHosts $remote.AllowedHosts) { throw 'Um host com porta inesperada foi aceito.' }
    [Environment]::SetEnvironmentVariable('CODESPACE_NAME', $null)
    $failedClosed = $false
    try { [void](Resolve-PanelRuntimeSettings -Root $tempRoot -Port 9387) } catch { $failedClosed = $true }
    if (-not $failedClosed) { throw 'O modo Codespaces deveria falhar fechado sem as variáveis de domínio.' }
    Write-Host 'Codespaces host allowlist checks passed.'
}
finally {
    foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $saved[$name]) }
    Remove-Item -LiteralPath $tempRoot -Recurse -Force -ErrorAction SilentlyContinue
}
