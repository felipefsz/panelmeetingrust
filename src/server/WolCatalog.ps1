# WOL catalog metadata is a secondary knowledge source. It never replaces
# validated weekly program data, media, or user edits.
$script:WolCatalogSchemaVersion = 1

function Get-WolCatalogRoot {
    $root = Join-Path $script:CacheSharedRoot 'wol-catalog'
    if (-not (Test-Path -LiteralPath $root -PathType Container)) {
        New-Item -ItemType Directory -Force -Path $root | Out-Null
    }
    return $root
}

function Get-WolCatalogPath {
    param([string]$Language = (Get-SourceLanguageCode))

    $code = ([string]$Language).ToLowerInvariant() -replace '[^a-z0-9-]', ''
    if (-not $code) { $code = Get-DefaultSourceLanguage }
    return Join-Path (Get-WolCatalogRoot) "$code.json"
}

function ConvertTo-WolCatalogText {
    param([string]$Html)

    if ([string]::IsNullOrWhiteSpace($Html)) { return '' }
    $value = [regex]::Replace($Html, '(?is)<(?:script|style)\b[^>]*>.*?</(?:script|style)>', ' ')
    $value = [regex]::Replace($value, '(?is)<br\s*/?>', ' ')
    $value = [regex]::Replace($value, '(?is)<[^>]+>', ' ')
    $value = [Net.WebUtility]::HtmlDecode($value)
    return ([regex]::Replace($value, '\s+', ' ')).Trim()
}

function Get-WolCatalogChecksum {
    param([object]$Value)

    $json = $Value | ConvertTo-Json -Depth 20 -Compress
    $bytes = [Text.Encoding]::UTF8.GetBytes($json)
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($sha.ComputeHash($bytes))).Replace('-', '').ToLowerInvariant() }
    finally { $sha.Dispose() }
}

function Get-WolCatalogDocumentIds {
    param([string]$Language = (Get-SourceLanguageCode))

    $profile = Get-SourceProfile -Language $Language
    $configured = if ($profile -and $profile.wolCatalog) { $profile.wolCatalog } else { $null }
    $defaults = $script:JwSourceRegistry.wol.catalogDocuments
    return [ordered]@{
        current = if ($configured -and $configured.currentAbbreviationsDocumentId) { [string]$configured.currentAbbreviationsDocumentId } else { [string]$defaults.current }
        historical = if ($configured -and $configured.historicalAbbreviationsDocumentId) { [string]$configured.historicalAbbreviationsDocumentId } else { [string]$defaults.historical }
    }
}

function Get-WolCatalogDocumentUrls {
    param(
        [ValidateSet('current', 'historical')][string]$Scope,
        [string]$Language = (Get-SourceLanguageCode)
    )

    return @((Get-WolCatalogDocumentCandidates -Scope $Scope -Language $Language) | ForEach-Object { [string]$_.url })
}

function Get-WolCatalogDocumentCandidates {
    param(
        [ValidateSet('current', 'historical')][string]$Scope,
        [string]$Language = (Get-SourceLanguageCode)
    )

    $profile = Get-SourceProfile -Language $Language
    $configured = if ($profile -and $profile.wolCatalog) { $profile.wolCatalog } else { $null }
    $specs = [System.Collections.Generic.List[object]]::new()
    $seenDocuments = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    $addSpec = {
        param([string]$DocumentId, [string]$Role, [int]$Priority)
        if ([string]::IsNullOrWhiteSpace($DocumentId)) { return }
        $key = "$Role|$DocumentId"
        if ($seenDocuments.Add($key)) {
            [void]$specs.Add([pscustomobject]@{ documentId = $DocumentId; role = $Role; priority = $Priority })
        }
    }

    if ($Scope -eq 'current') {
        & $addSpec ([string]$configured.currentAbbreviationsDocumentId) 'abbreviations' 0
        & $addSpec ([string]$configured.currentGuideDocumentId) 'guide' 0
    }
    else {
        & $addSpec ([string]$configured.historicalAbbreviationsDocumentId) 'abbreviations' 0
        & $addSpec ([string]$configured.historicalGuideDocumentId) 'guide' 0
        foreach ($documentId in @($configured.historicalFallbackAbbreviationsDocumentIds)) {
            & $addSpec ([string]$documentId) 'abbreviations' 1
        }
        foreach ($documentId in @($configured.historicalFallbackGuideDocumentIds)) {
            & $addSpec ([string]$documentId) 'guide' 1
        }
    }

    $candidates = [System.Collections.Generic.List[object]]::new()
    $seenUrls = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($spec in @($specs | Sort-Object priority, @{ Expression = { if ($_.role -eq 'abbreviations') { 0 } else { 1 } } })) {
        $values = @{
            wolPath = [string]$profile.wolPath
            library = [string]$profile.wolLibrary
            documentId = [string]$spec.documentId
        }
        foreach ($url in @(Get-SourceRouteCandidates -Source wol -Templates @($script:JwSourceRegistry.wol.documentPath) -Values $values)) {
            if ($seenUrls.Add([string]$url)) {
                [void]$candidates.Add([pscustomobject]@{ scope = $Scope; role = $spec.role; documentId = $spec.documentId; priority = $spec.priority; source = 'wol'; url = [string]$url })
            }
        }
        $finderValues = @{
            writtenLanguage = [string]$profile.writtenLanguage
            documentId = [string]$spec.documentId
        }
        foreach ($url in @(Get-SourceRouteCandidates -Source jw -Templates @($script:JwSourceRegistry.jw.catalogFinderPath) -Values $finderValues)) {
            if ($seenUrls.Add([string]$url)) {
                [void]$candidates.Add([pscustomobject]@{ scope = $Scope; role = $spec.role; documentId = $spec.documentId; priority = $spec.priority; source = 'jw'; url = [string]$url })
            }
        }
    }
    return @($candidates.ToArray())
}

function Test-WolCatalogDocumentIdentity {
    param(
        [Parameter(Mandatory)][string]$Html,
        [Parameter(Mandatory)][string]$DocumentId,
        [Parameter(Mandatory)][string]$Language
    )

    if ([string]::IsNullOrWhiteSpace($Html)) { return $false }
    $profile = Get-SourceProfile -Language $Language
    $docMatch = [regex]::Match($Html, '(?is)<input\b[^>]*\bid\s*=\s*["'']docId["''][^>]*\bvalue\s*=\s*["''](?<id>\d+)["'']')
    if (-not $docMatch.Success) {
        $docMatch = [regex]::Match($Html, '(?is)<input\b[^>]*\bvalue\s*=\s*["''](?<id>\d+)["''][^>]*\bid\s*=\s*["'']docId["'']')
    }
    if ($docMatch.Success -and $docMatch.Groups['id'].Value -ne $DocumentId) { return $false }
    $langMatch = [regex]::Match($Html, '(?is)<html\b[^>]*\blang\s*=\s*["''](?<lang>[A-Za-z-]+)["'']')
    if ($langMatch.Success -and -not $langMatch.Groups['lang'].Value.ToLowerInvariant().StartsWith(([string]$profile.jwPath).ToLowerInvariant())) { return $false }
    return $true
}

function ConvertFrom-WolCatalogHtml {
    param(
        [Parameter(Mandatory)][string]$Html,
        [Parameter(Mandatory)][ValidateSet('current', 'historical')][string]$Scope,
        [Parameter(Mandatory)][string]$Language,
        [string]$SourceUrl = ''
    )

    $entries = [System.Collections.Generic.List[object]]::new()
    $seen = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    $addEntry = {
        param([string]$Mnemonic, [string]$ShortTitle, [string]$FullTitle, [string]$Format, [string]$Copyright)
        $mnemonic = ([string]$Mnemonic).Trim()
        $shortTitle = ([string]$ShortTitle).Trim()
        $fullTitle = ([string]$FullTitle).Trim()
        if ($Scope -eq 'historical' -and [string]::IsNullOrWhiteSpace($Copyright)) {
            $titleForYear = if ($fullTitle) { $fullTitle } else { $shortTitle }
            $yearTail = [regex]::Match($titleForYear, '(?s)\s+(?<years>\d{4}(?:\s*[,;]\s*\d{4})*)$')
            if ($yearTail.Success) {
                $Copyright = $yearTail.Groups['years'].Value.Trim()
                $shortTitle = [regex]::Replace($shortTitle, '(?s)\s*[-\u2013\u2014\u2212]\s*\d{4}(?:\s*[,;]\s*\d{4})*$', '').Trim()
                $fullTitle = [regex]::Replace($fullTitle, '(?s)\s*[-\u2013\u2014\u2212]\s*\d{4}(?:\s*[,;]\s*\d{4})*$', '').Trim()
            }
        }
        if (-not $mnemonic -or $mnemonic -match '(?i)^(?:abbreviation|abreviatura|mnemonic|sigla|símbolo|symbol)$') { return }
        if ($mnemonic -notmatch '^[A-Za-z][A-Za-z0-9.-]*(?:-[A-Za-z0-9]+)?$') { return }
        if (-not $shortTitle -and -not $fullTitle) { return }
        $normalized = $mnemonic.ToLowerInvariant() -replace '\.', ''
        $key = "$Scope|$normalized|$shortTitle|$fullTitle|$Copyright"
        if (-not $seen.Add($key)) { return }
        $identityHash = (Get-WolCatalogChecksum -Value $key).Substring(0, 12)
        $documentId = [regex]::Match($SourceUrl, '(?i)/(?<id>\d+)(?:[/?#]|$)').Groups['id'].Value
        [void]$entries.Add([pscustomobject]@{
            publicationId = "${Scope}:$normalized`:$identityHash"
            language = ([string]$Language).ToLowerInvariant()
            mnemonic = $mnemonic
            normalizedMnemonic = $normalized
            mediaPubCode = ''
            documentId = $documentId
            shortTitle = $shortTitle
            fullTitle = if ($fullTitle) { $fullTitle } else { $shortTitle }
            format = $Format
            copyright = $Copyright
            coverage = $Scope
            kind = 'publication'
            source = 'wol-catalog'
            sourceUrl = $SourceUrl
            resolverVersion = $script:JwSourceRegistry.resolverVersion
        })
    }
    foreach ($row in [regex]::Matches($Html, '(?is)<tr\b[^>]*>(?<cells>.*?)</tr>')) {
        $cells = @([regex]::Matches($row.Groups['cells'].Value, '(?is)<t[dh]\b[^>]*>(?<value>.*?)</t[dh]>') |
            ForEach-Object { ConvertTo-WolCatalogText $_.Groups['value'].Value })
        if ($cells.Count -lt 2) { continue }
        $cellMnemonic = [string]$cells[0]
        $cellShortTitle = [string]$cells[1]
        $cellFullTitle = if ($cells.Count -ge 3) { [string]$cells[2] } else { '' }
        $cellFormat = if ($cells.Count -ge 4) { [string]$cells[3] } else { '' }
        & $addEntry $cellMnemonic $cellShortTitle $cellFullTitle $cellFormat ''
    }
    if ($entries.Count -eq 0) {
        foreach ($paragraph in [regex]::Matches($Html, '(?is)<p\b(?<attrs>[^>]*)>(?<value>.*?)</p>')) {
            if ($paragraph.Groups['attrs'].Value -notmatch '(?i)class\s*=\s*["''][^"'']*\bsh\b[^"'']*["'']') { continue }
            $text = ConvertTo-WolCatalogText $paragraph.Groups['value'].Value
            $match = [regex]::Match($text, '^(?<mnemonic>[A-Za-z][A-Za-z0-9.-]*(?:-[A-Za-z0-9]+)?)\s*[-–—]\s*(?<rest>.+)$')
            if (-not $match.Success) { continue }
            $rest = $match.Groups['rest'].Value.Trim()
            $copyright = ''
            $copyrightMatch = [regex]::Match($rest, '(?s)\s+(?<years>\d{4}(?:\s*[,;]\s*\d{4})*)$')
            if ($copyrightMatch.Success) {
                $copyright = $copyrightMatch.Groups['years'].Value.Trim()
                $rest = $rest.Substring(0, $copyrightMatch.Index).Trim()
                if ($rest.Length -gt 0 -and [int][char]$rest[$rest.Length - 1] -in @(45, 8211, 8212, 8722)) {
                    $rest = $rest.Substring(0, $rest.Length - 1).Trim()
                }
            }
            & $addEntry -Mnemonic $match.Groups['mnemonic'].Value -ShortTitle $rest -FullTitle $rest -Format 'Historical' -Copyright $copyright
        }
    }
    return @($entries.ToArray())
}

function Read-WolCatalog {
    param([string]$Language = (Get-SourceLanguageCode))

    $path = Get-WolCatalogPath -Language $Language
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { return $null }
    try {
        $catalog = (Get-Content -LiteralPath $path -Raw -Encoding UTF8) | ConvertFrom-Json
        if ($catalog.language -ne ([string]$Language).ToLowerInvariant()) { return $null }
        if ([int]$catalog.schemaVersion -ne $script:WolCatalogSchemaVersion) { return $null }
        return $catalog
    }
    catch {
        Add-SourceDiagnostic -Source 'wol-catalog' -Route $path -Field 'cache' -Severity 'warning' -Message "O catálogo local não pôde ser lido: $($_.Exception.Message)"
        return $null
    }
}

function Write-WolCatalog {
    param([Parameter(Mandatory)][object]$Catalog)

    $language = ([string]$Catalog.language).ToLowerInvariant()
    if ($language -notin (Get-ConfiguredSourceLanguages)) { throw 'Idioma do catálogo inválido.' }
    $path = Get-WolCatalogPath -Language $language
    $parent = Split-Path -Parent $path
    New-Item -ItemType Directory -Force -Path $parent | Out-Null
    $temporary = "$path.tmp"
    [IO.File]::WriteAllText($temporary, ($Catalog | ConvertTo-Json -Depth 24), [Text.UTF8Encoding]::new($false))
    Move-Item -LiteralPath $temporary -Destination $path -Force
    return $path
}

function Test-WolCatalogFresh {
    param([object]$Catalog, [int]$RefreshDays = 7)

    if (-not $Catalog -or -not $Catalog.lastSuccess) { return $false }
    try { return ((Get-Date) - [datetime]$Catalog.lastSuccess).TotalDays -lt [Math]::Max(1, $RefreshDays) }
    catch { return $false }
}

function Get-WolCatalogStatus {
    param([string]$Language = (Get-SourceLanguageCode), [switch]$Refreshing)

    $catalog = Read-WolCatalog -Language $Language
    $options = Get-SourceOptions
    $refreshDays = if ($options -and (Test-Property -Object $options -Name 'wolCatalogRefreshDays')) { [int]$options.wolCatalogRefreshDays } else { 7 }
    $publications = if ($catalog) { @($catalog.publications).Count } else { 0 }
    return [pscustomobject]@{
        ok = $true
        available = ($null -ne $catalog)
        fresh = (Test-WolCatalogFresh -Catalog $catalog -RefreshDays $refreshDays)
        refreshing = [bool]$Refreshing
        language = ([string]$Language).ToLowerInvariant()
        lastSuccess = if ($catalog) { [string]$catalog.lastSuccess } else { '' }
        lastError = if ($catalog) { [string]$catalog.lastError } else { '' }
        publicationCount = $publications
        indexCount = if ($catalog) { @($catalog.indexes.PSObject.Properties).Count } else { 0 }
        refreshDays = [Math]::Max(1, [Math]::Min(30, $refreshDays))
        diagnostics = if ($catalog) { @($catalog.diagnostics | Select-Object -Last 10) } else { @() }
    }
}

function Refresh-WolCatalog {
    param([string]$Language = (Get-SourceLanguageCode))

    $language = ([string]$Language).ToLowerInvariant()
    if ($language -notin (Get-ConfiguredSourceLanguages)) { throw 'Idioma do catálogo não configurado.' }
    $existing = Read-WolCatalog -Language $language
    $now = (Get-Date).ToString('o')
    $allEntries = [System.Collections.Generic.List[object]]::new()
    $indexes = [ordered]@{}
    $diagnostics = [System.Collections.Generic.List[object]]::new()
    $successCount = 0
    foreach ($scope in @('current', 'historical')) {
        $documentCandidates = @(Get-WolCatalogDocumentCandidates -Scope $scope -Language $language)
        $abbreviationCandidates = @($documentCandidates | Where-Object { $_.role -eq 'abbreviations' })
        $guideUrls = @($documentCandidates | Where-Object { $_.role -eq 'guide' } | ForEach-Object { [string]$_.url })
        $entries = @()
        $selectedCandidate = $null
        $attempts = [System.Collections.Generic.List[string]]::new()
        foreach ($candidate in $abbreviationCandidates) {
            try {
                $html = Get-RemoteText -Uri ([string]$candidate.url) -Source ([string]$candidate.source) -TimeoutSeconds 20 -QuietFallback
                if (-not (Test-WolCatalogDocumentIdentity -Html $html -DocumentId ([string]$candidate.documentId) -Language $language)) {
                    throw 'A página retornada não corresponde ao documento ou idioma solicitado.'
                }
                $parsedEntries = @(ConvertFrom-WolCatalogHtml -Html $html -Scope $scope -Language $language -SourceUrl ([string]$candidate.url))
                if (-not $parsedEntries.Count) { throw 'O índice não apresentou abreviaturas reconhecíveis.' }
                $entries = $parsedEntries
                $selectedCandidate = $candidate
                break
            }
            catch {
                [void]$attempts.Add("$($candidate.url): $($_.Exception.Message)")
            }
        }
        if ($entries.Count) {
            foreach ($entry in $entries) { [void]$allEntries.Add($entry) }
            $sourceUrl = [string]$selectedCandidate.url
            $usedFallback = [int]$selectedCandidate.priority -gt 0
            $indexes[$scope] = [pscustomobject]@{
                status = 'ready'
                sourceUrl = $sourceUrl
                sourceDocumentId = [string]$selectedCandidate.documentId
                guideUrls = $guideUrls
                fetchedAt = $now
                count = $entries.Count
                checksum = Get-WolCatalogChecksum -Value $entries
                fallback = $usedFallback
                attempts = @($attempts.ToArray())
            }
            if ($usedFallback) {
                Add-SourceDiagnostic -Source 'wol-catalog' -Route $sourceUrl -Field $scope -Severity 'info' -Message "Índice ${scope} resolvido por uma rota histórica/alternativa validada."
            }
            $successCount++
        }
        else {
            $sourceUrl = if ($abbreviationCandidates.Count) { [string]$abbreviationCandidates[0].url } else { '' }
            $message = if ($attempts.Count) { [string]$attempts[$attempts.Count - 1] } else { 'Nenhuma rota WOL foi configurada para este índice.' }
            $previousEntries = if ($existing) { @($existing.publications | Where-Object { $_.coverage -eq $scope }) } else { @() }
            foreach ($entry in $previousEntries) { [void]$allEntries.Add($entry) }
            $indexes[$scope] = [pscustomobject]@{ status = if ($previousEntries.Count) { 'cached' } else { 'error' }; sourceUrl = $sourceUrl; guideUrls = $guideUrls; fetchedAt = ''; count = $previousEntries.Count; checksum = ''; error = $message; attempts = @($attempts.ToArray()) }
            [void]$diagnostics.Add([pscustomobject]@{ at = $now; scope = $scope; source = 'wol'; route = $sourceUrl; message = $message; attempts = @($attempts.ToArray()) })
            $severity = if ($scope -eq 'historical' -and $successCount -gt 0) { 'info' } else { 'warning' }
            Add-SourceDiagnostic -Source 'wol-catalog' -Route $sourceUrl -Field $scope -Severity $severity -Message "Falha ao atualizar o índice ${scope}: $message"
        }
    }
    if (-not $successCount -and -not $existing) { throw 'Nenhum índice WOL pôde ser atualizado.' }
    $catalog = [pscustomobject]@{
        schemaVersion = $script:WolCatalogSchemaVersion
        language = $language
        resolverVersion = $script:JwSourceRegistry.resolverVersion
        fetchedAt = $now
        lastSuccess = if ($successCount) { $now } else { [string]$existing.lastSuccess }
        # The current index is sufficient for a usable catalog. Historical
        # pages are an optional fallback and remain visible in diagnostics.
        lastError = if ($successCount) { '' } elseif ($diagnostics.Count) { [string]$diagnostics[0].message } else { '' }
        indexes = [pscustomobject]$indexes
        publications = @($allEntries.ToArray())
        diagnostics = @($diagnostics.ToArray())
        source = [pscustomobject]@{ provider = 'wol'; mode = 'metadata-only'; indexPath = [string](Get-SourceProfile -Language $language).wolCatalog.indexPath }
    }
    $catalog | Add-Member -NotePropertyName checksum -NotePropertyValue (Get-WolCatalogChecksum -Value $catalog.publications) -Force
    [void](Write-WolCatalog -Catalog $catalog)
    return $catalog
}

function Find-WolCatalogPublication {
    param([object]$Catalog, [string]$Mnemonic = '', [string]$Title = '')

    if (-not $Catalog) { return $null }
    $normalized = ([string]$Mnemonic).ToLowerInvariant() -replace '[^a-z0-9-]', ''
    $titleKey = ([string]$Title).Trim()
    $matches = @($Catalog.publications | Where-Object {
        ($normalized -and $_.normalizedMnemonic -eq $normalized) -or
        ($titleKey -and ($_.shortTitle -ieq $titleKey -or $_.fullTitle -ieq $titleKey))
    })
    if (-not $matches.Count) { return $null }
    return @($matches | Sort-Object @{ Expression = { if ($_.coverage -eq 'current') { 0 } else { 1 } } }, shortTitle | Select-Object -First 1)[0]
}

function Get-WolReferenceKind {
    param([string]$Location)

    $text = ([string]$Location).Trim()
    if (-not $text) { return 'publication' }
    if ($text -match '(?i)\b(?:artigo|article)\b') { return 'article' }
    if ($text -match '(?i)\b(?:cap[ií]tulo|chapter)\b') { return 'chapter' }
    if ($text -match '(?i)\b(?:hist[oó]ria|story)\b') { return 'story' }
    if ($text -match '(?i)\b(?:se[cç][aã]o|section)\b') { return 'section' }
    if ($text -match '(?i)\b(?:li[cç][aã]o|lesson)\b') { return 'lesson' }
    if ($text -match '^\d+\s*[-–]\s*\d+$') { return 'page-range' }
    if ($text -match '^\d+$') { return 'page' }
    if ($text -match '(?i)\b(?:par[aá]grafo|paragraph|§)') { return 'paragraph' }
    return 'location'
}

function Parse-WolMediaReference {
    param([string]$Value, [string]$Language = (Get-SourceLanguageCode))

    $raw = [Net.WebUtility]::HtmlDecode(([string]$Value).Trim())
    $query = @{}
    $scheme = ''
    try {
        $schemeMatch = [regex]::Match($raw, '^(?<scheme>webpubvid|webpubaud|webpubdl|webpub):(?://)?(?<rest>.*)$', 'IgnoreCase')
        if ($schemeMatch.Success) {
            $scheme = $schemeMatch.Groups['scheme'].Value.ToLowerInvariant()
            $queryText = $schemeMatch.Groups['rest'].Value
            if ($queryText -match '\?(?<query>.*)$') { $queryText = $Matches['query'] }
            foreach ($pair in $queryText -split '[&;]') {
                $parts = $pair -split '=', 2
                if (-not $parts[0]) { continue }
                $query[[Net.WebUtility]::UrlDecode($parts[0]).ToLowerInvariant()] = if ($parts.Count -gt 1) { [Net.WebUtility]::UrlDecode($parts[1]) } else { '' }
            }
        }
        elseif ($raw -match '^https?://') {
            $uri = [uri]$raw
            foreach ($pair in $uri.Query.TrimStart('?') -split '&') {
                $parts = $pair -split '=', 2
                if ($parts[0]) { $query[[Net.WebUtility]::UrlDecode($parts[0]).ToLowerInvariant()] = if ($parts.Count -gt 1) { [Net.WebUtility]::UrlDecode($parts[1]) } else { '' } }
            }
            $scheme = 'https'
        }
    } catch { }
    $documentId = if ($query.docid -match '^\d+$') { [string]$query.docid } elseif ($raw -match '/d/[^/]+/[^/]+/(?<id>\d+)') { $Matches['id'] } else { '' }
    $mnemonic = if ($query.pub) { [string]$query.pub } elseif ($query.publication) { [string]$query.publication } else { '' }
    return [pscustomobject]@{
        language = ([string]$Language).ToLowerInvariant(); publicationId = ''; mnemonic = $mnemonic; normalizedMnemonic = $mnemonic.ToLowerInvariant(); mediaPubCode = $mnemonic
        documentId = $documentId; issue = [string]$query.issue; year = 0; month = 0; kind = if ($scheme -eq 'webpubvid') { 'video' } elseif ($scheme -eq 'webpubaud') { 'audio' } elseif ($scheme -eq 'webpubdl') { 'download' } else { 'document' }
        location = if ($query.track) { [string]$query.track } elseif ($query.paragraph) { [string]$query.paragraph } else { '' }; raw = $raw; recognized = [bool]($documentId -or $mnemonic); confidence = if ($documentId) { 'exact' } elseif ($mnemonic) { 'partial' } else { 'unknown' }
        source = if ($scheme) { 'official-link' } else { 'unrecognized' }; sourceUrl = if ($raw -match '^https://') { ConvertTo-CanonicalJwUrl $raw } else { '' }; track = [string]$query.track; langwritten = [string]$query.langwritten; style = [string]$query.style; resolverVersion = $script:JwSourceRegistry.resolverVersion
    }
}

function Parse-WolReference {
    param([string]$Value, [object]$Catalog = $null, [string]$Language = (Get-SourceLanguageCode))

    $raw = ([Net.WebUtility]::HtmlDecode(([string]$Value))).Trim()
    if ($raw -match '^(?i)(?:webpubvid|webpubaud|webpubdl|webpub):|^https?://') { return Parse-WolMediaReference -Value $raw -Language $Language }
    $mnemonic = ''
    $issue = ''
    $year = 0
    $month = 0
    $location = ''
    if ($raw -match '^(?<mnemonic>[A-Za-z][A-Za-z0-9-]*?)(?<year>\d{2})\.(?<issue>\d{1,2})(?:\s+(?<location>.+))?$') {
        $mnemonic = $Matches['mnemonic']; $year = 2000 + [int]$Matches['year']; $issue = $Matches['issue']; $month = [int]$issue; $location = $Matches['location']
    }
    elseif ($raw -match '^(?<mnemonic>[A-Za-z][A-Za-z0-9-]*)\s+(?<year>\d{2})\s+(?<issue>\d{1,2}/\d{1,2})(?:\s+(?<location>.+))?$') {
        $mnemonic = $Matches['mnemonic']; $year = 2000 + [int]$Matches['year']; $issue = $Matches['issue']; $location = $Matches['location']
    }
    elseif ($raw -match '^(?<mnemonic>[A-Za-z][A-Za-z0-9-]*)\s+(?<location>.+)$') {
        $mnemonic = $Matches['mnemonic']; $location = $Matches['location']
    }
    elseif ($raw -match '^(?<mnemonic>[A-Za-z][A-Za-z0-9-]*)$') { $mnemonic = $Matches['mnemonic'] }
    $normalized = $mnemonic.ToLowerInvariant() -replace '[^a-z0-9-]', ''
    $match = Find-WolCatalogPublication -Catalog $Catalog -Mnemonic $normalized
    return [pscustomobject]@{
        language = ([string]$Language).ToLowerInvariant(); publicationId = if ($match) { [string]$match.publicationId } else { '' }; mnemonic = $mnemonic; normalizedMnemonic = $normalized; mediaPubCode = if ($match -and $match.mediaPubCode) { [string]$match.mediaPubCode } else { '' }
        documentId = ''; issue = $issue; year = $year; month = $month; kind = Get-WolReferenceKind -Location $location; location = $location; raw = $raw; recognized = [bool]$match; confidence = if ($match) { 'exact' } elseif ($mnemonic) { 'unrecognized' } else { 'unknown' }
        source = if ($match) { 'wol-catalog' } else { 'unrecognized' }; sourceUrl = if ($match) { [string]$match.sourceUrl } else { '' }; resolverVersion = $script:JwSourceRegistry.resolverVersion
    }
}

function Add-WolCatalogProperty {
    param([object]$Object, [string]$Name, [object]$Value)
    if ($Object) { $Object | Add-Member -NotePropertyName $Name -NotePropertyValue $Value -Force }
}

function Complete-MeetingWithWolCatalog {
    param([object]$Meeting)

    if (-not $Meeting -or (Get-SourceOptions).wolCatalogMode -ne 'suggest') { return $Meeting }
    $language = if ($Meeting.language) { [string]$Meeting.language } else { Get-SourceLanguageCode }
    $catalog = Read-WolCatalog -Language $language
    if (-not $catalog) { return $Meeting }
    foreach ($part in @($Meeting.program)) {
        $study = if ($part -and $part.study) { $part.study } else { $null }
        $url = if ($study -and $study.sourceUrl) { [string]$study.sourceUrl } elseif ($part.resourceUrl) { [string]$part.resourceUrl } else { '' }
        $reference = if ($url) { Parse-WolReference -Value $url -Catalog $catalog -Language $language } else { Parse-WolReference -Value ("{0} {1}" -f [string]$study.book, [string]$study.chapter).Trim() -Catalog $catalog -Language $language }
        if ($reference.recognized) {
            Add-WolCatalogProperty -Object $part -Name 'catalogReference' -Value $reference
            if ($study) { Add-WolCatalogProperty -Object $study -Name 'catalogReference' -Value $reference }
        }
        if ($study -and (Test-Property -Object $study -Name 'materials')) {
            foreach ($material in @($study.materials)) {
                if (-not $material) { continue }
                $materialUrl = if ($material.sourceUrl) { [string]$material.sourceUrl } elseif ($material.url) { [string]$material.url } else { $url }
                $materialRef = if ($materialUrl) { Parse-WolReference -Value $materialUrl -Catalog $catalog -Language $language } else { Parse-WolReference -Value ("{0} {1}" -f [string]$study.book, [string]$material.title).Trim() -Catalog $catalog -Language $language }
                if ($materialRef.recognized) { Add-WolCatalogProperty -Object $material -Name 'catalogReference' -Value $materialRef }
                if (-not (Test-Property -Object $material -Name 'qrUrl') -and $materialUrl -match '^https://') { Add-WolCatalogProperty -Object $material -Name 'qrUrl' -Value $materialUrl }
            }
        }
    }
    Add-WolCatalogProperty -Object $Meeting -Name 'wolCatalog' -Value ([pscustomobject]@{ language = $catalog.language; checksum = $catalog.checksum; lastSuccess = $catalog.lastSuccess; resolverVersion = $catalog.resolverVersion })
    return $Meeting
}
