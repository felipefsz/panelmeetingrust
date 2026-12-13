$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$temporaryRoot = Join-Path ([IO.Path]::GetTempPath()) ("painel-obs-wol-catalog-" + [guid]::NewGuid().ToString('N'))
$script:CacheSharedRoot = Join-Path $temporaryRoot 'cache/shared'
$script:LanguageConfig = (Get-Content -LiteralPath (Join-Path $root 'config/source-languages.json') -Raw -Encoding UTF8) | ConvertFrom-Json
$script:SourceProfile = $script:LanguageConfig.profiles.pt
$script:ActiveSourceLanguage = 'pt'
$script:State = [pscustomobject]@{
    settings = [pscustomobject]@{
        sourceLanguage = 'pt'
        sourceOptions = [pscustomobject]@{ wolCatalogMode = 'suggest'; wolCatalogRefreshDays = 7 }
    }
    sourceDiagnostics = @()
}

function Test-Property {
    param([object]$Object, [string]$Name)
    return $null -ne $Object -and $null -ne $Object.PSObject.Properties[$Name]
}

. (Join-Path $root 'src/server/SourceRegistry.ps1')
. (Join-Path $root 'src/server/WolCatalog.ps1')

function Assert-True {
    param([bool]$Value, [string]$Message)
    if (-not $Value) { throw $Message }
}

function Assert-Equal {
    param([object]$Actual, [object]$Expected, [string]$Message)
    if ($Actual -ne $Expected) { throw "$Message Expected: $Expected; received: $Actual." }
}

try {
    $currentFixture = @'
<table><tr><th>Mnemonic</th><th>Short Title</th><th>Full Title</th><th>Format</th></tr>
<tr><td>w</td><td>The Watchtower</td><td>The Watchtower Announcing Jehovah's Kingdom</td><td>Monthly</td></tr>
<tr><td>lfb</td><td>Enjoy Life Forever!</td><td>Enjoy Life Forever! An Interactive Bible Course</td><td>Book</td></tr></table>
'@
    $historicalFixture = @'
<table><tr><th>Mnemonic</th><th>Short Title</th><th>Full Title</th><th>Format</th></tr>
<tr><td>w</td><td>The Watchtower (historic)</td><td>The Watchtower</td><td>Magazine</td></tr>
<tr><td>it-1</td><td>Insight, Volume 1</td><td>Insight on the Scriptures, Volume 1</td><td>Book</td></tr></table>
'@

    $current = @(ConvertFrom-WolCatalogHtml -Html $currentFixture -Scope current -Language pt -SourceUrl 'https://wol.jw.org/pt/wol/d/r5/lp-t/1200270068')
    $historical = @(ConvertFrom-WolCatalogHtml -Html $historicalFixture -Scope historical -Language pt -SourceUrl 'https://wol.jw.org/pt/wol/d/r5/lp-t/1200106368')
    Assert-Equal -Actual $current.Count -Expected 2 -Message 'Current WOL table was not parsed.'
    Assert-Equal -Actual $historical.Count -Expected 2 -Message 'Historical WOL table was not parsed.'
    Assert-True -Value ($current[0].publicationId -match '^current:w:') -Message 'Current publication identity is not scoped.'

    $historicalParagraphFixture = @'
<html lang="pt"><article><p id="p1" class="st"><strong>ABREVIATURAS DOS TÍTULOS DAS PUBLICAÇÕES</strong></p>
<p id="p2" class="sh">ad - Ajuda ao Entendimento da Bíblia - 1982</p>
<p id="p3" class="sh">ca - Calendário das Testemunhas de Jeová</p></article>
<input id="docId" value="1200106368" /></html>
'@
    $historicalParagraphs = @(ConvertFrom-WolCatalogHtml -Html $historicalParagraphFixture -Scope historical -Language pt -SourceUrl 'https://wol.jw.org/pt/wol/d/r5/lp-t/1200106368')
    Assert-Equal -Actual $historicalParagraphs.Count -Expected 2 -Message 'Historical paragraph index was not parsed.'
    Assert-Equal -Actual $historicalParagraphs[0].mnemonic -Expected 'ad' -Message 'Historical paragraph mnemonic was not parsed.'
    Assert-Equal -Actual $historicalParagraphs[0].copyright -Expected '1982' -Message 'Historical publication year was not parsed.'
    Assert-Equal -Actual $historicalParagraphs[0].fullTitle -Expected 'Ajuda ao Entendimento da Bíblia' -Message 'Historical paragraph title was not normalized.'
    Assert-True -Value (Test-WolCatalogDocumentIdentity -Html $historicalParagraphFixture -DocumentId '1200106368' -Language 'pt') -Message 'Valid historical document identity was rejected.'
    Assert-True -Value (-not (Test-WolCatalogDocumentIdentity -Html $historicalParagraphFixture -DocumentId '1200106367' -Language 'pt')) -Message 'Wrong historical document identity was accepted.'

    $ptHistoricalUrls = @(Get-WolCatalogDocumentUrls -Scope historical -Language pt)
    Assert-True -Value (@($ptHistoricalUrls | Where-Object { $_ -match '1200106368' }).Count -gt 0) -Message 'Portuguese historical abbreviation route is missing.'
    Assert-True -Value (@($ptHistoricalUrls | Where-Object { $_ -match 'finder\?wtlocale=T.*1200106368' }).Count -gt 0) -Message 'Portuguese Finder fallback route is missing.'
    $enHistoricalCandidates = @(Get-WolCatalogDocumentCandidates -Scope historical -Language en)
    Assert-True -Value (@($enHistoricalCandidates | Where-Object { $_.role -eq 'abbreviations' -and $_.documentId -eq '1200270068' -and $_.priority -gt 0 }).Count -gt 0) -Message 'English historical fallback to the current index is missing.'
    Assert-True -Value (@($enHistoricalCandidates | Where-Object { $_.role -eq 'guide' -and $_.documentId -eq '1200270070' }).Count -gt 0) -Message 'English guide route is missing.'

    $catalog = [pscustomobject]@{
        schemaVersion = 1; language = 'pt'; resolverVersion = $script:JwSourceRegistry.resolverVersion
        fetchedAt = (Get-Date).ToString('o'); lastSuccess = (Get-Date).ToString('o'); lastError = ''
        indexes = [pscustomobject]@{ current = [pscustomobject]@{}; historical = [pscustomobject]@{} }
        publications = @($current + $historical); diagnostics = @(); checksum = 'fixture'
    }
    [void](Write-WolCatalog -Catalog $catalog)
    $loaded = Read-WolCatalog -Language pt
    Assert-Equal -Actual @($loaded.publications).Count -Expected 4 -Message 'Catalog cache was not preserved.'
    Assert-True -Value (Test-WolCatalogFresh -Catalog $loaded -RefreshDays 7) -Message 'Fresh catalog was marked stale.'

    $watchtower = Parse-WolReference -Value 'w25.02' -Catalog $loaded -Language pt
    Assert-True -Value $watchtower.recognized -Message 'Current mnemonic was not recognized.'
    Assert-Equal -Actual $watchtower.year -Expected 2025 -Message 'Issue year was not parsed.'
    Assert-Equal -Actual $watchtower.month -Expected 2 -Message 'Issue month was not parsed.'
    Assert-Equal -Actual $watchtower.publicationId.Split(':')[0] -Expected 'current' -Message 'Current catalog must win a mnemonic collision.'

    $insight = Parse-WolReference -Value 'it-1 450' -Catalog $loaded -Language pt
    Assert-True -Value $insight.recognized -Message 'Historic mnemonic was not recognized.'
    Assert-Equal -Actual $insight.kind -Expected 'page' -Message 'Page location was not parsed.'
    Assert-Equal -Actual (Parse-WolReference -Value 'hdu artigo 25' -Catalog $loaded -Language pt).kind -Expected 'article' -Message 'Article location was not parsed.'
    Assert-Equal -Actual (Parse-WolReference -Value 're 307-308' -Catalog $loaded -Language pt).kind -Expected 'page-range' -Message 'Page range was not parsed.'

    $media = Parse-WolMediaReference -Value 'webpubvid://?pub=sjjm&track=31&langwritten=T&style=mp4' -Language pt
    Assert-Equal -Actual $media.kind -Expected 'video' -Message 'webpubvid URI was not parsed.'
    Assert-Equal -Actual $media.mediaPubCode -Expected 'sjjm' -Message 'Media publication code was not parsed.'
    Assert-Equal -Actual $media.track -Expected '31' -Message 'Media track was not parsed.'
    Assert-Equal -Actual (Parse-WolMediaReference -Value 'https://wol.jw.org/pt/wol/d/r5/lp-t/2026001' -Language pt).documentId -Expected '2026001' -Message 'WOL document URL was not parsed.'

    $meeting = [pscustomobject]@{
        language = 'pt'
        program = @([pscustomobject]@{
            id = 'part-8'; title = 'Original title'; resourceUrl = 'https://wol.jw.org/pt/wol/d/r5/lp-t/2026001'
            study = [pscustomobject]@{ book = 'The Watchtower'; chapter = '25'; title = 'Original title'; sourceUrl = 'https://wol.jw.org/pt/wol/d/r5/lp-t/2026001'; materials = @([pscustomobject]@{ title = 'Chapter 25'; sourceUrl = 'https://wol.jw.org/pt/wol/d/r5/lp-t/2026001' }) }
        })
    }
    $completed = Complete-MeetingWithWolCatalog -Meeting $meeting
    Assert-Equal -Actual $completed.program[0].title -Expected 'Original title' -Message 'Catalog overwrote weekly title.'
    Assert-True -Value ($null -ne $completed.wolCatalog) -Message 'Meeting was not tagged with catalog metadata.'
    Assert-Equal -Actual $completed.program[0].study.materials[0].qrUrl -Expected 'https://wol.jw.org/pt/wol/d/r5/lp-t/2026001' -Message 'Material QR URL was not retained.'

    $previousSuccess = $loaded.lastSuccess
    function Get-RemoteText { param([object]$Uri, [string]$Source, [int]$TimeoutSeconds) throw 'Fixture network failure.' }
    $preserved = Refresh-WolCatalog -Language pt
    Assert-Equal -Actual @($preserved.publications).Count -Expected 4 -Message 'Failed refresh removed the valid catalog.'
    Assert-Equal -Actual $preserved.lastSuccess -Expected $previousSuccess -Message 'Failed refresh changed the last valid catalog timestamp.'

    $script:State.settings.sourceOptions.wolCatalogMode = 'off'
    $disabledMeeting = [pscustomobject]@{ language = 'pt'; program = @() }
    Assert-True -Value ($null -eq (Complete-MeetingWithWolCatalog -Meeting $disabledMeeting).PSObject.Properties['wolCatalog']) -Message 'Disabled catalog still enriched a meeting.'
    Assert-True -Value ($null -eq (Read-WolCatalog -Language en)) -Message 'A Portuguese catalog crossed into English.'
    Write-Host 'WOL catalog tests passed.'
}
finally {
    Remove-Item -LiteralPath $temporaryRoot -Recurse -Force -ErrorAction SilentlyContinue
}
