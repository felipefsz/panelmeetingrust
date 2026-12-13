# Publication covers, official visual assets and theme colors.

function Ensure-JwLogoCache {
    $logoPath = Join-Path $script:CacheSharedRuntimeRoot 'jw-logo.svg'
    $cacheMeta = Join-Path $script:CacheSharedRuntimeRoot 'jw-logo.cache.json'
    $remoteUrl = Get-JwAbsoluteUrl -Source jw -Path 'assets/ct/28ada02fb0/images/siteLogo-jworg-medium.svg'
    $refreshInterval = [TimeSpan]::FromDays(7)

    $needsRefresh = $true
    if (Test-Path -LiteralPath $logoPath -PathType Leaf) {
        if (Test-Path -LiteralPath $cacheMeta -PathType Leaf) {
            try {
                $meta = Get-Content -LiteralPath $cacheMeta -Raw -Encoding UTF8 | ConvertFrom-Json
                $lastCheck = [datetime]$meta.lastCheck
                if ((Get-Date) - $lastCheck -lt $refreshInterval) { $needsRefresh = $false }
            }
            catch { }
        }
    }

    if ($needsRefresh) {
        try {
            [void](Save-RemoteAsset -Uri $remoteUrl -FileName 'jw-logo.svg' -Scope 'shared-runtime')
            if (Test-FilePayload -Path $logoPath -ExpectedKind 'image' -MaximumBytes 134217728) {
                $metaJson = @{ lastCheck = (Get-Date).ToString('o'); remoteUrl = $remoteUrl; size = (Get-Item -LiteralPath $logoPath).Length } | ConvertTo-Json -Compress
                [IO.File]::WriteAllText($cacheMeta, $metaJson, [Text.UTF8Encoding]::new($false))
            }
        }
        catch { }
    }

    if (Test-Path -LiteralPath $logoPath -PathType Leaf) { return $logoPath }
    return $null
}

function Save-PublicationCover {
    param([string]$Issue, [string]$PubCode = 'mwb')

    $language = Get-SourceLanguageCode
    $coverName = if ($PubCode -eq 'mwb') { "cover-$language-$Issue-jwpub.jpg" } else { "cover-$language-$PubCode-$Issue-jwpub.jpg" }
    $coverPath = Join-Path $script:CacheSharedCoversRoot $coverName
    if (Test-Path -LiteralPath $coverPath -PathType Leaf) {
        # Existence is not enough: a truncated or non-image file would become a permanent broken cover.
        if (Test-FilePayload -Path $coverPath -ExpectedKind 'image' -MaximumBytes 134217728) {
            return Get-CacheUrl -Scope 'shared-covers' -FileName $coverName
        }
        Remove-Item -LiteralPath $coverPath -Force -ErrorAction SilentlyContinue
    }
    $coverTempPath = "$coverPath.part-$([guid]::NewGuid().ToString('N'))"

    $writtenLanguage = [uri]::EscapeDataString([string]$script:SourceProfile.writtenLanguage)
    $mediaApi = (Get-JwAbsoluteUrl -Source cdn -Path $script:JwSourceRegistry.cdn.mediaPath) + "?issue=$Issue&output=json&pub=$PubCode&fileformat=JWPUB&alllangs=0&langwritten=$writtenLanguage&txtCMSLang=$writtenLanguage"
    $packageName = if ($PubCode -eq 'mwb') { "mwb-$language-$Issue.jwpub" } else { "$PubCode-$language-$Issue.jwpub" }
    $packagePath = Join-Path $script:CacheSharedRuntimeRoot $packageName
    $packageTempPath = "$packagePath.download-$([guid]::NewGuid().ToString('N'))"

    try {
        $media = (Get-RemoteText -Uri $mediaApi -Source 'jw-cdn') | ConvertFrom-Json
        $packageUri = Get-JwPackageUrl -Response $media -Language (Get-SourceMediaLanguageCodes)
        if ([string]::IsNullOrWhiteSpace($packageUri)) {
            throw 'A API oficial nao informou o arquivo JWPUB da apostila.'
        }

        if (-not (Test-SourceUrlAllowed -Url $packageUri -Source 'remote')) { throw 'A URL do pacote oficial não é segura.' }
        Invoke-WebRequest -UseBasicParsing -Uri $packageUri -Headers @{ 'User-Agent' = $script:UserAgent } -TimeoutSec 60 -OutFile $packageTempPath | Out-Null
        $packageLength = (Get-Item -LiteralPath $packageTempPath -ErrorAction Stop).Length
        if ($packageLength -gt 536870912) { throw 'O pacote oficial excede o limite de tamanho.' }
        if (-not (Test-ZipPayload -Path $packageTempPath -MaximumBytes 536870912)) { throw 'A fonte retornou um pacote JWPUB inválido.' }
        Move-Item -LiteralPath $packageTempPath -Destination $packagePath -Force
        Add-Type -AssemblyName System.IO.Compression.FileSystem

        $outerArchive = [System.IO.Compression.ZipFile]::OpenRead($packagePath)
        try {
            $contentsEntry = $outerArchive.GetEntry('contents')
            if ($null -eq $contentsEntry) {
                throw 'O JWPUB nao contem o arquivo interno esperado.'
            }

            $contentsStream = $contentsEntry.Open()
            try {
                $innerArchive = [System.IO.Compression.ZipArchive]::new($contentsStream, [System.IO.Compression.ZipArchiveMode]::Read, $false)
                try {
                    $coverLanguage = [regex]::Escape([string]$script:SourceProfile.writtenLanguage)
                    $coverEntry = $innerArchive.Entries |
                        Where-Object { $_.FullName -match "(?i)_${coverLanguage}_cvr\.(jpg|jpeg|png)$" } |
                        Select-Object -First 1
                    if ($null -eq $coverEntry) {
                        $coverEntry = $innerArchive.Entries |
                            Where-Object { $_.FullName -match '(?i)(?:^|[_/])(?:cover|cvr)(?:[_./]|$).*\.(jpg|jpeg|png)$' } |
                            Select-Object -First 1
                    }
                    if ($null -eq $coverEntry) {
                        throw 'Nao foi encontrada a imagem de capa no JWPUB.'
                    }

                    $outputStream = [IO.File]::Create($coverTempPath)
                    try {
                        $inputStream = $coverEntry.Open()
                        try {
                            $inputStream.CopyTo($outputStream)
                        }
                        finally {
                            $inputStream.Dispose()
                        }
                    }
                    finally {
                        $outputStream.Dispose()
                    }
                    if (-not (Test-FilePayload -Path $coverTempPath -ExpectedKind 'image' -MaximumBytes 134217728)) {
                        throw 'A imagem extraída da capa não é válida.'
                    }
                    # Publish atomically: readers never see a half-written cover.
                    Move-Item -LiteralPath $coverTempPath -Destination $coverPath -Force
                }
                finally {
                    $innerArchive.Dispose()
                }
            }
            finally {
                $contentsStream.Dispose()
            }
        }
        finally {
            $outerArchive.Dispose()
        }
    }
    catch {
        Write-Warning "Nao foi possivel extrair a capa oficial sem marca: $($_.Exception.Message)"
        if (Test-Path -LiteralPath $coverTempPath -PathType Leaf) {
            Remove-Item -LiteralPath $coverTempPath -Force -ErrorAction SilentlyContinue
        }
        return $null
    }
    finally {
        if (Test-Path -LiteralPath $packageTempPath -PathType Leaf) {
            Remove-Item -LiteralPath $packageTempPath -Force -ErrorAction SilentlyContinue
        }
        if (Test-Path -LiteralPath $packagePath -PathType Leaf) {
            Remove-Item -LiteralPath $packagePath -Force
        }
    }

    return Get-CacheUrl -Scope 'shared-covers' -FileName $coverName
}

function Ensure-OfficialVisualAssets {
    Save-RemoteAsset -Uri (Get-JwAbsoluteUrl -Source jw -Path 'assets/ct/28ada02fb0/fonts/jw-icons-all-ad2eb6a.woff') -FileName 'jw-icons-all-ad2eb6a.woff' -Scope 'shared-runtime' | Out-Null
    Ensure-JwLogoCache | Out-Null
}

function Get-StudyCoverFromJwpub {
    param([string]$DocumentId, [string]$BookTitle)

    if ([string]::IsNullOrWhiteSpace($DocumentId) -or $DocumentId -notmatch '^\d+$') { return $null }
    $coverName = "study-cover-$(Get-SourceLanguageCode)-$DocumentId.jpg"
    $coverPath = Join-Path $script:CacheSharedCoversRoot $coverName
    if (Test-Path -LiteralPath $coverPath -PathType Leaf) {
        if (Test-FilePayload -Path $coverPath -ExpectedKind 'image' -MaximumBytes 134217728) {
            return Get-CacheUrl -Scope 'shared-covers' -FileName $coverName
        }
        Remove-Item -LiteralPath $coverPath -Force -ErrorAction SilentlyContinue
    }

    $writtenLanguage = [uri]::EscapeDataString([string]$script:SourceProfile.writtenLanguage)
    $langCode = [string]$script:SourceProfile.writtenLanguage
    $pubCodes = @()
    $titleLower = [string]$BookTitle.ToLowerInvariant()

    if ($titleLower -match '(?i)nwt|novo mundo|tradu') { $pubCodes += @('nwtsty', 'nwt') }
    if ($titleLower -match '(?i)rebeca') { $pubCodes += @('rbbk', 'bhs') }
    if ($titleLower -match '(?i)estudo bíblico|esb|bible teach') { $pubCodes += @('bhs', 'es14') }
    if ($titleLower -match '(?i)paz|peace|segurança') { $pubCodes += @('tp') }
    if ($titleLower -match '(?i)aproximar|draw close|deus') { $pubCodes += @('cl') }
    if ($titleLower -match '(?i)daniel|profecia') { $pubCodes += @('dp') }
    if ($titleLower -match '(?i)insight|insight|compreender') { $pubCodes += @('it') }
    if ($titleLower -match '(?i)Atlás|atlas') { $pubCodes += @('at') }
    if ($titleLower -match '(?i)composer|music') { $pubCodes += @('km') }

    if ($pubCodes.Count -eq 0) {
        $pubCodes = @('bhs', 'nwtsty', 'tp', 'cl', 'dp', 'it')
    }

    Add-Type -AssemblyName System.IO.Compression.FileSystem -ErrorAction SilentlyContinue

    foreach ($pubCode in $pubCodes) {
        $mediaApi = (Get-JwAbsoluteUrl -Source cdn -Path $script:JwSourceRegistry.cdn.mediaPath) + "?output=json&pub=$pubCode&fileformat=JWPUB&alllangs=0&langwritten=$langCode&txtCMSLang=$langCode"
        try {
            $media = (Get-RemoteText -Uri $mediaApi -Source 'jw-cdn') | ConvertFrom-Json
            $packageUri = Get-JwPackageUrl -Response $media -Language (Get-SourceMediaLanguageCodes)
            if ([string]::IsNullOrWhiteSpace($packageUri)) { continue }
            if (-not (Test-SourceUrlAllowed -Url $packageUri -Source 'remote')) { continue }

            $packagePath = Join-Path $env:TEMP ('.study-jwpub-{0}.jwpub' -f [guid]::NewGuid().ToString('N'))
            Invoke-WebRequest -UseBasicParsing -Uri $packageUri -Headers @{ 'User-Agent' = $script:UserAgent } -TimeoutSec 45 -OutFile $packagePath | Out-Null
            $packageLength = (Get-Item -LiteralPath $packagePath -ErrorAction Stop).Length
            if ($packageLength -gt 536870912) { throw 'O pacote do estudo excede o limite de tamanho.' }
            if (-not (Test-ZipPayload -Path $packagePath -MaximumBytes 536870912)) { throw 'O pacote do estudo é inválido.' }

            try {
                $outerArchive = [System.IO.Compression.ZipFile]::OpenRead($packagePath)
                try {
                    $contentsEntry = $outerArchive.GetEntry('contents')
                    if ($null -eq $contentsEntry) { continue }
                    $contentsStream = $contentsEntry.Open()
                    try {
                        $innerArchive = [System.IO.Compression.ZipArchive]::new($contentsStream, [System.IO.Compression.ZipArchiveMode]::Read, $false)
                        try {
                            $languagePattern = [regex]::Escape($langCode)
                            $coverEntry = $innerArchive.Entries | Where-Object { $_.FullName -match "(?i)_${languagePattern}_cvr\.(jpg|jpeg|png)$" } | Select-Object -First 1
                            if ($null -eq $coverEntry) {
                                $coverEntry = $innerArchive.Entries | Where-Object { $_.FullName -match '(?i)_(?:T|E)_cvr\.(jpg|jpeg|png)$' } | Select-Object -First 1
                            }
                            if ($null -eq $coverEntry) { continue }

                            $outputStream = [IO.File]::Create($coverPath)
                            try {
                                $inputStream = $coverEntry.Open()
                                try { $inputStream.CopyTo($outputStream) }
                                finally { $inputStream.Dispose() }
                            }
                            finally { $outputStream.Dispose() }
                            if (-not (Test-FilePayload -Path $coverPath -ExpectedKind 'image' -MaximumBytes 134217728)) {
                                Remove-Item -LiteralPath $coverPath -Force -ErrorAction SilentlyContinue
                                continue
                            }
                        }
                        finally { $innerArchive.Dispose() }
                    }
                    finally { $contentsStream.Dispose() }
                }
                finally { $outerArchive.Dispose() }
            }
            finally {
                if (Test-Path -LiteralPath $packagePath -PathType Leaf) { Remove-Item -LiteralPath $packagePath -Force }
            }

            if ((Test-Path -LiteralPath $coverPath -PathType Leaf) -and (Get-Item -LiteralPath $coverPath).Length -gt 1000) {
                return Get-CacheUrl -Scope 'shared-covers' -FileName $coverName
            }
        }
        catch { continue }
    }
    return $null
}

function ConvertTo-HexColor {
    param([int]$Red, [int]$Green, [int]$Blue)
    return ('#{0:X2}{1:X2}{2:X2}' -f $Red, $Green, $Blue)
}

function Blend-HexColor {
    param(
        [string]$Color,
        [string]$Target,
        [double]$Amount
    )

    $source = [System.Drawing.ColorTranslator]::FromHtml($Color)
    $destination = [System.Drawing.ColorTranslator]::FromHtml($Target)
    # Explicit doubles avoid PowerShell selecting the integer Math overload.
    $amount = [Math]::Max([double]0, [Math]::Min([double]1, [double]$Amount))
    $red = [Math]::Round($source.R + (($destination.R - $source.R) * $amount))
    $green = [Math]::Round($source.G + (($destination.G - $source.G) * $amount))
    $blue = [Math]::Round($source.B + (($destination.B - $source.B) * $amount))
    return ConvertTo-HexColor -Red $red -Green $green -Blue $blue
}

function Get-PublicationTheme {
    param(
        [string]$CoverPath,
        [string]$Issue
    )

    # Each editorial color lives in a stable cover region. Keeping the regions
    # separate prevents skin, clothing and scenery from contaminating the theme.
    $titleColor = '#4f2b0f'
    $lineColor = '#577375'
    $accentColor = '#577375'
    $metaColor = '#686868'

    try {
        Add-Type -AssemblyName System.Drawing -ErrorAction SilentlyContinue
        $relative = $CoverPath.TrimStart('/').Replace('/', '\\')
        $filePath = Join-Path $script:AppRoot $relative
        if (-not (Test-Path -LiteralPath $filePath -PathType Leaf)) { throw 'Capa indisponível no cache.' }
        $image = [System.Drawing.Bitmap]::new($filePath)
        try {
            $sampleRegion = {
                param([double]$X1, [double]$Y1, [double]$X2, [double]$Y2, [string]$Fallback, [switch]$PreferDark)
                $counts = @{}
                $step = [Math]::Max(1, [Math]::Floor([Math]::Min($image.Width, $image.Height) / 300))
                $startX = [Math]::Max(0, [Math]::Floor($image.Width * $X1))
                $endX = [Math]::Min($image.Width - 1, [Math]::Ceiling($image.Width * $X2))
                $startY = [Math]::Max(0, [Math]::Floor($image.Height * $Y1))
                $endY = [Math]::Min($image.Height - 1, [Math]::Ceiling($image.Height * $Y2))
                for ($y = $startY; $y -le $endY; $y += $step) {
                    for ($x = $startX; $x -le $endX; $x += $step) {
                    $pixel = $image.GetPixel($x, $y)
                    $maximum = [Math]::Max($pixel.R, [Math]::Max($pixel.G, $pixel.B))
                    $minimum = [Math]::Min($pixel.R, [Math]::Min($pixel.G, $pixel.B))
                        if ($maximum -lt 24 -or $minimum -gt 226) { continue }
                    $red = [int]([Math]::Floor($pixel.R / 8) * 8 + 4)
                    $green = [int]([Math]::Floor($pixel.G / 8) * 8 + 4)
                    $blue = [int]([Math]::Floor($pixel.B / 8) * 8 + 4)
                    $key = "$red,$green,$blue"
                        $currentCount = if ($counts.ContainsKey($key)) { [int]$counts[$key] } else { 0 }
                        $counts[$key] = $currentCount + 1
                    }
                }
                if ($PreferDark -and $counts.Count -gt 0) {
                    $maximumCount = ($counts.Values | Measure-Object -Maximum).Maximum
                    $winner = $counts.GetEnumerator() |
                        Where-Object { $_.Value -ge [Math]::Max(2, $maximumCount * 0.08) } |
                        ForEach-Object {
                            $channels = $_.Key -split ',' | ForEach-Object { [int]$_ }
                            [pscustomobject]@{ key = $_.Key; value = $_.Value; luminance = ($channels[0] * 0.299) + ($channels[1] * 0.587) + ($channels[2] * 0.114) }
                        } |
                        Sort-Object luminance, @{ Expression = 'value'; Descending = $true } |
                        Select-Object -First 1
                }
                else {
                    $winner = $counts.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 1
                }
                if (-not $winner) { return $Fallback }
                $winnerKey = if ($winner.PSObject.Properties['key']) { [string]$winner.key } else { [string]$winner.Key }
                $channels = $winnerKey -split ',' | ForEach-Object { [int]$_ }
                return ConvertTo-HexColor -Red $channels[0] -Green $channels[1] -Blue $channels[2]
            }

            $titleColor = & $sampleRegion 0.05 0.055 0.80 0.235 $titleColor
            $lineColor = & $sampleRegion 0.05 0.235 0.36 0.258 $lineColor -PreferDark
            $metaColor = & $sampleRegion 0.05 0.265 0.46 0.315 $metaColor
            $accentColor = & $sampleRegion 0.55 0.91 0.96 0.985 $titleColor
        }
        finally {
            $image.Dispose()
        }
    }
    catch {
        Write-Verbose "Paleta de capa indisponível: $($_.Exception.Message)"
    }

    return [pscustomobject]@{
        primary = $titleColor
        title = $titleColor
        line = $lineColor
        accent = $accentColor
        meta = $metaColor
        soft = Blend-HexColor -Color $titleColor -Target '#ffffff' -Amount 0.87
        muted = Blend-HexColor -Color $titleColor -Target '#ffffff' -Amount 0.64
        ink = $titleColor
        lineSoft = Blend-HexColor -Color $lineColor -Target '#ffffff' -Amount 0.84
        accentSoft = Blend-HexColor -Color $accentColor -Target '#ffffff' -Amount 0.84
    }
}

function Get-MeetingWeekMidpoint {
    # Wednesday of the ISO week: a date that belongs to the meeting, not to "today".
    param([int]$Year, [int]$Week)

    $january4 = [datetime]::new($Year, 1, 4)
    $mondayOfWeekOne = $january4.AddDays(-((([int]$january4.DayOfWeek) + 6) % 7))
    return $mondayOfWeekOne.AddDays(($Week - 1) * 7 + 2)
}

function Get-WorkbookIssueMonth {
    # Workbooks are published per period (bimonthly in every configured language): the issue
    # number uses the first month of the period, so December belongs to issue ...11, not ...12.
    param([int]$Month)

    $pairs = (Get-SourceProfile).periodPairs
    if ($Month -gt 1 -and $pairs -and
        -not (Test-Property -Object $pairs -Name ([string]$Month)) -and
        (Test-Property -Object $pairs -Name ([string]($Month - 1)))) {
        return ($Month - 1)
    }
    return $Month
}

function Get-PublicationInfo {
    param(
        [string]$ListingHtml,
        [int]$Year,
        [int]$Week = 0
    )

    $publicationYear = $Year
    $monthName = ''
    $paths = @(Get-SourceWorkbookPaths)
    foreach ($hrefMatch in @([regex]::Matches($ListingHtml, '(?is)href=["''](?<url>[^"'']+)["'']'))) {
        $href = [System.Net.WebUtility]::HtmlDecode($hrefMatch.Groups['url'].Value)
        if (-not (@($paths | Where-Object { $href -match [regex]::Escape($_) }).Count)) { continue }
        $yearMatch = [regex]::Match($href, '(?<year>20\d{2})')
        if ($yearMatch.Success) { $publicationYear = [int]$yearMatch.Groups['year'].Value }
        foreach ($candidate in @((Get-SourceProfile).monthNames.PSObject.Properties.Name)) {
            if ($href -match ('(?i)(?:^|[-/])' + [regex]::Escape([string]$candidate) + '(?:[-/]|$)')) {
                $monthName = [string]$candidate
                break
            }
        }
        if ($monthName) { break }
    }

    if (-not $monthName) {
        # No workbook link in the listing: use the meeting's own week, never the current date.
        $referenceDate = if ($Week -gt 0) { Get-MeetingWeekMidpoint -Year $Year -Week $Week } else { Get-Date }
        if ($Week -gt 0) { $publicationYear = $referenceDate.Year }
        $monthName = [string](@((Get-SourceProfile).monthNames.PSObject.Properties | Where-Object { [int]$_.Value -eq $referenceDate.Month } | Select-Object -First 1).Name)
    }
    $monthNumber = Get-SourceMonthNumber -Month $monthName
    if ($monthNumber -eq 0) { $monthNumber = if ($Week -gt 0) { (Get-MeetingWeekMidpoint -Year $Year -Week $Week).Month } else { (Get-Date).Month } }
    $issueMonth = Get-WorkbookIssueMonth -Month $monthNumber
    if ($issueMonth -ne $monthNumber) {
        $monthNumber = $issueMonth
        $monthName = [string](@((Get-SourceProfile).monthNames.PSObject.Properties | Where-Object { [int]$_.Value -eq $monthNumber } | Select-Object -First 1).Name)
    }
    $issue = '{0}{1:00}' -f $publicationYear, $monthNumber
    $period = Get-SourcePeriodText -Month $monthNumber -Year $publicationYear

    $coverPath = Save-PublicationCover -Issue $issue

    return [pscustomobject]@{
        symbol = ('mwb{0:00} {1}' -f ($publicationYear % 100), $monthName)
        issue = $issue
        period = $period
        title = Get-SourceLabel -Name 'workbookTitle' -Fallback 'Meeting Workbook'
        coverPath = $coverPath
        theme = Get-PublicationTheme -CoverPath $coverPath -Issue $issue
        sourceUrl = Get-JwAbsoluteUrl -Source jw -Path "$($script:SourceProfile.jwPath)/$(@(Get-SourceWorkbookPaths)[0])"
    }
}
