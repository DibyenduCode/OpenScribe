$ErrorActionPreference = "Stop"

Write-Host "1. Building Vite & TypeScript bundles..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "2. Bundling into release\win-unpacked with electron-builder..." -ForegroundColor Cyan
npx electron-builder --dir
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "3. Stamping app icon & PE metadata onto OpenScribe.exe..." -ForegroundColor Cyan
& "C:\Users\ABC\AppData\Local\electron-builder\Cache\winCodeSign\640215427\rcedit-x64.exe" "C:\Users\ABC\Desktop\OpenScribe\release\win-unpacked\OpenScribe.exe" --set-icon "C:\Users\ABC\Desktop\OpenScribe\assets\icon.ico" --set-version-string "FileDescription" "OpenScribe" --set-version-string "ProductName" "OpenScribe" --set-version-string "CompanyName" "OpenScribe Community" --set-file-version "1.0.0" --set-product-version "1.0.0"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "4. Compiling Inno Setup installer with custom icon..." -ForegroundColor Cyan
& "C:\Users\ABC\AppData\Local\Programs\Antigravity IDE\resources\app\node_modules\innosetup\bin\ISCC.exe" "C:\Users\ABC\Desktop\OpenScribe\installer.iss"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "5. Copying to Desktop..." -ForegroundColor Cyan
Copy-Item "C:\Users\ABC\Desktop\OpenScribe\dist_installer\OpenScribe-Setup-1.0.0.exe" "C:\Users\ABC\Desktop\OpenScribe-Setup-1.0.0.exe" -Force

Write-Host "Build complete! Installer updated at C:\Users\ABC\Desktop\OpenScribe-Setup-1.0.0.exe" -ForegroundColor Green
