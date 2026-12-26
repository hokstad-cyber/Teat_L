param(
    [ValidateRange(1, 65535)]
    [int]$Port = 8444
)

$ErrorActionPreference = 'Stop'

$certificateName = 'LykkeTall localhost HTTPS'
$certificate = Get-ChildItem Cert:\CurrentUser\My |
    Where-Object {
        $_.FriendlyName -eq $certificateName -and
        $_.HasPrivateKey -and
        $_.NotAfter -gt (Get-Date)
    } |
    Sort-Object NotAfter -Descending |
    Select-Object -First 1

if (-not $certificate) {
    $certificate = New-SelfSignedCertificate `
        -DnsName 'localhost', '127.0.0.1' `
        -FriendlyName $certificateName `
        -CertStoreLocation Cert:\CurrentUser\My `
        -Type SSLServerAuthentication `
        -NotAfter (Get-Date).AddYears(1) `
        -KeyAlgorithm RSA `
        -KeyLength 2048 `
        -HashAlgorithm SHA256 `
        -KeyExportPolicy Exportable
}

$trustedCertificate = Get-ChildItem Cert:\CurrentUser\Root |
    Where-Object Thumbprint -eq $certificate.Thumbprint |
    Select-Object -First 1

if (-not $trustedCertificate) {
    $certificatePath = Join-Path $env:TEMP "lykketall-localhost-$PID.cer"
    try {
        Export-Certificate -Cert $certificate -FilePath $certificatePath | Out-Null
        Import-Certificate `
            -FilePath $certificatePath `
            -CertStoreLocation Cert:\CurrentUser\Root | Out-Null
    }
    finally {
        Remove-Item $certificatePath -Force -ErrorAction SilentlyContinue
    }
}

$pfxPath = Join-Path $env:TEMP "lykketall-localhost-$PID.pfx"
$pfxPassword = [Guid]::NewGuid().ToString('N') + [Guid]::NewGuid().ToString('N')
$securePassword = ConvertTo-SecureString $pfxPassword -AsPlainText -Force

try {
    Export-PfxCertificate `
        -Cert $certificate `
        -FilePath $pfxPath `
        -Password $securePassword | Out-Null

    $env:LOTTERY_TLS_PFX = $pfxPath
    $env:LOTTERY_TLS_PASSPHRASE = $pfxPassword
    $env:LOTTERY_TLS_PORT = [string]$Port

    Push-Location (Split-Path -Parent $PSScriptRoot)
    try {
        & node tools\serve_https.js
        if ($LASTEXITCODE -ne 0) {
            throw "HTTPS server exited with code $LASTEXITCODE."
        }
    }
    finally {
        Pop-Location
    }
}
finally {
    Remove-Item $pfxPath -Force -ErrorAction SilentlyContinue
    Remove-Item Env:\LOTTERY_TLS_PFX -ErrorAction SilentlyContinue
    Remove-Item Env:\LOTTERY_TLS_PASSPHRASE -ErrorAction SilentlyContinue
    Remove-Item Env:\LOTTERY_TLS_PORT -ErrorAction SilentlyContinue
}
