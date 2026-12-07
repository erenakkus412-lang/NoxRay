# Encrypts or decrypts ONE file chosen by the user (backup tool)
param([string]$Path,[switch]$Decrypt)
$pw = Read-Host -AsSecureString "Password"
$key = (New-Object Security.Cryptography.Rfc2898DeriveBytes([Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($pw)),[byte[]](1..16),100000)).GetBytes(32)
$aes = [Security.Cryptography.Aes]::Create(); $aes.Key = $key
if ($Decrypt) {
  $all = [IO.File]::ReadAllBytes($Path); $aes.IV = $all[0..15]
  $out = $aes.CreateDecryptor().TransformFinalBlock($all, 16, $all.Length-16)
  [IO.File]::WriteAllBytes($Path -replace '\.enc$','', $out)
  Write-Host "Decrypted. Your file is restored."
} else {
  $aes.GenerateIV(); $data = [IO.File]::ReadAllBytes($Path)
  $enc = $aes.CreateEncryptor().TransformFinalBlock($data, 0, $data.Length)
  [IO.File]::WriteAllBytes("$Path.enc", $aes.IV + $enc)
  Write-Host "Encrypted to $Path.enc - keep your decryption key safe!"
}
