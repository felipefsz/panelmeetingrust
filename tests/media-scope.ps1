$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'import-server-functions.ps1')
Import-ServerFunction -Name 'Get-MeetingScopeKey', 'Test-MediaItemInActiveWeek', 'Remove-ExpiredScopedMedia', 'Get-ObjectPropertyValue', 'Test-Property'

function Assert-True([bool]$Condition, [string]$Message) { if (-not $Condition) { throw "FAIL: $Message" } }
function global:Get-MeetingType { param($Meeting) if ($Meeting.type) { [string]$Meeting.type } else { 'midweek' } }
$script:RemovedFiles = [System.Collections.Generic.List[string]]::new()
function global:Remove-MediaItemFile { param($Item) [void]$script:RemovedFiles.Add([string]$Item.id); return $true }

function New-Item($Id, $Scope, $Type) { [pscustomobject]@{ id = $Id; scope = $Scope; meetingType = $Type; source = 'playlist' } }
$script:State = [pscustomobject]@{
    revision = 1
    meeting = [pscustomobject]@{ year = 2026; week = 50; type = 'midweek' }
    mediaItems = @((New-Item 'same' '2026-50' 'midweek'), (New-Item 'other-week' '2026-49' 'midweek'),
        (New-Item 'other-type' '2026-50' 'weekend'), (New-Item 'legacy' '' ''), (New-Item 'old' '2026-37' 'weekend'))
}

# 1. Visibility: only the week and meeting type where the item was added (legacy items stay visible).
Assert-True ((Get-MeetingScopeKey) -eq '2026-50') 'scope key is zero padded'
$visible = @($script:State.mediaItems | Where-Object { Test-MediaItemInActiveWeek $_ } | ForEach-Object { $_.id })
Assert-True (($visible -join ',') -eq 'same,legacy') "visible items: $($visible -join ',')"

# 2. Switching to the weekend of the same week shows the weekend items instead.
$script:State.meeting.type = 'weekend'
$visible = @($script:State.mediaItems | Where-Object { Test-MediaItemInActiveWeek $_ } | ForEach-Object { $_.id })
Assert-True (($visible -join ',') -eq 'other-type,legacy') "weekend items: $($visible -join ',')"
$script:State.meeting.type = 'midweek'

# 3. Expiry follows the week cache: items of dropped weeks are removed, the rest is kept.
$kept = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
[void]$kept.Add('week-2026-50'); [void]$kept.Add('week-2026-49')
Remove-ExpiredScopedMedia -KeptWeeks $kept
$left = @($script:State.mediaItems | ForEach-Object { $_.id })
Assert-True (($left -join ',') -eq 'same,other-week,other-type,legacy') "after expiry: $($left -join ',')"
Assert-True (($script:RemovedFiles -join ',') -eq 'old') 'files of expired items are deleted'
Assert-True ($script:State.revision -eq 2) 'state revision bumps so clients refresh'

Write-Host 'Media scope checks passed.'
