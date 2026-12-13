# Applying panel requests (settings, program, overlay) to the state.

function Set-OverlayResource {
    param([object]$Resource)

    if (-not $Resource) {
        $Resource = [pscustomobject]@{}
    }
    foreach ($field in @('label', 'title', 'subtitle', 'url', 'caption')) {
        $value = if (Test-Property -Object $Resource -Name $field) { ([string]$Resource.$field).Trim() } else { '' }
        $limit = if ($field -eq 'url') { 900 } elseif ($field -in @('label', 'caption')) { 100 } else { 180 }
        if ($field -eq 'url' -and $value -and $value -notmatch '^https?://') {
            throw 'O link do código QR deve começar com http:// ou https://.'
        }
        $script:State.overlay.resource.$field = $value.Substring(0, [Math]::Min($limit, $value.Length))
    }
}

function Get-ProgramResource {
    param([object]$Part)

    if (-not $Part) { return $null }
    if ((Test-Property -Object $Part -Name 'resourceUrl') -and [string]$Part.resourceUrl -match '^https?://') {
        return [pscustomobject]@{
            label = if (Test-Property -Object $Part -Name 'resourceLabel') { $Part.resourceLabel } else { 'Material para leitura' }
            title = if (Test-Property -Object $Part -Name 'resourceTitle') { $Part.resourceTitle } else { $Part.title }
            subtitle = if (Test-Property -Object $Part -Name 'resourceSubtitle') { $Part.resourceSubtitle } else { '' }
            url = $Part.resourceUrl
            caption = if (Test-Property -Object $Part -Name 'resourceCaption') { $Part.resourceCaption } else { 'Leia no site' }
        }
    }
    $study = if (Test-Property -Object $Part -Name 'study') { $Part.study } else { $null }
    $documentId = if ($study -and (Test-Property -Object $study -Name 'documentId') -and ([string]$study.documentId -match '^\d+$')) { [string]$study.documentId } else { $null }
    if ($documentId) {
        return [pscustomobject]@{
            label = 'Material para leitura'
            title = if ([string]::IsNullOrWhiteSpace([string]$study.book)) { $Part.title } else { $study.book }
            subtitle = (@($study.chapter, $study.subject, $study.title) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }) -join ' · '
            url = "https://www.jw.org/finder?srcid=jwlshare&wtlocale=T&prefer=lang&docid=$($study.documentId)"
            caption = 'Leia no site'
        }
    }
    return $null
}

function Get-ProgramPartIndex {
    param([string]$PartId)

    if (-not $script:State.meeting) { return -1 }
    $parts = @($script:State.meeting.program)
    for ($index = 0; $index -lt $parts.Count; $index++) {
        if ([string]$parts[$index].id -eq [string]$PartId) { return $index }
    }
    return -1
}

function Invoke-PresentationAction {
    param([object]$Incoming)

    $action = if (Test-Property -Object $Incoming -Name 'action') { [string]$Incoming.action } else { '' }
    Stop-ActiveVideo
    switch ($action) {
        'cover' {
            $script:State.overlay.visible = $true
            $script:State.overlay.mode = 'cover'
            $script:State.overlay.activeSpeakerIndices = @()
        }
        'part' {
            $validPart = $null
            if ((Test-Property -Object $Incoming -Name 'partId') -and $script:State.meeting) {
                $validPart = $script:State.meeting.program | Where-Object { $_.id -eq [string]$Incoming.partId } | Select-Object -First 1
                if ($validPart) {
                    $script:State.overlay.selectedPartId = $validPart.id
                    $script:State.overlay.activePartId = $validPart.id
                    $timeline = Get-TimelineState
                    if ($script:State.timer.status -eq 'running' -or -not [string]::IsNullOrWhiteSpace([string]$timeline.sessionId)) {
                        [void](Set-TimelineActiveEvent -ItemId ([string]$validPart.id) -RequestedPhase $(if ($script:State.timer.status -eq 'running') { 'running' } else { 'ready' }) -AllowBeforeStart)
                    }
                }
            }
            if (Test-Property -Object $Incoming -Name 'resource') {
                # Include the resource in the same request as the presentation
                # action so a fast QR click cannot race the output queue.
                Set-OverlayResource -Resource $Incoming.resource
            }
            elseif ($validPart) {
                # Keep older panel builds safe: derive the selected part's
                # current study link instead of reusing a stale QR resource.
                Set-OverlayResource -Resource (Get-ProgramResource -Part $validPart)
            }
            if (Test-Property -Object $Incoming -Name 'studyMaterialIndex') {
                $script:State.overlay.studyMaterialIndex = [Math]::Max(0, [int]$Incoming.studyMaterialIndex)
            }
            $script:State.overlay.visible = $true
            $script:State.overlay.mode = 'part'
            $script:State.overlay.activeSpeakerIndices = @()
        }
        'timer' {
            $script:State.overlay.visible = $true
            $script:State.overlay.mode = 'timer'
            $script:State.overlay.activeSpeakerIndices = @()
        }
        'qr' {
            if ([string]::IsNullOrWhiteSpace([string]$script:State.overlay.resource.url)) { throw 'Informe um link válido antes de exibir o código QR.' }
            $script:State.overlay.visible = $true
            $script:State.overlay.mode = 'qr'
            $script:State.overlay.activeSpeakerIndices = @()
        }
        'speaker' {
            if (Test-Property -Object $Incoming -Name 'index') {
                $index = [int]$Incoming.index
                if ($index -ge 0 -and $index -le 3) {
                    $script:State.overlay.activeSpeakerIndex = $index
                    $script:State.overlay.activeSpeakerIndices = @($index)
                    $script:State.overlay.visible = $false
                }
            }
        }
        'hide' {
            $script:State.overlay.visible = $false
            $script:State.overlay.activeSpeakerIndices = @()
            # Removing the part scene means the speaker starts: count that part's own minutes.
            if (-not (Start-PartTimerAfterHide)) { [void](Schedule-AutomaticPreparationAfterHide) }
        }
        default { throw 'Ação de apresentação inválida.' }
    }

    $script:State.revision = [int]$script:State.revision + 1
    Save-State -Action "Apresentação: $action"
}

function Invoke-SpeakerToggle {
    param([object]$Incoming)

    Stop-ActiveVideo
    $requestedAction = if (Test-Property -Object $Incoming -Name 'action') { [string]$Incoming.action } else { 'toggle' }
    if ($requestedAction -eq 'set') {
        $requested = if (Test-Property -Object $Incoming -Name 'indices') { @($Incoming.indices) } else { @() }
        $valid = @($requested | ForEach-Object { [int]$_ } | Where-Object { $_ -ge 0 -and $_ -le 3 } | Select-Object -Unique | Sort-Object)
        $script:State.overlay.activeSpeakerIndices = @($valid)
        $script:State.overlay.activeSpeakerIndex = if ($valid.Count) { $valid[-1] } else { 0 }
        if ($valid.Count) { $script:State.overlay.visible = $false }
        $script:State.revision = [int]$script:State.revision + 1
        Save-State -Action 'Lower thirds selecionadas'
        return
    }
    if (-not (Test-Property -Object $Incoming -Name 'index')) { throw 'O slot do lower third não foi informado.' }

    $index = [int]$Incoming.index
    if ($index -lt 0 -or $index -gt 3) {
        throw 'O slot do lower third deve estar entre 0 e 3.'
    }

    $active = [System.Collections.Generic.List[int]]::new()
    foreach ($candidate in @($script:State.overlay.activeSpeakerIndices)) {
        $candidateIndex = [int]$candidate
        if ($candidateIndex -ge 0 -and $candidateIndex -le 3 -and -not $active.Contains($candidateIndex)) {
            [void]$active.Add($candidateIndex)
        }
    }
    if ($active.Contains($index)) {
        [void]$active.Remove($index)
    }
    else {
        [void]$active.Add($index)
    }

    $script:State.overlay.activeSpeakerIndices = @($active.ToArray() | Sort-Object)
    $script:State.overlay.activeSpeakerIndex = $index
    if (@($script:State.overlay.activeSpeakerIndices).Count -gt 0) {
        $script:State.overlay.visible = $false
    }

    $script:State.revision = [int]$script:State.revision + 1
    Save-State -Action ("Lower third {0}" -f ($index + 1))
}

function Update-SettingsFromRequest {
    param([object]$Incoming)

    if (-not (Test-Property -Object $Incoming -Name 'settings')) {
        throw 'O corpo da solicitação precisa conter settings.'
    }

    $settings = $Incoming.settings
    $previousLanguage = Get-SourceLanguageCode
    $languageChanged = $false
    if ((Test-Property -Object $Incoming -Name 'performanceMode') -and $Incoming.performanceMode -in @('low', 'normal', 'full', 'custom')) {
        $script:State.overlay.performanceMode = [string]$Incoming.performanceMode
    }
    if (Test-Property -Object $settings -Name 'reset') {
        $reset = [string]$settings.reset
        $defaults = (New-DefaultState).settings
        switch ($reset) {
            'shortcuts' { $script:State.settings.shortcuts = $defaults.shortcuts }
            'layout' {
                $script:State.settings.sectionOrder = $defaults.sectionOrder
                $script:State.settings.sectionLayout = $defaults.sectionLayout
                $script:State.settings.gridColumns = $defaults.gridColumns
            }
            'all' {
                $script:State.settings = $defaults
                $script:State.overlay.performanceMode = (New-DefaultState).overlay.performanceMode
                $script:State.overlay.activeSpeakerIndices = @()
                foreach ($weekFolder in @(Get-ChildItem -LiteralPath $script:CacheWeeksRoot -Directory -ErrorAction SilentlyContinue)) {
                    Remove-Item -LiteralPath $weekFolder.FullName -Recurse -Force -ErrorAction SilentlyContinue
                }
                foreach ($extFolder in @(Get-ChildItem -LiteralPath $script:CacheExternalRoot -Directory -ErrorAction SilentlyContinue)) {
                    Remove-Item -LiteralPath $extFolder.FullName -Recurse -Force -ErrorAction SilentlyContinue
                }
                foreach ($file in @(Get-ChildItem -LiteralPath $script:CacheSharedCoversRoot -File -ErrorAction SilentlyContinue)) {
                    Remove-Item -LiteralPath $file.FullName -Force -ErrorAction SilentlyContinue
                }
                $script:State.meeting = $null
                $script:State.overlay.resource = [pscustomobject]@{ label = ''; title = ''; subtitle = ''; url = ''; caption = 'Leia no site'; items = @() }
                $script:State.overlay.selectedPartId = ''
                $script:State.overlay.activePartId = ''
                $script:State.overlay.studyMaterialIndex = 0
            }
            default { throw 'Tipo de redefinição inválido.' }
        }
        $script:State.revision = [int]$script:State.revision + 1
        Save-State -Action ("Redefinição: {0}" -f $reset)
        Remove-OldWeekCache -KeepWeeks ([int]$script:State.settings.cacheWeeks)
        return
    }
    if ((Test-Property -Object $settings -Name 'panelScale') -and $settings.panelScale -in @('small', 'normal', 'large')) {
        $script:State.settings.panelScale = [string]$settings.panelScale
    }
    if ((Test-Property -Object $settings -Name 'overlayScale') -and $settings.overlayScale -in @('small', 'normal', 'large')) {
        $script:State.settings.overlayScale = [string]$settings.overlayScale
    }
    if ((Test-Property -Object $settings -Name 'panelTheme') -and $settings.panelTheme -in @('light', 'dark')) {
        $script:State.settings.panelTheme = [string]$settings.panelTheme
    }
    if (Test-Property -Object $settings -Name 'sourceLanguage') {
        $requestedLanguage = ([string]$settings.sourceLanguage).ToLowerInvariant()
        if ($requestedLanguage -notin (Get-ConfiguredSourceLanguages)) { throw 'Idioma de fonte inválido.' }
        $script:State.settings.sourceLanguage = $requestedLanguage
        [void](Set-SourceLanguageProfile -Language $requestedLanguage)
        $languageChanged = $requestedLanguage -ne $previousLanguage
    }
    if (Test-Property -Object $settings -Name 'cacheWeeks') {
        $cacheWeeks = [int]$settings.cacheWeeks
        $script:State.settings.cacheWeeks = [Math]::Max(1, [Math]::Min(52, $cacheWeeks))
    }
    if (Test-Property -Object $settings -Name 'videoQuality') {
        $validQualities = @('1080p', '720p', '480p', '360p', '240p')
        $q = [string]$settings.videoQuality
        if ($q -in $validQualities) { $script:State.settings.videoQuality = $q }
    }
    if ((Test-Property -Object $settings -Name 'outputResolution') -and $settings.outputResolution -in @('auto', '720p', '1080p', '4k')) {
        $script:State.settings.outputResolution = [string]$settings.outputResolution
    }
    if ((Test-Property -Object $settings -Name 'panelVideoEngine') -and $settings.panelVideoEngine -in @('native', 'plyr')) {
        $script:State.settings.panelVideoEngine = [string]$settings.panelVideoEngine
    }
    if ((Test-Property -Object $settings -Name 'overlayVideoEngine') -and $settings.overlayVideoEngine -in @('native', 'plyr')) {
        $script:State.settings.overlayVideoEngine = [string]$settings.overlayVideoEngine
    }
    if ((Test-Property -Object $settings -Name 'nextCueBehavior') -and $settings.nextCueBehavior -in @('preview', 'air')) {
        $script:State.settings.nextCueBehavior = [string]$settings.nextCueBehavior
    }
    foreach ($booleanField in @('timelineEnabled', 'timelineAutomatic', 'timelineAutoPrepare', 'timelineAutoStartOnHide', 'mediaDownloadEnabled', 'multiviewEnabled', 'preflightEnabled', 'touchGestures')) {
        if (Test-Property -Object $settings -Name $booleanField) {
            $script:State.settings.$booleanField = [bool]$settings.$booleanField
        }
    }
    if (Test-Property -Object $settings -Name 'timelineOpeningSeconds') {
        $script:State.settings.timelineOpeningSeconds = [Math]::Max(30, [Math]::Min(3600, [int]$settings.timelineOpeningSeconds))
    }
    if (Test-Property -Object $settings -Name 'timelinePrepareLeadSeconds') {
        $script:State.settings.timelinePrepareLeadSeconds = [Math]::Max(0, [Math]::Min(300, [int]$settings.timelinePrepareLeadSeconds))
    }
    if (Test-Property -Object $settings -Name 'timelineSongCompletePercent') {
        $script:State.settings.timelineSongCompletePercent = [Math]::Max(50, [Math]::Min(100, [int]$settings.timelineSongCompletePercent))
    }
    if (Test-Property -Object $settings -Name 'timelinePrepareAfterHideSeconds') {
        $script:State.settings.timelinePrepareAfterHideSeconds = [Math]::Max(0, [Math]::Min(3600, [int]$settings.timelinePrepareAfterHideSeconds))
    }
    if ((Test-Property -Object $settings -Name 'timelineUnknownPolicy') -and $settings.timelineUnknownPolicy -in @('exclude', 'indeterminate')) {
        $script:State.settings.timelineUnknownPolicy = [string]$settings.timelineUnknownPolicy
    }
    if (Test-Property -Object $settings -Name 'timelinePacingToleranceSeconds') {
        $script:State.settings.timelinePacingToleranceSeconds = [Math]::Max(5, [Math]::Min(300, [int]$settings.timelinePacingToleranceSeconds))
    }
    if (Test-Property -Object $settings -Name 'timelinePacingWarningSeconds') {
        $script:State.settings.timelinePacingWarningSeconds = [Math]::Max([int]$script:State.settings.timelinePacingToleranceSeconds, [Math]::Min(1800, [int]$settings.timelinePacingWarningSeconds))
    }
    if (Test-Property -Object $settings -Name 'touchLongPressMs') {
        $script:State.settings.touchLongPressMs = [Math]::Max(500, [Math]::Min(3000, [int]$settings.touchLongPressMs))
    }
    if (Test-Property -Object $settings -Name 'touchSwipeThreshold') {
        $script:State.settings.touchSwipeThreshold = [Math]::Max(48, [Math]::Min(180, [int]$settings.touchSwipeThreshold))
    }
    if ((Test-Property -Object $settings -Name 'waveformMarkers') -and $settings.waveformMarkers -in @('auto', 'off')) {
        $script:State.settings.waveformMarkers = [string]$settings.waveformMarkers
    }
    if (Test-Property -Object $settings -Name 'sourceOptions') {
        $incomingSources = $settings.sourceOptions
        if (Test-Property -Object $incomingSources -Name 'officialFirst') { $script:State.settings.sourceOptions.officialFirst = [bool]$incomingSources.officialFirst }
        if (Test-Property -Object $incomingSources -Name 'allowPlaylist') { $script:State.settings.sourceOptions.allowPlaylist = [bool]$incomingSources.allowPlaylist }
        if ((Test-Property -Object $incomingSources -Name 'jwLibraryMode') -and $incomingSources.jwLibraryMode -in @('off', 'fallback')) { $script:State.settings.sourceOptions.jwLibraryMode = [string]$incomingSources.jwLibraryMode }
        if (Test-Property -Object $incomingSources -Name 'cacheRevalidateHours') { $script:State.settings.sourceOptions.cacheRevalidateHours = [Math]::Max(1, [Math]::Min(720, [int]$incomingSources.cacheRevalidateHours)) }
        if ((Test-Property -Object $incomingSources -Name 'wolCatalogMode') -and $incomingSources.wolCatalogMode -in @('off', 'suggest')) { $script:State.settings.sourceOptions.wolCatalogMode = [string]$incomingSources.wolCatalogMode }
        if (Test-Property -Object $incomingSources -Name 'wolCatalogRefreshDays') { $script:State.settings.sourceOptions.wolCatalogRefreshDays = [Math]::Max(1, [Math]::Min(30, [int]$incomingSources.wolCatalogRefreshDays)) }
    }
    if (Test-Property -Object $settings -Name 'autoCoverDelaySeconds') {
        $script:State.settings.autoCoverDelaySeconds = [Math]::Max(0, [Math]::Min(120, [int]$settings.autoCoverDelaySeconds))
    }
    if (Test-Property -Object $settings -Name 'gridColumns') {
        $script:State.settings.gridColumns = [Math]::Max(2, [Math]::Min(6, [int]$settings.gridColumns))
    }
    if ((Test-Property -Object $settings -Name 'liveIndicatorStyle') -and $settings.liveIndicatorStyle -in @('dot', 'vivo', 'live')) {
        $script:State.settings.liveIndicatorStyle = [string]$settings.liveIndicatorStyle
    }
    if ((Test-Property -Object $settings -Name 'liveIndicatorPosition') -and $settings.liveIndicatorPosition -in @('top-right', 'top-left', 'bottom-right', 'bottom-left')) {
        $script:State.settings.liveIndicatorPosition = [string]$settings.liveIndicatorPosition
    }
    if (Test-Property -Object $settings -Name 'performanceOptions') {
        if ((Test-Property -Object $settings.performanceOptions -Name 'animations') -and $settings.performanceOptions.animations -in @('off', 'reduced', 'full')) { $script:State.settings.performanceOptions.animations = [string]$settings.performanceOptions.animations }
        if (Test-Property -Object $settings.performanceOptions -Name 'onlineFonts') { $script:State.settings.performanceOptions.onlineFonts = [bool]$settings.performanceOptions.onlineFonts }
        if (Test-Property -Object $settings.performanceOptions -Name 'fastUpdates') { $script:State.settings.performanceOptions.fastUpdates = [bool]$settings.performanceOptions.fastUpdates }
    }
    if (Test-Property -Object $settings -Name 'qrPanelEnabled') { $script:State.settings.qrPanelEnabled = [bool]$settings.qrPanelEnabled }
    if ((Test-Property -Object $settings -Name 'qrSelectionMode') -and $settings.qrSelectionMode -in @('all', 'selected')) { $script:State.settings.qrSelectionMode = [string]$settings.qrSelectionMode }
    if ((Test-Property -Object $settings -Name 'qrDisplayMode') -and $settings.qrDisplayMode -in @('simple', 'detailed')) { $script:State.settings.qrDisplayMode = [string]$settings.qrDisplayMode }
    if (Test-Property -Object $settings -Name 'qrCustomItems') {
        $customItems = New-Object System.Collections.Generic.List[object]
        foreach ($item in @($settings.qrCustomItems)) {
            if (-not $item) { continue }
            $title = if (Test-Property -Object $item -Name 'title') { ([string]$item.title).Trim() } else { '' }
            $url = if (Test-Property -Object $item -Name 'url') { ([string]$item.url).Trim() } else { '' }
            if ([string]::IsNullOrWhiteSpace($title) -or $url -notmatch '^https?://') { continue }
            $id = if (Test-Property -Object $item -Name 'id') { ([string]$item.id).Trim() } else { '' }
            if ($id -notmatch '^custom-[A-Za-z0-9_-]+$') { $id = 'custom-' + [guid]::NewGuid().ToString('N').Substring(0, 10) }
            $label = if (Test-Property -Object $item -Name 'label') { ([string]$item.label).Trim() } else { 'Material para leitura' }
            $subtitle = if (Test-Property -Object $item -Name 'subtitle') { ([string]$item.subtitle).Trim() } else { '' }
            $caption = if (Test-Property -Object $item -Name 'caption') { ([string]$item.caption).Trim() } else { 'Leia no site' }
            [void]$customItems.Add([pscustomobject]@{ id = $id; label = $label.Substring(0, [Math]::Min(100, $label.Length)); title = $title.Substring(0, [Math]::Min(180, $title.Length)); subtitle = $subtitle.Substring(0, [Math]::Min(180, $subtitle.Length)); url = $url.Substring(0, [Math]::Min(900, $url.Length)); caption = $caption.Substring(0, [Math]::Min(100, $caption.Length)) })
            if ($customItems.Count -ge 30) { break }
        }
        $script:State.settings.qrCustomItems = @($customItems.ToArray())
    }
    if (Test-Property -Object $settings -Name 'qrPartIds') {
        if ($script:State.meeting) {
            $validPartIds = @($script:State.meeting.program | ForEach-Object { [string]$_.id })
            $script:State.settings.qrPartIds = @($settings.qrPartIds | ForEach-Object { [string]$_ } | Where-Object { $_ -in $validPartIds } | Select-Object -Unique)
        }
    }
    if (Test-Property -Object $settings -Name 'qrInPartEnabled') {
        $script:State.settings.qrInPartEnabled = [bool]$settings.qrInPartEnabled
    }
    if ((Test-Property -Object $settings -Name 'studyMaterialRotationMode') -and $settings.studyMaterialRotationMode -in @('manual', 'auto')) {
        $script:State.settings.studyMaterialRotationMode = [string]$settings.studyMaterialRotationMode
    }
    if (Test-Property -Object $settings -Name 'studyMaterialRotationSeconds') {
        $script:State.settings.studyMaterialRotationSeconds = [Math]::Max(2, [Math]::Min(120, [int]$settings.studyMaterialRotationSeconds))
    }
    if (Test-Property -Object $settings -Name 'partQrIds') {
        if ($script:State.meeting) {
            $validPartIds = @($script:State.meeting.program | ForEach-Object { [string]$_.id })
            $script:State.settings.partQrIds = @($settings.partQrIds | ForEach-Object { [string]$_ } | Where-Object { $_ -in $validPartIds } | Select-Object -Unique)
        }
    }
    if (Test-Property -Object $settings -Name 'partImageHiddenIds') {
        if ($script:State.meeting) {
            $validPartIds = @($script:State.meeting.program | ForEach-Object { [string]$_.id })
            $script:State.settings.partImageHiddenIds = @($settings.partImageHiddenIds | ForEach-Object { [string]$_ } | Where-Object { $_ -in $validPartIds } | Select-Object -Unique)
        }
    }
    if (Test-Property -Object $settings -Name 'partStudyDetailsIds') {
        if ($script:State.meeting) {
            $validPartIds = @($script:State.meeting.program | ForEach-Object { [string]$_.id })
            $script:State.settings.partStudyDetailsIds = @($settings.partStudyDetailsIds | ForEach-Object { [string]$_ } | Where-Object { $_ -in $validPartIds } | Select-Object -Unique)
        }
    }
    if (Test-Property -Object $settings -Name 'sectionOrder') {
        $allowed = @('presentation', 'timer', 'program', 'media', 'resource', 'speakers', 'settings')
        $order = New-Object System.Collections.Generic.List[string]
        foreach ($item in @($settings.sectionOrder)) {
            $value = [string]$item
            if ($value -in $allowed -and -not $order.Contains($value)) { [void]$order.Add($value) }
        }
        foreach ($item in $allowed) {
            if (-not $order.Contains($item)) { [void]$order.Add($item) }
        }
        $script:State.settings.sectionOrder = $order.ToArray()
    }

    if ((Test-Property -Object $settings -Name 'lowerThirdLayout') -and $settings.lowerThirdLayout -in @('split', 'manual')) {
        $script:State.settings.lowerThirdLayout = [string]$settings.lowerThirdLayout
    }
    if (Test-Property -Object $settings -Name 'speakerPositions') {
        $positions = @($settings.speakerPositions)
        $normalized = @()
        for ($index = 0; $index -lt 4; $index++) {
            $position = if ($index -lt $positions.Count) { [string]$positions[$index] } else { 'center' }
            $normalized += if ($position -in @('left', 'center', 'right')) { $position } else { 'center' }
        }
        $script:State.settings.speakerPositions = $normalized
    }
    if ((Test-Property -Object $settings -Name 'speakerSlotCount') -and [int]$settings.speakerSlotCount -in @(2, 4)) {
        $script:State.settings.speakerSlotCount = [int]$settings.speakerSlotCount
        $script:State.overlay.activeSpeakerIndices = @(@($script:State.overlay.activeSpeakerIndices) | Where-Object { [int]$_ -lt $script:State.settings.speakerSlotCount })
    }
    if ((Test-Property -Object $settings -Name 'lowerThirdLongName') -and $settings.lowerThirdLongName -in @('shrink', 'grow')) {
        $script:State.settings.lowerThirdLongName = [string]$settings.lowerThirdLongName
    }
    if (Test-Property -Object $settings -Name 'sectionLayout') {
        $allowedSections = @('presentation', 'timer', 'program', 'media', 'resource', 'speakers', 'settings')
        foreach ($sectionId in $allowedSections) {
            $requestedSize = if (Test-Property -Object $settings.sectionLayout -Name $sectionId) { [string]$settings.sectionLayout.$sectionId } else { '' }
            if ($requestedSize -match '^(?:[1-6]|full)$') {
                $script:State.settings.sectionLayout.$sectionId = $requestedSize
            }
        }
    }
    if (Test-Property -Object $settings -Name 'sectionHeight') {
        $allowedSections = @('presentation', 'timer', 'program', 'media', 'resource', 'speakers', 'settings')
        foreach ($sectionId in $allowedSections) {
            $requestedHeight = if (Test-Property -Object $settings.sectionHeight -Name $sectionId) { [string]$settings.sectionHeight.$sectionId } else { '' }
            if ($requestedHeight -match '^(?:auto|[1-4])$') {
                $script:State.settings.sectionHeight.$sectionId = $requestedHeight
            }
        }
    }
    if (Test-Property -Object $settings -Name 'sectionVisibility') {
        foreach ($sectionId in @('presentation', 'timer', 'program', 'media', 'resource', 'speakers', 'settings')) {
            if (Test-Property -Object $settings.sectionVisibility -Name $sectionId) {
                $script:State.settings.sectionVisibility.$sectionId = [bool]$settings.sectionVisibility.$sectionId
            }
        }
    }
    if (Test-Property -Object $settings -Name 'shortcuts') {
        $allowedActions = @('cover', 'part', 'previousPart', 'nextPart', 'timer', 'timerPlayPause', 'speaker1', 'speaker2', 'speaker3', 'speaker4', 'hide', 'nextCue', 'openSearch', 'timelineStart', 'timelineReset', 'openPreflight', 'toggleMultiview', 'mediaPlayPause', 'mediaRewind10', 'mediaForward15', 'mediaStop', 'mediaTitle')
        $shortcuts = [System.Collections.Generic.List[object]]::new()
        foreach ($shortcut in @($settings.shortcuts) | Select-Object -First 24) {
            if (-not $shortcut -or -not (Test-Property -Object $shortcut -Name 'action')) { continue }
            $action = [string]$shortcut.action
            if ($action -notin $allowedActions) { continue }
            $key = if (Test-Property -Object $shortcut -Name 'key') { ([string]$shortcut.key).Trim() } else { '' }
            if ($key.Length -gt 40) { $key = $key.Substring(0, 40) }
            $id = if (Test-Property -Object $shortcut -Name 'id') { ([string]$shortcut.id -replace '[^A-Za-z0-9_-]', '').Trim() } else { '' }
            if ([string]::IsNullOrWhiteSpace($id)) { $id = [guid]::NewGuid().ToString('N') }
            [void]$shortcuts.Add([pscustomobject]@{ id = $id; action = $action; key = $key })
        }
        $script:State.settings.shortcuts = $shortcuts.ToArray()
    }

    if ($script:State.meeting) { [void](Sync-TimelineSchedule) }
    $script:State.revision = [int]$script:State.revision + 1
    Save-State -Action 'Preferências do painel'
    Remove-OldWeekCache -KeepWeeks ([int]$script:State.settings.cacheWeeks)
    if ($languageChanged -and $script:State.meeting) {
        # Keep the selected week/type while rebuilding the source-language data.
        # The current meeting remains visible until the worker proves its identity.
        $year = [int]$script:State.meeting.year
        $week = [int]$script:State.meeting.week
        $type = Get-MeetingType -Meeting $script:State.meeting
        $script:ManualWeekSelection = $true
        Start-ManualMeetingPreparation -Year $year -Week $week -Type $type
    }
}

function Update-ProgramFromRequest {
    param([object]$Incoming)

    if (-not $script:State.meeting) { throw 'Não há uma reunião carregada para editar.' }
    $action = if (Test-Property -Object $Incoming -Name 'action') { [string]$Incoming.action } else { '' }
    $previousState = $script:State
    $script:State = ($script:State | ConvertTo-Json -Depth 30) | ConvertFrom-Json
    $program = @($script:State.meeting.program)
    try {

    switch ($action) {
        'add' {
            $title = if (Test-Property -Object $Incoming -Name 'title') { ([string]$Incoming.title).Trim() } else { '' }
            if ([string]::IsNullOrWhiteSpace($title)) { throw 'Informe o título da parte.' }
            $duration = if (Test-Property -Object $Incoming -Name 'duration') { ([string]$Incoming.duration).Trim() } else { '' }
            $detail = if (Test-Property -Object $Incoming -Name 'detail') { ([string]$Incoming.detail).Trim() } else { '' }
            $section = if (Test-Property -Object $Incoming -Name 'section') { ([string]$Incoming.section).Trim() } else { 'PROGRAMA' }
            $display = [pscustomobject]@{ title = $true; duration = $true; detail = $true; image = $true; qr = $false; study = $true }
            if (Test-Property -Object $Incoming -Name 'display') {
                foreach ($field in @('title', 'duration', 'detail', 'image', 'qr', 'study')) {
                    if (Test-Property -Object $Incoming.display -Name $field) { $display.$field = [bool]$Incoming.display.$field }
                }
            }
            $study = [pscustomobject]@{ book = ''; chapter = ''; subject = ''; title = ''; sourceUrl = ''; documentId = $null; imagePath = $null }
            if (Test-Property -Object $Incoming -Name 'study') {
                if (Test-Property -Object $Incoming.study -Name 'book') { $study.book = ([string]$Incoming.study.book).Trim() }
                if (Test-Property -Object $Incoming.study -Name 'context') { $study.subject = (([string]$Incoming.study.context).Trim() -replace '^\s*(?:\d+\s*)+', '').Trim() }
                if (Test-Property -Object $Incoming.study -Name 'title') { $study.title = ([string]$Incoming.study.title).Trim() }
            }
            $qrTitle = if ((Test-Property -Object $Incoming -Name 'qr') -and (Test-Property -Object $Incoming.qr -Name 'title')) { ([string]$Incoming.qr.title).Trim() } else { '' }
            $qrUrl = if ((Test-Property -Object $Incoming -Name 'qr') -and (Test-Property -Object $Incoming.qr -Name 'url')) { ([string]$Incoming.qr.url).Trim() } else { '' }
            $qrSubtitle = if ((Test-Property -Object $Incoming -Name 'qr') -and (Test-Property -Object $Incoming.qr -Name 'subtitle')) { ([string]$Incoming.qr.subtitle).Trim() } else { '' }
            $qrCaption = if ((Test-Property -Object $Incoming -Name 'qr') -and (Test-Property -Object $Incoming.qr -Name 'caption')) { ([string]$Incoming.qr.caption).Trim() } else { '' }
            $qrCustom = $false
            if ((Test-Property -Object $Incoming -Name 'qr') -and (Test-Property -Object $Incoming.qr -Name 'custom')) {
                $qrCustom = [System.Convert]::ToBoolean([string]$Incoming.qr.custom)
            }
            if ($qrUrl -and $qrUrl -notmatch '^https?://') { throw 'O link do QR deve começar com http:// ou https://.' }
            $customImagePath = if ((Test-Property -Object $Incoming -Name 'imageData') -and -not [string]::IsNullOrWhiteSpace([string]$Incoming.imageData)) { Save-LocalImage -DataUrl ([string]$Incoming.imageData) -OriginalName ([string]$Incoming.imageName) } elseif ((Test-Property -Object $Incoming -Name 'imageUrl') -and -not [string]::IsNullOrWhiteSpace([string]$Incoming.imageUrl)) { Save-ExternalImageFromUrl -Uri ([string]$Incoming.imageUrl) } else { $null }
            $imageSourceUrl = if (Test-Property -Object $Incoming -Name 'imageUrl') { ([string]$Incoming.imageUrl).Trim() } else { '' }
            $partNumber = ($program | Measure-Object).Count + 1
            $program += [pscustomobject]@{
                id = "custom-$([guid]::NewGuid().ToString('N'))"
                number = $partNumber
                section = $section.Substring(0, [Math]::Min(120, $section.Length)).ToUpperInvariant()
                sectionKey = Get-SectionKey -Section $section
                title = $title.Substring(0, [Math]::Min(240, $title.Length))
                duration = $duration.Substring(0, [Math]::Min(20, $duration.Length))
                detail = $detail.Substring(0, [Math]::Min(800, $detail.Length))
                imagePath = $customImagePath
                imageSourceUrl = $imageSourceUrl.Substring(0, [Math]::Min(900, $imageSourceUrl.Length))
                resourceTitle = $qrTitle.Substring(0, [Math]::Min(180, $qrTitle.Length))
                resourceSubtitle = $qrSubtitle.Substring(0, [Math]::Min(180, $qrSubtitle.Length))
                resourceUrl = $qrUrl.Substring(0, [Math]::Min(900, $qrUrl.Length))
                resourceCaption = $qrCaption.Substring(0, [Math]::Min(100, $qrCaption.Length))
                resourceCustom = $qrCustom
                display = $display
                study = $study
            }
            if ($display.qr) { $script:State.settings.partQrIds = @($script:State.settings.partQrIds + $program[-1].id | Select-Object -Unique) }
            if (-not $display.image) { $script:State.settings.partImageHiddenIds = @($script:State.settings.partImageHiddenIds + $program[-1].id | Select-Object -Unique) }
            if ($display.study) { $script:State.settings.partStudyDetailsIds = @($script:State.settings.partStudyDetailsIds + $program[-1].id | Select-Object -Unique) }
        }
        'update' {
            $id = if (Test-Property -Object $Incoming -Name 'id') { [string]$Incoming.id } else { '' }
            $index = -1
            for ($position = 0; $position -lt $program.Count; $position++) {
                if ($program[$position].id -eq $id) { $index = $position; break }
            }
            if ($index -lt 0) { throw 'A parte selecionada não foi encontrada.' }
            $part = $program[$index]
            foreach ($field in @('title', 'duration', 'detail')) {
                if (Test-Property -Object $Incoming -Name $field) {
                    $value = ([string]$Incoming.$field).Trim()
                    $max = if ($field -eq 'title') { 240 } elseif ($field -eq 'duration') { 20 } else { 800 }
                    $part.$field = $value.Substring(0, [Math]::Min($max, $value.Length))
                }
            }
            if (Test-Property -Object $Incoming -Name 'section') {
                $section = ([string]$Incoming.section).Trim()
                $part.section = $section.Substring(0, [Math]::Min(120, $section.Length)).ToUpperInvariant()
                $part.sectionKey = Get-SectionKey -Section $section
            }
            if (Test-Property -Object $Incoming -Name 'display') {
                if (-not (Test-Property -Object $part -Name 'display')) { $part | Add-Member -NotePropertyName display -NotePropertyValue ([pscustomobject]@{}) }
                foreach ($field in @('title', 'duration', 'detail', 'image', 'qr', 'study')) {
                    if (Test-Property -Object $Incoming.display -Name $field) { $part.display | Add-Member -NotePropertyName $field -NotePropertyValue ([bool]$Incoming.display.$field) -Force }
                }
                $qrIds = @($script:State.settings.partQrIds | Where-Object { $_ -ne $part.id })
                if ($part.display.qr) { $qrIds += $part.id }
                $script:State.settings.partQrIds = @($qrIds | Select-Object -Unique)
                $hiddenIds = @($script:State.settings.partImageHiddenIds | Where-Object { $_ -ne $part.id })
                if (-not $part.display.image) { $hiddenIds += $part.id }
                $script:State.settings.partImageHiddenIds = @($hiddenIds | Select-Object -Unique)
                $studyIds = @($script:State.settings.partStudyDetailsIds | Where-Object { $_ -ne $part.id })
                if ($part.display.study) { $studyIds += $part.id }
                $script:State.settings.partStudyDetailsIds = @($studyIds | Select-Object -Unique)
            }
            if (Test-Property -Object $Incoming -Name 'study') {
                if (-not (Test-Property -Object $part -Name 'study') -or -not $part.study) { $part | Add-Member -NotePropertyName study -NotePropertyValue ([pscustomobject]@{}) -Force }
                foreach ($field in @('book', 'context', 'title')) {
                    if (Test-Property -Object $Incoming.study -Name $field) {
                        $target = if ($field -eq 'context') { 'subject' } else { $field }
                        $studyValue = ([string]$Incoming.study.$field).Trim()
                        if ($target -eq 'subject') { $studyValue = ($studyValue -replace '^\s*(?:\d+\s*)+', '').Trim() }
                        $part.study | Add-Member -NotePropertyName $target -NotePropertyValue $studyValue -Force
                    }
                }
            }
            if (Test-Property -Object $Incoming -Name 'qr') {
                foreach ($field in @(@{ name = 'title'; max = 180 }, @{ name = 'subtitle'; max = 180 }, @{ name = 'caption'; max = 100 }, @{ name = 'url'; max = 900 })) {
                    if (Test-Property -Object $Incoming.qr -Name $field.name) {
                        $value = ([string]$Incoming.qr.($field.name)).Trim()
                        if ($field.name -eq 'url' -and $value -and $value -notmatch '^https?://') { throw 'O link do QR deve começar com http:// ou https://.' }
                        $target = "resource$($field.name.Substring(0,1).ToUpperInvariant())$($field.name.Substring(1))"
                        $part | Add-Member -NotePropertyName $target -NotePropertyValue $value.Substring(0, [Math]::Min($field.max, $value.Length)) -Force
                    }
                }
                $isCustomQr = $false
                if (Test-Property -Object $Incoming.qr -Name 'custom') {
                    $isCustomQr = [System.Convert]::ToBoolean([string]$Incoming.qr.custom)
                }
                $part | Add-Member -NotePropertyName resourceCustom -NotePropertyValue $isCustomQr -Force
            }
            if ((Test-Property -Object $Incoming -Name 'imageData') -and -not [string]::IsNullOrWhiteSpace([string]$Incoming.imageData)) {
                $part.imagePath = Save-LocalImage -DataUrl ([string]$Incoming.imageData) -OriginalName $(if (Test-Property -Object $Incoming -Name 'imageName') { [string]$Incoming.imageName } else { '' })
                $part | Add-Member -NotePropertyName imageSourceUrl -NotePropertyValue '' -Force
            }
            elseif ((Test-Property -Object $Incoming -Name 'imageUrl') -and -not [string]::IsNullOrWhiteSpace([string]$Incoming.imageUrl)) {
                $part.imagePath = Save-ExternalImageFromUrl -Uri ([string]$Incoming.imageUrl)
                $part | Add-Member -NotePropertyName imageSourceUrl -NotePropertyValue ([string]$Incoming.imageUrl).Trim() -Force
            }
        }
        'delete' {
            $id = if (Test-Property -Object $Incoming -Name 'id') { [string]$Incoming.id } else { '' }
            $filtered = @($program | Where-Object { $_.id -ne $id })
            if ($filtered.Count -eq $program.Count) { throw 'A parte selecionada não foi encontrada.' }
            $program = $filtered
            if ($script:State.overlay.selectedPartId -eq $id) {
                $script:State.overlay.selectedPartId = if ($program.Count) { $program[0].id } else { '' }
            }
            if ((Test-Property -Object $script:State.overlay -Name 'activePartId') -and $script:State.overlay.activePartId -eq $id) {
                $script:State.overlay.activePartId = if ($program.Count) { $program[0].id } else { '' }
            }
        }
        default { throw 'Ação de programa inválida.' }
    }

    $script:State.meeting.program = $program
    Save-MeetingCache -Meeting $script:State.meeting
    $script:State.revision = [int]$script:State.revision + 1
    Save-State
    } catch { $script:State = $previousState; throw }
}

function Update-StateFromRequest {
    param([object]$Incoming)

    if (-not (Test-Property -Object $Incoming -Name 'overlay')) {
        throw 'O corpo da solicitação precisa conter overlay.'
    }

    $overlay = $Incoming.overlay
    if (Test-Property -Object $overlay -Name 'visible') {
        $script:State.overlay.visible = [bool]$overlay.visible
    }
    if ((Test-Property -Object $overlay -Name 'mode') -and $overlay.mode -in @('cover', 'part', 'timer', 'qr', 'speaker')) {
        $script:State.overlay.mode = [string]$overlay.mode
    }
    if ((Test-Property -Object $overlay -Name 'performanceMode') -and $overlay.performanceMode -in @('low', 'normal', 'full', 'custom')) {
        $script:State.overlay.performanceMode = [string]$overlay.performanceMode
    }
    if ((Test-Property -Object $overlay -Name 'activePartId') -and $script:State.meeting) {
        $activePart = $script:State.meeting.program | Where-Object { $_.id -eq [string]$overlay.activePartId } | Select-Object -First 1
        if ($activePart) { $script:State.overlay.activePartId = $activePart.id }
    }
    if ((Test-Property -Object $overlay -Name 'selectedPartId') -and $script:State.meeting) {
        $validPart = $script:State.meeting.program | Where-Object { $_.id -eq [string]$overlay.selectedPartId } | Select-Object -First 1
        if ($validPart) {
            $script:State.overlay.selectedPartId = $validPart.id
            $timeline = Get-TimelineState
            # An explicit operator choice always wins over a pending automatic preparation.
            $timeline.pendingPartId = ''
            $timeline.pendingPrepareAt = ''
            if ([string]$timeline.phase -eq 'waiting') { $timeline.phase = 'ready' }
            if (-not (Test-Property -Object $overlay -Name 'resource')) {
                $showQr = $script:State.settings.qrInPartEnabled -ne $false -and @($script:State.settings.partQrIds) -contains $validPart.id
                Set-OverlayResource -Resource $(if ($showQr) { Get-ProgramResource -Part $validPart } else { $null })
            }
        }
    }
    if (Test-Property -Object $overlay -Name 'studyMaterialIndex') {
        $script:State.overlay.studyMaterialIndex = [Math]::Max(0, [int]$overlay.studyMaterialIndex)
    }
    if (Test-Property -Object $overlay -Name 'activeSpeakerIndex') {
        $speakerIndex = [int]$overlay.activeSpeakerIndex
        if ($speakerIndex -ge 0 -and $speakerIndex -le 3) {
            $script:State.overlay.activeSpeakerIndex = $speakerIndex
        }
    }
    if (Test-Property -Object $overlay -Name 'activeSpeakerIndices') {
        $script:State.overlay.activeSpeakerIndices = @(@($overlay.activeSpeakerIndices) |
            ForEach-Object { [int]$_ } |
            Where-Object { $_ -ge 0 -and $_ -le 3 } |
            Select-Object -Unique)
        if (@($script:State.overlay.activeSpeakerIndices).Count -gt 0) {
            $script:State.overlay.activeSpeakerIndex = @($script:State.overlay.activeSpeakerIndices)[0]
        }
    }
    if (Test-Property -Object $overlay -Name 'speakers') {
        $incomingSpeakers = @($overlay.speakers)
        for ($index = 0; $index -lt 4; $index++) {
            if ($index -ge $incomingSpeakers.Count) { continue }
            $incomingSpeaker = $incomingSpeakers[$index]
            if (-not $incomingSpeaker) { continue }
            if (Test-Property -Object $incomingSpeaker -Name 'name') {
                $value = ([string]$incomingSpeaker.name).Trim()
                $script:State.overlay.speakers[$index].name = $value.Substring(0, [Math]::Min(90, $value.Length))
            }
            if (Test-Property -Object $incomingSpeaker -Name 'description') {
                $value = ([string]$incomingSpeaker.description).Trim()
                $script:State.overlay.speakers[$index].description = $value.Substring(0, [Math]::Min(160, $value.Length))
            }
            if (Test-Property -Object $incomingSpeaker -Name 'showDescription') {
                $script:State.overlay.speakers[$index].showDescription = [bool]$incomingSpeaker.showDescription
            }
        }
    }
    if (Test-Property -Object $overlay -Name 'resource') {
        Set-OverlayResource -Resource $overlay.resource
    }
    # New panels send all four slots. Only accept the legacy single-speaker field
    # when an older panel is talking to this server, so LT 1 is not overwritten
    # by the currently active slot.
    if ((Test-Property -Object $overlay -Name 'speaker') -and -not (Test-Property -Object $overlay -Name 'speakers')) {
        $speaker = $overlay.speaker
        if (Test-Property -Object $speaker -Name 'name') {
            $script:State.overlay.speaker.name = ([string]$speaker.name).Trim().Substring(0, [Math]::Min(90, ([string]$speaker.name).Trim().Length))
        }
        if (Test-Property -Object $speaker -Name 'description') {
            $script:State.overlay.speaker.description = ([string]$speaker.description).Trim().Substring(0, [Math]::Min(160, ([string]$speaker.description).Trim().Length))
        }
        if (Test-Property -Object $speaker -Name 'showDescription') {
            $script:State.overlay.speaker.showDescription = [bool]$speaker.showDescription
        }
        $script:State.overlay.speakers[0].name = $script:State.overlay.speaker.name
        $script:State.overlay.speakers[0].description = $script:State.overlay.speaker.description
        $script:State.overlay.speakers[0].showDescription = $script:State.overlay.speaker.showDescription
    }

    $activeIndex = [int]$script:State.overlay.activeSpeakerIndex
    $activeSpeaker = $script:State.overlay.speakers[$activeIndex]
    $script:State.overlay.speaker.name = $activeSpeaker.name
    $script:State.overlay.speaker.description = $activeSpeaker.description
    $script:State.overlay.speaker.showDescription = $activeSpeaker.showDescription

    # Main presentations and lower thirds are exclusive output modes.
    if ([bool]$script:State.overlay.visible) {
        $script:State.overlay.activeSpeakerIndices = @()
    }
    elseif (@($script:State.overlay.activeSpeakerIndices).Count -gt 0) {
        $script:State.overlay.visible = $false
    }

    $script:State.revision = [int]$script:State.revision + 1
    Save-State
}

function Add-NotificationFromRequest {
    param([object]$Incoming)

    $message = if (Test-Property -Object $Incoming -Name 'message') { ([string]$Incoming.message).Trim() } else { '' }
    if ([string]::IsNullOrWhiteSpace($message)) { throw 'A notificação precisa ter uma mensagem.' }
    $tone = if ((Test-Property -Object $Incoming -Name 'tone') -and [string]$Incoming.tone -eq 'error') { 'error' } else { 'info' }
    $id = if (Test-Property -Object $Incoming -Name 'id') { ([string]$Incoming.id -replace '[^A-Za-z0-9_-]', '').Trim() } else { '' }
    if ([string]::IsNullOrWhiteSpace($id)) { $id = [guid]::NewGuid().ToString('N') }
    $timestamp = (Get-Date).ToString('o')
    $entry = [pscustomobject]@{
        id = $id.Substring(0, [Math]::Min(80, $id.Length))
        timestamp = $timestamp
        message = $message.Substring(0, [Math]::Min(220, $message.Length))
        code = if (Test-Property -Object $Incoming -Name 'code') { ([string]$Incoming.code).Trim() } else { '' }
        params = if (Test-Property -Object $Incoming -Name 'params') { $Incoming.params } else { [pscustomobject]@{} }
        tone = $tone
    }
    $history = @($script:State.notifications | Where-Object { $_.id -ne $entry.id }) + $entry
    $script:State.notifications = @($history | Select-Object -Last 100)
    $script:State.revision = [int]$script:State.revision + 1
    return $entry
}
