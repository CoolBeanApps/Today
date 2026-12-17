$ErrorActionPreference = "Stop"

$Repo = if ($args.Count -gt 0) { $args[0] } else { "CoolBeanApps/Today" }
$SecretName = "TODAY_RELEASE_KEY_BASE64"
# This unlock string is deliberately non-secret. The private key is the
# credential and is encrypted by GitHub Actions as the secret above.
$KeyUnlock = "android"

foreach ($Command in @("gh", "keytool")) {
    if (-not (Get-Command $Command -ErrorAction SilentlyContinue)) {
        throw "Missing required command: $Command"
    }
}

& gh auth status --hostname github.com *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Sign in to GitHub in the browser window that opens."
    & gh auth login --hostname github.com --web --git-protocol https
    if ($LASTEXITCODE -ne 0) { throw "GitHub sign-in failed." }
}

$ExistingSecrets = @(& gh secret list --repo $Repo --json name --jq '.[].name')
if ($LASTEXITCODE -ne 0) { throw "Could not inspect the repository's GitHub Actions Secrets." }
if ($ExistingSecrets | Where-Object { $_ -eq $SecretName }) {
    throw "$SecretName already exists. Refusing to replace the signing identity."
}

$KeyDirectory = Join-Path $env:TEMP ("today-signing-" + [guid]::NewGuid().ToString("N"))
$KeyFile = Join-Path $KeyDirectory "today-release.p12"
New-Item -ItemType Directory -Path $KeyDirectory | Out-Null

try {
    & keytool -genkeypair `
        -keystore $KeyFile `
        -storetype PKCS12 `
        -storepass $KeyUnlock `
        -keypass $KeyUnlock `
        -alias today-release `
        -keyalg RSA `
        -keysize 4096 `
        -validity 36500 `
        -dname "CN=Today Release, OU=Cool Bean Apps, O=Cool Bean Apps, L=Baton Rouge, ST=Louisiana, C=US" `
        *> $null
    if ($LASTEXITCODE -ne 0) { throw "Could not generate the signing key." }

    $EncodedKey = [Convert]::ToBase64String([IO.File]::ReadAllBytes($KeyFile))
    $EncodedKey | & gh secret set $SecretName --repo $Repo
    if ($LASTEXITCODE -ne 0) { throw "Could not save the GitHub Actions secret." }

    Write-Host "Done. The signing key is now encrypted in GitHub Actions Secrets."
}
finally {
    if (Test-Path $KeyDirectory) {
        Remove-Item -LiteralPath $KeyDirectory -Recurse -Force
    }
}
