$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'import-server-functions.ps1')
Import-ServerFunction -Name 'Repair-SharedCoverCache', 'Normalize-MeetingCachePaths', 'Test-FilePayload', 'Get-FileSignatureKind', 'Get-AssetKindFromExtension',
    'Get-CacheUrl', 'Get-LocalCachePathFromUrl', 'Get-NormalizedCacheUrl', 'Test-Property'

function Assert-True([bool]$Condition, [string]$Message) { if (-not $Condition) { throw "FAIL: $Message" } }

$temp = Join-Path ([IO.Path]::GetTempPath()) ("painel-cover-" + [guid]::NewGuid().ToString('N'))
$script:CacheRoot = $temp
$script:CacheSharedRoot = Join-Path $temp 'shared'
$script:CacheSharedCoversRoot = Join-Path $script:CacheSharedRoot 'covers'
$script:CacheWeeksRoot = Join-Path $temp 'weeks'
New-Item -ItemType Directory -Force -Path $script:CacheSharedCoversRoot, $script:CacheWeeksRoot | Out-Null
try {
    $jpeg = [byte[]](0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xFF, 0xD9)
    [IO.File]::WriteAllBytes((Join-Path $script:CacheSharedCoversRoot 'cover-pt-202611-jwpub.jpg'), $jpeg)
    [IO.File]::WriteAllBytes((Join-Path $script:CacheSharedCoversRoot 'cover-pt-202609-jwpub.jpg'), [byte[]]@())
    [IO.File]::WriteAllText((Join-Path $script:CacheSharedCoversRoot 'cover-en-202611-jwpub.jpg'), '<html>503 Service Unavailable</html>')
    [IO.File]::WriteAllText((Join-Path $script:CacheSharedCoversRoot 'notes.txt'), 'not a generated cover, must stay')

    # 1. The sweep removes empty/non-image covers and leaves valid ones and unrelated files alone.
    $removed = Repair-SharedCoverCache
    Assert-True ($removed -eq 2) "expected 2 invalid covers removed, got $removed"
    Assert-True (Test-Path (Join-Path $script:CacheSharedCoversRoot 'cover-pt-202611-jwpub.jpg')) 'valid cover must stay'
    Assert-True (-not (Test-Path (Join-Path $script:CacheSharedCoversRoot 'cover-pt-202609-jwpub.jpg'))) 'empty cover must go'
    Assert-True (-not (Test-Path (Join-Path $script:CacheSharedCoversRoot 'cover-en-202611-jwpub.jpg'))) 'HTML error page must go'
    Assert-True (Test-Path (Join-Path $script:CacheSharedCoversRoot 'notes.txt')) 'unrelated files must stay'

    # 2. A cover pointing at a missing file falls back to the Watchtower article image.
    $articleDir = Join-Path $script:CacheWeeksRoot 'week-2026-44/pt/weekend'
    New-Item -ItemType Directory -Force -Path $articleDir | Out-Null
    [IO.File]::WriteAllBytes((Join-Path $articleDir 'official-watchtower-article-image-1.jpg'), $jpeg)
    $article = '/cache/weeks/week-2026-44/pt/weekend/official-watchtower-article-image-1.jpg'
    $missing = '/cache/shared/covers/cover-pt-w-202608-jwpub.jpg'
    $meeting = [pscustomobject]@{
        publication = [pscustomobject]@{ coverPath = $missing }
        watchtower = [pscustomobject]@{ coverPath = $missing; imagePath = $article }
        mediaLibrary = @([pscustomobject]@{ id = 'cover'; url = $missing; poster = $missing })
    }
    Normalize-MeetingCachePaths -Meeting $meeting
    Assert-True ($meeting.publication.coverPath -eq $article) "publication cover should fall back (got '$($meeting.publication.coverPath)')"
    Assert-True ($meeting.watchtower.coverPath -eq $article) 'watchtower cover should follow'
    Assert-True ($meeting.mediaLibrary[0].url -eq $article -and $meeting.mediaLibrary[0].poster -eq $article) 'media library entries should follow'

    # 3. With no fallback at all the cover is cleared, never left pointing at a missing file.
    $bare = [pscustomobject]@{ publication = [pscustomobject]@{ coverPath = '/cache/shared/covers/cover-pt-202701-jwpub.jpg' } }
    Normalize-MeetingCachePaths -Meeting $bare
    Assert-True ([string]::IsNullOrEmpty([string]$bare.publication.coverPath)) 'unrecoverable cover must be cleared'

    # 4. A valid cover is left untouched.
    $good = [pscustomobject]@{ publication = [pscustomobject]@{ coverPath = '/cache/shared/covers/cover-pt-202611-jwpub.jpg' } }
    Normalize-MeetingCachePaths -Meeting $good
    Assert-True ($good.publication.coverPath -eq '/cache/shared/covers/cover-pt-202611-jwpub.jpg') 'valid cover must be preserved'
}
finally { Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue }
Write-Host 'Cover cache checks passed.'
