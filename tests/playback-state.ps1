$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '../src/server/Media.ps1')
function Save-State { param($Action) $script:saveCount++ }
function Assert-True($Condition, $Message) { if (-not $Condition) { throw $Message } }
$script:saveCount = 0
$script:State = [pscustomobject]@{
    revision = 1
    overlay = [pscustomobject]@{ video = [pscustomobject]@{
        url='/cache/test.webm'; sessionId='current'; commandRevision=3; mediaType='video'
        currentTime=40; duration=120; status='playing'; observedStatus='playing'
        playing=$true; desiredPlaying=$true; error=''; showTitle=$false
    }}
}
foreach ($action in @('stop','pause','resume','seek','volume','setTitle','ended','error','sync')) {
    Invoke-VideoCommand ([pscustomobject]@{ action=$action; sessionId='retired'; commandRevision=3; position=0; currentTime=0 })
    Assert-True ($script:State.overlay.video.currentTime -eq 40 -and $script:State.overlay.video.playing) "Stale command applied: $action"
}
Assert-True ($script:saveCount -eq 0) 'Stale commands triggered persistence.'
Invoke-VideoCommand ([pscustomobject]@{ action='sync'; sessionId='current'; commandRevision=2; currentTime=0; duration=120; status='paused' })
Assert-True ($script:State.overlay.video.currentTime -eq 40) 'Old command revision changed the position.'
Invoke-VideoCommand ([pscustomobject]@{ action='sync'; sessionId='current'; commandRevision=3; currentTime=41; duration=120; status='awaiting-autoplay' })
Assert-True ($script:State.overlay.video.playing -and $script:State.overlay.video.observedStatus -eq 'awaiting-autoplay') 'Autoplay block changed desired playback.'
$script:State | Add-Member -NotePropertyName meeting -NotePropertyValue ([pscustomobject]@{
    mediaLibrary = @([pscustomobject]@{ id = 'official-song:1:1'; sourceId = 'song:1:1'; type = 'video'; url = '/cache/test.webm'; poster = '' })
}) -Force
$script:State.overlay | Add-Member -NotePropertyName visible -NotePropertyValue $false -Force
$script:State.overlay | Add-Member -NotePropertyName mode -NotePropertyValue 'cover' -Force
$script:State.overlay | Add-Member -NotePropertyName activeSpeakerIndices -NotePropertyValue @() -Force
function Test-MediaUrl { param([string]$Url) return $true }
function Get-ObjectPropertyValue {
    param([object]$Object, [string[]]$Names)
    foreach ($name in $Names) {
        if ($Object -and $Object.PSObject.Properties[$name]) { return $Object.$name }
    }
    return $null
}
Invoke-VideoCommand ([pscustomobject]@{ action = 'play'; id = 'official-song:1:1'; type = 'video' })
Assert-True ($script:State.overlay.video.sourceId -eq 'official-song:1:1' -and $script:State.overlay.video.mediaType -eq 'video') 'Official media without optional title fields could not be announced.'
$script:State.overlay.video.mediaType = 'image'
Invoke-VideoCommand ([pscustomobject]@{ action='error'; sessionId='current'; commandRevision=3 })
Assert-True ($script:State.overlay.video.error -eq '') 'Video error corrupted an image session.'
Write-Output 'PASS: stale session/revision guards, image telemetry isolation and autoplay state'
$oldPath = '/cache/weeks/week-2026-37/pt/weekend/old.jpg'
$newPath = '/cache/weeks/week-2026-37/pt/weekend/recovered.jpg'
$meeting = [pscustomobject]@{
    program = @([pscustomobject]@{
        imagePath = $oldPath
        study = [pscustomobject]@{
            imagePath = $oldPath
            materials = @([pscustomobject]@{ images = @([pscustomobject]@{ path=$oldPath; canonicalUrl='https://wol.jw.org/official-image' }) })
        }
    })
    watchtower = [pscustomobject]@{ media=@([pscustomobject]@{url=$oldPath}); sourceUrl='https://wol.jw.org/article' }
    title=$oldPath
    unrelated=[pscustomobject]@{imagePath='/cache/weeks/week-2026-37/en/weekend/old.jpg'}
}
Update-MeetingCachedMediaReferences -Node $meeting -Replacements @{ $oldPath=$newPath }
Assert-True ($meeting.program[0].imagePath -eq $newPath) 'Program retained a missing image.'
Assert-True ($meeting.program[0].study.materials[0].images[0].path -eq $newPath) 'Material retained a missing image.'
Assert-True ($meeting.watchtower.media[0].url -eq $newPath) 'Watchtower retained a missing image.'
Assert-True ($meeting.title -eq $oldPath -and $meeting.unrelated.imagePath -match '/en/') 'Recovery altered unrelated content.'
Assert-True ($meeting.program[0].study.materials[0].images[0].canonicalUrl -eq 'https://wol.jw.org/official-image') 'Recovery changed source identity.'
Write-Output 'PASS: recovered image references reach program, study and article without changing identity'
