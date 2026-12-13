$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'import-server-functions.ps1')
Import-ServerFunction -Name 'Get-MeetingTimelineSchedule', 'Get-TimelineDurationSeconds', 'Get-TimelineOrderValue', 'Get-TimelineSongDuration',
    'Get-ObjectPropertyValue', 'Test-Property', 'Get-SourceCommentsSeconds', 'Get-SourceSemanticPatterns', 'ConvertTo-PlainText'

function Assert-True([bool]$Condition, [string]$Message) { if (-not $Condition) { throw "FAIL: $Message" } }

$config = Get-Content -LiteralPath (Join-Path (Split-Path -Parent $PSScriptRoot) 'config/source-languages.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$script:Profile = $config.profiles.pt
function global:Get-SourceProfile { $script:Profile }
function global:Get-LocalSongCatalog { @() }
function global:Get-SourceLabel { param($Name, $Fallback) $Fallback }

function New-Part($Id, $Minutes) { [pscustomobject]@{ id = $Id; title = $Id; duration = "$Minutes min" } }
function New-Song($Number, $Occurrence, $Duration = 180) { [pscustomobject]@{ number = $Number; occurrence = $Occurrence; duration = $Duration; title = "Cântico $Number" } }
function Get-Ids($Schedule) { @($Schedule | ForEach-Object { $_.id }) -join ' > ' }

# 1. Weekend: opening comments follow the opening song and precede the public talk.
$script:State = [pscustomobject]@{
    settings = [pscustomobject]@{ timelineOpeningSeconds = 300 }
    meeting = [pscustomobject]@{
        type = 'weekend'
        program = @((New-Part 'talk' 30), (New-Part 'study' 60))
        openingSong = New-Song 158 0
        songs = @((New-Song 62 1), (New-Song 159 2))
        openingCommentsSeconds = 90
    }
}
$weekend = @(Get-MeetingTimelineSchedule)
$order = Get-Ids $weekend
Assert-True ($order -eq 'official-song:0:158 > opening-comments > talk > official-song:1:62 > study > official-song:2:159') "weekend order was: $order"
Assert-True (($weekend | Where-Object { $_.id -eq 'opening-comments' }).durationSeconds -eq 90) 'weekend official opening duration must win'
$script:State.meeting.openingCommentsSeconds = 0
$weekend = @(Get-MeetingTimelineSchedule)
Assert-True (($weekend | Where-Object { $_.id -eq 'opening-comments' }).durationSeconds -eq 300) 'weekend setting is the fallback'
Assert-True (($weekend | Where-Object { $_.id -eq 'talk' }).durationSeconds -eq 1800) 'public talk lasts 30 minutes'

# 2. Midweek: opening comments take their length from the official page, else from the setting.
$script:State.meeting = [pscustomobject]@{
    type = 'midweek'; program = @((New-Part 'part-1' 10), (New-Part 'part-2' 10))
    songs = @((New-Song 15 1), (New-Song 20 2)); openingCommentsSeconds = 60
}
$mid = @(Get-MeetingTimelineSchedule)
Assert-True (($mid | Where-Object { $_.id -eq 'opening-comments' }).durationSeconds -eq 60) 'official 1 min must win'
$script:State.meeting.openingCommentsSeconds = 0
$mid = @(Get-MeetingTimelineSchedule)
Assert-True (($mid | Where-Object { $_.id -eq 'opening-comments' }).durationSeconds -eq 300) 'setting is the fallback'

# 3. Parsing the official line.
$one = '<h3>Cântico 15 e oração | Comentários iniciais (1 min.)</h3>'
$three = '<p><strong>Cântico 15 e oração | Comentários iniciais (3 min. ou menos)</strong></p>'
Assert-True ((Get-SourceCommentsSeconds -Html $one) -eq 60) '1 min'
Assert-True ((Get-SourceCommentsSeconds -Html $three) -eq 180) '3 min or less'
Assert-True ((Get-SourceCommentsSeconds -Html '<p>Sem programa</p>') -eq 0) 'absent line'

Write-Host 'Timeline schedule checks passed.'
