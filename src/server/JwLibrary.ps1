function Get-JwLibraryPaths {
    # JW Library's Microsoft Store package is discoverable through Appx only on Windows.
    # On Linux/macOS the optional local-cache integration is simply unavailable.
    if (-not (Get-Command -Name 'Get-AppxPackage' -CommandType Cmdlet -ErrorAction SilentlyContinue)) {
        return $null
    }
    $package = Get-AppxPackage -Name 'WatchtowerBibleandTractSo.45909CDBADF3C' -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $package) { return $null }
    $localState = Join-Path (Join-Path (Join-Path $env:LOCALAPPDATA 'Packages') $package.PackageFamilyName) 'LocalState'
    $userData = Join-Path $localState 'Userdata\\userData.db'
    return [pscustomobject]@{
        packageFamily = $package.PackageFamilyName
        version = [string]$package.Version
        installPath = [string]$package.InstallLocation
        localState = $localState
        userDataPath = $userData
        catalogPath = Join-Path (Join-Path (Join-Path $localState 'Catalog') 'Production') 'catalog.db'
    }
}

function Get-JwLibraryStatus {
    $paths = Get-JwLibraryPaths
    if (-not $paths) {
        return [pscustomobject]@{ available = $false; enabled = $false; message = 'JW Library não foi encontrada neste computador.' }
    }
    $schema = $null
    if ((Test-Path -LiteralPath $paths.userDataPath -PathType Leaf) -and ('PanelSqlite' -as [type])) {
        try {
            $tables = @([PanelSqlite]::Query($paths.userDataPath, "SELECT name FROM sqlite_master WHERE type='table'") | ForEach-Object { $_.name })
            $schema = [pscustomobject]@{
                userData = $true
                playlistTables = @('PlaylistItem', 'IndependentMedia', 'Location') | Where-Object { $_ -in $tables }
            }
        }
        catch { $schema = [pscustomobject]@{ userData = $false; warning = 'O banco local não pôde ser lido em modo somente leitura.' } }
    }
    $options = Get-SourceOptions
    return [pscustomobject]@{
        available = $true
        enabled = ($options.jwLibraryMode -eq 'fallback')
        mode = [string]$options.jwLibraryMode
        version = $paths.version
        localState = $paths.localState
        userDataAvailable = Test-Path -LiteralPath $paths.userDataPath -PathType Leaf
        catalogAvailable = Test-Path -LiteralPath $paths.catalogPath -PathType Leaf
        schema = $schema
        message = if ($options.jwLibraryMode -eq 'fallback') { 'Cache local será consultado apenas como fallback.' } else { 'Cache local detectado, mas desativado por configuração.' }
    }
}

function Find-JwLibraryMediaByHash {
    param([string]$Hash)
    $options = Get-SourceOptions
    if ($options.jwLibraryMode -ne 'fallback' -or $Hash -notmatch '^[A-Fa-f0-9]{16,}$') { return $null }
    $paths = Get-JwLibraryPaths
    if (-not $paths -or -not (Test-Path -LiteralPath $paths.userDataPath -PathType Leaf) -or -not ('PanelSqlite' -as [type])) { return $null }
    try {
        $rows = @([PanelSqlite]::Query($paths.userDataPath, "SELECT * FROM IndependentMedia WHERE Hash = '$Hash'") | Select-Object -First 1)
        $row = $rows[0]
        if (-not $row) { return $null }
        $candidate = [string]$row.FilePath
        if (-not [IO.Path]::IsPathRooted($candidate)) { $candidate = Join-Path (Split-Path -Parent $paths.userDataPath) $candidate }
        if (Test-Path -LiteralPath $candidate -PathType Leaf) { return $candidate }
    }
    catch {
        Add-SourceDiagnostic -Source 'jw-library' -Route 'LocalState/Userdata' -Message 'O cache local não pôde fornecer a mídia solicitada.'
    }
    return $null
}
