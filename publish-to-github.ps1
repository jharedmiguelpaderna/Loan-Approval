Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $repoRoot

if (-not (Test-Path .git)) {
  git init
}

git add .
git commit -m "Initial commit"
git branch -M main

Write-Host ""
Write-Host "Next step: set your GitHub remote and push"
Write-Host "Run this after pasting your repository URL:"
Write-Host "git remote add origin <PASTE_YOUR_GITHUB_REPO_URL_HERE>"
Write-Host "git push -u origin main"
