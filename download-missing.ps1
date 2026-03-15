# download-missing.ps1
# Run from: C:\Users\VP\OneDrive\Desktop\discoverproject\
# Downloads the remaining missing assets

$base    = "https://www.discover.com"
$outRoot = ".\frontend"

$headers = @{
    "User-Agent"      = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    "Referer"         = "https://www.discover.com/"
    "Accept"          = "*/*"
    "Accept-Language" = "en-US,en;q=0.9"
}

$assets = @(
    # Fonts
    "/etc.clientlibs/dfs-core/clientlibs/clientlib-core/resources/font/discoversans/woff2/DiscoverSans-Semibold.woff2"
    "/etc.clientlibs/dfs-core/clientlibs/clientlib-core/resources/font/discoversans/woff2/DiscoverSans-Bold.woff2"
    "/etc.clientlibs/dfs-core/clientlibs/clientlib-core/resources/font/discoversans/woff2/DiscoverSans-Medium.woff2"
    "/etc.clientlibs/dfs-core/clientlibs/clientlib-core/resources/font/discoversans/woff/DiscoverSans-Semibold.woff"
    "/etc.clientlibs/dfs-core/clientlibs/clientlib-core/resources/font/discoversans/woff/DiscoverSans-Bold.woff"
    "/etc.clientlibs/dfs-core/clientlibs/clientlib-core/resources/font/discoversans/woff/DiscoverSans-Medium.woff"
    "/etc.clientlibs/dfs-core/clientlibs/clientlib-core/resources/font/dnicons/ttf/dnicons.ttf"
    "/etc.clientlibs/dfs-core/clientlibs/clientlib-core/resources/font/dnicons/woff/dnicons.woff"
    "/etc.clientlibs/dfs-core/clientlibs/clientlib-core/resources/font/sans-pro/WOFF2/TTF/SourceSans3-It.ttf.woff2"
    "/etc.clientlibs/dfs-core/clientlibs/clientlib-core/resources/font/sans-pro/WOFF/OTF/SourceSans3-It.otf.woff"
    # Sprite/icon images
    "/etc.clientlibs/dfs-cards-portfolio/clientlibs/clientlib-dependency/resources/images/down.png"
    "/etc.clientlibs/dfs-cards-portfolio/clientlibs/clientlib-dependency/resources/images/sprite.png"
    "/etc.clientlibs/dfs-cards-portfolio/clientlibs/clientlib-dependency/resources/images/utility-icons.png"
    # Tile image with space in name
    "/content/dam/discover/en_us/gateway/tiles/B C (460x196)_PreQual.jpg"
    # Article images
    "/content/dam/discover/en_us/gateway/articles/images/article_feature_card_460x340.webp"
    "/content/dam/discover/en_us/gateway/articles/images/article_deposits_229x130.webp"
    "/content/dam/discover/en_us/gateway/articles/images/article_dpl_229x130.webp"
    "/content/dam/discover/en_us/gateway/articles/images/article_card1_229x130.webp"
    "/content/dam/discover/en_us/gateway/articles/images/article_card2_229x130.webp"
)

$ok   = 0
$fail = 0

foreach ($path in $assets) {
    $url       = $base + $path.Replace(" ", "%20")
    $cleanPath = ($path -split '\?')[0]
    $localPath = Join-Path $outRoot $cleanPath.TrimStart('/')
    $localDir  = Split-Path $localPath -Parent

    if (-not (Test-Path $localDir)) {
        New-Item -ItemType Directory -Path $localDir -Force | Out-Null
    }

    try {
        Invoke-WebRequest -Uri $url -Headers $headers -OutFile $localPath -UseBasicParsing -TimeoutSec 30
        Write-Host "  OK  $path" -ForegroundColor Green
        $ok++
    } catch {
        Write-Host "FAIL  $path" -ForegroundColor Red
        $fail++
    }
}

Write-Host ""
Write-Host "Done. $ok downloaded, $fail failed." -ForegroundColor Cyan
