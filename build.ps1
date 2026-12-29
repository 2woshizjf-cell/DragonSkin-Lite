$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    if (!(Test-Path $compiler)) { throw 'Requires .NET Framework 4.8 on Windows x64.' }
    & $compiler /nologo /target:winexe /optimize+ /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /out:DragonSkin-Lite.exe Launcher.cs
    if ($LASTEXITCODE) { throw 'Launcher build failed.' }
    Get-FileHash ./DragonSkin-Lite.exe
} finally {
    Pop-Location
}
