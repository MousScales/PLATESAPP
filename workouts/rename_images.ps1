# Script to clean up image filenames in the workouts folder
# Removes: underscores, hyphens, parentheses (and content), gender names, thumbnail/small/FIX suffixes

$files = Get-ChildItem -Path "." -Filter "*.jpg"

$renameCount = 0
$skipCount = 0
$errorCount = 0

foreach ($file in $files) {
    $oldName = $file.Name
    $baseName = [System.IO.Path]::GetFileNameWithoutExtension($oldName)
    $newName = $baseName
    
    # Remove parentheses and their contents
    $newName = $newName -replace '\([^)]*\)', ''
    
    # Remove gender-specific terms
    $newName = $newName -replace '\b(male|female)\b', ''
    
    # Remove all underscores
    $newName = $newName -replace '_', ''
    
    # Remove common suffixes
    $newName = $newName -replace '-?thumbnail-?', ''
    $newName = $newName -replace '-?small-?', ''
    $newName = $newName -replace '-?FIX-?', ''
    
    # Remove all hyphens
    $newName = $newName -replace '-', ''
    
    # Remove all spaces
    $newName = $newName -replace '\s+', ''
    
    # Remove trailing/leading dots
    $newName = $newName.Trim('.')
    
    # Add .jpg extension
    $newName = $newName + '.jpg'
    
    # Only rename if the name changed
    if ($oldName -ne $newName) {
        Write-Host "Renaming:" -ForegroundColor Yellow
        Write-Host "  OLD: $oldName" -ForegroundColor Gray
        Write-Host "  NEW: $newName" -ForegroundColor Cyan
        
        try {
            if (Test-Path $newName) {
                Write-Host "  Skipped (target already exists)" -ForegroundColor Yellow
                $skipCount++
            } else {
                Rename-Item -Path $file.FullName -NewName $newName -ErrorAction Stop
                Write-Host "  Success" -ForegroundColor Green
                $renameCount++
            }
        } catch {
            Write-Host "  Error: $_" -ForegroundColor Red
            $errorCount++
        }
        Write-Host ""
    }
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Renaming Summary:" -ForegroundColor Cyan
Write-Host "  Renamed: $renameCount" -ForegroundColor Green
Write-Host "  Skipped: $skipCount" -ForegroundColor Yellow
Write-Host "  Errors: $errorCount" -ForegroundColor Green
Write-Host "  Total processed: $($files.Count)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
