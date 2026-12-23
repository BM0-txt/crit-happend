$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$w = [int]$env:FOG_W
$h = [int]$env:FOG_H
$source = [Drawing.Image]::FromFile($env:FOG_SOURCE)
$bitmap = [Drawing.Bitmap]::new($w,$h)
$graphics = [Drawing.Graphics]::FromImage($bitmap)
try {
    $fit = [Math]::Min($w / $source.Width, $h / $source.Height)
    $iw = [int]($source.Width * $fit)
    $ih = [int]($source.Height * $fit)
    $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
    $graphics.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::Half
    $graphics.DrawImage($source,[Drawing.Rectangle]::new(($w-$iw)/2,($h-$ih)/2,$iw,$ih))
    $graphics.Flush()
    $rect = [Drawing.Rectangle]::new(0,0,$w,$h)
    $locked = $bitmap.LockBits($rect,'ReadOnly','Format32bppArgb')
    $bytes = [byte[]]::new($w*$h*4)
    [Runtime.InteropServices.Marshal]::Copy($locked.Scan0,$bytes,0,$bytes.Length)
    $bitmap.UnlockBits($locked)
    [Console]::OpenStandardOutput().Write($bytes,0,$bytes.Length)
} finally {
    $graphics.Dispose()
    $bitmap.Dispose()
    $source.Dispose()
}
