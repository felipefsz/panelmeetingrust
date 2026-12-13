$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'import-server-functions.ps1')
Import-ServerFunction -Name 'ConvertTo-MeetingSongCatalog', 'Select-JwMediaVariant', 'Get-ObjectPropertyValue', 'Test-Property'

function New-Variant([int]$Track, [string]$Title, [string]$Label = '720p', [double]$Duration = 120) {
    [pscustomobject]@{ track = $Track; title = $Title; label = $Label; duration = $Duration }
}
function New-Response([object[]]$Variants) {
    [pscustomobject]@{ files = [pscustomobject]@{ T = [pscustomobject]@{ MP4 = $Variants } } }
}
function Assert-True([bool]$Condition, [string]$Message) { if (-not $Condition) { throw "FAIL: $Message" } }

# 1. Songbook grows past the old 163 limit; accessibility renditions on higher
#    tracks reuse the original numbered titles and must stay out.
$variants = @()
foreach ($n in 1..165) {
    $variants += New-Variant $n "$n. Cântico $n" '1080p'
    $variants += New-Variant $n "$n. Cântico $n" '720p'
}
foreach ($n in 1..5) { $variants += New-Variant (300 + $n) "$n. Cântico $n (descrição)" '720p' }
$catalog = @(ConvertTo-MeetingSongCatalog -Response (New-Response $variants) -Languages @('T') -Quality '1080p')
Assert-True ($catalog.Count -eq 165) "expected 165 songs, got $($catalog.Count)"
Assert-True ((($catalog | Measure-Object number -Maximum).Maximum) -eq 165) 'songs 164 and 165 must be kept'
Assert-True (@($catalog | Where-Object { $_.number -ge 300 }).Count -eq 0) 'alternate renditions must be excluded'

# 2. Catalogs whose titles are not numbered keep the contiguous run from track 1.
$plain = @()
foreach ($n in 1..10) { $plain += New-Variant $n "Song title $n" }
$plain += New-Variant 400 'Alternate rendition'
$catalog = @(ConvertTo-MeetingSongCatalog -Response (New-Response $plain) -Languages @('T'))
Assert-True ($catalog.Count -eq 10) "unnumbered catalog: expected 10 songs, got $($catalog.Count)"

# 3. Empty or unknown language responses yield an empty catalog instead of failing.
Assert-True (@(ConvertTo-MeetingSongCatalog -Response (New-Response @()) -Languages @('T')).Count -eq 0) 'empty response'
Assert-True (@(ConvertTo-MeetingSongCatalog -Response (New-Response $variants) -Languages @('X')).Count -eq 0) 'unknown language'

Write-Host 'Song catalog checks passed.'
