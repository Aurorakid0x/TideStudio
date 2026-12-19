param([switch]$SideBySide)
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$outputDir=if($SideBySide){"DesktopApp/"+(Get-Content -Raw package.json | ConvertFrom-Json).version}else{"DesktopApp"}
$target=[IO.Path]::GetFullPath((Join-Path $PWD "$outputDir/Tide.exe"))
if(Get-Process -Name Tide -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $target }){
  throw "Tide is running at $target. Close that instance first or use -SideBySide for a different version."
}
$version='1.0.4402.50'
$hash='CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'
$zip="$PSScriptRoot/sdk.zip"
if(!(Test-Path $zip)){
    Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $zip
}
if((Get-FileHash $zip -Algorithm SHA256).Hash -ne $hash){throw 'WebView2 SDK checksum mismatch'}
Expand-Archive -LiteralPath $zip -DestinationPath "$PSScriptRoot/webview" -Force
New-Item -ItemType Directory -Force $outputDir | Out-Null
Copy-Item studio/webview/lib/net462/Microsoft.Web.WebView2.Core.dll,studio/webview/lib/net462/Microsoft.Web.WebView2.WinForms.dll,studio/webview/runtimes/win-x64/native/WebView2Loader.dll,studio/webview/LICENSE.txt,studio/webview/NOTICE.txt,ThirdPartyNotices.txt,studio/快速上手.txt $outputDir
node studio/build.cjs
if($LASTEXITCODE){throw 'build failed'}
Add-Type -AssemblyName System.Drawing
$bmp=[Drawing.Bitmap]::new(64,64)
$g=[Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode='AntiAlias'
$g.FillEllipse([Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(18,53,55)),1,1,62,62)
$p=[Drawing.Pen]::new([Drawing.Color]::FromArgb(102,234,193),4)
foreach($y in 21,32,43){$g.DrawBezier($p,12,$y,24,($y-15),38,($y+15),52,$y)}
$icon=[Drawing.Icon]::FromHandle($bmp.GetHicon())
$s=[IO.File]::Create("$PSScriptRoot/tide.ico")
$icon.Save($s)
$s.Dispose()
$g.Dispose()
$bmp.Dispose()
& "$env:windir/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /codepage:65001 /target:winexe /platform:x64 /win32icon:studio\tide.ico /out:$outputDir\Tide.exe /resource:studio\index.html,desk /r:$outputDir\Microsoft.Web.WebView2.Core.dll /r:$outputDir\Microsoft.Web.WebView2.WinForms.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll studio\Tide.cs
if($LASTEXITCODE){throw 'compile failed'}
