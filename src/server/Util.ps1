# Small shared helpers.

function Test-Property {
    param(
        [object]$Object,
        [string]$Name
    )

    return $null -ne $Object -and $null -ne $Object.PSObject.Properties[$Name]
}

function ConvertTo-PlainText {
    param([string]$Html)

    if ([string]::IsNullOrWhiteSpace($Html)) {
        return ''
    }

    $text = [regex]::Replace($Html, '(?is)<(script|style)\b[^>]*>.*?</\1>', ' ')
    $text = [regex]::Replace($text, '(?is)<br\s*/?>', ' ')
    $text = [regex]::Replace($text, '(?is)<[^>]+>', ' ')
    $text = [System.Net.WebUtility]::HtmlDecode($text)
    $text = $text -replace '[\s\u00A0]+', ' '
    return $text.Trim()
}

function Get-IsoWeekIdentity {
    param([datetime]$Date = (Get-Date))

    # ISO week-years are defined by the Thursday that falls in each week.
    $dayOfWeek = [int]$Date.DayOfWeek
    if ($dayOfWeek -eq 0) {
        $dayOfWeek = 7
    }
    $thursday = $Date.Date.AddDays(4 - $dayOfWeek)
    $firstThursday = [datetime]::new($thursday.Year, 1, 4)
    $firstDay = [int]$firstThursday.DayOfWeek
    if ($firstDay -eq 0) { $firstDay = 7 }
    $firstThursday = $firstThursday.Date.AddDays(4 - $firstDay)
    $week = 1 + [int][Math]::Floor(($thursday.Date - $firstThursday.Date).TotalDays / 7)

    $meeting = [pscustomobject]@{
        year = $thursday.Year
        week = $week
    }
    return $meeting
}
