param(
  [int]$Port = 8000,
  [string]$Root = ""
)

# Serve from the folder THIS script lives in (robust against quoting issues).
if ([string]::IsNullOrWhiteSpace($Root)) { $Root = $PSScriptRoot }
$Root = $Root.Trim('"').TrimEnd('\')
if (-not (Test-Path -LiteralPath $Root -PathType Container)) { $Root = $PSScriptRoot }

# Minimal zero-dependency static file server for the Personal Dashboard.
# Serves the folder over http://localhost so the Excel-sync and doc folder-save
# features work (they require a real localhost origin, not file://).

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try {
  $listener.Start()
} catch {
  Write-Host "Could not start the server on port $Port."
  Write-Host "It may already be running in another window - that's fine, just open:"
  Write-Host "   http://localhost:$Port/index.html"
  Start-Sleep -Seconds 5
  exit
}

Write-Host "============================================================"
Write-Host "  Personal Dashboard server is running."
Write-Host "  Open:  http://localhost:$Port/index.html"
Write-Host ""
Write-Host "  Keep this window open while you use the dashboard."
Write-Host "  Close it (or press Ctrl+C) to stop the server."
Write-Host "============================================================"

$mime = @{
  ".html"="text/html; charset=utf-8"; ".htm"="text/html; charset=utf-8";
  ".js"="application/javascript"; ".jsx"="application/javascript"; ".mjs"="application/javascript";
  ".css"="text/css"; ".json"="application/json"; ".map"="application/json";
  ".png"="image/png"; ".jpg"="image/jpeg"; ".jpeg"="image/jpeg"; ".gif"="image/gif";
  ".svg"="image/svg+xml"; ".ico"="image/x-icon"; ".webp"="image/webp";
  ".woff"="font/woff"; ".woff2"="font/woff2"; ".ttf"="font/ttf"; ".txt"="text/plain; charset=utf-8"
}

while ($listener.IsListening) {
  try {
    $ctx = $listener.GetContext()
    $rel = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrEmpty($rel)) { $rel = "index.html" }
    # block path traversal
    $rel = $rel -replace '\.\.', ''
    $path = Join-Path $Root $rel

    if (Test-Path -LiteralPath $path -PathType Leaf) {
      $bytes = [System.IO.File]::ReadAllBytes($path)
      $ext = [System.IO.Path]::GetExtension($path).ToLower()
      if ($mime.ContainsKey($ext)) { $ctx.Response.ContentType = $mime[$ext] }
      $ctx.Response.Headers.Add("Cache-Control", "no-cache")
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $ctx.Response.StatusCode = 404
      $msg = [System.Text.Encoding]::UTF8.GetBytes("404 - not found: $rel")
      $ctx.Response.OutputStream.Write($msg, 0, $msg.Length)
    }
    $ctx.Response.Close()
  } catch {
    # ignore a single bad request and keep serving
  }
}
