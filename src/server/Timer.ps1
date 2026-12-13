# Countdown/stopwatch engine and timer actions.

function Update-Timer {
    if (-not $script:State -or -not $script:State.timer) {
        return
    }

    # Background media download progress and scheduling (never allowed to break the timer).
    try { Update-MediaDownload } catch { }

    $timer = $script:State.timer
    $now = Get-Date
    $changed = $false
    $timelineChanged = $false

    if ($timer.status -eq 'running' -and -not [string]::IsNullOrWhiteSpace([string]$timer.startedAt)) {
        try {
            $startedAt = [datetime]::Parse([string]$timer.startedAt)
            $elapsed = [math]::Floor(($now - $startedAt).TotalSeconds)
            if ($timer.displayMode -eq 'stopwatch') {
                if ([int]$timer.elapsedSeconds -ne $elapsed -or [int]$timer.remainingSeconds -ne $elapsed) {
                    $timer.elapsedSeconds = $elapsed
                    $timer.remainingSeconds = $elapsed
                    $changed = $true
                }
            }
            else {
                $remaining = [math]::Max(0, [int]$timer.durationSeconds - [int]$elapsed)
                if ([int]$timer.remainingSeconds -ne $remaining -or [int]$timer.elapsedSeconds -ne $elapsed) {
                    $timer.remainingSeconds = $remaining
                    $timer.elapsedSeconds = $elapsed
                    $changed = $true
                }
                if ($remaining -le 0) {
                    $timer.status = 'waiting'
                    $timer.zeroAt = $now.ToString('o')
                    $timer.startedAt = ''
                    $timelineChanged = Complete-AutomaticTimelineSegment -Timer $timer
                    $changed = $true
                }
            }
        }
        catch {
            $timer.status = 'idle'
            $timer.elapsedSeconds = 0
            $timer.remainingSeconds = if ($timer.displayMode -eq 'stopwatch') { 0 } else { [int]$timer.durationSeconds }
            $timer.startedAt = ''
            $timer.zeroAt = ''
            $changed = $true
        }
    }
    elseif ($timer.status -eq 'waiting' -and -not [string]::IsNullOrWhiteSpace([string]$timer.zeroAt)) {
        try {
            $zeroAt = [datetime]::Parse([string]$timer.zeroAt)
            $coverDelay = [Math]::Max(0, [Math]::Min(120, [int]$script:State.settings.autoCoverDelaySeconds))
            if (($now - $zeroAt).TotalSeconds -ge $coverDelay) {
                if ([bool]$timer.autoCover) {
                    $script:State.overlay.visible = $true
                    $script:State.overlay.mode = 'cover'
                    $script:State.overlay.activeSpeakerIndices = @()
                }
                $timer.status = 'idle'
                $timer.elapsedSeconds = 0
                $timer.remainingSeconds = [int]$timer.durationSeconds
                $timer.zeroAt = ''
                $changed = $true
            }
        }
        catch {
            $timer.status = 'idle'
            $timer.elapsedSeconds = 0
            $timer.remainingSeconds = [int]$timer.durationSeconds
            $timer.zeroAt = ''
            $changed = $true
        }
    }

    if (Apply-AutomaticPreparationIfDue) { $timelineChanged = $true }
    if (Sync-SongTimelineWithVideo) { $timelineChanged = $true }
    if (Apply-AutomaticSongPreparation) { $timelineChanged = $true }

    if ($changed -or $timelineChanged) {
        $script:State.revision = [int]$script:State.revision + 1
        Save-State
    }
}

function Invoke-TimerAction {
    param([object]$Incoming)

    $timer = $script:State.timer
    $action = if (Test-Property -Object $Incoming -Name 'action') { [string]$Incoming.action } else { 'reset' }

    switch ($action) {
        'start' {
            if ($timer.displayMode -eq 'clock') {
                $timer.status = 'idle'
                break
            }
            if ($timer.displayMode -eq 'stopwatch') {
                $elapsedBase = [int]$timer.elapsedSeconds
                $timer.startedAt = (Get-Date).AddSeconds(-$elapsedBase).ToString('o')
            }
            else {
                $remaining = [int]$timer.remainingSeconds
                if ($timer.status -eq 'waiting' -or $remaining -le 0) {
                    $remaining = [int]$timer.durationSeconds
                }
                $elapsedBase = [int]$timer.durationSeconds - $remaining
                $timer.startedAt = (Get-Date).AddSeconds(-$elapsedBase).ToString('o')
                $timer.remainingSeconds = $remaining
            }
            $timer.zeroAt = ''
            $timer.status = 'running'
            [void](Start-AutomaticTimelineForTimer -Timer $timer)
        }
        'pause' {
            Update-Timer
            if ($timer.status -eq 'running') {
                $timer.status = 'paused'
                $timer.startedAt = ''
                [void](Pause-AutomaticTimeline -Timer $timer)
            }
        }
        'reset' {
            $timer.status = 'idle'
            $timer.remainingSeconds = [int]$timer.durationSeconds
            $timer.elapsedSeconds = 0
            $timer.startedAt = ''
            $timer.zeroAt = ''
            Reset-AutomaticTimeline
        }
        'displayMode' {
            if (-not (Test-Property -Object $Incoming -Name 'value') -or $Incoming.value -notin @('timer', 'stopwatch', 'clock')) {
                throw 'Modo de relógio inválido.'
            }
            $timer.displayMode = [string]$Incoming.value
            $timer.status = 'idle'
            $timer.remainingSeconds = [int]$timer.durationSeconds
            $timer.elapsedSeconds = 0
            $timer.startedAt = ''
            $timer.zeroAt = ''
            Reset-AutomaticTimeline
        }
        'setDuration' {
            if (-not (Test-Property -Object $Incoming -Name 'value')) { throw 'A duração não foi informada.' }
            $duration = [int]$Incoming.value
            if ($duration -lt 1 -or $duration -gt 86400) { throw 'A duração deve estar entre 1 segundo e 24 horas.' }
            $timer.durationSeconds = $duration
            $timer.status = 'idle'
            $timer.remainingSeconds = $duration
            $timer.elapsedSeconds = 0
            $timer.startedAt = ''
            $timer.zeroAt = ''
            Reset-AutomaticTimeline
        }
        'adjust' {
            if (-not (Test-Property -Object $Incoming -Name 'value')) { throw 'O ajuste não foi informado.' }
            $delta = [int]$Incoming.value
            if ($delta -lt -86400 -or $delta -gt 86400) { throw 'Ajuste de tempo inválido.' }
            if ($timer.displayMode -eq 'stopwatch') {
                $timer.elapsedSeconds = [math]::Max(0, [int]$timer.elapsedSeconds + $delta)
                $timer.remainingSeconds = $timer.elapsedSeconds
                if ($timer.status -eq 'running') { $timer.startedAt = (Get-Date).AddSeconds(-[int]$timer.elapsedSeconds).ToString('o') }
            }
            elseif ($timer.displayMode -eq 'timer') {
                $timer.remainingSeconds = [math]::Max(0, [int]$timer.remainingSeconds + $delta)
                if ($timer.status -eq 'running') {
                    $elapsedBase = [int]$timer.durationSeconds - [int]$timer.remainingSeconds
                    $timer.startedAt = (Get-Date).AddSeconds(-[math]::Max(0, $elapsedBase)).ToString('o')
                }
            }
        }
        'autoCover' {
            if (Test-Property -Object $Incoming -Name 'value') {
                $timer.autoCover = [bool]$Incoming.value
            }
        }
        default {
            throw 'Ação de temporizador inválida.'
        }
    }

    $script:State.revision = [int]$script:State.revision + 1
    Save-State -Action "Temporizador: $action"
}
