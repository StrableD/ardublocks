!include "MUI2.nsh"

Name "Ardublocks"
OutFile "ardublocks-setup.exe"
InstallDir "$PROGRAMFILES\Ardublocks"
RequestExecutionLevel admin

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_WELCOME
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH

!insertmacro MUI_LANGUAGE "English"

Section "Install"
  SetOutPath "$INSTDIR"
  File "ardublocks-desktop.exe"
  
  WriteUninstaller "$INSTDIR\uninstall.exe"
  CreateShortcut "$SMPROGRAMS\Ardublocks.lnk" "$INSTDIR\ardublocks-desktop.exe"
  CreateShortcut "$DESKTOP\Ardublocks.lnk" "$INSTDIR\ardublocks-desktop.exe"
SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\ardublocks-desktop.exe"
  Delete "$INSTDIR\uninstall.exe"
  Delete "$SMPROGRAMS\Ardublocks.lnk"
  Delete "$DESKTOP\Ardublocks.lnk"
  RMDir "$INSTDIR"
SectionEnd
