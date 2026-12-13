# Weekly/shared/external cache layout, cleanup and meeting cache.

function Get-WeekCacheDirectory {
    param([int]$Year, [int]$Week, [switch]$Create, [string]$Language = (Get-SourceLanguageCode))

    $scope = Get-WeekCacheScope -Year $Year -Week $Week
    $safeLanguage = ([string]$Language).ToLowerInvariant() -replace '[^a-z0-9-]', ''
    if (-not $safeLanguage) { $safeLanguage = Get-DefaultSourceLanguage }
    $directory = Join-Path (Join-Path $script:CacheWeeksRoot $scope) $safeLanguage
    if ($Create) { New-Item -ItemType Directory -Force -Path $directory | Out-Null }
    return $directory
}

function Get-MeetingTypeCacheDirectory {
    param([int]$Year, [int]$Week, [string]$Type = (Get-EffectiveMeetingType), [switch]$Create, [string]$Language = (Get-SourceLanguageCode))

    $folder = if ($Type -eq 'weekend') { 'weekend' } else { 'midweek' }
    $directory = Join-Path (Get-WeekCacheDirectory -Year $Year -Week $Week -Create:$Create -Language $Language) $folder
    if ($Create) { New-Item -ItemType Directory -Force -Path $directory | Out-Null }
    return $directory
}

function Get-WeekCacheScope {
    param([int]$Year, [int]$Week)

    return 'week-{0}-{1:00}' -f $Year, $Week
}

function Get-WeekLanguageCacheScope {
    param([int]$Year, [int]$Week, [string]$Language = (Get-SourceLanguageCode))

    $safeLanguage = ([string]$Language).ToLowerInvariant() -replace '[^a-z0-9-]', ''
    if (-not $safeLanguage) { $safeLanguage = Get-DefaultSourceLanguage }
    return "$(Get-WeekCacheScope -Year $Year -Week $Week)/$safeLanguage"
}

function Get-MeetingCacheScope {
    param([int]$Year, [int]$Week, [string]$Type = (Get-EffectiveMeetingType), [string]$Language = (Get-SourceLanguageCode))

    $folder = if ($Type -eq 'weekend') { 'weekend' } else { 'midweek' }
    return "$(Get-WeekLanguageCacheScope -Year $Year -Week $Week -Language $Language)/$folder"
}

function Get-CacheUrl {
    param([string]$Scope, [string]$FileName)

    if ($Scope -eq 'shared-runtime') { return "/cache/shared/runtime/$FileName" }
    if ($Scope -eq 'shared-covers') { return "/cache/shared/covers/$FileName" }
    if ($Scope -eq 'shared-media') { return "/cache/shared/media/$FileName" }
    if ($Scope -eq 'shared') { return "/cache/shared/$FileName" }
    if ($Scope -eq 'external') { return "/cache/external/$FileName" }
    return "/cache/weeks/$Scope/$FileName"
}

function Get-NormalizedCacheUrl {
    param([string]$Url)

    if ([string]::IsNullOrWhiteSpace($Url)) { return $Url }
    $relative = $Url -replace '^/cache/', '' -replace '^(?:semanas|weeks)/', ''
    $segments = @($relative -split '/' | Where-Object { $_ })
    if ($segments.Count -lt 2) { return $Url }
    $scope = [string]$segments[0]
    $file = [string]$segments[-1]
    $scopeMatch = [regex]::Match($scope, '^week-(?<year>\d{4})-(?<week>\d{1,2})$', [Text.RegularExpressions.RegexOptions]::IgnoreCase)
    if ($scopeMatch.Success) {
        $language = ''
        $type = ''
        if ($segments.Count -ge 4 -and $segments[1] -notin @('midweek', 'weekend')) {
            $language = [string]$segments[1]
            $type = [string]$segments[2]
        }
        elseif ($segments.Count -ge 3) { $type = [string]$segments[1] }
        if ($type -notin @('midweek', 'weekend')) { $type = if ($file -match '(?i)watchtower|weekend') { 'weekend' } else { 'midweek' } }
        $roots = [System.Collections.Generic.List[string]]::new()
        if ($language) { [void]$roots.Add((Join-Path (Join-Path (Join-Path $script:CacheWeeksRoot $scope) $language) $type)) }
        [void]$roots.Add((Join-Path (Join-Path $script:CacheWeeksRoot $scope) $type))
        foreach ($root in @($roots)) {
            $target = Join-Path $root $file
            if (Test-Path -LiteralPath $target -PathType Leaf) {
                $normalizedScope = $root.Substring($script:CacheWeeksRoot.Length).TrimStart('\','/') -replace '\\','/'
                return Get-CacheUrl -Scope $normalizedScope -FileName $file
            }
        }
        return $Url
    }
    $legacyMatch = [regex]::Match($scope, '^week-(?<language>[a-z0-9-]+)-(?<year>\d{4})-(?<week>\d{1,2})$', [Text.RegularExpressions.RegexOptions]::IgnoreCase)
    if ($legacyMatch.Success) {
        $legacyType = if ($segments.Count -ge 3 -and $segments[1] -in @('midweek', 'weekend')) { [string]$segments[1] } elseif ($file -match '(?i)watchtower|weekend') { 'weekend' } else { 'midweek' }
        $legacyTarget = Join-Path (Join-Path (Join-Path (Join-Path $script:CacheWeeksRoot ("week-{0}-{1}" -f $legacyMatch.Groups['year'].Value, [int]$legacyMatch.Groups['week'].Value)) $legacyMatch.Groups['language'].Value.ToLowerInvariant()) $legacyType) $file
        if (Test-Path -LiteralPath $legacyTarget -PathType Leaf) { return Get-CacheUrl -Scope ("week-{0}-{1}/{2}/{3}" -f $legacyMatch.Groups['year'].Value, [int]$legacyMatch.Groups['week'].Value, $legacyMatch.Groups['language'].Value.ToLowerInvariant(), $legacyType) -FileName $file }
    }
    return $Url
}

function Normalize-MeetingCachePaths {
    param([object]$Meeting)

    if (-not $Meeting) { return }
    if ($Meeting.publication -and (Test-Property -Object $Meeting.publication -Name 'coverPath')) {
        $coverPath = [string]$Meeting.publication.coverPath
        if ($coverPath -match '^/cache/(?:(?:compartilhado|shared)/)?(?<file>cover-[A-Za-z0-9._-]+)$') {
            $candidate = Join-Path $script:CacheSharedRoot $Matches['file']
            if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) { $candidate = Join-Path $script:CacheSharedCoversRoot $Matches['file'] }
            if (Test-Path -LiteralPath $candidate -PathType Leaf) {
                $Meeting.publication.coverPath = Get-CacheUrl -Scope 'shared-covers' -FileName $Matches['file']
            }
        }

        # A cover that no longer exists on disk must never reach the overlay as a
        # broken image: fall back to the first Watchtower article image, or to none.
        $currentCover = [string]$Meeting.publication.coverPath
        if ($currentCover) {
            $coverFile = Get-LocalCachePathFromUrl -Url $currentCover
            if ($coverFile -and -not (Test-Path -LiteralPath $coverFile -PathType Leaf)) {
                $replacement = ''
                if ((Test-Property -Object $Meeting -Name 'watchtower') -and $Meeting.watchtower -and (Test-Property -Object $Meeting.watchtower -Name 'imagePath')) {
                    $fallbackUrl = [string]$Meeting.watchtower.imagePath
                    $fallbackFile = Get-LocalCachePathFromUrl -Url $fallbackUrl
                    if ($fallbackFile -and (Test-Path -LiteralPath $fallbackFile -PathType Leaf)) { $replacement = $fallbackUrl }
                }
                $Meeting.publication.coverPath = $replacement
            }
        }

        # Copies of the same cover (Watchtower block, media library entries) follow
        # the healed value so no other panel widget points at the missing file.
        $healedCover = [string]$Meeting.publication.coverPath
        $isMissingSharedCover = {
            param([string]$Url)
            if ($Url -notmatch '^/cache/shared/covers/') { return $false }
            $file = Get-LocalCachePathFromUrl -Url $Url
            return [bool]($file -and -not (Test-Path -LiteralPath $file -PathType Leaf))
        }
        if ((Test-Property -Object $Meeting -Name 'watchtower') -and $Meeting.watchtower -and (Test-Property -Object $Meeting.watchtower -Name 'coverPath') -and (& $isMissingSharedCover ([string]$Meeting.watchtower.coverPath))) {
            $Meeting.watchtower.coverPath = $healedCover
        }
        if ($healedCover -and (Test-Property -Object $Meeting -Name 'mediaLibrary')) {
            foreach ($libraryItem in @($Meeting.mediaLibrary)) {
                if (-not $libraryItem) { continue }
                foreach ($field in @('url', 'poster')) {
                    if ((Test-Property -Object $libraryItem -Name $field) -and (& $isMissingSharedCover ([string]$libraryItem.$field))) { $libraryItem.$field = $healedCover }
                }
            }
        }
    }
    foreach ($part in @($Meeting.program)) {
        if (-not $part -or -not (Test-Property -Object $part -Name 'imagePath')) { continue }
        $part.imagePath = Get-NormalizedCacheUrl -Url ([string]$part.imagePath)
        if ((Test-Property -Object $part -Name 'study') -and $part.study -and (Test-Property -Object $part.study -Name 'imagePath')) {
            $part.study.imagePath = Get-NormalizedCacheUrl -Url ([string]$part.study.imagePath)
        }
    }
}

function Initialize-CacheLayout {
    # Keep installations created before the English folder naming usable.
    foreach ($legacy in @(
        @{ Old = (Join-Path $script:CacheRoot 'semanas'); New = $script:CacheWeeksRoot },
        @{ Old = (Join-Path $script:CacheRoot 'compartilhado'); New = $script:CacheSharedRoot }
    )) {
        if (-not (Test-Path -LiteralPath $legacy.Old -PathType Container)) { continue }
        New-Item -ItemType Directory -Force -Path $legacy.New | Out-Null
        foreach ($item in @(Get-ChildItem -LiteralPath $legacy.Old -Force -ErrorAction SilentlyContinue)) {
            $target = Join-Path $legacy.New $item.Name
            if (-not (Test-Path -LiteralPath $target)) {
                Move-Item -LiteralPath $item.FullName -Destination $target -Force
            }
        }
    }

    # Migrate the old flat cache once. Shared assets are never part of retention.
    foreach ($file in @(Get-ChildItem -LiteralPath $script:CacheRoot -File -ErrorAction SilentlyContinue)) {
        $scope = 'shared'
        if ($file.Name -match '^week-(?<year>\d{4})-(?<week>\d{1,2})-(?<language>[a-z0-9]+)-(?<tail>[A-Za-z0-9._-]+)$') {
            $scope = 'week-{0}-{1}-{2:00}' -f $Matches['language'].Value.ToLowerInvariant(), [int]$Matches['year'], [int]$Matches['week']
        }
        elseif ($file.Name -match '^week-(?<year>\d{4})-(?<week>\d{1,2})-(?<tail>[A-Za-z0-9._-]+)$') {
            $scope = 'week-{0}-{1:00}' -f [int]$Matches['year'], [int]$Matches['week']
        }
        elseif ($file.Name -match '^mwb-.*\.jwpub$') {
            # A partially downloaded publication is temporary, not a reusable cache item.
            Remove-Item -LiteralPath $file.FullName -Force -ErrorAction SilentlyContinue
            continue
        }
        $directory = if ($scope -eq 'shared') { $script:CacheSharedRoot } else { Join-Path $script:CacheWeeksRoot $scope }
        New-Item -ItemType Directory -Force -Path $directory | Out-Null
        $target = Join-Path $directory $file.Name
        if (-not (Test-Path -LiteralPath $target -PathType Leaf)) {
            Move-Item -LiteralPath $file.FullName -Destination $target -Force
        }
    }

    # Fold language-prefixed week folders into one shared week root.
    foreach ($legacyWeek in @(Get-ChildItem -LiteralPath $script:CacheWeeksRoot -Directory -ErrorAction SilentlyContinue)) {
        $legacyMatch = [regex]::Match($legacyWeek.Name, '^week-(?<language>[a-z0-9-]+)-(?<year>\d{4})-(?<week>\d{1,2})$')
        if (-not $legacyMatch.Success) { continue }
        $commonScope = 'week-{0}-{1:00}' -f [int]$legacyMatch.Groups['year'].Value, [int]$legacyMatch.Groups['week'].Value
        $language = $legacyMatch.Groups['language'].Value.ToLowerInvariant()
        $languageRoot = Join-Path (Join-Path $script:CacheWeeksRoot $commonScope) $language
        foreach ($asset in @(Get-ChildItem -LiteralPath $legacyWeek.FullName -File -Recurse -ErrorAction SilentlyContinue)) {
            $type = if ($asset.DirectoryName -match '(?i)[\\/]weekend([\\/]|$)' -or $asset.Name -match '(?i)watchtower|weekend') { 'weekend' } else { 'midweek' }
            $targetDirectory = Join-Path $languageRoot $type
            New-Item -ItemType Directory -Force -Path $targetDirectory | Out-Null
            $target = Join-Path $targetDirectory $asset.Name
            if (-not (Test-Path -LiteralPath $target -PathType Leaf)) { Move-Item -LiteralPath $asset.FullName -Destination $target -Force }
        }
        Remove-Item -LiteralPath $legacyWeek.FullName -Recurse -Force -ErrorAction SilentlyContinue
    }

    # Migrate external media from the previous language-prefixed layout. The
    # file name and playlist folder remain unchanged; only the canonical roots
    # are changed, so existing state can be repaired without losing assets.
    foreach ($legacyExternal in @(Get-ChildItem -LiteralPath $script:CacheExternalRoot -Directory -ErrorAction SilentlyContinue)) {
        $legacyMatch = [regex]::Match($legacyExternal.Name, '^week-(?<language>[a-z0-9-]+)-(?<year>\d{4})-(?<week>\d{1,2})$')
        if (-not $legacyMatch.Success) { continue }
        $commonScope = 'week-{0}-{1:00}' -f [int]$legacyMatch.Groups['year'].Value, [int]$legacyMatch.Groups['week'].Value
        $language = $legacyMatch.Groups['language'].Value.ToLowerInvariant()
        foreach ($asset in @(Get-ChildItem -LiteralPath $legacyExternal.FullName -File -Recurse -ErrorAction SilentlyContinue)) {
            $relative = $asset.FullName.Substring($legacyExternal.FullName.Length).TrimStart('\', '/') -replace '\\', '/'
            $parts = @($relative -split '/' | Where-Object { $_ })
            $type = if ($parts.Count -and $parts[0] -in @('midweek', 'weekend')) { $parts[0] } else { 'midweek' }
            $subPath = if ($parts.Count -and $parts[0] -in @('midweek', 'weekend')) { @($parts | Select-Object -Skip 1) -join '/' } else { $relative }
            if (-not $subPath) { $subPath = $asset.Name }
            $targetDirectory = Join-Path (Join-Path (Join-Path $script:CacheExternalRoot $commonScope) $language) $type
            $targetPath = Join-Path $targetDirectory ($subPath -replace '/', [IO.Path]::DirectorySeparatorChar)
            New-Item -ItemType Directory -Force -Path (Split-Path -Parent $targetPath) | Out-Null
            if (-not (Test-Path -LiteralPath $targetPath -PathType Leaf)) { Move-Item -LiteralPath $asset.FullName -Destination $targetPath -Force }
        }
        Remove-Item -LiteralPath $legacyExternal.FullName -Recurse -Force -ErrorAction SilentlyContinue
    }

    foreach ($legacy in @(Get-ChildItem -LiteralPath $script:StorageRoot -Filter 'week-*.json' -File -ErrorAction SilentlyContinue)) {
        try {
            $meeting = (Get-Content -LiteralPath $legacy.FullName -Raw -Encoding UTF8) | ConvertFrom-Json
            $type = if ((Get-MeetingType $meeting) -eq 'weekend') { 'weekend' } else { 'midweek' }
            $language = Get-MeetingLanguageEvidence -Meeting $meeting -Path $legacy.FullName
            if (-not $language) { continue }
            $target = Get-MeetingCachePath -Year ([int]$meeting.year) -Week ([int]$meeting.week) -Type $type -Language $language -Create
            if (-not (Test-Path -LiteralPath $target -PathType Leaf)) {
                Move-Item -LiteralPath $legacy.FullName -Destination $target -Force
            }
        }
        catch {
            # Keep invalid legacy files for manual inspection.
        }
    }

    foreach ($file in @(Get-ChildItem -LiteralPath $script:CacheSharedRoot -File -ErrorAction SilentlyContinue)) {
        $targetDirectory = if ($file.Name -match '^(?:jw-logo|jw-icons|.*\.jwpub$)') { $script:CacheSharedRuntimeRoot } elseif ($file.Name -match '^(?:cover|study-cover)-') { $script:CacheSharedCoversRoot } else { $null }
        if (-not $targetDirectory) { continue }
        $target = Join-Path $targetDirectory $file.Name
        if (-not (Test-Path -LiteralPath $target -PathType Leaf)) {
            Move-Item -LiteralPath $file.FullName -Destination $target -Force
        }
        else {
            Remove-Item -LiteralPath $file.FullName -Force -ErrorAction SilentlyContinue
        }
    }

    # Move legacy files that were stored directly in a week folder into the
    # explicit meeting-type folders. The operation is idempotent and keeps
    # unknown files untouched for the legacy reader.
    foreach ($weekFolder in @(Get-ChildItem -LiteralPath $script:CacheWeeksRoot -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^week-\d{4}-\d{2}$' })) {
        foreach ($json in @(Get-ChildItem -LiteralPath $weekFolder.FullName -File -Filter '*.json' -ErrorAction SilentlyContinue)) {
            try {
                $meeting = (Get-Content -LiteralPath $json.FullName -Raw -Encoding UTF8) | ConvertFrom-Json
                $type = if ((Get-MeetingType $meeting) -eq 'weekend') { 'weekend' } else { 'midweek' }
                $language = Get-MeetingLanguageEvidence -Meeting $meeting -Path $json.FullName
                if (-not $language) { $language = Get-DefaultSourceLanguage }
                $targetDirectory = Join-Path (Join-Path $weekFolder.FullName $language) $type
                New-Item -ItemType Directory -Force -Path $targetDirectory | Out-Null
                $targetName = "$type.json"
                $target = Join-Path $targetDirectory $targetName
                if (-not (Test-Path -LiteralPath $target -PathType Leaf)) { Move-Item -LiteralPath $json.FullName -Destination $target -Force }
            }
            catch { }
        }
        foreach ($asset in @(Get-ChildItem -LiteralPath $weekFolder.FullName -File -ErrorAction SilentlyContinue | Where-Object { $_.Extension.ToLowerInvariant() -in @('.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.mp4', '.webm', '.ogg') })) {
            $type = if ($asset.Name -match '(?i)watchtower|weekend') { 'weekend' } else { 'midweek' }
            $targetDirectory = Join-Path (Join-Path $weekFolder.FullName (Get-DefaultSourceLanguage)) $type
            New-Item -ItemType Directory -Force -Path $targetDirectory | Out-Null
            $target = Join-Path $targetDirectory $asset.Name
            if (-not (Test-Path -LiteralPath $target -PathType Leaf)) { Move-Item -LiteralPath $asset.FullName -Destination $target -Force }
        }
    }
}

function Remove-OldWeekCache {
    param([int]$KeepWeeks = 5)

    $KeepWeeks = [Math]::Max(1, [Math]::Min(52, $KeepWeeks))
    $folders = @(Get-ChildItem -LiteralPath $script:CacheWeeksRoot -Directory -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match '^week-\d{4}-\d{2}$' } |
        Sort-Object LastWriteTime -Descending)
    $protected = @()
    if ($script:State -and $script:State.meeting) {
        $protected += Get-WeekCacheScope -Year ([int]$script:State.meeting.year) -Week ([int]$script:State.meeting.week)
    }
    $keep = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($name in $protected) { [void]$keep.Add($name) }
    foreach ($folder in $folders) {
        if ($keep.Count -ge $KeepWeeks) { break }
        [void]$keep.Add($folder.Name)
    }
    if ($folders.Count -gt $KeepWeeks) {
        foreach ($folder in $folders) {
            if (-not $keep.Contains($folder.Name)) {
                Remove-Item -LiteralPath $folder.FullName -Recurse -Force -ErrorAction SilentlyContinue
            }
        }
    }

    foreach ($extFolder in @(Get-ChildItem -LiteralPath $script:CacheExternalRoot -Directory -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match '^week-\d{4}-\d{2}$' })) {
        if (-not $keep.Contains($extFolder.Name)) {
            Remove-Item -LiteralPath $extFolder.FullName -Recurse -Force -ErrorAction SilentlyContinue
        }
    }

    Remove-ExpiredScopedMedia -KeptWeeks $keep
    Remove-UnusedWeekAssets
    Remove-UnusedSharedCache
    Remove-UnusedSharedMedia
}

function Remove-UnusedWeekAssets {
    foreach ($folder in @(Get-ChildItem -LiteralPath $script:CacheWeeksRoot -Directory -ErrorAction SilentlyContinue)) {
        $meetingFiles = @(Get-ChildItem -LiteralPath $folder.FullName -File -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^(?:midweek|meeting|weekend)(?:-[a-z0-9-]+)?\.json$' })
        if (-not $meetingFiles.Count) { continue }
        try {
            $keep = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
            foreach ($meetingFile in $meetingFiles) {
                [void]$keep.Add($meetingFile.Name)
                $meeting = (Get-Content -LiteralPath $meetingFile.FullName -Raw -Encoding UTF8) | ConvertFrom-Json
                foreach ($part in @($meeting.program)) {
                    if ($part -and (Test-Property -Object $part -Name 'imagePath') -and $part.imagePath) {
                        [void]$keep.Add([IO.Path]::GetFileName(([string]$part.imagePath).Split('?')[0]))
                    }
                    if ($part -and (Test-Property -Object $part -Name 'study') -and $part.study -and (Test-Property -Object $part.study -Name 'imagePath') -and $part.study.imagePath) {
                        [void]$keep.Add([IO.Path]::GetFileName(([string]$part.study.imagePath).Split('?')[0]))
                    }
                }
            }
            foreach ($file in @(Get-ChildItem -LiteralPath $folder.FullName -File -Recurse -ErrorAction SilentlyContinue)) {
                $isGeneratedImage = $file.Name -match '^week-\d{4}-\d{1,2}-(?:[a-z0-9-]+-)?part-\d+.*\.(?:jpg|jpeg|png)$'
                if ($isGeneratedImage -and -not $keep.Contains($file.Name)) {
                    Remove-Item -LiteralPath $file.FullName -Force -ErrorAction SilentlyContinue
                }
            }
        }
        catch {
            # A malformed cache remains intact for manual inspection.
        }
    }
}

function Repair-SharedCoverCache {
    # Deletes covers that are not valid images (partial downloads, HTML error pages,
    # zero-byte files) so they are fetched again instead of rendering as broken images.
    $removed = 0
    foreach ($file in @(Get-ChildItem -LiteralPath $script:CacheSharedCoversRoot -File -ErrorAction SilentlyContinue)) {
        if ($file.Name -notmatch '^(?:cover|study-cover)-.*\.(?:jpg|jpeg|png)$') { continue }
        if (-not (Test-FilePayload -Path $file.FullName -ExpectedKind 'image' -MaximumBytes 134217728)) {
            Remove-Item -LiteralPath $file.FullName -Force -ErrorAction SilentlyContinue
            $removed++
        }
    }
    return $removed
}

function Remove-UnusedSharedCache {
    # Runtime assets are retained separately; only covers referenced by a kept
    # week can expire with the weekly cache policy.
    $keep = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)

    $meetings = [System.Collections.Generic.List[object]]::new()
    if ($script:State -and $script:State.meeting) { [void]$meetings.Add($script:State.meeting) }
    foreach ($meetingFile in @(Get-ChildItem -LiteralPath $script:CacheWeeksRoot -File -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^(?:midweek|meeting|weekend)(?:-[a-z0-9-]+)?\.json$' })) {
        try { [void]$meetings.Add(((Get-Content -LiteralPath $meetingFile.FullName -Raw -Encoding UTF8) | ConvertFrom-Json)) }
        catch { }
    }
    foreach ($meeting in $meetings) {
        if (-not $meeting.publication -or -not (Test-Property -Object $meeting.publication -Name 'coverPath')) { continue }
        $coverName = [IO.Path]::GetFileName(([string]$meeting.publication.coverPath).Split('?')[0])
        if (-not [string]::IsNullOrWhiteSpace($coverName)) { [void]$keep.Add($coverName) }
    }

    foreach ($file in @(Get-ChildItem -LiteralPath $script:CacheSharedCoversRoot -File -ErrorAction SilentlyContinue)) {
        $isGeneratedCover = $file.Name -match '^(?:cover|study-cover)-.*\.(?:jpg|jpeg|png)$'
        if ($isGeneratedCover -and -not $keep.Contains($file.Name)) {
            Remove-Item -LiteralPath $file.FullName -Force -ErrorAction SilentlyContinue
        }
    }
}

function Save-RemoteAsset {
    param(
        [string]$Uri,
        [string]$FileName,
        [string]$Scope = 'shared'
    )

    if ([string]::IsNullOrWhiteSpace($Uri)) { return $null }

    if ($FileName -match '[\\/]') { throw 'Nome de cache invalido.' }
    if ($Scope -notin @('shared', 'shared-runtime', 'shared-covers', 'external') -and $Scope -notmatch '^week-\d{4}-\d{2}/[a-z0-9-]+/(?:midweek|weekend)$') { throw 'Pasta de cache invalida.' }
    if (-not (Test-SourceUrlAllowed -Url $Uri -Source 'remote')) { throw 'A URL do recurso deve usar HTTPS.' }
    $directory = if ($Scope -eq 'shared-runtime') { $script:CacheSharedRuntimeRoot } elseif ($Scope -eq 'shared-covers') { $script:CacheSharedCoversRoot } elseif ($Scope -eq 'shared') { $script:CacheSharedRoot } elseif ($Scope -eq 'external') { $script:CacheExternalRoot } else { Join-Path $script:CacheWeeksRoot $Scope }
    New-Item -ItemType Directory -Force -Path $directory | Out-Null
    $targetFileName = $FileName
    $targetPath = Join-Path $directory $targetFileName
    $expectedKind = Get-AssetKindFromExtension -Path $FileName
    if (-not (Test-FilePayload -Path $targetPath -ExpectedKind $expectedKind)) {
        Remove-Item -LiteralPath $targetPath -Force -ErrorAction SilentlyContinue
        $downloaded = $false
        foreach ($attempt in 1..2) {
            $temporaryPath = "$targetPath.download-$([guid]::NewGuid().ToString('N'))"
            try {
                # With -OutFile PowerShell 5 may return no response object;
                # validate the downloaded bytes instead of indexing Headers.
                Invoke-WebRequest -UseBasicParsing -Uri $Uri -Headers @{ 'User-Agent' = $script:UserAgent; Accept = '*/*' } -MaximumRedirection 5 -TimeoutSec 35 -OutFile $temporaryPath | Out-Null
                $downloadedFile = Get-Item -LiteralPath $temporaryPath -ErrorAction Stop
                if ($downloadedFile.Length -gt 134217728) { throw 'O recurso remoto excede o limite de tamanho.' }
                $signatureKind = Get-FileSignatureKind -Path $temporaryPath
                $signatureExtension = Get-FileSignatureExtension -Path $temporaryPath
                if ($signatureKind -and $signatureExtension -and (-not $expectedKind -or $signatureKind -eq $expectedKind) -and (Test-FilePayload -Path $temporaryPath -ExpectedKind $expectedKind)) {
                    if ((Get-AssetKindFromExtension -Path $FileName) -ne $signatureKind) {
                        $targetFileName = [IO.Path]::GetFileNameWithoutExtension($FileName) + $signatureExtension
                        $targetPath = Join-Path $directory $targetFileName
                    }
                    Move-Item -LiteralPath $temporaryPath -Destination $targetPath -Force
                    $downloaded = $true
                    break
                }
                throw 'A assinatura do arquivo não corresponde ao tipo esperado.'
            }
            catch {
                Add-SourceDiagnostic -Source 'asset' -Route $Uri -Field 'download' -Severity 'warning' -Message "Falha ao baixar recurso na tentativa ${attempt}: $($_.Exception.Message)"
            }
            finally { Remove-Item -LiteralPath $temporaryPath -Force -ErrorAction SilentlyContinue }
        }
        if (-not $downloaded) {
            Remove-Item -LiteralPath $targetPath -Force -ErrorAction SilentlyContinue
            Write-Warning "Nao foi possivel guardar a imagem oficial: $Uri"
            return $null
        }
    }
    return Get-CacheUrl -Scope $Scope -FileName $targetFileName
}

function Save-LocalImage {
    param(
        [string]$DataUrl,
        [string]$OriginalName = ''
    )

    if ([string]::IsNullOrWhiteSpace($DataUrl)) { return $null }
    if ($DataUrl.Length -gt 12000000) { throw 'A imagem selecionada e muito grande.' }
    $match = [regex]::Match($DataUrl, '^data:image/(?<type>jpeg|png|webp);base64,(?<data>[A-Za-z0-9+/=]+)$', [Text.RegularExpressions.RegexOptions]::IgnoreCase)
    if (-not $match.Success) { throw 'A imagem deve ser JPG, PNG ou WebP.' }
    try { $bytes = [Convert]::FromBase64String($match.Groups['data'].Value) }
    catch { throw 'Nao foi possivel interpretar a imagem selecionada.' }
    if ($bytes.Length -gt 8388608) { throw 'A imagem selecionada deve ter no maximo 8 MB.' }
    $extension = switch ($match.Groups['type'].Value.ToLowerInvariant()) { 'jpeg' { 'jpg' } 'png' { 'png' } default { 'webp' } }
    $fileName = 'custom-part-{0}.{1}' -f ([guid]::NewGuid().ToString('N'), $extension)
    $targetFolder, $targetScope = Resolve-ImageTargetLocation
    if (-not (Test-Path -LiteralPath $targetFolder -PathType Container)) { New-Item -ItemType Directory -Force -Path $targetFolder | Out-Null }
    $targetPath = Join-Path $targetFolder $fileName
    [IO.File]::WriteAllBytes($targetPath, $bytes)
    return Get-ExternalCacheUrl -Scope $targetScope -FileName $fileName
}

function Save-ExternalImageFromUrl {
    param([string]$Uri)

    if (-not (Test-SourceUrlAllowed -Url $Uri -Source 'remote')) { throw 'O link da imagem deve usar HTTPS.' }
    $targetFolder, $targetScope = Resolve-ImageTargetLocation
    if (-not (Test-Path -LiteralPath $targetFolder -PathType Container)) { New-Item -ItemType Directory -Force -Path $targetFolder | Out-Null }
    $temporaryPath = Join-Path $targetFolder ('.external-image-{0}.download' -f [guid]::NewGuid().ToString('N'))
    $targetPath = $null
    $fileName = $null
    try {
        Invoke-WebRequest -UseBasicParsing -Uri $Uri -Headers @{ 'User-Agent' = $script:UserAgent; Accept = 'image/*' } -MaximumRedirection 5 -TimeoutSec 20 -OutFile $temporaryPath | Out-Null
        $contentLength = (Get-Item -LiteralPath $temporaryPath -ErrorAction Stop).Length
        if ($contentLength -gt 134217728) { throw 'A imagem excede o limite de tamanho.' }
        $signatureExtension = Get-FileSignatureExtension -Path $temporaryPath
        if ($signatureExtension -notin @('.jpg','.png','.gif','.webp','.svg') -or -not (Test-FilePayload -Path $temporaryPath -ExpectedKind 'image')) {
            throw 'A resposta não é uma imagem válida.'
        }
        $fileName = 'external-part-{0}{1}' -f ([guid]::NewGuid().ToString('N'), $signatureExtension)
        $targetPath = Join-Path $targetFolder $fileName
        Move-Item -LiteralPath $temporaryPath -Destination $targetPath -Force
    }
    catch { if ($targetPath) { Remove-Item -LiteralPath $targetPath -Force -ErrorAction SilentlyContinue }; throw 'Nao foi possivel baixar uma imagem valida da URL informada.' }
    finally { Remove-Item -LiteralPath $temporaryPath -Force -ErrorAction SilentlyContinue }
    return Get-ExternalCacheUrl -Scope $targetScope -FileName $fileName
}

function Resolve-ImageTargetLocation {
    if ($script:State -and $script:State.meeting -and $script:State.meeting.year -and $script:State.meeting.week) {
        $year = [int]$script:State.meeting.year; $week = [int]$script:State.meeting.week
        $scope = "$(Get-MeetingCacheScope -Year $year -Week $week -Type (Get-EffectiveMeetingType) -Language (Get-SourceLanguageCode))/manual"
        $weekFolder = Join-Path $script:CacheExternalRoot $scope
        return $weekFolder, $scope
    }
    return (Join-Path $script:CacheExternalRoot 'manual'), 'manual'
}

function Get-ExternalMediaLocation {
    $folder, $scope = Resolve-ImageTargetLocation
    if (-not (Test-Path -LiteralPath $folder -PathType Container)) { New-Item -ItemType Directory -Force -Path $folder | Out-Null }
    return $folder, $scope
}

function Get-ExternalCacheUrl {
    param([string]$Scope, [string]$FileName)
    if ($Scope -eq 'external') { return "/cache/external/$FileName" }
    return "/cache/external/$Scope/$FileName"
}

function Get-MeetingCachePath {
    param([int]$Year, [int]$Week, [switch]$Create, [string]$Type = (Get-EffectiveMeetingType), [string]$Language = (Get-SourceLanguageCode))
    $safeLanguage = ([string]$Language).ToLowerInvariant() -replace '[^a-z0-9-]', ''
    if (-not $safeLanguage) { $safeLanguage = Get-DefaultSourceLanguage }
    $meetingType = if ($Type -eq 'weekend') { 'weekend' } else { 'midweek' }
    $name = "$meetingType.json"
    return Join-Path (Get-MeetingTypeCacheDirectory -Year $Year -Week $Week -Type $meetingType -Create:$Create -Language $safeLanguage) $name
}

function Save-MeetingCache {
    param([object]$Meeting)
    Normalize-MeetingCachePaths -Meeting $Meeting
    $meetingLanguage = if (Test-Property -Object $Meeting -Name 'language') { [string]$Meeting.language } else { Get-SourceLanguageCode }
    $path = Get-MeetingCachePath -Year $Meeting.year -Week $Meeting.week -Type ([string]$Meeting.type) -Language $meetingLanguage -Create
    $temporaryPath = "$path.tmp"
    [IO.File]::WriteAllText($temporaryPath, ($Meeting | ConvertTo-Json -Depth 20), [Text.UTF8Encoding]::new($false))
    Move-Item -LiteralPath $temporaryPath -Destination $path -Force
    Remove-OldWeekCache -KeepWeeks ([int]$script:State.settings.cacheWeeks)
}

function Get-CachedMeeting {
    param([int]$Year, [int]$Week)
    $language = Get-SourceLanguageCode
    $type = Get-EffectiveMeetingType
    $candidates = [System.Collections.Generic.List[string]]::new()
    $newPath = Get-MeetingCachePath -Year $Year -Week $Week -Type $type -Language $language
    [void]$candidates.Add($newPath)

    # Read the previous flat names only as compatibility fallbacks.
    $newScopeRoot = Get-WeekCacheDirectory -Year $Year -Week $Week -Language $language
    $legacyScopeRoot = Join-Path $script:CacheWeeksRoot ("week-{0}-{1:00}" -f $Year, $Week)
    $legacyNames = if ($type -eq 'weekend') { @('weekend.json', "weekend-$language.json") } else { @('meeting.json', "meeting-$language.json") }
    $legacyLanguageRoot = Join-Path $script:CacheWeeksRoot ("week-{0}-{1:00}-{2}" -f $language, $Year, $Week)
    foreach ($root in @($newScopeRoot, $legacyScopeRoot, $legacyLanguageRoot)) {
        foreach ($name in $legacyNames) {
            $candidate = Join-Path $root $name
            if (-not $candidates.Contains($candidate)) { [void]$candidates.Add($candidate) }
        }
    }
    [void]$candidates.Add((Join-Path $script:StorageRoot ("week-{0}-{1:00}.json" -f $Year, $Week)))

    foreach ($path in $candidates) {
        if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { continue }
        try {
            $meeting = (Get-Content -LiteralPath $path -Raw -Encoding UTF8) | ConvertFrom-Json
            if ((Get-MeetingType $meeting) -ne $type) { continue }
            $evidence = Get-MeetingLanguageEvidence -Meeting $meeting -Path $path
            if ($evidence -ne $language) {
                Add-SourceDiagnostic -Source 'cache' -Route $path -Field 'language' -Severity 'warning' -Message "Cache ignorado: identidade de idioma incompatível ($evidence, esperado $language)."
                continue
            }
            if (-not (Test-Property -Object $meeting -Name 'language')) { $meeting | Add-Member -NotePropertyName language -NotePropertyValue $evidence -Force }
            Normalize-MeetingCachePaths -Meeting $meeting
            return $meeting
        }
        catch {
            Add-SourceDiagnostic -Source 'cache' -Route $path -Field 'json' -Severity 'warning' -Message 'Cache local inválido; tentando a próxima cópia compatível.'
        }
    }
    return $null
}

function Test-MeetingCacheFresh {
    param([object]$Meeting)
    if (-not $Meeting -or -not $Meeting.fetchedAt) { return $false }
    if ((Test-Property -Object $Meeting -Name 'publication') -and $Meeting.publication -and [string]::IsNullOrWhiteSpace([string]$Meeting.publication.coverPath)) { return $false }
    try {
        $ageHours = ((Get-Date) - [datetime]$Meeting.fetchedAt).TotalHours
        $options = Get-SourceOptions
        return $ageHours -ge 0 -and $ageHours -lt [int]$options.cacheRevalidateHours
    }
    catch { return $false }
}

function Get-SeedMeeting {
    param([int]$Year = 0, [int]$Week = 0, [string]$Language = (Get-SourceLanguageCode))
    $seedPath = Join-Path $script:AppRoot 'seed\week-2026-36.json'
    if (-not (Test-Path -LiteralPath $seedPath -PathType Leaf)) {
        return $null
    }
    try {
        $meeting = (Get-Content -LiteralPath $seedPath -Raw -Encoding UTF8) | ConvertFrom-Json
        if ($Year -gt 0 -and $Week -gt 0 -and -not (Test-ResolvedMeetingIdentity -Meeting $meeting -Year $Year -Week $Week -Language $Language -Quiet)) { return $null }
        return $meeting
    }
    catch { return $null }
}
