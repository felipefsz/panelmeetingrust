# Local copies of the meeting videos (songs and part videos), downloaded in the background
# after a week is loaded. The overlay and the panel preview then play from this computer,
# which removes the network from the live path and keeps both players in step.

$script:MediaDownloadHostPattern = '(^|\.)jw-cdn\.org$'
$script:MediaDownloadRequireHttps = $true
$script:MediaDownloadMaxBytes = 1610612736
$script:MediaDownloadJobId = ''
$script:MediaDownloadProgressPath = ''
$script:MediaDownloadResultPath = ''
$script:MediaDownloadStartedAt = [datetime]::MinValue
$script:MediaDownloadProcess = $null
$script:LastMediaDownloadCheck = [datetime]::MinValue
$script:LastMediaDownloadSignature = ''

function Test-MediaDownloadUrl {
    param([string]$Url)
    $parsed = $null
    return [uri]::TryCreate($Url, [UriKind]::Absolute, [ref]$parsed) -and ($parsed.Scheme -eq 'https' -or -not $script:MediaDownloadRequireHttps) -and $parsed.Host -match $script:MediaDownloadHostPattern
}

function Get-LocalMediaFileName {
    # The URL path carries a content hash, so a re-encoded video never reuses a stale local file.
    param([string]$Url)
    $parsed = $null
    if (-not [uri]::TryCreate($Url, [UriKind]::Absolute, [ref]$parsed)) { return '' }
    $leaf = [IO.Path]::GetFileName($parsed.AbsolutePath) -replace '[^A-Za-z0-9._-]', '_'
    if ($leaf -notmatch '\.(?:mp4|m4v|webm)$') { return '' }
    $sha = [Security.Cryptography.SHA1]::Create()
    try { $hash = -join ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($parsed.AbsolutePath))[0..3] | ForEach-Object { $_.ToString('x2') }) }
    finally { $sha.Dispose() }
    return "$hash-$leaf"
}

function Get-LocalMediaUrl {
    # Returns the /cache URL of a valid local copy of a remote video, or '' when there is none.
    param([object]$Item)
    $url = [string](Get-ObjectPropertyValue -Object $Item -Names @('url'))
    if (-not (Test-MediaDownloadUrl -Url $url)) { return '' }
    $name = Get-LocalMediaFileName -Url $url
    if (-not $name) { return '' }
    $path = Join-Path $script:CacheSharedMediaRoot $name
    if ((Test-Path -LiteralPath $path -PathType Leaf) -and (Test-FilePayload -Path $path -ExpectedKind 'video')) {
        return Get-CacheUrl -Scope 'shared-media' -FileName $name
    }
    return ''
}

function Get-MediaDownloadPlan {
    # Videos of the active meeting that are not on this computer yet.
    $plan = [System.Collections.Generic.List[object]]::new()
    if (-not $script:State.meeting) { return @() }
    $seen = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($item in @($script:State.meeting.mediaLibrary)) {
        if (-not $item -or [string]$item.type -ne 'video') { continue }
        $url = [string]$item.url
        if (-not (Test-MediaDownloadUrl -Url $url) -or -not $seen.Add($url)) { continue }
        if (Get-LocalMediaUrl -Item $item) { continue }
        $name = Get-LocalMediaFileName -Url $url
        if (-not $name) { continue }
        [void]$plan.Add([pscustomobject]@{ url = $url; fileName = $name; title = [string]$item.title; id = [string]$item.id })
    }
    return @($plan.ToArray())
}

function Write-MediaDownloadProgress {
    param([string]$Path, [hashtable]$Values)
    if ([string]::IsNullOrWhiteSpace($Path)) { return }
    try {
        $temporary = "$Path.tmp"
        [IO.File]::WriteAllText($temporary, ([pscustomobject]$Values | ConvertTo-Json -Depth 4), [Text.UTF8Encoding]::new($false))
        Move-Item -LiteralPath $temporary -Destination $Path -Force
    }
    catch { }
}

function Get-RemoteContentLength {
    param([string]$Url)
    try {
        $request = [Net.HttpWebRequest]::Create($Url)
        $request.Method = 'HEAD'
        $request.Timeout = 15000
        $request.UserAgent = $script:UserAgent
        $response = $request.GetResponse()
        try {
            if ($response.ResponseUri.Host -notmatch $script:MediaDownloadHostPattern) { return 0 }
            return [int64][Math]::Max(0, $response.ContentLength)
        }
        finally { $response.Close() }
    }
    catch { return 0 }
}

function Invoke-MediaFileDownload {
    # Streams one video to <Destination>.part, validates it, then publishes it atomically.
    param([string]$Url, [string]$Destination, [scriptblock]$OnProgress)

    if (-not (Test-MediaDownloadUrl -Url $Url)) { throw 'A mídia deve ser baixada de um endereço HTTPS oficial.' }
    try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }
    $temporary = "$Destination.part"
    $request = [Net.HttpWebRequest]::Create($Url)
    $request.UserAgent = $script:UserAgent
    $request.Timeout = 30000
    $request.ReadWriteTimeout = 30000
    $request.AllowAutoRedirect = $true
    $request.MaximumAutomaticRedirections = 5
    $response = $request.GetResponse()
    $downloaded = [int64]0
    try {
        if ($response.ResponseUri.Host -notmatch $script:MediaDownloadHostPattern) { throw 'O download foi redirecionado para um endereço não oficial.' }
        $total = [int64]$response.ContentLength
        if ($total -gt $script:MediaDownloadMaxBytes) { throw 'A mídia excede o limite de tamanho.' }
        $input = $response.GetResponseStream()
        $output = [IO.File]::Create($temporary)
        try {
            $buffer = New-Object byte[] 262144
            $lastReport = [datetime]::MinValue
            while (($read = $input.Read($buffer, 0, $buffer.Length)) -gt 0) {
                $output.Write($buffer, 0, $read)
                $downloaded += $read
                if ($downloaded -gt $script:MediaDownloadMaxBytes) { throw 'A mídia excede o limite de tamanho.' }
                if ($OnProgress -and ((Get-Date) - $lastReport).TotalMilliseconds -ge 400) {
                    $lastReport = Get-Date
                    & $OnProgress $downloaded $total
                }
            }
        }
        finally { $output.Dispose(); $input.Dispose() }
    }
    finally { $response.Close() }
    if ($OnProgress) { & $OnProgress $downloaded $downloaded }
    if (-not (Test-FilePayload -Path $temporary -ExpectedKind 'video')) {
        Remove-Item -LiteralPath $temporary -Force -ErrorAction SilentlyContinue
        throw 'O arquivo baixado não é um vídeo válido.'
    }
    Move-Item -LiteralPath $temporary -Destination $Destination -Force
    return $downloaded
}

function Invoke-MediaDownloadJob {
    # Runs inside the background worker process.
    param([string]$JobPath, [string]$ProgressPath, [string]$ResultPath)

    $job = (Get-Content -LiteralPath $JobPath -Raw -Encoding UTF8) | ConvertFrom-Json
    $items = @($job.items)
    New-Item -ItemType Directory -Force -Path $script:CacheSharedMediaRoot | Out-Null
    Write-MediaDownloadProgress -Path $ProgressPath -Values @{ status = 'running'; percent = 0; etaSeconds = -1; fileIndex = 0; fileCount = $items.Count; title = ''; message = 'Calculando o tamanho dos arquivos...' }

    $sizes = @($items | ForEach-Object { Get-RemoteContentLength -Url ([string]$_.url) })
    $totalBytes = [int64](($sizes | Measure-Object -Sum).Sum)
    $baseBytes = [int64]0
    $fetchedBytes = [int64]0
    $startedAt = Get-Date
    $failed = [System.Collections.Generic.List[string]]::new()
    $done = [System.Collections.Generic.List[string]]::new()

    for ($index = 0; $index -lt $items.Count; $index++) {
        $item = $items[$index]
        $destination = Join-Path $script:CacheSharedMediaRoot ([string]$item.fileName)
        $knownSize = [int64]$sizes[$index]
        $report = {
            param($current, $currentTotal)
            $elapsed = [Math]::Max(0.5, ((Get-Date) - $startedAt).TotalSeconds)
            $overall = $baseBytes + $current
            $speed = ($fetchedBytes + $current) / $elapsed
            $remaining = [Math]::Max(0, $totalBytes - $overall)
            $percent = if ($totalBytes -gt 0) { [int][Math]::Min(99, [Math]::Floor($overall * 100 / $totalBytes)) } else { [int][Math]::Min(99, [Math]::Floor(($index + ($(if ($currentTotal -gt 0) { $current / $currentTotal } else { 0 }))) * 100 / [Math]::Max(1, $items.Count))) }
            Write-MediaDownloadProgress -Path $ProgressPath -Values @{
                status = 'running'; percent = $percent
                etaSeconds = if ($totalBytes -gt 0 -and $speed -gt 1024) { [int][Math]::Ceiling($remaining / $speed) } else { -1 }
                fileIndex = $index + 1; fileCount = $items.Count; title = [string]$item.title
                bytes = $overall; totalBytes = $totalBytes; speedBytesPerSecond = [int64]$speed
                message = "Baixando mídias ($($index + 1) de $($items.Count))"
            }
        }.GetNewClosure()
        try {
            $bytes = Invoke-MediaFileDownload -Url ([string]$item.url) -Destination $destination -OnProgress $report
            $fetchedBytes += $bytes
            $baseBytes += $(if ($knownSize -gt 0) { $knownSize } else { $bytes })
            [void]$done.Add([string]$item.fileName)
            # Metadata sidecar: what the file is, where it came from, when it was fetched.
            $sidecar = [pscustomobject]@{ id = [string]$item.id; title = [string]$item.title; sourceUrl = [string]$item.url; bytes = $bytes; downloadedAt = (Get-Date).ToString('o') }
            [IO.File]::WriteAllText("$destination.json", ($sidecar | ConvertTo-Json -Depth 3), [Text.UTF8Encoding]::new($false))
        }
        catch {
            [void]$failed.Add([string]$item.title)
            $baseBytes += $knownSize
        }
    }
    $ok = $failed.Count -eq 0
    Write-MediaDownloadProgress -Path $ProgressPath -Values @{
        status = if ($ok) { 'done' } else { 'error' }; percent = 100; etaSeconds = 0; fileIndex = $items.Count; fileCount = $items.Count
        title = ''; failed = @($failed.ToArray())
        message = if ($ok) { 'Mídias salvas neste computador.' } else { "Não foi possível baixar: $($failed -join ', ')." }
    }
    $result = [pscustomobject]@{ ok = $ok; downloaded = @($done.ToArray()); failed = @($failed.ToArray()) }
    try { [IO.File]::WriteAllText($ResultPath, ($result | ConvertTo-Json -Depth 4), [Text.UTF8Encoding]::new($false)) } catch { }
    return $ok
}

function Set-MediaDownloadState {
    param([string]$Status = 'idle', [int]$Percent = 0, [int]$EtaSeconds = -1, [int]$FileIndex = 0, [int]$FileCount = 0, [string]$Title = '', [string]$Message = '')
    $value = [pscustomobject]@{
        status = $Status; percent = $Percent; etaSeconds = $EtaSeconds; fileIndex = $FileIndex; fileCount = $FileCount
        title = $Title; message = $Message; updatedAt = (Get-Date).ToString('o')
    }
    if (-not (Test-Property -Object $script:State -Name 'mediaDownload')) {
        $script:State | Add-Member -NotePropertyName mediaDownload -NotePropertyValue $value
    }
    else { $script:State.mediaDownload = $value }
}

function Start-MediaDownload {
    $plan = @(Get-MediaDownloadPlan)
    if (-not $plan.Count) { return $false }
    $script:MediaDownloadJobId = [guid]::NewGuid().ToString('N')
    $jobPath = Join-Path $script:StorageRuntimeRoot "media-download-$($script:MediaDownloadJobId).json"
    $script:MediaDownloadProgressPath = Join-Path $script:StorageRuntimeRoot "media-progress-$($script:MediaDownloadJobId).json"
    $script:MediaDownloadResultPath = Join-Path $script:StorageRuntimeRoot "media-result-$($script:MediaDownloadJobId).json"
    try {
        [IO.File]::WriteAllText($jobPath, ([pscustomobject]@{ items = $plan } | ConvertTo-Json -Depth 4), [Text.UTF8Encoding]::new($false))
        $serverPath = Join-Path $script:AppRoot 'Start-Panel.ps1'
        $arguments = @(
            '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$serverPath`"",
            '-MediaDownloadJob', "`"$jobPath`"", '-MediaDownloadProgress', "`"$($script:MediaDownloadProgressPath)`"", '-MediaDownloadResult', "`"$($script:MediaDownloadResultPath)`""
        )
        $script:MediaDownloadProcess = Start-PanelWorkerProcess -ArgumentList $arguments
        $script:MediaDownloadStartedAt = Get-Date
        Set-MediaDownloadState -Status 'running' -Percent 0 -FileCount $plan.Count -Message 'Preparando o download das mídias...'
        $script:State.revision = [int]$script:State.revision + 1
        return $true
    }
    catch {
        $script:MediaDownloadJobId = ''
        Set-MediaDownloadState -Status 'error' -Message 'Não foi possível iniciar o download das mídias.'
        return $false
    }
}

function Receive-MediaDownload {
    if ([string]::IsNullOrWhiteSpace($script:MediaDownloadJobId)) { return }
    $progress = $null
    if (Test-Path -LiteralPath $script:MediaDownloadProgressPath -PathType Leaf) {
        try { $progress = (Get-Content -LiteralPath $script:MediaDownloadProgressPath -Raw -Encoding UTF8) | ConvertFrom-Json } catch { $progress = $null }
    }
    $finished = Test-Path -LiteralPath $script:MediaDownloadResultPath -PathType Leaf
    if (-not $progress -and -not $finished) {
        # The worker died (or hangs) before reporting anything.
        $workerGone = $script:MediaDownloadProcess -and $script:MediaDownloadProcess.HasExited
        if ($workerGone -or ((Get-Date) - $script:MediaDownloadStartedAt).TotalSeconds -gt 90) {
            $script:MediaDownloadJobId = ''
            Set-MediaDownloadState -Status 'error' -Message 'O download das mídias foi interrompido.'
            $script:State.revision = [int]$script:State.revision + 1
        }
        return
    }
    $status = if ($finished -and $progress -and [string]$progress.status -eq 'running') { 'done' } elseif ($progress) { [string]$progress.status } else { 'done' }
    $previous = $script:State.mediaDownload
    $percent = if ($progress) { [int]$progress.percent } else { 100 }
    if ($status -eq 'running' -and $previous -and [string]$previous.status -eq 'running' -and [int]$previous.percent -eq $percent -and [int]$previous.fileIndex -eq [int]$progress.fileIndex) { return }
    Set-MediaDownloadState -Status $status -Percent $percent -EtaSeconds $(if ($progress) { [int]$progress.etaSeconds } else { 0 }) `
        -FileIndex $(if ($progress) { [int]$progress.fileIndex } else { 0 }) -FileCount $(if ($progress) { [int]$progress.fileCount } else { 0 }) `
        -Title $(if ($progress) { [string]$progress.title } else { '' }) -Message $(if ($progress) { [string]$progress.message } else { '' })
    $script:State.revision = [int]$script:State.revision + 1
    if ($status -in @('done', 'error')) {
        Remove-Item -LiteralPath $script:MediaDownloadProgressPath, $script:MediaDownloadResultPath, (Join-Path $script:StorageRuntimeRoot "media-download-$($script:MediaDownloadJobId).json") -Force -ErrorAction SilentlyContinue
        $script:MediaDownloadJobId = ''
        # After a failure (typically no internet) wait much longer before trying again.
        $script:LastMediaDownloadCheck = if ($status -eq 'error') { (Get-Date).AddMinutes(8) } else { Get-Date }
        Save-State
    }
}

function Update-MediaDownload {
    # Called on every server tick. Cheap unless a download is due.
    if ($NoAutomaticUpdate) { return }
    Receive-MediaDownload
    if (-not [string]::IsNullOrWhiteSpace($script:MediaDownloadJobId)) { return }
    if ($script:State.settings.mediaDownloadEnabled -eq $false) { return }
    if (-not $script:State.meeting -or [string]$script:State.startup.status -ne 'ready') { return }
    if (((Get-Date) - $script:LastMediaDownloadCheck).TotalSeconds -lt 120) { return }
    $script:LastMediaDownloadCheck = Get-Date
    [void](Start-MediaDownload)
}

function Remove-UnusedSharedMedia {
    # Keeps videos referenced by a cached meeting plus anything fetched in the last two weeks.
    $referenced = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($file in @(Get-ChildItem -LiteralPath $script:CacheWeeksRoot -Filter '*.json' -File -Recurse -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match '^(?:midweek|meeting|weekend)(?:-[a-z0-9-]+)?\.json$' })) {
        try {
            $meeting = (Get-Content -LiteralPath $file.FullName -Raw -Encoding UTF8) | ConvertFrom-Json
            foreach ($item in @($meeting.mediaLibrary)) { $name = Get-LocalMediaFileName -Url ([string]$item.url); if ($name) { [void]$referenced.Add($name) } }
        }
        catch { }
    }
    if ($script:State.meeting) {
        foreach ($item in @($script:State.meeting.mediaLibrary)) { $name = Get-LocalMediaFileName -Url ([string]$item.url); if ($name) { [void]$referenced.Add($name) } }
    }
    $cutoff = (Get-Date).AddDays(-14)
    foreach ($file in @(Get-ChildItem -LiteralPath $script:CacheSharedMediaRoot -File -ErrorAction SilentlyContinue)) {
        $baseName = $file.Name -replace '\.(?:json|part)$', ''
        if (-not $referenced.Contains($baseName) -and $file.LastWriteTime -lt $cutoff) { Remove-Item -LiteralPath $file.FullName -Force -ErrorAction SilentlyContinue }
    }
}
