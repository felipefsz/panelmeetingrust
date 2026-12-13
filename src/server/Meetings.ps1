function Get-EffectiveMeetingType {
    param([datetime]$Date = (Get-Date))
    $mode = if ($script:State -and $script:State.settings.meetingMode) { [string]$script:State.settings.meetingMode } else { 'auto' }
    if ($mode -in @('midweek','weekend')) { return $mode }
    if ([int]$Date.DayOfWeek -in @(0,6)) { return 'weekend' }
    return 'midweek'
}

function Get-MeetingType {
    param([object]$Meeting)
    # Old builds mislabeled midweek data as weekend when launched on Sunday.
    if (@($Meeting.program | Where-Object {$_.sectionKey -in @('treasures','ministry','life')}).Count) { return 'midweek' }
    if ($Meeting.type -eq 'weekend') { return 'weekend' }
    return 'midweek'
}

function Get-WeekendOpeningSongKey {
    param([int]$Year, [int]$Week, [string]$Language = (Get-SourceLanguageCode))
    return ('{0}-{1:00}-{2}' -f $Year, $Week, $Language.ToLowerInvariant())
}

function Get-WeekendOpeningSongSelection {
    param([int]$Year, [int]$Week)
    $selections = Get-ObjectPropertyValue -Object $script:State.settings -Names @('weekendOpeningSongs')
    if (-not $selections) { return $null }
    $key = Get-WeekendOpeningSongKey -Year $Year -Week $Week
    return Get-ObjectPropertyValue -Object $selections -Names @($key)
}

function ConvertTo-MeetingSongCatalog {
    # Turns the official `sjjm` media response into [{number, title, duration}].
    # There is no fixed upper limit: the songbook grows over time. Real songbook
    # entries are told apart from alternate renditions (accessibility variants that
    # reuse the same titles on higher tracks) by their numbered title ("164. ...").
    param(
        [object]$Response,
        [string[]]$Languages = @(),
        [string]$Quality = '1080p'
    )

    $variants = @()
    $files = Get-ObjectPropertyValue -Object $Response -Names @('files', 'Files')
    foreach ($candidateLanguage in $Languages) {
        $languageFiles = Get-ObjectPropertyValue -Object $files -Names @($candidateLanguage)
        $items = @(Get-ObjectPropertyValue -Object $languageFiles -Names @('MP4', 'mp4'))
        if ($items.Count) { $variants = $items; break }
    }

    $byTrack = @{}
    foreach ($variant in $variants) {
        $track = [int](Get-ObjectPropertyValue -Object $variant -Names @('track', 'Track'))
        if ($track -lt 1 -or $track -gt 999) { continue }
        if (-not $byTrack.ContainsKey($track)) { $byTrack[$track] = [System.Collections.Generic.List[object]]::new() }
        [void]$byTrack[$track].Add($variant)
    }

    $entries = foreach ($track in @($byTrack.Keys | Sort-Object)) {
        $selected = Select-JwMediaVariant -Candidates @($byTrack[$track].ToArray()) -Quality $Quality
        $title = [string](Get-ObjectPropertyValue -Object $selected -Names @('title', 'Title'))
        [pscustomobject]@{
            number = [int]$track
            title = $title
            numbered = [bool]($title -match ('^\s*{0}\s*[.\-:)]' -f [int]$track))
            duration = [Math]::Max(0, [double](Get-ObjectPropertyValue -Object $selected -Names @('duration', 'Duration')))
        }
    }
    $entries = @($entries)
    if (-not $entries.Count) { return @() }

    # Numbered catalogs are filtered strictly by their own number. Catalogs whose
    # titles carry no numbering fall back to the contiguous run starting at track 1.
    $strict = (@($entries | Where-Object { $_.numbered }).Count * 2) -ge $entries.Count
    $contiguousMax = 0
    foreach ($entry in $entries) {
        if ($entry.number -eq $contiguousMax + 1) { $contiguousMax = $entry.number } else { break }
    }
    foreach ($entry in $entries) {
        if (($strict -and -not $entry.numbered) -or (-not $strict -and $entry.number -gt $contiguousMax)) { continue }
        $title = if ($entry.title) { $entry.title } else { "Cântico $($entry.number)" }
        [pscustomobject]@{ number = $entry.number; title = $title; duration = $entry.duration }
    }
}

$script:SongCatalogFreshMinutes = 360
$script:SongCatalogRetryMinutes = 30

function Get-SongCatalogPath {
    param([string]$Language = (Get-SourceLanguageCode))
    return Join-Path $script:CacheSharedRuntimeRoot ("song-catalog-{0}.json" -f ([string]$Language).ToLowerInvariant())
}

function Read-SongCatalogFile {
    param([string]$Path)
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return @() }
    try {
        return @((Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json) | Where-Object { [int]$_.number -ge 1 -and $_.title })
    }
    catch { return @() }
}

function Get-SongCatalogStatus {
    # Disk based, so it also reflects what a background worker wrote.
    param([string]$Language = (Get-SourceLanguageCode))

    $path = Get-SongCatalogPath -Language $Language
    $item = Get-Item -LiteralPath $path -ErrorAction SilentlyContinue
    $ageMinutes = if ($item) { ((Get-Date) - $item.LastWriteTime).TotalMinutes } else { [double]::PositiveInfinity }
    return [pscustomobject]@{
        available = [bool]$item
        fresh = [bool]($item -and $ageMinutes -lt $script:SongCatalogFreshMinutes)
        ageMinutes = if ($item) { [int]$ageMinutes } else { -1 }
    }
}

function Reset-SongCatalogMemory {
    $script:SongCatalogCache.Clear()
    $script:SongCatalogRefreshedAt.Clear()
}

function Get-MeetingSongCatalog {
    # -NoNetwork never blocks the single-threaded listener: it serves memory/disk (even when
    # stale) and leaves refreshing to the background worker. -Force always asks the network.
    param([switch]$NoNetwork, [switch]$Force)

    $language = [string](Get-SourceLanguageCode)
    $cacheKey = $language.ToLowerInvariant()
    $cachePath = Get-SongCatalogPath -Language $language

    if (-not $Force -and $script:SongCatalogCache.ContainsKey($cacheKey) -and $script:SongCatalogRefreshedAt.ContainsKey($cacheKey) -and
        @($script:SongCatalogCache[$cacheKey]).Count -and
        ((Get-Date) - $script:SongCatalogRefreshedAt[$cacheKey]).TotalMinutes -lt $script:SongCatalogFreshMinutes) {
        return @($script:SongCatalogCache[$cacheKey])
    }

    $status = Get-SongCatalogStatus -Language $language
    $cached = @(Read-SongCatalogFile -Path $cachePath)
    if (-not $Force -and $cached.Count -and ($status.fresh -or $NoNetwork)) {
        $script:SongCatalogCache[$cacheKey] = $cached
        $script:SongCatalogRefreshedAt[$cacheKey] = (Get-Date).AddMinutes(-[Math]::Max(0, $status.ageMinutes))
        return $cached
    }
    if ($NoNetwork -and -not $Force) { return $cached }

    try {
        $writtenLanguage = [uri]::EscapeDataString([string]$script:SourceProfile.writtenLanguage)
        $route = (Get-JwAbsoluteUrl -Source cdn -Path $script:JwSourceRegistry.cdn.mediaPath) + "?langwritten=$writtenLanguage&txtCMSLang=$writtenLanguage&alllangs=0&output=json&fileformat=MP4&pub=sjjm"
        $response = (Get-RemoteText -Uri $route -Source 'jw-cdn') | ConvertFrom-Json
        # The catalog worker runs without the operator state.
        $quality = '1080p'
        if ($script:State -and $script:State.settings -and $script:State.settings.videoQuality) { $quality = [string]$script:State.settings.videoQuality }
        $catalog = @(ConvertTo-MeetingSongCatalog -Response $response -Languages @(Get-SourceMediaLanguageCodes) -Quality $quality)
        if ($catalog.Count) {
            $cached = $catalog
            [IO.File]::WriteAllText($cachePath, ($cached | ConvertTo-Json -Depth 4), [Text.UTF8Encoding]::new($false))
            $script:SongCatalogCache[$cacheKey] = @($cached)
            $script:SongCatalogRefreshedAt[$cacheKey] = Get-Date
            return @($cached)
        }
    }
    catch {
        Add-SourceDiagnostic -Source 'jw-cdn' -Route 'sjjm catalog' -Field 'songs' -Severity 'warning' -Message "Não foi possível atualizar o catálogo de cânticos: $($_.Exception.Message)"
    }
    # Failure: keep serving the last known list and let the caller retry later.
    $script:SongCatalogCache[$cacheKey] = @($cached)
    $script:SongCatalogRefreshedAt[$cacheKey] = (Get-Date).AddMinutes($script:SongCatalogRetryMinutes - $script:SongCatalogFreshMinutes)
    return @($cached)
}

function Set-WeekendOpeningSong {
    param([object]$Incoming)
    if (-not $script:State.meeting -or (Get-MeetingType $script:State.meeting) -ne 'weekend') {
        throw 'Escolha uma reunião de fim de semana antes de definir o cântico de abertura.'
    }
    $meeting = $script:State.meeting
    $key = Get-WeekendOpeningSongKey -Year ([int]$meeting.year) -Week ([int]$meeting.week)
    $selections = $script:State.settings.weekendOpeningSongs
    $requestedNumber = [int](Get-ObjectPropertyValue -Object $Incoming -Names @('number', 'track'))
    if ($requestedNumber -le 0) {
        $selections.PSObject.Properties.Remove($key)
        $meeting | Add-Member -NotePropertyName openingSong -NotePropertyValue $null -Force
    }
    else {
        $song = @((Get-MeetingSongCatalog) | Where-Object { [int]$_.number -eq $requestedNumber } | Select-Object -First 1)[0]
        if (-not $song) { throw 'O cântico escolhido não está disponível no catálogo oficial atual.' }
        $resolved = Get-MediaUrl -PubCode 'sjjm' -Track $requestedNumber
        if (-not $resolved -or -not $resolved.VideoUrl) { throw 'Não foi possível preparar o cântico escolhido. Tente novamente.' }
        $selection = [pscustomobject]@{
            number = $requestedNumber; title = [string]$song.title; duration = [double]$song.duration
            videoUrl = [string]$resolved.VideoUrl; videoPoster = [string]$resolved.PosterUrl; sourceUrl = [string]$resolved.sourceUrl
            sourceOrder = -100; occurrence = 0
        }
        $selections | Add-Member -NotePropertyName $key -NotePropertyValue $selection -Force
        $meeting | Add-Member -NotePropertyName openingSong -NotePropertyValue $selection -Force
    }
    [void](Update-OfficialMediaLibrary -Meeting $meeting)
    # Cache the edited meeting too, so a later meeting-mode switch keeps the choice.
    Save-MeetingCache $meeting
    $script:State.revision = [int]$script:State.revision + 1
    Save-State -Action 'Cântico de abertura atualizado'
}

function Switch-MeetingType {
    param([int]$Year, [int]$Week)
    $type = Get-EffectiveMeetingType
    # Changing the meeting type only pins the week when it is not the current one; otherwise
    # the automatic week rollover would stay disabled until the server restarts.
    $currentIdentity = Get-IsoWeekIdentity
    if ([int]$Year -ne [int]$currentIdentity.year -or [int]$Week -ne [int]$currentIdentity.week) { $script:ManualWeekSelection = $true }
    $script:LastMeetingTypeCheck = (Get-Date).Date
    if ($script:State.meeting -and @($script:State.meeting.program).Count) {
        $script:State.meeting | Add-Member type (Get-MeetingType $script:State.meeting) -Force
        Save-MeetingCache $script:State.meeting
    }
    $cached = Get-CachedMeeting -Year $Year -Week $Week
    if ($cached -and (Get-MeetingType $cached) -eq $type) {
        # Invalidate any download belonging to a previous choice.
        $script:StartupResultPath = ''
        $script:PreparationProgressPath = ''
        Set-ActiveMeeting -Meeting $cached -Source cached
        Set-StartupState -Status ready -Progress 100 -Message 'Reunião salva pronta para uso.'
    } else { Start-ManualMeetingPreparation -Year $Year -Week $Week }
}

function Update-AutomaticMeetingType {
    if ($NoAutomaticUpdate) { return }
    if ($script:State.settings.meetingMode -ne 'auto' -or $script:LastMeetingTypeCheck -eq (Get-Date).Date) { return }
    $script:LastMeetingTypeCheck = (Get-Date).Date
    if (-not $script:StartupResultPath -and $script:State.meeting -and (Get-MeetingType $script:State.meeting) -ne (Get-EffectiveMeetingType)) {
        Switch-MeetingType -Year $script:State.meeting.year -Week $script:State.meeting.week
    }
}

function Get-SelectedMeetingData {
    param([int]$Year,[int]$Week,[string]$Type)
    $meeting = if ($Type -eq 'weekend') { Get-WeekendMeeting -Year $Year -Week $Week } else { Get-MeetingData -Year $Year -Week $Week }
    # Weekly content remains authoritative. Catalog metadata only complements
    # recognized references after the meeting parser has finished.
    return Complete-MeetingWithWolCatalog -Meeting $meeting
}

function Get-EditorialImageUris {
    param([string]$Html, [string]$BaseUrl)
    $uris = [System.Collections.Generic.List[string]]::new()
    $seen = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($tag in [regex]::Matches($Html, '(?is)<img\b(?<attributes>[^>]*)>')) {
        $attributes = $tag.Groups['attributes'].Value
        $variants = [System.Collections.Generic.List[object]]::new()
        $widthMatch = [regex]::Match($attributes, '(?i)\bwidth\s*=\s*["''](?<value>\d+)')
        $width = if ($widthMatch.Success) { [int]$widthMatch.Groups['value'].Value } else { 0 }
        foreach ($entry in @(
            @{ name = 'data-img-large-src'; priority = 400000000 }
            @{ name = 'data-img-src'; priority = 300000000 }
            @{ name = 'data-src'; priority = 200000000 }
            @{ name = 'src'; priority = 100000000 }
        )) {
            $raw = Get-SourceHtmlAttribute -Attributes $attributes -Names @($entry.name)
            if ($raw) { [void]$variants.Add([pscustomobject]@{ url = $raw; score = [int64]$entry.priority + $width }) }
        }
        foreach ($candidate in @(Get-SourceSetCandidates -Value (Get-SourceHtmlAttribute -Attributes $attributes -Names @('data-img-srcset', 'data-srcset', 'srcset')))) {
            if ($candidate.url) { [void]$variants.Add([pscustomobject]@{ url = [string]$candidate.url; score = 150000000 + [int]$candidate.width }) }
        }
        $best = @($variants | Sort-Object score -Descending | Select-Object -First 1)
        foreach ($raw in @($best | ForEach-Object { [string]$_.url })) {
            if ($raw -match '^(?:data:|javascript:)' -or $raw -match '(?i)(?:spacer|pixel|sprite|logo|icon|thumbnail)') { continue }
            try {
                $absolute = [uri]::new([uri]$BaseUrl, $raw).AbsoluteUri
                if ($seen.Add($absolute)) { [void]$uris.Add($absolute) }
            } catch { }
        }
    }
    foreach ($meta in [regex]::Matches($Html, '(?is)<meta\b(?<attributes>[^>]*)>')) {
        $attributes = $meta.Groups['attributes'].Value
        $property = Get-SourceHtmlAttribute -Attributes $attributes -Names @('property', 'name')
        if ($property -notin @('og:image', 'twitter:image')) { continue }
        $raw = Get-SourceHtmlAttribute -Attributes $attributes -Names @('content')
        if (-not $raw) { continue }
        try {
            $absolute = [uri]::new([uri]$BaseUrl, $raw).AbsoluteUri
            if ($seen.Add($absolute)) { [void]$uris.Add($absolute) }
        } catch { }
    }
    return $uris.ToArray()
}

function Get-WeekendWatchtower {
    param([int]$Year,[int]$Week)
    Write-PreparationProgress -Progress 18 -Message 'Localizando o estudo de A Sentinela...'
    $listingUrls = Get-SourceRouteCandidates -Source wol -Templates $script:JwSourceRegistry.wol.meetingPaths -Values @{
        wolPath = [string]$script:SourceProfile.wolPath
        library = [string]$script:SourceProfile.wolLibrary
        year = $Year
        week = $Week
    }
    $listingValidator = {
        param($content, $resolvedRequest)
        $plain = ConvertTo-PlainText -Html $content
        $weekMarker = [regex]::Match($plain, '(?i)\b(?:week|semana)\s*0*(?<week>\d{1,2})\b')
        if ($weekMarker.Success -and [int]$weekMarker.Groups['week'].Value -ne $Week) { return $false }
        $hasStudy = $false
        foreach ($studyPattern in @(Get-SourceSemanticPatterns -Name 'watchtowerStudyPatterns')) {
            if ($plain -match "(?i)$studyPattern") { $hasStudy = $true; break }
        }
        return $hasStudy
    }
    $listing = Get-RemoteText -Uri $listingUrls -Source 'wol' -Validator $listingValidator
    $match = $null
    foreach ($studyPattern in @(Get-SourceSemanticPatterns -Name 'watchtowerStudyPatterns')) {
        foreach ($heading in [regex]::Matches($listing, '(?is)<h2\b[^>]*>(?<value>.*?)</h2>')) {
            $headingText = ConvertTo-PlainText -Html $heading.Groups['value'].Value
            if ($headingText -notmatch "(?i)$studyPattern") { continue }
            $start = $heading.Index + $heading.Length
            $remaining = $listing.Substring($start)
            $nextHeading = [regex]::Match($remaining, '(?is)<h2\b')
            $block = if ($nextHeading.Success) { $remaining.Substring(0, $nextHeading.Index) } else { $remaining }
            $linkMatch = [regex]::Match($block, '(?is)href\s*=\s*["''](?<url>[^"'']*/d/[^"'']*/[^"'']*/(?<id>\d+)(?:[?#][^"'']*)?)["'']')
            if ($linkMatch.Success) { $match = $linkMatch; break }
        }
        if ($match -and $match.Success) { break }
    }
    if (-not $match.Success) { throw 'O estudo de A Sentinela não foi encontrado para esta semana.' }
    $url = Get-JwAbsoluteUrl -Source wol -Path $match.Groups['url'].Value
    $docId = $match.Groups['id'].Value
    Write-PreparationProgress -Progress 40 -Message 'Lendo o artigo de estudo...'
    $html = Get-RemoteText -Uri $url -Source 'wol'
    $title = ConvertTo-PlainText ([regex]::Match($html,'(?is)<h1[^>]*>(.*?)</h1>').Groups[1].Value)
    if (-not $title) { throw 'O título do estudo não pôde ser identificado.' }
    $article = [regex]::Match($html,'(?is)<article\b[^>]*>(.*?)</article>').Groups[1].Value
    if (-not $article) { $article = $html }
    $paras = @([regex]::Matches($article,'(?is)<p\b[^>]*>(.*?)</p>') | ForEach-Object {ConvertTo-PlainText $_.Groups[1].Value})
    $songs = [System.Collections.Generic.List[object]]::new()
    $songOccurrence = 0
    foreach ($node in [regex]::Matches($article, '(?is)<(?:p|h[23])\b[^>]*>(?<value>.*?)</(?:p|h[23])>')) {
        $paragraph = ConvertTo-PlainText $node.Groups['value'].Value
        $number = Get-SourceSongNumber -Text ([string]$paragraph)
        if ($number -le 0) { continue }
        $songOccurrence++
        $songMedia = Get-MediaUrl -PubCode 'sjjm' -Track $number
        [void]$songs.Add([pscustomobject]@{
            number = $number
            occurrence = $songOccurrence
            sourceOrder = [int]$node.Index
            title = "$(Get-SourceLabel -Name 'song' -Fallback 'Song') $number"
            duration = if ($songMedia) { [double]$songMedia.Duration } else { 0 }
            videoUrl = if ($songMedia) { [string]$songMedia.VideoUrl } else { '' }
            videoPoster = if ($songMedia) { [string]$songMedia.PosterUrl } else { '' }
            sourceUrl = $url
        })
    }
    $objectiveLabel = Get-SourceLabel -Name 'objective' -Fallback 'OBJECTIVE'
    $objectiveIndex = [array]::IndexOf($paras, $objectiveLabel)
    $objective = if ($objectiveIndex -ge 0 -and $objectiveIndex+1 -lt $paras.Count) {$paras[$objectiveIndex+1]} else {''}
    $scripture = $paras | Where-Object {$_ -match '^[“"].+[”"]\s*[—-]'} | Select-Object -First 1
    $image = ''
    $coverPath = ''
    $issueUrl = ''
    $issuePathPattern = [regex]::Escape("/$($script:SourceProfile.wolPath)/library/$($script:SourceProfile.wolLibrary)/")
    $issuePattern = '(?is)href="(?<url>{0}[^"]*a-sentinela[^"]*)"' -f $issuePathPattern
    $issueMatch = [regex]::Match($html, $issuePattern)
    if ($issueMatch.Success) {
        $issueUrl = Get-JwAbsoluteUrl -Source wol -Path ([Net.WebUtility]::HtmlDecode($issueMatch.Groups['url'].Value))
        try {
            # The linked edition is a stronger identity than the first image
            # in the article HTML. Resolve its year/month before using an
            # image fallback, so an article illustration cannot become a cover.
            $issueIdentity = [regex]::Match([uri]::UnescapeDataString($issueUrl), '(?i)/a-sentinela-(?<year>\d{4})/[^?#]*/(?<month>[^/?#]+)/?$')
            if ($issueIdentity.Success) {
                $issueMonthNumber = Get-SourceMonthNumber -Month $issueIdentity.Groups['month'].Value
                if ($issueMonthNumber -gt 0) {
                    $issueNumber = '{0}{1:00}' -f [int]$issueIdentity.Groups['year'].Value, $issueMonthNumber
                    $coverPath = Save-PublicationCover -PubCode 'w' -Issue $issueNumber
                }
            }
            if (-not $coverPath) {
                $issueHtml = Get-RemoteText -Uri $issueUrl -Source 'wol'
                $coverUri = Get-FirstImageUri -Html $issueHtml
                if ($coverUri) { $coverPath = Save-RemoteAsset -Uri $coverUri -FileName "cover-watchtower-$(Get-SourceLanguageCode)-$docId.jpg" -Scope 'shared-covers' }
            }
        } catch { Write-Warning 'A capa editorial de A Sentinela não está disponível; será usada a ilustração do estudo.' }
    }
    $themeClass = [regex]::Match($html, 'du-bgColor--(?<color>[a-z]+-\d+)').Groups['color'].Value
    $editorialColors = @{ 'brown-500' = '#6e4635'; 'blue-500' = '#3d617f'; 'green-500' = '#4b6b55'; 'red-500' = '#8b4037'; 'purple-500' = '#66506f' }
    $editorialColor = if ($editorialColors.ContainsKey($themeClass)) { $editorialColors[$themeClass] } else { '' }
    # Keep the complete article sequence, including videos and the paragraph
    # metadata used by the media overview. The legacy URI extractor remains a
    # fallback for older pages that do not expose regular media tags.
    $articleCandidates = @(Get-OrderedHtmlMediaCandidates -Html $article -SourceUrl $url)
    $articleMedia = @(Save-OrderedMeetingMedia -Candidates $articleCandidates -Year $Year -Week $Week -Type 'weekend' -BaseId "watchtower-$docId")
    $images = [System.Collections.Generic.List[object]]::new()
    foreach ($mediaItem in @($articleMedia | Where-Object { $_.type -eq 'image' -and $_.url })) {
        $mediaItem.role = 'watchtower-article'
        [void]$images.Add([pscustomobject]@{
            path = [string]$mediaItem.url
            sourceUrl = [string]$mediaItem.sourceUrl
            canonicalUrl = [string]$mediaItem.canonicalUrl
            title = [string]$mediaItem.title
            description = [string]$mediaItem.description
            groupTitle = [string]$mediaItem.groupTitle
            paragraph = [string]$mediaItem.paragraph
            referenceText = [string]$mediaItem.referenceText
            caption = [string]$mediaItem.caption
            paragraphId = [string]$mediaItem.paragraphId
            role = 'watchtower-article'
            sourceOrder = [int]$mediaItem.sourceOrder
            sourcePosition = [int]$mediaItem.sourcePosition
            displayOrder = [int]$mediaItem.displayOrder
            occurrence = [int]$mediaItem.occurrence
        })
        if (-not $image) { $image = [string]$mediaItem.url }
    }
    if (-not $images.Count) {
        $imageUris = @(Get-EditorialImageUris -Html $article -BaseUrl $url)
        if (-not $imageUris.Count -and $article -ne $html) { $imageUris = @(Get-EditorialImageUris -Html $html -BaseUrl $url) }
        $imageIndex = 0
        foreach ($remote in $imageUris) {
            $imageIndex++
            Write-PreparationProgress -Progress ([Math]::Min(78, 68 + $imageIndex)) -Message "Baixando imagem $imageIndex do estudo..."
            $extension = [IO.Path]::GetExtension(([uri]$remote).AbsolutePath).ToLowerInvariant()
            if ($extension -notin @('.jpg', '.jpeg', '.png', '.webp', '.gif')) { $extension = '.jpg' }
            $path = Save-RemoteAsset -Uri $remote -FileName ("watchtower-{0}-{1}-{2}{3}" -f (Get-SourceLanguageCode), $docId, $imageIndex, $extension) -Scope (Get-MeetingCacheScope -Year $Year -Week $Week -Type 'weekend')
            if ($path) { [void]$images.Add([pscustomobject]@{ path = $path; sourceUrl = $remote; role = 'watchtower-article'; sourceOrder = $imageIndex }); if (-not $image) { $image = $path } }
        }
    }
    # Do not infer an edition from arbitrary article references such as w09.
    # If the linked edition was unavailable, keep the article image as the
    # final fallback rather than silently selecting another publication.
    if (-not $coverPath) { $coverPath = $image }
    return [pscustomobject]@{docId=$docId;title=$title;sourceUrl=$url;issueUrl=$issueUrl;scripture=$scripture;objective=$objective;imagePath=$image;images=$images.ToArray();media=$articleMedia;coverPath=$coverPath;editorialColor=$editorialColor;songs=$songs.ToArray()}
}

function Get-WeekendMeeting {
    param([int]$Year,[int]$Week)
    $jan4 = [datetime]::new($Year,1,4)
    $monday = $jan4.AddDays(-(([int]$jan4.DayOfWeek+6)%7)).AddDays(7*($Week-1))
    $identity = Get-IsoWeekIdentity $monday
    if ($Week -lt 1 -or $Week -gt 53 -or $identity.year -ne $Year -or $identity.week -ne $Week) {
        throw 'Semana ISO inválida para este ano.'
    }
    $watchtower = Get-WeekendWatchtower -Year $Year -Week $Week
    $culture = [Globalization.CultureInfo]::GetCultureInfo([string]$script:SourceProfile.interfaceLocale)
    $rangeJoiner = if ((Get-SourceLanguageCode) -eq 'pt') { ' a ' } else { '–' }
    $range = $monday.ToString('d MMMM',$culture) + $rangeJoiner + $monday.AddDays(6).ToString('d MMMM yyyy',$culture)
    $prefix = "weekend-$Year-$Week"
    $program = @(
        [pscustomobject]@{id="$prefix-talk";number=1;section=(Get-SourceLabel -Name 'publicTalk' -Fallback 'PUBLIC TALK');sectionKey='neutral';title=(Get-SourceLabel -Name 'publicTalk' -Fallback 'Public talk');duration='30 min';detail='';imagePath='';study=$null;display=[pscustomobject]@{title=$true;duration=$true;detail=$true;image=$true;study=$false;qr=$false}}
        [pscustomobject]@{id="$prefix-study";number=2;section=(Get-SourceLabel -Name 'watchtowerStudy' -Fallback 'WATCHTOWER STUDY');sectionKey='neutral';title=$watchtower.title;duration='60 min';detail=$watchtower.objective;imagePath=$watchtower.imagePath
            study=[pscustomobject]@{book=(Get-SourceLabel -Name 'watchtowerName' -Fallback 'The Watchtower');chapter='';subject='';title=$watchtower.title;sourceUrl=$watchtower.sourceUrl;documentId=$watchtower.docId;imagePath=$watchtower.imagePath;images=@($watchtower.images);media=@($watchtower.media)}
            images=@($watchtower.images);media=@($watchtower.media)
            resourceUrl=$watchtower.sourceUrl;resourceTitle=$watchtower.title;display=[pscustomobject]@{title=$true;duration=$true;detail=$true;image=$true;study=$false;qr=$false}}
    )
    Write-PreparationProgress -Progress 96 -Message 'Preparando o programa de fim de semana...'
    $meeting = [pscustomobject]@{
        year=$Year;week=$Week;type='weekend';dateRange=$range;bibleReading=[string]$watchtower.scripture
        sourceUrl=$watchtower.sourceUrl;program=$program;watchtower=$watchtower;fetchedAt=(Get-Date).ToString('o');language=(Get-SourceLanguageCode)
        publication=[pscustomobject]@{symbol='w';period=(Get-SourceLabel -Name 'watchtowerStudy' -Fallback 'Watchtower Study');issue='';coverPath=$watchtower.coverPath;editorialColor=$watchtower.editorialColor;sourceUrl=$watchtower.issueUrl}
    }
    $openingSong = Get-WeekendOpeningSongSelection -Year $Year -Week $Week
    if ($openingSong -and [int]$openingSong.number -gt 0) {
        $resolved = Get-MediaUrl -PubCode 'sjjm' -Track ([int]$openingSong.number)
        if ($resolved -and $resolved.VideoUrl) {
            $meeting | Add-Member -NotePropertyName openingSong -NotePropertyValue ([pscustomobject]@{
                number = [int]$openingSong.number; title = if ($resolved.Title) { [string]$resolved.Title } else { [string]$openingSong.title }
                duration = if ($resolved.Duration) { [double]$resolved.Duration } else { [double]$openingSong.duration }
                videoUrl = [string]$resolved.VideoUrl; videoPoster = [string]$resolved.PosterUrl; sourceUrl = [string]$resolved.sourceUrl
                sourceOrder = -100; occurrence = 0
            }) -Force
        }
    }
    [void](Update-OfficialMediaLibrary -Meeting $meeting)
    return $meeting
}
