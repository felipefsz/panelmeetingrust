# Selecting, refreshing and ensuring the active meeting.

function Set-ActiveMeeting {
    param(
        [object]$Meeting,
        [ValidateSet('online', 'cached')]
        [string]$Source = 'cached'
    )

    Normalize-MeetingCachePaths -Meeting $Meeting
      [void](Update-OfficialMediaLibrary -Meeting $Meeting)
    if ($Meeting.publication) {
        $Meeting.publication | Add-Member -NotePropertyName theme -NotePropertyValue (Get-PublicationTheme -CoverPath ([string]$Meeting.publication.coverPath) -Issue ([string]$Meeting.publication.issue)) -Force
        if ((Test-Property -Object $Meeting.publication -Name 'editorialColor') -and $Meeting.publication.editorialColor) {
            $Meeting.publication.theme.line = [string]$Meeting.publication.editorialColor
            $Meeting.publication.theme.accent = [string]$Meeting.publication.editorialColor
            $Meeting.publication.theme.lineSoft = Blend-HexColor -Color ([string]$Meeting.publication.editorialColor) -Target '#ffffff' -Amount 0.84
        }
    }
    $script:State.meeting = $Meeting
    $script:State.overlay.visible = $false
    $script:State.overlay.mode = 'cover'
    $script:State.settings.partQrIds = @($Meeting.program | Where-Object { $_.study -and $_.study.documentId -match '^\d+$' } | ForEach-Object { $_.id })
    $script:State.settings.partImageHiddenIds = @()
    $script:State.settings.partStudyDetailsIds = @()
    $selectedPartExists = @($Meeting.program | Where-Object { $_.id -eq $script:State.overlay.selectedPartId }).Count -gt 0
    if (-not $selectedPartExists) {
        $script:State.overlay.selectedPartId = $Meeting.program[0].id
    }
    $script:State.overlay.activePartId = [string]$script:State.overlay.selectedPartId
    # Never carry a QR from the previous week into the newly selected meeting.
    $script:State.overlay.resource = [pscustomobject]@{
        label = ''
        title = ''
        subtitle = ''
        url = ''
        caption = 'Leia no site'
        items = @()
    }
    $script:State.overlay.studyMaterialIndex = 0
    $script:State.overlay.video = [pscustomobject]@{
        url = ''; poster = ''; sourceId = ''; duration = 0; playing = $false; title = ''; description = ''; currentTime = 0; volume = 100; showTitle = $false; sectionKey = 'neutral'; partId = ''
    }
    [void](Sync-TimelineSchedule)
    Reset-AutomaticTimeline
    Set-OnlineActivity -Status $Source
    $script:State.lastError = ''
    $script:State.revision = [int]$script:State.revision + 1
    Save-State
}

function Refresh-Meeting {
    param(
        [int]$Year,
        [int]$Week,
        [switch]$Force
    )

    $cached = Get-CachedMeeting -Year $Year -Week $Week
    if ($cached -and -not $Force -and ($script:ManualWeekSelection -or (Test-MeetingCacheFresh -Meeting $cached))) {
        Set-ActiveMeeting -Meeting $cached -Source 'cached'
        return $cached
    }
    if ($cached -and -not $Force) {
        Add-SourceDiagnostic -Source 'cache' -Route (Get-MeetingCachePath -Year $Year -Week $Week) -Field 'fetchedAt' -Severity 'info' -Message 'A cópia local expirou e será revalidada sem substituir dados em caso de falha.'
    }

    try {
        $meeting = Get-SelectedMeetingData -Year $Year -Week $Week -Type (Get-EffectiveMeetingType)
        if (-not (Test-ResolvedMeetingIdentity -Meeting $meeting -Year $Year -Week $Week)) {
            throw "A fonte devolveu dados de outra semana; a reunião $Week/$Year não foi substituída."
        }
        Save-MeetingCache -Meeting $meeting
        Set-ActiveMeeting -Meeting $meeting -Source 'online'
        return $meeting
    }
    catch {
        if ($cached) {
            Write-Warning "Atualização online indisponível. Usando a cópia local da semana $Week."
            Set-OnlineActivity -Status 'cached' -Error $_.Exception.Message
            Set-ActiveMeeting -Meeting $cached -Source 'cached'
            return $cached
        }
        throw
    }
}

function Ensure-CurrentMeeting {
    param([switch]$Force)

    $identity = Get-IsoWeekIdentity
    try {
        return Refresh-Meeting -Year $identity.year -Week $identity.week -Force:$Force
    }
    catch {
        $fallback = Get-SeedMeeting -Year $identity.year -Week $identity.week -Language (Get-SourceLanguageCode)
        if ($fallback -and -not $script:State.meeting) {
            Write-Warning 'Sem conexão com as fontes oficiais. Carregando a semana de exemplo incluída.'
            Set-OnlineActivity -Status 'offline' -Error $_.Exception.Message
            Set-ActiveMeeting -Meeting $fallback -Source 'cached'
            return $fallback
        }
        $script:State.lastError = Get-DisplayError $_.Exception.Message
        Set-OnlineActivity -Status 'offline' -Error $script:State.lastError
        $script:State.revision = [int]$script:State.revision + 1
        Save-State
        throw
    }
}
