param([int]$Runs = 25)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$rust = Join-Path $PSScriptRoot '..\target\release\turkce-tetik-rs.exe'
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('tt-rs-bench-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $tmp | Out-Null
$utf8NoBom = [Text.UTF8Encoding]::new($false)
[IO.File]::WriteAllText((Join-Path $tmp 'index.json'),'{"kayitlar":[{"name":"ornek","description":"","path":"x","triggers":["rapor hazırla"]}],"durdur":[]}', $utf8NoBom)
$inputJson = '{"prompt":"rapor hazırla"}'
function Measure-Child([string]$File,[string[]]$ChildArgs,[string]$DataDir) {
  $psi = [Diagnostics.ProcessStartInfo]::new(); $psi.FileName=$File; $psi.Arguments=$ChildArgs -join ' '; $psi.UseShellExecute=$false; $psi.RedirectStandardInput=$true; $psi.RedirectStandardOutput=$true; $psi.Environment['TURKCE_TETIK_HOME']=$DataDir
  $p=[Diagnostics.Process]::new();$p.StartInfo=$psi;$sw=[Diagnostics.Stopwatch]::StartNew();[void]$p.Start();$p.StandardInput.Write($inputJson);$p.StandardInput.Close();$peak=0
  while(-not $p.HasExited){try{$p.Refresh();$peak=[Math]::Max($peak,$p.WorkingSet64)}catch{};Start-Sleep -Milliseconds 1}
  $p.WaitForExit();$sw.Stop();[pscustomobject]@{Ms=$sw.Elapsed.TotalMilliseconds;MiB=$peak/1MB}
}
try {
  $rows=@(); foreach($kind in @('node','rust')){$times=@();$mem=@();for($n=0;$n -lt $Runs;$n++){if($kind -eq 'node'){$m=Measure-Child (Get-Command node).Source @((Join-Path $root 'cli.js'),'--ortam','claude') $tmp}else{$m=Measure-Child $rust @('--ortam','claude') $tmp};$times+=$m.Ms;$mem+=$m.MiB};$rows += [pscustomobject]@{Binary=$kind;Runs=$Runs;ColdMsMedian=[Math]::Round(($times|Sort-Object)[[Math]::Floor($Runs/2)],2);PeakMiB=[Math]::Round(($mem|Measure-Object -Maximum).Maximum,2)}}
  $rows | Format-Table -AutoSize
} finally {Remove-Item -LiteralPath $tmp -Recurse -Force}
