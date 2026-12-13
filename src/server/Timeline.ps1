# Meeting timeline schedule and automatic transitions.

function Get-TimelineDurationSeconds {
    param([object]$Value)

    if ($null -eq $Value) { return 0 }
    if ($Value -is [byte] -or $Value -is [int16] -or $Value -is [int32] -or $Value -is [int64] -or $Value -is [single] -or $Value -is [double] -or $Value -is [decimal]) {
        return [Math]::Max(0, [int][Math]::Round([double]$Value))
    }
    $text = ([string]$Value).Trim().Replace(',', '.')
    if (-not $text) { return 0 }
    if ($text -match '^(?<minutes>\d{1,4}):(?<seconds>\d{1,2})$') {
        return ([int]$matches.minutes * 60) + [int]$matches.seconds
    }
    if ($text -match '^(?<hours>\d{1,3}):(?<minutes>\d{1,2}):(?<seconds>\d{1,2})$') {
        return ([int]$matches.hours * 3600) + ([int]$matches.minutes * 60) + [int]$matches.seconds
    }
    $number = [regex]::Match($text, '(?<value>\d+(?:\.\d+)?)')
    if (-not $number.Success) { return 0 }
    $seconds = [double]$number.Groups['value'].Value
    if ($text -match '(?i)h(?:oras?)?') { $seconds *= 3600 }
    elseif ($text -match '(?i)m(?:in(?:utos?)?)?') { $seconds *= 60 }
    return [Math]::Max(0, [int][Math]::Round($seconds))
}

function Get-TimelineState {
    if (-not (Test-Property -Object $script:State -Name 'operation') -or -not $script:State.operation) {
        $script:State | Add-Member -NotePropertyName operation -NotePropertyValue (New-DefaultState).operation -Force
    }
    if (-not (Test-Property -Object $script:State.operation -Name 'timeline') -or -not $script:State.operation.timeline) {
        $script:State.operation | Add-Member -NotePropertyName timeline -NotePropertyValue (New-DefaultState).operation.timeline -Force
    }
    $defaults = (New-DefaultState).operation.timeline
    foreach ($field in @('sessionId', 'phase', 'activeItemId', 'expectedItemId', 'elapsedSeconds', 'completedSeconds', 'actualCompletedSeconds', 'unknownSegmentCount', 'schedule', 'activeStartedAt', 'segmentElapsedSeconds', 'lastCompletedItemId', 'pendingPartId', 'pendingPrepareAt', 'lastTransitionAt', 'lastCompletedPartId', 'mediaSessionId')) {
        if (-not (Test-Property -Object $script:State.operation.timeline -Name $field)) {
            $script:State.operation.timeline | Add-Member -NotePropertyName $field -NotePropertyValue $defaults.$field -Force
        }
    }
    if ($null -eq $script:State.operation.timeline.schedule) { $script:State.operation.timeline.schedule = @() }
    return $script:State.operation.timeline
}

function Get-TimelineOrderValue {
    param(
        [object]$Object,
        [int]$Fallback = 2147483647
    )

    $value = Get-ObjectPropertyValue -Object $Object -Names @('sourceOrder', 'editorialOrder', 'displayOrder', 'order')
    if ($null -eq $value -or [string]::IsNullOrWhiteSpace([string]$value)) { return [double]$Fallback }
    try {
        $number = [double]$value
        if ([double]::IsNaN($number) -or [double]::IsInfinity($number)) { return [double]$Fallback }
        return $number
    }
    catch { return [double]$Fallback }
}

function Get-TimelineSongDuration {
    param(
        [object]$Song,
        [object[]]$Catalog = @()
    )

    $duration = Get-TimelineDurationSeconds -Value (Get-ObjectPropertyValue -Object $Song -Names @('duration', 'Duration'))
    if ($duration -gt 0) { return $duration }
    $number = [string](Get-ObjectPropertyValue -Object $Song -Names @('number', 'Number', 'track', 'Track'))
    if (-not $number) { return 0 }
    $catalogSong = @($Catalog | Where-Object { [string]$_.number -eq $number } | Select-Object -First 1)[0]
    if ($catalogSong) { return [Math]::Max(0, [int][Math]::Round([double]$catalogSong.duration)) }
    return 0
}

function Get-LocalSongCatalog {
    $language = 'pt'
    try { $language = ([string](Get-SourceLanguageCode)).ToLowerInvariant() } catch { }
    if ($script:SongCatalogCache.ContainsKey($language)) { return @($script:SongCatalogCache[$language]) }
    $path = Join-Path $script:CacheSharedRuntimeRoot ("song-catalog-{0}.json" -f $language)
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { return @() }
    try {
        $catalog = @((Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json) | Where-Object { $_.number -and $_.duration })
        $script:SongCatalogCache[$language] = $catalog
        return $catalog
    }
    catch { return @() }
}

function Get-MeetingTimelineSchedule {
    if (-not $script:State -or -not $script:State.meeting) { return @() }
    $meeting = $script:State.meeting
    $events = [System.Collections.Generic.List[object]]::new()
    $parts = @((Get-ObjectPropertyValue -Object $meeting -Names @('program')) | Where-Object { $_ })
    $partOrders = @()
    $partHasExplicitOrder = $false
    for ($index = 0; $index -lt $parts.Count; $index++) {
        $part = $parts[$index]
        $rawOrder = Get-ObjectPropertyValue -Object $part -Names @('sourceOrder', 'editorialOrder', 'displayOrder', 'order')
        if ($null -ne $rawOrder -and -not [string]::IsNullOrWhiteSpace([string]$rawOrder)) { $partHasExplicitOrder = $true }
        $order = Get-TimelineOrderValue -Object $part -Fallback (1000000000 + $index)
        $partOrders += $order
        $duration = Get-TimelineDurationSeconds -Value (Get-ObjectPropertyValue -Object $part -Names @('duration', 'time', 'minutes'))
        $title = [string](Get-ObjectPropertyValue -Object $part -Names @('title', 'description'))
        if (-not $title) { $title = "Parte $($index + 1)" }
        [void]$events.Add([pscustomobject]@{
            id = [string](Get-ObjectPropertyValue -Object $part -Names @('id'))
            kind = 'part'
            title = $title
            sectionKey = [string](Get-ObjectPropertyValue -Object $part -Names @('sectionKey', 'section'))
            partId = [string](Get-ObjectPropertyValue -Object $part -Names @('id'))
            sourceId = ''
            occurrence = 0
            order = $order
            durationSeconds = $duration
            durationKnown = ($duration -gt 0)
            optional = $false
            sourceOrder = $order
            index = $index
        })
    }

    $catalog = Get-LocalSongCatalog
    $firstPartOrder = if ($partOrders.Count) { ($partOrders | Measure-Object -Minimum).Minimum } else { 1000000000 }
    $songs = [System.Collections.Generic.List[object]]::new()
    $songKeys = @{}
    $songRecords = @(
        [pscustomobject]@{ value = (Get-ObjectPropertyValue -Object $meeting -Names @('openingSong')); source = 'opening' }
        foreach ($song in @((Get-ObjectPropertyValue -Object $meeting -Names @('songs')) | Where-Object { $_ })) {
            [pscustomobject]@{ value = $song; source = 'program' }
        }
        $watchtower = Get-ObjectPropertyValue -Object $meeting -Names @('watchtower')
        foreach ($song in @((Get-ObjectPropertyValue -Object $watchtower -Names @('songs')) | Where-Object { $_ })) {
            [pscustomobject]@{ value = $song; source = 'watchtower' }
        }
    )
    foreach ($record in $songRecords) {
        $song = $record.value
        if (-not $song) { continue }
        $number = [string](Get-ObjectPropertyValue -Object $song -Names @('number', 'Number', 'track', 'Track'))
        if (-not $number -and $song -is [string]) {
            $number = [string](Get-SourceSongNumber -Text ([string]$song))
        }
        if (-not $number) { continue }
        $occurrenceValue = Get-ObjectPropertyValue -Object $song -Names @('occurrence', 'Occurrence')
        $occurrence = if ($null -ne $occurrenceValue -and [int]$occurrenceValue -ge 0) { [int]$occurrenceValue } else { $songs.Count + 1 }
        if ($record.source -eq 'opening') { $occurrence = 0 }
        $key = "$number`:$occurrence"
        $title = [string](Get-ObjectPropertyValue -Object $song -Names @('title', 'Title', 'label', 'Label'))
        if (-not $title) { $title = "Cântico $number" }
        $order = Get-TimelineOrderValue -Object $song -Fallback (2000000000 + $songs.Count)
        if ($record.source -eq 'opening' -and $order -ge 2000000000) { $order = -100000 + $occurrence }
        $sourceId = [string](Get-ObjectPropertyValue -Object $song -Names @('sourceId', 'id', 'videoId'))
        $duration = Get-TimelineSongDuration -Song $song -Catalog $catalog
        if ($songKeys.ContainsKey($key)) {
            $existing = $songKeys[$key]
            if ([int]$existing.durationSeconds -le 0 -and $duration -gt 0) { $existing.durationSeconds = $duration; $existing.durationKnown = $true }
            if (-not $existing.sourceId -and $sourceId) { $existing.sourceId = $sourceId }
            continue
        }
        $event = [pscustomobject]@{
            id = "official-song:$occurrence`:$number"
            kind = 'song'
            title = $title
            sectionKey = 'song'
            partId = 'songs'
            sourceId = if ($sourceId) { $sourceId } else { "song:$occurrence`:$number" }
            number = [int]$number
            occurrence = $occurrence
            order = $order
            durationSeconds = $duration
            durationKnown = ($duration -gt 0)
            optional = ($record.source -eq 'opening' -and -not $sourceId)
            isOpening = ($record.source -eq 'opening')
            sourceOrder = $order
        }
        $songKeys[$key] = $event
        [void]$songs.Add($event)
    }

    foreach ($media in @((Get-ObjectPropertyValue -Object $meeting -Names @('mediaLibrary')) | Where-Object { $_ -and [string]$_.role -match '(?i)song|cantico|cântico' })) {
        $number = [string](Get-ObjectPropertyValue -Object $media -Names @('number', 'track'))
        $occurrence = [int](Get-ObjectPropertyValue -Object $media -Names @('occurrence'))
        if (-not $number) { continue }
        if ($occurrence -lt 0) { $occurrence = 0 }
        $key = "$number`:$occurrence"
        $duration = Get-TimelineSongDuration -Song $media -Catalog $catalog
        if ($songKeys.ContainsKey($key)) {
            $existing = $songKeys[$key]
            if ([int]$existing.durationSeconds -le 0 -and $duration -gt 0) { $existing.durationSeconds = $duration; $existing.durationKnown = $true }
            if (-not $existing.sourceId) { $existing.sourceId = [string]$media.sourceId }
            continue
        }
        $event = [pscustomobject]@{
            id = "official-song:$occurrence`:$number"
            kind = 'song'
            title = [string](Get-ObjectPropertyValue -Object $media -Names @('title'))
            sectionKey = 'song'
            partId = 'songs'
            sourceId = if ([string]$media.sourceId) { [string]$media.sourceId } else { "song:$occurrence`:$number" }
            number = [int]$number
            occurrence = $occurrence
            order = Get-TimelineOrderValue -Object $media -Fallback (2000000000 + $songs.Count)
            durationSeconds = $duration
            durationKnown = ($duration -gt 0)
            optional = $false
            isOpening = $false
            sourceOrder = Get-TimelineOrderValue -Object $media -Fallback (2000000000 + $songs.Count)
        }
        if (-not $event.title) { $event.title = "Cântico $number" }
        $songKeys[$key] = $event
        [void]$songs.Add($event)
    }

    $opening = @($songs | Where-Object { $_.isOpening } | Sort-Object order, occurrence | Select-Object -First 1)[0]
    if (-not $opening) { $opening = @($songs | Sort-Object order, occurrence | Select-Object -First 1)[0] }
    if ($opening) {
        foreach ($song in $songs) { $song.isOpening = ([string]$song.id -eq [string]$opening.id) }
        # The opening song and comments are always the first editorial block,
        # even when a source omits explicit order values for its parts.
        $opening.order = -100000
        $opening.sourceOrder = -100000
    }
    if ($opening -and -not $partHasExplicitOrder) {
        $songBaseOrder = if ($partOrders.Count) { [double](($partOrders | Measure-Object -Maximum).Maximum) } else { [double]$opening.order + 0.5 }
        $songIndex = 0
        foreach ($song in @($songs | Where-Object { -not $_.isOpening } | Sort-Object order, occurrence)) {
            $song.order = $songBaseOrder + 0.5 + $songIndex
            $song.sourceOrder = $song.order
            $songIndex++
        }
    }
    $isWeekend = ([string](Get-ObjectPropertyValue -Object $meeting -Names @('type')) -eq 'weekend')
    if ($isWeekend -and $partOrders.Count) {
        # Weekend order is fixed: opening song, public talk, middle song, Watchtower study,
        # closing song. The source lists the study songs after the parts, so place them here.
        $sortedPartOrders = @($partOrders | Sort-Object)
        $studySongs = @($songs | Where-Object { -not $_.isOpening } | Sort-Object occurrence)
        for ($songPosition = 0; $songPosition -lt $studySongs.Count; $songPosition++) {
            $slot = if ($studySongs.Count -ge 2 -and $songPosition -eq 0 -and $sortedPartOrders.Count -ge 2) {
                [double]$sortedPartOrders[0] + 0.5
            }
            else {
                [double]$sortedPartOrders[$sortedPartOrders.Count - 1] + 0.5 + [Math]::Max(0, $songPosition - 1) * 0.1
            }
            $studySongs[$songPosition].order = $slot
            $studySongs[$songPosition].sourceOrder = $slot
        }
    }
    # Opening comments are part of the operator's meeting rhythm for both meeting types.
    # Prefer an explicit source duration; otherwise use the configurable panel duration.
    $commentsOrder = if ($opening) { [double]$opening.order + 0.5 } else { [double]$firstPartOrder - 0.5 }
    $officialOpeningSeconds = 0
    $officialValue = Get-ObjectPropertyValue -Object $meeting -Names @('openingCommentsSeconds')
    if ($null -ne $officialValue -and "$officialValue" -match '^\d+$') { $officialOpeningSeconds = [int]$officialValue }
    [void]$events.Add([pscustomobject]@{
        id = 'opening-comments'
        kind = 'opening'
        title = (Get-SourceLabel -Name 'initialComments' -Fallback 'Comentários iniciais')
        sectionKey = 'opening'
        partId = ''
        sourceId = ''
        occurrence = 0
        order = $commentsOrder
        durationSeconds = if ($officialOpeningSeconds -gt 0) { $officialOpeningSeconds } else { [Math]::Max(30, [int]$script:State.settings.timelineOpeningSeconds) }
        durationKnown = $true
        optional = $false
        sourceOrder = $commentsOrder
    })
    foreach ($song in $songs) { [void]$events.Add($song) }
    return @($events | Where-Object { $_.id } | Sort-Object @{ Expression = { [double]$_.order } }, @{ Expression = { if ($_.kind -eq 'song') { 0 } elseif ($_.kind -eq 'opening') { 1 } else { 2 } } }, @{ Expression = { [int]$_.occurrence } })
}

function Sync-TimelineSchedule {
    $timeline = Get-TimelineState
    $schedule = @(Get-MeetingTimelineSchedule)
    $oldSignature = (@($timeline.schedule) | ForEach-Object { "$( $_.id):$( $_.order):$( $_.durationSeconds)" }) -join '|'
    $newSignature = ($schedule | ForEach-Object { "$( $_.id):$( $_.order):$( $_.durationSeconds)" }) -join '|'
    if ($oldSignature -eq $newSignature -and @($timeline.schedule).Count -eq $schedule.Count) { return $false }
    $timeline.schedule = @($schedule)
    return $true
}

function Get-TimelineEvent {
    param([string]$ItemId)
    if ([string]::IsNullOrWhiteSpace($ItemId)) { return $null }
    $timeline = Get-TimelineState
    return @($timeline.schedule | Where-Object { [string]$_.id -eq $ItemId } | Select-Object -First 1)[0]
}

function Get-NextTimelineEvent {
    param([string]$ItemId = '')
    $timeline = Get-TimelineState
    $schedule = @($timeline.schedule)
    if (-not $schedule.Count) { return $null }
    if ([string]::IsNullOrWhiteSpace($ItemId)) { return $schedule[0] }
    $index = -1
    for ($i = 0; $i -lt $schedule.Count; $i++) { if ([string]$schedule[$i].id -eq $ItemId) { $index = $i; break } }
    if ($index -lt 0 -or $index + 1 -ge $schedule.Count) { return $null }
    return $schedule[$index + 1]
}

function Get-NextTimelinePartEvent {
    param([string]$ItemId = '')
    $timeline = Get-TimelineState
    $schedule = @($timeline.schedule)
    $start = -1
    if (-not [string]::IsNullOrWhiteSpace($ItemId)) {
        for ($i = 0; $i -lt $schedule.Count; $i++) { if ([string]$schedule[$i].id -eq $ItemId) { $start = $i; break } }
    }
    for ($i = $start + 1; $i -lt $schedule.Count; $i++) { if ([string]$schedule[$i].kind -eq 'part') { return $schedule[$i] } }
    return $null
}

function Get-TimelineElapsedSeconds {
    $timeline = Get-TimelineState
    $elapsed = [Math]::Max(0, [double]$timeline.segmentElapsedSeconds)
    if ([string]$timeline.phase -in @('running', 'media') -and $timeline.activeStartedAt) {
        try { $elapsed += [Math]::Max(0, ((Get-Date) - [datetime]::Parse([string]$timeline.activeStartedAt)).TotalSeconds) } catch { }
    }
    return [Math]::Max(0, [int][Math]::Floor($elapsed))
}

function Set-TimelineActiveEvent {
    param(
        [string]$ItemId,
        [string]$RequestedPhase = '',
        [switch]$AllowBeforeStart
    )

    $event = Get-TimelineEvent -ItemId $ItemId
    if (-not $event) { return $false }
    $timeline = Get-TimelineState
    if ([string]::IsNullOrWhiteSpace([string]$timeline.sessionId)) {
        if (-not $AllowBeforeStart) { return $false }
        $timeline.sessionId = [guid]::NewGuid().ToString('N')
        $timeline.startedAt = ''
        $timeline.completedSeconds = 0
        $timeline.actualCompletedSeconds = 0
        $timeline.unknownSegmentCount = 0
    }
    $same = [string]$timeline.activeItemId -eq [string]$event.id
    $timeline.activeItemId = [string]$event.id
    $next = Get-NextTimelineEvent -ItemId ([string]$event.id)
    $timeline.expectedItemId = if ($next) { [string]$next.id } else { '' }
    $timeline.anchorPartId = if ($event.kind -eq 'part') { [string]$event.id } else { [string]$timeline.anchorPartId }
    $timeline.pendingPartId = ''
    $timeline.pendingPrepareAt = ''
    if (-not $same) { $timeline.segmentElapsedSeconds = 0 }
    $running = [string]$RequestedPhase -eq 'running' -or ([string]$RequestedPhase -eq '' -and $script:State.timer.status -eq 'running')
    $timeline.phase = if ($RequestedPhase) { $RequestedPhase } elseif ($event.kind -eq 'song') { 'media' } elseif ($running) { 'running' } else { 'ready' }
    if ($timeline.phase -in @('running', 'media')) {
        if (-not $same -or [string]::IsNullOrWhiteSpace([string]$timeline.activeStartedAt)) { $timeline.activeStartedAt = (Get-Date).ToString('o') }
    }
    else { $timeline.activeStartedAt = '' }
    if ([string]$timeline.phase -ne 'media') { $timeline.mediaSessionId = '' }
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Get-NextTimelinePart {
    param([string]$PartId = '')

    $scheduled = Get-NextTimelinePartEvent -ItemId $PartId
    if ($scheduled) { return Get-TimelinePartReference -PartId ([string]$scheduled.id) }
    if (-not $script:State -or -not $script:State.meeting -or -not (Test-Property -Object $script:State.meeting -Name 'program')) {
        return $null
    }
    $parts = @($script:State.meeting.program | Where-Object { $_ })
    if (-not $parts.Count) { return $null }
    if ([string]::IsNullOrWhiteSpace($PartId)) { return $parts[0] }
    $index = Get-ProgramPartIndex -PartId $PartId
    if ($index -lt 0) { return $null }
    $nextIndex = $index + 1
    if ($nextIndex -lt 0) { $nextIndex = 0 }
    if ($nextIndex -ge $parts.Count) { return $null }
    return $parts[$nextIndex]
}

function Get-TimelinePartReference {
    param([string]$PartId)

    if (-not $script:State.meeting -or -not (Test-Property -Object $script:State.meeting -Name 'program')) { return $null }
    $parts = @($script:State.meeting.program | Where-Object { $_ })
    $direct = @($parts | Where-Object { [string]$_.id -eq [string]$PartId } | Select-Object -First 1)[0]
    if ($direct) { return $direct }
    if ([string]$PartId -eq 'weekend-study') { return @($parts | Where-Object { [string]$_.id -match '(?i)-study$' } | Select-Object -First 1)[0] }
    return $null
}

function Get-NextTimelinePartForMedia {
    param(
        [object]$Media,
        [string]$FallbackPartId = ''
    )

    if (-not $Media) { return Get-NextTimelinePart -PartId $FallbackPartId }
    $part = Get-TimelinePartReference -PartId ([string](Get-ObjectPropertyValue -Object $Media -Names @('partId')))
    if ($part) { return Get-NextTimelinePart -PartId ([string]$part.id) }

    $occurrenceText = [string](Get-ObjectPropertyValue -Object $Media -Names @('occurrence'))
    $occurrence = 0
    if ($occurrenceText -match '^\d+$') { $occurrence = [int]$occurrenceText }
    $parts = @($script:State.meeting.program | Where-Object { $_ })
    if ($occurrence -gt 0 -and $occurrence -le $parts.Count) {
        return Get-NextTimelinePart -PartId ([string]$parts[$occurrence - 1].id)
    }
    return Get-NextTimelinePart -PartId $FallbackPartId
}

function Set-AutomaticTimelineMedia {
    param([object]$Media)

    if ($script:State.settings.timelineEnabled -eq $false -or $script:State.settings.timelineAutomatic -eq $false) { return $false }
    $role = [string](Get-ObjectPropertyValue -Object $Media -Names @('role'))
    if (-not $Media -or $role -notmatch '(?i)song|cantico|cântico') { return $false }
    $timeline = Get-TimelineState
    $number = [string](Get-ObjectPropertyValue -Object $Media -Names @('number', 'track'))
    $occurrence = [int](Get-ObjectPropertyValue -Object $Media -Names @('occurrence'))
    $sourceId = [string](Get-ObjectPropertyValue -Object $Media -Names @('sourceId', 'id'))
    $event = @($timeline.schedule | Where-Object {
        ([string]$_.sourceId -and [string]$_.sourceId -eq $sourceId) -or
        ($number -and [string]$_.number -eq $number -and [int]$_.occurrence -eq $occurrence)
    } | Select-Object -First 1)[0]
    if (-not $event) {
        $event = @($timeline.schedule | Where-Object { $_.kind -eq 'song' -and $_.isOpening -and ($occurrence -eq 0 -or [double]$_.order -lt 0) } | Select-Object -First 1)[0]
    }
    if (-not $event) { return $false }
    $changed = [string]$timeline.activeItemId -ne [string]$event.id -or [string]$timeline.phase -ne 'media'
    [void](Set-TimelineActiveEvent -ItemId ([string]$event.id) -RequestedPhase 'media' -AllowBeforeStart)
    # The clock belongs to the video playing in the overlay, not to the moment the
    # song was selected: it starts only when that session reports `playing`.
    $video = $script:State.overlay.video
    $timeline.mediaSessionId = if ($video) { [string]$video.sessionId } else { '' }
    $timeline.activeStartedAt = ''
    $timeline.segmentElapsedSeconds = 0
    return $changed
}

function Reset-AutomaticTimeline {
    $timeline = Get-TimelineState
    $timeline.startedAt = ''
    $timeline.anchorPartId = ''
    $timeline.sessionId = ''
    $timeline.phase = 'idle'
    $timeline.activeItemId = ''
    $timeline.expectedItemId = ''
    $timeline.elapsedSeconds = 0
    $timeline.completedSeconds = 0
    $timeline.actualCompletedSeconds = 0
    $timeline.unknownSegmentCount = 0
    $timeline.activeStartedAt = ''
    $timeline.segmentElapsedSeconds = 0
    $timeline.lastCompletedItemId = ''
    $timeline.schedule = @($timeline.schedule)
    $timeline.pendingPartId = ''
    $timeline.pendingPrepareAt = ''
    $timeline.lastTransitionAt = ''
    $timeline.lastCompletedPartId = ''
    $timeline.mediaSessionId = ''
}

function Start-AutomaticTimelineForTimer {
    param([object]$Timer)

    if ($script:State.settings.timelineEnabled -eq $false -or $script:State.settings.timelineAutomatic -eq $false) { return $false }
    $timeline = Get-TimelineState
    $now = Get-Date
    $changed = $false
    if ([string]$timeline.phase -in @('idle', 'complete') -or [string]::IsNullOrWhiteSpace([string]$timeline.sessionId)) {
        $timeline.sessionId = [guid]::NewGuid().ToString('N')
        $timeline.phase = 'running'
        $timeline.activeItemId = 'opening-comments'
        $openingComments = Get-TimelineEvent -ItemId 'opening-comments'
        $first = Get-NextTimelineEvent -ItemId 'opening-comments'
        $timeline.expectedItemId = if ($first) { [string]$first.id } else { '' }
        $timeline.anchorPartId = ''
        $timeline.completedSeconds = 0
        $timeline.actualCompletedSeconds = 0
        $timeline.unknownSegmentCount = 0
        $timeline.elapsedSeconds = 0
        $timeline.segmentElapsedSeconds = 0
        $timeline.activeStartedAt = $now.ToString('o')
        $timeline.lastCompletedItemId = ''
        $timeline.pendingPartId = ''
        $timeline.pendingPrepareAt = ''
        $changed = $true
    }
    elseif ([string]$timeline.phase -eq 'media' -and [string]$timeline.activeItemId -ne 'opening-comments') {
        $activeEvent = Get-TimelineEvent -ItemId ([string]$timeline.activeItemId)
        if ($activeEvent -and $activeEvent.isOpening) {
            [void](Set-TimelineActiveEvent -ItemId 'opening-comments' -RequestedPhase 'running')
            $changed = $true
        }
    }
    elseif ([string]$timeline.phase -in @('waiting', 'ready', 'media')) {
        $selectedPart = if ($script:State.overlay.selectedPartId) {
            $script:State.meeting.program | Where-Object { [string]$_.id -eq [string]$script:State.overlay.selectedPartId } | Select-Object -First 1
        }
        $part = if ($selectedPart) { $selectedPart } else { Get-NextTimelinePart -PartId ([string]$timeline.lastCompletedPartId) }
        if ($part) {
            [void](Set-TimelineActiveEvent -ItemId ([string]$part.id) -RequestedPhase 'running' -AllowBeforeStart)
        }
        $timeline.phase = 'running'
        $timeline.elapsedSeconds = 0
        $timeline.segmentElapsedSeconds = 0
        $timeline.activeStartedAt = $now.ToString('o')
        $timeline.pendingPartId = ''
        $timeline.pendingPrepareAt = ''
        $changed = $true
    }
    elseif ([string]$timeline.phase -eq 'paused') {
        $timeline.phase = 'running'
        $timeline.activeStartedAt = $now.AddSeconds(-[Math]::Max(0, [int]$timeline.segmentElapsedSeconds)).ToString('o')
        $changed = $true
    }
    if ($timeline.startedAt -ne [string]$Timer.startedAt) {
        $timeline.startedAt = [string]$Timer.startedAt
        $changed = $true
    }
    $timeline.lastTransitionAt = $now.ToString('o')
    return $changed
}

function Pause-AutomaticTimeline {
    param([object]$Timer)

    $timeline = Get-TimelineState
    if ([string]$timeline.phase -ne 'running') { return $false }
    $timeline.segmentElapsedSeconds = Get-TimelineElapsedSeconds
    $timeline.elapsedSeconds = [Math]::Max(0, [int]$timeline.segmentElapsedSeconds)
    $timeline.startedAt = ''
    $timeline.activeStartedAt = ''
    $timeline.phase = 'paused'
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Complete-AutomaticTimelineSegment {
    param([object]$Timer)

    if ($script:State.settings.timelineEnabled -eq $false -or $script:State.settings.timelineAutomatic -eq $false) { return $false }
    $timeline = Get-TimelineState
    if ([string]$timeline.phase -notin @('running', 'media')) { return $false }
    $activeId = [string]$timeline.activeItemId
    $event = Get-TimelineEvent -ItemId $activeId
    if (-not $event) { return $false }
    $elapsed = Get-TimelineElapsedSeconds
    $completed = [Math]::Max(0, [int]$event.durationSeconds)
    $timeline.elapsedSeconds = $elapsed
    $timeline.completedSeconds = [Math]::Max(0, [int]$timeline.completedSeconds + $completed)
    $timeline.actualCompletedSeconds = [Math]::Max(0, [int]$timeline.actualCompletedSeconds + $elapsed)
    if (-not $event.durationKnown) {
        $timeline.unknownSegmentCount = [Math]::Max(0, [int]$timeline.unknownSegmentCount + 1)
    }
    $timeline.lastCompletedItemId = $activeId
    $timeline.lastCompletedPartId = if ($event.kind -eq 'part') { $activeId } else { [string]$timeline.lastCompletedPartId }
    $next = Get-NextTimelineEvent -ItemId $activeId
    $nextPart = Get-NextTimelinePartEvent -ItemId $activeId
    if ($nextPart) {
        $script:State.overlay.selectedPartId = [string]$nextPart.id
    }
    if ($next) {
        $timeline.activeItemId = [string]$next.id
        $following = Get-NextTimelineEvent -ItemId ([string]$next.id)
        $timeline.expectedItemId = if ($following) { [string]$following.id } else { '' }
        $timeline.anchorPartId = if ($next.kind -eq 'part') { [string]$next.id } elseif ($nextPart) { [string]$nextPart.id } else { '' }
        $timeline.phase = 'ready'
    }
    else {
        $timeline.activeItemId = ''
        $timeline.expectedItemId = ''
        $timeline.anchorPartId = ''
        $timeline.phase = 'complete'
    }
    $timeline.startedAt = ''
    $timeline.activeStartedAt = ''
    $timeline.segmentElapsedSeconds = 0
    $timeline.pendingPartId = ''
    $timeline.pendingPrepareAt = ''
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Schedule-AutomaticPreparationAfterHide {
    if ($script:State.settings.timelineEnabled -eq $false -or $script:State.settings.timelineAutomatic -eq $false -or $script:State.settings.timelineAutoPrepare -eq $false) { return $false }
    if ([string]$script:State.overlay.mode -ne 'part') { return $false }
    $currentId = [string]$script:State.overlay.selectedPartId
    $next = Get-NextTimelinePartEvent -ItemId $currentId
    if (-not $next) { return $false }
    $delay = [Math]::Max(0, [Math]::Min(3600, [int]$script:State.settings.timelinePrepareAfterHideSeconds))
    $timeline = Get-TimelineState
    $timeline.pendingPartId = [string]$next.id
    $timeline.pendingPrepareAt = (Get-Date).AddSeconds($delay).ToString('o')
    $timeline.phase = 'waiting'
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Apply-AutomaticPreparationIfDue {
    $timeline = Get-TimelineState
    if ([string]::IsNullOrWhiteSpace([string]$timeline.pendingPartId) -or [string]::IsNullOrWhiteSpace([string]$timeline.pendingPrepareAt)) { return $false }
    try { $due = [datetime]::Parse([string]$timeline.pendingPrepareAt) } catch { $timeline.pendingPartId = ''; $timeline.pendingPrepareAt = ''; return $true }
    if ((Get-Date) -lt $due) { return $false }
    $part = Get-TimelinePartReference -PartId ([string]$timeline.pendingPartId)
    $timeline.pendingPartId = ''
    $timeline.pendingPrepareAt = ''
    if (-not $part) { return $true }
    $script:State.overlay.selectedPartId = [string]$part.id
    $nextEvent = Get-TimelineEvent -ItemId ([string]$part.id)
    if ($nextEvent) { [void](Set-TimelineActiveEvent -ItemId ([string]$part.id) -RequestedPhase 'ready' -AllowBeforeStart) }
    else { $timeline.activeItemId = [string]$part.id }
    $timeline.activeStartedAt = ''
    $timeline.segmentElapsedSeconds = 0
    $timeline.phase = 'ready'
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Apply-AutomaticSongPreparation {
    if ($script:State.settings.timelineEnabled -eq $false -or $script:State.settings.timelineAutomatic -eq $false -or $script:State.settings.timelineAutoPrepare -eq $false) { return $false }
    $video = $script:State.overlay.video
    if (-not $video -or [string]$video.mediaType -ne 'video' -or [double]$video.duration -le 0) { return $false }
    $mediaPool = @($script:State.mediaItems | Where-Object { Test-MediaItemInActiveWeek $_ }) + @($script:State.meeting.mediaLibrary)
    $media = @($mediaPool | Where-Object { [string]$_.sourceId -eq [string]$video.sourceId -or [string]$_.id -eq [string]$video.sourceId } | Select-Object -First 1)[0]
    if (-not $media -or [string]$media.role -notmatch '(?i)song|cantico|cântico') { return $false }
    if ([double]$video.currentTime -lt ([double]$video.duration - [Math]::Max(0, [int]$script:State.settings.timelinePrepareLeadSeconds))) { return $false }
    $timeline = Get-TimelineState
    $number = [string](Get-ObjectPropertyValue -Object $media -Names @('number', 'track'))
    $occurrence = [int](Get-ObjectPropertyValue -Object $media -Names @('occurrence'))
    $event = @($timeline.schedule | Where-Object {
        ([string]$_.sourceId -and [string]$_.sourceId -eq [string]$video.sourceId) -or
        ($number -and [string]$_.number -eq $number -and [int]$_.occurrence -eq $occurrence)
    } | Select-Object -First 1)[0]
    if (-not $event) { return $false }
    $next = Get-NextTimelinePartEvent -ItemId ([string]$event.id)
    if (-not $next -or [string]$script:State.overlay.selectedPartId -eq [string]$next.id) { return $false }
    $script:State.overlay.selectedPartId = [string]$next.id
    $timeline.activeItemId = [string]$next.id
    $following = Get-NextTimelineEvent -ItemId ([string]$next.id)
    $timeline.expectedItemId = if ($following) { [string]$following.id } else { '' }
    $timeline.anchorPartId = [string]$next.id
    $timeline.phase = 'ready'
    $timeline.activeStartedAt = ''
    $timeline.segmentElapsedSeconds = 0
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Start-PartTimerAfterHide {
    # The part scene was just removed from the overlay: the speaker starts now, so the part's
    # duration (read from the official program) begins counting down and the timeline follows it.
    $settings = $script:State.settings
    if ($settings.timelineEnabled -eq $false -or $settings.timelineAutomatic -eq $false -or $settings.timelineAutoStartOnHide -eq $false) { return $false }
    if ([string]$script:State.overlay.mode -ne 'part') { return $false }
    $partId = [string]$script:State.overlay.selectedPartId
    if ([string]::IsNullOrWhiteSpace($partId)) { return $false }
    $event = Get-TimelineEvent -ItemId $partId
    if (-not $event -or [string]$event.kind -ne 'part' -or -not $event.durationKnown -or [int]$event.durationSeconds -lt 1) { return $false }

    $timeline = Get-TimelineState
    $timer = $script:State.timer
    # Hiding and re-showing the same scene must not restart a part that is already being timed.
    if ([string]$timeline.phase -eq 'running' -and [string]$timeline.activeItemId -eq $partId -and [string]$timer.status -eq 'running') { return $false }

    $now = Get-Date
    $duration = [int]$event.durationSeconds
    $timer.displayMode = 'timer'
    $timer.durationSeconds = $duration
    $timer.remainingSeconds = $duration
    $timer.elapsedSeconds = 0
    $timer.startedAt = $now.ToString('o')
    $timer.zeroAt = ''
    $timer.status = 'running'

    if ([string]$timeline.phase -eq 'complete') { $timeline.sessionId = '' }
    [void](Set-TimelineActiveEvent -ItemId $partId -RequestedPhase 'running' -AllowBeforeStart)
    $timeline.phase = 'running'
    $timeline.segmentElapsedSeconds = 0
    $timeline.activeStartedAt = $now.ToString('o')
    $timeline.mediaSessionId = ''
    return $true
}
) { $officialOpeningSeconds = [int]$officialValue }
    [void]$events.Add([pscustomobject]@{
        id = 'opening-comments'
        kind = 'opening'
        title = (Get-SourceLabel -Name 'initialComments' -Fallback 'Comentários iniciais')
        sectionKey = 'opening'
        partId = ''
        sourceId = ''
        occurrence = 0
        order = $commentsOrder
        durationSeconds = if ($officialOpeningSeconds -gt 0) { $officialOpeningSeconds } else { [Math]::Max(30, [int]$script:State.settings.timelineOpeningSeconds) }
        durationKnown = $true
        optional = $false
        sourceOrder = $commentsOrder
    })
    foreach ($song in $songs) { [void]$events.Add($song) }
    return @($events | Where-Object { $_.id } | Sort-Object @{ Expression = { [double]$_.order } }, @{ Expression = { if ($_.kind -eq 'song') { 0 } elseif ($_.kind -eq 'opening') { 1 } else { 2 } } }, @{ Expression = { [int]$_.occurrence } })
}

function Sync-TimelineSchedule {
    $timeline = Get-TimelineState
    $schedule = @(Get-MeetingTimelineSchedule)
    $oldSignature = (@($timeline.schedule) | ForEach-Object { "$( $_.id):$( $_.order):$( $_.durationSeconds)" }) -join '|'
    $newSignature = ($schedule | ForEach-Object { "$( $_.id):$( $_.order):$( $_.durationSeconds)" }) -join '|'
    if ($oldSignature -eq $newSignature -and @($timeline.schedule).Count -eq $schedule.Count) { return $false }
    $timeline.schedule = @($schedule)
    return $true
}

function Get-TimelineEvent {
    param([string]$ItemId)
    if ([string]::IsNullOrWhiteSpace($ItemId)) { return $null }
    $timeline = Get-TimelineState
    return @($timeline.schedule | Where-Object { [string]$_.id -eq $ItemId } | Select-Object -First 1)[0]
}

function Get-NextTimelineEvent {
    param([string]$ItemId = '')
    $timeline = Get-TimelineState
    $schedule = @($timeline.schedule)
    if (-not $schedule.Count) { return $null }
    if ([string]::IsNullOrWhiteSpace($ItemId)) { return $schedule[0] }
    $index = -1
    for ($i = 0; $i -lt $schedule.Count; $i++) { if ([string]$schedule[$i].id -eq $ItemId) { $index = $i; break } }
    if ($index -lt 0 -or $index + 1 -ge $schedule.Count) { return $null }
    return $schedule[$index + 1]
}

function Get-NextTimelinePartEvent {
    param([string]$ItemId = '')
    $timeline = Get-TimelineState
    $schedule = @($timeline.schedule)
    $start = -1
    if (-not [string]::IsNullOrWhiteSpace($ItemId)) {
        for ($i = 0; $i -lt $schedule.Count; $i++) { if ([string]$schedule[$i].id -eq $ItemId) { $start = $i; break } }
    }
    for ($i = $start + 1; $i -lt $schedule.Count; $i++) { if ([string]$schedule[$i].kind -eq 'part') { return $schedule[$i] } }
    return $null
}

function Get-TimelineElapsedSeconds {
    $timeline = Get-TimelineState
    $elapsed = [Math]::Max(0, [double]$timeline.segmentElapsedSeconds)
    if ([string]$timeline.phase -in @('running', 'media') -and $timeline.activeStartedAt) {
        try { $elapsed += [Math]::Max(0, ((Get-Date) - [datetime]::Parse([string]$timeline.activeStartedAt)).TotalSeconds) } catch { }
    }
    return [Math]::Max(0, [int][Math]::Floor($elapsed))
}

function Set-TimelineActiveEvent {
    param(
        [string]$ItemId,
        [string]$RequestedPhase = '',
        [switch]$AllowBeforeStart
    )

    $event = Get-TimelineEvent -ItemId $ItemId
    if (-not $event) { return $false }
    $timeline = Get-TimelineState
    if ([string]::IsNullOrWhiteSpace([string]$timeline.sessionId)) {
        if (-not $AllowBeforeStart) { return $false }
        $timeline.sessionId = [guid]::NewGuid().ToString('N')
        $timeline.startedAt = ''
        $timeline.completedSeconds = 0
        $timeline.actualCompletedSeconds = 0
        $timeline.unknownSegmentCount = 0
    }
    $same = [string]$timeline.activeItemId -eq [string]$event.id
    $timeline.activeItemId = [string]$event.id
    $next = Get-NextTimelineEvent -ItemId ([string]$event.id)
    $timeline.expectedItemId = if ($next) { [string]$next.id } else { '' }
    $timeline.anchorPartId = if ($event.kind -eq 'part') { [string]$event.id } else { [string]$timeline.anchorPartId }
    $timeline.pendingPartId = ''
    $timeline.pendingPrepareAt = ''
    if (-not $same) { $timeline.segmentElapsedSeconds = 0 }
    $running = [string]$RequestedPhase -eq 'running' -or ([string]$RequestedPhase -eq '' -and $script:State.timer.status -eq 'running')
    $timeline.phase = if ($RequestedPhase) { $RequestedPhase } elseif ($event.kind -eq 'song') { 'media' } elseif ($running) { 'running' } else { 'ready' }
    if ($timeline.phase -in @('running', 'media')) {
        if (-not $same -or [string]::IsNullOrWhiteSpace([string]$timeline.activeStartedAt)) { $timeline.activeStartedAt = (Get-Date).ToString('o') }
    }
    else { $timeline.activeStartedAt = '' }
    if ([string]$timeline.phase -ne 'media') { $timeline.mediaSessionId = '' }
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Get-NextTimelinePart {
    param([string]$PartId = '')

    $scheduled = Get-NextTimelinePartEvent -ItemId $PartId
    if ($scheduled) { return Get-TimelinePartReference -PartId ([string]$scheduled.id) }
    if (-not $script:State -or -not $script:State.meeting -or -not (Test-Property -Object $script:State.meeting -Name 'program')) {
        return $null
    }
    $parts = @($script:State.meeting.program | Where-Object { $_ })
    if (-not $parts.Count) { return $null }
    if ([string]::IsNullOrWhiteSpace($PartId)) { return $parts[0] }
    $index = Get-ProgramPartIndex -PartId $PartId
    if ($index -lt 0) { return $null }
    $nextIndex = $index + 1
    if ($nextIndex -lt 0) { $nextIndex = 0 }
    if ($nextIndex -ge $parts.Count) { return $null }
    return $parts[$nextIndex]
}

function Get-TimelinePartReference {
    param([string]$PartId)

    if (-not $script:State.meeting -or -not (Test-Property -Object $script:State.meeting -Name 'program')) { return $null }
    $parts = @($script:State.meeting.program | Where-Object { $_ })
    $direct = @($parts | Where-Object { [string]$_.id -eq [string]$PartId } | Select-Object -First 1)[0]
    if ($direct) { return $direct }
    if ([string]$PartId -eq 'weekend-study') { return @($parts | Where-Object { [string]$_.id -match '(?i)-study$' } | Select-Object -First 1)[0] }
    return $null
}

function Get-NextTimelinePartForMedia {
    param(
        [object]$Media,
        [string]$FallbackPartId = ''
    )

    if (-not $Media) { return Get-NextTimelinePart -PartId $FallbackPartId }
    $part = Get-TimelinePartReference -PartId ([string](Get-ObjectPropertyValue -Object $Media -Names @('partId')))
    if ($part) { return Get-NextTimelinePart -PartId ([string]$part.id) }

    $occurrenceText = [string](Get-ObjectPropertyValue -Object $Media -Names @('occurrence'))
    $occurrence = 0
    if ($occurrenceText -match '^\d+$') { $occurrence = [int]$occurrenceText }
    $parts = @($script:State.meeting.program | Where-Object { $_ })
    if ($occurrence -gt 0 -and $occurrence -le $parts.Count) {
        return Get-NextTimelinePart -PartId ([string]$parts[$occurrence - 1].id)
    }
    return Get-NextTimelinePart -PartId $FallbackPartId
}

function Set-AutomaticTimelineMedia {
    param([object]$Media)

    if ($script:State.settings.timelineEnabled -eq $false -or $script:State.settings.timelineAutomatic -eq $false) { return $false }
    $role = [string](Get-ObjectPropertyValue -Object $Media -Names @('role'))
    if (-not $Media -or $role -notmatch '(?i)song|cantico|cântico') { return $false }
    $timeline = Get-TimelineState
    $number = [string](Get-ObjectPropertyValue -Object $Media -Names @('number', 'track'))
    $occurrence = [int](Get-ObjectPropertyValue -Object $Media -Names @('occurrence'))
    $sourceId = [string](Get-ObjectPropertyValue -Object $Media -Names @('sourceId', 'id'))
    $event = @($timeline.schedule | Where-Object {
        ([string]$_.sourceId -and [string]$_.sourceId -eq $sourceId) -or
        ($number -and [string]$_.number -eq $number -and [int]$_.occurrence -eq $occurrence)
    } | Select-Object -First 1)[0]
    if (-not $event) {
        $event = @($timeline.schedule | Where-Object { $_.kind -eq 'song' -and $_.isOpening -and ($occurrence -eq 0 -or [double]$_.order -lt 0) } | Select-Object -First 1)[0]
    }
    if (-not $event) { return $false }
    $changed = [string]$timeline.activeItemId -ne [string]$event.id -or [string]$timeline.phase -ne 'media'
    [void](Set-TimelineActiveEvent -ItemId ([string]$event.id) -RequestedPhase 'media' -AllowBeforeStart)
    # The clock belongs to the video playing in the overlay, not to the moment the
    # song was selected: it starts only when that session reports `playing`.
    $video = $script:State.overlay.video
    $timeline.mediaSessionId = if ($video) { [string]$video.sessionId } else { '' }
    $timeline.activeStartedAt = ''
    $timeline.segmentElapsedSeconds = 0
    return $changed
}

function Reset-AutomaticTimeline {
    $timeline = Get-TimelineState
    $timeline.startedAt = ''
    $timeline.anchorPartId = ''
    $timeline.sessionId = ''
    $timeline.phase = 'idle'
    $timeline.activeItemId = ''
    $timeline.expectedItemId = ''
    $timeline.elapsedSeconds = 0
    $timeline.completedSeconds = 0
    $timeline.actualCompletedSeconds = 0
    $timeline.unknownSegmentCount = 0
    $timeline.activeStartedAt = ''
    $timeline.segmentElapsedSeconds = 0
    $timeline.lastCompletedItemId = ''
    $timeline.schedule = @($timeline.schedule)
    $timeline.pendingPartId = ''
    $timeline.pendingPrepareAt = ''
    $timeline.lastTransitionAt = ''
    $timeline.lastCompletedPartId = ''
    $timeline.mediaSessionId = ''
}

function Start-AutomaticTimelineForTimer {
    param([object]$Timer)

    if ($script:State.settings.timelineEnabled -eq $false -or $script:State.settings.timelineAutomatic -eq $false) { return $false }
    $timeline = Get-TimelineState
    $now = Get-Date
    $changed = $false
    if ([string]$timeline.phase -in @('idle', 'complete') -or [string]::IsNullOrWhiteSpace([string]$timeline.sessionId)) {
        $timeline.sessionId = [guid]::NewGuid().ToString('N')
        $timeline.phase = 'running'
        $timeline.activeItemId = 'opening-comments'
        $openingComments = Get-TimelineEvent -ItemId 'opening-comments'
        $first = Get-NextTimelineEvent -ItemId 'opening-comments'
        $timeline.expectedItemId = if ($first) { [string]$first.id } else { '' }
        $timeline.anchorPartId = ''
        $timeline.completedSeconds = 0
        $timeline.actualCompletedSeconds = 0
        $timeline.unknownSegmentCount = 0
        $timeline.elapsedSeconds = 0
        $timeline.segmentElapsedSeconds = 0
        $timeline.activeStartedAt = $now.ToString('o')
        $timeline.lastCompletedItemId = ''
        $timeline.pendingPartId = ''
        $timeline.pendingPrepareAt = ''
        $changed = $true
    }
    elseif ([string]$timeline.phase -eq 'media' -and [string]$timeline.activeItemId -ne 'opening-comments') {
        $activeEvent = Get-TimelineEvent -ItemId ([string]$timeline.activeItemId)
        if ($activeEvent -and $activeEvent.isOpening) {
            [void](Set-TimelineActiveEvent -ItemId 'opening-comments' -RequestedPhase 'running')
            $changed = $true
        }
    }
    elseif ([string]$timeline.phase -in @('waiting', 'ready', 'media')) {
        $selectedPart = if ($script:State.overlay.selectedPartId) {
            $script:State.meeting.program | Where-Object { [string]$_.id -eq [string]$script:State.overlay.selectedPartId } | Select-Object -First 1
        }
        $part = if ($selectedPart) { $selectedPart } else { Get-NextTimelinePart -PartId ([string]$timeline.lastCompletedPartId) }
        if ($part) {
            [void](Set-TimelineActiveEvent -ItemId ([string]$part.id) -RequestedPhase 'running' -AllowBeforeStart)
        }
        $timeline.phase = 'running'
        $timeline.elapsedSeconds = 0
        $timeline.segmentElapsedSeconds = 0
        $timeline.activeStartedAt = $now.ToString('o')
        $timeline.pendingPartId = ''
        $timeline.pendingPrepareAt = ''
        $changed = $true
    }
    elseif ([string]$timeline.phase -eq 'paused') {
        $timeline.phase = 'running'
        $timeline.activeStartedAt = $now.AddSeconds(-[Math]::Max(0, [int]$timeline.segmentElapsedSeconds)).ToString('o')
        $changed = $true
    }
    if ($timeline.startedAt -ne [string]$Timer.startedAt) {
        $timeline.startedAt = [string]$Timer.startedAt
        $changed = $true
    }
    $timeline.lastTransitionAt = $now.ToString('o')
    return $changed
}

function Pause-AutomaticTimeline {
    param([object]$Timer)

    $timeline = Get-TimelineState
    if ([string]$timeline.phase -ne 'running') { return $false }
    $timeline.segmentElapsedSeconds = Get-TimelineElapsedSeconds
    $timeline.elapsedSeconds = [Math]::Max(0, [int]$timeline.segmentElapsedSeconds)
    $timeline.startedAt = ''
    $timeline.activeStartedAt = ''
    $timeline.phase = 'paused'
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Complete-AutomaticTimelineSegment {
    param([object]$Timer)

    if ($script:State.settings.timelineEnabled -eq $false -or $script:State.settings.timelineAutomatic -eq $false) { return $false }
    $timeline = Get-TimelineState
    if ([string]$timeline.phase -notin @('running', 'media')) { return $false }
    $activeId = [string]$timeline.activeItemId
    $event = Get-TimelineEvent -ItemId $activeId
    if (-not $event) { return $false }
    $elapsed = Get-TimelineElapsedSeconds
    $completed = [Math]::Max(0, [int]$event.durationSeconds)
    $timeline.elapsedSeconds = $elapsed
    $timeline.completedSeconds = [Math]::Max(0, [int]$timeline.completedSeconds + $completed)
    $timeline.actualCompletedSeconds = [Math]::Max(0, [int]$timeline.actualCompletedSeconds + $elapsed)
    if (-not $event.durationKnown) {
        $timeline.unknownSegmentCount = [Math]::Max(0, [int]$timeline.unknownSegmentCount + 1)
    }
    $timeline.lastCompletedItemId = $activeId
    $timeline.lastCompletedPartId = if ($event.kind -eq 'part') { $activeId } else { [string]$timeline.lastCompletedPartId }
    $next = Get-NextTimelineEvent -ItemId $activeId
    $nextPart = Get-NextTimelinePartEvent -ItemId $activeId
    if ($nextPart) {
        $script:State.overlay.selectedPartId = [string]$nextPart.id
    }
    if ($next) {
        $timeline.activeItemId = [string]$next.id
        $following = Get-NextTimelineEvent -ItemId ([string]$next.id)
        $timeline.expectedItemId = if ($following) { [string]$following.id } else { '' }
        $timeline.anchorPartId = if ($next.kind -eq 'part') { [string]$next.id } elseif ($nextPart) { [string]$nextPart.id } else { '' }
        $timeline.phase = 'ready'
    }
    else {
        $timeline.activeItemId = ''
        $timeline.expectedItemId = ''
        $timeline.anchorPartId = ''
        $timeline.phase = 'complete'
    }
    $timeline.startedAt = ''
    $timeline.activeStartedAt = ''
    $timeline.segmentElapsedSeconds = 0
    $timeline.pendingPartId = ''
    $timeline.pendingPrepareAt = ''
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Schedule-AutomaticPreparationAfterHide {
    if ($script:State.settings.timelineEnabled -eq $false -or $script:State.settings.timelineAutomatic -eq $false -or $script:State.settings.timelineAutoPrepare -eq $false) { return $false }
    if ([string]$script:State.overlay.mode -ne 'part') { return $false }
    $currentId = [string]$script:State.overlay.selectedPartId
    $next = Get-NextTimelinePartEvent -ItemId $currentId
    if (-not $next) { return $false }
    $delay = [Math]::Max(0, [Math]::Min(3600, [int]$script:State.settings.timelinePrepareAfterHideSeconds))
    $timeline = Get-TimelineState
    $timeline.pendingPartId = [string]$next.id
    $timeline.pendingPrepareAt = (Get-Date).AddSeconds($delay).ToString('o')
    $timeline.phase = 'waiting'
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Apply-AutomaticPreparationIfDue {
    $timeline = Get-TimelineState
    if ([string]::IsNullOrWhiteSpace([string]$timeline.pendingPartId) -or [string]::IsNullOrWhiteSpace([string]$timeline.pendingPrepareAt)) { return $false }
    try { $due = [datetime]::Parse([string]$timeline.pendingPrepareAt) } catch { $timeline.pendingPartId = ''; $timeline.pendingPrepareAt = ''; return $true }
    if ((Get-Date) -lt $due) { return $false }
    $part = Get-TimelinePartReference -PartId ([string]$timeline.pendingPartId)
    $timeline.pendingPartId = ''
    $timeline.pendingPrepareAt = ''
    if (-not $part) { return $true }
    $script:State.overlay.selectedPartId = [string]$part.id
    $nextEvent = Get-TimelineEvent -ItemId ([string]$part.id)
    if ($nextEvent) { [void](Set-TimelineActiveEvent -ItemId ([string]$part.id) -RequestedPhase 'ready' -AllowBeforeStart) }
    else { $timeline.activeItemId = [string]$part.id }
    $timeline.activeStartedAt = ''
    $timeline.segmentElapsedSeconds = 0
    $timeline.phase = 'ready'
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Apply-AutomaticSongPreparation {
    if ($script:State.settings.timelineEnabled -eq $false -or $script:State.settings.timelineAutomatic -eq $false -or $script:State.settings.timelineAutoPrepare -eq $false) { return $false }
    $video = $script:State.overlay.video
    if (-not $video -or [string]$video.mediaType -ne 'video' -or [double]$video.duration -le 0) { return $false }
    $mediaPool = @($script:State.mediaItems | Where-Object { Test-MediaItemInActiveWeek $_ }) + @($script:State.meeting.mediaLibrary)
    $media = @($mediaPool | Where-Object { [string]$_.sourceId -eq [string]$video.sourceId -or [string]$_.id -eq [string]$video.sourceId } | Select-Object -First 1)[0]
    if (-not $media -or [string]$media.role -notmatch '(?i)song|cantico|cântico') { return $false }
    if ([double]$video.currentTime -lt ([double]$video.duration - [Math]::Max(0, [int]$script:State.settings.timelinePrepareLeadSeconds))) { return $false }
    $timeline = Get-TimelineState
    $number = [string](Get-ObjectPropertyValue -Object $media -Names @('number', 'track'))
    $occurrence = [int](Get-ObjectPropertyValue -Object $media -Names @('occurrence'))
    $event = @($timeline.schedule | Where-Object {
        ([string]$_.sourceId -and [string]$_.sourceId -eq [string]$video.sourceId) -or
        ($number -and [string]$_.number -eq $number -and [int]$_.occurrence -eq $occurrence)
    } | Select-Object -First 1)[0]
    if (-not $event) { return $false }
    $next = Get-NextTimelinePartEvent -ItemId ([string]$event.id)
    if (-not $next -or [string]$script:State.overlay.selectedPartId -eq [string]$next.id) { return $false }
    $script:State.overlay.selectedPartId = [string]$next.id
    $timeline.activeItemId = [string]$next.id
    $following = Get-NextTimelineEvent -ItemId ([string]$next.id)
    $timeline.expectedItemId = if ($following) { [string]$following.id } else { '' }
    $timeline.anchorPartId = [string]$next.id
    $timeline.phase = 'ready'
    $timeline.activeStartedAt = ''
    $timeline.segmentElapsedSeconds = 0
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Start-PartTimerAfterHide {
    # The part scene was just removed from the overlay: the speaker starts now, so the part's
    # duration (read from the official program) begins counting down and the timeline follows it.
    $settings = $script:State.settings
    if ($settings.timelineEnabled -eq $false -or $settings.timelineAutomatic -eq $false -or $settings.timelineAutoStartOnHide -eq $false) { return $false }
    if ([string]$script:State.overlay.mode -ne 'part') { return $false }
    $partId = [string]$script:State.overlay.selectedPartId
    if ([string]::IsNullOrWhiteSpace($partId)) { return $false }
    $event = Get-TimelineEvent -ItemId $partId
    if (-not $event -or [string]$event.kind -ne 'part' -or -not $event.durationKnown -or [int]$event.durationSeconds -lt 1) { return $false }

    $timeline = Get-TimelineState
    $timer = $script:State.timer
    # Hiding and re-showing the same scene must not restart a part that is already being timed.
    if ([string]$timeline.phase -eq 'running' -and [string]$timeline.activeItemId -eq $partId -and [string]$timer.status -eq 'running') { return $false }

    $now = Get-Date
    $duration = [int]$event.durationSeconds
    $timer.displayMode = 'timer'
    $timer.durationSeconds = $duration
    $timer.remainingSeconds = $duration
    $timer.elapsedSeconds = 0
    $timer.startedAt = $now.ToString('o')
    $timer.zeroAt = ''
    $timer.status = 'running'

    if ([string]$timeline.phase -eq 'complete') { $timeline.sessionId = '' }
    [void](Set-TimelineActiveEvent -ItemId $partId -RequestedPhase 'running' -AllowBeforeStart)
    $timeline.phase = 'running'
    $timeline.segmentElapsedSeconds = 0
    $timeline.activeStartedAt = $now.ToString('o')
    $timeline.mediaSessionId = ''
    return $true
}
