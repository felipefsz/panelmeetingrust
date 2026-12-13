# Remote text fetching with source validation.

function Get-HttpResponseText {
    param([object]$Response)

    if ($null -eq $Response) { return '' }
    try {
        $stream = $Response.RawContentStream
        if ($null -ne $stream) {
            $stream.Position = 0
            $buffer = [IO.MemoryStream]::new()
            try {
                $stream.CopyTo($buffer)
                $bytes = $buffer.ToArray()
            }
            finally { $buffer.Dispose() }
            $contentType = [string]$Response.Headers['Content-Type']
            $charsetMatch = [regex]::Match($contentType, '(?i)charset\s*=\s*["'']?(?<name>[A-Za-z0-9._-]+)')
            $encoding = [Text.Encoding]::UTF8
            if ($charsetMatch.Success) {
                try { $encoding = [Text.Encoding]::GetEncoding($charsetMatch.Groups['name'].Value) } catch { }
            }
            $text = $encoding.GetString($bytes)
            if ($text.Contains([char]0xfffd) -and $encoding.WebName -ne 'utf-8') {
                $text = [Text.Encoding]::UTF8.GetString($bytes)
            }
            return $text.TrimStart([char]0xfeff)
        }
    }
    catch { }
    return ([string]$Response.Content).TrimStart([char]0xfeff)
}

function Get-RemoteText {
    param(
        [object]$Uri,
        [string]$Source = 'remote',
        [ValidateRange(1, 120)][int]$TimeoutSeconds = 25,
        [switch]$QuietFallback,
        [scriptblock]$Validator
    )

    $requestSource = switch ($Source) {
        'jw-cdn' { 'cdn' }
        'wol' { 'wol' }
        'jw' { 'jw' }
        default { 'remote' }
    }
    $candidates = [System.Collections.Generic.List[string]]::new()
    foreach ($requested in @(Get-SourceRequestCandidates -Uri $Uri -Source $requestSource)) {
        if ($requested -and -not $candidates.Contains($requested)) { [void]$candidates.Add($requested) }
    }
    if ($candidates.Count -eq 0) { throw 'A rota remota não é uma URL HTTP válida.' }

    $failures = [System.Collections.Generic.List[string]]::new()
    foreach ($requested in $candidates) {
        for ($attempt = 1; $attempt -le 2; $attempt++) {
            try {
                $response = Invoke-WebRequest -UseBasicParsing -Uri $requested -Headers @{ 'User-Agent' = $script:UserAgent; 'Accept' = 'text/html,application/json;q=0.9,*/*;q=0.5' } -MaximumRedirection 5 -TimeoutSec $TimeoutSeconds
                $final = ConvertTo-CanonicalJwUrl ([string]$response.BaseResponse.ResponseUri.AbsoluteUri)
                if ($final -and $final -ne $requested) {
                    Add-SourceDiagnostic -Source $Source -Route $requested -Field 'redirect' -Severity 'info' -Message "A fonte redirecionou para $final."
                }
                $resolvedRequest = if ($final) { $final } else { $requested }
                if (-not (Test-SourceUrlAllowed -Url $resolvedRequest -Source $requestSource)) {
                    throw 'A rota redirecionou para um domínio não permitido.'
                }
                $content = Get-HttpResponseText -Response $response
                if ([string]::IsNullOrWhiteSpace($content)) {
                    throw 'A fonte retornou conteúdo vazio.'
                }
                if ($Validator) {
                    $accepted = $false
                    try { $accepted = [bool](& $Validator $content $resolvedRequest) } catch { $accepted = $false }
                    if (-not $accepted) { throw 'A resposta não passou na validação semântica.' }
                }
                if ($attempt -gt 1 -or $requested -ne $candidates[0]) {
                    $diagnosticRoute = if ($final) { $final } else { $requested }
                    Add-SourceDiagnostic -Source $Source -Route $diagnosticRoute -Field 'request' -Severity 'info' -Message "Fallback resolvido na tentativa $attempt."
                }
                return $content
            }
            catch {
                $reason = $_.Exception.Message
                [void]$failures.Add("$requested (tentativa ${attempt}): $reason")
                if (-not $QuietFallback) {
                    Add-SourceDiagnostic -Source $Source -Route $requested -Field 'request' -Severity 'warning' -Message "Falha na tentativa ${attempt}: $reason"
                }
                if ($attempt -eq 1) { Start-Sleep -Milliseconds 350 }
            }
        }
    }
    throw ("Nenhuma rota oficial respondeu. " + ($failures -join ' | '))
}
