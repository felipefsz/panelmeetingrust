[CmdletBinding()]
param(
    [ValidateSet('start', 'health', 'open', 'overlay', 'refresh', 'info', 'shutdown')]
    [string]$Action = 'info',
    [ValidateRange(0, 65535)]
    [int]$Port = 0,
    [string]$BindAddress = ''
)

$ErrorActionPreference = 'Stop'
# Identity (id, display name, version) comes from config/app.json, shared with the server.
$appInfo = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'config/app.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$utf8 = [Text.UTF8Encoding]::new($false)
[Console]::InputEncoding = $utf8
[Console]::OutputEncoding = $utf8
$OutputEncoding = $utf8
$appRoot = $PSScriptRoot
. (Join-Path $appRoot 'src/server/RuntimeSettings.ps1')
$runtimeSettings = Resolve-PanelRuntimeSettings -Root $appRoot -Port $Port -BindAddress $BindAddress
$Port = $runtimeSettings.Port
$baseUrl = "http://127.0.0.1:$Port"

function Invoke-LocalApi {
    param([string]$Path, [string]$Method = 'Get', [int]$TimeoutSeconds = 4)
    if ($Method -eq 'Get') {
        return Invoke-RestMethod -Uri "$baseUrl$Path" -Method Get -TimeoutSec $TimeoutSeconds -UseBasicParsing
    }
    return Invoke-RestMethod -Uri "$baseUrl$Path" -Method $Method -ContentType 'application/json' -Body '{}' -TimeoutSec 10 -UseBasicParsing
}

function Get-RunningPanelHealth {
    try { return Invoke-LocalApi -Path '/api/health' -TimeoutSeconds 1 }
    catch { return $null }
}

function Stop-LegacyPanel {
    param([object]$Health)

    if (-not $Health -or $Health.appId -and $Health.appId -ne $appInfo.id) {
        throw "A porta $Port já está sendo usada por outro serviço."
    }
    try { [void](Invoke-LocalApi -Path '/api/shutdown' -Method 'Post' -TimeoutSeconds 2) } catch { }
    for ($attempt = 0; $attempt -lt 50; $attempt++) {
        Start-Sleep -Milliseconds 100
        if (-not (Get-RunningPanelHealth)) { return }
    }
    throw 'A versão antiga do servidor não encerrou dentro do tempo esperado.'
}

try {
    switch ($Action) {
        'start' {
            $serverPath = Join-Path $PSScriptRoot 'Start-Panel.ps1'
            $existingHealth = Get-RunningPanelHealth
            if ($existingHealth -and $existingHealth.ok) {
                $hasCurrentCapabilities = $existingHealth.appId -eq $appInfo.id -and [int]$existingHealth.apiVersion -ge 2 -and $existingHealth.capabilities.languages -eq $true
                if ($hasCurrentCapabilities) {
                    Write-Host 'Servidor já está iniciado e atualizado.' -ForegroundColor Green
                    break
                }
                Stop-LegacyPanel -Health $existingHealth
            }
            $serverArguments = @(
                '-NoProfile',
                '-ExecutionPolicy', 'Bypass',
                '-File', ('"{0}"' -f $serverPath),
                '-Port', [string]$Port
            )
            Start-Process -FilePath 'powershell.exe' -ArgumentList $serverArguments -WorkingDirectory $PSScriptRoot -WindowStyle Hidden | Out-Null

            $ready = $false
            for ($attempt = 0; $attempt -lt 80; $attempt++) {
                Start-Sleep -Milliseconds 100
                try {
                    $health = Invoke-LocalApi -Path '/api/health' -TimeoutSeconds 1
                    if ($health.ok) {
                        $ready = $true
                        break
                    }
                }
                catch { }
            }
            if (-not $ready) { throw 'O servidor não respondeu dentro do tempo esperado.' }
            Write-Host 'Servidor iniciado e pronto para uso.' -ForegroundColor Green
        }
        'health' {
            $health = Invoke-LocalApi -Path '/api/health' -TimeoutSeconds 1
            if (-not $health.ok -or [int]$health.port -ne $Port) { exit 1 }
            exit 0
        }
        'open' {
            Start-Process "$baseUrl/panel.html"
            Write-Host 'Painel aberto no navegador padrão.' -ForegroundColor Green
        }
        'overlay' {
            Start-Process "$baseUrl/overlay.html"
            Write-Host 'Saída do OBS aberta para teste no navegador padrão.' -ForegroundColor Green
        }
        'refresh' {
            $result = Invoke-LocalApi -Path '/api/refresh' -Method 'Post'
            Write-Host "Semana atualizada: $($result.state.meeting.dateRange)" -ForegroundColor Green
        }
        'shutdown' {
            [void](Invoke-LocalApi -Path '/api/shutdown' -Method 'Post')
            Write-Host 'Servidor encerrado.' -ForegroundColor Yellow
        }
        'info' {
            $state = Invoke-LocalApi -Path '/api/state'
            Write-Host ''
            Write-Host "--- $($appInfo.displayName) ---" -ForegroundColor Cyan
            try {
                $health = Invoke-LocalApi -Path '/api/health' -TimeoutSeconds 1
                if ($health.releaseVersion) { Write-Host "Versão pública: $($health.releaseVersion)" }
            }
            catch { }
            if ($state.meeting) {
                Write-Host "Semana:   $($state.meeting.dateRange)"
                Write-Host "Leitura:  $($state.meeting.bibleReading)"
                Write-Host "Apostila: $($state.meeting.publication.symbol) - $($state.meeting.publication.period)"
                Write-Host "Fonte:    $($state.activity.onlineStatus)"
            }
            else {
                Write-Host 'Semana: nenhuma semana carregada.' -ForegroundColor Yellow
            }
            Write-Host "Painel:   $baseUrl/panel.html" -ForegroundColor Green
            Write-Host "Saída:    $baseUrl/overlay.html" -ForegroundColor Green
            $noticePath = Join-Path $PSScriptRoot 'src\web\project-notice.txt'
            if (Test-Path -LiteralPath $noticePath -PathType Leaf) {
                Write-Host ((Get-Content -LiteralPath $noticePath -Raw -Encoding UTF8).Trim()) -ForegroundColor DarkGray
            }
        }
    }
    exit 0
}
catch {
    if ($Action -eq 'health') { exit 1 }
    Write-Host "Falha: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
