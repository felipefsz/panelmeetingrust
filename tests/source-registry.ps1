$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$script:LanguageConfig = (Get-Content -LiteralPath (Join-Path $root 'config/source-languages.json') -Raw -Encoding UTF8) | ConvertFrom-Json
$script:SourceProfile = $script:LanguageConfig.profiles.pt
$script:State = [pscustomobject]@{
    settings = [pscustomobject]@{ sourceLanguage = 'pt'; videoQuality = '1080p' }
    sourceDiagnostics = @()
}

function Test-Property {
    param([object]$Object, [string]$Name)
    return $null -ne $Object -and $null -ne $Object.PSObject.Properties[$Name]
}

. (Join-Path $root 'src/server/SourceRegistry.ps1')

function Assert-Equal {
    param([object]$Actual, [object]$Expected, [string]$Message)
    if ($Actual -ne $Expected) { throw "$Message Esperado: $Expected; recebido: $Actual." }
}

function Assert-True {
    param([bool]$Value, [string]$Message)
    if (-not $Value) { throw $Message }
}

Assert-True -Value ('pt' -in (Get-ConfiguredSourceLanguages)) -Message 'Perfil pt ausente.'
Assert-True -Value ('en' -in (Get-ConfiguredSourceLanguages)) -Message 'Perfil en ausente.'
Assert-Equal -Actual (Get-SourceOptions).wolCatalogMode -Expected 'suggest' -Message 'Modo padrão do catálogo incorreto.'
Assert-Equal -Actual (Get-SourceOptions).wolCatalogRefreshDays -Expected 7 -Message 'Intervalo padrão do catálogo incorreto.'
Assert-Equal -Actual $script:LanguageConfig.profiles.pt.wolCatalog.currentAbbreviationsDocumentId -Expected '1200270068' -Message 'Índice WOL PT atual ausente.'
Assert-Equal -Actual $script:LanguageConfig.profiles.en.wolCatalog.currentAbbreviationsDocumentId -Expected '1200270068' -Message 'Índice WOL EN atual ausente.'

[void](Set-SourceLanguageProfile -Language 'en')
$script:State.settings.sourceLanguage = 'en'
Assert-Equal -Actual (Get-SourceLanguageCode) -Expected 'en' -Message 'Idioma ativo incorreto.'
Assert-Equal -Actual (Get-SourceSectionKey -Section "TREASURES FROM GOD'S WORD") -Expected 'treasures' -Message 'Seção inglesa não reconhecida.'
Assert-True -Value (Test-SourceSemanticText -Text 'Congregation Bible Study' -Name 'studyPartPatterns') -Message 'Estudo inglês não reconhecido.'
Assert-Equal -Actual (Get-SourceSongNumber -Text 'Song 24 and Prayer') -Expected 24 -Message 'Cântico inglês não reconhecido.'

$routes = @(Get-SourceRouteCandidates -Source wol -Templates $script:JwSourceRegistry.wol.meetingPaths -Values @{ wolPath = 'en/wol'; library = 'r1/lp-e'; year = 2026; week = 25 })
Assert-True -Value ($routes.Count -ge 1 -and $routes[0] -match '/en/wol/meetings/r1/lp-e/2026/25') -Message 'Rota WOL inglesa incorreta.'
Assert-True -Value (@($routes | Where-Object { $_ -match 'www\.jw\.org' }).Count -ge 1) -Message 'Fallback de host JW não foi gerado.'
$requestRoutes = @(Get-SourceRequestCandidates -Uri $routes[0] -Source wol)
Assert-True -Value ($requestRoutes.Count -ge 2) -Message 'Cadeia de requisições WOL sem host alternativo.'

$response = [pscustomobject]@{
    files = [pscustomobject]@{
        E = [pscustomobject]@{
            MP4 = @([pscustomobject]@{ label = '1080p'; file = [pscustomobject]@{ url = 'https://b.jw-cdn.org/test-en.mp4' } })
            JWPUB = @([pscustomobject]@{ file = [pscustomobject]@{ url = 'https://b.jw-cdn.org/test-en.jwpub' } })
        }
        T = [pscustomobject]@{ MP4 = @([pscustomobject]@{ label = '1080p'; file = [pscustomobject]@{ url = 'https://b.jw-cdn.org/test-pt.mp4' } }) }
    }
}
Assert-Equal -Actual (@(Get-JwMediaCandidates -Response $response -Language @('E')).Count) -Expected 1 -Message 'Alias de mídia inglês não selecionado.'
Assert-Equal -Actual (Get-JwPackageUrl -Response $response -Language @('E')) -Expected 'https://b.jw-cdn.org/test-en.jwpub' -Message 'Pacote inglês incorreto.'
Assert-True -Value (Test-ResolvedMeetingIdentity -Meeting ([pscustomobject]@{ year = 2026; week = 25; language = 'en' }) -Year 2026 -Week 25 -Language 'en') -Message 'Identidade inglesa válida rejeitada.'
Assert-True -Value (-not (Test-ResolvedMeetingIdentity -Meeting ([pscustomobject]@{ year = 2026; week = 25; language = 'pt' }) -Year 2026 -Week 25 -Language 'en')) -Message 'Fallback cruzado de idioma foi aceito.'
Assert-True -Value ((Get-MeetingLanguageEvidence -Meeting ([pscustomobject]@{ year = 2026; week = 25 }) -Path 'https://wol.jw.org/en/wol/meetings/r1/lp-e/2026/25') -eq 'en') -Message 'Idioma não foi identificado pela URL canônica.'
Assert-True -Value ((Get-MeetingLanguageEvidence -Meeting ([pscustomobject]@{ year = 2026; week = 25 }) -Path 'https://wol.jw.org/pt/wol/meetings/r5/lp-t/2026/25') -eq 'pt') -Message 'Idioma não foi identificado pela rota antiga.'
Assert-True -Value (-not (Test-ResolvedMeetingIdentity -Meeting ([pscustomobject]@{ year = 2026; week = 25 }) -Year 2026 -Week 25 -Language 'en')) -Message 'Reunião sem evidência de idioma foi aceita.'

$attributes = 'class="hero" SRC="/pt/wol/mp/r5/lp-t/w26/2026/313" data-img-large-src="/pt/wol/mp/r5/lp-t/w26/2026/313-large"'
Assert-Equal -Actual (Get-SourceHtmlAttribute -Attributes $attributes -Names @('data-img-large-src', 'src')) -Expected '/pt/wol/mp/r5/lp-t/w26/2026/313-large' -Message 'Atributo HTML não foi normalizado.'
$variants = @(Get-SourceSetCandidates -Value 'small.jpg 480w, large.jpg 1200w')
Assert-Equal -Actual $variants[0].url -Expected 'large.jpg' -Message 'A variante de maior resolução não foi priorizada.'
Assert-True -Value (Test-SourceUrlAllowed -Url 'https://wol.jw.org/en/wol/meetings/r1/lp-e/2026/25' -Source 'wol') -Message 'Host oficial WOL foi rejeitado.'
Assert-True -Value (-not (Test-SourceUrlAllowed -Url 'http://wol.jw.org/en/wol/meetings/r1/lp-e/2026/25' -Source 'wol')) -Message 'Rota HTTP insegura foi aceita.'

$audioResponse = [pscustomobject]@{ files = [pscustomobject]@{ E = [pscustomobject]@{ MP3 = @([pscustomobject]@{ label = 'high'; file = [pscustomobject]@{ url = 'https://b.jw-cdn.org/song.mp3' } }) } } }
Assert-Equal -Actual (@(Get-JwMediaCandidates -Response $audioResponse -Language @('E') -MediaType 'audio').Count) -Expected 1 -Message 'Variante de áudio não foi reconhecida.'

Write-Host 'Source registry tests passed.'
