# Console banner and interactive menu.

function Show-ServerInfo {
    $meeting = $script:State.meeting
    Write-Host ''
    $meetingLabel = if ($meeting -and (Get-MeetingType $meeting) -eq 'weekend') { 'Reunião do Fim de Semana' } else { 'Reunião do Meio de Semana' }
    Write-Host "--- $($script:AppInfo.displayName) - $meetingLabel ---" -ForegroundColor Cyan
    if ($meeting) {
        Write-Host "Semana:  $($meeting.dateRange)" -ForegroundColor White
        Write-Host "Leitura: $($meeting.bibleReading)" -ForegroundColor White
        Write-Host "Apostila: $($meeting.publication.symbol) - $($meeting.publication.period)" -ForegroundColor White
        Write-Host "Fonte:   $($script:State.activity.onlineStatus)" -ForegroundColor DarkGray
    }
    else {
        Write-Host 'Semana: nenhuma semana carregada.' -ForegroundColor Yellow
    }
    Write-Host "Painel:  http://127.0.0.1:$Port/panel.html" -ForegroundColor Green
    Write-Host "Saída:   http://127.0.0.1:$Port/overlay.html" -ForegroundColor Green
    $noticePath = Join-Path $script:WebRoot 'project-notice.txt'
    if (Test-Path -LiteralPath $noticePath -PathType Leaf) {
        Write-Host ((Get-Content -LiteralPath $noticePath -Raw -Encoding UTF8).Trim()) -ForegroundColor DarkGray
    }
}

function Open-PanelBrowser {
    Start-Process "http://127.0.0.1:$Port/panel.html"
    Write-Host 'Painel aberto no navegador padrão.' -ForegroundColor Green
}

function Open-OverlayBrowser {
    Start-Process "http://127.0.0.1:$Port/overlay.html"
    Write-Host 'Saída do OBS aberta para teste no navegador padrão.' -ForegroundColor Green
}

function Show-InteractiveMenu {
    Write-Host ''
    Write-Host '[1] Abrir painel   [2] Abrir saída do OBS   [3] Atualizar semana   [4] Ver informações   [0] Encerrar servidor' -ForegroundColor DarkCyan
    Write-Host 'Digite uma opção a qualquer momento nesta janela. O OBS continua funcionando.' -ForegroundColor DarkGray
}

function Handle-InteractiveKey {
    try {
        if (-not $Host.UI.RawUI.KeyAvailable) { return $false }
        $key = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown').Character
    }
    catch {
        return $false
    }

    switch ($key) {
        '1' { Open-PanelBrowser; Show-InteractiveMenu }
        '2' {
            Open-OverlayBrowser
            Show-InteractiveMenu
        }
        '3' {
            try {
                $identity = Get-IsoWeekIdentity
                Refresh-Meeting -Year $identity.year -Week $identity.week -Force | Out-Null
                Write-Host 'Semana atualizada.' -ForegroundColor Green
            }
            catch { Write-Warning "A atualização falhou: $(Get-DisplayError $_.Exception.Message)" }
            Show-InteractiveMenu
        }
        '4' { Show-ServerInfo; Show-InteractiveMenu }
        '0' { Write-Host 'Encerrando o painel local...' -ForegroundColor Yellow; return $true }
    }
    return $false
}
