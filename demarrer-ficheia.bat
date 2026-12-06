@echo off
setlocal EnableExtensions
chcp 65001 >nul 2>&1
title FicheIA - Lanceur

echo Demarrage de FicheIA...
echo.

cd /d "%~dp0"
if errorlevel 1 (
    echo [Erreur] Impossible d'acceder au dossier du programme.
    pause
    exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
    echo [Erreur] Node.js est introuvable.
    echo Installez Node.js depuis https://nodejs.org puis ajoutez-le au PATH.
    echo Relancez ensuite ce fichier.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [Erreur] npm est introuvable.
    echo Reinstallez Node.js depuis https://nodejs.org puis relancez.
    pause
    exit /b 1
)

if not exist "package.json" (
    echo [Erreur] package.json introuvable dans ce dossier.
    pause
    exit /b 1
)

set "SERVER_URL=http://localhost:3000"
set "ALREADY_RUNNING=0"

netstat -ano | findstr ":3000" | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 (
    set "ALREADY_RUNNING=1"
    echo [Info] Un serveur ecoute deja sur le port 3000.
    echo        Si ce n'est pas FicheIA, fermez-le puis relancez ce script.
) else (
    echo Verification OK. Lancement du serveur dans la fenetre "FicheIA"...
    start "FicheIA" cmd /k npm run dev
)

echo.
echo Attente que le serveur reponde (premiere compilation : 1 a 3 min)...
powershell -NoProfile -Command ^
  "$url = '%SERVER_URL%'; $max = 180; for ($i = 1; $i -le $max; $i++) { try { $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3; if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) { Write-Host ('Serveur pret apres ' + $i + ' s.'); exit 0 } } catch {} if ($i %% 15 -eq 0) { Write-Host ('  ... toujours en cours (' + $i + ' s / ' + $max + ' s max)') }; Start-Sleep -Seconds 1 }; Write-Host 'Delai depasse : le serveur met trop de temps a demarrer.'; Write-Host 'Consultez la fenetre FicheIA pour les erreurs eventuelles.'; exit 1"
if errorlevel 1 (
    echo.
    echo [Avertissement] Le navigateur s'ouvrira quand meme — rechargez la page si elle est blanche.
) else (
    echo.
)

echo Ouverture du navigateur : %SERVER_URL%
start "" %SERVER_URL%

echo.
if "%ALREADY_RUNNING%"=="1" (
    echo FicheIA devrait etre accessible dans le navigateur.
) else (
    echo Le serveur tourne dans la fenetre intitulee "FicheIA" (logs visibles).
    echo Gardez "FicheIA" ouverte pendant l'utilisation.
)
echo Astuce : la premiere page peut etre lente (disque lent sur ce dossier).
echo.
pause
endlocal
