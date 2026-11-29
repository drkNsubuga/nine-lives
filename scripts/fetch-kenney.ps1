# Downloads a Kenney pack (CC0) through the site's own free download button flow into .assets-cache/
# Usage: pwsh scripts/fetch-kenney.ps1 car-kit city-kit-roads
param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Slugs)
New-Item -ItemType Directory -Force .assets-cache | Out-Null
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
foreach ($slug in $Slugs) {
  $page = "https://kenney.nl/assets/$slug"
  $null = Invoke-WebRequest -Uri $page -UseBasicParsing -SessionVariable s -UserAgent $ua
  $hex = ([System.Text.Encoding]::UTF8.GetBytes("assets/$slug") | ForEach-Object { $_.ToString('x2') }) -join ''
  $h = @{ Referer = $page; Accept = 'application/json'; 'X-Requested-With' = 'XMLHttpRequest' }
  try {
    $j = Invoke-RestMethod -Uri "https://kenney.nl/download-link/$hex" -WebSession $s -Headers $h -UserAgent $ua
  } catch { Write-Output "${slug}: link request failed: $($_.Exception.Message)"; continue }
  if (-not $j.url) { Write-Output "${slug}: no url ($($j | ConvertTo-Json -Compress))"; continue }
  $out = ".assets-cache/$slug.zip"
  Invoke-WebRequest -Uri $j.url -OutFile $out -UseBasicParsing -UserAgent $ua
  Write-Output ("{0}: {1:N0} bytes" -f $slug, (Get-Item $out).Length)
}
