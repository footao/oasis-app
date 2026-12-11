@echo off
rem ============================================================
rem  おあしすっち レース自動採取（Windows タスクスケジューラ用）
rem  レース開始5分後に起動し、その日のレースを timeline ごと races.jsonl に追記する。
rem  トークンは不要。guild と user だけ。
rem
rem  【重要】当日中に回すこと。翌日以降だとステータスが「今」の値に化ける。
rem  出力は harvest.log（.gitignore 済み）。
rem  --stop-after-misses 60: 12/11 の時刻変更から日をまたぐと番号が約40飛ぶ（12/10 23時 R3397 → 12/11 9時 R3436）。
rem    30 だと飛んだ先まで届かず、毎回 R3398 から空振りしていた。
rem ============================================================
setlocal
set PY=C:\Users\hizik\AppData\Local\Python\pythoncore-3.14-64\python.exe
set REPO=C:\oasissfable\repo
set GUILD=1310885590094450739
set USER_ID=613283912105590784

cd /d "%REPO%" || exit /b 1
echo(>> harvest.log
echo ===== %DATE% %TIME% =====>> harvest.log
"%PY%" harvest_results.py --guild %GUILD% --user %USER_ID% --forward --count 80 --stop-after-misses 60 >> harvest.log 2>&1
set RC=%ERRORLEVEL%
rem 影の運用: シミュレータの予想を記録して bot と比べる（買い方には使わない）。結果は shadow_report.txt
"%PY%" shadow_sim.py >> shadow.log 2>&1
rem 見張り: 大きく外れたレース・シミュに反映されない効果・精度の低下を alerts.txt に書く（次のレポートのあとに Discord へ）
"%PY%" watch.py >> watch.log 2>&1
exit /b %RC%
