# HTTP response helpers and cached state payloads.

function Get-MimeType {
    param([string]$Path)

    switch ([IO.Path]::GetExtension($Path).ToLowerInvariant()) {
        '.html' { return 'text/html; charset=utf-8' }
        '.css' { return 'text/css; charset=utf-8' }
        '.js' { return 'application/javascript; charset=utf-8' }
        '.json' { return 'application/json; charset=utf-8' }
        '.txt' { return 'text/plain; charset=utf-8' }
        '.svg' { return 'image/svg+xml' }
        '.mp4' { return 'video/mp4' }
        '.m4v' { return 'video/mp4' }
        '.webm' { return 'video/webm' }
        '.ogv' { return 'video/ogg' }
        '.mp3' { return 'audio/mpeg' }
        '.ogg' { return 'audio/ogg' }
        '.png' { return 'image/png' }
        '.gif' { return 'image/gif' }
        '.webp' { return 'image/webp' }
        '.woff' { return 'font/woff' }
        '.woff2' { return 'font/woff2' }
        '.ttf' { return 'font/ttf' }
        '.otf' { return 'font/otf' }
        '.jpg' { return 'image/jpeg' }
        '.jpeg' { return 'image/jpeg' }
        default { return 'application/octet-stream' }
    }
}

function Send-TextResponse {
    param(
        [System.Net.HttpListenerContext]$Context,
        [string]$Text,
        [string]$ContentType = 'text/plain; charset=utf-8',
        [int]$StatusCode = 200
    )

    try {
        $bytes = [Text.Encoding]::UTF8.GetBytes($Text)
        $Context.Response.StatusCode = $StatusCode
        $Context.Response.ContentType = $ContentType
        $Context.Response.ContentEncoding = [Text.Encoding]::UTF8
        $Context.Response.Headers['X-Content-Type-Options'] = 'nosniff'
        $Context.Response.Headers['Referrer-Policy'] = 'no-referrer'
        $Context.Response.Headers['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=()'
        $Context.Response.Headers['Cache-Control'] = 'no-store'
        $Context.Response.ContentLength64 = $bytes.Length
        $Context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    }
    catch {
        Write-Verbose "Conexão encerrada durante o envio da resposta: $($_.Exception.Message)"
    }
    finally {
        # OBS and Browser Source can disconnect while a response is in flight.
        # Closing the stream is enough; never try to write a second error response.
        try { $Context.Response.Close() } catch { }
    }
}

function Send-NotFoundResponse {
    param(
        [System.Net.HttpListenerContext]$Context,
        [switch]$Api
    )

    if ($Api) {
        Send-JsonResponse -Context $Context -Value ([pscustomobject]@{
            ok = $false
            code = 'notFound'
            errorCode = 'notFound'
            error = 'A rota solicitada não existe.'
        }) -StatusCode 404
        return
    }

    $notFoundPath = Join-Path $script:WebRoot 'not-found.html'
    if (Test-Path -LiteralPath $notFoundPath -PathType Leaf) {
        $Context.Response.StatusCode = 404
        Send-FileResponse -Context $Context -Path $notFoundPath
        return
    }
    Send-TextResponse -Context $Context -Text 'Recurso não encontrado.' -ContentType 'text/plain; charset=utf-8' -StatusCode 404
}

function Send-JsonResponse {
    param(
        [System.Net.HttpListenerContext]$Context,
        [object]$Value,
        [int]$StatusCode = 200
    )

    $json = $Value | ConvertTo-Json -Depth 20 -Compress
    Send-TextResponse -Context $Context -Text $json -ContentType 'application/json; charset=utf-8' -StatusCode $StatusCode
}

function Get-StateJson {
    $revision = [int]$script:State.revision
    if ($script:StateJsonRevision -eq $revision -and -not [string]::IsNullOrWhiteSpace($script:StateJsonCache)) {
        return $script:StateJsonCache
    }
    $script:StateJsonRevision = $revision
    $script:StateJsonCache = $script:State | ConvertTo-Json -Depth 30 -Compress
    return $script:StateJsonCache
}

function Send-StateResponse {
    param([System.Net.HttpListenerContext]$Context)

    $etag = '"state-{0}"' -f [int]$script:State.revision
    $Context.Response.Headers['ETag'] = $etag
    $ifNoneMatch = [string]$Context.Request.Headers['If-None-Match']
    if ($ifNoneMatch -eq $etag -or $ifNoneMatch -eq '*') {
        Send-TextResponse -Context $Context -Text '' -ContentType 'application/json; charset=utf-8' -StatusCode 304
        return
    }
    Send-TextResponse -Context $Context -Text (Get-StateJson) -ContentType 'application/json; charset=utf-8'
}

function Get-VideoStatePayload {
    $stamp = [int64]$script:VideoTelemetryStamp
    if ($script:VideoJsonStamp -eq $stamp -and -not [string]::IsNullOrWhiteSpace($script:VideoJsonCache)) {
        return $script:VideoJsonCache
    }
    $payload = [pscustomobject]@{
        ok = $true
        revision = [int]$script:State.revision
        video = $script:State.overlay.video
        serverNow = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
        visible = [bool]$script:State.overlay.visible
        mode = [string]$script:State.overlay.mode
    }
    $script:VideoJsonStamp = $stamp
    $script:VideoJsonCache = $payload | ConvertTo-Json -Depth 20 -Compress
    return $script:VideoJsonCache
}

function Send-VideoStateResponse {
    param([System.Net.HttpListenerContext]$Context)

    $etag = '"video-{0}"' -f [int64]$script:VideoTelemetryStamp
    $Context.Response.Headers['ETag'] = $etag
    $ifNoneMatch = [string]$Context.Request.Headers['If-None-Match']
    if ($ifNoneMatch -eq $etag -or $ifNoneMatch -eq '*') {
        Send-TextResponse -Context $Context -Text '' -ContentType 'application/json; charset=utf-8' -StatusCode 304
        return
    }
    Send-TextResponse -Context $Context -Text (Get-VideoStatePayload) -ContentType 'application/json; charset=utf-8'
}

function Send-FileResponse {
    param([System.Net.HttpListenerContext]$Context, [string]$Path)
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) {
        Send-TextResponse -Context $Context -Text 'Recurso não encontrado.' -ContentType 'text/plain; charset=utf-8' -StatusCode 404
        return
    }
    [PanelFileServer]::Send($Context, $Path, (Get-MimeType -Path $Path), (-not $Path.StartsWith($script:WebRoot, [StringComparison]::OrdinalIgnoreCase)))
}

function Get-RequestBody {
    param([System.Net.HttpListenerRequest]$Request)

    # Browser fetch requests are UTF-8 even when a charset header is omitted.
    $reader = [IO.StreamReader]::new($Request.InputStream, [Text.Encoding]::UTF8)
    try {
        return $reader.ReadToEnd()
    }
    finally {
        $reader.Dispose()
    }
}
