$word = New-Object -ComObject Word.Application
$word.Visible = $false
$inPath = "C:\Users\shriyash\Desktop\ArchiverseAi\Archiverse_AI_IEEE_Paper_Revised.docx"
$outPath = "C:\Users\shriyash\Desktop\ArchiverseAi\Archiverse_AI_IEEE_Paper_Revised.pdf"
$artifactPath = "C:\Users\shriyash\.gemini\antigravity-ide\brain\e60c0d3c-b195-4e5a-acff-a6e40b983174\Archiverse_AI_IEEE_Paper_Revised.pdf"

try {
    $doc = $word.Documents.Open($inPath)
    $wdFormatPDF = 17
    $doc.SaveAs([ref]$outPath, [ref]$wdFormatPDF)
    $doc.Close()
    Copy-Item $outPath $artifactPath -Force
    Write-Host "PDF export successful: $outPath"
} catch {
    Write-Error $_
} finally {
    $word.Quit()
}
