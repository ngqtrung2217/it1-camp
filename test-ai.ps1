# Test AI Grading API with gpt-4o-mini

Write-Host "=== Testing AI Grading API ===" -ForegroundColor Cyan
Write-Host ""

# Test 1: Grade Drawing
Write-Host "Test 1: Grading a drawing..." -ForegroundColor Yellow
$drawingBody = @{
    action = "grade_drawing"
    playerImageUrl = "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=500"
    referenceImageUrl = "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=500"
    prompt = "Draw a cute cat sitting on a chair"
    criteria = @("creativity", "accuracy", "technique", "completion")
    gradingCriteria = "Focus on how well the drawing captures the essence of a cat, the sitting pose, and the chair details."
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/ai" -Method POST -Body $drawingBody -ContentType "application/json" -TimeoutSec 60
    Write-Host "Drawing Grade Result:" -ForegroundColor Green
    $response | ConvertTo-Json -Depth 5
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Response: $($_.ErrorDetails.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""

# Test 2: Generate Feedback
Write-Host "Test 2: Generating feedback..." -ForegroundColor Yellow
$feedbackBody = @{
    action = "generate_feedback"
    taskType = "code"
    score = 850
    details = @{
        passed_tests = 8
        total_tests = 10
        time_spent = 450
    }
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/ai" -Method POST -Body $feedbackBody -ContentType "application/json" -TimeoutSec 30
    Write-Host "Feedback Result:" -ForegroundColor Green
    $response | ConvertTo-Json -Depth 5
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Response: $($_.ErrorDetails.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""

# Test 3: Analyze Code
Write-Host "Test 3: Analyzing code..." -ForegroundColor Yellow
$codeBody = @{
    action = "analyze_code"
    code = "function fibonacci(n) {`n  if (n <= 1) return n;`n  return fibonacci(n-1) + fibonacci(n-2);`n}"
    language = "javascript"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/ai" -Method POST -Body $codeBody -ContentType "application/json" -TimeoutSec 30
    Write-Host "Code Analysis Result:" -ForegroundColor Green
    $response | ConvertTo-Json -Depth 5
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Response: $($_.ErrorDetails.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "=== All Tests Complete ===" -ForegroundColor Cyan
