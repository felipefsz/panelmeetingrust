$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'import-server-functions.ps1')
Import-ServerFunction -Name 'Test-MediaDownloadUrl', 'Get-LocalMediaFileName', 'Get-LocalMediaUrl', 'Get-RemoteContentLength', 'Invoke-MediaFileDownload',
    'Invoke-MediaDownloadJob', 'Write-MediaDownloadProgress', 'Test-FilePayload', 'Get-FileSignatureKind', 'Get-AssetKindFromExtension',
    'Get-CacheUrl', 'Get-ObjectPropertyValue', 'Test-Property'

function Assert-True([bool]$Condition, [string]$Message) { if (-not $Condition) { throw "FAIL: $Message" } }

$temp = Join-Path ([IO.Path]::GetTempPath()) ("painel-media-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force -Path $temp | Out-Null
$script:CacheSharedMediaRoot = Join-Path $temp 'media'
New-Item -ItemType Directory -Force -Path $script:CacheSharedMediaRoot | Out-Null
$script:UserAgent = 'painel-test'
$script:MediaDownloadHostPattern = '^127\.0\.0\.1$'
$script:MediaDownloadRequireHttps = $false
$script:MediaDownloadMaxBytes = 1610612736

# A tiny local "CDN": two valid MP4 payloads, one HTML page posing as a video, everything else 404.
$mp4 = New-Object byte[] (3MB)
[Array]::Copy([byte[]](0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32), $mp4, 12)
$html = [Text.Encoding]::UTF8.GetBytes('<html>not a video</html>')
$port = Get-Random -Minimum 20000 -Maximum 40000
$listener = [Net.HttpListener]::new()
$listener.Prefixes.Add("http://127.0.0.1:$port/")
$listener.Start()
$server = [powershell]::Create()
[void]$server.AddScript({
    param($listener, $mp4, $html)
    while ($listener.IsListening) {
        try { $context = $listener.GetContext() } catch { break }
        $response = $context.Response
        $path = $context.Request.Url.AbsolutePath
        $body = if ($path -like '*/video-*.mp4') { $mp4 } elseif ($path -like '*/fake-*.mp4') { $html } else { $null }
        if ($null -eq $body) { $response.StatusCode = 404; $response.Close(); continue }
        $response.ContentLength64 = $body.Length
        if ($context.Request.HttpMethod -ne 'HEAD') { $response.OutputStream.Write($body, 0, $body.Length) }
        $response.Close()
    }
}).AddArgument($listener).AddArgument($mp4).AddArgument($html)
$handle = $server.BeginInvoke()
$base = "http://127.0.0.1:$port/a/abc/1/o"
try {
    # 1. Host and scheme rules.
    Assert-True (Test-MediaDownloadUrl -Url "$base/video-1.mp4") 'allowed host'
    Assert-True (-not (Test-MediaDownloadUrl -Url 'http://evil.example/video-1.mp4')) 'foreign host must be refused'
    $script:MediaDownloadRequireHttps = $true
    Assert-True (-not (Test-MediaDownloadUrl -Url "$base/video-1.mp4")) 'plain http refused when https is required'
    $script:MediaDownloadRequireHttps = $false

    # 2. File names carry a hash of the URL path, so a re-encoded video never reuses a stale copy.
    $nameA = Get-LocalMediaFileName -Url 'https://cfp2.jw-cdn.org/a/5b18b9a/3/o/sjjm_T_158_r720P.mp4'
    $nameB = Get-LocalMediaFileName -Url 'https://cfp2.jw-cdn.org/a/ffffff0/3/o/sjjm_T_158_r720P.mp4'
    Assert-True ($nameA -match '^[0-9a-f]{8}-sjjm_T_158_r720P\.mp4$') "unexpected name $nameA"
    Assert-True ($nameA -ne $nameB) 'different content hash must give a different file name'
    Assert-True ((Get-LocalMediaFileName -Url 'https://x.example/page.html') -eq '') 'non-video URLs are not stored'

    # 3. A valid download reports progress and ends as a validated, atomically published file.
    $destination = Join-Path $script:CacheSharedMediaRoot 'one.mp4'
    $script:reports = 0
    $bytes = Invoke-MediaFileDownload -Url "$base/video-1.mp4" -Destination $destination -OnProgress { param($done, $total) $script:reports++ }
    Assert-True ($bytes -eq $mp4.Length) "downloaded $bytes bytes"
    Assert-True ((Test-Path $destination) -and -not (Test-Path "$destination.part")) 'published atomically'
    Assert-True ($script:reports -ge 1) 'progress callback must run'

    # 4. A page posing as a video is rejected and leaves nothing behind.
    $rejected = $false
    try { [void](Invoke-MediaFileDownload -Url "$base/fake-1.mp4" -Destination (Join-Path $script:CacheSharedMediaRoot 'fake.mp4')) } catch { $rejected = $true }
    Assert-True $rejected 'non-video payload must be refused'
    Assert-True (-not (Test-Path (Join-Path $script:CacheSharedMediaRoot 'fake.mp4*'))) 'rejected download must leave no file'

    # 5. Whole job: one good file, one 404. Progress ends in `error` listing only the failure.
    $good = "$base/video-2.mp4"; $bad = "$base/missing-3.mp4"
    $job = [pscustomobject]@{ items = @(
        [pscustomobject]@{ url = $good; fileName = (Get-LocalMediaFileName -Url $good); title = 'Cântico 1'; id = 'a' },
        [pscustomobject]@{ url = $bad; fileName = (Get-LocalMediaFileName -Url $bad); title = 'Vídeo ausente'; id = 'b' }) }
    $jobPath = Join-Path $temp 'job.json'; $progressPath = Join-Path $temp 'progress.json'; $resultPath = Join-Path $temp 'result.json'
    [IO.File]::WriteAllText($jobPath, ($job | ConvertTo-Json -Depth 4), [Text.UTF8Encoding]::new($false))
    $ok = Invoke-MediaDownloadJob -JobPath $jobPath -ProgressPath $progressPath -ResultPath $resultPath
    $progress = Get-Content -LiteralPath $progressPath -Raw -Encoding UTF8 | ConvertFrom-Json
    Assert-True (-not $ok) 'a failed item makes the job unsuccessful'
    Assert-True ($progress.status -eq 'error' -and $progress.percent -eq 100) 'final progress is `error` at 100%'
    Assert-True (@($progress.failed) -contains 'Vídeo ausente' -and @($progress.failed).Count -eq 1) 'only the 404 is reported'
    $goodFile = Join-Path $script:CacheSharedMediaRoot (Get-LocalMediaFileName -Url $good)
    Assert-True (Test-Path $goodFile) 'the good file is kept'
    $sidecar = Get-Content -LiteralPath "$goodFile.json" -Raw -Encoding UTF8 | ConvertFrom-Json
    Assert-True ($sidecar.title -eq 'Cântico 1' -and $sidecar.bytes -eq $mp4.Length) 'metadata sidecar is written'

    # 6. The local copy is what playback will use.
    Assert-True ((Get-LocalMediaUrl -Item ([pscustomobject]@{ url = $good })) -eq ('/cache/shared/media/' + (Get-LocalMediaFileName -Url $good))) 'local URL for a downloaded video'
    Assert-True ((Get-LocalMediaUrl -Item ([pscustomobject]@{ url = $bad })) -eq '') 'no local URL for a missing video'
}
finally {
    $listener.Stop(); $listener.Close(); $server.Dispose()
    Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue
}
Write-Host 'Media download checks passed.'
