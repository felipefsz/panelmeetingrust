function Get-PanelDotEnv {
    param([Parameter(Mandatory)][string]$Root)

    $values = @{}
    $path = Join-Path $Root '.env'
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { return $values }

    foreach ($line in Get-Content -LiteralPath $path -Encoding UTF8) {
        $trimmed = $line.Trim()
        if (-not $trimmed -or $trimmed.StartsWith('#')) { continue }
        $match = [regex]::Match($trimmed, '^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$')
        if (-not $match.Success) { continue }
        $value = $match.Groups[2].Value.Trim()
        if ($value.Length -ge 2 -and $value.StartsWith('"') -and $value.EndsWith('"')) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        $values[$match.Groups[1].Value] = $value
    }
    return $values
}

function Get-PanelEnvironmentValue {
    param([hashtable]$DotEnv, [Parameter(Mandatory)][string]$Name)

    $processValue = [Environment]::GetEnvironmentVariable($Name)
    if (-not [string]::IsNullOrWhiteSpace($processValue)) { return $processValue }
    if ($DotEnv.ContainsKey($Name) -and -not [string]::IsNullOrWhiteSpace([string]$DotEnv[$Name])) {
        return [string]$DotEnv[$Name]
    }
    return ''
}

function Resolve-PanelRuntimeSettings {
    param(
        [Parameter(Mandatory)][string]$Root,
        [int]$Port = 0,
        [string]$BindAddress = ''
    )

    $dotEnv = Get-PanelDotEnv -Root $Root
    $portValue = if ($Port -gt 0) { [string]$Port } else { Get-PanelEnvironmentValue -DotEnv $dotEnv -Name 'PANEL_PORT' }
    if ([string]::IsNullOrWhiteSpace($portValue)) { $portValue = '9387' }
    $resolvedPort = 0
    if (-not [int]::TryParse($portValue, [ref]$resolvedPort) -or $resolvedPort -lt 1024 -or $resolvedPort -gt 65535) {
        throw 'PANEL_PORT deve estar entre 1024 e 65535.'
    }

    $resolvedAddress = if (-not [string]::IsNullOrWhiteSpace($BindAddress)) { $BindAddress } else { Get-PanelEnvironmentValue -DotEnv $dotEnv -Name 'PANEL_HOST' }
    if ([string]::IsNullOrWhiteSpace($resolvedAddress)) { $resolvedAddress = '127.0.0.1' }
    if ($resolvedAddress -eq 'localhost') { $resolvedAddress = '127.0.0.1' }
    if ($resolvedAddress -ne '127.0.0.1') {
        throw 'O acesso por rede ainda não está habilitado. Use 127.0.0.1.'
    }

    [pscustomobject]@{
        Port = $resolvedPort
        BindAddress = $resolvedAddress
        AccessToken = Get-PanelEnvironmentValue -DotEnv $dotEnv -Name 'PANEL_ACCESS_TOKEN'
        DatabaseUrl = Get-PanelEnvironmentValue -DotEnv $dotEnv -Name 'DATABASE_URL'
    }
}
