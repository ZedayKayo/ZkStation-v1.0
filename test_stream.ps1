# Test streaming voice generation API

$url = "http://localhost:8000/generate"
$body = @{
    text = "This is a test of the streaming response. It should take a few seconds."
    voice = "Morgan_Freeman_voice.m4a"
    exaggeration = 0.5
    cfg_weight = 0.5
} | ConvertTo-Json

try {
    $request = [System.Net.WebRequest]::Create($url)
    $request.Method = "POST"
    $request.ContentType = "application/json"
    
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($body)
    $request.ContentLength = $bytes.Length
    $stream = $request.GetRequestStream()
    $stream.Write($bytes, 0, $bytes.Length)
    $stream.Close()

    $response = $request.GetResponse()
    $reader = New-Object System.IO.StreamReader($response.GetResponseStream())
    
    Write-Host "Reading stream..." -ForegroundColor Cyan
    
    while (-not $reader.EndOfStream) {
        $line = $reader.ReadLine()
        if ($line) {
            Write-Host "Received chunk: $line" -ForegroundColor Green
        }
    }
    
    $reader.Close()
    $response.Close()
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
}
