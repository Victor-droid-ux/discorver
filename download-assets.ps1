# ─────────────────────────────────────────────────────────────────────────────
# download-assets.ps1
# Run this from your project root: discoverproject/
# It downloads all Discover assets into frontend/ preserving folder structure
# Usage: cd C:\Users\VP\OneDrive\Desktop\discoverproject && .\download-assets.ps1
# ─────────────────────────────────────────────────────────────────────────────

$base    = "https://www.discover.com"
$outRoot = ".\frontend"

$headers = @{
    "User-Agent"      = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    "Referer"         = "https://www.discover.com/"
    "Accept"          = "*/*"
    "Accept-Language" = "en-US,en;q=0.9"
}

$assets = @(
    "/etc.clientlibs/dfs-cards-portfolio/clientlibs/clientlib-base.min.ACSHASHca746905d03333b084bcce376653f09e.css"
    "/etc.clientlibs/dfs-cards-portfolio/clientlibs/clientlib-head.min.ACSHASH1be548e305843e838322c6bce6308816.js"
    "/etc.clientlibs/dfs-cards-portfolio/clientlibs/clientlib-base.min.ACSHASHfb5cf9b33cec2146465ce9a16ff6cd00.js"
    "/etc.clientlibs/dfs-cards-portfolio/clientlibs/clientlib-homepage.min.ACSHASHb2a62f8e3b8e740a46bcee283487e1f2.js"
    "/etc.clientlibs/dfs-cards-portfolio/clientlibs/clientlib-dependency/resources/images/favicon.ico"
    "/content/dam/dfs/credit-cards/static/css/dmp/dmp-homepage.css"
    "/content/dam/discover/en_us/gateway/css/gateway-seo-mrq.min.css"
    "/content/dam/discover/en_us/global/logos/discover-logo.svg"
    "/content/dam/dfs/online-banking/images/fdic-dark-logo.svg"
    "/content/dam/discover/en_us/gateway/tiles/JC_Image_Desktop-opt.webp"
    "/content/dam/discover/en_us/gateway/tiles/Box_B_Brand_Q4.jpg"
    "/content/dam/discover/en_us/gateway/tiles/Q1_2026_BoxC_KnownVersion.jpg"
    "/content/dam/discover/en_us/gateway/tiles/D.com_Placement_D_270x196.png"
    "/content/dam/discover/en_us/gateway/tiles/E_bluecard_contactless_payment_mobile.jpg"
    "/content/dam/discover/en_us/gateway/midnav/Credit-Card-Multiple.png"
    "/content/dam/discover/en_us/gateway/midnav/Bank.png"
    "/content/dam/discover/en_us/gateway/midnav/PersonDollar-Midnight.webp"
    "/content/dam/discover/en_us/gateway/calculate-savings-opt.webp"
    "/content/dam/discover/en_us/gateway/group-289.svg"
    "/content/dam/discover/en_us/gateway/js/itp-menu.js"
    "/content/dam/dfs/credit-cards/static/js/homepage-js/dmp-scripts.js"
    "/content/dam/discover/en_us/credit-cards/card-portfolio/images/applications/dmp-tile/loader.gif"
    "/content/dam/dfs/credit-cards/applications/dmp-tile/images/loader.gif"
    "/content/dam/discover/en_us/global/icons/privacyoptions-sm.svg"
    "/content/dam/discover/en_us/gateway/gatewayNav_creditcards-banner.png"
    "/content/dam/discover/en_us/credit-cards/card-portfolio/images/global/icon-spyglass.png"
    "/content/dam/discover/en_us/credit-cards/card-portfolio/scripts/js/clicktale/clicktale.js"
    "/content/discover/en/_jcr_content/root/responsivegrid/colctrlcomp_159898971/par_1/image.coreimg.png/1687279275955/card-array-d.png"
    "/content/dam/discover/en_us/global/icons/icon-footer-equal-housing-lender-70x55.svg"
    "/content/dam/discover/en_us/global/icons/icon-footer-BBB-70x55.svg"
    "/content/dam/discover/en_us/global/icons/icon-footer-fdic-70x55.svg"
    "/content/dam/discover/en_us/gateway/icons/reskin-footer/svg/Discover_Icon_Facebook.svg"
    "/content/dam/discover/en_us/gateway/icons/reskin-footer/svg/Discover_Icon_Twitter.svg"
    "/content/dam/discover/en_us/gateway/icons/reskin-footer/svg/Discover_Icon_Instagram.svg"
    "/content/dam/discover/en_us/gateway/icons/reskin-footer/svg/Discover_Icon_LinkedIn.svg"
)

$ok   = 0
$fail = 0

foreach ($path in $assets) {
    $url     = $base + $path
    # Strip query strings for the local file path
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
        Write-Host "FAIL  $path  ($_)" -ForegroundColor Red
        $fail++
    }
}

Write-Host ""
Write-Host "Done. $ok downloaded, $fail failed." -ForegroundColor Cyan
Write-Host "Now restart your backend (npm run dev) and open http://localhost:5000"
