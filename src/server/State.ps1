# Default state, persistence and startup initialization.

function New-DefaultState {
    return [pscustomobject]@{
        version = 8
        revision = 0
        meeting = $null
        mediaItems = @()
        operation = [pscustomobject]@{
            timeline = [pscustomobject]@{
                startedAt = ''
                anchorPartId = ''
                sessionId = ''
                phase = 'idle'
                activeItemId = ''
                expectedItemId = ''
                elapsedSeconds = 0
                completedSeconds = 0
                actualCompletedSeconds = 0
                unknownSegmentCount = 0
                schedule = @()
                activeStartedAt = ''
                segmentElapsedSeconds = 0
                lastCompletedItemId = ''
                pendingPartId = ''
                pendingPrepareAt = ''
                lastTransitionAt = ''
                lastCompletedPartId = ''
                mediaSessionId = ''
            }
        }
        overlay = [pscustomobject]@{
            visible = $false
            mode = 'cover'
            selectedPartId = ''
            activePartId = ''
            performanceMode = 'full'
            speaker = [pscustomobject]@{
                name = ''
                description = ''
                showDescription = $true
            }
            speakers = @(
                [pscustomobject]@{ name = ''; description = ''; showDescription = $true },
                [pscustomobject]@{ name = ''; description = ''; showDescription = $true },
                [pscustomobject]@{ name = ''; description = ''; showDescription = $true },
                [pscustomobject]@{ name = ''; description = ''; showDescription = $true }
            )
            activeSpeakerIndex = 0
            activeSpeakerIndices = @()
            studyMaterialIndex = 0
            resource = [pscustomobject]@{ label = 'Material para leitura'; title = ''; subtitle = ''; url = ''; caption = 'Leia no site' }
            video = [pscustomobject]@{
                url = ''
                poster = ''
                sourceId = ''
                duration = 0
                playing = $false
                title = ''
                description = ''
                currentTime = 0
                volume = 100
                desiredPlaying = $false
                observedStatus = 'idle'
                showTitle = $false
                sectionKey = 'neutral'
                partId = ''
            }
        }
        timer = [pscustomobject]@{
            displayMode = 'timer'
            durationSeconds = 300
            remainingSeconds = 300
            elapsedSeconds = 0
            status = 'idle'
            autoCover = $true
            startedAt = ''
            zeroAt = ''
        }
        settings = [pscustomobject]@{
            sourceLanguage = if ($script:LanguageConfig -and $script:LanguageConfig.defaultLanguage) { [string]$script:LanguageConfig.defaultLanguage } else { 'pt' }
            panelScale = 'normal'
            overlayScale = 'normal'
            sectionOrder = @('presentation', 'program', 'timer', 'media', 'resource', 'speakers', 'settings')
            lowerThirdLayout = 'split'
            speakerPositions = @('left', 'center', 'right', 'right')
            speakerSlotCount = 2
            lowerThirdLongName = 'shrink'
            panelTheme = 'dark'
            cacheWeeks = 3
            videoQuality = '1080p'
            outputResolution = 'auto'
            # The panel is muted locally; the OBS overlay keeps the styled player.
            panelVideoEngine = 'plyr'
            overlayVideoEngine = 'plyr'
            sourceOptions = [pscustomobject]@{
                officialFirst = $true
                allowPlaylist = $true
                jwLibraryMode = 'off'
                cacheRevalidateHours = 72
                wolCatalogMode = 'suggest'
                wolCatalogRefreshDays = 7
            }
            meetingMode = 'auto'
            weekendOpeningSongs = [pscustomobject]@{}
            nextCueBehavior = 'preview'
            timelineEnabled = $true
            timelineAutomatic = $true
            timelineOpeningSeconds = 300
            timelineAutoPrepare = $true
            timelineAutoStartOnHide = $true
            mediaDownloadEnabled = $true
            timelinePrepareLeadSeconds = 15
            timelineSongCompletePercent = 90
            timelinePrepareAfterHideSeconds = 300
            timelineUnknownPolicy = 'exclude'
            timelinePacingToleranceSeconds = 30
            timelinePacingWarningSeconds = 120
            multiviewEnabled = $true
            preflightEnabled = $true
            touchGestures = $false
            touchLongPressMs = 1000
            touchSwipeThreshold = 72
            waveformMarkers = 'auto'
            autoCoverDelaySeconds = 5
            gridColumns = 3
            liveIndicatorStyle = 'dot'
            liveIndicatorPosition = 'top-right'
            performanceOptions = [pscustomobject]@{ animations = 'full'; onlineFonts = $true; fastUpdates = $true }
            qrPanelEnabled = $false
            qrSelectionMode = 'all'
            qrDisplayMode = 'detailed'
            qrCustomItems = @()
            qrPartIds = @()
            qrInPartEnabled = $true
            studyMaterialRotationMode = 'manual'
            studyMaterialRotationSeconds = 5
            partQrIds = @()
            partImageHiddenIds = @()
            partStudyDetailsIds = @()
            sectionVisibility = [pscustomobject]@{
                presentation = $true
                timer = $true
                program = $true
                media = $true
                resource = $true
                speakers = $true
                settings = $true
            }
            sectionLayout = [pscustomobject]@{
                presentation = '1'
                timer = '1'
                program = '1'
                media = '1'
                speakers = '2'
                settings = '1'
                resource = '1'
            }
            sectionHeight = [pscustomobject]@{
                presentation = 'auto'
                timer = 'auto'
                program = 'auto'
                media = 'auto'
                speakers = 'auto'
                settings = 'auto'
                resource = 'auto'
            }
            shortcuts = @(
                [pscustomobject]@{ id = 'cover'; action = 'cover'; key = 'C' },
                [pscustomobject]@{ id = 'part'; action = 'part'; key = 'P' },
                [pscustomobject]@{ id = 'previous-part'; action = 'previousPart'; key = 'ArrowLeft' },
                [pscustomobject]@{ id = 'next-part'; action = 'nextPart'; key = 'ArrowRight' },
                [pscustomobject]@{ id = 'timer'; action = 'timer'; key = 'T' },
                [pscustomobject]@{ id = 'timer-play'; action = 'timerPlayPause'; key = 'Space' },
                [pscustomobject]@{ id = 'speaker-1'; action = 'speaker1'; key = '1' },
                [pscustomobject]@{ id = 'speaker-2'; action = 'speaker2'; key = '2' },
                [pscustomobject]@{ id = 'speaker-3'; action = 'speaker3'; key = '3' },
                [pscustomobject]@{ id = 'speaker-4'; action = 'speaker4'; key = '4' },
                [pscustomobject]@{ id = 'hide'; action = 'hide'; key = 'Escape' },
                [pscustomobject]@{ id = 'next-cue'; action = 'nextCue'; key = 'Enter' },
                [pscustomobject]@{ id = 'open-search'; action = 'openSearch'; key = 'Ctrl+K' },
                [pscustomobject]@{ id = 'timeline-reset'; action = 'timelineReset'; key = 'Ctrl+Alt+R' },
                [pscustomobject]@{ id = 'open-preflight'; action = 'openPreflight'; key = 'Ctrl+Alt+P' },
                [pscustomobject]@{ id = 'toggle-multiview'; action = 'toggleMultiview'; key = 'Ctrl+Alt+M' },
                [pscustomobject]@{ id = 'media-play-pause'; action = 'mediaPlayPause'; key = '' },
                [pscustomobject]@{ id = 'media-rewind-10'; action = 'mediaRewind10'; key = '' },
                [pscustomobject]@{ id = 'media-forward-15'; action = 'mediaForward15'; key = '' },
                [pscustomobject]@{ id = 'media-stop'; action = 'mediaStop'; key = '' },
                [pscustomobject]@{ id = 'media-title'; action = 'mediaTitle'; key = '' }
            )
        }
        sourceDiagnostics = @()
        activity = [pscustomobject]@{
            onlineStatus = 'unknown'
            lastOnlineSuccess = ''
            lastOnlineAttempt = ''
            lastOnlineError = ''
            lastLocalSave = (Get-Date).ToString('o')
            lastOperatorChange = ''
            lastOperatorAction = ''
        }
        notifications = @()
        lastError = ''
        startup = [pscustomobject]@{
            status = 'idle'
            progress = 100
            message = 'Servidor pronto.'
        }
        lastUpdated = (Get-Date).ToString('o')
    }
}

function Repair-MojibakeText {
    param([AllowNull()][string]$Text)

    if ($null -eq $Text -or $Text.Length -eq 0) { return $Text }
    # Repair only known UTF-8-as-Latin-1 sequences. Re-encoding a complete
    # JSON document would also reinterpret valid accents that are already OK.
    $replacements = @(
        @([string]::Concat([char]0xc3, [char]0xa3), [string][char]0xe3),
        @([string]::Concat([char]0xc3, [char]0xa1), [string][char]0xe1),
        @([string]::Concat([char]0xc3, [char]0xa9), [string][char]0xe9),
        @([string]::Concat([char]0xc3, [char]0xad), [string][char]0xed),
        @([string]::Concat([char]0xc3, [char]0xb3), [string][char]0xf3),
        @([string]::Concat([char]0xc3, [char]0xba), [string][char]0xfa),
        @([string]::Concat([char]0xc3, [char]0xa7), [string][char]0xe7),
        @([string]::Concat([char]0xc3, [char]0xaa), [string][char]0xea),
        @([string]::Concat([char]0xc3, [char]0xb4), [string][char]0xf4),
        @([string]::Concat([char]0xc3, [char]0xb5), [string][char]0xf5),
        @([string]::Concat([char]0xc3, [char]0xa2), [string][char]0xe2),
        @([string]::Concat([char]0xc3, [char]0x80), [string][char]0xc0),
        @([string]::Concat([char]0xc3, [char]0x89), [string][char]0xc9),
        @([string]::Concat([char]0xc3, [char]0x93), [string][char]0xd3),
        @([string]::Concat([char]0xc3, [char]0x9a), [string][char]0xda),
        @([string]::Concat([char]0xc3, [char]0x87), [string][char]0xc7),
        @([string]::Concat([char]0xc3, [char]0x82), [string][char]0xc2),
        @([string]::Concat([char]0xc2, [char]0xba), [string][char]0xba),
        @([string]::Concat([char]0xc2, [char]0xaa), [string][char]0xaa),
        @([string]::Concat([char]0xc2, [char]0xa0), ' '),
        @([string]::Concat([char]0xe2, [char]0x20ac, [char]0x0093), [string][char]0x201c),
        @([string]::Concat([char]0xe2, [char]0x20ac, [char]0x009d), [string][char]0x201d),
        @([string]::Concat([char]0xe2, [char]0x20ac, [char]0x0099), [string][char]0x2019),
        @([string]::Concat([char]0xe2, [char]0x20ac, [char]0xa6), [string][char]0x2026),
        @([string]::Concat([char]0xe2, [char]0x80, [char]0x93), [string][char]0x2013),
        @([string]::Concat([char]0xe2, [char]0x80, [char]0x94), [string][char]0x2014)
    )
    $repaired = $Text
    foreach ($entry in $replacements) { $repaired = $repaired.Replace([string]$entry[0], [string]$entry[1]) }
    return $repaired
}

function Repair-StateEncoding {
    if ($null -eq $script:State) { return }
    try {
        $json = $script:State | ConvertTo-Json -Depth 30
        $repaired = Repair-MojibakeText -Text $json
        if ($repaired -ne $json) { $script:State = $repaired | ConvertFrom-Json }
    }
    catch { }
}

function Save-State {
    param([string]$Action = '')

    $now = (Get-Date).ToString('o')
    if (-not (Test-Property -Object $script:State -Name 'sourceDiagnostics')) {
        $script:State | Add-Member -NotePropertyName sourceDiagnostics -NotePropertyValue @()
    }
    else {
        $script:State.sourceDiagnostics = @($script:State.sourceDiagnostics | Select-Object -Last 50)
    }
    if (-not (Test-Property -Object $script:State -Name 'activity')) {
        $script:State | Add-Member -NotePropertyName activity -NotePropertyValue ([pscustomobject]@{}) -Force
    }
    $script:State.activity | Add-Member -NotePropertyName lastLocalSave -NotePropertyValue $now -Force
    if (-not [string]::IsNullOrWhiteSpace($Action)) {
        $script:State.activity | Add-Member -NotePropertyName lastOperatorChange -NotePropertyValue $now -Force
        $script:State.activity | Add-Member -NotePropertyName lastOperatorAction -NotePropertyValue $Action -Force
    }
    $script:State.lastUpdated = $now
    Repair-StateEncoding
    $json = Repair-MojibakeText -Text ($script:State | ConvertTo-Json -Depth 30)
    [IO.File]::WriteAllText($script:StatePath, $json, [Text.UTF8Encoding]::new($false))
    $script:StateJsonCache = ''
    $script:StateJsonRevision = -1
    $script:VideoJsonCache = ''
    $script:VideoJsonStamp = -1
}

function Initialize-State {
    if (Test-Path -LiteralPath $script:StatePath -PathType Leaf) {
        try {
            $script:State = (Get-Content -LiteralPath $script:StatePath -Raw -Encoding UTF8) | ConvertFrom-Json
        }
        catch {
            Write-Warning "O estado anterior estava inválido e será substituído."
            $script:State = New-DefaultState
        }
    }
    else {
        $script:State = New-DefaultState
    }
    Repair-StateEncoding
    # Notification history belongs to this server session only.
    $script:State | Add-Member -NotePropertyName notifications -NotePropertyValue @() -Force

    if (-not (Test-Property -Object $script:State -Name 'operation') -or -not (Test-Property -Object $script:State.operation -Name 'timeline')) {
        $script:State | Add-Member -NotePropertyName operation -NotePropertyValue (New-DefaultState).operation -Force
    }
    else {
        foreach ($field in @(
            @{ Name = 'startedAt'; Value = '' },
            @{ Name = 'anchorPartId'; Value = '' },
            @{ Name = 'sessionId'; Value = '' },
            @{ Name = 'phase'; Value = 'idle' },
            @{ Name = 'activeItemId'; Value = '' },
            @{ Name = 'expectedItemId'; Value = '' },
            @{ Name = 'elapsedSeconds'; Value = 0 },
            @{ Name = 'completedSeconds'; Value = 0 },
            @{ Name = 'actualCompletedSeconds'; Value = 0 },
            @{ Name = 'unknownSegmentCount'; Value = 0 },
            @{ Name = 'schedule'; Value = @() },
            @{ Name = 'activeStartedAt'; Value = '' },
            @{ Name = 'segmentElapsedSeconds'; Value = 0 },
            @{ Name = 'lastCompletedItemId'; Value = '' },
            @{ Name = 'pendingPartId'; Value = '' },
            @{ Name = 'pendingPrepareAt'; Value = '' },
            @{ Name = 'lastTransitionAt'; Value = '' },
            @{ Name = 'lastCompletedPartId'; Value = '' },
            @{ Name = 'mediaSessionId'; Value = '' }
        )) {
            if (-not (Test-Property -Object $script:State.operation.timeline -Name $field.Name)) {
                $script:State.operation.timeline | Add-Member -NotePropertyName $field.Name -NotePropertyValue $field.Value -Force
            }
        }
        if ([string]$script:State.operation.timeline.phase -notin @('idle', 'running', 'paused', 'waiting', 'ready', 'media', 'complete')) {
            $script:State.operation.timeline.phase = 'idle'
        }
        foreach ($field in @('elapsedSeconds', 'completedSeconds', 'actualCompletedSeconds', 'unknownSegmentCount')) {
            $script:State.operation.timeline.$field = [Math]::Max(0, [int]$script:State.operation.timeline.$field)
        }
        $script:State.operation.timeline.segmentElapsedSeconds = [Math]::Max(0, [int]$script:State.operation.timeline.segmentElapsedSeconds)
        if ($null -eq $script:State.operation.timeline.schedule) { $script:State.operation.timeline.schedule = @() }
        if ([string]$script:State.operation.timeline.anchorPartId -and $script:State.meeting) {
            $anchorExists = @($script:State.meeting.program | Where-Object { $_.id -eq [string]$script:State.operation.timeline.anchorPartId }).Count -gt 0
            if (-not $anchorExists) { $script:State.operation.timeline.anchorPartId = '' }
        }
    }

    if (-not (Test-Property -Object $script:State -Name 'overlay')) {
        $script:State = New-DefaultState
    }
    if (-not (Test-Property -Object $script:State -Name 'revision')) {
        $script:State | Add-Member -NotePropertyName revision -NotePropertyValue 0
    }
    if (-not (Test-Property -Object $script:State -Name 'settings') -or $null -eq $script:State.settings) {
        $script:State | Add-Member -NotePropertyName settings -NotePropertyValue (New-DefaultState).settings -Force
    }
    if (-not (Test-Property -Object $script:State.settings -Name 'weekendOpeningSongs') -or $null -eq $script:State.settings.weekendOpeningSongs) {
        $script:State.settings | Add-Member -NotePropertyName weekendOpeningSongs -NotePropertyValue ([pscustomobject]@{}) -Force
    }
    $loadedVersion = if (Test-Property -Object $script:State -Name 'version') { [int]$script:State.version } else { 0 }
    if (-not (Test-Property -Object $script:State -Name 'version')) {
        $script:State | Add-Member -NotePropertyName version -NotePropertyValue 8
    }
    elseif ([int]$script:State.version -lt 8) {
        $script:State.version = 8
    }
    if ($script:State.meeting -and @($script:State.meeting.program).Count -gt 0) {
        $selectedPartExists = @($script:State.meeting.program | Where-Object { $_.id -eq $script:State.overlay.selectedPartId }).Count -gt 0
        if (-not $selectedPartExists) {
            $script:State.overlay.selectedPartId = $script:State.meeting.program[0].id
        }
        if (-not (Test-Property -Object $script:State.overlay -Name 'activePartId')) {
            $script:State.overlay | Add-Member -NotePropertyName activePartId -NotePropertyValue ([string]$script:State.overlay.selectedPartId) -Force
        }
        else {
            $activePartExists = @($script:State.meeting.program | Where-Object { $_.id -eq $script:State.overlay.activePartId }).Count -gt 0
            if (-not $activePartExists) { $script:State.overlay.activePartId = [string]$script:State.overlay.selectedPartId }
        }
    }
    elseif (-not (Test-Property -Object $script:State.overlay -Name 'activePartId')) {
        $script:State.overlay | Add-Member -NotePropertyName activePartId -NotePropertyValue '' -Force
    }
    if (-not (Test-Property -Object $script:State.overlay -Name 'speaker')) {
        $script:State.overlay | Add-Member -NotePropertyName speaker -NotePropertyValue ([pscustomobject]@{
                name = ''
                description = ''
                showDescription = $true
            })
    }
    if (-not (Test-Property -Object $script:State.overlay -Name 'speakers')) {
        $legacySpeaker = $script:State.overlay.speaker
        $script:State.overlay | Add-Member -NotePropertyName speakers -NotePropertyValue @(
            [pscustomobject]@{
                name = if (Test-Property -Object $legacySpeaker -Name 'name') { [string]$legacySpeaker.name } else { '' }
                description = if (Test-Property -Object $legacySpeaker -Name 'description') { [string]$legacySpeaker.description } else { '' }
                showDescription = if (Test-Property -Object $legacySpeaker -Name 'showDescription') { [bool]$legacySpeaker.showDescription } else { $true }
            },
            [pscustomobject]@{ name = ''; description = ''; showDescription = $true },
            [pscustomobject]@{ name = ''; description = ''; showDescription = $true },
            [pscustomobject]@{ name = ''; description = ''; showDescription = $true }
        )
    }
    $existingSpeakers = @($script:State.overlay.speakers)
    while ($existingSpeakers.Count -lt 4) {
        $existingSpeakers += [pscustomobject]@{ name = ''; description = ''; showDescription = $true }
    }
    if ($existingSpeakers.Count -gt 4) {
        $existingSpeakers = $existingSpeakers[0..3]
    }
    $script:State.overlay.speakers = $existingSpeakers
    if (-not (Test-Property -Object $script:State.overlay -Name 'activeSpeakerIndex') -or [int]$script:State.overlay.activeSpeakerIndex -notin 0..3) {
        $script:State.overlay | Add-Member -NotePropertyName activeSpeakerIndex -NotePropertyValue 0 -Force
    }
    if (-not (Test-Property -Object $script:State.overlay -Name 'activeSpeakerIndices')) {
        $script:State.overlay | Add-Member -NotePropertyName activeSpeakerIndices -NotePropertyValue @() -Force
    }
    elseif ($null -eq $script:State.overlay.activeSpeakerIndices) {
        # A null legacy value means that no lower third was on air, not LT 1.
        $script:State.overlay.activeSpeakerIndices = @()
    }
    else {
        $activeIndices = @($script:State.overlay.activeSpeakerIndices) |
            ForEach-Object { [int]$_ } |
            Where-Object { $_ -ge 0 -and $_ -le 3 } |
            Select-Object -Unique
        $script:State.overlay.activeSpeakerIndices = @($activeIndices)
    }
    if (-not (Test-Property -Object $script:State.overlay -Name 'studyMaterialIndex')) {
        $script:State.overlay | Add-Member -NotePropertyName studyMaterialIndex -NotePropertyValue 0
    }
    else {
        $script:State.overlay.studyMaterialIndex = [Math]::Max(0, [int]$script:State.overlay.studyMaterialIndex)
    }
    # Lower thirds are live session controls and must never return from a
    # previous run without an explicit operator click.
    $script:State.overlay.activeSpeakerIndices = @()
    # Do not resurrect a presentation after a server restart. The operator
    # should explicitly put the cover, part, timer, or QR on air again.
    $script:State.overlay.visible = $false
    # A stale video mode with an empty source makes the overlay look blank.
    # Restarting in the cover mode keeps the page renderable until an explicit
    # operator action selects another scene.
    if ($script:State.overlay.mode -eq 'video') {
        $script:State.overlay.mode = 'cover'
    }
    # A hidden part overlay must not carry a QR from an older selection across
    # restarts. The panel will write the current part resource when requested.
    if ($script:State.overlay.mode -eq 'part') {
        $script:State.overlay.resource = [pscustomobject]@{
            label = ''
            title = ''
            subtitle = ''
            url = ''
            caption = ''
            items = @()
        }
    }
    if (-not (Test-Property -Object $script:State.overlay -Name 'video')) {
        $script:State.overlay | Add-Member -NotePropertyName video -NotePropertyValue ([pscustomobject]@{
            url = ''; poster = ''; duration = 0; playing = $false; title = ''; description = ''; currentTime = 0; volume = 100; desiredPlaying = $false; observedStatus = 'idle'; showTitle = $false; sectionKey = 'neutral'; partId = ''
        })
    } else {
        $script:State.overlay.video.url = ''
        $script:State.overlay.video.poster = ''
        $script:State.overlay.video.duration = 0
        $script:State.overlay.video.playing = $false
        $script:State.overlay.video.title = ''
        if (-not (Test-Property -Object $script:State.overlay.video -Name 'description')) { $script:State.overlay.video | Add-Member -NotePropertyName description -NotePropertyValue '' -Force }
        else { $script:State.overlay.video.description = '' }
        $script:State.overlay.video.currentTime = 0
        $script:State.overlay.video.volume = 100
        if (-not (Test-Property -Object $script:State.overlay.video -Name 'desiredPlaying')) { $script:State.overlay.video | Add-Member -NotePropertyName desiredPlaying -NotePropertyValue $false -Force }
        else { $script:State.overlay.video.desiredPlaying = $false }
        if (-not (Test-Property -Object $script:State.overlay.video -Name 'observedStatus')) { $script:State.overlay.video | Add-Member -NotePropertyName observedStatus -NotePropertyValue 'idle' -Force }
        else { $script:State.overlay.video.observedStatus = 'idle' }
        if (-not (Test-Property -Object $script:State.overlay.video -Name 'showTitle')) { $script:State.overlay.video | Add-Member -NotePropertyName showTitle -NotePropertyValue $false -Force }
        else { $script:State.overlay.video.showTitle = $false }
        if (-not (Test-Property -Object $script:State.overlay.video -Name 'sectionKey')) { $script:State.overlay.video | Add-Member -NotePropertyName sectionKey -NotePropertyValue 'neutral' -Force }
        if (-not (Test-Property -Object $script:State.overlay.video -Name 'partId')) { $script:State.overlay.video | Add-Member -NotePropertyName partId -NotePropertyValue '' -Force }
    }
    if (-not (Test-Property -Object $script:State.overlay -Name 'performanceMode')) {
        $script:State.overlay | Add-Member -NotePropertyName performanceMode -NotePropertyValue (New-DefaultState).overlay.performanceMode
    }
    elseif ($script:State.overlay.performanceMode -eq 'balanced') {
        # Preserve existing users' former "Padrão" choice as the new complete profile.
        $script:State.overlay.performanceMode = 'full'
    }
    elseif ($script:State.overlay.performanceMode -notin @('low', 'normal', 'full', 'custom')) {
        $script:State.overlay.performanceMode = (New-DefaultState).overlay.performanceMode
    }
    if (-not (Test-Property -Object $script:State -Name 'timer')) {
        $script:State | Add-Member -NotePropertyName timer -NotePropertyValue (New-DefaultState).timer
    }
    if (-not (Test-Property -Object $script:State.overlay -Name 'resource')) {
        $script:State.overlay | Add-Member -NotePropertyName resource -NotePropertyValue (New-DefaultState).overlay.resource
    }
    if (-not (Test-Property -Object $script:State.timer -Name 'displayMode')) { $script:State.timer | Add-Member -NotePropertyName displayMode -NotePropertyValue 'timer' }
    elseif ($script:State.timer.displayMode -notin @('timer', 'stopwatch', 'clock')) { $script:State.timer.displayMode = 'timer' }
    if (-not (Test-Property -Object $script:State.timer -Name 'durationSeconds')) { $script:State.timer | Add-Member -NotePropertyName durationSeconds -NotePropertyValue 300 }
    if (-not (Test-Property -Object $script:State.timer -Name 'remainingSeconds')) { $script:State.timer | Add-Member -NotePropertyName remainingSeconds -NotePropertyValue ([int]$script:State.timer.durationSeconds) }
    if (-not (Test-Property -Object $script:State.timer -Name 'elapsedSeconds')) { $script:State.timer | Add-Member -NotePropertyName elapsedSeconds -NotePropertyValue 0 }
    if (-not (Test-Property -Object $script:State.timer -Name 'status')) { $script:State.timer | Add-Member -NotePropertyName status -NotePropertyValue 'idle' }
    elseif ($script:State.timer.status -notin @('idle', 'running', 'waiting', 'paused')) { $script:State.timer.status = 'idle' }
    if (-not (Test-Property -Object $script:State.timer -Name 'autoCover')) { $script:State.timer | Add-Member -NotePropertyName autoCover -NotePropertyValue $true }
    if (-not (Test-Property -Object $script:State.timer -Name 'startedAt')) { $script:State.timer | Add-Member -NotePropertyName startedAt -NotePropertyValue '' }
    if (-not (Test-Property -Object $script:State.timer -Name 'zeroAt')) { $script:State.timer | Add-Member -NotePropertyName zeroAt -NotePropertyValue '' }
    foreach ($resourceField in @(@{ Name = 'label'; Value = 'Material para leitura' }, @{ Name = 'caption'; Value = 'Leia no site' })) {
        if (-not (Test-Property -Object $script:State.overlay.resource -Name $resourceField.Name)) {
            $script:State.overlay.resource | Add-Member -NotePropertyName $resourceField.Name -NotePropertyValue $resourceField.Value
        }
    }
    if (-not (Test-Property -Object $script:State -Name 'settings')) {
        $script:State | Add-Member -NotePropertyName settings -NotePropertyValue (New-DefaultState).settings
    }
    else {
        foreach ($field in @(
            @{ Name = 'nextCueBehavior'; Value = 'preview' },
            @{ Name = 'timelineEnabled'; Value = $true },
            @{ Name = 'timelineAutomatic'; Value = $true },
            @{ Name = 'timelineOpeningSeconds'; Value = 300 },
            @{ Name = 'timelineAutoPrepare'; Value = $true },
            @{ Name = 'timelineAutoStartOnHide'; Value = $true },
            @{ Name = 'mediaDownloadEnabled'; Value = $true },
            @{ Name = 'timelinePrepareLeadSeconds'; Value = 15 },
            @{ Name = 'timelineSongCompletePercent'; Value = 90 },
            @{ Name = 'timelinePrepareAfterHideSeconds'; Value = 300 },
            @{ Name = 'timelineUnknownPolicy'; Value = 'exclude' },
            @{ Name = 'timelinePacingToleranceSeconds'; Value = 30 },
            @{ Name = 'timelinePacingWarningSeconds'; Value = 120 },
            @{ Name = 'multiviewEnabled'; Value = $true },
            @{ Name = 'preflightEnabled'; Value = $true },
            @{ Name = 'touchGestures'; Value = $false },
            @{ Name = 'touchLongPressMs'; Value = 1000 },
            @{ Name = 'touchSwipeThreshold'; Value = 72 },
            @{ Name = 'waveformMarkers'; Value = 'auto' }
        )) {
            if (-not (Test-Property -Object $script:State.settings -Name $field.Name)) {
                $script:State.settings | Add-Member -NotePropertyName $field.Name -NotePropertyValue $field.Value -Force
            }
        }
        if ($script:State.settings.nextCueBehavior -notin @('preview', 'air')) { $script:State.settings.nextCueBehavior = 'preview' }
        $script:State.settings.timelineEnabled = [bool]$script:State.settings.timelineEnabled
        $script:State.settings.timelineAutomatic = [bool]$script:State.settings.timelineAutomatic
        $script:State.settings.timelineOpeningSeconds = [Math]::Max(30, [Math]::Min(3600, [int]$script:State.settings.timelineOpeningSeconds))
        $script:State.settings.timelineAutoPrepare = [bool]$script:State.settings.timelineAutoPrepare
        $script:State.settings.timelineAutoStartOnHide = [bool]$script:State.settings.timelineAutoStartOnHide
        $script:State.settings.mediaDownloadEnabled = [bool]$script:State.settings.mediaDownloadEnabled
        $script:State.settings.timelinePrepareLeadSeconds = [Math]::Max(0, [Math]::Min(300, [int]$script:State.settings.timelinePrepareLeadSeconds))
        $script:State.settings.timelineSongCompletePercent = [Math]::Max(50, [Math]::Min(100, [int]$script:State.settings.timelineSongCompletePercent))
        $script:State.settings.timelinePrepareAfterHideSeconds = [Math]::Max(0, [Math]::Min(3600, [int]$script:State.settings.timelinePrepareAfterHideSeconds))
        if ($script:State.settings.timelineUnknownPolicy -notin @('exclude', 'indeterminate')) { $script:State.settings.timelineUnknownPolicy = 'exclude' }
        $script:State.settings.timelinePacingToleranceSeconds = [Math]::Max(5, [Math]::Min(300, [int]$script:State.settings.timelinePacingToleranceSeconds))
        $script:State.settings.timelinePacingWarningSeconds = [Math]::Max($script:State.settings.timelinePacingToleranceSeconds, [Math]::Min(1800, [int]$script:State.settings.timelinePacingWarningSeconds))
        $script:State.settings.multiviewEnabled = [bool]$script:State.settings.multiviewEnabled
        $script:State.settings.preflightEnabled = [bool]$script:State.settings.preflightEnabled
        $script:State.settings.touchGestures = [bool]$script:State.settings.touchGestures
        $script:State.settings.touchLongPressMs = [Math]::Max(500, [Math]::Min(3000, [int]$script:State.settings.touchLongPressMs))
        $script:State.settings.touchSwipeThreshold = [Math]::Max(48, [Math]::Min(180, [int]$script:State.settings.touchSwipeThreshold))
        if ($script:State.settings.waveformMarkers -notin @('auto', 'off')) { $script:State.settings.waveformMarkers = 'auto' }
        if (-not (Test-Property -Object $script:State.settings -Name 'sourceLanguage')) {
            $script:State.settings | Add-Member -NotePropertyName sourceLanguage -NotePropertyValue (Get-DefaultSourceLanguage)
        }
        elseif ([string]$script:State.settings.sourceLanguage -notin (Get-ConfiguredSourceLanguages)) {
            $script:State.settings.sourceLanguage = Get-DefaultSourceLanguage
        }
        if (-not (Test-Property -Object $script:State.settings -Name 'panelScale')) { $script:State.settings | Add-Member -NotePropertyName panelScale -NotePropertyValue 'normal' }
        elseif ($script:State.settings.panelScale -notin @('small', 'normal', 'large')) { $script:State.settings.panelScale = 'normal' }
        if (-not (Test-Property -Object $script:State.settings -Name 'overlayScale')) { $script:State.settings | Add-Member -NotePropertyName overlayScale -NotePropertyValue 'normal' }
        elseif ($script:State.settings.overlayScale -notin @('small', 'normal', 'large')) { $script:State.settings.overlayScale = 'normal' }
        if (-not (Test-Property -Object $script:State.settings -Name 'sectionOrder')) { $script:State.settings | Add-Member -NotePropertyName sectionOrder -NotePropertyValue (New-DefaultState).settings.sectionOrder }
        elseif ('resource' -notin @($script:State.settings.sectionOrder)) { $script:State.settings.sectionOrder = @($script:State.settings.sectionOrder) + 'resource' }
        if (-not (Test-Property -Object $script:State.settings -Name 'lowerThirdLayout')) { $script:State.settings | Add-Member -NotePropertyName lowerThirdLayout -NotePropertyValue 'split' }
        elseif ($script:State.settings.lowerThirdLayout -notin @('split', 'manual')) { $script:State.settings.lowerThirdLayout = 'split' }
        if (-not (Test-Property -Object $script:State.settings -Name 'speakerPositions')) { $script:State.settings | Add-Member -NotePropertyName speakerPositions -NotePropertyValue @('left', 'center', 'right', 'right') }
        $positions = @($script:State.settings.speakerPositions)
        while ($positions.Count -lt 4) { $positions += 'center' }
        $script:State.settings.speakerPositions = @($positions[0..3] | ForEach-Object { if ($_ -in @('left', 'center', 'right')) { [string]$_ } else { 'center' } })
        if (-not (Test-Property -Object $script:State.settings -Name 'speakerSlotCount')) { $script:State.settings | Add-Member -NotePropertyName speakerSlotCount -NotePropertyValue 4 }
        elseif ([int]$script:State.settings.speakerSlotCount -notin @(2, 4)) { $script:State.settings.speakerSlotCount = 4 }
        if (-not (Test-Property -Object $script:State.settings -Name 'lowerThirdLongName')) { $script:State.settings | Add-Member -NotePropertyName lowerThirdLongName -NotePropertyValue 'shrink' }
        elseif ($script:State.settings.lowerThirdLongName -notin @('shrink', 'grow')) { $script:State.settings.lowerThirdLongName = 'shrink' }
        if (-not (Test-Property -Object $script:State.settings -Name 'panelTheme')) { $script:State.settings | Add-Member -NotePropertyName panelTheme -NotePropertyValue (New-DefaultState).settings.panelTheme }
        elseif ($script:State.settings.panelTheme -notin @('light', 'dark')) { $script:State.settings.panelTheme = (New-DefaultState).settings.panelTheme }
        if (-not (Test-Property -Object $script:State.settings -Name 'cacheWeeks')) { $script:State.settings | Add-Member -NotePropertyName cacheWeeks -NotePropertyValue (New-DefaultState).settings.cacheWeeks }
        else {
            $script:State.settings.cacheWeeks = [Math]::Max(1, [Math]::Min(52, [int]$script:State.settings.cacheWeeks))
        }
        if (-not (Test-Property -Object $script:State.settings -Name 'autoCoverDelaySeconds')) { $script:State.settings | Add-Member -NotePropertyName autoCoverDelaySeconds -NotePropertyValue 5 }
        else { $script:State.settings.autoCoverDelaySeconds = [Math]::Max(0, [Math]::Min(120, [int]$script:State.settings.autoCoverDelaySeconds)) }
        if (-not (Test-Property -Object $script:State.settings -Name 'gridColumns')) { $script:State.settings | Add-Member -NotePropertyName gridColumns -NotePropertyValue 3 }
        else { $script:State.settings.gridColumns = [Math]::Max(2, [Math]::Min(6, [int]$script:State.settings.gridColumns)) }
        if (-not (Test-Property -Object $script:State.settings -Name 'liveIndicatorStyle')) { $script:State.settings | Add-Member -NotePropertyName liveIndicatorStyle -NotePropertyValue (New-DefaultState).settings.liveIndicatorStyle }
        elseif ($script:State.settings.liveIndicatorStyle -notin @('dot', 'vivo', 'live')) { $script:State.settings.liveIndicatorStyle = (New-DefaultState).settings.liveIndicatorStyle }
        if (-not (Test-Property -Object $script:State.settings -Name 'liveIndicatorPosition')) { $script:State.settings | Add-Member -NotePropertyName liveIndicatorPosition -NotePropertyValue 'top-right' }
        elseif ($script:State.settings.liveIndicatorPosition -notin @('top-right', 'top-left', 'bottom-right', 'bottom-left')) { $script:State.settings.liveIndicatorPosition = 'top-right' }
        if (-not (Test-Property -Object $script:State.settings -Name 'sectionLayout')) {
            $script:State.settings | Add-Member -NotePropertyName sectionLayout -NotePropertyValue (New-DefaultState).settings.sectionLayout
        }
        if (-not (Test-Property -Object $script:State.settings -Name 'sectionHeight')) {
            $script:State.settings | Add-Member -NotePropertyName sectionHeight -NotePropertyValue (New-DefaultState).settings.sectionHeight
        }
        else {
            foreach ($sectionId in @('presentation', 'timer', 'program', 'media', 'resource', 'speakers', 'settings')) {
                if (-not (Test-Property -Object $script:State.settings.sectionHeight -Name $sectionId)) {
                    $script:State.settings.sectionHeight | Add-Member -NotePropertyName $sectionId -NotePropertyValue 'auto'
                }
                elseif ([string]$script:State.settings.sectionHeight.$sectionId -notmatch '^(?:auto|[1-4])$') {
                    $script:State.settings.sectionHeight.$sectionId = 'auto'
                }
            }
        }
        if (-not (Test-Property -Object $script:State.settings -Name 'performanceOptions')) { $script:State.settings | Add-Member -NotePropertyName performanceOptions -NotePropertyValue (New-DefaultState).settings.performanceOptions }
        if (-not (Test-Property -Object $script:State.settings.performanceOptions -Name 'animations')) { $script:State.settings.performanceOptions | Add-Member -NotePropertyName animations -NotePropertyValue 'full' }
        elseif ($script:State.settings.performanceOptions.animations -notin @('off', 'reduced', 'full')) { $script:State.settings.performanceOptions.animations = 'full' }
        if (-not (Test-Property -Object $script:State.settings.performanceOptions -Name 'onlineFonts')) { $script:State.settings.performanceOptions | Add-Member -NotePropertyName onlineFonts -NotePropertyValue $true }
        if (-not (Test-Property -Object $script:State.settings.performanceOptions -Name 'fastUpdates')) { $script:State.settings.performanceOptions | Add-Member -NotePropertyName fastUpdates -NotePropertyValue $true }
        if (-not (Test-Property -Object $script:State.settings -Name 'qrPanelEnabled')) { $script:State.settings | Add-Member -NotePropertyName qrPanelEnabled -NotePropertyValue $false }
        if (-not (Test-Property -Object $script:State.settings -Name 'qrSelectionMode')) { $script:State.settings | Add-Member -NotePropertyName qrSelectionMode -NotePropertyValue 'all' }
        elseif ($script:State.settings.qrSelectionMode -notin @('all', 'selected')) { $script:State.settings.qrSelectionMode = 'all' }
        if (-not (Test-Property -Object $script:State.settings -Name 'qrDisplayMode')) { $script:State.settings | Add-Member -NotePropertyName qrDisplayMode -NotePropertyValue 'detailed' }
        elseif ($script:State.settings.qrDisplayMode -notin @('simple', 'detailed')) { $script:State.settings.qrDisplayMode = 'detailed' }
        if (-not (Test-Property -Object $script:State.settings -Name 'qrCustomItems')) { $script:State.settings | Add-Member -NotePropertyName qrCustomItems -NotePropertyValue @() }
        if (-not (Test-Property -Object $script:State.settings -Name 'qrPartIds')) { $script:State.settings | Add-Member -NotePropertyName qrPartIds -NotePropertyValue @() }
        if (-not (Test-Property -Object $script:State.settings -Name 'qrInPartEnabled')) { $script:State.settings | Add-Member -NotePropertyName qrInPartEnabled -NotePropertyValue $true }
        if (-not (Test-Property -Object $script:State.settings -Name 'studyMaterialRotationMode')) { $script:State.settings | Add-Member -NotePropertyName studyMaterialRotationMode -NotePropertyValue 'manual' }
        elseif ($script:State.settings.studyMaterialRotationMode -notin @('manual', 'auto')) { $script:State.settings.studyMaterialRotationMode = 'manual' }
        if (-not (Test-Property -Object $script:State.settings -Name 'studyMaterialRotationSeconds')) { $script:State.settings | Add-Member -NotePropertyName studyMaterialRotationSeconds -NotePropertyValue 5 }
        else { $script:State.settings.studyMaterialRotationSeconds = [Math]::Max(2, [Math]::Min(120, [int]$script:State.settings.studyMaterialRotationSeconds)) }
        if (-not (Test-Property -Object $script:State.settings -Name 'partQrIds')) { $script:State.settings | Add-Member -NotePropertyName partQrIds -NotePropertyValue @() }
        if (-not (Test-Property -Object $script:State.settings -Name 'partImageHiddenIds')) { $script:State.settings | Add-Member -NotePropertyName partImageHiddenIds -NotePropertyValue @() }
        if (-not (Test-Property -Object $script:State.settings -Name 'partStudyDetailsIds')) { $script:State.settings | Add-Member -NotePropertyName partStudyDetailsIds -NotePropertyValue @() }
        if (-not (Test-Property -Object $script:State.settings -Name 'sectionVisibility')) {
            $script:State.settings | Add-Member -NotePropertyName sectionVisibility -NotePropertyValue (New-DefaultState).settings.sectionVisibility
        }
        else {
            foreach ($sectionId in @('presentation', 'timer', 'program', 'media', 'resource', 'speakers', 'settings')) {
                if (-not (Test-Property -Object $script:State.settings.sectionVisibility -Name $sectionId)) {
                    $script:State.settings.sectionVisibility | Add-Member -NotePropertyName $sectionId -NotePropertyValue $true
                }
                else { $script:State.settings.sectionVisibility.$sectionId = [bool]$script:State.settings.sectionVisibility.$sectionId }
            }
        }
        $allowedSections = @('presentation', 'timer', 'program', 'media', 'resource', 'speakers', 'settings')
        foreach ($sectionId in $allowedSections) {
            $defaultSize = [string](New-DefaultState).settings.sectionLayout.$sectionId
            if (-not (Test-Property -Object $script:State.settings.sectionLayout -Name $sectionId)) {
                $script:State.settings.sectionLayout | Add-Member -NotePropertyName $sectionId -NotePropertyValue $defaultSize
            }
            elseif ($loadedVersion -lt 7) {
                # The multi-column grid starts balanced instead of carrying
                # legacy full/half widths into a different sizing model.
                $script:State.settings.sectionLayout.$sectionId = $defaultSize
            }
            elseif ([string]$script:State.settings.sectionLayout.$sectionId -notmatch '^(?:[1-6]|full)$') {
                $script:State.settings.sectionLayout.$sectionId = $defaultSize
            }
        }
        if (-not (Test-Property -Object $script:State.settings -Name 'shortcuts')) {
            $script:State.settings | Add-Member -NotePropertyName shortcuts -NotePropertyValue (New-DefaultState).settings.shortcuts
        }
        else {
            $shortcutItems = [System.Collections.Generic.List[object]]::new()
            foreach ($shortcut in @($script:State.settings.shortcuts)) {
                if ($shortcut -and (Test-Property -Object $shortcut -Name 'action')) { [void]$shortcutItems.Add($shortcut) }
            }
            foreach ($defaultShortcut in @((New-DefaultState).settings.shortcuts)) {
                if (-not @($shortcutItems | Where-Object { [string]$_.action -eq [string]$defaultShortcut.action }).Count) {
                    [void]$shortcutItems.Add($defaultShortcut)
                }
            }
            $script:State.settings.shortcuts = $shortcutItems.ToArray()
        }
        if (Test-Property -Object $script:State.settings -Name 'videoQuality') {
            $validQualities = @('1080p', '720p', '480p', '360p', '240p')
            if ($script:State.settings.videoQuality -notin $validQualities) { $script:State.settings.videoQuality = '1080p' }
        } else {
            $script:State.settings | Add-Member -NotePropertyName videoQuality -NotePropertyValue '1080p' -Force
        }
        if (-not (Test-Property -Object $script:State.settings -Name 'outputResolution')) {
            $script:State.settings | Add-Member -NotePropertyName outputResolution -NotePropertyValue 'auto'
        }
        elseif ($script:State.settings.outputResolution -notin @('auto', '720p', '1080p', '4k')) {
            $script:State.settings.outputResolution = 'auto'
        }
        if (-not (Test-Property -Object $script:State.settings -Name 'panelVideoEngine')) {
            $script:State.settings | Add-Member -NotePropertyName panelVideoEngine -NotePropertyValue 'plyr'
        }
        elseif ($script:State.settings.panelVideoEngine -notin @('native', 'plyr')) {
            $script:State.settings.panelVideoEngine = 'plyr'
        }
        if (-not (Test-Property -Object $script:State.settings -Name 'overlayVideoEngine')) {
            $script:State.settings | Add-Member -NotePropertyName overlayVideoEngine -NotePropertyValue 'plyr'
        }
        elseif ($script:State.settings.overlayVideoEngine -notin @('native', 'plyr')) {
            $script:State.settings.overlayVideoEngine = 'plyr'
        }
        if (-not (Test-Property -Object $script:State.settings -Name 'sourceOptions')) {
            $script:State.settings | Add-Member -NotePropertyName sourceOptions -NotePropertyValue (New-DefaultState).settings.sourceOptions
        }
        if (-not (Test-Property -Object $script:State.settings.sourceOptions -Name 'officialFirst')) { $script:State.settings.sourceOptions | Add-Member -NotePropertyName officialFirst -NotePropertyValue $true }
        if (-not (Test-Property -Object $script:State.settings.sourceOptions -Name 'allowPlaylist')) { $script:State.settings.sourceOptions | Add-Member -NotePropertyName allowPlaylist -NotePropertyValue $true }
        if (-not (Test-Property -Object $script:State.settings.sourceOptions -Name 'jwLibraryMode')) { $script:State.settings.sourceOptions | Add-Member -NotePropertyName jwLibraryMode -NotePropertyValue 'off' }
        elseif ($script:State.settings.sourceOptions.jwLibraryMode -notin @('off', 'fallback')) { $script:State.settings.sourceOptions.jwLibraryMode = 'off' }
        if (-not (Test-Property -Object $script:State.settings.sourceOptions -Name 'cacheRevalidateHours')) { $script:State.settings.sourceOptions | Add-Member -NotePropertyName cacheRevalidateHours -NotePropertyValue 72 }
        else { $script:State.settings.sourceOptions.cacheRevalidateHours = [Math]::Max(1, [Math]::Min(720, [int]$script:State.settings.sourceOptions.cacheRevalidateHours)) }
        if (-not (Test-Property -Object $script:State.settings.sourceOptions -Name 'wolCatalogMode')) { $script:State.settings.sourceOptions | Add-Member -NotePropertyName wolCatalogMode -NotePropertyValue 'suggest' }
        elseif ($script:State.settings.sourceOptions.wolCatalogMode -notin @('off', 'suggest')) { $script:State.settings.sourceOptions.wolCatalogMode = 'suggest' }
        if (-not (Test-Property -Object $script:State.settings.sourceOptions -Name 'wolCatalogRefreshDays')) { $script:State.settings.sourceOptions | Add-Member -NotePropertyName wolCatalogRefreshDays -NotePropertyValue 7 }
        else { $script:State.settings.sourceOptions.wolCatalogRefreshDays = [Math]::Max(1, [Math]::Min(30, [int]$script:State.settings.sourceOptions.wolCatalogRefreshDays)) }
    }
    if (-not (Test-Property -Object $script:State -Name 'activity')) {
        $script:State | Add-Member -NotePropertyName activity -NotePropertyValue (New-DefaultState).activity
    }
    if (-not (Test-Property -Object $script:State -Name 'startup')) {
        $script:State | Add-Member -NotePropertyName startup -NotePropertyValue (New-DefaultState).startup
    }
    else {
        foreach ($property in @('status', 'progress', 'message')) {
            if (-not (Test-Property -Object $script:State.startup -Name $property)) {
                $defaultStartup = (New-DefaultState).startup
                $script:State.startup | Add-Member -NotePropertyName $property -NotePropertyValue $defaultStartup.$property
            }
        }
    }
    foreach ($property in @('onlineStatus', 'lastOnlineSuccess', 'lastOnlineAttempt', 'lastOnlineError', 'lastLocalSave', 'lastOperatorChange', 'lastOperatorAction')) {
        if (-not (Test-Property -Object $script:State.activity -Name $property)) {
            $value = if ($property -eq 'onlineStatus') { 'unknown' } elseif ($property -eq 'lastLocalSave') { (Get-Date).ToString('o') } else { '' }
            $script:State.activity | Add-Member -NotePropertyName $property -NotePropertyValue $value
        }
    }
    if ($script:State.meeting -and $script:State.meeting.publication) {
        Normalize-MeetingCachePaths -Meeting $script:State.meeting
        [void](Update-OfficialMediaLibrary -Meeting $script:State.meeting)
        $script:State.meeting.publication | Add-Member -NotePropertyName theme -NotePropertyValue (Get-PublicationTheme -CoverPath ([string]$script:State.meeting.publication.coverPath) -Issue ([string]$script:State.meeting.publication.issue)) -Force
    }
    if ($script:State.meeting -and $script:State.activity.onlineStatus -eq 'unknown') {
        # A saved week is immediately usable, but it is honestly labeled as local
        # until the operator requests a fresh WOL/JW synchronization.
        $script:State.activity.onlineStatus = 'cached'
    }

    # A download that was running when the server stopped is not running any more.
    if (Test-Property -Object $script:State -Name 'mediaDownload') { Set-MediaDownloadState -Status 'idle' }

    # Diagnostics describe recent problems; old ones only confuse the sources screen.
    if (Test-Property -Object $script:State -Name 'sourceDiagnostics') {
        $diagnosticsCutoff = (Get-Date).AddHours(-24)
        $script:State.sourceDiagnostics = @($script:State.sourceDiagnostics | Where-Object {
            $stamp = [datetime]::MinValue
            $_ -and [datetime]::TryParse([string]$_.at, [ref]$stamp) -and $stamp -ge $diagnosticsCutoff
        })
    }

    # A meeting never lasts a full workday: a timeline session left running from an
    # earlier day would otherwise report absurd delays (e.g. "late 8408:02").
    $savedTimeline = Get-TimelineState
    if ($savedTimeline -and [string]$savedTimeline.phase -notin @('', 'idle')) {
        $lastActivity = [datetime]::MinValue
        foreach ($stamp in @($savedTimeline.lastTransitionAt, $savedTimeline.activeStartedAt, $savedTimeline.startedAt)) {
            $parsed = [datetime]::MinValue
            if ($stamp -and [datetime]::TryParse([string]$stamp, [ref]$parsed) -and $parsed -gt $lastActivity) { $lastActivity = $parsed }
        }
        if (((Get-Date) - $lastActivity).TotalHours -ge 8) { Reset-AutomaticTimeline }
    }

    if ($script:State.meeting) { [void](Sync-TimelineSchedule) }

    Save-State
}

function Get-DisplayError {
    param([string]$Message)

    $text = [string]$Message
    if ($text -match 'formatar uma cadeia|Índice \(baseado em zero\)|lista de argumentos') {
        return 'Não foi possível ler essa semana. Tente atualizar novamente.'
    }
    if ([string]::IsNullOrWhiteSpace($text)) {
        return 'Não foi possível concluir a atualização.'
    }
    if ($text.Length -gt 180) {
        return $text.Substring(0, 177) + '...'
    }
    return $text
}

function Get-ErrorCode {
    param([AllowNull()][string]$Message)

    $text = [string]$Message
    if ($text -match 'formatar uma cadeia|Índice \(baseado em zero\)|lista de argumentos') { return 'weekReadFailed' }
    if ($text -match '(?i)semana ISO inválida') { return 'invalidWeek' }
    if ($text -match '(?i)servidor remoto retornou.*404|não localizado') { return 'remoteNotFound' }
    if ($text -match '(?i)servidor remoto retornou') { return 'remoteError' }
    if ($text -match '(?i)nenhuma rota oficial respondeu|fonte online') { return 'sourceUnavailable' }
    if ($text -match '(?i)não trouxe o programa|formato da página') { return 'programNotFound' }
    if ($text -match '(?i)dados de outra semana|reunião .* não foi substituída') { return 'wrongWeek' }
    if ($text -match '(?i)link da miniatura.*inválido') { return 'thumbnailInvalid' }
    if ($text -match '(?i)referência oficial não possui uma mídia reproduzível') { return 'officialMediaUnavailable' }
    if ($text -match '(?i)selecione uma mídia válida|mídia selecionada não') { return 'mediaInvalid' }
    if ($text -match '(?i)comando de vídeo inválido') { return 'invalidVideoCommand' }
    if ($text -match '(?i)nenhum vídeo foi selecionado') { return 'noVideoSelected' }
    return ''
}

function Set-OnlineActivity {
    param(
        [ValidateSet('online', 'cached', 'offline')]
        [string]$Status,
        [string]$Error = ''
    )

    $now = (Get-Date).ToString('o')
    $script:State.activity.onlineStatus = $Status
    $script:State.activity.lastOnlineAttempt = $now
    if ($Status -eq 'online') {
        $script:State.activity.lastOnlineSuccess = $now
        $script:State.activity.lastOnlineError = ''
    }
    elseif (-not [string]::IsNullOrWhiteSpace($Error)) {
        $script:State.activity.lastOnlineError = Get-DisplayError $Error
    }
}

function Set-StartupState {
    param([ValidateSet('idle', 'preparing', 'ready', 'error')][string]$Status, [int]$Progress, [string]$Message)
    $script:State.startup.status = $Status
    $script:State.startup.progress = [Math]::Max(0, [Math]::Min(100, $Progress))
    $script:State.startup.message = $Message
    $script:State.revision = [int]$script:State.revision + 1
    Save-State
}
