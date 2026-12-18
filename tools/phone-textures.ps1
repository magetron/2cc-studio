# Half-size copies of the large images for phones, which draw them at half size anyway.
# Uses the imaging built into Windows (.NET System.Drawing). Run from the repository root:
#   powershell -ExecutionPolicy Bypass -File tools\phone-textures.ps1
Add-Type -AssemblyName System.Drawing
$src = Join-Path $PSScriptRoot '..\src'
$out = Join-Path $src 'textures\phone'
New-Item -ItemType Directory -Force $out | Out-Null
$jpeg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$quality = New-Object System.Drawing.Imaging.EncoderParameters 1
$quality.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality, [long]88)
foreach ($name in 'textures\oak.jpg', 'textures\ash.jpg', 'textures\linen.jpg', 'textures\hessian.jpg', 'garden.jpg', 'surfaces.jpg') {
    $image = [System.Drawing.Image]::FromFile((Join-Path $src $name))
    $w = [int]($image.Width / 2); $h = [int]($image.Height / 2)
    $small = New-Object System.Drawing.Bitmap $w, $h
    $g = [System.Drawing.Graphics]::FromImage($small)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    # Tile-safe edges: sample the image as if it repeats, so seams stay invisible.
    $wrap = New-Object System.Drawing.Imaging.ImageAttributes
    $wrap.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::Tile)
    $g.DrawImage($image, (New-Object System.Drawing.Rectangle 0, 0, $w, $h), 0, 0, $image.Width, $image.Height, [System.Drawing.GraphicsUnit]::Pixel, $wrap)
    $small.Save((Join-Path $out (Split-Path $name -Leaf)), $jpeg, $quality)
    $g.Dispose(); $small.Dispose(); $image.Dispose()
}
Get-ChildItem $out | ForEach-Object { '{0} {1}' -f $_.Name, $_.Length }
