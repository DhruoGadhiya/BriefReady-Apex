# Export the editable local deck using desktop PowerPoint.
$ErrorActionPreference="Stop"
$dir=Join-Path (Split-Path $PSScriptRoot) 'output'
$base=Join-Path $dir 'BriefReady_Apex_Round2_Final'
$slides=Join-Path (Split-Path $PSScriptRoot) 'tmp/slides'
[void][IO.Directory]::CreateDirectory($slides)
$powerpoint=New-Object -ComObject PowerPoint.Application
$deck=$powerpoint.Presentations.Open("$base.pptx",-1,0,0)
try {
 $deck.SaveAs("$base.pdf",32)
 $deck.Export($slides,'PNG',1280,720)
 Write-Output $deck.Slides.Count
} finally {$deck.Close()}
