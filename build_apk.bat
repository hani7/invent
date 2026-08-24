@echo off
setlocal enabledelayedexpansion
echo ============================================
echo  AA Invent - Build APK (sans Android Studio)
echo ============================================

set SDK_DIR=C:\Users\PC\AppData\Local\Android\Sdk
set CMDLINE_TOOLS_DIR=%SDK_DIR%\cmdline-tools\latest
set JAVA_HOME_PATH=C:\Program Files\Eclipse Adoptium\jdk-17.0.13.11-hotspot

echo.
echo [1/5] Verification de Java...
java -version >nul 2>&1
if errorlevel 1 (
    echo ERREUR: Java non trouve. Verifiez que JDK 17 est installe.
    exit /b 1
)
echo Java OK

echo.
echo [2/5] Creation du dossier SDK...
if not exist "%SDK_DIR%" mkdir "%SDK_DIR%"
if not exist "%CMDLINE_TOOLS_DIR%" (
    echo Telechargement des Android Command-Line Tools...
    mkdir "%CMDLINE_TOOLS_DIR%" 2>nul

    REM Telecharger cmdline-tools
    powershell -Command "& { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri 'https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip' -OutFile '%TEMP%\cmdline-tools.zip' -UseBasicParsing }"

    echo Extraction...
    powershell -Command "Expand-Archive -Path '%TEMP%\cmdline-tools.zip' -DestinationPath '%TEMP%\cmdline-tools-extracted' -Force"

    REM Copier dans le bon dossier
    xcopy /E /I /Y "%TEMP%\cmdline-tools-extracted\cmdline-tools\*" "%CMDLINE_TOOLS_DIR%\"
    del "%TEMP%\cmdline-tools.zip"

    echo Command-Line Tools installes.
) else (
    echo Android Command-Line Tools deja installes.
)

echo.
echo [3/5] Installation du SDK Android (plateformes + build-tools)...
set PATH=%CMDLINE_TOOLS_DIR%\bin;%PATH%

REM Accepter les licences automatiquement
echo y | "%CMDLINE_TOOLS_DIR%\bin\sdkmanager.bat" --sdk_root="%SDK_DIR%" --licenses >nul 2>&1

REM Installer les composants necessaires
echo Installation de platform-tools...
"%CMDLINE_TOOLS_DIR%\bin\sdkmanager.bat" --sdk_root="%SDK_DIR%" "platform-tools"

echo Installation de build-tools 34.0.0...
"%CMDLINE_TOOLS_DIR%\bin\sdkmanager.bat" --sdk_root="%SDK_DIR%" "build-tools;34.0.0"

echo Installation de platforms android-34...
"%CMDLINE_TOOLS_DIR%\bin\sdkmanager.bat" --sdk_root="%SDK_DIR%" "platforms;android-34"

echo SDK installe.

echo.
echo [4/5] Build du frontend React...
cd /d "%~dp0frontend"
call npm run build
if errorlevel 1 (
    echo ERREUR lors du build React.
    exit /b 1
)

echo Sync Capacitor...
call npx cap sync android
if errorlevel 1 (
    echo ERREUR lors du sync Capacitor.
    exit /b 1
)

echo.
echo [5/5] Build de l'APK...
cd android

REM S'assurer que local.properties pointe vers le bon SDK
echo sdk.dir=%SDK_DIR:\=\\% > local.properties

set JAVA_HOME=%JAVA_HOME_PATH%
call gradlew.bat assembleDebug --no-daemon

if errorlevel 1 (
    echo ERREUR lors du build APK. Verifiez les erreurs ci-dessus.
    exit /b 1
)

echo.
echo ============================================
echo  APK genere avec succes!
echo ============================================
set APK_PATH=%~dp0frontend\android\app\build\outputs\apk\debug\app-debug.apk
echo Chemin: %APK_PATH%

REM Copier l'APK dans Telechargements
copy "%APK_PATH%" "C:\Users\pc\Downloads\AirAlgerieInventory.apk"
echo Copie dans Telechargements: C:\Users\pc\Downloads\AirAlgerieInventory.apk

