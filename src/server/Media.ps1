function Get-MeetingScopeKey {
    # "2026-48": the week a custom media item belongs to.
    param([object]$Meeting = $script:State.meeting)
    if (-not $Meeting) { return '' }
    return ('{0:0000}-{1:00}' -f [int]$Meeting.year, [int]$Meeting.week)
}

function Test-MediaItemInActiveWeek {
    # Playlists and manual media only show in the week (and meeting type) they were added to.
    param([object]$Item)
    $active = Get-MeetingScopeKey
    $scope = [string](Get-ObjectPropertyValue -Object $Item -Names @('scope'))
    if ($scope -and $active -and $scope -ne $active) { return $false }
    $type = [string](Get-ObjectPropertyValue -Object $Item -Names @('meetingType'))
    if ($type -and $script:State.meeting -and $type -ne [string](Get-MeetingType $script:State.meeting)) { return $false }
    return $true
}

function Remove-ExpiredScopedMedia {
    # Custom media follows the week cache: when a week's cache is dropped, so are its items.
    param([System.Collections.Generic.HashSet[string]]$KeptWeeks)
    if (-not $script:State -or -not (Test-Property $script:State 'mediaItems')) { return }
    $expired = @($script:State.mediaItems | Where-Object { $_ -and [string]$_.scope -and -not $KeptWeeks.Contains("week-$($_.scope)") })
    if (-not $expired.Count) { return }
    foreach ($item in $expired) { [void](Remove-MediaItemFile -Item $item) }
    $expiredIds = @($expired | ForEach-Object { [string]$_.id })
    $script:State.mediaItems = @($script:State.mediaItems | Where-Object { [string]$_.id -notin $expiredIds })
    $script:State.revision = [int]$script:State.revision + 1
}

function Initialize-MediaState {
    if (-not (Test-Property $script:State 'mediaItems')) { $script:State | Add-Member mediaItems @() }
    $sortOrder = 0
    $script:State.mediaItems = @($script:State.mediaItems | Where-Object { $_ } | ForEach-Object {
        $item = $_
        $extension = [IO.Path]::GetExtension(([string]$item.url).Split('?')[0]).ToLowerInvariant()
        $type = if ((Test-Property $item 'type') -and $item.type -in @('video', 'image')) { [string]$item.type } elseif ($extension -in @('.jpg', '.jpeg', '.png', '.webp', '.gif')) { 'image' } else { 'video' }
        $source = if ((Test-Property $item 'source') -and $item.source -in @('official', 'playlist', 'manual')) { [string]$item.source } else { 'manual' }
        $item | Add-Member type $type -Force
        $item | Add-Member source $source -Force
        $item | Add-Member sortOrder $sortOrder -Force
        foreach ($field in @('scope', 'poster', 'sourceId', 'partId', 'materialId', 'documentId', 'paragraph', 'referenceText', 'description', 'groupTitle', 'collectionTitle', 'meetingType', 'sectionTitle', 'partNumber', 'partTitle', 'publicationTitle', 'bookTitle', 'materialTitle', 'materialKind', 'materialIndex', 'groupId', 'groupOrder', 'caption', 'paragraphId', 'sourcePosition', 'sourceOrder', 'displayOrder', 'occurrence', 'role', 'warning', 'sourceUrl', 'canonicalUrl', 'resolvedAt', 'resolverVersion')) {
            if (-not (Test-Property $item $field)) { $item | Add-Member $field '' -Force }
        }
        if (-not [string]$item.scope) {
            # Items saved before weeks were tracked: take the week from their cache path, else adopt the active one.
            $hint = "$($item.poster) $($item.url)"
            if ($hint -match 'week-(?<year>\d{4})-(?<week>\d{1,2})') {
                $item.scope = ('{0}-{1:00}' -f $Matches['year'], [int]$Matches['week'])
                if (-not [string]$item.meetingType -and $hint -match '/(?<kind>midweek|weekend)/') { $item.meetingType = $Matches['kind'] }
            }
            elseif ($script:State.meeting) {
                $item.scope = Get-MeetingScopeKey
                if (-not [string]$item.meetingType) { $item.meetingType = [string](Get-MeetingType $script:State.meeting) }
            }
        }
        if (-not (Test-Property $item 'available')) { $item | Add-Member available ([bool]$item.url) -Force }
        $sortOrder++
        $item
    })
    if (-not (Test-Property $script:State.settings 'meetingMode')) { $script:State.settings | Add-Member meetingMode 'auto' }
    foreach ($group in @('sectionVisibility', 'sectionLayout', 'sectionHeight')) {
        $value = switch ($group) { 'sectionVisibility' { $true } 'sectionLayout' { '1' } default { 'auto' } }
        if (-not (Test-Property $script:State.settings.$group 'media')) { $script:State.settings.$group | Add-Member media $value }
    }
    if ('media' -notin $script:State.settings.sectionOrder) { $script:State.settings.sectionOrder += 'media' }
    # Old state files may contain null array entries after an empty optional
    # study/media collection. Normalize them before any client renders state.
    if ($script:State.meeting) {
        foreach ($part in @($script:State.meeting.program | Where-Object { $_ })) {
            foreach ($field in @('images', 'media')) {
                if (Test-Property $part $field) { $part | Add-Member $field @($part.$field | Where-Object { $_ }) -Force }
            }
            if ($part.study) {
                foreach ($field in @('images', 'media', 'materials')) {
                    if (Test-Property $part.study $field) {
                        $part.study | Add-Member $field @($part.study.$field | Where-Object { $_ }) -Force
                    }
                }
                foreach ($material in @($part.study.materials | Where-Object { $_ })) {
                    foreach ($field in @('images', 'media')) {
                        if (Test-Property $material $field) { $material | Add-Member $field @($material.$field | Where-Object { $_ }) -Force }
                    }
                }
            }
        }
        if (Test-Property $script:State.meeting 'mediaLibrary') {
            $script:State.meeting.mediaLibrary = @($script:State.meeting.mediaLibrary | Where-Object { $_ })
        }
    }
    Stop-ActiveVideo
    Save-State
}

function Save-OfficialImageToCache {
    param([string]$Url, [string]$SourceId, [object]$Meeting)
    if ([string]::IsNullOrWhiteSpace($Url) -or $Url -match '^/cache/') { return $Url }
    if ($Url -notmatch '^https://') { return $null }
    try {
        $uri = [uri]$Url
        $extension = [IO.Path]::GetExtension($uri.AbsolutePath).ToLowerInvariant()
        if ($extension -notin @('.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg')) { $extension = '.jpg' }
        $safeId = ([string]$SourceId).ToLowerInvariant() -replace '[^a-z0-9._-]+', '-'
        if (-not $safeId) { $safeId = [guid]::NewGuid().ToString('N') }
        if ($safeId.Length -gt 100) { $safeId = $safeId.Substring(0, 100) }
        $year = if ($Meeting.year) { [int]$Meeting.year } else { [int]$script:State.meeting.year }
        $week = if ($Meeting.week) { [int]$Meeting.week } else { [int]$script:State.meeting.week }
        $language = if ($Meeting.language) { [string]$Meeting.language } else { Get-SourceLanguageCode }
        $type = if ((Get-MeetingType $Meeting) -eq 'weekend') { 'weekend' } else { 'midweek' }
        $scope = Get-MeetingCacheScope -Year $year -Week $week -Type $type -Language $language
        return Save-RemoteAsset -Uri $Url -FileName "official-$safeId$extension" -Scope $scope
    }
    catch {
        Add-SourceDiagnostic -Source 'asset' -Route $Url -Field 'image' -Severity 'warning' -Message "Imagem oficial não pôde ser armazenada localmente: $($_.Exception.Message)"
        return $null
    }
}

function Get-MediaObjectUrls {
    param([object]$Object)
    $urls = [System.Collections.Generic.List[string]]::new()
    $seen = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($name in @('path', 'imagePath', 'url', 'src', 'dataSrc', 'data-src', 'largeUrl', 'largeSrc', 'highResolutionUrl')) {
        $value = Get-ObjectPropertyValue -Object $Object -Names @($name)
        foreach ($candidate in @($value)) {
            if ($candidate -is [string] -and $candidate -and $seen.Add([string]$candidate)) { [void]$urls.Add([string]$candidate) }
        }
    }
    foreach ($name in @('srcset', 'data-srcset', 'dataImgSrcset', 'data-img-srcset')) {
        $value = [string](Get-ObjectPropertyValue -Object $Object -Names @($name))
        foreach ($candidate in @($value -split ',')) {
            $url = ([string]$candidate).Trim() -split '\s+' | Select-Object -First 1
            if ($url -and $seen.Add([string]$url)) { [void]$urls.Add([string]$url) }
        }
    }
    return @($urls.ToArray())
}

function Update-MeetingCachedMediaReferences {
    param([object]$Node, [System.Collections.IDictionary]$Replacements)
    if ($null -eq $Node -or -not $Replacements.Count) { return }
    if ($Node -is [array]) {
        foreach ($entry in $Node) { Update-MeetingCachedMediaReferences -Node $entry -Replacements $Replacements }
    }
    elseif ($Node -is [pscustomobject]) {
        foreach ($property in $Node.PSObject.Properties) {
            if ($property.Value -is [string]) {
                if ($property.Name -in @('path','imagePath','coverPath','url','poster','videoPoster') -and $Replacements.Contains($property.Value)) {
                    $property.Value = $Replacements[$property.Value]
                }
            }
            elseif ($property.Value -is [array] -or $property.Value -is [pscustomobject]) {
                Update-MeetingCachedMediaReferences -Node $property.Value -Replacements $Replacements
            }
        }
    }
}

function Get-OfficialMediaLibrary {
    param([object]$Meeting)
    $items = [System.Collections.Generic.List[object]]::new()
    $seen = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    $recoveredPaths = @{}
    $meetingType = Get-MeetingType -Meeting $Meeting
    $publicationTitle = [string](Get-ObjectPropertyValue -Object $Meeting.publication -Names @('title', 'period'))
    $collectionTitle = if ($meetingType -eq 'weekend') { Get-SourceLabel -Name 'watchtowerName' -Fallback 'The Watchtower' } else { $publicationTitle }

    function Add-OfficialMediaItem {
        param(
            [string]$Id, [string]$Title, [string]$Url, [string]$Type, [string]$Poster = '',
            [string]$PartId = '', [string]$MaterialId = '', [string]$DocumentId = '',
            [string]$Role = 'illustration', [string]$SourceUrl = '', [string]$CanonicalUrl = '',
            [int]$SourceOrder = 2147483647, [string]$Warning = '', [string]$Paragraph = '',
            [string]$Description = '', [string]$GroupTitle = '', [string]$ReferenceText = '',
            [object]$Context = $null, [int]$Occurrence = 0, [double]$Duration = 0
        )
        $dedupeValue = if ($CanonicalUrl) { $CanonicalUrl } elseif ($Url) { $Url } else { $Id }
        $dedupeKey = if ($Role -eq 'song') { "song|$Id" } else { "media|$Type|$dedupeValue" }
        if (-not $Id -or -not $seen.Add($dedupeKey)) { return }
        $warning = $Warning
        $localUrl = $Url
        $localPoster = $Poster
        $downloadUrl = if ($CanonicalUrl -match '^https://') { $CanonicalUrl } elseif ($Url -match '^https://') { $Url } else { '' }
        $existingLocalPath = if ($Url -match '^/cache/') { Get-LocalCachePathFromUrl -Url $Url } else { $null }
        $hasLocalFile = $existingLocalPath -and (Test-Path -LiteralPath $existingLocalPath -PathType Leaf)
        if ($Type -eq 'image' -and $downloadUrl -and -not $hasLocalFile) {
            $localUrl = Save-OfficialImageToCache -Url $downloadUrl -SourceId $Id -Meeting $Meeting
            if (-not $localUrl) { $warning = 'Arquivo oficial ausente no cache. Atualize a reunião para baixá-lo novamente.' }
        }
        if ($localPoster -and $localPoster -notmatch '^/cache/') {
            $localPoster = Save-OfficialImageToCache -Url $localPoster -SourceId "$Id-poster" -Meeting $Meeting
        }
        if ($Type -eq 'image' -and $Url -match '^/cache/' -and $localUrl -match '^/cache/' -and $Url -ne $localUrl) {
            $recoveredPaths[$Url] = $localUrl
        }
        if (-not $localUrl -and -not $warning -and -not $downloadUrl -and -not $localPoster) { return }
        $contextValue = if ($Context) { $Context } else { [pscustomobject]@{} }
        $resolvedParagraph = if ($Paragraph) { $Paragraph } else { [string](Get-ObjectPropertyValue -Object $contextValue -Names @('paragraphId', 'paragraph')) }
        $resolvedDescription = if ($Description) { $Description } else { [string](Get-ObjectPropertyValue -Object $contextValue -Names @('description', 'caption')) }
        $resolvedGroupTitle = if ($GroupTitle) { $GroupTitle } else { [string](Get-ObjectPropertyValue -Object $contextValue -Names @('groupTitle')) }
        $resolvedOccurrence = if ($Occurrence -gt 0) { $Occurrence } else { [int](Get-ObjectPropertyValue -Object $contextValue -Names @('occurrence')) }
        $contextSourcePosition = Get-ObjectPropertyValue -Object $contextValue -Names @('sourcePosition', 'sourceOrder')
        if ($null -eq $contextSourcePosition) { $contextSourcePosition = $SourceOrder }
        [void]$items.Add([pscustomobject]@{
            id = "official-$Id"; type = $Type; source = 'official'; url = $localUrl
            poster = if ($localPoster) { $localPoster } elseif ($Type -eq 'image') { $localUrl } else { '' }
            title = $Title; duration = [Math]::Max(0, $Duration); sortOrder = $items.Count; sourceId = $Id; partId = $PartId; materialId = $MaterialId; documentId = $DocumentId; paragraph = $resolvedParagraph
            description = $resolvedDescription; groupTitle = $resolvedGroupTitle; referenceText = $ReferenceText
            collectionTitle = [string](Get-ObjectPropertyValue -Object $contextValue -Names @('collectionTitle'))
            meetingType = [string](Get-ObjectPropertyValue -Object $contextValue -Names @('meetingType'))
            sectionKey = [string](Get-ObjectPropertyValue -Object $contextValue -Names @('sectionKey'))
            sectionTitle = [string](Get-ObjectPropertyValue -Object $contextValue -Names @('sectionTitle'))
            partNumber = [int](Get-ObjectPropertyValue -Object $contextValue -Names @('partNumber'))
            partTitle = [string](Get-ObjectPropertyValue -Object $contextValue -Names @('partTitle'))
            publicationTitle = [string](Get-ObjectPropertyValue -Object $contextValue -Names @('publicationTitle'))
            bookTitle = [string](Get-ObjectPropertyValue -Object $contextValue -Names @('bookTitle'))
            materialTitle = [string](Get-ObjectPropertyValue -Object $contextValue -Names @('materialTitle'))
            materialKind = [string](Get-ObjectPropertyValue -Object $contextValue -Names @('materialKind'))
            materialIndex = [int](Get-ObjectPropertyValue -Object $contextValue -Names @('materialIndex'))
            groupId = [string](Get-ObjectPropertyValue -Object $contextValue -Names @('groupId'))
            groupOrder = [int](Get-ObjectPropertyValue -Object $contextValue -Names @('groupOrder'))
            caption = [string](Get-ObjectPropertyValue -Object $contextValue -Names @('caption'))
            paragraphId = $resolvedParagraph; sourcePosition = [int]$contextSourcePosition; displayOrder = $items.Count; occurrence = $resolvedOccurrence
            role = $Role; editorialOrder = $SourceOrder; sourceOrder = $SourceOrder; available = [bool]$localUrl -or ($Type -eq 'video' -and [bool]$Url); warning = $warning; sourceUrl = $SourceUrl; canonicalUrl = if ($CanonicalUrl) { $CanonicalUrl } elseif ($Url -and $Url -notmatch '^/cache/') { $Url } else { '' }
            resolvedAt = if ($Meeting.fetchedAt) { [string]$Meeting.fetchedAt } else { '' }
            resolverVersion = if ($script:JwSourceRegistry) { [string]$script:JwSourceRegistry.resolverVersion } else { '' }
        })
    }

    foreach ($part in @($Meeting.program)) {
        if (-not $part) { continue }
        $partId = [string]$part.id
        $title = [string]$part.title
        $study = if (Test-Property -Object $part -Name 'study') { $part.study } else { $null }
        $documentId = if ($study -and $study.documentId) { [string]$study.documentId } else { '' }
        $sourceUrl = if ($study -and $study.sourceUrl) { [string]$study.sourceUrl } else { [string]$Meeting.sourceUrl }
        $partMedia = @($part.media)
        $hasStudyMaterials = $study -and (Test-Property -Object $study -Name 'materials') -and @($study.materials).Count
        $studyMediaKeys = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
        $partBaseOrder = Get-ObjectPropertyValue -Object $part -Names @('editorialOrder', 'sourceOrder')
        if ($null -eq $partBaseOrder) { $partBaseOrder = ([int]$part.number * 100000) }
        $partContext = [pscustomobject]@{
            collectionTitle = $collectionTitle; meetingType = $meetingType; sectionKey = [string]$part.sectionKey; sectionTitle = [string]$part.section
            partNumber = [int]$part.number; partTitle = $title; publicationTitle = $publicationTitle
        }

        if ($hasStudyMaterials) {
            $materialIndex = 0
            foreach ($material in @($study.materials)) {
                if (-not $material) { continue }
                $materialIndex++
                $materialId = "${partId}-material-$materialIndex"
                $materialTitle = @([string]$material.book, [string]$material.chapter, [string]$material.subject, [string]$material.title | Where-Object { $_ }) -join ' - '
                if (-not $materialTitle) { $materialTitle = $title }
                $materialKind = if ([string]$material.subject -match '(?i)hist|story') { 'story' } elseif ([string]$material.chapter) { 'chapter' } elseif ([string]$material.title) { 'article' } else { 'material' }
                $materialContext = [pscustomobject]@{
                    collectionTitle = $collectionTitle; meetingType = $meetingType; sectionKey = [string]$part.sectionKey; sectionTitle = [string]$part.section
                    partNumber = [int]$part.number; partTitle = $title; publicationTitle = $publicationTitle
                    bookTitle = [string]$material.book; materialTitle = $materialTitle; materialKind = $materialKind
                    materialIndex = $materialIndex; groupId = $materialId; groupTitle = $materialTitle; groupOrder = $materialIndex
                }
                $materialUrl = if ($material.sourceUrl) { [string]$material.sourceUrl } else { $sourceUrl }
                $materialImages = @($material.images)
                if (-not $materialImages.Count -and $material.imagePath) { $materialImages = @([pscustomobject]@{ imagePath = [string]$material.imagePath; sourceUrl = $materialUrl }) }
                $imageIndex = 0
                foreach ($materialImage in $materialImages) {
                    $imageIndex++
                    $imageUrls = @(Get-MediaObjectUrls -Object $materialImage)
                    foreach ($imageUrl in $imageUrls) {
                        $canonical = [string](Get-ObjectPropertyValue -Object $materialImage -Names @('canonicalUrl'))
                        [void]$studyMediaKeys.Add($imageUrl)
                        if ($canonical) { [void]$studyMediaKeys.Add($canonical) }
                        $imageTitle = [string](Get-ObjectPropertyValue -Object $materialImage -Names @('title', 'caption', 'description'))
                        $imageDescription = [string](Get-ObjectPropertyValue -Object $materialImage -Names @('description', 'caption', 'alt'))
                        $imageOrder = [int]$partBaseOrder + (($materialIndex - 1) * 10000) + $imageIndex
                        Add-OfficialMediaItem -Id ("{0}:image:{1}" -f $materialId, $imageIndex) -Title $(if ($imageTitle) { $imageTitle } else { $materialTitle }) -Url $imageUrl -Type 'image' -PartId $partId -MaterialId $materialId -DocumentId ([string]$material.documentId) -Role 'study-image' -SourceUrl $materialUrl -CanonicalUrl $canonical -SourceOrder ([int]$imageOrder) -Paragraph ([string](Get-ObjectPropertyValue -Object $materialImage -Names @('paragraph', 'dataPid'))) -Description $imageDescription -GroupTitle $materialTitle -ReferenceText ([string](Get-ObjectPropertyValue -Object $materialImage -Names @('referenceText', 'reference'))) -Context $materialContext -Occurrence $imageIndex
                        break
                    }
                }
                $materialMedia = @($material.media)
                $materialVideoIndex = 0
                foreach ($materialItem in $materialMedia) {
                    if (-not $materialItem -or [string]$materialItem.type -ne 'video') { continue }
                    $materialVideoIndex++
                    $videoTitle = [string](Get-ObjectPropertyValue -Object $materialItem -Names @('title', 'description'))
                    if (-not $videoTitle) { $videoTitle = $materialTitle }
                    if ($materialItem.url) { [void]$studyMediaKeys.Add([string]$materialItem.url) }
                    if ($materialItem.canonicalUrl) { [void]$studyMediaKeys.Add([string]$materialItem.canonicalUrl) }
                    $videoOrder = [int]$partBaseOrder + (($materialIndex - 1) * 10000) + 5000 + $materialVideoIndex
                    Add-OfficialMediaItem -Id ("{0}:video:{1}" -f $materialId, $materialVideoIndex) -Title $videoTitle -Url ([string]$materialItem.url) -Type 'video' -Poster ([string]$materialItem.poster) -PartId $partId -MaterialId $materialId -DocumentId ([string]$material.documentId) -Role 'study-video' -SourceUrl $materialUrl -CanonicalUrl ([string]$materialItem.canonicalUrl) -SourceOrder ([int]$videoOrder) -Paragraph ([string](Get-ObjectPropertyValue -Object $materialItem -Names @('paragraph', 'dataPid'))) -Description ([string](Get-ObjectPropertyValue -Object $materialItem -Names @('description', 'caption'))) -GroupTitle $materialTitle -ReferenceText ([string](Get-ObjectPropertyValue -Object $materialItem -Names @('referenceText', 'reference'))) -Context $materialContext -Occurrence $materialVideoIndex
                }
                if ($material.videoUrl -and -not $materialVideoIndex) {
                    Add-OfficialMediaItem -Id ("{0}:video" -f $materialId) -Title $materialTitle -Url ([string]$material.videoUrl) -Type 'video' -Poster ([string]$material.videoPoster) -PartId $partId -MaterialId $materialId -DocumentId ([string]$material.documentId) -Role 'study-video' -SourceUrl $materialUrl -SourceOrder ([int]$partBaseOrder + (($materialIndex - 1) * 10000) + 5000) -GroupTitle $materialTitle -Context $materialContext -Occurrence 1
                }
            }
            $partMedia = @($partMedia | Where-Object { [string]$_.role -notmatch '^study-' })
        }

        if ($partId -match '(?i)(?:weekend-.*-study|weekend-study)$' -and @($Meeting.watchtower.media | Where-Object { $_ }).Count) { $partMedia = @() }
        $mediaIndex = 0
        foreach ($partItem in $partMedia) {
            if (-not $partItem) { continue }
            $mediaIndex++
            $candidateType = if ([string]$partItem.type -in @('image', 'video')) { [string]$partItem.type } elseif ([string]$partItem.kind -eq 'video') { 'video' } else { 'image' }
            $candidateUrls = @(Get-MediaObjectUrls -Object $partItem)
            if (-not $candidateUrls.Count -and $candidateType -eq 'video') { $candidateUrls = @([string]$partItem.videoUrl) | Where-Object { $_ } }
            foreach ($candidateUrl in $candidateUrls) {
                $canonical = [string](Get-ObjectPropertyValue -Object $partItem -Names @('canonicalUrl'))
                if ($hasStudyMaterials -and ($studyMediaKeys.Contains($candidateUrl) -or ($canonical -and $studyMediaKeys.Contains($canonical)))) { break }
                $itemId = "${partId}:media:$mediaIndex"
                $sourceOrder = Get-ObjectPropertyValue -Object $partItem -Names @('sourceOrder', 'order')
                if ($null -eq $sourceOrder) { $sourceOrder = 2147483647 }
                $candidateRole = if ($candidateType -eq 'video') { 'video' } else { 'illustration' }
                $candidateTitle = [string](Get-ObjectPropertyValue -Object $partItem -Names @('title', 'description'))
                if (-not $candidateTitle) { $candidateTitle = $title }
                Add-OfficialMediaItem -Id $itemId -Title $candidateTitle -Url $candidateUrl -Type $candidateType -Poster ([string](Get-ObjectPropertyValue -Object $partItem -Names @('poster', 'videoPoster', 'posterUrl'))) -PartId $partId -DocumentId $documentId -Role $candidateRole -SourceUrl ([string](Get-ObjectPropertyValue -Object $partItem -Names @('sourceUrl', 'source'))) -CanonicalUrl $canonical -SourceOrder ([int]$sourceOrder) -Paragraph ([string](Get-ObjectPropertyValue -Object $partItem -Names @('paragraph', 'dataPid'))) -Description ([string](Get-ObjectPropertyValue -Object $partItem -Names @('description', 'alt'))) -GroupTitle ([string](Get-ObjectPropertyValue -Object $partItem -Names @('groupTitle', 'collectionTitle'))) -ReferenceText ([string](Get-ObjectPropertyValue -Object $partItem -Names @('referenceText', 'reference'))) -Context $partContext -Occurrence $mediaIndex
                break
            }
        }
        $watchtowerImageCount = if ($Meeting.watchtower) { @($Meeting.watchtower.images | Where-Object { $_ }).Count } else { 0 }
        $hasWatchtowerImages = $watchtowerImageCount -gt 0
        if (-not $mediaIndex -and -not $hasStudyMaterials -and -not ($partId -match 'study$' -and $hasWatchtowerImages)) {
            $fallbackImage = if ($study -and $study.imagePath) { [string]$study.imagePath } else { [string]$part.imagePath }
            if ($fallbackImage) { Add-OfficialMediaItem -Id ("${partId}:image") -Title $title -Url $fallbackImage -Type 'image' -PartId $partId -DocumentId $documentId -Role 'illustration' -SourceUrl $sourceUrl -Context $partContext -Occurrence 1 }
        }
    }
    $songRecords = @($Meeting.openingSong) + @($Meeting.songs) + @($Meeting.watchtower.songs)
    $songIndex = 0
    foreach ($song in $songRecords) {
        if (-not $song) { continue }
        $songIndex++
        $songNumber = ''
        $songTitle = ''
        $songUrl = ''
        $songPoster = ''
        $songSource = ''
        $songOrder = 2147483647
        $songOccurrence = $songIndex
        if ($song -is [string]) {
            $songMatch = [regex]::Match([string]$song, '(?i)C(?:Â|A)?NTICO\s*(?<number>\d+)(?:\s+(?<title>.*))?')
            if (-not $songMatch.Success) { continue }
            $songNumber = $songMatch.Groups['number'].Value
            $songTitle = $songMatch.Groups['title'].Value.Trim()
        }
        else {
            $songNumber = [string](Get-ObjectPropertyValue -Object $song -Names @('number', 'Number', 'track', 'Track'))
            $songTitle = [string](Get-ObjectPropertyValue -Object $song -Names @('title', 'Title', 'label', 'Label'))
            $songUrl = [string](Get-ObjectPropertyValue -Object $song -Names @('videoUrl', 'VideoUrl', 'url', 'Url'))
            $songPoster = [string](Get-ObjectPropertyValue -Object $song -Names @('videoPoster', 'PosterUrl', 'poster'))
            $songSource = [string](Get-ObjectPropertyValue -Object $song -Names @('sourceUrl', 'SourceUrl'))
            $songOrderValue = Get-ObjectPropertyValue -Object $song -Names @('sourceOrder', 'order')
            if ($songOrderValue -ne $null) { $songOrder = [int]$songOrderValue }
            $occurrenceValue = Get-ObjectPropertyValue -Object $song -Names @('occurrence', 'Occurrence')
            if ($occurrenceValue -ne $null) { $songOccurrence = [int]$occurrenceValue }
        }
        if (-not $songNumber) { continue }
        if (-not $songTitle) { $songTitle = "Cântico $songNumber" }
        if (-not $songUrl) { continue }
        if ($songOrder -eq 2147483647) {
            # Missing source positions are rare on legacy pages. Keep their
            # occurrence order deterministic without changing positioned songs.
            $songOrder = 2100000000 + $songOccurrence
        }
        $songContext = [pscustomobject]@{
            collectionTitle = $collectionTitle; meetingType = $meetingType; publicationTitle = $publicationTitle
            groupId = 'songs'; groupTitle = 'Cânticos'; groupOrder = $songOccurrence; occurrence = $songOccurrence
            sourcePosition = $songOrder; displayOrder = $songOrder
        }
        Add-OfficialMediaItem -Id ('song:{0}:{1}' -f $songOccurrence, $songNumber) -Title $songTitle -Url $songUrl -Type 'video' -Poster $songPoster -PartId 'songs' -Role 'song' -SourceUrl $songSource -SourceOrder $songOrder -GroupTitle 'Cânticos' -Context $songContext -Occurrence $songOccurrence -Duration ([double](Get-ObjectPropertyValue -Object $song -Names @('duration', 'Duration')))
    }
    if ($Meeting.watchtower) {
        $watchtower = $Meeting.watchtower
        $watchtowerMedia = @($watchtower.media | Where-Object { $_ })
        if ($watchtowerMedia.Count) {
            $watchtowerIndex = 0
            foreach ($watchtowerItem in $watchtowerMedia) {
                $watchtowerIndex++
                $watchtowerType = if ([string]$watchtowerItem.type -in @('image', 'video')) { [string]$watchtowerItem.type } else { 'image' }
                $watchtowerUrl = [string](Get-ObjectPropertyValue -Object $watchtowerItem -Names @('url', 'path', 'imagePath', 'videoUrl'))
                if (-not $watchtowerUrl) { continue }
                $watchtowerRole = if ($watchtowerType -eq 'video') { 'watchtower-video' } else { 'watchtower-article' }
                $watchtowerTitle = [string](Get-ObjectPropertyValue -Object $watchtowerItem -Names @('title', 'description'))
                if (-not $watchtowerTitle) { $watchtowerTitle = [string]$watchtower.title }
                $watchtowerOrder = Get-ObjectPropertyValue -Object $watchtowerItem -Names @('sourceOrder', 'editorialOrder', 'order')
                if ($null -eq $watchtowerOrder) { $watchtowerOrder = 100000 + $watchtowerIndex }
                $watchtowerContext = [pscustomobject]@{
                    collectionTitle = $collectionTitle; meetingType = $meetingType; sectionTitle = (Get-SourceLabel -Name 'watchtowerStudy' -Fallback 'WATCHTOWER STUDY')
                    partNumber = 2; partTitle = [string]$watchtower.title; publicationTitle = $publicationTitle
                    bookTitle = (Get-SourceLabel -Name 'watchtowerName' -Fallback 'The Watchtower'); materialTitle = [string]$watchtower.title
                    materialKind = 'article'; materialIndex = 1; groupId = 'watchtower-article'; groupTitle = [string](Get-ObjectPropertyValue -Object $watchtowerItem -Names @('groupTitle', 'collectionTitle')); groupOrder = $watchtowerIndex
                }
                Add-OfficialMediaItem -Id ('watchtower:article:{0}:{1}' -f $watchtowerType, $watchtowerIndex) -Title $watchtowerTitle -Url $watchtowerUrl -Type $watchtowerType -Poster ([string](Get-ObjectPropertyValue -Object $watchtowerItem -Names @('poster', 'videoPoster'))) -PartId 'weekend-study' -DocumentId ([string]$watchtower.docId) -Role $watchtowerRole -SourceUrl ([string](Get-ObjectPropertyValue -Object $watchtowerItem -Names @('sourceUrl', 'source'))) -CanonicalUrl ([string](Get-ObjectPropertyValue -Object $watchtowerItem -Names @('canonicalUrl'))) -SourceOrder ([int]$watchtowerOrder) -Paragraph ([string](Get-ObjectPropertyValue -Object $watchtowerItem -Names @('paragraph', 'dataPid'))) -Description ([string](Get-ObjectPropertyValue -Object $watchtowerItem -Names @('description', 'caption'))) -GroupTitle ([string](Get-ObjectPropertyValue -Object $watchtowerItem -Names @('groupTitle', 'collectionTitle'))) -ReferenceText ([string](Get-ObjectPropertyValue -Object $watchtowerItem -Names @('referenceText', 'reference'))) -Context $watchtowerContext -Occurrence $watchtowerIndex
            }
        }
        else {
            $watchtowerImages = @($watchtower.images)
            if (-not $watchtowerImages.Count -and $watchtower.imagePath) {
                $watchtowerImages = @([pscustomobject]@{ path = [string]$watchtower.imagePath; sourceUrl = [string]$watchtower.sourceUrl; role = 'watchtower-article' })
            }
            $imageIndex = 0
            foreach ($editorialImage in $watchtowerImages) {
                $imageIndex++
                $imagePath = [string](Get-ObjectPropertyValue -Object $editorialImage -Names @('path', 'imagePath', 'url'))
                $imageSource = [string](Get-ObjectPropertyValue -Object $editorialImage -Names @('sourceUrl', 'source'))
                $watchtowerContext = [pscustomobject]@{ collectionTitle = $collectionTitle; meetingType = $meetingType; sectionTitle = (Get-SourceLabel -Name 'watchtowerStudy' -Fallback 'WATCHTOWER STUDY'); partNumber = 2; partTitle = [string]$watchtower.title; publicationTitle = $publicationTitle; bookTitle = (Get-SourceLabel -Name 'watchtowerName' -Fallback 'The Watchtower'); materialTitle = [string]$watchtower.title; materialKind = 'article'; materialIndex = 1; groupId = 'watchtower-article'; groupTitle = [string]$watchtower.title; groupOrder = $imageIndex }
                Add-OfficialMediaItem -Id ('watchtower:article:image:{0}' -f $imageIndex) -Title ([string]$watchtower.title) -Url $imagePath -Type 'image' -PartId 'weekend-study' -DocumentId ([string]$watchtower.docId) -Role 'watchtower-article' -SourceUrl $imageSource -CanonicalUrl $imageSource -SourceOrder $imageIndex -Context $watchtowerContext -Occurrence $imageIndex
            }
        }
        $firstArticlePath = [string](@($watchtower.images | Select-Object -First 1 | ForEach-Object { Get-ObjectPropertyValue -Object $_ -Names @('path', 'imagePath', 'url') }))
        if (-not $firstArticlePath) { $firstArticlePath = [string](@($watchtowerMedia | Where-Object { $_.type -eq 'image' } | Select-Object -First 1 | ForEach-Object { [string]$_.url })) }
        if ($watchtower.coverPath -and [string]$watchtower.coverPath -ne $firstArticlePath) {
            $coverContext = [pscustomobject]@{ collectionTitle = $collectionTitle; meetingType = $meetingType; sectionTitle = (Get-SourceLabel -Name 'watchtowerStudy' -Fallback 'WATCHTOWER STUDY'); partNumber = 2; partTitle = [string]$watchtower.title; publicationTitle = $publicationTitle; bookTitle = (Get-SourceLabel -Name 'watchtowerName' -Fallback 'The Watchtower'); materialTitle = 'Edição de estudo'; materialKind = 'issue'; materialIndex = 1; groupId = 'watchtower-cover'; groupTitle = 'Edição de estudo'; groupOrder = 1; sourcePosition = 2147483646 }
            Add-OfficialMediaItem -Id 'watchtower:cover:image' -Title 'Capa de A Sentinela' -Url ([string]$watchtower.coverPath) -Type 'image' -PartId 'weekend-study' -DocumentId ([string]$watchtower.docId) -Role 'watchtower-cover' -SourceUrl ([string]$watchtower.issueUrl) -SourceOrder 2147483646 -Context $coverContext -Occurrence 1
        }
    }
    $orderedItems = @($items | Sort-Object @{ Expression = { [int](Get-ObjectPropertyValue -Object $_ -Names @('editorialOrder')) } }, @{ Expression = { [int]$_.sortOrder } })
    for ($index = 0; $index -lt $orderedItems.Count; $index++) {
        $orderedItems[$index].sortOrder = $index
        $orderedItems[$index].displayOrder = $index
    }
    # A recovered file must also repair program/study references, not only the library.
    Update-MeetingCachedMediaReferences -Node $Meeting -Replacements $recoveredPaths
    return @($orderedItems)
}

function Get-LocalCachePathFromUrl {
    param([string]$Url)
    if ([string]::IsNullOrWhiteSpace($Url) -or $Url -notmatch '^/cache/[A-Za-z0-9._/-]+$') { return $null }
    $root = [IO.Path]::GetFullPath($script:CacheRoot)
    $target = [IO.Path]::GetFullPath((Join-Path $root $Url.Substring(7)))
    if (-not $target.StartsWith($root + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { return $null }
    return $target
}

function Test-MediaItemAvailable {
    param([object]$Item)
    $localPath = Get-LocalCachePathFromUrl -Url ([string]$Item.url)
    if ($localPath) { return Test-Path -LiteralPath $localPath -PathType Leaf }
    return [bool](Test-MediaUrl -Url ([string]$Item.url))
}

function Save-RemoteImageToExternalCache {
    param([string]$Url)
    if ($Url -match '^/cache/') { return $Url }
    if ($Url -notmatch '^https://') { throw 'A URL da imagem deve usar HTTPS.' }
    if (-not (Test-SourceUrlAllowed -Url $Url -Source 'remote')) { throw 'O domínio da imagem não é permitido.' }
    $folder, $scope = Get-ExternalMediaLocation
    $temporary = Join-Path $folder ('.download-' + [guid]::NewGuid().ToString('N'))
    try {
        Invoke-WebRequest -UseBasicParsing -Uri $Url -Headers @{ 'User-Agent' = $script:UserAgent; Accept = 'image/*' } -MaximumRedirection 5 -TimeoutSec 35 -OutFile $temporary | Out-Null
        $kind = Get-FileSignatureKind -Path $temporary
        if ($kind -ne 'image' -or -not (Test-FilePayload -Path $temporary -ExpectedKind 'image' -MaximumBytes 134217728)) { throw 'A assinatura do arquivo não corresponde a uma imagem.' }
        $extension = Get-FileSignatureExtension -Path $temporary
        if (-not $extension) { $extension = '.jpg' }
        $name = [guid]::NewGuid().ToString('N') + $extension
        Move-Item -LiteralPath $temporary -Destination (Join-Path $folder $name) -Force
        return Get-ExternalCacheUrl -Scope $scope -FileName $name
    }
    finally { Remove-Item -LiteralPath $temporary -Force -ErrorAction SilentlyContinue }
}

function Find-MediaItemByReference {
    param([object]$Incoming)
    $id = [string]$Incoming.id
    $sourceId = [string]$Incoming.sourceId
    $items = @($script:State.mediaItems) + @($script:State.meeting.mediaLibrary)
    $match = @($items | Where-Object { $_ -and (($id -and [string]$_.id -eq $id) -or ($sourceId -and [string]$_.sourceId -eq $sourceId)) } | Select-Object -First 1)[0]
    return $match
}

function Remove-MediaItemFile {
    param([object]$Item)
    if (-not $Item -or [string]$Item.source -eq 'official') { return $false }
    $path = Get-LocalCachePathFromUrl -Url ([string]$Item.url)
    if (-not $path -or $path -notmatch '(?i)[\\/]cache[\\/]external[\\/]') { return $false }
    if (Test-Path -LiteralPath $path -PathType Leaf) {
        Remove-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue
        return $true
    }
    return $false
}

function Get-ExternalMediaSignature {
    $entries = @(Get-ChildItem -LiteralPath $script:CacheExternalRoot -File -Recurse -ErrorAction SilentlyContinue |
        Sort-Object FullName |
        ForEach-Object { '{0}|{1}|{2}' -f $_.FullName, $_.Length, $_.LastWriteTimeUtc.Ticks })
    return [string]::Join(';', $entries)
}

function Reconcile-MediaLibrary {
    param([switch]$Force, [switch]$ExternalOnly)
    if (-not $Force -and ((Get-Date) - $script:LastMediaReconcile).TotalMilliseconds -lt 1000) {
        $existingWarnings = @(@($script:State.mediaItems) + @($script:State.meeting.mediaLibrary) | Where-Object { $_ -and $_.warning } | ForEach-Object { [string]$_.warning } | Select-Object -Unique)
        return [pscustomobject]@{ changed = $false; removedIds = @(); warnings = $existingWarnings; diagnostic = ''; state = $script:State }
    }
    $script:LastMediaReconcile = Get-Date
    $removedIds = [System.Collections.Generic.List[string]]::new()
    $changed = $false
    $custom = [System.Collections.Generic.List[object]]::new()
    foreach ($item in @($script:State.mediaItems)) {
        if (-not $item) { continue }
        if (-not (Test-MediaItemAvailable -Item $item)) {
            [void]$removedIds.Add([string]$item.id)
            $changed = $true
            continue
        }
        # A poster whose cached file vanished would render as a broken thumbnail.
        if ((Test-Property -Object $item -Name 'poster') -and [string]$item.poster -match '^/cache/') {
            $posterFile = Get-LocalCachePathFromUrl -Url ([string]$item.poster)
            if (-not $posterFile -or -not (Test-Path -LiteralPath $posterFile -PathType Leaf)) {
                $item.poster = ''
                $changed = $true
            }
        }
        [void]$custom.Add($item)
    }
    if ($changed) { $script:State.mediaItems = @($custom.ToArray()) }

    if (-not $ExternalOnly -and $script:State.meeting) {
        $before = ($script:State.meeting.mediaLibrary | ConvertTo-Json -Depth 20 -Compress)
        [void](Update-OfficialMediaLibrary -Meeting $script:State.meeting)
        foreach ($item in @($script:State.meeting.mediaLibrary)) {
            $available = Test-MediaItemAvailable -Item $item
            $item.available = $available
            $item.warning = if ($available) { '' } else { 'Arquivo oficial ausente no cache. Atualize a reunião para baixá-lo novamente.' }
        }
        $after = ($script:State.meeting.mediaLibrary | ConvertTo-Json -Depth 20 -Compress)
        if ($before -ne $after) { $changed = $true }
    }
    if ($changed) {
        $script:State.revision = [int]$script:State.revision + 1
        Save-State -Action 'Reconciliação da biblioteca de mídia'
    }
    $warnings = @(@($script:State.mediaItems) + @($script:State.meeting.mediaLibrary) | Where-Object { $_ -and $_.warning } | ForEach-Object { [string]$_.warning } | Select-Object -Unique)
    return [pscustomobject]@{ changed = $changed; removedIds = @($removedIds.ToArray()); warnings = $warnings; diagnostic = if ($warnings.Count) { 'Há mídias oficiais indisponíveis no cache; atualize a reunião para tentar novamente.' } else { '' }; state = $script:State }
}

function Normalize-ExternalMediaPaths {
    $changed = $false
    foreach ($item in @($script:State.mediaItems)) {
        if (-not $item) { continue }
        foreach ($property in @('url', 'poster')) {
            $value = [string](Get-ObjectPropertyValue -Object $item -Names @($property))
            $match = [regex]::Match($value, '^/cache/external/week-(?<language>[a-z0-9-]+)-(?<year>\d{4})-(?<week>\d{1,2})/(?<rest>[A-Za-z0-9._/-]+)$', [Text.RegularExpressions.RegexOptions]::IgnoreCase)
            if (-not $match.Success) { continue }
            $rest = $match.Groups['rest'].Value
            $parts = @($rest -split '/' | Where-Object { $_ })
            $type = if ($parts.Count -and $parts[0].ToLowerInvariant() -in @('midweek', 'weekend')) { $parts[0].ToLowerInvariant() } else { 'midweek' }
            $subPath = if ($parts.Count -and $parts[0].ToLowerInvariant() -in @('midweek', 'weekend')) { @($parts | Select-Object -Skip 1) -join '/' } else { $rest }
            if (-not $subPath) { continue }
            $candidate = "/cache/external/week-{0}-{1:00}/{2}/{3}/{4}" -f $match.Groups['year'].Value, [int]$match.Groups['week'].Value, $match.Groups['language'].Value.ToLowerInvariant(), $type, $subPath
            $localPath = Get-LocalCachePathFromUrl -Url $candidate
            if ($localPath -and (Test-Path -LiteralPath $localPath -PathType Leaf)) {
                $item.$property = $candidate
                $changed = $true
            }
        }
    }
    if ($changed) {
        $script:State.revision = [int]$script:State.revision + 1
        Save-State -Action 'Caminhos de mídia reorganizados'
    }
    return $changed
}

function Update-OfficialMediaLibrary {
    param([object]$Meeting)
    if ($null -eq $Meeting) { return @() }

    # This cache is derived only from the current meeting. Manual and playlist
    # items live in state.mediaItems, so rebuilding cannot overwrite them.
    $library = @(Get-OfficialMediaLibrary -Meeting $Meeting)
    $Meeting | Add-Member -NotePropertyName mediaLibrary -NotePropertyValue $library -Force
    return $library
}

function Restore-OfficialMediaItem {
    param([string]$SourceId)
    if (-not $script:State.meeting) { throw 'Nenhuma reunião está carregada.' }
    $item = @($script:State.meeting.mediaLibrary | Where-Object { $_ -and [string]$_.sourceId -eq $SourceId } | Select-Object -First 1)[0]
    if (-not $item) { throw 'A mídia oficial selecionada não existe mais na reunião atual.' }
    $canonicalUrl = [string]$item.canonicalUrl
    if ([string]$item.type -eq 'image' -and $canonicalUrl -match '^https://') {
        $localUrl = Save-OfficialImageToCache -Url $canonicalUrl -SourceId $SourceId -Meeting $script:State.meeting
        if ($localUrl) {
            $item.url = $localUrl
            $item.poster = $localUrl
            $item.available = $true
            $item.warning = ''
        }
    }
    elseif ([string]$item.type -eq 'video' -and $canonicalUrl -match '^https://') {
        $item.url = $canonicalUrl
        $item.available = $true
        $item.warning = ''
    }
    if (-not $item.available) {
        $restoreError = if ([string]$item.warning) { [string]$item.warning } else { 'A mídia oficial não pôde ser recuperada.' }
        throw $restoreError
    }
    $script:State.revision = [int]$script:State.revision + 1
    Save-State -Action 'Mídia oficial recuperada'
    return [pscustomobject]@{ changed = $true; state = $script:State; restoredId = [string]$item.id }
}

function Stop-ActiveVideo {
    # Tell the timeline how far the video got before its state is wiped.
    if (Get-Command Close-SongTimelineMedia -ErrorAction SilentlyContinue) {
        [void](Close-SongTimelineMedia -Video $script:State.overlay.video)
    }
    $volume = if ($script:State.overlay.video) { $script:State.overlay.video.volume } else { 100 }
    $script:State.overlay.video = [pscustomobject]@{
        url=''; title=''; description=''; poster=''; duration=0; currentTime=0; playing=$false; mediaType='video'; sourceId=''; volume=$volume
        sessionId=''; commandRevision=0; status='idle'; desiredPlaying=$false; observedStatus='idle'; error=''; showTitle=$false; sectionKey='neutral'; partId=''
    }
    if ($script:State.overlay.mode -in @('video', 'image')) { $script:State.overlay.visible = $false }
}

function Test-MediaUrl {
    param([string]$Url)
    if ($Url -match '^/cache/[A-Za-z0-9._/-]+$') {
        $root = [IO.Path]::GetFullPath($script:CacheRoot) + [IO.Path]::DirectorySeparatorChar
        $target = [IO.Path]::GetFullPath((Join-Path $script:CacheRoot $Url.Substring(7)))
        return $target.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $target -PathType Leaf)
    }
    $parsed = $null
    return [uri]::TryCreate($Url, [UriKind]::Absolute, [ref]$parsed) -and $parsed.Scheme -eq 'https'
}

function Update-MediaLibrary {
    param([object]$Incoming)
    $id = [string]$Incoming.id
    $items = @($script:State.mediaItems)
    $removedIds = [System.Collections.Generic.List[string]]::new()
    if ($Incoming.action -eq 'delete') {
        foreach ($item in @($items | Where-Object { $_.id -eq $id })) {
            [void]$removedIds.Add([string]$item.id)
            [void](Remove-MediaItemFile -Item $item)
        }
        $script:State.mediaItems = @($items | Where-Object { $_.id -ne $id })
    } elseif ($Incoming.action -eq 'deleteMany') {
        $ids = @($Incoming.ids | ForEach-Object { [string]$_ } | Where-Object { $_ })
        foreach ($item in @($items | Where-Object { $_.id -in $ids })) {
            [void]$removedIds.Add([string]$item.id)
            [void](Remove-MediaItemFile -Item $item)
        }
        $script:State.mediaItems = @($items | Where-Object { $_.id -notin $ids })
    } elseif ($Incoming.action -eq 'reconcile') {
        return Reconcile-MediaLibrary -Force
    } elseif ($Incoming.action -eq 'restoreOfficial') {
        return Restore-OfficialMediaItem -SourceId ([string]$Incoming.sourceId)
    } elseif ($Incoming.action -eq 'save') {
        $type = if ($Incoming.type -in @('video', 'image')) { [string]$Incoming.type } else { 'video' }
        $url = [string]$Incoming.url
        $poster = [string]$Incoming.poster
        if ($type -eq 'image' -and $url -match '^https://') { $url = Save-RemoteImageToExternalCache -Url $url }
        if ($poster -match '^https://') { $poster = Save-RemoteImageToExternalCache -Url $poster }
        if (-not (Test-MediaUrl $url)) { throw 'Informe um link HTTPS válido ou envie um arquivo de mídia.' }
        if ($poster -and -not (Test-MediaUrl $poster)) { throw 'O link da miniatura é inválido.' }
        if (-not $id) { $id = 'media-' + [guid]::NewGuid().ToString('N') }
        if ($id -notmatch '^[A-Za-z0-9_-]+$') { throw 'Identificador de mídia inválido.' }
        $source = if ($Incoming.source -in @('official', 'playlist', 'manual')) { [string]$Incoming.source } else { 'manual' }
        $sortOrder = if ($null -ne $Incoming.sortOrder) { [Math]::Max(0, [int]$Incoming.sortOrder) } else { $items.Count }
        $item = [pscustomobject]@{
            id=$id; type=$type; source=$source; title=([string]$Incoming.title).Trim(); url=$url; poster=$poster
            sourceId=[string]$Incoming.sourceId; sortOrder=$sortOrder; sourceOrder=([int]$Incoming.sourceOrder); partId=[string]$Incoming.partId; materialId=[string]$Incoming.materialId; documentId=[string]$Incoming.documentId
            paragraph=[string]$Incoming.paragraph; referenceText=[string]$Incoming.referenceText; description=[string]$Incoming.description; groupTitle=[string]$Incoming.groupTitle
            collectionTitle=[string]$Incoming.collectionTitle; meetingType=[string]$Incoming.meetingType; sectionTitle=[string]$Incoming.sectionTitle; partNumber=([int]$Incoming.partNumber); partTitle=[string]$Incoming.partTitle; publicationTitle=[string]$Incoming.publicationTitle; bookTitle=[string]$Incoming.bookTitle; materialTitle=[string]$Incoming.materialTitle; materialKind=[string]$Incoming.materialKind; materialIndex=([int]$Incoming.materialIndex); groupId=[string]$Incoming.groupId; groupOrder=([int]$Incoming.groupOrder); caption=[string]$Incoming.caption; paragraphId=[string]$Incoming.paragraphId; sourcePosition=([int]$Incoming.sourcePosition); displayOrder=([int]$Incoming.displayOrder); occurrence=([int]$Incoming.occurrence)
            role=[string]$Incoming.role; available=$true; warning=[string]$Incoming.warning
            sourceUrl=[string]$Incoming.sourceUrl; canonicalUrl=[string]$Incoming.canonicalUrl; resolvedAt=[string]$Incoming.resolvedAt; resolverVersion=[string]$Incoming.resolverVersion
        }
        $index = [array]::FindIndex($items, [Predicate[object]]{param($entry) $entry.id -eq $id})
        # A new item belongs to the week it is added to; editing keeps the original week.
        $item | Add-Member scope (Get-MeetingScopeKey) -Force
        if (-not [string]$item.meetingType -and $script:State.meeting) { $item.meetingType = [string](Get-MeetingType $script:State.meeting) }
        if ($index -ge 0) {
            if ([string]$items[$index].scope) { $item.scope = [string]$items[$index].scope }
            if ([string]$items[$index].meetingType) { $item.meetingType = [string]$items[$index].meetingType }
            $items[$index] = $item
        }
        else { $items += $item }
        $script:State.mediaItems = $items
    } else { throw 'Ação de mídia inválida.' }
    $script:State.revision++
    Save-State -Action 'Biblioteca de mídia'
    return [pscustomobject]@{ changed = $true; removedIds = @($removedIds.ToArray()); state = $script:State }
}

function Receive-VideoUpload {
    param([System.Net.HttpListenerRequest]$Request)
    $filename = [uri]::UnescapeDataString([string]$Request.Headers['X-Filename'])
    $extension = [IO.Path]::GetExtension($filename).ToLowerInvariant()
    if ($extension -notin @('.mp4','.m4v','.webm','.ogv','.ogg')) { throw 'Use um arquivo MP4, M4V, WebM ou Ogg.' }
    if ($Request.ContentLength64 -le 0 -or $Request.ContentLength64 -gt 2147483648) { throw 'O vídeo deve ter até 2 GB.' }
    $safeName = [guid]::NewGuid().ToString('N') + $extension
    $targetFolder, $targetScope = Get-ExternalMediaLocation
    $target = Join-Path $targetFolder $safeName
    $output = [IO.File]::Create($target)
    try { $Request.InputStream.CopyTo($output, 65536) }
    catch { $output.Dispose(); Remove-Item -LiteralPath $target -ErrorAction SilentlyContinue; throw }
    finally { $output.Dispose() }
    if (-not (Test-FilePayload -Path $target -ExpectedKind 'video' -MaximumBytes 2147483648)) {
        Remove-Item -LiteralPath $target -Force -ErrorAction SilentlyContinue
        throw 'O arquivo enviado não corresponde a um vídeo válido.'
    }
    return [pscustomobject]@{ok=$true; url=(Get-ExternalCacheUrl -Scope $targetScope -FileName $safeName); filename=$filename; size=(Get-Item -LiteralPath $target).Length}
}

function Receive-MediaUpload {
    param([System.Net.HttpListenerRequest]$Request)
    $filename = [uri]::UnescapeDataString([string]$Request.Headers['X-Filename'])
    $extension = [IO.Path]::GetExtension($filename).ToLowerInvariant()
    $allowed = @('.mp4','.m4v','.webm','.ogv','.ogg','.jpg','.jpeg','.png','.webp','.gif')
    if ($extension -notin $allowed) { throw 'Use vídeo MP4, M4V, WebM, Ogg ou imagem JPG, PNG, WebP.' }
    if ($Request.ContentLength64 -le 0 -or $Request.ContentLength64 -gt 2147483648) { throw 'O arquivo deve ter até 2 GB.' }
    $safeName = [guid]::NewGuid().ToString('N') + $extension
    $targetFolder, $targetScope = Get-ExternalMediaLocation
    $target = Join-Path $targetFolder $safeName
    $output = [IO.File]::Create($target)
    try { $Request.InputStream.CopyTo($output, 65536) }
    catch { $output.Dispose(); Remove-Item -LiteralPath $target -ErrorAction SilentlyContinue; throw }
    finally { $output.Dispose() }
    $type = if ($extension -in @('.jpg','.jpeg','.png','.webp','.gif')) { 'image' } else { 'video' }
    if (-not (Test-FilePayload -Path $target -ExpectedKind $type -MaximumBytes 2147483648)) {
        Remove-Item -LiteralPath $target -Force -ErrorAction SilentlyContinue
        throw 'O arquivo enviado não corresponde ao tipo selecionado.'
    }
    return [pscustomobject]@{ok=$true; url=(Get-ExternalCacheUrl -Scope $targetScope -FileName $safeName); filename=$filename; size=(Get-Item -LiteralPath $target).Length; type=$type}
}

function Invoke-VideoCommand {
    param([object]$Incoming)
    $video = $script:State.overlay.video
    $action = [string]$Incoming.action
    if ($action -in @('stop','setTitle','pause','resume','seek','volume') -and
        $Incoming.sessionId -and [string]$Incoming.sessionId -ne [string]$video.sessionId) { return }
    if ($action -in @('sync','ended','error')) {
        # Telemetry from an old video or a command issued before seek/pause is stale.
        if (-not $video.url -or $video.mediaType -eq 'image' -or $Incoming.sessionId -ne $video.sessionId -or [int]$Incoming.commandRevision -ne [int]$video.commandRevision) { return }
        if ($action -eq 'sync') {
            $video.currentTime = [Math]::Max(0, [double]$Incoming.currentTime)
            $video.duration = [Math]::Max(0, [double]$Incoming.duration)
            $video.status = [string]$Incoming.status
            $video.observedStatus = [string]$Incoming.status
            $video | Add-Member -NotePropertyName 'telemetryAt' -NotePropertyValue ([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) -Force
            $script:VideoTelemetryStamp++
            $script:VideoJsonCache = ''
            return
        }
        if ($action -eq 'ended') {
            if (Get-Command Close-SongTimelineMedia -ErrorAction SilentlyContinue) { [void](Close-SongTimelineMedia -Video $video -Ended) }
            Stop-ActiveVideo
        }
        else {
            $video.playing = $false
            $video.desiredPlaying = $false
            $video.status = 'error'
            $video.observedStatus = 'error'
            $video.error = 'Não foi possível reproduzir este vídeo. Verifique o arquivo, o formato e a conexão.'
        }
    } elseif ($action -eq 'play') {
        $reference = Find-MediaItemByReference -Incoming $Incoming
        $url = if ($reference) { [string]$reference.url } else { [string]$Incoming.url }
        if ($reference) {
            # ConvertFrom-Json objects do not always contain optional fields
            # (official songs are a common example). Add them explicitly so a
            # reference can be announced without mutating a missing property.
            $Incoming | Add-Member -NotePropertyName type -NotePropertyValue ([string]$reference.type) -Force
            $Incoming | Add-Member -NotePropertyName title -NotePropertyValue ([string]$reference.title) -Force
            $Incoming | Add-Member -NotePropertyName description -NotePropertyValue ([string]$reference.description) -Force
            $Incoming | Add-Member -NotePropertyName poster -NotePropertyValue ([string]$reference.poster) -Force
            $Incoming | Add-Member -NotePropertyName id -NotePropertyValue ([string]$reference.id) -Force
        }
        if (-not (Test-MediaUrl $url)) { throw 'Selecione uma mídia válida antes de exibir.' }
        # Prefer the copy saved on this computer: no network in the live path, and the overlay and
        # the panel preview read the same local file.
        if ($url -match '^https?://' -and (Get-Command Get-LocalMediaUrl -ErrorAction SilentlyContinue)) {
            $localMediaUrl = Get-LocalMediaUrl -Item ([pscustomobject]@{ url = $url })
            if ($localMediaUrl) { $url = $localMediaUrl }
        }
        $title = [string]$Incoming.title; $description = [string]$Incoming.description; $poster = [string]$Incoming.poster
        $duration = [double](Get-ObjectPropertyValue -Object $reference -Names @('duration', 'Duration'))
        if ($duration -le 0) { $duration = [double](Get-ObjectPropertyValue -Object $Incoming -Names @('duration', 'Duration')) }
        $sectionKey = [string](Get-ObjectPropertyValue -Object $reference -Names @('sectionKey'))
        if (-not $sectionKey) { $sectionKey = [string](Get-ObjectPropertyValue -Object $Incoming -Names @('sectionKey')) }
        if ($sectionKey -notin @('treasures', 'ministry', 'life', 'neutral')) { $sectionKey = 'neutral' }
        $partId = [string](Get-ObjectPropertyValue -Object $reference -Names @('partId'))
        if (-not $partId) { $partId = [string](Get-ObjectPropertyValue -Object $Incoming -Names @('partId')) }
        $mediaType = if ($Incoming.type -eq 'image') { 'image' } else { 'video' }
        if ($url -match '^https?://' -and ([uri]$url).Host -match '(^|\.)jw\.org$' -and $url -match '[?&]lank=') {
            $resolved = Resolve-JWLank -Url $url
            if (-not $resolved -or -not $resolved.Url) { throw 'Não foi possível resolver esse vídeo JW no idioma selecionado.' }
            $url = $resolved.Url; $duration = $resolved.Duration
            if (-not $title) { $title = $resolved.Title }
            if (-not $poster) { $poster = $resolved.Poster }
        }
        $script:State.overlay.video = [pscustomobject]@{
            url=$url; title=$title; description=$description; poster=$poster; duration=$duration; currentTime=0; playing=($mediaType -eq 'video'); desiredPlaying=($mediaType -eq 'video'); observedStatus='loading'; sourceId=[string]$Incoming.id; volume=$video.volume
            mediaType=$mediaType; sessionId=[guid]::NewGuid().ToString('N'); commandRevision=1; seekRevision=0; seekPosition=0; status='loading'; error=''; showTitle=$false; sectionKey=$sectionKey; partId=$partId
        }
        if (Get-Command Set-AutomaticTimelineMedia -ErrorAction SilentlyContinue) {
            $timelineMedia = if ($reference) { $reference } else { $Incoming }
            [void](Set-AutomaticTimelineMedia -Media $timelineMedia)
        }
        $script:State.overlay.visible = $true
        $script:State.overlay.mode = if ($mediaType -eq 'image') { 'image' } else { 'video' }
        $script:State.overlay.activeSpeakerIndices = @()
    } elseif ($action -eq 'stop') { Stop-ActiveVideo }
    elseif ($action -eq 'setTitle') {
        if (-not $video.url) { throw 'Nenhuma mídia está em exibição.' }
        if ($Incoming.sessionId -and [string]$Incoming.sessionId -ne [string]$video.sessionId) { return }
        $video.showTitle = ($video.mediaType -eq 'image' -and [bool]$Incoming.visible)
        $video.commandRevision++
    }
    elseif ($action -in @('pause','resume','seek','volume')) {
        if (-not $video.url) { throw 'Nenhum vídeo foi selecionado.' }
        switch ($action) {
            'pause' { $video.playing = $false; $video.desiredPlaying = $false; $video.status = 'paused' }
            'resume' { $video.playing = $true; $video.desiredPlaying = $true; $video.status = 'loading'; $video.error = '' }
            'volume' { $video.volume = [Math]::Max(0,[Math]::Min(100,[double]$Incoming.volume)) }
            'seek' {
                $position = [Math]::Max(0,[double]$Incoming.position)
                if ($video.duration -gt 0) { $position = [Math]::Min($position,$video.duration) }
                $video.currentTime = $position
                $video.seekPosition = $position
                $video.seekRevision++
            }
        }
        $video.commandRevision++
    } else { throw 'Comando de vídeo inválido.' }
    $script:VideoTelemetryStamp++
    $script:State.revision++
    Save-State -Action "Vídeo: $action"
}
