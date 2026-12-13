function Get-PlaylistRuntimeScope {
    if ($script:State -and $script:State.meeting -and $script:State.meeting.year -and $script:State.meeting.week) {
        return Get-MeetingCacheScope -Year ([int]$script:State.meeting.year) -Week ([int]$script:State.meeting.week) -Type (Get-EffectiveMeetingType) -Language (Get-SourceLanguageCode)
    }
    return 'unassigned'
}

function Get-PlaylistStagingPath {
    param([string]$Token)
    $runtimeRoot = if ($script:StorageRuntimeRoot) { $script:StorageRuntimeRoot } else { Join-Path $script:StorageRoot 'runtime' }
    $current = Join-Path (Join-Path $runtimeRoot (Get-PlaylistRuntimeScope)) (Join-Path 'playlist-staging' $Token)
    if (Test-Path -LiteralPath $current -PathType Container) { return $current }
    if ($Token -match '^[A-Fa-f0-9]{32}$' -and (Test-Path -LiteralPath $runtimeRoot -PathType Container)) {
        $manifest = @(Get-ChildItem -LiteralPath $runtimeRoot -Filter "playlist-import-$Token.json" -File -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1)[0]
        if ($manifest) { return $manifest.Directory.FullName }
    }
    return $current
}

function Get-PlaylistStagingManifestPath {
    param([string]$Token)
    if ($Token -notmatch '^[A-Fa-f0-9]{32}$') { return $null }
    $stagingPath = Get-PlaylistStagingPath -Token $Token
    $current = Join-Path $stagingPath "playlist-import-$Token.json"
    if (Test-Path -LiteralPath $current -PathType Leaf) { return $current }
    $runtimeRoot = if ($script:StorageRuntimeRoot) { $script:StorageRuntimeRoot } else { Join-Path $script:StorageRoot 'runtime' }
    $manifest = @(Get-ChildItem -LiteralPath $runtimeRoot -Filter "playlist-import-$Token.json" -File -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1)[0]
    if ($manifest) { return $manifest.FullName }
    return $null
}

function Get-PlaylistRuntimeDirectory {
    $runtimeRoot = if ($script:StorageRuntimeRoot) { $script:StorageRuntimeRoot } else { Join-Path $script:StorageRoot 'runtime' }
    $directory = Join-Path (Join-Path $runtimeRoot (Get-PlaylistRuntimeScope)) 'playlist-runtime'
    New-Item -ItemType Directory -Force -Path $directory | Out-Null
    return $directory
}

function ConvertTo-ExternalFolderName {
    param([string]$Name, [string]$Fallback = 'playlist')
    $safe = ([string]$Name).Trim() -replace '[<>:"/\\|?*\x00-\x1F]', '-'
    try { $safe = $safe.Normalize([Text.NormalizationForm]::FormD) -replace '\p{Mn}', '' } catch { }
    $safe = $safe -replace '[^A-Za-z0-9._-]+', '-' -replace '-+', '-'
    $safe = $safe.Trim('-', '.')
    if (-not $safe) { $safe = $Fallback }
    if ($safe.Length -gt 80) { $safe = $safe.Substring(0, 80).Trim(' ', '.') }
    return $safe
}

function Get-ExternalPlaylistLocation {
    param([string]$PlaylistName)
    $weekScope = Get-PlaylistRuntimeScope
    $folderName = ConvertTo-ExternalFolderName -Name $PlaylistName
    $folder = Join-Path (Join-Path $script:CacheExternalRoot $weekScope) $folderName
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    return $folder, "$weekScope/$folderName"
}

function Remove-ExpiredPlaylistStaging {
    param([int]$MaxAgeHours = 24, [switch]$All)
    $cutoff = (Get-Date).AddHours(-[Math]::Max(1, $MaxAgeHours))
    $runtimeRoot = if ($script:StorageRuntimeRoot) { $script:StorageRuntimeRoot } else { Join-Path $script:StorageRoot 'runtime' }
    foreach ($manifest in @(Get-ChildItem -LiteralPath $runtimeRoot -Filter 'playlist-import-*.json' -File -Recurse -ErrorAction SilentlyContinue)) {
        $token = [regex]::Match($manifest.Name, '^playlist-import-([A-Fa-f0-9]{32})\.json$').Groups[1].Value
        if (-not $token -or (-not $All -and $manifest.LastWriteTime -ge $cutoff)) { continue }
        Remove-Item -LiteralPath $manifest.FullName -Force -ErrorAction SilentlyContinue
        $staging = $manifest.Directory.FullName
        if ((Test-Path -LiteralPath $staging -PathType Container) -and $staging -match '[\\/]playlist-staging[\\/][A-Fa-f0-9]{32}$') {
            Remove-Item -LiteralPath $staging -Recurse -Force -ErrorAction SilentlyContinue
        }
    }
    if ($All -and (Test-Path -LiteralPath $runtimeRoot -PathType Container)) {
        foreach ($staging in @(Get-ChildItem -LiteralPath $runtimeRoot -Directory -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.Name -eq 'playlist-staging' })) {
            Remove-Item -LiteralPath $staging.FullName -Recurse -Force -ErrorAction SilentlyContinue
        }
        foreach ($file in @(Get-ChildItem -LiteralPath $runtimeRoot -File -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^playlist-(?:upload-.*\.jwlplaylist|.*\.db(?:-(?:wal|shm))?)$' })) {
            Remove-Item -LiteralPath $file.FullName -Force -ErrorAction SilentlyContinue
        }
    }
}

function Remove-LegacyPlaylistArtifacts {
    # Older runs left SQLite sidecars beside state.json. They are runtime
    # artifacts, not playlist data, and must never be removed from a live DB.
    foreach ($file in @(Get-ChildItem -LiteralPath $script:StorageRoot -File -ErrorAction SilentlyContinue | Where-Object {
        $_.Name -match '^playlist-[A-Fa-f0-9]{32}\.db(?:-(?:wal|shm))?$'
    })) {
        Remove-Item -LiteralPath $file.FullName -Force -ErrorAction SilentlyContinue
    }
}

function Save-PlaylistStaging {
    param([string]$Token, [object[]]$Items, [string]$PlaylistName = 'playlist')
    $staging = Get-PlaylistStagingPath -Token $Token
    New-Item -ItemType Directory -Force -Path $staging | Out-Null
    $path = Join-Path $staging "playlist-import-$Token.json"
    $payload = [pscustomobject]@{ createdAt = (Get-Date).ToString('o'); playlistName = $PlaylistName; items = @($Items) }
    [IO.File]::WriteAllText($path, ($payload | ConvertTo-Json -Depth 12), [Text.UTF8Encoding]::new($false))
}

function Get-PlaylistStaging {
    param([string]$Token)
    if ($Token -notmatch '^[A-Fa-f0-9]{32}$') { return $null }
    $path = Get-PlaylistStagingManifestPath -Token $Token
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { return $null }
    try { return (Get-Content -LiteralPath $path -Raw -Encoding UTF8) | ConvertFrom-Json } catch { return $null }
}

function Remove-PlaylistStaging {
    param([string]$Token)

    if ($Token -notmatch '^[A-Fa-f0-9]{32}$') { return }
    $stagingPath = Get-PlaylistStagingPath -Token $Token
    if ((Test-Path -LiteralPath $stagingPath -PathType Container) -and $stagingPath -match '[\\/]playlist-staging[\\/][A-Fa-f0-9]{32}$') {
        Remove-Item -LiteralPath $stagingPath -Recurse -Force -ErrorAction SilentlyContinue
    }
}

function Copy-PlaylistAssetToStaging {
    param([System.IO.Compression.ZipArchive]$Zip, [object]$Media, [string]$Token)
    $relative = [string](Get-ObjectPropertyValue -Object $Media -Names @('FilePath', 'filePath', 'Path', 'path', 'RelativePath', 'relativePath'))
    $name = [string](Get-ObjectPropertyValue -Object $Media -Names @('OriginalFilename', 'originalFilename', 'FileName', 'fileName', 'Name', 'name'))
    $relative = $relative.Trim().Replace('/', '\')
    if ($relative -match '(^|[\\/])\.\.([\\/]|$)' -or [IO.Path]::IsPathRooted($relative)) { $relative = '' }
    $extension = [IO.Path]::GetExtension($name).ToLowerInvariant()
    if (-not $extension) { $extension = [IO.Path]::GetExtension($relative).ToLowerInvariant() }
    if (-not $extension) {
        $mime = [string](Get-ObjectPropertyValue -Object $Media -Names @('MimeType', 'mimeType'))
        $extension = switch -Regex ($mime.ToLowerInvariant()) {
            '^image/jpeg$' { '.jpg'; break }
            '^image/png$' { '.png'; break }
            '^image/webp$' { '.webp'; break }
            '^image/gif$' { '.gif'; break }
            '^video/mp4$' { '.mp4'; break }
            '^video/webm$' { '.webm'; break }
            '^video/ogg$' { '.ogv'; break }
            default { '' }
        }
    }
    if ($extension -notin @('.mp4', '.m4v', '.webm', '.ogg', '.ogv', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg')) { return $null }
    $staging = Get-PlaylistStagingPath -Token $Token
    New-Item -ItemType Directory -Force -Path $staging | Out-Null
    $fileName = [guid]::NewGuid().ToString('N') + $extension
    $target = Join-Path $staging $fileName
    $entry = $null
    if ($relative) {
        $entry = $Zip.GetEntry($relative)
        if (-not $entry) {
            $entry = @($Zip.Entries | Where-Object { $_.FullName.Replace('/', '\').TrimStart('\') -ieq $relative.TrimStart('\') } | Select-Object -First 1)[0]
        }
    }
    if ($entry -and $entry.Length -gt 0 -and $entry.Length -le 2147483648) {
        $input = $entry.Open(); $output = [IO.File]::Create($target)
        try { $input.CopyTo($output) } finally { $input.Dispose(); $output.Dispose() }
    }
    else {
        $localPath = Find-JwLibraryMediaByHash -Hash ([string](Get-ObjectPropertyValue -Object $Media -Names @('Hash', 'hash', 'Checksum', 'checksum')))
        if (-not $localPath) { return $null }
        Copy-Item -LiteralPath $localPath -Destination $target -Force
    }
    $expectedKind = Get-AssetKindFromExtension -Path $target
    if (-not (Test-FilePayload -Path $target -ExpectedKind $expectedKind -MaximumBytes 2147483648)) {
        Remove-Item -LiteralPath $target -Force -ErrorAction SilentlyContinue
        return $null
    }
    [pscustomobject]@{
        url = "/cache/external/staged/$Token/$fileName"
        stagedFile = $fileName
        type = if ($extension -in @('.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg')) { 'image' } else { 'video' }
    }
}

function New-PlaylistReviewItem {
    param([string]$Id, [string]$Title, [string]$SourceId, [int]$SortOrder, [object]$Asset = $null, [object]$PosterAsset = $null, [object]$Resolved = $null, [object]$CatalogReference = $null, [string]$Warning = '')
    $url = if ($Asset) { [string]$Asset.url } elseif ($Resolved) { [string]$Resolved.Url } else { '' }
    $type = if ($Asset) { [string]$Asset.type } elseif ($Resolved) { 'video' } else { 'unknown' }
    [pscustomobject]@{
        id = $Id; title = $Title; url = $url
        poster = if ($PosterAsset) { [string]$PosterAsset.url } elseif ($Resolved -and $Resolved.Poster) { [string]$Resolved.Poster } elseif ($type -eq 'image') { $url } else { '' }
        type = $type; source = 'playlist'; sourceId = $SourceId; sortOrder = $SortOrder; available = [bool]$url; warning = $Warning
        stagedFile = if ($Asset) { [string]$Asset.stagedFile } else { '' }
        stagedPosterFile = if ($PosterAsset) { [string]$PosterAsset.stagedFile } else { '' }
        sourceUrl = if ($Resolved) { [string]$Resolved.sourceUrl } else { '' }
        canonicalUrl = if ($Resolved) { [string]$Resolved.canonicalUrl } else { $url }
        resolvedAt = if ($Resolved) { [string]$Resolved.resolvedAt } else { '' }
        catalogReference = $CatalogReference
        resolverVersion = if ($Resolved) { [string]$Resolved.resolverVersion } else { '' }
        partId = ''; documentId = ''; paragraph = ''; role = 'playlist'
    }
}

function Import-JwlPlaylist {
    param([string]$FilePath, [string]$PlaylistName = '')
    if ((Get-SourceOptions).allowPlaylist -eq $false) { throw 'A importação de playlists está desativada em Configurações > Fontes.' }
    if ([IO.Path]::GetExtension($FilePath).ToLowerInvariant() -ne '.jwlplaylist' -or -not (Test-Path -LiteralPath $FilePath -PathType Leaf)) { throw 'Selecione um arquivo .jwlplaylist existente.' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [IO.Compression.ZipFile]::OpenRead($FilePath)
    $dbPath = Join-Path (Get-PlaylistRuntimeDirectory) ('playlist-' + [guid]::NewGuid().ToString('N') + '.db')
    $token = [guid]::NewGuid().ToString('N')
    try {
        $manifest = $null; $manifestEntry = $zip.GetEntry('manifest.json')
        if ($manifestEntry) {
            $reader = [IO.StreamReader]::new($manifestEntry.Open())
            try { $manifest = $reader.ReadToEnd() | ConvertFrom-Json } catch { Add-SourceDiagnostic -Source 'playlist' -Route 'manifest.json' -Message 'O manifesto da playlist não pôde ser interpretado.' } finally { $reader.Dispose() }
        }
        $schemaSource = Get-ObjectPropertyValue -Object $manifest -Names @('userDataBackup', 'UserDataBackup')
        $schemaVersion = [int](Get-ObjectPropertyValue -Object $schemaSource -Names @('schemaVersion', 'SchemaVersion'))
        $schemaWarning = if ($schemaVersion -and $schemaVersion -notin @($script:JwSourceRegistry.playlist.schemaVersions)) { "Schema $schemaVersion não foi validado; os itens foram lidos com o adaptador compatível." } else { '' }
        $db = $zip.GetEntry('userData.db')
        if (-not $db -or $db.Length -gt 52428800) { throw 'Banco de dados da playlist ausente ou muito grande.' }
        if (@($zip.Entries).Count -gt 25000) { throw 'A playlist possui entradas demais para ser analisada com segurança.' }
        $uncompressedSize = [double]0
        foreach ($entry in @($zip.Entries)) {
            if ($entry.FullName -match '(^|[\\/])\.\.([\\/]|$)' -or [IO.Path]::IsPathRooted($entry.FullName)) { throw 'A playlist contém um caminho de arquivo inválido.' }
            $uncompressedSize += [double]$entry.Length
            if ($uncompressedSize -gt 4294967296) { throw 'A playlist excede o limite de descompactação de 4 GB.' }
        }
        $input = $db.Open(); $output = [IO.File]::Create($dbPath)
        try { $input.CopyTo($output) } finally { $input.Dispose(); $output.Dispose() }
        $tables = @([PanelSqlite]::Query($dbPath, "SELECT name FROM sqlite_master WHERE type='table'") | ForEach-Object { $_.name })
        if ('PlaylistItem' -notin $tables) { throw 'A playlist não possui itens reconhecíveis.' }
        $rows = @([PanelSqlite]::Query($dbPath, 'SELECT * FROM PlaylistItem ORDER BY PlaylistItemId'))
        $localMedia = if ('IndependentMedia' -in $tables) { @([PanelSqlite]::Query($dbPath, 'SELECT * FROM IndependentMedia')) } else { @() }
        $localMap = if ('PlaylistItemIndependentMediaMap' -in $tables) { @([PanelSqlite]::Query($dbPath, 'SELECT * FROM PlaylistItemIndependentMediaMap')) } else { @() }
        $locations = if ('Location' -in $tables) { @([PanelSqlite]::Query($dbPath, 'SELECT * FROM Location')) } else { @() }
        $locationMap = if ('PlaylistItemLocationMap' -in $tables) { @([PanelSqlite]::Query($dbPath, 'SELECT * FROM PlaylistItemLocationMap')) } else { @() }
        $items = [System.Collections.Generic.List[object]]::new(); $sortOrder = 0; $skipped = 0
        $catalog = Read-WolCatalog -Language (Get-SourceLanguageCode)
        foreach ($row in $rows) {
            $title = ([string](Get-ObjectPropertyValue -Object $row -Names @('Label', 'label'))).Trim()
            $playlistId = [string](Get-ObjectPropertyValue -Object $row -Names @('PlaylistItemId', 'playlistItemId'))
            if (-not $title) { $title = "Item da playlist $playlistId" }
            $created = 0
            $localAssetAdded = $false
            $posterAsset = $null
            $thumbnailPath = [string](Get-ObjectPropertyValue -Object $row -Names @('ThumbnailFilePath', 'thumbnailFilePath'))
            if ($thumbnailPath) {
                $thumbnailMedia = @($localMedia | Where-Object { [string](Get-ObjectPropertyValue -Object $_ -Names @('FilePath', 'filePath')) -eq $thumbnailPath } | Select-Object -First 1)[0]
                if ($thumbnailMedia) { $posterAsset = Copy-PlaylistAssetToStaging -Zip $zip -Media $thumbnailMedia -Token $token }
            }
            foreach ($map in @($localMap | Where-Object { [string]$_.PlaylistItemId -eq $playlistId })) {
                $mediaId = [string](Get-ObjectPropertyValue -Object $map -Names @('IndependentMediaId', 'independentMediaId'))
                $media = @($localMedia | Where-Object { [string]$_.IndependentMediaId -eq $mediaId } | Select-Object -First 1)[0]
                $asset = if ($media) { Copy-PlaylistAssetToStaging -Zip $zip -Media $media -Token $token } else { $null }
                $warning = if ($asset) { '' } else { 'O arquivo interno não foi encontrado. Ative o cache local do JW Library ou envie a mídia manualmente.' }
                if ($asset) {
                    [void]$items.Add((New-PlaylistReviewItem -Id "playlist-$playlistId-media-$mediaId" -Title $title -SourceId ('playlist:{0}:media:{1}' -f $playlistId, $mediaId) -SortOrder $sortOrder -Asset $asset -PosterAsset $posterAsset))
                    $sortOrder++; $created++; $localAssetAdded = $true
                }
            }
            if (-not $localAssetAdded) {
                foreach ($map in @($locationMap | Where-Object { [string]$_.PlaylistItemId -eq $playlistId })) {
                $locationId = [string](Get-ObjectPropertyValue -Object $map -Names @('LocationId', 'locationId'))
                $location = @($locations | Where-Object { [string]$_.LocationId -eq $locationId } | Select-Object -First 1)[0]
                $pub = [string](Get-ObjectPropertyValue -Object $location -Names @('KeySymbol', 'keySymbol'))
                $track = [int](Get-ObjectPropertyValue -Object $location -Names @('Track', 'track'))
                $issue = [string](Get-ObjectPropertyValue -Object $location -Names @('IssueTagNumber', 'issueTagNumber'))
                # Location remains the authoritative playlist reference. The
                # catalog only labels a known mnemonic; it never alters media resolution.
                $catalogReference = if ($pub) { Parse-WolReference -Value $pub -Catalog $catalog -Language (Get-SourceLanguageCode) } else { $null }
                $resolved = if ($pub -and $track -gt 0) { Resolve-JwMedia -PubCode $pub -Track $track -Issue $issue } else { $null }
                $warning = if ($resolved) { '' } else { 'A referência oficial não possui uma mídia reproduzível no momento.' }
                if (-not $resolved) { $skipped++ }
                    [void]$items.Add((New-PlaylistReviewItem -Id "playlist-$playlistId-location-$locationId" -Title $title -SourceId ('playlist:{0}:location:{1}' -f $playlistId, $locationId) -SortOrder $sortOrder -Resolved $resolved -PosterAsset $posterAsset -CatalogReference $catalogReference -Warning $warning))
                    $sortOrder++; $created++
                }
            }
            if (-not $created) {
                $skipped++; [void]$items.Add((New-PlaylistReviewItem -Id "playlist-$playlistId" -Title $title -SourceId "playlist:$playlistId" -SortOrder $sortOrder -Warning 'Este item não contém uma mídia nem uma referência oficial reconhecida.'))
                $sortOrder++
            }
        }
        if (-not $items.Count) { throw 'A playlist não possui itens reconhecíveis.' }
        if (-not $PlaylistName) { $PlaylistName = [IO.Path]::GetFileNameWithoutExtension($FilePath) }
        Save-PlaylistStaging -Token $token -Items $items.ToArray() -PlaylistName $PlaylistName
        [pscustomobject]@{ token = $token; schemaVersion = $schemaVersion; schemaWarning = $schemaWarning; items = $items.ToArray(); itemCount = @($items | Where-Object available).Count; skipped = $skipped }
    }
    finally {
        $zip.Dispose()
        foreach ($path in @($dbPath, "$dbPath-wal", "$dbPath-shm")) {
            Remove-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue
        }
    }
}

function Commit-JwlPlaylistImport {
    param([string]$Token, [string[]]$ItemIds)
    $staging = Get-PlaylistStaging -Token $Token
    if (-not $staging) { throw 'A revisão da playlist expirou. Importe o arquivo novamente.' }
    $selected = @($staging.items | Where-Object { $_.id -in $ItemIds -and $_.available })
    if (-not $selected.Count) { throw 'Selecione pelo menos uma mídia disponível.' }
    $stagingPath = Get-PlaylistStagingPath -Token $Token; $result = [System.Collections.Generic.List[object]]::new()
    $playlistName = [string](Get-ObjectPropertyValue -Object $staging -Names @('playlistName', 'name'))
    $targetFolder, $targetScope = Get-ExternalPlaylistLocation -PlaylistName $playlistName
    foreach ($item in $selected) {
        if ($item.stagedFile) {
            $source = Join-Path $stagingPath ([string]$item.stagedFile)
            if (-not (Test-Path -LiteralPath $source -PathType Leaf)) {
                throw 'Uma mídia selecionada não está mais disponível na revisão. Importe a playlist novamente.'
            }
            $stagedUrl = [string]$item.url
            $targetName = 'playlist-' + [guid]::NewGuid().ToString('N') + [IO.Path]::GetExtension($source)
            Move-Item -LiteralPath $source -Destination (Join-Path $targetFolder $targetName) -Force
            $item.url = "/cache/external/$targetScope/$targetName"; $item.canonicalUrl = $item.url; $item.stagedFile = ''
            if ([string]$item.type -eq 'image' -or [string]$item.poster -eq $stagedUrl) {
                $item.poster = $item.url
            }
        }
        if ($item.stagedPosterFile) {
            $posterSource = Join-Path $stagingPath ([string]$item.stagedPosterFile)
            if (Test-Path -LiteralPath $posterSource -PathType Leaf) {
                $posterName = 'playlist-poster-' + [guid]::NewGuid().ToString('N') + [IO.Path]::GetExtension($posterSource)
                Move-Item -LiteralPath $posterSource -Destination (Join-Path $targetFolder $posterName) -Force
                $item.poster = "/cache/external/$targetScope/$posterName"
            }
            $item.stagedPosterFile = ''
        }
        [void]$result.Add($item)
    }
    @($result)
}

function Receive-JwlPlaylistUpload {
    param([System.Net.HttpListenerRequest]$Request)
    $filename = [uri]::UnescapeDataString([string]$Request.Headers['X-Filename'])
    if ([IO.Path]::GetExtension($filename).ToLowerInvariant() -ne '.jwlplaylist') { throw 'Selecione um arquivo .jwlplaylist.' }
    if ($Request.ContentLength64 -le 0 -or $Request.ContentLength64 -gt 536870912) { throw 'A playlist deve ter até 512 MB.' }
    $temporaryPath = Join-Path (Get-PlaylistRuntimeDirectory) ('playlist-upload-' + [guid]::NewGuid().ToString('N') + '.jwlplaylist')
    $output = [IO.File]::Create($temporaryPath)
    try { try { $Request.InputStream.CopyTo($output, 65536) } finally { $output.Dispose() }; Import-JwlPlaylist -FilePath $temporaryPath -PlaylistName ([IO.Path]::GetFileNameWithoutExtension($filename)) }
    finally { Remove-Item -LiteralPath $temporaryPath -Force -ErrorAction SilentlyContinue }
}
