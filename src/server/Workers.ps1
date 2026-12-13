# Background meeting preparation and WOL catalog workers.

function Write-PreparationProgress {
    param(
        [int]$Progress,
        [string]$Message
    )

    if ([string]::IsNullOrWhiteSpace($script:PrepareProgressPath)) { return }
    try {
        $payload = [pscustomobject]@{
            progress = [Math]::Max(0, [Math]::Min(100, $Progress))
            message = $Message
            updatedAt = (Get-Date).ToString('o')
        }
        $temporaryPath = "$($script:PrepareProgressPath).tmp"
        [IO.File]::WriteAllText($temporaryPath, ($payload | ConvertTo-Json -Compress), [Text.UTF8Encoding]::new($false))
        Move-Item -LiteralPath $temporaryPath -Destination $script:PrepareProgressPath -Force
    }
    catch {
        # Progress is helpful but must never interrupt the actual download.
    }
}

function Start-PanelWorkerProcess {
    # Single launch point for the hidden preparation/catalog workers. Windows
    # keeps powershell.exe with a hidden window; other hosts (tests, CI) have
    # neither powershell.exe nor -WindowStyle, so they re-use the current host.
    param([Parameter(Mandatory)][string[]]$ArgumentList)

    $startArguments = @{
        FilePath = 'powershell.exe'
        ArgumentList = $ArgumentList
        WorkingDirectory = $script:AppRoot
        PassThru = $true
    }
    if ($env:OS -eq 'Windows_NT') {
        $startArguments.WindowStyle = 'Hidden'
    }
    else {
        $startArguments.FilePath = [Diagnostics.Process]::GetCurrentProcess().MainModule.FileName
    }
    return Start-Process @startArguments
}

function Start-BackgroundMeetingPreparation {
    if ($NoAutomaticUpdate) {
        Set-StartupState -Status 'ready' -Progress 100 -Message 'Atualização automática desativada.'
        return
    }

    # Keep the operator's last selected week across restarts, unless it is already in the
    # past: then the current week is prepared (cache first, network only when the cache is
    # stale) and the saved data stays in place if that fails.
    if ($script:State.meeting) {
        $currentIdentity = Get-IsoWeekIdentity
        $savedIsPast = ([int]$script:State.meeting.year * 100 + [int]$script:State.meeting.week) -lt ([int]$currentIdentity.year * 100 + [int]$currentIdentity.week)
        if (-not $savedIsPast) {
            if ((Get-EffectiveMeetingType) -ne (Get-MeetingType $script:State.meeting)) {
                Switch-MeetingType -Year $script:State.meeting.year -Week $script:State.meeting.week
                return
            }
            $script:ManualWeekSelection = $true
            Set-StartupState -Status 'ready' -Progress 100 -Message 'Semana salva pronta para uso.'
            return
        }
        $script:ManualWeekSelection = $false
    }

    $identity = Get-IsoWeekIdentity
    $script:PreparationJobId = [guid]::NewGuid().ToString('N')
    $script:StartupResultPath = Join-Path $script:StorageRuntimeRoot "startup-result-$($script:PreparationJobId).json"
    $script:PreparationProgressPath = Join-Path $script:StorageRuntimeRoot "startup-progress-$($script:PreparationJobId).json"
    $script:PreparationYear = $identity.year
    $script:PreparationWeek = $identity.week
    $script:PreparationMeetingType = Get-EffectiveMeetingType
    $script:PreparationStartedAt = Get-Date
    Remove-Item -LiteralPath $script:StartupResultPath, $script:PreparationProgressPath -Force -ErrorAction SilentlyContinue
    Set-StartupState -Status 'preparing' -Progress 12 -Message "Preparando a semana $($identity.week) de $($identity.year) em segundo plano..."
    try {
        Start-PreparationWorker -Year $identity.year -Week $identity.week -OutputPath $script:StartupResultPath -ProgressPath $script:PreparationProgressPath
    }
    catch {
        Set-StartupState -Status 'error' -Progress 100 -Message 'Não foi possível iniciar a atualização em segundo plano.'
    }
}

function Stop-PreparationWorker {
    if ($null -eq $script:PreparationProcess) { return }
    try {
        if (-not $script:PreparationProcess.HasExited) {
            Stop-Process -Id $script:PreparationProcess.Id -Force -ErrorAction SilentlyContinue
        }
    }
    catch { }
    $script:PreparationProcess = $null
}

function Start-PreparationWorker {
    param(
        [int]$Year,
        [int]$Week,
        [string]$OutputPath,
        [string]$ProgressPath,
        [ValidateSet('midweek', 'weekend')][string]$MeetingType = (Get-EffectiveMeetingType)
    )

    $serverPath = Join-Path $script:AppRoot 'Start-Panel.ps1'
    $workerArguments = @(
        '-NoProfile',
        '-ExecutionPolicy', 'Bypass',
        '-File', ('"{0}"' -f $serverPath),
        '-Port', [string]$Port,
        '-PrepareOnly',
        '-PrepareOutputPath', ('"{0}"' -f $OutputPath),
        '-PrepareProgressPath', ('"{0}"' -f $ProgressPath),
        '-PrepareYear', [string]$Year,
        '-PrepareWeek', [string]$Week,
        '-PrepareMeetingType', $MeetingType,
        '-PrepareSourceLanguage', (Get-SourceLanguageCode)
    )
    try {
        $script:PreparationProcess = Start-PanelWorkerProcess -ArgumentList $workerArguments
    }
    catch {
        throw 'Não foi possível iniciar a atualização em segundo plano.'
    }
}

function Start-ManualMeetingPreparation {
    param([int]$Year, [int]$Week, [ValidateSet('midweek', 'weekend')][string]$Type = (Get-EffectiveMeetingType))

    if (-not [string]::IsNullOrWhiteSpace($script:StartupResultPath)) {
        # A newer explicit choice wins. The previous worker may finish, but it
        # has a different job file and can no longer overwrite this selection.
        Stop-PreparationWorker
        Remove-Item -LiteralPath $script:StartupResultPath, $script:PreparationProgressPath -Force -ErrorAction SilentlyContinue
        $script:StartupResultPath = ''
        $script:PreparationProgressPath = ''
        $script:PreparationProgressSignature = ''
    }

    $script:PreparationJobId = [guid]::NewGuid().ToString('N')
    $script:StartupResultPath = Join-Path $script:StorageRuntimeRoot "refresh-result-$($script:PreparationJobId).json"
    $script:PreparationProgressPath = Join-Path $script:StorageRuntimeRoot "refresh-progress-$($script:PreparationJobId).json"
    $script:PreparationYear = $Year
    $script:PreparationWeek = $Week
    $script:PreparationMeetingType = $Type
    $script:PreparationStartedAt = Get-Date
    $script:PreparationProgressSignature = ''
    Remove-Item -LiteralPath $script:StartupResultPath, $script:PreparationProgressPath -Force -ErrorAction SilentlyContinue
    Set-StartupState -Status 'preparing' -Progress 5 -Message "Iniciando a atualização da semana $Week/$Year..."
    try {
        Start-PreparationWorker -Year $Year -Week $Week -OutputPath $script:StartupResultPath -ProgressPath $script:PreparationProgressPath -MeetingType $Type
    }
    catch {
        $script:StartupResultPath = ''
        $script:PreparationProgressPath = ''
        Set-StartupState -Status 'error' -Progress 100 -Message 'Não foi possível iniciar a atualização em segundo plano.'
        throw
    }
}

function Receive-BackgroundMeetingPreparation {
    if ([string]::IsNullOrWhiteSpace($script:StartupResultPath)) { return }
    if (Test-Path -LiteralPath $script:PreparationProgressPath -PathType Leaf) {
        try {
            $progress = (Get-Content -LiteralPath $script:PreparationProgressPath -Raw -Encoding UTF8) | ConvertFrom-Json
            $progressValue = [Math]::Max(0, [Math]::Min(99, [int]$progress.progress))
            $progressMessage = [string]$progress.message
            $signature = "$progressValue|$progressMessage"
            if ($signature -ne $script:PreparationProgressSignature) {
                $script:PreparationProgressSignature = $signature
                Set-StartupState -Status 'preparing' -Progress $progressValue -Message $progressMessage
            }
        }
        catch {
            # The worker writes atomically; a partial file is retried next loop.
        }
    }
    if (-not (Test-Path -LiteralPath $script:StartupResultPath -PathType Leaf)) {
        if (-not (Test-Path -LiteralPath $script:PreparationProgressPath -PathType Leaf) -and $script:PreparationStartedAt -ne [datetime]::MinValue -and ((Get-Date) - $script:PreparationStartedAt).TotalSeconds -gt 30) {
            Set-StartupState -Status 'error' -Progress 100 -Message 'A preparação terminou sem retornar resultado. Use Atualizar agora para tentar novamente.'
            Stop-PreparationWorker
            $script:StartupResultPath = ''
            $script:PreparationProgressPath = ''
            $script:PreparationProgressSignature = ''
            $script:PreparationMeetingType = ''
            $script:PreparationJobId = ''
            $script:PreparationStartedAt = [datetime]::MinValue
        }
        return
    }
    $payloadLoaded = $false
    try {
        $payload = (Get-Content -LiteralPath $script:StartupResultPath -Raw -Encoding UTF8) | ConvertFrom-Json
        $payloadLoaded = $true
        $matchesRequestedWeek = $payload.meeting -and (Test-ResolvedMeetingIdentity -Meeting $payload.meeting -Year $script:PreparationYear -Week $script:PreparationWeek -Language (Get-SourceLanguageCode))
        $matchesRequestedType = $payload.meeting -and (Get-MeetingType -Meeting $payload.meeting) -eq $script:PreparationMeetingType
        if ($payload.ok -and $matchesRequestedWeek -and $matchesRequestedType) {
            Save-MeetingCache -Meeting $payload.meeting
            Set-ActiveMeeting -Meeting $payload.meeting -Source 'online'
            Set-StartupState -Status 'ready' -Progress 100 -Message 'Semana atualizada e pronta para uso.'
            Write-Host "Semana online carregada: $($payload.meeting.dateRange)." -ForegroundColor Green
        }
        elseif ($payload.ok -and (-not $matchesRequestedWeek -or -not $matchesRequestedType)) {
            # A stale worker result must never change the active meeting.
            Set-StartupState -Status 'error' -Progress 100 -Message 'O resultado recebido não corresponde à semana solicitada.'
        }
        else {
            $message = if ($payload.error) { Get-DisplayError $payload.error } else { 'A fonte online não retornou os dados esperados.' }
            Set-StartupState -Status 'error' -Progress 100 -Message "$message Use Atualizar agora para tentar novamente."
            Write-Warning "Atualização inicial indisponível: $message"
        }
        Remove-Item -LiteralPath $script:StartupResultPath -Force -ErrorAction SilentlyContinue
        Remove-Item -LiteralPath $script:PreparationProgressPath -Force -ErrorAction SilentlyContinue
    }
    catch {
        # A worker may still be replacing the file; retry on the next loop.
        if ($payloadLoaded -or -not (Test-Path -LiteralPath $script:StartupResultPath -PathType Leaf)) {
            $errorMessage = Get-DisplayError $_.Exception.Message
            Add-SourceDiagnostic -Source 'meeting' -Route $script:StartupResultPath -Field 'preparation' -Severity 'error' -Message "Falha ao aplicar o resultado da preparação: $errorMessage"
            Set-StartupState -Status 'error' -Progress 100 -Message "A preparação terminou com erro: $errorMessage"
            Remove-Item -LiteralPath $script:StartupResultPath -Force -ErrorAction SilentlyContinue
            Remove-Item -LiteralPath $script:PreparationProgressPath -Force -ErrorAction SilentlyContinue
            Stop-PreparationWorker
            $script:StartupResultPath = ''
            $script:PreparationProgressPath = ''
            $script:PreparationProgressSignature = ''
            $script:PreparationMeetingType = ''
            $script:PreparationJobId = ''
            $script:PreparationStartedAt = [datetime]::MinValue
        }
        return
    }
    Stop-PreparationWorker
    $script:StartupResultPath = ''
    $script:PreparationProgressPath = ''
    $script:PreparationProgressSignature = ''
    $script:PreparationMeetingType = ''
    $script:PreparationJobId = ''
    $script:PreparationStartedAt = [datetime]::MinValue
}

function Start-BackgroundWolCatalogRefresh {
    param([string]$Language = (Get-SourceLanguageCode), [switch]$Force)

    $options = Get-SourceOptions
    if (-not [string]::IsNullOrWhiteSpace($script:CatalogRefreshResultPath)) { return $true }
    # Two independent jobs share one worker: the WOL tables (only in 'suggest' mode) and the
    # official song list (always, because the weekend opening-song picker depends on it).
    $needCatalog = $false
    if ($options.wolCatalogMode -eq 'suggest') {
        $status = Get-WolCatalogStatus -Language $Language
        $needCatalog = [bool]($Force -or -not ($status.available -and $status.fresh))
    }
    $needSongs = [bool]($Force -or (-not (Get-SongCatalogStatus -Language $Language).fresh -and
        ((Get-Date) - $script:LastSongCatalogAttempt).TotalMinutes -ge $script:SongCatalogRetryMinutes))
    if (-not $needCatalog -and -not $needSongs) { return $false }
    if ($needSongs) { $script:LastSongCatalogAttempt = Get-Date }

    $jobId = [guid]::NewGuid().ToString('N')
    $resultPath = Join-Path $script:StorageRuntimeRoot "wol-catalog-result-$jobId.json"
    Remove-Item -LiteralPath $resultPath -Force -ErrorAction SilentlyContinue
    $serverPath = Join-Path $script:AppRoot 'Start-Panel.ps1'
    $arguments = @(
        '-NoProfile',
        '-ExecutionPolicy', 'Bypass',
        '-File', ('"{0}"' -f $serverPath),
        '-Port', [string]$Port,
        '-RefreshWolCatalogOnly',
        '-CatalogOutputPath', ('"{0}"' -f $resultPath),
        '-CatalogLanguage', ([string]$Language).ToLowerInvariant()
    )
    if ($needSongs) { $arguments += '-IncludeSongs' }
    if (-not $needCatalog) { $arguments += '-SkipWolCatalog' }
    try {
        [void](Start-PanelWorkerProcess -ArgumentList $arguments)
        $script:CatalogRefreshResultPath = $resultPath
        $script:CatalogRefreshLanguage = ([string]$Language).ToLowerInvariant()
        $script:CatalogRefreshStartedAt = Get-Date
        return $true
    }
    catch {
        Add-SourceDiagnostic -Source 'wol-catalog' -Route '' -Field 'worker' -Severity 'warning' -Message "Não foi possível iniciar a atualização do catálogo: $($_.Exception.Message)"
        return $false
    }
}

function Receive-BackgroundWolCatalogRefresh {
    if ([string]::IsNullOrWhiteSpace($script:CatalogRefreshResultPath)) { return }
    if (-not (Test-Path -LiteralPath $script:CatalogRefreshResultPath -PathType Leaf)) {
        if ($script:CatalogRefreshStartedAt -ne [datetime]::MinValue -and ((Get-Date) - $script:CatalogRefreshStartedAt).TotalMinutes -gt 3) {
            Add-SourceDiagnostic -Source 'wol-catalog' -Route '' -Field 'worker' -Severity 'warning' -Message 'A atualização do catálogo terminou sem retornar resultado.'
            $script:CatalogRefreshResultPath = ''
            $script:CatalogRefreshLanguage = ''
            $script:CatalogRefreshStartedAt = [datetime]::MinValue
        }
        return
    }
    try {
        $payload = (Get-Content -LiteralPath $script:CatalogRefreshResultPath -Raw -Encoding UTF8) | ConvertFrom-Json
        if ($payload.ok) {
            # The worker wrote the song list to disk; drop the in-memory copy so it is re-read.
            Reset-SongCatalogMemory
            Add-SourceDiagnostic -Source 'wol-catalog' -Route '' -Field 'refresh' -Severity 'info' -Message "Catálogo WOL atualizado para o idioma $($payload.language)."
            if ($script:State.meeting -and [string]$script:State.meeting.language -eq [string]$payload.language) {
                # Apply new metadata without changing the weekly source data.
                $script:State.meeting = Complete-MeetingWithWolCatalog -Meeting $script:State.meeting
                Save-MeetingCache -Meeting $script:State.meeting
                $script:State.revision = [int]$script:State.revision + 1
                Save-State -Action 'Metadados bibliográficos atualizados'
            }
        }
        else {
            Add-SourceDiagnostic -Source 'wol-catalog' -Route '' -Field 'refresh' -Severity 'warning' -Message "A atualização do catálogo falhou: $($payload.error)"
        }
    }
    catch {
        Add-SourceDiagnostic -Source 'wol-catalog' -Route $script:CatalogRefreshResultPath -Field 'worker' -Severity 'warning' -Message "Não foi possível ler o resultado do catálogo: $($_.Exception.Message)"
    }
    finally {
        Remove-Item -LiteralPath $script:CatalogRefreshResultPath -Force -ErrorAction SilentlyContinue
        $script:CatalogRefreshResultPath = ''
        $script:CatalogRefreshLanguage = ''
        $script:CatalogRefreshStartedAt = [datetime]::MinValue
    }
}
