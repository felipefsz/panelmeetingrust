[CmdletBinding()]
param(
    [ValidateRange(0, 65535)]
    [int]$Port = 0,

    [string]$BindAddress = '',

    [switch]$NoAutomaticUpdate,

    [switch]$Interactive,

    # Internal worker mode: prepare online data without delaying the local listener.
    [switch]$PrepareOnly,

    [string]$PrepareOutputPath = '',

    # Optional target/progress files used by the asynchronous refresh worker.
    [int]$PrepareYear = 0,

    [int]$PrepareWeek = 0,

    [string]$PrepareProgressPath = '',
    [ValidateSet('midweek', 'weekend')][string]$PrepareMeetingType = 'midweek',

    [string]$PrepareSourceLanguage = '',

    # Internal metadata worker. It downloads only WOL catalog tables and never
    # loads the operator state or a local Watchtower Library installation.
    [switch]$RefreshWolCatalogOnly,

    [string]$CatalogOutputPath = '',

    [string]$CatalogLanguage = '',

    # Worker options: also refresh the official song list / skip the WOL tables.
    [switch]$IncludeSongs,

    # Internal worker that downloads meeting videos to this computer.
    [string]$MediaDownloadJob = '',

    [string]$MediaDownloadProgress = '',

    [string]$MediaDownloadResult = '',

    [switch]$SkipWolCatalog
)

# Request handlers and preparation workers catch failures at their boundaries.
$ErrorActionPreference = 'Stop'

# Load the Windows image reader before either listener or preparation mode.
Add-Type -AssemblyName System.Drawing -ErrorAction SilentlyContinue


$script:AppRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
. (Join-Path $script:AppRoot 'src/server/RuntimeSettings.ps1')
$runtimeSettings = Resolve-PanelRuntimeSettings -Root $script:AppRoot -Port $Port -BindAddress $BindAddress
$Port = $runtimeSettings.Port
$script:BindAddress = $runtimeSettings.BindAddress
$script:SourceRoot = Join-Path $script:AppRoot 'src'
$script:WebRoot = Join-Path $script:SourceRoot 'web'
$testDataRoot = [string]$env:PANEL_TEST_DATA_DIR
if (-not [string]::IsNullOrWhiteSpace($testDataRoot)) {
    # Explicit test-only override: keep test state/cache outside the working tree
    # and never point the test server at the operator's normal storage/cache.
    if (-not [IO.Path]::IsPathRooted($testDataRoot)) { throw 'PANEL_TEST_DATA_DIR deve ser um caminho absoluto.' }
    $testDataRoot = [IO.Path]::GetFullPath($testDataRoot)
    $script:StorageRoot = Join-Path $testDataRoot 'storage'
    $script:CacheRoot = Join-Path $testDataRoot 'cache'
}
else {
    $script:StorageRoot = Join-Path $script:AppRoot 'storage'
    $script:CacheRoot = Join-Path $script:AppRoot 'cache'
}
$script:StorageRuntimeRoot = Join-Path $script:StorageRoot 'runtime'
$script:ConfigRoot = Join-Path $script:AppRoot 'config'
$script:CacheWeeksRoot = Join-Path $script:CacheRoot 'weeks'
$script:CacheSharedRoot = Join-Path $script:CacheRoot 'shared'
$script:CacheSharedRuntimeRoot = Join-Path $script:CacheSharedRoot 'runtime'
$script:CacheSharedCoversRoot = Join-Path $script:CacheSharedRoot 'covers'
$script:CacheSharedMediaRoot = Join-Path $script:CacheSharedRoot 'media'
$script:CacheExternalRoot = Join-Path $script:CacheRoot 'external'
$script:StatePath = Join-Path $script:StorageRoot 'state.json'
$script:LastWeekCheck = [datetime]::MinValue
$script:ManualWeekSelection = $false
$script:LastTimerTick = [datetime]::MinValue
$script:StopRequested = $false
$script:StartupResultPath = ''
$script:PreparationProgressPath = ''
$script:PreparationProgressSignature = ''
$script:PreparationYear = 0
$script:PreparationWeek = 0
$script:PreparationMeetingType = ''
$script:PreparationStartedAt = [datetime]::MinValue
$script:PreparationJobId = ''
$script:PreparationProcess = $null
$script:CatalogRefreshResultPath = ''
$script:CatalogRefreshLanguage = ''
$script:CatalogRefreshStartedAt = [datetime]::MinValue
$script:LastCatalogRefreshCheck = [datetime]::MinValue
$script:LastSongCatalogAttempt = [datetime]::MinValue
$script:LastMediaReconcile = [datetime]::MinValue
$script:LastExternalMediaInventory = [datetime]::MinValue
$script:LastExternalMediaSignature = ''
$script:StateJsonCache = ''
$script:StateJsonRevision = -1
$script:VideoJsonCache = ''
$script:VideoJsonStamp = -1
$script:VideoTelemetryStamp = 0
$script:MediaUrlResolutionCache = @{}
$script:SongCatalogCache = @{}
$script:SongCatalogRefreshedAt = @{}
# Single source for the project identity: config/app.json. Everything that shows or reports
# the name or version reads it from here (see scripts/sync-app-info.cjs for the static files).
$script:AppInfo = Get-Content -LiteralPath (Join-Path $script:ConfigRoot 'app.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$script:PublicVersion = [string]$script:AppInfo.version
$script:DefaultVideoQuality = '1080p'
$script:UserAgent = '{0}/{1} (local, non-commercial display helper)' -f $script:AppInfo.userAgentToken, ($script:PublicVersion -replace '^(\d+\.\d+).*$', '$1')
$script:ApiRouteContract = @{
    '/api/health' = @('GET', 'HEAD')
    '/api/shutdown' = @('POST')
    '/api/state' = @('GET', 'HEAD', 'POST')
    '/api/video/state' = @('GET', 'HEAD')
    '/api/preflight' = @('GET')
    '/api/sources/status' = @('GET')
    '/api/catalog/status' = @('GET')
    '/api/catalog/refresh' = @('POST')
    '/api/languages' = @('GET')
    '/api/notification' = @('POST')
    '/api/settings' = @('POST')
    '/api/timer' = @('POST')
    '/api/speaker' = @('POST')
    '/api/program' = @('POST')
    '/api/action' = @('POST')
    '/api/refresh' = @('POST')
    '/api/video' = @('POST')
    '/api/media' = @('POST')
    '/api/video/upload' = @('POST')
    '/api/media/upload' = @('POST')
    '/api/meeting-type' = @('POST')
    '/api/song-catalog' = @('GET')
    '/api/weekend-opening-song' = @('POST')
    '/api/import-playlist' = @('POST')
    '/api/import-playlist/upload' = @('POST')
    '/api/import-playlist/commit' = @('POST')
}

foreach ($directory in @($script:StorageRoot, $script:StorageRuntimeRoot, $script:ConfigRoot, $script:CacheRoot, $script:CacheWeeksRoot, $script:CacheSharedRoot, $script:CacheSharedRuntimeRoot, $script:CacheSharedCoversRoot, $script:CacheSharedMediaRoot, $script:CacheExternalRoot)) {
    New-Item -ItemType Directory -Force -Path $directory | Out-Null
}

$script:SourceProfile = [pscustomobject]@{
    interfaceLocale = 'pt-BR'
    jwPath = 'pt'
    wolPath = 'pt/wol'
    wolLibrary = 'r5/lp-t'
    publicationPathPrefix = 'pt/wol/library/r5/lp-t'
    writtenLanguage = 'T'
    meetingWorkbookPath = 'biblioteca/jw-apostila-do-mes/'
    parser = 'pt-midweek'
}
$script:LanguageConfig = $null
$languageConfigPath = Join-Path $script:ConfigRoot 'source-languages.json'
if (Test-Path -LiteralPath $languageConfigPath -PathType Leaf) {
    try {
        $script:LanguageConfig = (Get-Content -LiteralPath $languageConfigPath -Raw -Encoding UTF8) | ConvertFrom-Json
        $languageName = [string]$script:LanguageConfig.defaultLanguage
        $configuredProfile = $script:LanguageConfig.profiles.PSObject.Properties[$languageName].Value
        if ($configuredProfile) { $script:SourceProfile = $configuredProfile }
    }
    catch {
        Write-Warning 'A configuração de idiomas é inválida; usando português como padrão.'
    }
}

# Server modules (functions only; this file keeps the bootstrap and the main loop).
. (Join-Path $script:SourceRoot 'server/Util.ps1')
. (Join-Path $script:SourceRoot 'server/Net.ps1')
. (Join-Path $script:SourceRoot 'server/Http.ps1')
. (Join-Path $script:SourceRoot 'server/FilePayload.ps1')
. (Join-Path $script:SourceRoot 'server/State.ps1')
. (Join-Path $script:SourceRoot 'server/StateUpdates.ps1')
. (Join-Path $script:SourceRoot 'server/Cache.ps1')
. (Join-Path $script:SourceRoot 'server/MediaDownload.ps1')
. (Join-Path $script:SourceRoot 'server/Covers.ps1')
. (Join-Path $script:SourceRoot 'server/MeetingData.ps1')
. (Join-Path $script:SourceRoot 'server/MeetingLifecycle.ps1')
. (Join-Path $script:SourceRoot 'server/Timer.ps1')
. (Join-Path $script:SourceRoot 'server/Timeline.ps1')
. (Join-Path $script:SourceRoot 'server/Operation.ps1')
. (Join-Path $script:SourceRoot 'server/Console.ps1')
. (Join-Path $script:SourceRoot 'server/Workers.ps1')
. (Join-Path $script:SourceRoot 'server/Routes.ps1')

. (Join-Path $script:SourceRoot 'server/SourceRegistry.ps1')
. (Join-Path $script:SourceRoot 'server/WolCatalog.ps1')
. (Join-Path $script:SourceRoot 'server/JwLibrary.ps1')
. (Join-Path $script:SourceRoot 'server/Media.ps1')
. (Join-Path $script:SourceRoot 'server/Playlist.ps1')
. (Join-Path $script:SourceRoot 'server/Meetings.ps1')
. (Join-Path $script:SourceRoot 'server/TimelineMedia.ps1')
Initialize-CacheLayout

if ($PrepareOnly) {
    $workerLanguage = if ($PrepareSourceLanguage) { $PrepareSourceLanguage } else { Get-DefaultSourceLanguage }
    [void](Set-SourceLanguageProfile -Language $workerLanguage)
}

if (-not [string]::IsNullOrWhiteSpace($MediaDownloadJob)) {
    $workerOk = $false
    try { $workerOk = Invoke-MediaDownloadJob -JobPath $MediaDownloadJob -ProgressPath $MediaDownloadProgress -ResultPath $MediaDownloadResult }
    catch {
        Write-MediaDownloadProgress -Path $MediaDownloadProgress -Values @{ status = 'error'; percent = 100; etaSeconds = 0; message = "Falha no download das mídias: $($_.Exception.Message)" }
    }
    exit ([int](-not $workerOk))
}

if ($RefreshWolCatalogOnly) {
    if ([string]::IsNullOrWhiteSpace($CatalogOutputPath)) { exit 2 }
    $workerLanguage = if ($CatalogLanguage) { $CatalogLanguage } else { Get-DefaultSourceLanguage }
    try {
        [void](Set-SourceLanguageProfile -Language $workerLanguage)
        if (-not $SkipWolCatalog) { [void](Refresh-WolCatalog -Language $workerLanguage) }
        $songCount = 0
        if ($IncludeSongs) { $songCount = @(Get-MeetingSongCatalog -Force).Count }
        $payload = [pscustomobject]@{ ok = $true; language = $workerLanguage; songs = $songCount; status = Get-WolCatalogStatus -Language $workerLanguage }
    }
    catch {
        $payload = [pscustomobject]@{ ok = $false; language = $workerLanguage; error = $_.Exception.Message }
    }
    try {
        $parent = Split-Path -Parent $CatalogOutputPath
        if ($parent) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
        $temporaryPath = "$CatalogOutputPath.tmp"
        [IO.File]::WriteAllText($temporaryPath, ($payload | ConvertTo-Json -Depth 20), [Text.UTF8Encoding]::new($false))
        Move-Item -LiteralPath $temporaryPath -Destination $CatalogOutputPath -Force
    }
    catch { }
    exit ([int](-not $payload.ok))
}

if ($PrepareOnly) {
    # The worker does not load or save the operator state. It only downloads the
    # selected week and hands the completed object back to the listener process.
    if ([string]::IsNullOrWhiteSpace($PrepareOutputPath)) { exit 2 }
    $script:PrepareProgressPath = $PrepareProgressPath
    try {
        $prepareIdentity = Get-IsoWeekIdentity
        $prepareTargetYear = if ($PrepareYear -ge 2000) { $PrepareYear } else { $prepareIdentity.year }
        $prepareTargetWeek = if ($PrepareWeek -ge 1 -and $PrepareWeek -le 53) { $PrepareWeek } else { $prepareIdentity.week }
        Write-PreparationProgress -Progress 8 -Message "Iniciando a preparação da semana $prepareTargetWeek/$prepareTargetYear..."
        Ensure-OfficialVisualAssets
        Write-PreparationProgress -Progress 12 -Message 'Preparando os recursos visuais locais...'
        $previousErrorPref = $ErrorActionPreference
        $ErrorActionPreference = 'Stop'
        try {
            $meeting = Get-SelectedMeetingData -Year $prepareTargetYear -Week $prepareTargetWeek -Type $PrepareMeetingType
        }
        finally {
            $ErrorActionPreference = $previousErrorPref
        }
        Write-PreparationProgress -Progress 100 -Message 'Semana pronta para uso.'
        $payload = [pscustomobject]@{ ok = $true; meeting = $meeting }
    }
    catch {
        Write-PreparationProgress -Progress 100 -Message 'Não foi possível concluir a preparação.'
        $payload = [pscustomobject]@{ ok = $false; error = (Get-DisplayError $_.Exception.Message) }
    }
    try {
        $parent = Split-Path -Parent $PrepareOutputPath
        if ($parent) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
        $temporaryPath = "$PrepareOutputPath.tmp"
        [IO.File]::WriteAllText($temporaryPath, ($payload | ConvertTo-Json -Depth 20), [Text.UTF8Encoding]::new($false))
        Move-Item -LiteralPath $temporaryPath -Destination $PrepareOutputPath -Force
    }
    catch {
        Write-Warning "Nao foi possivel gravar resultado do worker: $($_.Exception.Message)"
        $payload = [pscustomobject]@{ ok = $false; error = 'Nao foi possivel gravar o resultado da preparacao.' }
        try { [IO.File]::WriteAllText($PrepareOutputPath, ($payload | ConvertTo-Json -Depth 20), [Text.UTF8Encoding]::new($false)) } catch { }
    }
    exit ([int](-not $payload.ok))
}

Add-Type -Path (Join-Path $script:SourceRoot 'server/PanelFileServer.cs')
[void](Repair-SharedCoverCache)
Initialize-State
[void](Set-SourceLanguageProfile -Language ([string]$script:State.settings.sourceLanguage))
Initialize-MediaState
[void](Normalize-ExternalMediaPaths)
# Drop manual media / posters whose cached files vanished before the first request.
[void](Reconcile-MediaLibrary -Force -ExternalOnly)
Remove-ExpiredPlaylistStaging -All
Remove-LegacyPlaylistArtifacts
foreach ($storageLocation in @($script:StorageRoot, $script:StorageRuntimeRoot)) {
    foreach ($staleFile in @(Get-ChildItem -LiteralPath $storageLocation -Filter '*.json' -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^(?:startup|refresh)-(?:result|progress)-' })) {
        Remove-Item -LiteralPath $staleFile.FullName -Force -ErrorAction SilentlyContinue
    }
}
Remove-OldWeekCache -KeepWeeks ([int]$script:State.settings.cacheWeeks)

$fallbackIdentity = Get-IsoWeekIdentity
$fallbackMeeting = Get-SeedMeeting -Year $fallbackIdentity.year -Week $fallbackIdentity.week -Language (Get-SourceLanguageCode)
if (-not $script:State.meeting -and $fallbackMeeting) {
    Set-OnlineActivity -Status 'offline' -Error 'Aguardando a primeira sincronização online.'
    Set-ActiveMeeting -Meeting $fallbackMeeting -Source 'cached'
}

$listener = [System.Net.HttpListener]::new()
[void]$listener.Prefixes.Add([string]$runtimeSettings.ListenerPrefix)

try {
    $listener.Start()
    Start-BackgroundMeetingPreparation
    [void](Start-BackgroundWolCatalogRefresh)
    Write-Host ''
    Write-Host "$($script:AppInfo.displayName) iniciado." -ForegroundColor Green
    Show-ServerInfo
    if ($Interactive) {
        Show-InteractiveMenu
    }
    else {
        Write-Host 'Mantenha esta janela aberta durante o uso no OBS. Use o menu [0] para encerrar o servidor.'
        Write-Host ''
    }

    $stopRequested = $false
    while ($listener.IsListening -and -not $script:StopRequested) {
        try {
            if (((Get-Date) - $script:LastTimerTick).TotalMilliseconds -ge 250) {
                $script:LastTimerTick = Get-Date
                Update-Timer
            }
            $pendingContext = $listener.BeginGetContext($null, $null)
            while (-not $pendingContext.AsyncWaitHandle.WaitOne(300)) {
                # Timers and the song timeline must advance even when no browser is polling.
                if (((Get-Date) - $script:LastTimerTick).TotalMilliseconds -ge 250) {
                    $script:LastTimerTick = Get-Date
                    Update-Timer
                }
                Receive-BackgroundMeetingPreparation
                Receive-BackgroundWolCatalogRefresh
                Update-AutomaticMeetingType
                if ($Interactive -and (Handle-InteractiveKey)) {
                    $stopRequested = $true
                    break
                }
                if (-not $NoAutomaticUpdate -and -not $script:ManualWeekSelection -and ((Get-Date) - $script:LastWeekCheck).TotalMinutes -ge 5) {
                    $script:LastWeekCheck = Get-Date
                    $identity = Get-IsoWeekIdentity
                    $currentMeeting = $script:State.meeting
                    if (-not $currentMeeting -or $currentMeeting.year -ne $identity.year -or $currentMeeting.week -ne $identity.week) {
                        try {
                            $cachedForWeek = Get-CachedMeeting -Year $identity.year -Week $identity.week
                            if ($cachedForWeek -and (Test-MeetingCacheFresh -Meeting $cachedForWeek)) {
                                Refresh-Meeting -Year $identity.year -Week $identity.week | Out-Null
                            }
                            elseif ([string]::IsNullOrWhiteSpace($script:StartupResultPath)) {
                                # Downloading in the listener thread froze the whole panel and showed no progress.
                                Start-ManualMeetingPreparation -Year $identity.year -Week $identity.week
                            }
                            Write-Host "Semana alterada automaticamente para $($identity.week)/$($identity.year)." -ForegroundColor Cyan
                        }
                        catch {
                            Write-Warning "A troca automática de semana falhou: $($_.Exception.Message)"
                        }
                    }
                }
                if (((Get-Date) - $script:LastCatalogRefreshCheck).TotalMinutes -ge 5) {
                    $script:LastCatalogRefreshCheck = Get-Date
                    [void](Start-BackgroundWolCatalogRefresh)
                }
                if (((Get-Date) - $script:LastExternalMediaInventory).TotalSeconds -ge 5) {
                    $script:LastExternalMediaInventory = Get-Date
                    $externalSignature = Get-ExternalMediaSignature
                    if ($externalSignature -ne $script:LastExternalMediaSignature) {
                        $script:LastExternalMediaSignature = $externalSignature
                        [void](Reconcile-MediaLibrary -Force -ExternalOnly)
                    }
                }
            }

            if ($stopRequested) { break }
            $context = $listener.EndGetContext($pendingContext)
            if (Test-PanelRequestHost -HostHeader ([string]$context.Request.Headers['Host']) -AllowedHosts $runtimeSettings.AllowedHosts) {
                Handle-Request -Context $context
            }
            else {
                # Reject unexpected Host headers before they reach any API or file route.
                $context.Response.StatusCode = 404
                $context.Response.ContentLength64 = 0
                $context.Response.Close()
            }
            # A busy browser dock can complete BeginGetContext immediately;
            # collect a finished startup worker after serving that request too.
            Receive-BackgroundMeetingPreparation
            Receive-BackgroundWolCatalogRefresh
        }
        catch {
            if (-not $listener.IsListening -or $script:StopRequested) { break }
            $message = Get-DisplayError $_.Exception.Message
            if ($message -notmatch '(?i)nome da rede|network.*available|conex[aã]o.*interromp|connection.*reset|operation.*aborted|ContentLength64|enviado da resposta') {
                Write-Warning "Falha temporária no servidor; ele continuou ativo: $message"
            }
            Start-Sleep -Milliseconds 150
        }
    }
}
finally {
    if ($listener.IsListening) {
        $listener.Stop()
    }
    $listener.Close()
}
