# Source definitions live here so a changed public route is isolated from parsers and renderers.
$script:JwSourceRegistry = [pscustomobject]@{
    resolverVersion = '2026.09.8.2'
    wol = [pscustomobject]@{
        host = 'https://wol.jw.org'
        hosts = @('https://wol.jw.org', 'https://www.jw.org')
        meetingPaths = @(
            '/{wolPath}/meetings/{library}/{year}/{week}',
            '/{wolPath}/meetings/{library}/{year}/{week}/',
            '/{wolPath}/meetings/{library}/{year}/{week}?output=1'
        )
        documentPath = '/{wolPath}/d/{library}/{documentId}'
        catalogDocuments = [pscustomobject]@{
            current = '1200270068'
            currentGuide = '1200270070'
            historical = '1200106368'
            historicalGuide = '1200106367'
        }
    }
    jw = [pscustomobject]@{
        host = 'https://www.jw.org'
        hosts = @('https://www.jw.org')
        finderPath = '/finder'
        catalogFinderPath = '/finder?wtlocale={writtenLanguage}&docid={documentId}&srctype=wol&srcid=share'
    }
    cdn = [pscustomobject]@{
        host = 'https://b.jw-cdn.org'
        hosts = @('https://b.jw-cdn.org', 'https://cms-imgp.jw-cdn.org')
        mediaPath = '/apis/pub-media/GETPUBMEDIALINKS'
    }
    playlist = [pscustomobject]@{ schemaVersions = @(14, 15, 16) }
}

function Get-SourceLanguageConfig {
    if ($script:LanguageConfig -and $script:LanguageConfig.profiles) {
        return $script:LanguageConfig
    }
    return $null
}

function Get-ConfiguredSourceLanguages {
    $config = Get-SourceLanguageConfig
    if (-not $config) { return @('pt') }
    return @($config.profiles.PSObject.Properties | ForEach-Object { [string]$_.Name })
}

function Get-DefaultSourceLanguage {
    $config = Get-SourceLanguageConfig
    $candidate = if ($config) { [string]$config.defaultLanguage } else { 'pt' }
    if ($candidate -in (Get-ConfiguredSourceLanguages)) { return $candidate }
    return 'pt'
}

function Get-SourceProfile {
    param([string]$Language = '')

    $requested = if ($Language) { $Language.ToLowerInvariant() } elseif ($script:ActiveSourceLanguage) { [string]$script:ActiveSourceLanguage } elseif ($script:State -and $script:State.settings -and (Test-Property -Object $script:State.settings -Name 'sourceLanguage')) { [string]$script:State.settings.sourceLanguage } else { Get-DefaultSourceLanguage }
    $config = Get-SourceLanguageConfig
    if ($config -and $config.profiles.PSObject.Properties[$requested]) {
        return $config.profiles.PSObject.Properties[$requested].Value
    }
    if ($script:SourceProfile) { return $script:SourceProfile }
    throw "Idioma de fonte não configurado: $requested."
}

function Set-SourceLanguageProfile {
    param([string]$Language)

    $normalized = ([string]$Language).ToLowerInvariant()
    if ($normalized -notin (Get-ConfiguredSourceLanguages)) {
        throw "Idioma de fonte não configurado: $Language."
    }
    $script:SourceProfile = Get-SourceProfile -Language $normalized
    $script:ActiveSourceLanguage = $normalized
    return $normalized
}

function Get-SourceLanguageCode {
    if ($script:ActiveSourceLanguage) {
        return ([string]$script:ActiveSourceLanguage).ToLowerInvariant()
    }
    if ($script:State -and $script:State.settings -and (Test-Property -Object $script:State.settings -Name 'sourceLanguage')) {
        return ([string]$script:State.settings.sourceLanguage).ToLowerInvariant()
    }
    return Get-DefaultSourceLanguage
}

function Get-SourceMediaLanguageCodes {
    param([string]$Language = '')

    $profile = Get-SourceProfile -Language $Language
    $codes = @([string]$profile.writtenLanguage) + @($profile.mediaLanguageAliases | ForEach-Object { [string]$_ }) + @($profile.legacyMediaLanguageAliases | ForEach-Object { [string]$_ })
    return @($codes | Where-Object { -not [string]::IsNullOrWhiteSpace($_) } | Select-Object -Unique)
}

function Get-SourceSemanticPatterns {
    param([string]$Name)

    $semantic = (Get-SourceProfile).semantic
    if (-not $semantic -or -not (Test-Property -Object $semantic -Name $Name)) { return @() }
    return @($semantic.PSObject.Properties[$Name].Value | ForEach-Object { [string]$_ } | Where-Object { $_ })
}

function Test-SourceSemanticText {
    param([string]$Text, [string]$Name)

    foreach ($pattern in @(Get-SourceSemanticPatterns -Name $Name)) {
        if ($Text -match "(?i)$pattern") { return $true }
    }
    return $false
}

function Get-SourceSectionKey {
    param([string]$Section)

    $sections = (Get-SourceProfile).semantic.sections
    if (-not $sections) { return 'neutral' }
    foreach ($property in @($sections.PSObject.Properties)) {
        foreach ($pattern in @($property.Value)) {
            if ($Section -match "(?i)$pattern") { return [string]$property.Name }
        }
    }
    return 'neutral'
}

function Get-SourceLabel {
    param([string]$Name, [string]$Fallback = '')

    $labels = (Get-SourceProfile).labels
    if ($labels -and (Test-Property -Object $labels -Name $Name) -and -not [string]::IsNullOrWhiteSpace([string]$labels.$Name)) {
        return [string]$labels.$Name
    }
    return $Fallback
}

function Get-SourceMonthNumber {
    param([string]$Month)

    $months = (Get-SourceProfile).monthNames
    $key = ([string]$Month).ToLowerInvariant()
    if ($months -and (Test-Property -Object $months -Name $key)) { return [int]$months.$key }
    return 0
}

function Get-SourcePeriodText {
    param([int]$Month, [int]$Year)

    $profile = Get-SourceProfile
    $pairs = $profile.periodPairs
    $pair = if ($pairs -and (Test-Property -Object $pairs -Name ([string]$Month))) { [string]$pairs.PSObject.Properties[[string]$Month].Value } else { '' }
    if ($pair) { return "$pair $Year" }
    $monthName = [string](@($profile.monthNames.PSObject.Properties | Where-Object { [int]$_.Value -eq $Month } | Select-Object -First 1).Name)
    if ($monthName) { return "$monthName $Year" }
    return [string]$Year
}

function Get-SourceWorkbookPaths {
    $profile = Get-SourceProfile
    $paths = @($profile.meetingWorkbookPaths) + @($profile.legacyMeetingWorkbookPaths)
    return @($paths | ForEach-Object { [string]$_ } | Where-Object { $_ } | Select-Object -Unique)
}

function Get-SourceSongNumber {
    param([string]$Text)

    foreach ($pattern in @(Get-SourceSemanticPatterns -Name 'songPatterns')) {
        $match = [regex]::Match($Text, "(?i)$pattern\s*(?<number>\d+)")
        if ($match.Success) { return [int]$match.Groups['number'].Value }
    }
    return 0
}

function Test-SourceNonProgramText {
    param([string]$Text)

    foreach ($pattern in @(Get-SourceSemanticPatterns -Name 'nonProgramPatterns')) {
        if ($Text -match "(?i)^(?:$pattern)") { return $true }
    }
    return $false
}

function Get-JwAbsoluteUrl {
    param([ValidateSet('wol', 'jw', 'cdn')][string]$Source, [string]$Path)
    if ([string]::IsNullOrWhiteSpace($Path)) { return '' }
    if ($Path -match '^https?://') { return ConvertTo-CanonicalJwUrl $Path }
    return Get-SourceHostUrl -Source $Source -Path $Path
}

function Get-JwAbsoluteUrls {
    param([ValidateSet('wol', 'jw', 'cdn')][string]$Source, [string[]]$Paths)

    $urls = [System.Collections.Generic.List[string]]::new()
    foreach ($path in @($Paths)) {
        $url = Get-JwAbsoluteUrl -Source $Source -Path $path
        if ($url -and -not $urls.Contains($url)) { [void]$urls.Add($url) }
    }
    return $urls.ToArray()
}

function Get-SourceRouteCandidates {
    param(
        [ValidateSet('wol', 'jw', 'cdn')][string]$Source,
        [string[]]$Templates,
        [hashtable]$Values = @{}
    )

    $paths = foreach ($template in @($Templates)) {
        $path = [string]$template
        foreach ($key in $Values.Keys) {
            $path = $path.Replace('{' + [string]$key + '}', [string]$Values[$key])
        }
        $path
    }
    $urls = [System.Collections.Generic.List[string]]::new()
    foreach ($path in @($paths)) {
        foreach ($sourceHost in @(Get-SourceHosts -Source $Source)) {
            $url = Get-SourceHostUrl -Source $Source -HostName $sourceHost -Path $path
            if ($url -and -not $urls.Contains($url)) { [void]$urls.Add($url) }
        }
    }
    return $urls.ToArray()
}

function Get-ObjectPropertyValue {
    param([object]$Object, [string[]]$Names)
    if (-not $Object) { return $null }
    foreach ($name in $Names) {
        if ($Object -is [System.Collections.IDictionary]) {
            if ($Object.ContainsKey($name)) { return $Object[$name] }
        }
        if (Test-Property -Object $Object -Name $name) { return $Object.$name }
        $property = @($Object.PSObject.Properties | Where-Object { $_.Name -ieq $name } | Select-Object -First 1)
        if ($property.Count) { return $property[0].Value }
    }
    return $null
}

function Get-SourceHosts {
    param([ValidateSet('wol', 'jw', 'cdn')][string]$Source)

    $entry = $script:JwSourceRegistry.$Source
    $hosts = @([string]$entry.host) + @($entry.hosts | ForEach-Object { [string]$_ })
    return @($hosts | Where-Object { $_ } | ForEach-Object { $_.TrimEnd('/') } | Select-Object -Unique)
}

function Get-SourceHostUrl {
    param(
        [ValidateSet('wol', 'jw', 'cdn')][string]$Source,
        [string]$HostName,
        [string]$Path
    )

    if ([string]::IsNullOrWhiteSpace($Path)) { return '' }
    if ($Path -match '^https?://') { return ConvertTo-CanonicalJwUrl $Path }
    $base = if ($HostName) { $HostName.TrimEnd('/') } else { ([string]$script:JwSourceRegistry.$Source.host).TrimEnd('/') }
    return ConvertTo-CanonicalJwUrl ($base + '/' + $Path.TrimStart('/'))
}

function Get-SourceRequestCandidates {
    param([object]$Uri, [ValidateSet('wol', 'jw', 'cdn', 'remote')][string]$Source = 'remote')

    $urls = [System.Collections.Generic.List[string]]::new()
    foreach ($value in @($Uri)) {
        $requested = ConvertTo-CanonicalJwUrl ([string]$value)
        if (-not $requested) { continue }
        if (-not $urls.Contains($requested)) { [void]$urls.Add($requested) }
        if ($Source -eq 'remote') { continue }
        try {
            $uri = [uri]$requested
            foreach ($sourceHost in @(Get-SourceHosts -Source $Source)) {
                if ($uri.Host -ieq ([uri]$sourceHost).Host) { continue }
                $alternate = Get-SourceHostUrl -Source $Source -HostName $sourceHost -Path $uri.PathAndQuery
                if ($alternate -and -not $urls.Contains($alternate)) { [void]$urls.Add($alternate) }
            }
        }
        catch { }
    }
    return $urls.ToArray()
}

function Normalize-SourceUrlValue {
    param([string]$Value)

    if ([string]::IsNullOrWhiteSpace($Value)) { return '' }
    $normalized = [Net.WebUtility]::HtmlDecode([string]$Value).Trim()
    try { $normalized = [uri]::UnescapeDataString($normalized) } catch { }
    return $normalized.Trim()
}

function Get-SourceHtmlAttribute {
    param([string]$Attributes, [string[]]$Names)

    if ([string]::IsNullOrWhiteSpace($Attributes)) { return '' }
    foreach ($name in @($Names)) {
        if ([string]::IsNullOrWhiteSpace($name)) { continue }
        $pattern = '(?is)(?:^|\s)' + [regex]::Escape($name) + '\s*=\s*["''](?<value>[^"'']*)["'']'
        $match = [regex]::Match($Attributes, $pattern)
        if ($match.Success) { return Normalize-SourceUrlValue -Value $match.Groups['value'].Value }
    }
    return ''
}

function Get-SourceSetCandidates {
    param([string]$Value)

    $candidates = [System.Collections.Generic.List[object]]::new()
    foreach ($entry in @([string]$Value -split ',')) {
        $parts = @($entry.Trim() -split '\s+' | Where-Object { $_ })
        if (-not $parts.Count) { continue }
        $width = 0
        $density = 0.0
        if ($parts.Count -gt 1) {
            $descriptor = [string]$parts[1]
            if ($descriptor -match '^(?<width>\d+)w$') { $width = [int]$Matches['width'] }
            elseif ($descriptor -match '^(?<density>[0-9.]+)x$') { $density = [double]$Matches['density'] }
        }
        $url = Normalize-SourceUrlValue -Value $parts[0]
        if ($url) { [void]$candidates.Add([pscustomobject]@{ url = $url; width = $width; density = $density }) }
    }
    return @($candidates | Sort-Object @{ Expression = { [int]$_.width }; Descending = $true }, @{ Expression = { [double]$_.density }; Descending = $true })
}

function Test-SourceUrlAllowed {
    param([string]$Url, [ValidateSet('wol', 'jw', 'cdn', 'remote')][string]$Source = 'remote')

    $canonical = ConvertTo-CanonicalJwUrl -Url $Url
    if (-not $canonical) { return $false }
    try {
        $parsed = [uri]$canonical
        if ($Source -eq 'remote') { return $parsed.Scheme -eq 'https' }
        if ($parsed.Scheme -ne 'https') { return $false }
        return @((Get-SourceHosts -Source $Source) | ForEach-Object { ([uri]$_).Host }) -contains $parsed.Host
    }
    catch { return $false }
}

function Get-MeetingLanguageEvidence {
    param([object]$Meeting, [string]$Path = '')

    $declared = Get-ObjectPropertyValue -Object $Meeting -Names @('language', 'lang', 'locale')
    if ($declared) {
        $value = ([string]$declared).ToLowerInvariant()
        foreach ($code in @(Get-ConfiguredSourceLanguages)) {
            if ($value -eq $code -or $value.StartsWith("$code-")) { return $code }
        }
    }

    $publication = Get-ObjectPropertyValue -Object $Meeting -Names @('publication')
    $text = @(
        $Path
        (Get-ObjectPropertyValue -Object $Meeting -Names @('sourceUrl', 'url', 'canonicalUrl'))
        (Get-ObjectPropertyValue -Object $publication -Names @('sourceUrl', 'url', 'canonicalUrl'))
    ) -join ' '
    foreach ($code in @(Get-ConfiguredSourceLanguages)) {
        $profile = Get-SourceProfile -Language $code
        $markers = @([string]$profile.jwPath, [string]$profile.wolPath, [string]$profile.writtenLanguage) | Where-Object { $_ }
        foreach ($marker in $markers) {
            if ($text -match "(?i)(?:/|=)$([regex]::Escape([string]$marker))(?:/|&|$)") { return $code }
        }
    }
    return ''
}

function Add-SourceDiagnostic {
    param(
        [string]$Source,
        [string]$Route,
        [string]$Message,
        [string]$Field = '',
        [string]$Severity = 'warning'
    )
    if (-not $script:State) { return }
    if (-not (Test-Property -Object $script:State -Name 'sourceDiagnostics')) {
        $script:State | Add-Member -NotePropertyName sourceDiagnostics -NotePropertyValue @()
    }
    $duplicate = @($script:State.sourceDiagnostics | Where-Object {
        $_ -and [string]$_.source -eq $Source -and [string]$_.route -eq $Route -and
        [string]$_.field -eq $Field -and [string]$_.severity -eq $Severity -and [string]$_.message -eq $Message
    } | Select-Object -Last 1)[0]
    if ($duplicate) {
        $duplicate.at = (Get-Date).ToString('o')
        return
    }
    $entry = [pscustomobject]@{
        at = (Get-Date).ToString('o')
        source = $Source
        route = $Route
        field = $Field
        severity = $Severity
        message = $Message
        resolverVersion = $script:JwSourceRegistry.resolverVersion
    }
    $script:State.sourceDiagnostics = @($script:State.sourceDiagnostics + $entry | Select-Object -Last 50)
}

function Get-SourceOptions {
    if (-not $script:State -or -not $script:State.settings -or -not $script:State.settings.sourceOptions) {
        return [pscustomobject]@{
            officialFirst = $true
            allowPlaylist = $true
            jwLibraryMode = 'off'
            cacheRevalidateHours = 72
            wolCatalogMode = 'suggest'
            wolCatalogRefreshDays = 7
        }
    }
    return $script:State.settings.sourceOptions
}

function ConvertTo-CanonicalJwUrl {
    param([string]$Url)
    if ([string]::IsNullOrWhiteSpace($Url)) { return '' }
    try {
        $uri = [uri]$Url
        if ($uri.Scheme -notin @('http', 'https')) { return '' }
        $builder = [UriBuilder]::new($uri)
        $builder.Host = $builder.Host.ToLowerInvariant()
        if ($builder.Path.EndsWith('/') -and $builder.Path.Length -gt 1) { $builder.Path = $builder.Path.TrimEnd('/') }
        return $builder.Uri.AbsoluteUri
    }
    catch { return '' }
}

function Get-JwMediaCandidates {
    param([object]$Response, [string[]]$Language, [ValidateSet('video', 'audio', 'all')][string]$MediaType = 'video')
    $files = Get-ObjectPropertyValue -Object $Response -Names @('files', 'Files')
    if (-not $files) { return @() }
    foreach ($candidateLanguage in @($Language | Where-Object { $_ } | Select-Object -Unique)) {
        $languageFiles = Get-ObjectPropertyValue -Object $files -Names @($candidateLanguage)
        if (-not $languageFiles) { continue }
        $videoKeys = @('MP4', 'mp4', 'WEBM', 'webm', 'Video', 'video')
        $audioKeys = @('MP3', 'mp3', 'M4A', 'm4a', 'AAC', 'aac', 'OGG', 'ogg', 'Audio', 'audio')
        $keys = if ($MediaType -eq 'video') { $videoKeys } elseif ($MediaType -eq 'audio') { $audioKeys } else { $videoKeys + $audioKeys }
        $matches = [System.Collections.Generic.List[object]]::new()
        $seenKeys = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
        foreach ($key in $keys) {
            if (-not $seenKeys.Add([string]$key)) { continue }
            $value = Get-ObjectPropertyValue -Object $languageFiles -Names @($key)
            foreach ($item in @($value)) { if ($null -ne $item) { [void]$matches.Add($item) } }
        }
        if ($matches.Count) { return @($matches.ToArray()) }
    }
    return @()
}

function Get-JwPackageUrl {
    param([object]$Response, [string[]]$Language)

    $files = Get-ObjectPropertyValue -Object $Response -Names @('files', 'Files')
    if (-not $files) { return '' }
    foreach ($candidateLanguage in @($Language | Where-Object { $_ } | Select-Object -Unique)) {
        $languageFiles = Get-ObjectPropertyValue -Object $files -Names @($candidateLanguage)
        if (-not $languageFiles) { continue }
        $packages = Get-ObjectPropertyValue -Object $languageFiles -Names @('JWPUB', 'jwpub')
        $package = @($packages | Select-Object -First 1)[0]
        $file = Get-ObjectPropertyValue -Object $package -Names @('file', 'File')
        $url = ConvertTo-CanonicalJwUrl ([string](Get-ObjectPropertyValue -Object $file -Names @('url', 'Url')))
        if ($url) { return $url }
    }
    return ''
}

function Select-JwMediaVariant {
    param([object[]]$Candidates, [string]$Quality)
    if (-not $Candidates.Count) { return $null }
    $qualityOrder = @('1080p', '720p', '480p', '360p', '240p')
    $start = [array]::IndexOf($qualityOrder, $Quality)
    if ($start -lt 0) { $start = 0 }
    foreach ($label in $qualityOrder[$start..($qualityOrder.Count - 1)]) {
        $match = @($Candidates | Where-Object { [string](Get-ObjectPropertyValue -Object $_ -Names @('label', 'Label')) -eq $label } | Select-Object -First 1)
        if ($match.Count) { return $match[0] }
    }
    return @($Candidates | Where-Object { [string](Get-ObjectPropertyValue -Object $_ -Names @('title', 'Title')) -notmatch '(?i)audiodescri' } | Select-Object -First 1)[0]
}

function Resolve-JwMedia {
    param(
        [string]$PubCode = '',
        [int]$Track = 0,
        [string]$Issue = '',
        [string]$DocumentId = '',
        [string]$Language = ''
    )
    $language = if ($Language) { $Language } elseif ($script:SourceProfile.writtenLanguage) { [string]$script:SourceProfile.writtenLanguage } else { 'T' }
    $languageAliases = if ($Language) { @($Language) } else { Get-SourceMediaLanguageCodes }
    if (-not $DocumentId -and (-not $PubCode -or $Track -le 0)) { return $null }
    $query = [ordered]@{ langwritten = $language; txtCMSLang = $language; alllangs = '0'; output = 'json'; fileformat = 'MP4' }
    if ($DocumentId) { $query.docid = $DocumentId } else { $query.pub = $PubCode; $query.track = $Track }
    if ($Issue) { $query.issue = $Issue }
    $encoded = @($query.GetEnumerator() | ForEach-Object { '{0}={1}' -f $_.Key, [uri]::EscapeDataString([string]$_.Value) }) -join '&'
    $route = "$($script:JwSourceRegistry.cdn.host)$($script:JwSourceRegistry.cdn.mediaPath)?$encoded"
    try {
        $response = (Get-RemoteText -Uri $route -Source 'jw-cdn') | ConvertFrom-Json
        $variants = Get-JwMediaCandidates -Response $response -Language $languageAliases
        if (-not $variants.Count) {
            Add-SourceDiagnostic -Source 'jw-cdn' -Route $route -Field 'files' -Message 'A resposta de mídia não trouxe uma variante MP4 reconhecida.'
            return $null
        }
        $quality = if ($script:State -and $script:State.settings.videoQuality) { [string]$script:State.settings.videoQuality } else { '1080p' }
        $selected = Select-JwMediaVariant -Candidates $variants -Quality $quality
        $file = Get-ObjectPropertyValue -Object $selected -Names @('file', 'File')
        $url = ConvertTo-CanonicalJwUrl ([string](Get-ObjectPropertyValue -Object $file -Names @('url', 'Url')))
        if (-not $url) {
            Add-SourceDiagnostic -Source 'jw-cdn' -Route $route -Field 'file.url' -Message 'A variante de mídia não contém uma URL válida.'
            return $null
        }
        $trackImage = Get-ObjectPropertyValue -Object $selected -Names @('trackImage', 'TrackImage')
        $poster = ConvertTo-CanonicalJwUrl ([string](Get-ObjectPropertyValue -Object $trackImage -Names @('url', 'Url')))
        $title = [string](Get-ObjectPropertyValue -Object $selected -Names @('title', 'Title'))
        return [pscustomobject]@{
            Url = $url
            VideoUrl = $url
            Poster = $poster
            PosterUrl = $poster
            Duration = [double](Get-ObjectPropertyValue -Object $selected -Names @('duration', 'Duration'))
            Title = $title
            source = 'official'
            sourceUrl = $route
            canonicalUrl = $url
            resolvedAt = (Get-Date).ToString('o')
            resolverVersion = $script:JwSourceRegistry.resolverVersion
            language = $languageAliases[0]
            pubCode = $PubCode
            track = $Track
            documentId = $DocumentId
        }
    }
    catch {
        Add-SourceDiagnostic -Source 'jw-cdn' -Route $route -Message "Não foi possível resolver a mídia oficial: $($_.Exception.Message)"
        return $null
    }
}

function Test-ResolvedMeetingIdentity {
    param([object]$Meeting, [int]$Year, [int]$Week, [string]$Language = (Get-SourceLanguageCode), [switch]$Quiet)
    if (-not $Meeting) { return $false }
    $actualYear = 0
    $actualWeek = 0
    try {
        $actualYear = [int](Get-ObjectPropertyValue -Object $Meeting -Names @('year', 'yearNumber', 'calendarYear'))
        $actualWeek = [int](Get-ObjectPropertyValue -Object $Meeting -Names @('week', 'weekNumber', 'isoWeek'))
    }
    catch { }

    $expectedLanguage = ([string]$Language).ToLowerInvariant()
    $declaredLanguage = [string](Get-ObjectPropertyValue -Object $Meeting -Names @('language', 'lang', 'locale'))
    $declaredMatches = $false
    if ($declaredLanguage) {
        $declaredNormalized = $declaredLanguage.ToLowerInvariant()
        $declaredMatches = $declaredNormalized -eq $expectedLanguage -or $declaredNormalized.StartsWith("$expectedLanguage-")
    }
    $evidence = if ($actualYear -eq $Year -and $actualWeek -eq $Week) { Get-MeetingLanguageEvidence -Meeting $Meeting } else { '' }
    $languageMatches = $declaredMatches -or ($evidence -and $evidence -eq $expectedLanguage)
    $matches = $actualYear -eq $Year -and $actualWeek -eq $Week -and $languageMatches
    if (-not $matches -and -not $Quiet) {
        Add-SourceDiagnostic -Source 'meeting' -Route '' -Field 'identity' -Severity 'error' -Message "A fonte retornou uma reunião incompatível: recebido $actualWeek/$actualYear/$declaredLanguage (evidência $evidence), esperado $Week/$Year/$expectedLanguage. Os dados válidos foram preservados."
    }
    return $matches
}
