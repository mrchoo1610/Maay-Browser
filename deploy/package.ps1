$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$dist = New-Item -ItemType Directory -Force -Path (Join-Path $root 'dist')
$files = @(
  'deploy.sh', 'deploy/ports.yaml',
  'README.md', 'docs/deploy.md', 'compose.yaml', '.dockerignore', '.env.example', '.gitignore',
  'deploy/Dockerfile', 'deploy/Caddyfile.example', 'deploy/package.ps1',
  'server/server.mjs', 'tests/server.test.mjs',
  'public/index.html', 'public/app.js', 'public/progress.js', 'public/styles.css', 'public/manifest.webmanifest', 'public/icon.png'
)
$temp = Join-Path $dist.FullName ([guid]::NewGuid().ToString() + '.zip')
$zip = [IO.Compression.ZipFile]::Open($temp, 'Create')
try {
  foreach ($file in $files) {
    [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $root $file), "maay/$file")
  }
} finally {
  $zip.Dispose()
}
Move-Item -LiteralPath $temp -Destination (Join-Path $dist.FullName 'Maay-3.5.0.zip') -Force
