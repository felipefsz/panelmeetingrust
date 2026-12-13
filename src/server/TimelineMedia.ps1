# Song media <-> timeline coupling.
#
# A song segment of the meeting timeline is driven by the video that is really
# playing in the OBS overlay (state.overlay.video), never by the wall clock:
#   * the clock starts only when the overlay reports the session as `playing`;
#   * it freezes while the video is paused, loading or blocked by autoplay;
#   * the segment counts as finished once the video reaches the configured
#     percentage (settings.timelineSongCompletePercent, default 90) or ends;
#   * if the song leaves the overlay earlier, the clock stops and the segment
#     goes back to `ready` without counting as sung.

function Get-SongCompletionRatio {
    $percent = 90.0
    $configured = Get-ObjectPropertyValue -Object $script:State.settings -Names @('timelineSongCompletePercent')
    if ($null -ne $configured -and "$configured" -match '^\d+(\.\d+)?$') { $percent = [double]$configured }
    return [Math]::Max(0.5, [Math]::Min(1.0, $percent / 100.0))
}

function Test-SongMediaPresented {
    param([object]$Timeline)

    $video = $script:State.overlay.video
    return [bool]($script:State.overlay.visible -and $video -and
        [string]$video.url -and
        [string]$video.mediaType -eq 'video' -and
        [string]$video.sessionId -eq [string]$Timeline.mediaSessionId)
}

function Stop-SongTimelineMedia {
    $timeline = Get-TimelineState
    $timeline.mediaSessionId = ''
    $timeline.activeStartedAt = ''
    $timeline.segmentElapsedSeconds = 0
    if ([string]$timeline.phase -eq 'media') { $timeline.phase = 'ready' }
    $timeline.lastTransitionAt = (Get-Date).ToString('o')
    return $true
}

function Complete-SongTimelineMedia {
    param([double]$PlayedSeconds)

    $timeline = Get-TimelineState
    $timeline.segmentElapsedSeconds = [Math]::Max(0, [int][Math]::Floor($PlayedSeconds))
    $timeline.activeStartedAt = ''
    $timeline.mediaSessionId = ''
    if (Complete-AutomaticTimelineSegment -Timer $script:State.timer) { return $true }
    return (Stop-SongTimelineMedia)
}

function Close-SongTimelineMedia {
    # Event-driven: called right before the overlay video state is cleared.
    param([object]$Video, [switch]$Ended)

    $timeline = Get-TimelineState
    if (-not $Video -or [string]::IsNullOrWhiteSpace([string]$timeline.mediaSessionId) -or [string]$Video.sessionId -ne [string]$timeline.mediaSessionId) { return $false }
    $duration = [Math]::Max(0.0, [double]$Video.duration)
    $current = [Math]::Max(0.0, [double]$Video.currentTime)
    if ($Ended -or ($duration -gt 0 -and $current -ge $duration * (Get-SongCompletionRatio))) {
        $played = if ($Ended -and $duration -gt 0) { $duration } else { $current }
        return (Complete-SongTimelineMedia -PlayedSeconds $played)
    }
    return (Stop-SongTimelineMedia)
}

function Sync-SongTimelineWithVideo {
    # Polled from Update-Timer; returns $true when the timeline state changed.
    $timeline = Get-TimelineState
    if ([string]$timeline.phase -ne 'media' -or [string]::IsNullOrWhiteSpace([string]$timeline.mediaSessionId)) { return $false }
    if (-not (Test-SongMediaPresented -Timeline $timeline)) { return (Stop-SongTimelineMedia) }

    $video = $script:State.overlay.video
    $duration = [Math]::Max(0.0, [double]$video.duration)
    $current = [Math]::Max(0.0, [double]$video.currentTime)
    if ($duration -gt 0 -and $current -ge $duration * (Get-SongCompletionRatio)) {
        return (Complete-SongTimelineMedia -PlayedSeconds $current)
    }

    $playing = [bool]$video.playing -and [string]$video.status -eq 'playing'
    if ($playing) {
        $drift = [Math]::Abs((Get-TimelineElapsedSeconds) - $current)
        if ([string]::IsNullOrWhiteSpace([string]$timeline.activeStartedAt) -or $drift -gt 2) {
            # Anchor the segment clock to the video position (also follows seeks).
            $timeline.segmentElapsedSeconds = 0
            $timeline.activeStartedAt = (Get-Date).AddSeconds(-$current).ToString('o')
            return $true
        }
        return $false
    }

    # loading, paused or waiting for autoplay: freeze at the video position
    $frozen = [int][Math]::Floor($current)
    if (-not [string]::IsNullOrWhiteSpace([string]$timeline.activeStartedAt) -or [int]$timeline.segmentElapsedSeconds -ne $frozen) {
        $timeline.segmentElapsedSeconds = $frozen
        $timeline.activeStartedAt = ''
        return $true
    }
    return $false
}
