# Operation actions: next cue, timeline controls, preflight report.

function Invoke-NextCueAction {
    param([object]$Incoming)

    if (-not $script:State.meeting) { throw 'Não há uma reunião carregada.' }
    $parts = @($script:State.meeting.program | Where-Object { $_ })
    if (-not $parts.Count) { throw 'A reunião não possui partes para avançar.' }
    $currentIndex = Get-ProgramPartIndex -PartId ([string]$script:State.overlay.selectedPartId)
    $nextIndex = $currentIndex + 1
    if ($nextIndex -lt 0) { $nextIndex = 0 }
    if ($nextIndex -ge $parts.Count) { throw 'Você já está na última parte da reunião.' }

    $nextPart = $parts[$nextIndex]
    $behavior = if ($script:State.settings.nextCueBehavior -eq 'air') { 'air' } else { 'preview' }
    $script:State.overlay.selectedPartId = [string]$nextPart.id
    $script:State.overlay.studyMaterialIndex = 0
    $timeline = Get-TimelineState
    $timeline.pendingPartId = ''
    $timeline.pendingPrepareAt = ''
    if ([string]$timeline.phase -eq 'waiting') { $timeline.phase = 'ready' }
    if ($behavior -eq 'air') {
        Stop-ActiveVideo
        $showQr = $script:State.settings.qrInPartEnabled -ne $false -and @($script:State.settings.partQrIds) -contains [string]$nextPart.id
        Set-OverlayResource -Resource $(if ($showQr) { Get-ProgramResource -Part $nextPart } else { $null })
        $script:State.overlay.visible = $true
        $script:State.overlay.mode = 'part'
        $script:State.overlay.activePartId = [string]$nextPart.id
        $script:State.overlay.activeSpeakerIndices = @()
    }

    $script:State.revision = [int]$script:State.revision + 1
    $actionLabel = if ($behavior -eq 'air') { 'Próxima parte no ar' } else { 'Próxima parte preparada' }
    Save-State -Action $actionLabel
}

function Invoke-OperationAction {
    param([object]$Incoming)

    $action = if (Test-Property -Object $Incoming -Name 'action') { [string]$Incoming.action } else { '' }
    if ($action -in @('timelineStart', 'timelineReset') -and $script:State.settings.timelineEnabled -eq $false) {
        throw 'A linha do tempo está desativada nas configurações.'
    }
    if ($script:State.meeting) { [void](Sync-TimelineSchedule) }
    $timeline = Get-TimelineState
    switch ($action) {
        'timelineStart' {
            $anchorId = if (Test-Property -Object $Incoming -Name 'partId') { [string]$Incoming.partId } else { [string]$script:State.overlay.selectedPartId }
            if ((Get-ProgramPartIndex -PartId $anchorId) -lt 0) { throw 'Selecione uma parte válida para iniciar a linha do tempo.' }
            $timeline.startedAt = (Get-Date).ToUniversalTime().ToString('o')
            $timeline.anchorPartId = $anchorId
            $timeline.sessionId = [guid]::NewGuid().ToString('N')
            $timeline.phase = 'running'
            $timeline.activeStartedAt = (Get-Date).ToString('o')
            $timeline.segmentElapsedSeconds = 0
            $timeline.activeItemId = $anchorId
            $next = Get-NextTimelineEvent -ItemId $anchorId
            $timeline.expectedItemId = if ($next) { [string]$next.id } else { '' }
            $timeline.pendingPartId = ''
            $timeline.pendingPrepareAt = ''
            $timeline.lastTransitionAt = (Get-Date).ToString('o')
        }
        'timelineReset' {
            Reset-AutomaticTimeline
        }
        default { throw 'Ação de operação inválida.' }
    }
    $script:State.revision = [int]$script:State.revision + 1
    $actionLabel = if ($action -eq 'timelineStart') { 'Linha do tempo iniciada' } else { 'Linha do tempo reiniciada' }
    Save-State -Action $actionLabel
}

function Get-PreflightReport {
    $meeting = if (Test-Property -Object $script:State -Name 'meeting') { $script:State.meeting } else { $null }
    $mediaLibrary = if (Test-Property -Object $meeting -Name 'mediaLibrary') { @($meeting.mediaLibrary | Where-Object { $_ }) } else { @() }
    $officialMedia = @($mediaLibrary | Where-Object { $_ })
    $missingMedia = @($officialMedia | Where-Object { $_.available -eq $false -or [string]::IsNullOrWhiteSpace([string]$_.url) })
    $overlay = if (Test-Property -Object $script:State -Name 'overlay') { $script:State.overlay } else { $null }
    $speakers = if (Test-Property -Object $overlay -Name 'speakers') { @($overlay.speakers | Where-Object { $_ }) } else { @() }
    $namedSpeakers = @($speakers | Where-Object { -not [string]::IsNullOrWhiteSpace([string]$_.name) })
    $activity = if (Test-Property -Object $script:State -Name 'activity') { $script:State.activity } else { $null }
    $online = if (Test-Property -Object $activity -Name 'onlineStatus') { [string]$activity.onlineStatus } else { 'unknown' }
    $sourceStatus = if ($online -eq 'online') { 'ok' } elseif ($online -eq 'cached') { 'warning' } elseif ($online -eq 'offline') { 'error' } else { 'unknown' }
    $program = if (Test-Property -Object $meeting -Name 'program') { @($meeting.program | Where-Object { $_ }) } else { @() }
    $checks = @(
        [pscustomobject]@{ id = 'meeting'; status = if ($meeting -and $program.Count) { 'ok' } else { 'error' }; label = 'Dados da reunião'; detail = if ($meeting) { "Semana $($meeting.week)/$($meeting.year) pronta" } else { 'Nenhuma semana carregada' } },
        [pscustomobject]@{ id = 'cache'; status = if (-not $officialMedia.Count) { 'unknown' } elseif ($missingMedia.Count) { 'warning' } else { 'ok' }; label = 'Mídias oficiais'; detail = if ($missingMedia.Count) { "$($missingMedia.Count) mídia(s) ainda indisponível(is)" } else { "$($officialMedia.Count) mídia(s) disponível(is)" } },
        [pscustomobject]@{ id = 'source'; status = $sourceStatus; label = 'Fonte e cache'; detail = if ($online -eq 'cached') { 'Usando cópia local validada' } elseif ($online -eq 'online') { 'Fonte online confirmada' } else { 'Estado da fonte ainda não confirmado' } },
        [pscustomobject]@{ id = 'speakers'; status = if ($namedSpeakers.Count) { 'ok' } else { 'warning' }; label = 'Oradores'; detail = if ($namedSpeakers.Count) { "$($namedSpeakers.Count) pessoa(s) cadastrada(s)" } else { 'Nenhuma pessoa cadastrada' } },
        [pscustomobject]@{ id = 'server'; status = 'ok'; label = 'Servidor local'; detail = 'Painel e API disponíveis' },
        [pscustomobject]@{ id = 'obs'; status = 'unknown'; label = 'OBS Studio'; detail = 'A conexão do OBS não é verificável por esta instalação' }
    )
    return [pscustomobject]@{ ok = $true; checkedAt = (Get-Date).ToUniversalTime().ToString('o'); checks = $checks }
}
