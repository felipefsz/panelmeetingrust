# Parsing official pages into meeting data.

function Get-MediaUrl {
    param(
        [string]$PubCode,
        [int]$Track,
        [string]$Issue = '',
        [string]$Lang = ''
    )
    if ($PubCode -match '^https?://') { return Resolve-JWLank -Url $PubCode }
    $languageKey = if ($Lang) { [string]$Lang } else { [string](Get-SourceLanguageCode) }
    $qualityKey = if ($script:State -and $script:State.settings.videoQuality) { [string]$script:State.settings.videoQuality } else { '1080p' }
    $cacheKey = '{0}|{1}|{2}|{3}|{4}' -f $languageKey.ToLowerInvariant(), $PubCode.ToLowerInvariant(), $Issue, $Track, $qualityKey
    if ($script:MediaUrlResolutionCache.ContainsKey($cacheKey)) { return $script:MediaUrlResolutionCache[$cacheKey] }
    $resolved = Resolve-JwMedia -PubCode $PubCode -Track $Track -Issue $Issue -Language $Lang
    $script:MediaUrlResolutionCache[$cacheKey] = $resolved
    return $resolved
}

function Resolve-JWLank {
    param([string]$Url)
    
    if ([string]::IsNullOrWhiteSpace($Url)) { return $null }
    
    # If it's already a direct MP4 URL, keep the existing manual-media behavior.
    if ($Url -match '\.mp4(\?|$)') {
        return @{ Url = $Url; Title = 'Video'; Poster = ''; Duration = 0 }
    }
    
    # Parse a stable finder identifier. The API route itself is centrally defined
    # by Resolve-JwMedia, which also has language and quality fallbacks.
    try {
        $uri = [System.Uri]$Url
        $queryString = $uri.Query
        if ($queryString -match 'lank=(?<lank>[^&]+)') {
            $lank = $Matches['lank']
        }
        if ($queryString -match 'wtlocale=(?<lang>[^&]+)') {
            $lang = $Matches['lang']
        }
    }
    catch { return $null }
    
    if (-not $lank) { return $null }
    
    # Parse lank: "pub-ebtv_7_VIDEO" -> pub=ebtv, track=7
    if ($lank -match '^pub-(\w+)_(\d+)_VIDEO$') {
        $pub = $Matches[1]
        $track = [int]$Matches[2]
    }
    elseif ($lank -match '^pub-(\w+)_(\d+)$') {
        $pub = $Matches[1]
        $track = [int]$Matches[2]
    }
    else { return $null }
    
    if (-not $lang) { $lang = [string]$script:SourceProfile.writtenLanguage }
    return Resolve-JwMedia -PubCode $pub -Track $track -Language $lang
}

function Get-FirstImageUri {
    param([string]$Html)

    $candidates = [System.Collections.Generic.List[object]]::new()
    $order = 0
    $imageTags = [regex]::Matches($Html, '(?is)<img\b(?<attributes>[^>]*)>')
    foreach ($imageTag in $imageTags) {
        $attributes = $imageTag.Groups['attributes'].Value
        $widthMatch = [regex]::Match($attributes, '(?i)\bwidth\s*=\s*"(?<value>\d+)"')
        $heightMatch = [regex]::Match($attributes, '(?i)\bheight\s*=\s*"(?<value>\d+)"')
        $width = if ($widthMatch.Success) { [int]$widthMatch.Groups['value'].Value } else { 0 }
        $height = if ($heightMatch.Success) { [int]$heightMatch.Groups['value'].Value } else { 0 }
        $sources = [System.Collections.Generic.List[object]]::new()
        foreach ($entry in @(
            @{ name = 'data-img-large-src'; priority = 400000000 },
            @{ name = 'data-img-src'; priority = 300000000 },
            @{ name = 'data-src'; priority = 200000000 },
            @{ name = 'src'; priority = 100000000 }
        )) {
            $value = Get-SourceHtmlAttribute -Attributes $attributes -Names @($entry.name)
            if ($value) { [void]$sources.Add([pscustomobject]@{ url = $value; priority = [int]$entry.priority; width = $width }) }
        }
        $srcset = Get-SourceHtmlAttribute -Attributes $attributes -Names @('data-srcset', 'srcset')
        foreach ($variant in @(Get-SourceSetCandidates -Value $srcset)) {
            [void]$sources.Add([pscustomobject]@{ url = [string]$variant.url; priority = 150000000; width = [int]$variant.width })
        }
        foreach ($source in @($sources)) {
            $uri = [string]$source.url
            if ($uri.StartsWith('/')) { $uri = Get-JwAbsoluteUrl -Source wol -Path $uri }
            if ($uri -match '^(?:data:|javascript:)' -or $uri -match '(?i)(?:spacer|pixel|sprite|logo|icon|thumbnail)') { continue }
            $effectiveWidth = [Math]::Max($width, [int]$source.width)
            $bonus = if ($effectiveWidth -ge 900 -and $height -ge 400) { 100000000 } else { 0 }
            $score = [int64]$source.priority + ($effectiveWidth * [Math]::Max(1, $height)) + $bonus - $order
            [void]$candidates.Add([pscustomobject]@{ uri = $uri; score = $score })
        }
        $order++
    }

    if (-not $candidates.Count) {
        foreach ($meta in [regex]::Matches($Html, '(?is)<meta\b(?<attributes>[^>]*)>')) {
            $attributes = $meta.Groups['attributes'].Value
            $property = Get-SourceHtmlAttribute -Attributes $attributes -Names @('property', 'name')
            if ($property -notin @('og:image', 'twitter:image')) { continue }
            $raw = Get-SourceHtmlAttribute -Attributes $attributes -Names @('content')
            if (-not $raw -or $raw -match '^(?:data:|javascript:)') { continue }
            if ($raw.StartsWith('/')) { $raw = Get-JwAbsoluteUrl -Source wol -Path $raw }
            [void]$candidates.Add([pscustomobject]@{ uri = $raw; score = 1 })
        }
    }

    return ($candidates | Sort-Object score -Descending | Select-Object -First 1).uri
}

function Get-SourceMediaContext {
    param(
        [string]$Html,
        [int]$Index,
        [int]$Length = 0
    )

    $paragraph = ''
    $paragraphId = ''
    $description = ''
    $groupTitle = ''
    $start = [Math]::Max(0, $Index - 12000)
    $end = [Math]::Min($Html.Length, $Index + [Math]::Max(1, $Length) + 12000)
    $window = $Html.Substring($start, $end - $start)
    $relativeIndex = [Math]::Max(0, $Index - $start)

    foreach ($match in [regex]::Matches($window, '(?is)<p\b(?<attributes>[^>]*)>(?<value>.*?)</p>')) {
        if ($match.Index -le $relativeIndex -and ($match.Index + $match.Length) -ge $relativeIndex) {
            $paragraph = (ConvertTo-PlainText -Html $match.Groups['value'].Value) -replace '\s+', ' '
            $paragraph = $paragraph.Trim()
            $paragraphId = Get-SourceHtmlAttribute -Attributes $match.Groups['attributes'].Value -Names @('data-pid', 'id')
            break
        }
    }
    $caption = [regex]::Match($window, '(?is)<(?:figcaption|caption)\b[^>]*>(?<value>.*?)</(?:figcaption|caption)>')
    if ($caption.Success) { $description = (ConvertTo-PlainText -Html $caption.Groups['value'].Value) -replace '\s+', ' ' }
    if (-not $description) { $description = $paragraph }

    $headings = @([regex]::Matches($window, '(?is)<h[2-6]\b[^>]*>(?<value>.*?)</h[2-6]>') | Where-Object { $_.Index -lt $relativeIndex })
    if ($headings.Count) { $groupTitle = ConvertTo-PlainText -Html $headings[-1].Groups['value'].Value }
    $groupTitle = ($groupTitle -replace '\s+', ' ').Trim()
    [pscustomobject]@{
        paragraph = [string]$paragraphId
        referenceText = [string]$paragraph
        description = [string]$description.Trim()
        groupTitle = $groupTitle
        title = [string]$description.Trim()
    }
}

function Get-NearbyOfficialPoster {
    param([string]$Html, [int]$Index, [string]$SourceUrl = '')
    if (-not $Html) { return '' }
    $start = [Math]::Max(0, $Index - 5000)
    $length = [Math]::Min(10000, $Html.Length - $start)
    if ($length -le 0) { return '' }
    $window = $Html.Substring($start, $length)
    $best = $null
    foreach ($imageTag in [regex]::Matches($window, '(?is)<img\b(?<attributes>[^>]*)>')) {
        $attributes = $imageTag.Groups['attributes'].Value
        $raw = ''
        foreach ($name in @('data-img-large-src', 'data-img-src', 'data-src', 'src')) {
            $candidate = Get-SourceHtmlAttribute -Attributes $attributes -Names @($name)
            if ($candidate) { $raw = [string]$candidate; break }
        }
        if (-not $raw) {
            $srcset = @(Get-SourceSetCandidates -Value (Get-SourceHtmlAttribute -Attributes $attributes -Names @('data-img-srcset', 'data-srcset', 'srcset')))
            if ($srcset.Count) { $raw = [string]$srcset[0].url }
        }
        if (-not $raw -or $raw -match '(?i)^(?:data:|javascript:)') { continue }
        try {
            $decoded = Normalize-SourceUrlValue -Value $raw
            $absolute = if ($decoded -match '^https://') { $decoded } elseif ($SourceUrl) { [uri]::new([uri]$SourceUrl, $decoded).AbsoluteUri } else { $decoded }
            $uri = [uri]$absolute
            if ($uri.Scheme -ne 'https' -or $uri.Host -notmatch '(?i)(^|\.)jw\.org$|(^|\.)jw-cdn\.org$|(^|\.)jwpub\.org$') { continue }
            if ($absolute -match '(?i)(?:spacer|pixel|sprite|logo|icon)') { continue }
            $distance = [Math]::Abs(($start + $imageTag.Index) - $Index)
            if ($null -eq $best -or $distance -lt $best.distance) { $best = [pscustomobject]@{ url = $absolute; distance = $distance } }
        }
        catch { }
    }
    if ($best) { return [string]$best.url }
    return ''
}

function Get-OrderedHtmlMediaCandidates {
    param(
        [string]$Html,
        [string]$SourceUrl = ''
    )

    $candidates = [System.Collections.Generic.List[object]]::new()
    $mediaIndex = 0
    foreach ($tag in [regex]::Matches($Html, '(?is)<(?<tag>[a-z][a-z0-9:-]*)\b(?<attributes>[^>]*)>')) {
        $tagName = [string]$tag.Groups['tag'].Value
        $attributes = $tag.Groups['attributes'].Value
        $hasMediaAttribute = $attributes -match '(?i)\b(?:data-video|data-jsonurl|data-media|data-media-url)\s*='
        if ($tagName -notin @('img', 'video', 'source') -and -not $hasMediaAttribute) { continue }
        $tagKeys = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
        $context = Get-SourceMediaContext -Html $Html -Index $tag.Index -Length $tag.Length

        if ($tagName -ieq 'img') {
            $alt = Get-SourceHtmlAttribute -Attributes $attributes -Names @('alt', 'title', 'aria-label')
            $imageTitle = if ($alt) { [string]$alt } else { [string]$context.title }
            $imageDescription = if ($alt) { [string]$alt } else { [string]$context.description }
            $sources = [System.Collections.Generic.List[object]]::new()
            $widthMatch = [regex]::Match($attributes, '(?i)\bwidth\s*=\s*["''](?<value>\d+)')
            $heightMatch = [regex]::Match($attributes, '(?i)\bheight\s*=\s*["''](?<value>\d+)')
            $width = if ($widthMatch.Success) { [int]$widthMatch.Groups['value'].Value } else { 0 }
            $height = if ($heightMatch.Success) { [int]$heightMatch.Groups['value'].Value } else { 0 }
            foreach ($entry in @(
                @{ name = 'data-img-large-src'; priority = 400000000 },
                @{ name = 'data-img-src'; priority = 300000000 },
                @{ name = 'data-src'; priority = 200000000 },
                @{ name = 'src'; priority = 100000000 }
            )) {
                $raw = Get-SourceHtmlAttribute -Attributes $attributes -Names @($entry.name)
                if ($raw) { [void]$sources.Add([pscustomobject]@{ url = $raw; priority = [int]$entry.priority; width = $width }) }
            }
            foreach ($variant in @(Get-SourceSetCandidates -Value (Get-SourceHtmlAttribute -Attributes $attributes -Names @('data-img-srcset', 'data-srcset', 'srcset')))) {
                if ($variant.url) { [void]$sources.Add([pscustomobject]@{ url = [string]$variant.url; priority = 150000000; width = [int]$variant.width }) }
            }
            $best = @($sources | ForEach-Object {
                    $effectiveWidth = [Math]::Max($width, [int]$_.width)
                    $score = [int64]$_.priority + ($effectiveWidth * [Math]::Max(1, $height))
                    [pscustomobject]@{ url = [string]$_.url; score = $score }
                } | Sort-Object score -Descending | Select-Object -First 1)
            if ($best.Count) {
                $raw = [string]$best[0].url
                if ($raw -notmatch '^(?:data:|javascript:)') {
                    try {
                        $absolute = if ($raw -match '^https?://') { $raw } elseif ($SourceUrl) { [uri]::new([uri]$SourceUrl, $raw).AbsoluteUri } else { $raw }
                        if ($absolute -and $absolute -notmatch '(?i)(?:spacer|pixel|sprite|logo|icon|thumbnail)') {
                            $mediaIndex++
                            [void]$candidates.Add([pscustomobject]@{
                                type = 'image'; url = $absolute; poster = ''; title = $imageTitle; description = $imageDescription
                                groupTitle = [string]$context.groupTitle; paragraph = [string]$context.paragraph; referenceText = [string]$context.referenceText; role = 'illustration'
                                sourceId = "image-$mediaIndex"; sourceUrl = $SourceUrl; canonicalUrl = $absolute
                                order = [int]$tag.Index; warning = ''
                            })
                        }
                    }
                    catch { }
                }
            }
        }

        $videoRaw = Get-SourceHtmlAttribute -Attributes $attributes -Names @('data-video', 'data-media')
        $jsonRaw = Get-SourceHtmlAttribute -Attributes $attributes -Names @('data-jsonurl', 'data-json-url')
        foreach ($reference in @(
            [pscustomobject]@{ kind = 'video'; value = $videoRaw }
            [pscustomobject]@{ kind = 'json'; value = $jsonRaw }
        )) {
            if ([string]::IsNullOrWhiteSpace([string]$reference.value)) { continue }
            $pub = ''; $issue = ''; $track = 0; $language = ''; $referenceUrl = [string]$reference.value
            try {
                if ($reference.kind -eq 'video') {
                    $decoded = Normalize-SourceUrlValue -Value $reference.value
                    if ($decoded -notmatch '(?i)^webpubvid://') { continue }
                    $query = $decoded -replace '^[^?]*\?', ''
                    foreach ($pair in @($query -split '&')) {
                        $pieces = @($pair -split '=', 2)
                        if ($pieces.Count -lt 2) { continue }
                        $key = [uri]::UnescapeDataString([string]$pieces[0]).ToLowerInvariant()
                        $value = [uri]::UnescapeDataString([string]$pieces[1])
                        switch ($key) {
                            'pub' { $pub = $value }
                            'publication' { if (-not $pub) { $pub = $value } }
                            'issue' { $issue = $value }
                            'track' { [void][int]::TryParse($value, [ref]$track) }
                            'langwritten' { $language = $value }
                        }
                    }
                }
                else {
                    $referenceUrl = if ($referenceUrl -match '^https?://') { $referenceUrl } elseif ($SourceUrl) { [uri]::new([uri]$SourceUrl, $referenceUrl).AbsoluteUri } else { $referenceUrl }
                    $data = (Get-RemoteText -Uri $referenceUrl -Source 'jw') | ConvertFrom-Json
                    $pub = [string](Get-ObjectPropertyValue -Object $data -Names @('pub', 'publication', 'publicationCode'))
                    $issue = [string](Get-ObjectPropertyValue -Object $data -Names @('issue', 'edition'))
                    $trackValue = Get-ObjectPropertyValue -Object $data -Names @('track', 'trackNumber', 'mediaTrack')
                    [void][int]::TryParse([string]$trackValue, [ref]$track)
                    $language = [string](Get-ObjectPropertyValue -Object $data -Names @('langwritten', 'language', 'lang'))
                }
                if (-not $pub -or $track -le 0) { continue }
                $identity = ('{0}|{1}|{2}' -f $pub, $issue, $track)
                if (-not $tagKeys.Add($identity)) { continue }
                $media = $null
                try { $media = Get-MediaUrl -PubCode $pub -Track $track -Issue $issue -Lang $language } catch { }
                $poster = if ($media) { [string]$media.PosterUrl } else { '' }
                if (-not $poster) { $poster = Get-NearbyOfficialPoster -Html $Html -Index $tag.Index -SourceUrl $SourceUrl }
                $mediaIndex++
                [void]$candidates.Add([pscustomobject]@{
                    type = 'video'; url = if ($media) { [string]$media.VideoUrl } else { '' }
                    poster = $poster
                    title = if ($media -and $media.Title) { [string]$media.Title } else { [string]$context.title }
                    description = [string]$context.description; groupTitle = [string]$context.groupTitle
                    paragraph = [string]$context.paragraph; referenceText = [string]$context.referenceText
                    role = 'video'; sourceId = "video-$pub-$issue-$track-$mediaIndex"
                    sourceUrl = if ($media -and $media.sourceUrl) { [string]$media.sourceUrl } else { $referenceUrl }
                    canonicalUrl = if ($media -and $media.canonicalUrl) { [string]$media.canonicalUrl } else { $referenceUrl }
                    order = [int]$tag.Index
                    warning = if ($media) { '' } else { 'Referência oficial de mídia não pôde ser resolvida.' }
                })
            }
            catch {
                if ($reference.kind -eq 'video' -and $pub -and $track -gt 0) {
                    $mediaIndex++
                    [void]$candidates.Add([pscustomobject]@{
                        type = 'video'; url = ''; poster = ''; title = [string]$context.title; description = [string]$context.description
                        groupTitle = [string]$context.groupTitle; paragraph = [string]$context.paragraph; referenceText = [string]$context.referenceText
                        role = 'video'; sourceId = "video-$pub-$issue-$track-$mediaIndex"; sourceUrl = $referenceUrl; canonicalUrl = $referenceUrl
                        order = [int]$tag.Index; warning = 'Referência oficial de mídia não pôde ser resolvida.'
                    })
                }
            }
        }
    }
    return @($candidates | Sort-Object order)
}

function Save-OrderedMeetingMedia {
    param(
        [object[]]$Candidates,
        [int]$Year,
        [int]$Week,
        [ValidateSet('midweek', 'weekend')][string]$Type = 'midweek',
        [string]$BaseId = 'part',
        [int]$BaseOrder = 0
    )

    $result = [System.Collections.Generic.List[object]]::new()
    $index = 0
    foreach ($candidate in @($Candidates)) {
        if (-not $candidate) { continue }
        $index++
        $id = "${BaseId}-$index"
        $url = [string]$candidate.url
        $canonicalUrl = [string]$candidate.canonicalUrl
        $path = $url
        $posterPath = [string]$candidate.poster
        if ($candidate.type -eq 'image' -and $url -match '^https://') {
            try {
                $extension = [IO.Path]::GetExtension(([uri]$url).AbsolutePath).ToLowerInvariant()
                if ($extension -notin @('.jpg', '.jpeg', '.png', '.webp', '.gif')) { $extension = '.jpg' }
                $path = Save-RemoteAsset -Uri $url -FileName ("$id$extension") -Scope (Get-MeetingCacheScope -Year $Year -Week $Week -Type $Type)
            } catch { $path = $null }
        }
        if ($posterPath -match '^https://') {
            try { $posterPath = Save-RemoteAsset -Uri $posterPath -FileName ("$id-poster.jpg") -Scope (Get-MeetingCacheScope -Year $Year -Week $Week -Type $Type) } catch { $posterPath = '' }
        }
        [void]$result.Add([pscustomobject]@{
            type = [string]$candidate.type; url = if ($path) { [string]$path } else { '' }
            poster = $posterPath; title = [string]$candidate.title; role = [string]$candidate.role
            sourceId = if ($candidate.sourceId) { [string]$candidate.sourceId } else { $id }
            sourceUrl = [string]$candidate.sourceUrl; canonicalUrl = $canonicalUrl
            sourceOrder = $BaseOrder + [int]$candidate.order
            editorialOrder = $BaseOrder + [int]$candidate.order
            paragraph = [string](Get-ObjectPropertyValue -Object $candidate -Names @('paragraph', 'dataPid'))
            referenceText = [string](Get-ObjectPropertyValue -Object $candidate -Names @('referenceText', 'reference'))
            description = [string](Get-ObjectPropertyValue -Object $candidate -Names @('description', 'alt'))
            groupTitle = [string](Get-ObjectPropertyValue -Object $candidate -Names @('groupTitle', 'collectionTitle'))
            caption = [string](Get-ObjectPropertyValue -Object $candidate -Names @('caption', 'description', 'alt'))
            paragraphId = [string](Get-ObjectPropertyValue -Object $candidate -Names @('paragraphId', 'paragraph', 'dataPid'))
            sourcePosition = $BaseOrder + [int]$candidate.order
            displayOrder = $BaseOrder + [int]$candidate.order
            occurrence = $index
            warning = if ($candidate.warning) { [string]$candidate.warning } elseif (-not $path) { 'Arquivo oficial ausente no cache.' } else { '' }
        })
    }
    return @($result.ToArray())
}

function Get-StudyDetails {
    param(
        [string]$PartHtml,
        [int]$Year,
        [int]$Week,
        [int]$PartNumber,
        [string]$AssetSuffix = ''
    )

    Add-Type -AssemblyName System.Drawing -ErrorAction SilentlyContinue

    $studyLink = [regex]::Match($PartHtml, '(?is)href\s*=\s*["''](?<url>/[^"'']*/wol/pc/[^"'']+)["'']')
    if (-not $studyLink.Success) {
        return $null
    }

    $studyUrl = [System.Net.WebUtility]::HtmlDecode($studyLink.Groups['url'].Value)
    if ($studyUrl.StartsWith('/')) { $studyUrl = Get-JwAbsoluteUrl -Source wol -Path $studyUrl }

    try {
        $studyHtml = Get-RemoteText -Uri $studyUrl -Source 'wol'
        $bookMatch = [pscustomobject]@{ Success = $false; Groups = @{ value = [pscustomobject]@{ Value = '' } } }
        foreach ($input in [regex]::Matches($studyHtml, '(?is)<input\b(?<attributes>[^>]*)>')) {
            $attributes = $input.Groups['attributes'].Value
            if ((Get-SourceHtmlAttribute -Attributes $attributes -Names @('id')) -eq 'documentDescription') {
                $bookMatch = [pscustomobject]@{ Success = $true; Groups = @{ value = [pscustomobject]@{ Value = (Get-SourceHtmlAttribute -Attributes $attributes -Names @('value')) } } }
                break
            }
        }
        # Publication cards expose the parent book in cardLine2. Prefer it
        # because documentDescription can be the generic WOL site summary.
        $cardBookMatch = [regex]::Match($studyHtml, '(?is)<div\b[^>]*class="[^"]*\bcardLine2\b[^"]*"[^>]*>(?<value>.*?)</div>')
        $documentMatch = [regex]::Match($studyHtml, '(?is)href="[^"]*/d/[^/]+/[^/]+/(?<id>\d+)#p\d+[^"]*"')
        if (-not $documentMatch.Success) {
            $documentMatch = [regex]::Match($studyHtml, '(?is)<a\b[^>]*href="[^"]*/d/[^/]+/[^/]+/(?<id>\d+)(?:[?#][^"]*)?"[^>]*class="[^"]*\bcardContainer\b')
        }
        if (-not $documentMatch.Success) {
            # Older WOL document pages expose the id on the article root and
            # omit the hash/card URL used by newer publication pages.
            $documentMatch = [regex]::Match($studyHtml, '(?i)\bdocId-(?<id>\d+)\b')
        }
        if (-not $documentMatch.Success) {
            $documentMatch = [regex]::Match($studyHtml, '(?is)<input\b[^>]*id="docId"[^>]*value="(?<id>\d+)"')
        }
        $chapterMatch = [pscustomobject]@{ Success = $false; Groups = @{ value = [pscustomobject]@{ Value = '' } } }
        foreach ($input in [regex]::Matches($studyHtml, '(?is)<input\b(?<attributes>[^>]*)>')) {
            $attributes = $input.Groups['attributes'].Value
            if ((Get-SourceHtmlAttribute -Attributes $attributes -Names @('id')) -eq 'chapNo') {
                $chapterMatch = [pscustomobject]@{ Success = $true; Groups = @{ value = [pscustomobject]@{ Value = (Get-SourceHtmlAttribute -Attributes $attributes -Names @('value')) } } }
                break
            }
        }
        # WOL studies normally use contextTtl + h1, but older publications use
        # different elements. Keep the printed hierarchy when either is present.
        $contextMatch = [regex]::Match($studyHtml, '(?is)<(?<tag>p|div|span|h2)\b[^>]*class="[^"]*\bcontextTtl\b[^"]*"[^>]*>(?<value>.*?)</\k<tag>>')
        $titleMatch = [regex]::Match($studyHtml, '(?is)<article\b.*?<h1\b[^>]*>(?<value>.*?)</h1>')
        if (-not $titleMatch.Success) { $titleMatch = [regex]::Match($studyHtml, '(?is)<h1\b[^>]*>(?<value>.*?)</h1>') }
        # The hidden documentDescription is the publication title. CardLine2 is
        # only a search-result list and may point to an unrelated older article.
        $bookSource = if ($bookMatch.Success) { $bookMatch.Groups['value'].Value } elseif ($cardBookMatch.Success) { $cardBookMatch.Groups['value'].Value } else { '' }
        $book = ConvertTo-PlainText -Html $bookSource
        if ([string]::IsNullOrWhiteSpace($book)) {
            $bookMetaMatch = [regex]::Match($studyHtml, '(?is)<meta\b[^>]*(?:name|property)="(?:description|og:description)"[^>]*content="(?<value>[^"]+)"')
            $book = ConvertTo-PlainText -Html $bookMetaMatch.Groups['value'].Value
        }
        $context = ConvertTo-PlainText -Html $contextMatch.Groups['value'].Value
        $title = ConvertTo-PlainText -Html $titleMatch.Groups['value'].Value
        $chapter = [System.Net.WebUtility]::HtmlDecode($chapterMatch.Groups['value'].Value).Trim()
        if ($chapter -match '^-1$') { $chapter = '' }
        if ([string]::IsNullOrWhiteSpace($chapter) -and $title -match '(?i)^Seção\s+\d+') {
            $chapter = $title
            $title = ''
        }
        $subject = $context -replace '^\s*(?:\d+\s*)+', ''
        # The chapter is already rendered separately. Do not copy it into the
        # subject when an older publication has no character/context label.
        if ([string]::IsNullOrWhiteSpace($subject)) { $subject = '' }
        # Strip "capítulo X" from subject when the chapter number is already set
        # separately, to avoid duplication like "25 capítulo 25".
        if ($chapter -and $subject -match ('(?i)^capítulo\s+' + [regex]::Escape($chapter) + '\s*$')) { $chapter = $subject; $subject = '' }
        # Also strip trailing chapter number (e.g. "Rebeca 6" when chapter is "6")
        if ($chapter -and $subject -and $subject -ne $chapter) {
            $subject = $subject -replace ('(?i)\s+' + [regex]::Escape($chapter) + '\s*$'), ''
            $subject = $subject -replace ('(?i)^' + [regex]::Escape($chapter) + '\s+'), ''
        }
        if ([string]::IsNullOrWhiteSpace($subject)) { $subject = '' }

        # Prefer the actual chapter illustration. The WOL chapter page lists the
        # images of several lessons; the relevant one lives in the figure without
        # a role class (not supppressZoom banners or flipbook/galeria, which is
        # the print edition the operator asked to avoid). Probes are limited to a
        # few so a slow/strict WOL session does not make every candidate fail and
        # silently fall back to the book cover.
        $imageUri = $null
        $chapterCandidates = [System.Collections.Generic.List[string]]::new()
        foreach ($figureTag in [regex]::Matches($studyHtml, '(?is)<figure\b(?<attrs>[^>]*)>(?<inner>.*?)</figure>')) {
            $figureAttrs = $figureTag.Groups['attrs'].Value
            $figureInner = $figureTag.Groups['inner'].Value
            $figureSignature = $figureAttrs + ' ' + $figureInner.Substring(0, [Math]::Min(200, $figureInner.Length))
            $isPrintOrFlipbook = $figureSignature -match '(?i)(?:flipbook|gallery|flip-page|suppresszoom|class="[^"]*pm-flipbook)'
            if ($isPrintOrFlipbook) { continue }
            $source = [regex]::Match($figureInner, '(?i)(?:data-img-large-src|data-img-src|(?<![\w-])src)\s*=\s*"(?<url>[^"]+)"')
            if (-not $source.Success) { continue }
            $candidateUri = [System.Net.WebUtility]::HtmlDecode($source.Groups['url'].Value)
            if ([string]::IsNullOrWhiteSpace($candidateUri)) { continue }
            if ($candidateUri -match '(?i)(?:spacer|pixel|sprite|logo|icon|thumbnail|wp16|/2016/)') { continue }
            if ($candidateUri -match '(?i)/wol/mp/') {
                $chapterCandidates.Add($candidateUri)
            }
        }
        if (-not $chapterCandidates.Count) {
            foreach ($imageTag in [regex]::Matches($studyHtml, '(?is)<img\b(?<attributes>[^>]*)>')) {
                $attributes = $imageTag.Groups['attributes'].Value
                $source = [regex]::Match($attributes, '(?i)(?:data-img-large-src|data-img-src|(?<![\w-])src)\s*=\s*"(?<url>[^"]+)"')
                if (-not $source.Success) { continue }
                $candidateUri = [System.Net.WebUtility]::HtmlDecode($source.Groups['url'].Value)
                if ([string]::IsNullOrWhiteSpace($candidateUri)) { continue }
                if ($candidateUri -match '(?i)(?:spacer|pixel|sprite|logo|icon|thumbnail|wp16|/2016/|flipbook|flip-page|suppresszoom)') { continue }
                if ($candidateUri -match '(?i)/wol/mp/') { [void]$chapterCandidates.Add($candidateUri) }
            }
        }
        $probeCount = 0
        $probeConfirmedChapterImage = $false
        foreach ($chapterCandidate in $chapterCandidates) {
            if ($probeCount -ge 4) { break }
            try {
                $probeCount++
                $probeUrl = if ($chapterCandidate.StartsWith('/')) { Get-JwAbsoluteUrl -Source wol -Path $chapterCandidate } else { $chapterCandidate }
                $probePath = Join-Path $env:TEMP ('.probe-{0}.bin' -f [guid]::NewGuid().ToString('N'))
                Invoke-WebRequest -UseBasicParsing -Uri $probeUrl -Headers @{ 'User-Agent' = $script:UserAgent } -TimeoutSec 20 -OutFile $probePath
                $probeBytes = (Get-Item -LiteralPath $probePath -ErrorAction SilentlyContinue).Length
                $probeIsImage = Test-FilePayload -Path $probePath -ExpectedKind 'image' -MaximumBytes 134217728
                Remove-Item -LiteralPath $probePath -Force -ErrorAction SilentlyContinue
                if ($probeIsImage -and $probeBytes -ge 12000) { $imageUri = $chapterCandidate; $probeConfirmedChapterImage = $true; break }
            }
            catch { }
        }
        if ($imageUri -and $imageUri.StartsWith('/')) { $imageUri = Get-JwAbsoluteUrl -Source wol -Path $imageUri }

        $documentId = if ($documentMatch.Success) { $documentMatch.Groups['id'].Value } else { $null }

        # Supply a clean chapter image whenever the scan already found one
        # (e.g. /wol/mp/). The following heuristics only run as fallbacks and
        # must never replace the high-resolution chapter image with a cover.
        $foundChapterImage = [bool]($imageUri -and $imageUri -match '/wol/mp/')

        $articleUrl = if (-not $foundChapterImage -and $documentId) { Get-JwAbsoluteUrl -Source wol -Path "/$($script:SourceProfile.wolPath)/d/$($script:SourceProfile.wolLibrary)/$documentId" } else { $null }
        if ($articleUrl) {
            try {
                $chapterHtml = Get-RemoteText -Uri $articleUrl -Source 'wol'
                $chapterImage = [regex]::Match($chapterHtml, '(?is)<meta[^>]*property="og:image"[^>]*content="(?<url>[^"]+)"')
                if (-not $chapterImage.Success) {
                    $chapterImage = [regex]::Match($chapterHtml, '(?is)<img\b[^>]*\bdata-img-large-src="(?<url>[^"]+)"')
                }
                if (-not $chapterImage.Success) {
                    $chapterImage = [regex]::Match($chapterHtml, '(?is)<img\b[^>]*\bdata-img-src="(?<url>[^"]+)"')
                }
                if (-not $chapterImage.Success) {
                    $chapterImage = [regex]::Match($chapterHtml, '(?is)<img\b[^>]*\bsrc="(?<url>[^"]+)"')
                }
                if ($chapterImage.Success -and $chapterImage.Groups['url'].Value -notmatch '(?i)(?:spacer|pixel|sprite|logo|icon|thumbnail|/publication/|s\.svg)') {
                    $imageUri = $chapterImage.Groups['url'].Value
                    if ($imageUri -and $imageUri.StartsWith('/')) { $imageUri = Get-JwAbsoluteUrl -Source wol -Path $imageUri }
                }
            }
            catch { }
        }

        # Prefer the high-resolution publication cover on the official CDN. The
        # page thumbnails are often 150x150; the cover art is much sharper and is
        # what the operator wants for the Bible study slide.
        $articleId = [regex]::Match($studyUrl, '/(?:d|pc)/(?<id>\d+)').Groups['id'].Value
        $coverId = if ($articleId) { $articleId } else { $documentId }
        if (-not $foundChapterImage -and $coverId -and $coverId -match '^\d+$') {
            $weekFolder = Get-MeetingTypeCacheDirectory -Year $Year -Week $Week -Type 'midweek' -Create
            foreach ($coverHost in @('https://cms-imgp.jw-cdn.org/img/p', 'https://assetsnffrgf-a.akamaihd.net/img/p')) {
                $coverPath2 = Join-Path $weekFolder ("week-$Year-$Week-$(Get-SourceLanguageCode)-part-$PartNumber-study-cover-v2$AssetSuffix.jpg")
                $coverOk = $false
                try {
                    $coverUrl = Save-RemoteAsset -Uri "$coverHost/$coverId/univ/art/${coverId}_univ_cnt_1_lg.jpg" -FileName (Split-Path -Leaf $coverPath2) -Scope (Get-MeetingCacheScope -Year $Year -Week $Week -Type 'midweek')
                    if ($coverUrl) {
                        $coverLocal = Join-Path $script:AppRoot ($coverUrl.TrimStart('/').Replace('/', '\'))
                        if (Test-FilePayload -Path $coverLocal -ExpectedKind 'image' -MaximumBytes 134217728) {
                            # The CDN may serve a tiny banner; accept the cover
                            # only when the validated payload is large enough.
                            $coverBytes = (Get-Item -LiteralPath $coverLocal).Length
                            if ($coverBytes -gt 30000) { $coverOk = $true; $coverPath2 = $coverLocal }
                        }
                    }
                }
                catch { }
                if ($coverOk) { $imageUri = $coverPath2; break }
            }
        }

        # Fallback: scrape the publication page og:image when the CDN cover is
        # unavailable (older books, 403 errors). This covers books whose covers
        # are not on the standard CDN pattern.
        if (-not $imageUri -and $documentId) {
            try {
                $pubPage = Get-JwAbsoluteUrl -Source wol -Path "/$($script:SourceProfile.wolPath)/d/$($script:SourceProfile.wolLibrary)/$documentId"
                $pubHtml = Get-RemoteText -Uri $pubPage -Source 'wol'
                $ogImage = [regex]::Match($pubHtml, '(?is)<meta[^>]*property="og:image"[^>]*content="(?<url>[^"]+)"')
                if ($ogImage.Success) {
                    $ogUrl = $ogImage.Groups['url'].Value
                    if ($ogUrl -and $ogUrl -notmatch '(?i)(?:spacer|pixel|sprite|logo|icon|thumbnail|/publication/|s\.svg)') {
                        if ($ogUrl.StartsWith('/')) { $ogUrl = Get-JwAbsoluteUrl -Source wol -Path $ogUrl }
                        $weekFolder = Get-MeetingTypeCacheDirectory -Year $Year -Week $Week -Type 'midweek' -Create
                        $ogCoverPath = Join-Path $weekFolder ("week-$Year-$Week-$(Get-SourceLanguageCode)-part-$PartNumber-study-cover-og$AssetSuffix.jpg")
                        try {
                            $ogCoverUrl = Save-RemoteAsset -Uri $ogUrl -FileName (Split-Path -Leaf $ogCoverPath) -Scope (Get-MeetingCacheScope -Year $Year -Week $Week -Type 'midweek')
                            if ($ogCoverUrl) {
                                $ogCoverLocal = Join-Path $script:AppRoot ($ogCoverUrl.TrimStart('/').Replace('/', '\'))
                                if ((Test-FilePayload -Path $ogCoverLocal -ExpectedKind 'image' -MaximumBytes 134217728) -and (Get-Item -LiteralPath $ogCoverLocal).Length -gt 5000) {
                                    $imageUri = $ogCoverLocal
                                }
                            }
                        }
                        catch { }
                    }
                }
            }
            catch { }
        }

        # Fallback: extract cover from the study publication's JWPUB package.
        if (-not $imageUri -and $documentId) {
            $jwpubCover = Get-StudyCoverFromJwpub -DocumentId $documentId -BookTitle $book
            if ($jwpubCover) { $imageUri = $jwpubCover }
        }

        # Last fallback: the official JW logo so the study slide never shows a
        # broken icon when neither a chapter illustration nor a cover exists.
        if (-not $imageUri) {
            $logoPath = Ensure-JwLogoCache
            if ($logoPath) { $imageUri = $logoPath }
        }

        # If the chosen image is small (a banner, a badge or a 403 HTML page),
        # the operator asked to never show that. Replace the small file with the
        # official JW logo so the study slide is at least readable. Skip the
        # check if the image is already the JW logo SVG.
        $candidateLocalPath = $null
        if ($imageUri) {
            if ($imageUri.StartsWith('/cache/')) {
                $candidateLocalPath = Join-Path $script:AppRoot ($imageUri.TrimStart('/').Replace('/', '\'))
            }
            elseif ($imageUri -match '^[A-Za-z]:[\\/]') {
                $candidateLocalPath = $imageUri
            }
        }
        if ($candidateLocalPath -and (Test-Path -LiteralPath $candidateLocalPath -PathType Leaf) -and $imageUri -notmatch '\.svg$') {
            try {
                $candidateBytes = (Get-Item -LiteralPath $candidateLocalPath -ErrorAction SilentlyContinue).Length
                if ($candidateBytes -lt 12000) {
                    Remove-Item -LiteralPath $candidateLocalPath -Force -ErrorAction SilentlyContinue
                    $logoPath = Ensure-JwLogoCache
                    if ($logoPath) { $imageUri = $logoPath }
                }
            }
            catch {
            }
        }

        $imagePath = $null
        if ($imageUri) {
            if ([IO.File]::Exists($imageUri)) {
                $localFileName = [IO.Path]::GetFileName($imageUri)
                $localScope = if ($imageUri.StartsWith($script:CacheSharedRuntimeRoot, [StringComparison]::OrdinalIgnoreCase)) { 'shared-runtime' } else { 'shared-covers' }
                $imagePath = Get-CacheUrl -Scope $localScope -FileName $localFileName
            }
            else {
                $isSvg = $imageUri -match '\.svg(\?|$)'
                if ($isSvg) { $imageUri = Get-JwAbsoluteUrl -Source wol -Path $imageUri }
                $fileName = if ($isSvg) { "week-$Year-$Week-$(Get-SourceLanguageCode)-part-$PartNumber-study-logo-v2$AssetSuffix.svg" } else { "week-$Year-$Week-$(Get-SourceLanguageCode)-part-$PartNumber-study-image-v2$AssetSuffix.jpg" }
                try {
                    $imagePath = Save-RemoteAsset -Uri $imageUri -FileName $fileName -Scope (Get-MeetingCacheScope -Year $Year -Week $Week -Type 'midweek')
                    # If the freshly saved image is suspiciously small, it is probably a
                    # banner/badge/403 HTML page rather than the chapter illustration.
                    # Use the official JW logo instead so the study slide is presentable.
                    if ($imagePath -and -not $isSvg -and -not $probeConfirmedChapterImage) {
                        try {
                            $justSaved = Join-Path $script:AppRoot ($imagePath.TrimStart('/').Replace('/', '\'))
                            $savedBytes = (Get-Item -LiteralPath $justSaved -ErrorAction SilentlyContinue).Length
                            if ($savedBytes -lt 8192 -or $null -eq $savedBytes) {
                                Remove-Item -LiteralPath $justSaved -Force -ErrorAction SilentlyContinue
                                $logoPath = Ensure-JwLogoCache
                                if ($logoPath) { $imagePath = Get-CacheUrl -Scope 'shared-runtime' -FileName 'jw-logo.svg' }
                            }
                        }
                        catch { }
                    }
                }
                catch {
                    $imagePath = $null
                }
            }
        }
        $studyMedia = @(Save-OrderedMeetingMedia -Candidates @(Get-OrderedHtmlMediaCandidates -Html $studyHtml -SourceUrl $studyUrl) -Year $Year -Week $Week -Type 'midweek' -BaseId ("study-$PartNumber$AssetSuffix"))
        foreach ($studyMediaItem in @($studyMedia)) {
            if ([string]$studyMediaItem.type -eq 'image') { $studyMediaItem.role = 'study-image' }
            elseif ([string]$studyMediaItem.type -eq 'video') { $studyMediaItem.role = 'study-video' }
        }
        $studyImages = [System.Collections.Generic.List[object]]::new()
        if ($imagePath) {
            [void]$studyImages.Add([pscustomobject]@{ path = [string]$imagePath; sourceUrl = $studyUrl; title = $title; description = $title; caption = $title; groupTitle = $book; role = 'study-image'; sourceOrder = 0; sourcePosition = 0; displayOrder = 0; occurrence = 1 })
        }
        $primaryMediaSkipped = $false
        foreach ($studyItem in @($studyMedia | Where-Object { $_.type -eq 'image' -and $_.url })) {
            if (-not $primaryMediaSkipped -and $imagePath -and (($studyItem.url -eq $imagePath) -or ($imageUri -and [string]$studyItem.canonicalUrl -eq [string]$imageUri))) { $primaryMediaSkipped = $true; continue }
            if (@($studyImages | Where-Object { [string]$_.path -eq [string]$studyItem.url }).Count) { continue }
            [void]$studyImages.Add([pscustomobject]@{
                path = [string]$studyItem.url; sourceUrl = [string]$studyItem.sourceUrl; canonicalUrl = [string]$studyItem.canonicalUrl
                title = [string]$studyItem.title; description = [string]$studyItem.description; groupTitle = [string]$studyItem.groupTitle
                paragraph = [string]$studyItem.paragraph; referenceText = [string]$studyItem.referenceText
                caption = [string]$studyItem.caption; paragraphId = [string]$studyItem.paragraphId
                role = 'study-image'; sourceOrder = [int]$studyItem.sourceOrder; sourcePosition = [int]$studyItem.sourcePosition; displayOrder = [int]$studyItem.displayOrder; occurrence = [int]$studyItem.occurrence
            })
        }
        $primary = [pscustomobject]@{
            book = $book
            chapter = $chapter
            subject = $subject
            title = $title
            sourceUrl = $studyUrl
            documentId = $documentId
            imagePath = $imagePath
            images = $studyImages.ToArray()
            media = $studyMedia
        }
        if ([string]::IsNullOrWhiteSpace($AssetSuffix)) {
            $materialUrls = [System.Collections.Generic.List[string]]::new()
            foreach ($link in [regex]::Matches($PartHtml, '(?i)href="(?<url>/[^\"]*/wol/pc/[^\"]+)"')) {
                $url = [System.Net.WebUtility]::HtmlDecode($link.Groups['url'].Value)
                if (-not $materialUrls.Contains($url)) { [void]$materialUrls.Add($url) }
            }
            $materials = [System.Collections.Generic.List[object]]::new()
            # Keep a value copy in the collection. Adding $primary itself
            # would make primary.materials point back to primary recursively.
            [void]$materials.Add([pscustomobject]@{
                book = $primary.book
                chapter = $primary.chapter
                subject = $primary.subject
                title = $primary.title
                sourceUrl = $primary.sourceUrl
                documentId = $primary.documentId
                imagePath = $primary.imagePath
                images = @($primary.images)
                media = @($primary.media)
            })
            for ($materialIndex = 1; $materialIndex -lt $materialUrls.Count; $materialIndex++) {
                $secondary = Get-StudyDetails -PartHtml ('href="{0}"' -f $materialUrls[$materialIndex]) -Year $Year -Week $Week -PartNumber $PartNumber -AssetSuffix ("-{0}" -f ($materialIndex + 1))
                if ($secondary) {
                    if ([string]::IsNullOrWhiteSpace([string]$secondary.book)) { $secondary.book = $book }
                    [void]$materials.Add($secondary)
                }
            }
            $primary | Add-Member -NotePropertyName materials -NotePropertyValue @($materials.ToArray()) -Force
            $additionalTitle = @($materials | Select-Object -Skip 1 | Where-Object { -not [string]::IsNullOrWhiteSpace([string]$_.title) } | Select-Object -First 1)
            if ([string]::IsNullOrWhiteSpace([string]$primary.title) -and $additionalTitle.Count) {
                $primary.title = [string]$additionalTitle[0].title
            }
        }

        $firstStudyVideo = @($studyMedia | Where-Object { $_.type -eq 'video' -and $_.url } | Select-Object -First 1)
        if ($firstStudyVideo.Count) {
            $primary | Add-Member -NotePropertyName videoUrl -NotePropertyValue ([string]$firstStudyVideo[0].url) -Force
            $primary | Add-Member -NotePropertyName videoPoster -NotePropertyValue ([string]$firstStudyVideo[0].poster) -Force
        }

        return $primary
    }
    catch {
        Write-Warning "Não foi possível complementar o Estudo Bíblico: $($_.Exception.Message)"
        return $null
    }
}

function Get-SectionKey {
    param([string]$Section)
    return Get-SourceSectionKey -Section $Section
}

function Add-LegacyMeetingParts {
    param(
        [string]$ArticleHtml,
        [int]$Year,
        [int]$Week,
        [System.Collections.Generic.List[object]]$Parts,
        [string]$SourceUrl = ''
    )

    # Before the numbered h3 layout, WOL published meeting items as p.so
    # entries inside section lists. Read that shape as a fallback only; the
    # current parser remains the source of truth whenever it finds parts.
    $sectionMatches = [regex]::Matches($ArticleHtml, '(?is)<h2\b[^>]*>(?<value>.*?)</h2>')
    $sections = foreach ($match in $sectionMatches) {
        $text = ConvertTo-PlainText -Html $match.Groups['value'].Value
        if ((Get-SourceSectionKey -Section $text) -ne 'neutral') {
            [pscustomobject]@{ index = $match.Index; text = $text }
        }
    }
    $itemMatches = [regex]::Matches($ArticleHtml, '(?is)<p\b[^>]*class="[^"]*\b(?:so|su)\b[^"]*"[^>]*>(?<value>.*?)</p>')
    foreach ($item in $itemMatches) {
        $sectionMatch = @($sections | Where-Object { $_.index -lt $item.Index } | Select-Object -Last 1)
        if (-not $sectionMatch) { continue }
        $section = [string]$sectionMatch[0].text
        $raw = ConvertTo-PlainText -Html $item.Groups['value'].Value
        $raw = ($raw -replace '\s+', ' ').Trim()
        if ([string]::IsNullOrWhiteSpace($raw)) { continue }
        if (Test-SourceNonProgramText -Text $raw) { continue }

        $duration = ''
        $title = $raw
        $detail = ''
        $titleMatch = [regex]::Match($raw, '^(?<title>.+?)(?::|\s+)\((?<duration>[^)]+)\)\s*(?<detail>.*)$')
        if (-not $titleMatch.Success) {
            $titleMatch = [regex]::Match($raw, '^(?<title>.+?):\s*(?<detail>.*)$')
        }
        if ($titleMatch.Success) {
            $title = $titleMatch.Groups['title'].Value.Trim().TrimEnd(':').Trim(' ', '“', '”', '"')
            if ($titleMatch.Groups['duration'].Success) { $duration = $titleMatch.Groups['duration'].Value.Trim() }
            $detail = $titleMatch.Groups['detail'].Value.Trim()
        }
        else {
            $durationMatch = [regex]::Match($raw, '\((?<duration>[^)]+)\)\s*(?<detail>.*)$')
            if ($durationMatch.Success) {
                $duration = $durationMatch.Groups['duration'].Value.Trim()
                $title = $raw.Substring(0, $durationMatch.Index).Trim().TrimEnd(':').Trim(' ', '“', '”', '"')
                $detail = $durationMatch.Groups['detail'].Value.Trim()
            }
        }
        if ([string]::IsNullOrWhiteSpace($title)) { continue }
        $number = $Parts.Count + 1
        $isStudy = $title -match '(?i)^Estudo\s+bíblico\s+de\s+congregação'
        $contentHtml = $item.Groups['value'].Value
        $partProgress = [Math]::Min(82, 44 + ($number * 4))
        Write-PreparationProgress -Progress $partProgress -Message "Preparando a parte $number da programação..."
        $study = if ($isStudy) { Get-StudyDetails -PartHtml $contentHtml -Year $Year -Week $Week -PartNumber $number } else { $null }
        $partMedia = @(Save-OrderedMeetingMedia -Candidates @(Get-OrderedHtmlMediaCandidates -Html $contentHtml -SourceUrl $SourceUrl) -Year $Year -Week $Week -Type 'midweek' -BaseId "legacy-part-$number" -BaseOrder $item.Index)
        $imageUri = if ($study -and $study.imagePath) { $null } elseif ($isStudy) {
            # For the Bible study, never fall back to the listing thumbnail.
            # Hand the editor the JW logo as a last resort instead of a tiny
            # placeholder.
            $studyLogo = Join-Path $script:CacheSharedRuntimeRoot 'jw-logo.svg'
            if (Test-Path -LiteralPath $studyLogo -PathType Leaf) { $studyLogo } else { $null }
        } else { Get-FirstImageUri -Html $contentHtml }
        $imagePath = if ($study -and $study.imagePath) {
            $study.imagePath
        }
        elseif ($imageUri) {
            Save-RemoteAsset -Uri $imageUri -FileName "week-$Year-$Week-$(Get-SourceLanguageCode)-part-$number-image.jpg" -Scope (Get-MeetingCacheScope -Year $Year -Week $Week -Type 'midweek')
        }
        $firstLegacyVideo = @($partMedia | Where-Object { $_.type -eq 'video' -and $_.url } | Select-Object -First 1)
        [void]$Parts.Add([pscustomobject]@{
            id = "part-$number"
            number = $number
            editorialOrder = $item.Index
            section = $section
            sectionKey = Get-SectionKey -Section $section
            title = "$number. $title"
            duration = $duration
            detail = $detail
            imagePath = $imagePath
            study = $study
                images = @($(if ($study) { @($study.images | Where-Object { $_ }) } else { @() })) + @($partMedia | Where-Object { $_ -and $_.type -eq 'image' })
                media = @($(if ($study) { @($study.media | Where-Object { $_ }) } else { @() })) + @($partMedia | Where-Object { $_ })
            videoUrl = if ($firstLegacyVideo.Count) { [string]$firstLegacyVideo[0].url } else { '' }
            videoPoster = if ($firstLegacyVideo.Count) { [string]$firstLegacyVideo[0].poster } else { '' }
        })
    }
}

function Get-SourceCommentsSeconds {
    # "Cântico 15 e oração | Comentários iniciais (1 min.)" -> 60. Returns 0 when the page has no such line.
    param([string]$Html, [string]$PatternName = 'openingCommentsPatterns')

    foreach ($pattern in @(Get-SourceSemanticPatterns -Name $PatternName)) {
        foreach ($paragraph in @([regex]::Matches($Html, '(?is)<(?:p|h[1-4])\b[^>]*>(?<value>.*?)</(?:p|h[1-4])>'))) {
            $text = ConvertTo-PlainText -Html $paragraph.Groups['value'].Value
            $match = [regex]::Match($text, "(?i)$pattern[^()]*\(\s*(?<minutes>\d+)\s*(?:min|minutos|minutes)")
            if ($match.Success) { return ([int]$match.Groups['minutes'].Value) * 60 }
        }
    }
    return 0
}

function Get-MeetingData {
    param(
        [ValidateRange(2000, 2100)]
        [int]$Year,
        [ValidateRange(1, 53)]
        [int]$Week
    )

    $listingUrls = Get-SourceRouteCandidates -Source wol -Templates $script:JwSourceRegistry.wol.meetingPaths -Values @{
        wolPath = [string]$script:SourceProfile.wolPath
        library = [string]$script:SourceProfile.wolLibrary
        year = $Year
        week = $Week
    }
    Write-Host "Consultando WOL: semana $Week de $Year..."
    Write-PreparationProgress -Progress 18 -Message "Consultando a página da semana $Week/$Year..."
    $articlePrefix = "/$($script:SourceProfile.wolPath)/d/$($script:SourceProfile.wolLibrary)/"
    $listingValidator = {
        param($content, $resolvedRequest)
        $articlePattern = '(?is)href="(?<href>{0}\d+)"' -f [regex]::Escape($articlePrefix)
        if (-not [regex]::IsMatch($content, $articlePattern)) { return $false }
        $plain = ConvertTo-PlainText -Html $content
        $weekMarker = [regex]::Match($plain, '(?i)\b(?:week|semana)\s*0*(?<week>\d{1,2})\b')
        if ($weekMarker.Success -and [int]$weekMarker.Groups['week'].Value -ne $Week) { return $false }
        if ($weekMarker.Success) {
            $yearMarker = [regex]::Match($plain, '(?i)\b(?<year>20\d{2})\b')
            if ($yearMarker.Success -and [int]$yearMarker.Groups['year'].Value -ne $Year) { return $false }
        }
        return $true
    }
    $listingHtml = Get-RemoteText -Uri $listingUrls -Source 'wol' -Validator $listingValidator
    Write-PreparationProgress -Progress 30 -Message 'Localizando a programação oficial...'

    $articlePattern = '<a\b[^>]*href="(?<href>{0}\d+)"[^>]*class="[^"]*\btoday\b[^"]*"' -f [regex]::Escape($articlePrefix)
    $articleMatch = [regex]::Match(
        $listingHtml,
        $articlePattern,
        [Text.RegularExpressions.RegexOptions]::IgnoreCase
    )
    if (-not $articleMatch.Success) {
        $articleMatch = [regex]::Match($listingHtml, ('href="(?<href>{0}\d+)"' -f [regex]::Escape($articlePrefix)))
    }
    if (-not $articleMatch.Success) {
        throw 'A página da semana não trouxe o programa de Vida e Ministério.'
    }

    $articleUrl = Get-JwAbsoluteUrl -Source wol -Path $articleMatch.Groups['href'].Value
    $articleHtml = Get-RemoteText -Uri $articleUrl -Source 'wol'
    Write-PreparationProgress -Progress 42 -Message 'Lendo partes, durações e referências...'
    $dateMatch = [regex]::Match($articleHtml, '(?is)<h1\b[^>]*>(?<value>.*?)</h1>')
    $dateRange = ConvertTo-PlainText -Html $dateMatch.Groups['value'].Value

    $headingMatches = [regex]::Matches($articleHtml, '(?is)<h(?<level>[23])\b[^>]*>(?<value>.*?)</h[23]>')
    $bibleReading = ''
    $section = ''
    $parts = [System.Collections.Generic.List[object]]::new()

    for ($index = 0; $index -lt $headingMatches.Count; $index++) {
        $heading = $headingMatches[$index]
        $headingText = ConvertTo-PlainText -Html $heading.Groups['value'].Value
        $level = $heading.Groups['level'].Value

        if ((Get-SourceSectionKey -Section $headingText) -ne 'neutral') {
            $section = $headingText
            continue
        }

        if ($level -eq '2') {
            if ([string]::IsNullOrWhiteSpace($bibleReading)) {
                $bibleReading = $headingText
            }
            continue
        }

        if ($headingText -notmatch '^\d+\.\s+') {
            continue
        }

        $contentStart = $heading.Index + $heading.Length
        $contentEnd = if ($index + 1 -lt $headingMatches.Count) { $headingMatches[$index + 1].Index } else { $articleHtml.Length }
        $contentHtml = $articleHtml.Substring($contentStart, $contentEnd - $contentStart)
        $firstParagraph = [regex]::Match($contentHtml, '(?is)<p\b[^>]*>(?<value>.*?)</p>')
        $rawDetail = ConvertTo-PlainText -Html $firstParagraph.Groups['value'].Value
        $duration = ''
        $detail = $rawDetail
        $detailMatch = [regex]::Match($rawDetail, '^\((?<duration>[^)]+)\)\s*(?<detail>.*)$')
        if ($detailMatch.Success) {
            $duration = $detailMatch.Groups['duration'].Value.Trim()
            $detail = $detailMatch.Groups['detail'].Value.Trim()
        }

        $number = $parts.Count + 1
        $partProgress = if ($headingMatches.Count) { 44 + [Math]::Floor((($index + 1) / $headingMatches.Count) * 38) } else { 55 }
        Write-PreparationProgress -Progress $partProgress -Message "Preparando a parte $number da programação..."
        $studyTitle = $headingText -replace '^\d+\.\s*', ''
        $study = if (Test-SourceSemanticText -Text $studyTitle -Name 'studyPartPatterns') { Get-StudyDetails -PartHtml $contentHtml -Year $Year -Week $Week -PartNumber $number } else { $null }
        $partCandidates = @(Get-OrderedHtmlMediaCandidates -Html $contentHtml -SourceUrl $articleUrl)
        $partMedia = @(Save-OrderedMeetingMedia -Candidates $partCandidates -Year $Year -Week $Week -Type 'midweek' -BaseId "part-$number" -BaseOrder $contentStart)
        $imagePath = if ($study -and $study.imagePath) { [string]$study.imagePath } else { [string](@($partMedia | Where-Object { $_.type -eq 'image' -and $_.url } | Select-Object -First 1).url) }
        if (-not $imagePath) {
            $imageUri = Get-FirstImageUri -Html $contentHtml
            if ($imageUri) {
                try { $imagePath = Save-RemoteAsset -Uri $imageUri -FileName "week-$Year-$Week-$(Get-SourceLanguageCode)-part-$number-image.jpg" -Scope (Get-MeetingCacheScope -Year $Year -Week $Week -Type 'midweek') } catch { }
            }
        }
        $combinedMedia = @($(if ($study) { @($study.media | Where-Object { $_ }) } else { @() })) + @($partMedia | Where-Object { $_ })
        $firstVideo = @($combinedMedia | Where-Object { $_.type -eq 'video' -and $_.url } | Select-Object -First 1)
        $partImages = @($(if ($study) { @($study.images | Where-Object { $_ }) } else { @() })) + @($partMedia | Where-Object { $_ -and $_.type -eq 'image' })
        $part = [pscustomobject]@{
                id = "part-$number"
                number = $number
                editorialOrder = $contentStart
                section = $section
                sectionKey = Get-SectionKey -Section $section
                title = $headingText
                duration = $duration
                detail = $detail
                imagePath = $imagePath
                study = $study
                images = $partImages
                media = $combinedMedia
                videoUrl = if ($firstVideo.Count) { [string]$firstVideo[0].url } else { '' }
                videoPoster = if ($firstVideo.Count) { [string]$firstVideo[0].poster } else { '' }
            }
        [void]$parts.Add($part)
    }

    if (-not (@($parts | Where-Object { Test-SourceSemanticText -Text ([string]$_.title -replace '^\d+\.\s*', '') -Name 'studyPartPatterns' }).Count)) {
        Add-LegacyMeetingParts -ArticleHtml $articleHtml -Year $Year -Week $Week -Parts $parts -SourceUrl $articleUrl
    }

    $songs = [System.Collections.Generic.List[object]]::new()
    $songOccurrence = 0
    foreach ($paragraph in @([regex]::Matches($articleHtml, '(?is)<(?:p|h[23])\b[^>]*>(?<value>.*?)</(?:p|h[23])>'))) {
        $songText = ConvertTo-PlainText -Html $paragraph.Groups['value'].Value
        $songNumber = Get-SourceSongNumber -Text $songText
        if ($songNumber -le 0) { continue }
        $songOccurrence++
        $songMedia = Get-MediaUrl -PubCode 'sjjm' -Track $songNumber
        [void]$songs.Add([pscustomobject]@{
            number = $songNumber
            occurrence = $songOccurrence
            sourceOrder = [int]$paragraph.Index
            title = "$(Get-SourceLabel -Name 'song' -Fallback 'Song') $songNumber"
            duration = if ($songMedia) { [double]$songMedia.Duration } else { 0 }
            videoUrl = if ($songMedia) { [string]$songMedia.VideoUrl } else { '' }
            videoPoster = if ($songMedia) { [string]$songMedia.PosterUrl } else { '' }
            sourceUrl = $articleUrl
            canonicalUrl = if ($songMedia) { [string]$songMedia.canonicalUrl } else { '' }
        })
    }

    if ([string]::IsNullOrWhiteSpace($dateRange) -or [string]::IsNullOrWhiteSpace($bibleReading) -or $parts.Count -eq 0) {
        throw 'O formato da página do programa mudou e não pôde ser interpretado.'
    }

    Write-PreparationProgress -Progress 86 -Message 'Baixando e analisando a capa da apostila...'
    $publication = Get-PublicationInfo -ListingHtml $listingHtml -Year $Year -Week $Week
    Write-PreparationProgress -Progress 96 -Message 'Validando imagens e links dos materiais...'

    $meetingType = 'midweek'

    $meeting = [pscustomobject]@{
        year = $Year
        week = $Week
        type = $meetingType
        dateRange = $dateRange
        bibleReading = $bibleReading.ToUpperInvariant()
        publication = $publication
        sourceUrl = $articleUrl
        program = $parts.ToArray()
        songs = $songs.ToArray()
        openingCommentsSeconds = (Get-SourceCommentsSeconds -Html $articleHtml -PatternName 'openingCommentsPatterns')
        fetchedAt = (Get-Date).ToString('o')
        language = Get-SourceLanguageCode
        watchtower = $null
    }
    [void](Update-OfficialMediaLibrary -Meeting $meeting)
    return $meeting
}
