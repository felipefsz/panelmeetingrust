$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'import-server-functions.ps1')
Import-ServerFunction -Name 'Get-PublicationInfo', 'Get-WorkbookIssueMonth', 'Get-MeetingWeekMidpoint', 'Test-Property', 'Get-SourceMonthNumber', 'Get-SourcePeriodText'

function Assert-True([bool]$Condition, [string]$Message) { if (-not $Condition) { throw "FAIL: $Message" } }

$config = Get-Content -LiteralPath (Join-Path (Split-Path -Parent $PSScriptRoot) 'config/source-languages.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$script:Profile = $config.profiles.pt
function global:Get-SourceProfile { $script:Profile }
function global:Get-SourceWorkbookPaths { @('apostila-vida-e-ministerio-cristao') }
function global:Get-SourceLabel { param($Name, $Fallback) $Fallback }
function global:Get-JwAbsoluteUrl { param($Source, $Path) "https://example.test/$Path" }
function global:Get-PublicationTheme { param($CoverPath, $Issue) $null }
# Only the real bimonthly issues exist on the official server.
function global:Save-PublicationCover { param($Issue, $PubCode = 'mwb') if ($Issue -in @('202609', '202611')) { "/cache/shared/covers/cover-pt-$Issue-jwpub.jpg" } else { $null } }
$script:SourceProfile = $script:Profile

# Week 50 of 2026 is Dec 7-13: with no workbook link the issue must still be 202611.
$info = Get-PublicationInfo -ListingHtml '<html></html>' -Year 2026 -Week 50
Assert-True ($info.issue -eq '202611') "December week must map to issue 202611, got $($info.issue)"
Assert-True ($info.coverPath -eq '/cache/shared/covers/cover-pt-202611-jwpub.jpg') 'December week must find the cover'
Assert-True ($info.period -eq 'Novembro–dezembro 2026') "period text, got $($info.period)"

# November (odd month) and October (even month, second half of Sep-Oct) keep working.
Assert-True ((Get-PublicationInfo -ListingHtml '' -Year 2026 -Week 48).issue -eq '202611') 'week 48 -> 202611'
Assert-True ((Get-PublicationInfo -ListingHtml '' -Year 2026 -Week 43).issue -eq '202609') 'week 43 (October) -> 202609'

# A workbook link in the listing wins over the date fallback.
$html = '<a href="/pt/biblioteca/apostila-vida-e-ministerio-cristao/setembro-outubro-2026/">x</a>'
Assert-True ((Get-PublicationInfo -ListingHtml $html -Year 2026 -Week 50).issue -eq '202609') 'listing link must win'

# The reference date comes from the meeting week, not from today.
Assert-True ((Get-MeetingWeekMidpoint -Year 2026 -Week 50).ToString('yyyy-MM-dd') -eq '2026-12-09') 'week 50 midpoint'
Assert-True ((Get-MeetingWeekMidpoint -Year 2027 -Week 1).ToString('yyyy-MM-dd') -eq '2027-01-06') 'week 1 of 2027 midpoint'

Write-Host 'Publication issue checks passed.'
