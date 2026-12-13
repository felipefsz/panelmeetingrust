# HTTP routing (API and static files).

function Handle-Request {
    param([System.Net.HttpListenerContext]$Context)

    try {
        $request = $Context.Request
        $path = $request.Url.AbsolutePath
        $method = $request.HttpMethod.ToUpperInvariant()

        if ($path -eq '/' -and $method -in @('GET', 'HEAD')) {
            $Context.Response.Redirect('/panel.html')
            $Context.Response.Close()
            return
        }
        if ($path -eq '/api/health' -and $method -in @('GET', 'HEAD')) {
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{
                ok = $true
                appId = $script:AppInfo.id
                appName = $script:AppInfo.displayName
                port = $Port
                releaseVersion = $script:PublicVersion
                apiVersion = [int]$script:AppInfo.apiVersion
                schemaVersion = 9
                capabilities = [pscustomobject]@{ languages = $true; sourceFallbacks = $true; cacheLayout = 'week-language-type'; videoEngines = @('native', 'plyr'); wolCatalog = $true; operation = @('search', 'nextCue', 'timeline', 'multiview', 'preflight', 'touch-gestures') }
            })
            return
        }
        if ($path -eq '/api/preflight' -and $method -eq 'GET') {
            Send-JsonResponse -Context $Context -Value (Get-PreflightReport)
            return
        }
        if ($path -eq '/favicon.ico' -and $method -in @('GET', 'HEAD')) {
            Send-TextResponse -Context $Context -Text '' -ContentType 'image/x-icon' -StatusCode 204
            return
        }
        if ($path -eq '/api/shutdown' -and $method -eq 'POST') {
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ ok = $true; message = 'Servidor encerrando.' })
            $script:StopRequested = $true
            return
        }
        if ($path -eq '/api/state' -and $method -in @('GET', 'HEAD')) {
            Send-StateResponse -Context $Context
            return
        }
        if ($path -eq '/api/video/state' -and $method -in @('GET', 'HEAD')) {
            Send-VideoStateResponse -Context $Context
            return
        }
        if ($path -eq '/api/sources/status' -and $method -eq 'GET') {
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{
                ok = $true
                resolverVersion = $script:JwSourceRegistry.resolverVersion
                sourceLanguage = Get-SourceLanguageCode
                sourceProfile = Get-SourceProfile
                jwLibrary = Get-JwLibraryStatus
                wolCatalog = Get-WolCatalogStatus -Language (Get-SourceLanguageCode) -Refreshing:(-not [string]::IsNullOrWhiteSpace($script:CatalogRefreshResultPath))
                diagnostics = @($script:State.sourceDiagnostics | Select-Object -Last 20)
            })
            return
        }
        if ($path -eq '/api/catalog/status' -and $method -eq 'GET') {
            Send-JsonResponse -Context $Context -Value (Get-WolCatalogStatus -Language (Get-SourceLanguageCode) -Refreshing:(-not [string]::IsNullOrWhiteSpace($script:CatalogRefreshResultPath)))
            return
        }
        if ($path -eq '/api/catalog/refresh' -and $method -eq 'POST') {
            if ((Get-SourceOptions).wolCatalogMode -eq 'off') { throw 'O catálogo WOL está desativado nas configurações de fontes.' }
            Start-BackgroundWolCatalogRefresh -Language (Get-SourceLanguageCode) -Force
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ ok = $true; accepted = $true; status = Get-WolCatalogStatus -Language (Get-SourceLanguageCode) -Refreshing:$true })
            return
        }
        if ($path -eq '/api/languages' -and $method -eq 'GET') {
            $configuredLanguages = @(Get-ConfiguredSourceLanguages | Sort-Object)
            if (-not $configuredLanguages.Count) { $configuredLanguages = @('pt', 'en') }
            $languages = foreach ($code in $configuredLanguages) {
                  $profile = Get-SourceProfile -Language $code
                  $normalizedCode = ([string]$code).ToLowerInvariant()
                  [pscustomobject]@{
                      code = $normalizedCode
                      name = if ($profile.displayName) { [string]$profile.displayName } else { $code }
                      interfaceLocale = [string]$profile.interfaceLocale
                      writtenLanguage = [string]$profile.writtenLanguage
                      locale = if ($profile.interfaceLocale) { [string]$profile.interfaceLocale } else { if ($normalizedCode -eq 'en') { 'en-US' } else { 'pt-BR' } }
                      catalog = if ($normalizedCode -in @('pt', 'en')) { 'local' } else { 'official-content' }
                      status = 'available'
                      workbook = (@($profile.meetingWorkbookPaths) + @($profile.legacyMeetingWorkbookPaths)).Count -gt 0
                    watchtower = ($profile.semantic -and $profile.semantic.watchtowerStudyPatterns -and @($profile.semantic.watchtowerStudyPatterns).Count -gt 0)
                }
            }
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ ok = $true; defaultLanguage = Get-DefaultSourceLanguage; selectedLanguage = Get-SourceLanguageCode; languages = @($languages) })
            return
        }
        if ($path -eq '/api/state' -and $method -eq 'POST') {
            $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            Update-StateFromRequest -Incoming $incoming
            Send-JsonResponse -Context $Context -Value $script:State
            return
        }
        if ($path -eq '/api/notification' -and $method -eq 'POST') {
            $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            $entry = Add-NotificationFromRequest -Incoming $incoming
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ ok = $true; notification = $entry })
            return
        }
        if ($path -eq '/api/settings' -and $method -eq 'POST') {
            $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            Update-SettingsFromRequest -Incoming $incoming
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ ok = $true; state = $script:State })
            return
        }
        if ($path -eq '/api/timer' -and $method -eq 'POST') {
            $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            Invoke-TimerAction -Incoming $incoming
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ ok = $true; state = $script:State })
            return
        }
        if ($path -eq '/api/speaker' -and $method -eq 'POST') {
            $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            Invoke-SpeakerToggle -Incoming $incoming
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ ok = $true; state = $script:State })
            return
        }
        if ($path -eq '/api/program' -and $method -eq 'POST') {
            $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            Update-ProgramFromRequest -Incoming $incoming
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ ok = $true; state = $script:State })
            return
        }
        if ($path -eq '/api/action' -and $method -eq 'POST') {
            $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            $action = if (Test-Property -Object $incoming -Name 'action') { [string]$incoming.action } else { '' }
            if ($action -in @('speaker-toggle', 'toggle-speaker')) {
                Invoke-SpeakerToggle -Incoming $incoming
            }
            elseif ($action -eq 'nextCue') {
                Invoke-NextCueAction -Incoming $incoming
            }
            elseif ($action -in @('timelineStart', 'timelineReset')) {
                Invoke-OperationAction -Incoming $incoming
            }
            elseif ($action -like 'timer-*') {
                $incoming.action = $action.Substring(6)
                Invoke-TimerAction -Incoming $incoming
            }
            else {
                Invoke-PresentationAction -Incoming $incoming
            }
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ ok = $true; state = $script:State })
            return
        }
        if ($path -eq '/api/refresh' -and $method -eq 'POST') {
            $body = Get-RequestBody -Request $request
            $identity = Get-IsoWeekIdentity
            $year = $identity.year
            $week = $identity.week
            $manualSelection = -not [string]::IsNullOrWhiteSpace($body)
            if (-not [string]::IsNullOrWhiteSpace($body)) {
                $incoming = $body | ConvertFrom-Json
                if ((Test-Property -Object $incoming -Name 'year') -and [int]$incoming.year -ge 2000 -and [int]$incoming.year -le 2100) {
                    $year = [int]$incoming.year
                }
                if ((Test-Property -Object $incoming -Name 'week') -and [int]$incoming.week -ge 1 -and [int]$incoming.week -le 53) {
                    $week = [int]$incoming.week
                }
            }
            $script:ManualWeekSelection = $manualSelection
            $script:LastWeekCheck = Get-Date
            Start-ManualMeetingPreparation -Year $year -Week $week
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ ok = $true; accepted = $true; state = $script:State })
            return
        }
        if ($path -eq '/api/video' -and $method -eq 'POST') {
            $videoIncoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            Invoke-VideoCommand -Incoming $videoIncoming
            Send-JsonResponse -Context $Context -Value $script:State
            return
        }
        if ($path -eq '/api/media' -and $method -eq 'POST') {
            $mediaIncoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            $mediaResult = Update-MediaLibrary -Incoming $mediaIncoming
            $reconciled = if ([string]$mediaIncoming.action -eq 'reconcile') { $mediaResult } else { Reconcile-MediaLibrary -Force -ExternalOnly }
            $removed = @(@($mediaResult.removedIds) + @($reconciled.removedIds) | Where-Object { $_ } | Select-Object -Unique)
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ok=$true; state=$script:State; removedIds=$removed; deletedIds=$removed; changed=([bool]$mediaResult.changed -or [bool]$reconciled.changed)})
            return
        }
        if ($path -eq '/api/video/upload' -and $method -eq 'POST') {
            $upload = Receive-VideoUpload -Request $request
            Send-JsonResponse -Context $Context -Value $upload
            return
        }
        if ($path -eq '/api/media/upload' -and $method -eq 'POST') {
            $upload = Receive-MediaUpload -Request $request
            Send-JsonResponse -Context $Context -Value $upload
            return
        }
        if ($path -eq '/api/meeting-type' -and $method -eq 'POST') {
            $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            if ($incoming.mode -notin @('auto', 'midweek', 'weekend')) { throw 'Tipo de reunião inválido.' }
            $script:State.settings.meetingMode = [string]$incoming.mode
            $identity = if ($script:State.meeting) { $script:State.meeting } else { Get-IsoWeekIdentity }
            Switch-MeetingType -Year $identity.year -Week $identity.week
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ok=$true; state=$script:State})
            return
        }
        if ($path -eq '/api/song-catalog' -and $method -eq 'GET') {
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{
                ok = $true
                language = (Get-SourceLanguageCode)
                songs = @(Get-MeetingSongCatalog -NoNetwork)
                fresh = [bool](Get-SongCatalogStatus).fresh
                refreshing = -not [string]::IsNullOrWhiteSpace($script:CatalogRefreshResultPath)
            })
            if (-not (Get-SongCatalogStatus).fresh) { [void](Start-BackgroundWolCatalogRefresh) }
            return
        }
        if ($path -eq '/api/weekend-opening-song' -and $method -eq 'POST') {
            $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            Set-WeekendOpeningSong -Incoming $incoming
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ok=$true; state=$script:State})
            return
        }
        if ($path -eq '/api/import-playlist' -and $method -eq 'POST') {
            $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            $result = Import-JwlPlaylist -FilePath ([string]$incoming.path)
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ok=$true; token=$result.token; items=$result.items; itemCount=$result.itemCount; skipped=$result.skipped; schemaVersion=$result.schemaVersion; schemaWarning=$result.schemaWarning})
            return
        }
        if ($path -eq '/api/import-playlist/upload' -and $method -eq 'POST') {
            $result = Receive-JwlPlaylistUpload -Request $request
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ok=$true; token=$result.token; items=$result.items; itemCount=$result.itemCount; skipped=$result.skipped; schemaVersion=$result.schemaVersion; schemaWarning=$result.schemaWarning})
            return
        }
        if ($path -eq '/api/import-playlist/commit' -and $method -eq 'POST') {
            $incoming = (Get-RequestBody -Request $request) | ConvertFrom-Json
            $token = [string]$incoming.token
            try {
                $items = Commit-JwlPlaylistImport -Token $token -ItemIds @($incoming.itemIds | ForEach-Object { [string]$_ })
                foreach ($item in $items) {
                    if ([string]$item.type -notin @('image', 'video') -or [string]::IsNullOrWhiteSpace([string]$item.url)) {
                        throw 'Uma mídia selecionada não passou na validação antes do commit.'
                    }
                    Update-MediaLibrary -Incoming ([pscustomobject]@{ action = 'save'; id = ''; source = $item.source; sourceId = $item.sourceId; title = $item.title; url = $item.url; poster = $item.poster; type = $item.type; sortOrder = $item.sortOrder; partId = $item.partId; materialId = $item.materialId; documentId = $item.documentId; paragraph = $item.paragraph; role = $item.role; warning = $item.warning; sourceUrl = $item.sourceUrl; canonicalUrl = $item.canonicalUrl; resolvedAt = $item.resolvedAt; resolverVersion = $item.resolverVersion })
                }
                $reconciled = Reconcile-MediaLibrary
                Send-JsonResponse -Context $Context -Value ([pscustomobject]@{ok=$true; state=$script:State; warnings=@($reconciled.warnings); diagnostic=$reconciled.diagnostic})
            }
            finally {
                # The review is disposable only after the commit attempt has
                # consumed all selected assets, including image files.
                Remove-PlaylistStaging -Token $token
            }
            return
        }
        if ($path -match '^/cache/(?<relative>[A-Za-z0-9._/-]+)$' -and $method -in @('GET', 'HEAD')) {
            $cacheRootPath = [IO.Path]::GetFullPath($script:CacheRoot)
            $cacheFile = [IO.Path]::GetFullPath((Join-Path $cacheRootPath $Matches['relative']))
            if ($cacheFile.StartsWith($cacheRootPath + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
                Send-FileResponse -Context $Context -Path $cacheFile
            }
            else {
                Send-TextResponse -Context $Context -Text 'Not found.' -StatusCode 404
            }
            return
        }

        if ($method -in @('GET', 'HEAD')) {
            $relativePath = $path.TrimStart('/')
            if ($relativePath -match '^[A-Za-z0-9._/-]+$') {
                $webRootPath = [IO.Path]::GetFullPath($script:WebRoot)
                $candidatePath = [IO.Path]::GetFullPath((Join-Path $webRootPath $relativePath))
                if ($candidatePath.StartsWith($webRootPath + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $candidatePath -PathType Leaf)) {
                    Send-FileResponse -Context $Context -Path $candidatePath
                    return
                }
            }
        }

        if ($script:ApiRouteContract.ContainsKey($path)) {
            Send-JsonResponse -Context $Context -Value ([pscustomobject]@{
                ok = $false
                code = 'methodNotAllowed'
                errorCode = 'methodNotAllowed'
                error = 'O método HTTP não é permitido nesta rota.'
                allowedMethods = @($script:ApiRouteContract[$path])
            }) -StatusCode 405
            return
        }
        if ($path.StartsWith('/api/', [StringComparison]::OrdinalIgnoreCase)) {
            Send-NotFoundResponse -Context $Context -Api
        }
        else {
            Send-NotFoundResponse -Context $Context
        }
    }
    catch {
        $message = Get-DisplayError $_.Exception.Message
        if ($message -match '(?i)nome da rede|network.*available|conex[aã]o.*interromp|connection.*reset|operation.*aborted|ContentLength64|enviado da resposta') {
            Write-Verbose "Conexão local encerrada antes da resposta: $message"
        }
        else {
            Write-Warning $message
        }
        # The client may have gone away after headers were sent. A second write
        # here causes the ContentLength64 warning and masks the original event.
        if ($message -match '(?i)nome da rede|network.*available|conex[aã]o.*interromp|connection.*reset|operation.*aborted|ContentLength64|enviado da resposta') {
            try { $Context.Response.Close() } catch { }
        }
        else {
            try {
                $errorPayload = [ordered]@{ ok = $false; error = $message; errorCode = (Get-ErrorCode -Message $message) }
                if ($path -eq '/api/video') {
                    $errorPayload.code = $errorPayload.errorCode
                    $errorPayload.field = 'media'
                    $errorPayload.sourceId = if ($videoIncoming) {
                        if (Test-Property -Object $videoIncoming -Name 'sourceId') { [string]$videoIncoming.sourceId }
                        elseif (Test-Property -Object $videoIncoming -Name 'id') { [string]$videoIncoming.id }
                        else { '' }
                    } else { '' }
                }
                Send-JsonResponse -Context $Context -Value ([pscustomobject]$errorPayload) -StatusCode 400
            }
            catch { }
        }
    }
}
