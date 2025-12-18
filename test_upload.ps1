# Test voice upload API

# Create a dummy voice file
$dummyContent = [byte[]](1..100)
[System.IO.File]::WriteAllBytes("dummy_voice.wav", $dummyContent)

$url = "http://localhost:8000/voices/upload"
$filePath = "dummy_voice.wav"
$voiceName = "Test Voice"

$boundary = [System.Guid]::NewGuid().ToString() 
$LF = "`r`n"

$fileBytes = [System.IO.File]::ReadAllBytes($filePath)
$fileEnc = [System.Text.Encoding]::GetEncoding('iso-8859-1').GetString($fileBytes)

$bodyLines = ( 
    "--$boundary",
    "Content-Disposition: form-data; name=`"file`"; filename=`"dummy_voice.wav`"",
    "Content-Type: audio/wav",
    "",
    $fileEnc,
    "--$boundary",
    "Content-Disposition: form-data; name=`"name`"",
    "",
    $voiceName,
    "--$boundary--" 
) -join $LF

$response = Invoke-RestMethod -Uri $url -Method Post -ContentType "multipart/form-data; boundary=$boundary" -Body $bodyLines

Write-Host "Response:" -ForegroundColor Green
$response | ConvertTo-Json

# Clean up
Remove-Item "dummy_voice.wav"
