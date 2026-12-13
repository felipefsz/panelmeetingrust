# Signature-based validation of downloaded and uploaded files.

function Get-FileSignatureKind {
    param([Parameter(Mandatory)][string]$Path)

    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return '' }
    $stream = $null
    try {
        $stream = [IO.File]::OpenRead($Path)
        $buffer = New-Object byte[] 512
        $count = $stream.Read($buffer, 0, $buffer.Length)
        if ($count -le 0) { return '' }
        $hex = ([BitConverter]::ToString($buffer, 0, [Math]::Min($count, 16))).Replace('-', '')
        if ($hex.StartsWith('FFD8FF')) { return 'image' }
        if ($hex.StartsWith('89504E470D0A1A0A')) { return 'image' }
        if ($hex.StartsWith('47494638')) { return 'image' }
        if ($hex.StartsWith('52494646') -and $count -ge 12 -and [Text.Encoding]::ASCII.GetString($buffer, 8, 4) -eq 'WEBP') { return 'image' }
        if ($hex.StartsWith('1A45DFA3')) { return 'video' }
        if ($hex.StartsWith('4F676753')) { return 'audio' }
        if ($hex.StartsWith('494433') -or $hex.StartsWith('FFF')) { return 'audio' }
        if ($count -ge 12 -and [Text.Encoding]::ASCII.GetString($buffer, 4, 4) -eq 'ftyp') { return 'video' }
        if ($count -ge 4 -and [Text.Encoding]::ASCII.GetString($buffer, 0, 4) -in @('wOFF', 'wOF2', 'OTTO')) { return 'font' }
        if ($hex.StartsWith('00010000')) { return 'font' }
        $text = [Text.Encoding]::UTF8.GetString($buffer, 0, $count).TrimStart([char]0xFEFF, [char]0x00EF, [char]0x00BB, [char]0x00BF, [char]0x0000, [char]0x0020, [char]0x0009, [char]0x000D, [char]0x000A)
        if ($text -match '(?is)^\s*(?:<\?xml[^>]*>\s*)?<svg\b' -and $text -notmatch '(?is)<script\b') { return 'image' }
        return 'unknown'
    }
    catch { return '' }
    finally { if ($stream) { $stream.Dispose() } }
}

function Get-AssetKindFromExtension {
    param([string]$Path)

    switch ([IO.Path]::GetExtension($Path).ToLowerInvariant()) {
        { $_ -in @('.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg') } { return 'image' }
        { $_ -in @('.mp4', '.m4v', '.webm', '.ogv') } { return 'video' }
        { $_ -in @('.mp3', '.m4a', '.aac', '.ogg', '.wav') } { return 'audio' }
        { $_ -in @('.woff', '.woff2', '.ttf', '.otf') } { return 'font' }
        default { return '' }
    }
}

function Get-FileSignatureExtension {
    param([Parameter(Mandatory)][string]$Path)

    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return '' }
    $stream = $null
    try {
        $stream = [IO.File]::OpenRead($Path)
        $buffer = New-Object byte[] 512
        $count = $stream.Read($buffer, 0, $buffer.Length)
        if ($count -le 0) { return '' }
        $hex = ([BitConverter]::ToString($buffer, 0, [Math]::Min($count, 16))).Replace('-', '')
        if ($hex.StartsWith('FFD8FF')) { return '.jpg' }
        if ($hex.StartsWith('89504E470D0A1A0A')) { return '.png' }
        if ($hex.StartsWith('47494638')) { return '.gif' }
        if ($hex.StartsWith('52494646') -and $count -ge 12 -and [Text.Encoding]::ASCII.GetString($buffer, 8, 4) -eq 'WEBP') { return '.webp' }
        if ($hex.StartsWith('1A45DFA3')) { return '.webm' }
        if ($hex.StartsWith('4F676753')) { return '.ogg' }
        if ($hex.StartsWith('494433') -or $hex.StartsWith('FFF')) { return '.mp3' }
        if ($count -ge 12 -and [Text.Encoding]::ASCII.GetString($buffer, 4, 4) -eq 'ftyp') { return '.mp4' }
        if ($count -ge 4 -and [Text.Encoding]::ASCII.GetString($buffer, 0, 4) -eq 'wOFF') { return '.woff' }
        if ($count -ge 4 -and [Text.Encoding]::ASCII.GetString($buffer, 0, 4) -eq 'wOF2') { return '.woff2' }
        if ($count -ge 4 -and [Text.Encoding]::ASCII.GetString($buffer, 0, 4) -eq 'OTTO') { return '.otf' }
        if ($hex.StartsWith('00010000')) { return '.ttf' }
        $text = [Text.Encoding]::UTF8.GetString($buffer, 0, $count).TrimStart([char]0xFEFF, [char]0x00EF, [char]0x00BB, [char]0x00BF, [char]0x0000, [char]0x0020, [char]0x0009, [char]0x000D, [char]0x000A)
        if ($text -match '(?is)^\s*(?:<\?xml[^>]*>\s*)?<svg\b' -and $text -notmatch '(?is)<script\b') { return '.svg' }
        return ''
    }
    catch { return '' }
    finally { if ($stream) { $stream.Dispose() } }
}

function Test-FilePayload {
    param(
        [Parameter(Mandatory)][string]$Path,
        [string]$ExpectedKind = '',
        [long]$MaximumBytes = 134217728
    )

    $file = Get-Item -LiteralPath $Path -ErrorAction SilentlyContinue
    if (-not $file -or $file.PSIsContainer -or $file.Length -le 0 -or $file.Length -gt $MaximumBytes) { return $false }
    $kind = Get-FileSignatureKind -Path $Path
    $extensionKind = Get-AssetKindFromExtension -Path $Path
    if (-not $kind -or $kind -eq 'unknown') { return $false }
    if ($extensionKind -and $kind -ne $extensionKind) { return $false }
    if (-not $extensionKind -and -not $ExpectedKind) { return $false }
    if ($ExpectedKind -and $kind -ne $ExpectedKind) { return $false }
    return $true
}

function Test-ZipPayload {
    param(
        [Parameter(Mandatory)][string]$Path,
        [long]$MaximumBytes = 536870912
    )

    $file = Get-Item -LiteralPath $Path -ErrorAction SilentlyContinue
    if (-not $file -or $file.PSIsContainer -or $file.Length -lt 4 -or $file.Length -gt $MaximumBytes) { return $false }
    $stream = $null
    try {
        $stream = [IO.File]::OpenRead($Path)
        $buffer = New-Object byte[] 4
        if ($stream.Read($buffer, 0, 4) -ne 4) { return $false }
        return $buffer[0] -eq 0x50 -and $buffer[1] -eq 0x4B -and $buffer[2] -in @(0x03, 0x05, 0x07) -and $buffer[3] -in @(0x04, 0x06, 0x08)
    }
    catch { return $false }
    finally { if ($stream) { $stream.Dispose() } }
}
